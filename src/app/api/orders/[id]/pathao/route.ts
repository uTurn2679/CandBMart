import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getPathaoConfig, getPathaoAccessToken, getPathaoBaseUrl, mapPathaoStatusToInternal } from "@/lib/pathao";
import { sendOrderNotification } from "@/lib/notifications";

export const dynamic = "force-dynamic";

// 1. POST: Send order directly to Pathao Courier
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const orderId = id;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true, trackingHistory: true },
    });

    if (!order) {
      return NextResponse.json({ success: false, error: "Order not found" }, { status: 404 });
    }

    const config = await getPathaoConfig();
    if (!config) {
      return NextResponse.json({
        success: false,
        error: "Pathao API credentials (Client ID / Secret) not configured in Admin Settings.",
      }, { status: 400 });
    }

    const accessToken = await getPathaoAccessToken(config);
    if (!accessToken) {
      return NextResponse.json({
        success: false,
        error: "Failed to authenticate with Pathao API. Please verify Username and Password.",
      }, { status: 401 });
    }

    const baseUrl = getPathaoBaseUrl(config.isSandbox);

    // If store_id not configured, fetch merchant's default store
    let storeId = config.storeId;
    if (!storeId) {
      try {
        const storeRes = await fetch(`${baseUrl}/aladdin/api/v1/stores`, {
          headers: {
            "Authorization": `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        });
        const storeData = await storeRes.json();
        if (storeData?.data?.data?.[0]?.store_id) {
          storeId = String(storeData.data.data[0].store_id);
        }
      } catch (e) {
        console.error("Could not auto-fetch store id:", e);
      }
    }

    const totalQty = order.items.reduce((sum, item) => sum + item.quantity, 0) || 1;
    const itemsDescription = order.items.map((i) => `${i.productName} (${i.quantity})`).join(", ");

    const pathaoPayload = {
      store_id: storeId ? parseInt(storeId, 10) : undefined,
      merchant_order_id: order.orderNumber,
      recipient_name: order.customerName,
      recipient_phone: order.customerPhone.replace(/\D/g, "").slice(-11),
      recipient_address: order.deliveryAddress,
      delivery_type: 48, // 48 hrs standard delivery
      item_type: 2, // 2 = Parcel
      special_instruction: "সতর্কতার সাথে হ্যান্ডেল করুন। ডেলিভারির পূর্বে কল করুন।",
      item_quantity: totalQty,
      item_weight: "0.5",
      item_description: itemsDescription.slice(0, 150),
      amount_to_collect: order.paymentStatus === "PAID" ? 0 : Number(order.totalAmount),
    };

    const res = await fetch(`${baseUrl}/aladdin/api/v1/orders`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
      body: JSON.stringify(pathaoPayload),
    });

    const data = await res.json();

    if (res.ok && data?.data?.consignment_id) {
      const consignmentId = data.data.consignment_id;
      const orderStatus = data.data.order_status || "Pickup Requested";

      // Save to tracking history
      await prisma.orderTracking.create({
        data: {
          orderId: order.id,
          status: "SHIPPED",
          notes: `পাঠাও কুরিয়ারে বুকিং সম্পন্ন। কনসাইনমেন্ট আইডি: ${consignmentId} | স্ট্যাটাস: ${orderStatus}`,
        },
      });

      await prisma.order.update({
        where: { id: order.id },
        data: { orderStatus: "SHIPPED" },
      });

      // Auto-notify customer via SMS / Email
      sendOrderNotification({
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        customerEmail: order.customerEmail || null,
        totalAmount: Number(order.totalAmount),
        status: "SHIPPED",
        courierName: "পাঠাও কুরিয়ার",
        trackingCode: consignmentId,
      }).catch((e) => console.error("Notification dispatch error on Pathao create:", e));

      return NextResponse.json({
        success: true,
        consignmentId,
        orderStatus,
        message: "Order successfully sent to Pathao Courier!",
      });
    }

    console.error("Pathao create order error:", data);
    return NextResponse.json({
      success: false,
      error: data?.message || data?.errors || "Failed to create order in Pathao",
    }, { status: 400 });
  } catch (error: any) {
    console.error("Error sending order to Pathao:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// 2. GET: Live status fetch on demand from Pathao
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const order = await prisma.order.findUnique({
      where: { id },
      include: { trackingHistory: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Check if there is a Pathao consignment ID in tracking history
    const pathaoHistory = order.trackingHistory.find((t) => t.notes && t.notes.includes("কনসাইনমেন্ট আইডি:"));
    const match = pathaoHistory?.notes?.match(/কনসাইনমেন্ট আইডি:\s*([A-Za-z0-9_-]+)/);
    const consignmentId = match ? match[1] : null;

    if (!consignmentId) {
      return NextResponse.json({
        success: true,
        isPathao: false,
        message: "Order has not been dispatched via Pathao yet",
      });
    }

    const config = await getPathaoConfig();
    if (!config) {
      return NextResponse.json({ success: false, error: "Pathao config missing" });
    }

    const token = await getPathaoAccessToken(config);
    if (!token) {
      return NextResponse.json({ success: false, error: "Failed to get Pathao token" });
    }

    const baseUrl = getPathaoBaseUrl(config.isSandbox);
    const res = await fetch(`${baseUrl}/aladdin/api/v1/orders/${consignmentId}`, {
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    const data = await res.json();
    if (res.ok && data?.data) {
      return NextResponse.json({
        success: true,
        isPathao: true,
        consignmentId,
        pathaoData: data.data,
      });
    }

    return NextResponse.json({ success: false, error: "Could not fetch Pathao status" });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
