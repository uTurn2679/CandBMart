import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { sendOrderNotification } from "@/lib/notifications";

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized access. Please log in." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || "";
    const daysParam = searchParams.get("days");

    const query: any = {};

    // Filter by user unless they are admin or moderator (who can view orders list)
    if (user.role !== "ADMIN" && user.role !== "MODERATOR") {
      query.userId = user.id;
    }

    // Filter by order status if provided
    if (status) {
      query.orderStatus = status;
    }

    // By default for staff (admin/moderator), only show last 4 days unless specific timeframe or 'all' is requested
    const isStaff = user.role === "ADMIN" || user.role === "MODERATOR";
    const effectiveDays = daysParam !== null ? daysParam : (isStaff ? "4" : "all");
    if (effectiveDays && effectiveDays !== "all") {
      const numDays = parseInt(effectiveDays, 10);
      if (!isNaN(numDays) && numDays > 0) {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - numDays);
        cutoffDate.setHours(0, 0, 0, 0);
        query.createdAt = { gte: cutoffDate };
      }
    }

    const [orders, totalInDb] = await Promise.all([
      prisma.order.findMany({
        where: query,
        include: {
          items: {
            include: {
              product: {
                select: { 
                  sku: true,
                  images: {
                    take: 1,
                    orderBy: { displayOrder: "asc" }
                  }
                },
              },
            },
          },
          payment: true,
          moderator: {
            select: { id: true, name: true, username: true },
          },
          trackingHistory: true,
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.order.count(),
    ]);

    return NextResponse.json({ success: true, orders, totalInDb });
  } catch (error) {
    console.error("Error in orders index route:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// 2. POST: Manual Order Entry by Moderator or Admin (Phone/Chat orders with Bargain/Discount)
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "MODERATOR")) {
      return NextResponse.json({ error: "Unauthorized access." }, { status: 403 });
    }

    const body = await request.json();
    const {
      customerName,
      customerPhone,
      customerEmail,
      deliveryAddress,
      deliveryZone,
      deliveryCharge = 70,
      discountAmount = 0,
      paymentMethod = "COD",
      items = [],
    } = body;

    if (!customerName || !customerPhone || !deliveryAddress || !items.length) {
      return NextResponse.json({ error: "সকল প্রয়োজনীয় তথ্য পূরণ করুন।" }, { status: 400 });
    }

    const subtotal = items.reduce(
      (acc: number, item: any) => acc + Number(item.unitPrice || 0) * Number(item.quantity || 1),
      0
    );
    const discount = Math.max(0, Number(discountAmount || 0));
    const shipping = Math.max(0, Number(deliveryCharge || 0));
    const totalAmount = Math.max(0, subtotal - discount + shipping);

    const uniqueSuffix = Date.now().toString().slice(-6);
    const randomPart = Math.floor(1000 + Math.random() * 9000);
    const orderNumber = `BD-${uniqueSuffix}-${randomPart}`;

    const order = await prisma.order.create({
      data: {
        orderNumber,
        customerName,
        customerPhone,
        customerEmail: customerEmail || null,
        deliveryAddress,
        deliveryZone: deliveryZone || "INSIDE_DHAKA",
        subtotalAmount: subtotal,
        deliveryCharge: shipping,
        discountAmount: discount,
        totalAmount,
        orderStatus: "PENDING",
        paymentStatus: "PENDING",
        moderatorId: user.id,
        items: {
          create: items.map((item: any) => ({
            productName: item.productName || "Product",
            variantName: item.variantName || "Standard",
            quantity: Number(item.quantity || 1),
            unitPrice: Number(item.unitPrice || 0),
            totalPrice: Number(item.unitPrice || 0) * Number(item.quantity || 1),
          })),
        },
        payment: {
          create: {
            paymentMethod,
            paymentStatus: "PENDING",
            amountPaid: 0,
          },
        },
        trackingHistory: {
          create: {
            status: "PENDING",
            notes: `ম্যানুয়াল অর্ডার তৈরি করেছেন: ${user.name || user.username || user.role} (ছাড়/ডিসকাউন্ট: ${discount} ৳)`,
          },
        },
      },
      include: {
        items: true,
        payment: true,
      },
    });

    // Auto-send confirmation & official Cash Memo email with PDF attachment if customerEmail is provided!
    if (customerEmail && String(customerEmail).trim()) {
      try {
        await sendOrderNotification({
          orderNumber: order.orderNumber,
          customerName: order.customerName,
          customerPhone: order.customerPhone,
          customerEmail: String(customerEmail).trim(),
          totalAmount: order.totalAmount,
          status: "CONFIRMED",
        });
      } catch (notifErr) {
        console.error("Failed to auto-send order notification for manual order:", notifErr);
      }
    }

    return NextResponse.json({ success: true, order });
  } catch (error) {
    console.error("Failed to create manual order:", error);
    return NextResponse.json({ error: "অর্ডার তৈরি করতে সমস্যা হয়েছে।" }, { status: 500 });
  }
}
