import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { sendOrderNotification } from "@/lib/notifications";

export const dynamic = "force-dynamic";

/**
 * Steadfast Courier Real-Time Webhook Receiver
 * Steadfast calls this endpoint automatically whenever a parcel's delivery status changes.
 * URL to configure in Steadfast Merchant panel: https://<your-domain>/api/webhooks/steadfast
 */
export async function POST(request: Request) {
  try {
    const rawPayload = await request.text();
    let body: any = {};
    try {
      body = JSON.parse(rawPayload);
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    console.log("Received Steadfast Webhook Event:", JSON.stringify(body, null, 2));

    const trackingCode = body.tracking_code || body.consignment?.tracking_code || "";
    const consignmentId = body.consignment_id || body.consignment?.consignment_id || "";
    const invoice = body.invoice || body.consignment?.invoice || "";
    const rawStatus = String(body.status || body.delivery_status || body.consignment?.status || "").toLowerCase();

    if (!trackingCode && !consignmentId && !invoice) {
      return NextResponse.json(
        { success: false, message: "Missing tracking code or consignment identifier" },
        { status: 400 }
      );
    }

    // Map Steadfast status to internal order & payment status
    let orderStatus = "SHIPPED";
    let paymentStatus = "PENDING";
    let banglaStatusNote = "কুরিয়ারে আছে";

    if (rawStatus === "delivered" || rawStatus === "partial_delivered") {
      orderStatus = "DELIVERED";
      paymentStatus = "PAID";
      banglaStatusNote = "সফলভাবে কাস্টমারের কাছে ডেলিভারি সম্পন্ন হয়েছে";
    } else if (rawStatus === "cancelled" || rawStatus === "returned") {
      orderStatus = "CANCELLED";
      paymentStatus = "FAILED";
      banglaStatusNote = "ডেলিভারি ব্যর্থ / কাস্টমার পার্সেল গ্রহণ করেনি (রিটার্ন)";
    } else if (rawStatus === "in_review") {
      orderStatus = "PROCESSING";
      paymentStatus = "PENDING";
      banglaStatusNote = "অর্ডার রিভিউ ও প্রসেসিংয়ে রয়েছে";
    } else if (rawStatus === "hold") {
      orderStatus = "SHIPPED";
      paymentStatus = "PENDING";
      banglaStatusNote = "পার্সেল কুরিয়ার হাবে হোল্ড রাখা হয়েছে";
    } else if (rawStatus === "pending") {
      orderStatus = "PENDING";
      paymentStatus = "PENDING";
      banglaStatusNote = "পেন্ডিং রিকোয়েস্ট";
    }

    // 1. Find matching order in DB
    const searchConditions: any[] = [];
    if (trackingCode) {
      searchConditions.push({ orderNumber: trackingCode });
      searchConditions.push({
        trackingHistory: { some: { notes: { contains: trackingCode } } },
      });
    }
    if (invoice) {
      searchConditions.push({ orderNumber: invoice });
    }
    if (consignmentId) {
      searchConditions.push({ orderNumber: `SF-${consignmentId}` });
      searchConditions.push({
        trackingHistory: { some: { notes: { contains: String(consignmentId) } } },
      });
    }

    let order = await prisma.order.findFirst({
      where: { OR: searchConditions },
      include: { trackingHistory: true, payment: true },
    });

    // 2. If order exists, update status and append timeline
    if (order) {
      await prisma.order.update({
        where: { id: order.id },
        data: {
          orderStatus,
          paymentStatus,
          updatedAt: new Date(),
        },
      });

      await prisma.orderTracking.create({
        data: {
          orderId: order.id,
          status: orderStatus,
          notes: `Steadfast রিয়েল-টাইম অটো-আপডেট: ${banglaStatusNote} (স্ট্যাটাস: ${rawStatus || "updated"})`,
        },
      });

      // Send delivery notification if delivered
      if (orderStatus === "DELIVERED") {
        sendOrderNotification({
          orderNumber: order.orderNumber,
          customerName: order.customerName,
          customerPhone: order.customerPhone,
          customerEmail: order.customerEmail || null,
          totalAmount: Number(order.totalAmount),
          status: "DELIVERED",
          courierName: "স্টেডফাস্ট কুরিয়ার (Steadfast)",
          trackingCode: trackingCode || order.orderNumber,
        }).catch((e) => console.error("Notification dispatch error on Steadfast webhook delivered:", e));
      }

      return NextResponse.json({
        success: true,
        message: `Order #${order.orderNumber} successfully updated to ${orderStatus}`,
      });
    }

    // 3. If order doesn't exist yet (created directly inside Steadfast App), create it in our DB!
    const recipientName = body.recipient_name || body.consignment?.recipient_name || "সম্মানিত কাস্টমার";
    const rawPhone = String(body.recipient_phone || body.consignment?.recipient_phone || "").replace(/\D/g, "");
    const cleanPhone = rawPhone.length >= 11 ? rawPhone.slice(-11) : rawPhone || "01700000000";
    const address = body.recipient_address || body.consignment?.recipient_address || "বাংলাদেশ";
    const codAmount = parseFloat(body.cod_amount || body.consignment?.cod_amount || "0") || 0;
    const isInsideDhaka = address.toLowerCase().includes("dhaka") || address.includes("ঢাকা");

    const newOrderNumber = trackingCode || invoice || `SF-${consignmentId || Date.now()}`;

    const createdOrder = await prisma.order.create({
      data: {
        orderNumber: newOrderNumber,
        customerName: recipientName,
        customerPhone: cleanPhone,
        deliveryAddress: address,
        deliveryZone: isInsideDhaka ? "INSIDE_DHAKA" : "OUTSIDE_DHAKA",
        subtotalAmount: codAmount,
        deliveryCharge: 0,
        discountAmount: 0,
        totalAmount: codAmount,
        orderStatus,
        paymentStatus,
        items: {
          create: [
            {
              productName: "Steadfast কুরিয়ার পার্সেল",
              unitPrice: codAmount,
              quantity: 1,
              totalPrice: codAmount,
            },
          ],
        },
        trackingHistory: {
          create: [
            {
              status: orderStatus,
              notes: `Steadfast থেকে রিয়েল-টাইমে স্বয়ংক্রিয়ভাবে ইমপোর্টকৃত: ${banglaStatusNote}`,
            },
          ],
        },
      },
    });

    return NextResponse.json({
      success: true,
      message: `New parcel #${newOrderNumber} created and synced in database`,
      orderId: createdOrder.id,
    });
  } catch (error: any) {
    console.error("Error processing Steadfast webhook:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to process Steadfast webhook" },
      { status: 500 }
    );
  }
}
