import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { sendOrderNotification, sendLowStockAlert, LowStockAlertItem } from "@/lib/notifications";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      customerName,
      customerPhone,
      customerEmail,
      deliveryAddress,
      deliveryZone,
      paymentMethod,
      transactionId,
      lastThreeDigits,
      couponCode,
      items, // Array of: { productId, variantId, quantity }
      orderNotes,
    } = body;

    // 1. Basic validation
    if (!customerName || !customerPhone || !deliveryAddress || !deliveryZone || !paymentMethod || !items || !items.length) {
      return NextResponse.json({ error: "Missing required checkout information." }, { status: 400 });
    }

    if (!["INSIDE_DHAKA", "OUTSIDE_DHAKA"].includes(deliveryZone)) {
      return NextResponse.json({ error: "Invalid delivery zone." }, { status: 400 });
    }

    if (!["COD", "BKASH_MANUAL", "NAGAD_MANUAL", "ROCKET_MANUAL"].includes(paymentMethod)) {
      return NextResponse.json({ error: "Invalid payment method." }, { status: 400 });
    }

    // If payment method is manual MFS, we require transaction ID or last 3 digits
    if (paymentMethod !== "COD" && !transactionId && !lastThreeDigits) {
      return NextResponse.json(
        { error: "Manual mobile payment requires Transaction ID or Phone's Last 3 Digits for verification." },
        { status: 400 }
      );
    }

    const user = await getCurrentUser();

    // 2. Perform Transaction
    const result = await prisma.$transaction(async (tx) => {
      let subtotal = 0;
      const orderItemsData = [];
      const lowStockAlertItems: LowStockAlertItem[] = [];

      // Load settings (shipping & low stock threshold)
      const settings = await tx.systemSetting.findMany({
        where: {
          key: {
            in: [
              "DELIVERY_CHARGE_INSIDE_DHAKA",
              "DELIVERY_CHARGE_OUTSIDE_DHAKA",
              "FREE_DELIVERY_THRESHOLD",
              "LOW_STOCK_THRESHOLD",
            ],
          },
        },
      });

      const config = {
        insideDhaka: parseFloat(settings.find((s) => s.key === "DELIVERY_CHARGE_INSIDE_DHAKA")?.value || "60"),
        outsideDhaka: parseFloat(settings.find((s) => s.key === "DELIVERY_CHARGE_OUTSIDE_DHAKA")?.value || "120"),
        freeThreshold: parseFloat(settings.find((s) => s.key === "FREE_DELIVERY_THRESHOLD")?.value || "2000"),
        lowStockThreshold: parseInt(settings.find((s) => s.key === "LOW_STOCK_THRESHOLD")?.value || "5", 10),
      };

      // A. Verify stock, lock products, and calculate subtotal
      for (const item of items) {
        const variant = await tx.productVariant.findUnique({
          where: { id: item.variantId },
          include: { product: true },
        });

        if (!variant || variant.productId !== item.productId) {
          throw new Error(`Product variant mismatch: Product ${item.productId}, Variant ${item.variantId}`);
        }

        if (variant.stockQuantity < item.quantity) {
          throw new Error(`Insufficient stock for product: ${variant.product.name} (${variant.variantName})`);
        }

        // Deduct variant stock
        const updatedVariant = await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stockQuantity: { decrement: item.quantity } },
        });

        // Deduct general product stock
        const updatedProduct = await tx.product.update({
          where: { id: item.productId },
          data: { stockQuantity: { decrement: item.quantity } },
        });

        const effectiveRemaining = Math.min(updatedVariant.stockQuantity, updatedProduct.stockQuantity);
        if (effectiveRemaining <= config.lowStockThreshold) {
          lowStockAlertItems.push({
            productId: item.productId,
            productName: variant.product.name,
            sku: variant.sku || variant.product.sku,
            variantName: variant.variantName,
            remainingStock: effectiveRemaining,
            threshold: config.lowStockThreshold,
          });
        }

        const unitPrice = variant.priceOverride !== null ? variant.priceOverride : variant.product.price;
        const totalPrice = unitPrice * item.quantity;
        subtotal += totalPrice;

        orderItemsData.push({
          productId: item.productId,
          variantId: item.variantId,
          productName: variant.product.name,
          variantName: variant.variantName,
          unitPrice,
          quantity: item.quantity,
          totalPrice,
        });
      }

      // C. Calculate delivery fee
      const isFreeDelivery = subtotal >= config.freeThreshold;
      const deliveryCharge = isFreeDelivery
        ? 0.00
        : deliveryZone === "INSIDE_DHAKA"
        ? config.insideDhaka
        : config.outsideDhaka;

      // D. Verify and Apply Coupon
      let discountAmount = 0;
      let couponId = null;

      if (couponCode) {
        const coupon = await tx.coupon.findUnique({
          where: { code: couponCode.toUpperCase().trim() },
        });

        const now = new Date();
        if (coupon && coupon.isActive && coupon.startsAt <= now && coupon.expiresAt >= now) {
          const meetsLimit = coupon.usageLimit === null || coupon.usedCount < coupon.usageLimit;
          const meetsMinSpend = subtotal >= coupon.minCartAmount;

          if (meetsLimit && meetsMinSpend) {
            couponId = coupon.id;
            if (coupon.discountType === "PERCENTAGE") {
              discountAmount = (subtotal * coupon.discountValue) / 100;
              if (coupon.maxDiscountAmount !== null && discountAmount > coupon.maxDiscountAmount) {
                discountAmount = coupon.maxDiscountAmount;
              }
            } else {
              discountAmount = coupon.discountValue;
            }
            discountAmount = Math.min(discountAmount, subtotal);

            // Increment coupon usage
            await tx.coupon.update({
              where: { id: coupon.id },
              data: { usedCount: { increment: 1 } },
            });
          }
        }
      }

      const totalAmount = Math.max(0, subtotal + deliveryCharge - discountAmount);

      // E. Generate order identifier
      const uniqueSuffix = Date.now().toString().slice(-6);
      const randomPart = Math.floor(1000 + Math.random() * 9000);
      const orderNumber = `BD-${uniqueSuffix}-${randomPart}`;

      const finalEmail = customerEmail && typeof customerEmail === "string" && customerEmail.trim().length > 0 
        ? customerEmail.trim().toLowerCase() 
        : (user?.email || null);

      // F. Check customer's courier and past delivery history
      const pastOrders = await tx.order.findMany({
        where: { customerPhone: { contains: customerPhone.replace(/\D/g, '').slice(-10) } },
        select: { orderStatus: true },
      });
      const pastTotal = pastOrders.length;
      const pastCancelled = pastOrders.filter((o) => o.orderStatus === "CANCELLED").length;
      const pastDelivered = pastOrders.filter((o) => o.orderStatus === "DELIVERED").length;

      let fraudAlertNote = "";
      if (pastCancelled > 0) {
        fraudAlertNote = `[কুরিয়ার সতর্কতা] এই কাস্টমারের পূর্বে ${pastCancelled}টি পার্সেল রিটার্ন/ক্যানসেলের রেকর্ড রয়েছে (${pastDelivered}টি রিসিভ)। ডেলিভারি চার্জ অগ্রিম নেওয়া নিরাপদ।`;
      } else if (pastDelivered >= 2) {
        fraudAlertNote = `[ভেরিফাইড কাস্টমার] এই কাস্টমার পূর্বে ${pastDelivered}টি পার্সেল সফলভাবে গ্রহণ করেছেন (বিশ্বস্ত গ্রাহক)।`;
      }

      // G. Create Order record
      const order = await tx.order.create({
        data: {
          orderNumber,
          userId: user ? user.id : null,
          customerName,
          customerPhone,
          customerEmail: finalEmail,
          deliveryAddress,
          deliveryZone,
          subtotalAmount: subtotal,
          deliveryCharge,
          couponId,
          discountAmount,
          totalAmount,
          orderStatus: "PENDING",
          paymentStatus: "PENDING",
          items: {
            create: orderItemsData,
          },
          payment: {
            create: {
              paymentMethod,
              paymentStatus: "PENDING",
              amountPaid: totalAmount,
              transactionId: transactionId || null,
              lastThreeDigits: lastThreeDigits || null,
            },
          },
          trackingHistory: {
            create: [
              {
                status: "PENDING",
                notes: "Order placed successfully. Awaiting payment verification.",
              },
              ...(fraudAlertNote
                ? [
                    {
                      status: "NOTE",
                      notes: fraudAlertNote,
                    },
                  ]
                : []),
              ...(orderNotes
                ? [
                    {
                      status: "NOTE",
                      notes: `Customer Note: ${orderNotes}`,
                    },
                  ]
                : []),
            ],
          },
        },
      });

      return { order, lowStockAlertItems };
    });

    const { order, lowStockAlertItems } = result;

    // 3. Send Telegram + WhatsApp Notification
    try {
      const telegramBotToken = "8790672203:AAESKrieWtqUf22QevTM9ARLai5qyLXbc5M";
      const telegramChatId = "7020994515";
      if (telegramBotToken && telegramChatId) {
        const message = encodeURIComponent(`🛒 New Order Received!\n\nOrder No: ${order.orderNumber}\nCustomer: ${customerName}\nPhone: ${customerPhone}\nTotal: ${order.totalAmount} TK\nPayment: ${paymentMethod}\n\nPlease check the admin panel for details.`);
        const url = `https://api.telegram.org/bot${telegramBotToken}/sendMessage?chat_id=${telegramChatId}&text=${message}`;
        await fetch(url).catch(err => console.error("Telegram Fetch Error:", err));
      }
    } catch (e) {
      console.error("Failed to trigger Telegram notification:", e);
    }

    // 4. Send WhatsApp Notification via CallMeBot
    try {
      const waPhone = process.env.WHATSAPP_PHONE || "8801743690402";
      const waApiKey = process.env.WHATSAPP_CALLMEBOT_APIKEY || "";
      if (waPhone && waApiKey) {
        const waMsg = encodeURIComponent(`🛒 নতুন অর্ডার!\n\nঅর্ডার নং: ${order.orderNumber}\nনাম: ${customerName}\nফোন: ${customerPhone}\nমোট: ${order.totalAmount} TK\nপেমেন্ট: ${paymentMethod}\nঠিকানা: ${deliveryAddress}`);
        const waUrl = `https://api.callmebot.com/whatsapp.php?phone=${waPhone}&text=${waMsg}&apikey=${waApiKey}`;
        await fetch(waUrl).catch(err => console.error("WhatsApp Fetch Error:", err));
      }
    } catch (e) {
      console.error("Failed to trigger WhatsApp notification:", e);
    }

    // Sync user email if previously empty
    if (user && order.customerEmail && !user.email) {
      await prisma.user.update({
        where: { id: user.id },
        data: { email: order.customerEmail },
      }).catch((err) => console.error("Failed to sync user email:", err));
    }

    // 5. Automated Customer Notification (SMS / Email)
    try {
      await sendOrderNotification({
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        customerEmail: order.customerEmail || user?.email || null,
        totalAmount: order.totalAmount,
        status: "CONFIRMED",
      });
    } catch (e) {
      console.error("Failed to send customer notification:", e);
    }

    // 6. Automated Low Stock Alert (to Admin)
    if (lowStockAlertItems && lowStockAlertItems.length > 0) {
      sendLowStockAlert(lowStockAlertItems).catch((e) =>
        console.error("Failed to send low stock alert:", e)
      );
    }

    // 7. Record Analytics Telemetry Event
    prisma.analyticsEvent.create({
      data: {
        type: "ORDER_COMPLETE",
        path: "/checkout",
        metadata: JSON.stringify({ orderNumber: order.orderNumber, amount: order.totalAmount }),
      },
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      message: "Order placed successfully.",
      orderId: order.id,
      orderNumber: order.orderNumber,
      totalAmount: order.totalAmount,
    });
  } catch (error: any) {
    console.error("Checkout transaction error:", error);
    return NextResponse.json({ error: error.message || "Checkout failed." }, { status: 400 });
  }
}
