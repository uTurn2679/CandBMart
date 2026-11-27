import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { mapPathaoStatusToInternal } from "@/lib/pathao";
import { sendOrderNotification } from "@/lib/notifications";

export const dynamic = "force-dynamic";

/**
 * Pathao Webhook Receiver
 * Pathao sends real-time POST requests whenever parcel lifecycle/location changes.
 * This endpoint updates the DB automatically without any manual intervention from Admin!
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

    console.log("Received Pathao Webhook Event:", JSON.stringify(body, null, 2));

    // Handle Pathao initial integration verification ping
    if (body.event === "webhook_integration") {
      const secretSetting = await prisma.systemSetting.findUnique({
        where: { key: "PATHAO_WEBHOOK_SECRET" },
      });
      const integrationSecret = secretSetting?.value || "";

      return new NextResponse(
        JSON.stringify({ success: true, message: "Webhook verified successfully" }),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json",
            "X-Pathao-Merchant-Webhook-Integration-Secret": integrationSecret,
          },
        }
      );
    }

    const consignmentId = body.consignment_id;
    const merchantOrderId = body.merchant_order_id;
    const pathaoStatus = body.order_status || body.event || "";
    const hubLocation = body.hub_name || body.location || body.current_location || "";
    const updatedTime = body.pathao_updated_at || new Date().toISOString();

    if (!consignmentId && !merchantOrderId) {
      return NextResponse.json({ error: "Missing consignment or order identifier" }, { status: 400 });
    }

    // Find the corresponding Order in our database
    const orConditions: any[] = [];
    if (merchantOrderId) {
      orConditions.push({ orderNumber: merchantOrderId });
      orConditions.push({ id: merchantOrderId });
    }
    if (consignmentId) {
      orConditions.push({
        trackingHistory: {
          some: {
            notes: { contains: consignmentId },
          },
        },
      });
    }

    const order = await prisma.order.findFirst({
      where: { OR: orConditions },
      include: { trackingHistory: true, payment: true },
    });

    if (!order) {
      console.warn(`Order not found for Pathao webhook: OrderId=${merchantOrderId}, Consignment=${consignmentId}`);
      return NextResponse.json({ success: true, warning: "Order not tracked yet" });
    }

    // Convert Pathao status to Bangla and internal status
    const mapped = mapPathaoStatusToInternal(pathaoStatus);

    let locationNote = mapped.banglaDetail;
    if (hubLocation) {
      locationNote += ` [কুরিয়ার অবস্থান: ${hubLocation}]`;
    }
    if (consignmentId) {
      locationNote += ` (কনসাইনমেন্ট: ${consignmentId})`;
    }

    // 1. Create a tracking timeline history entry
    await prisma.orderTracking.create({
      data: {
        orderId: order.id,
        status: mapped.orderStatus,
        notes: locationNote,
      },
    });

    // 2. Update order status and payment status if delivered
    const updateData: any = {
      orderStatus: mapped.orderStatus,
    };

    if (mapped.paymentStatus === "PAID" && order.paymentStatus !== "PAID") {
      updateData.paymentStatus = "PAID";
      if (order.payment) {
        await prisma.payment.update({
          where: { orderId: order.id },
          data: {
            paymentStatus: "VERIFIED",
            verifiedAt: new Date(),
          },
        });
      }
    }

    await prisma.order.update({
      where: { id: order.id },
      data: updateData,
    });

    // Auto-send SMS/Email notification on courier status change
    if (["SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"].includes(mapped.orderStatus)) {
      sendOrderNotification({
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        customerEmail: order.customerEmail || null,
        totalAmount: order.totalAmount,
        status: mapped.orderStatus as any,
        courierName: "পাঠাও কুরিয়ার",
        trackingCode: consignmentId || undefined,
        currentLocation: hubLocation || undefined,
        notes: mapped.banglaDetail,
      }).catch((e) => console.error("Notification error on Pathao webhook:", e));
    }

    console.log(`Successfully auto-synced Order #${order.orderNumber} with Pathao: ${mapped.orderStatus}`);

    return NextResponse.json({
      success: true,
      orderNumber: order.orderNumber,
      newStatus: mapped.orderStatus,
    });
  } catch (error) {
    console.error("Pathao webhook processing error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// GET route for simple browser test or health check
export async function GET() {
  return NextResponse.json({
    status: "Active",
    service: "Grihokathon Pathao Courier Live Webhook Listener",
    timestamp: new Date().toISOString(),
  });
}
