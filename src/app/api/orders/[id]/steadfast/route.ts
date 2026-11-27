import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendOrderNotification } from "@/lib/notifications";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const orderId = id;
    if (!orderId) {
      return NextResponse.json({ success: false, error: "Order ID missing" }, { status: 400 });
    }

    // 1. Fetch Order Details
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { trackingHistory: true }
    });

    if (!order) {
      return NextResponse.json({ success: false, error: "Order not found" }, { status: 404 });
    }

    // 2. Fetch Steadfast Settings
    const settings = await prisma.systemSetting.findMany({
      where: { key: { in: ["STEADFAST_API_KEY", "STEADFAST_SECRET_KEY"] } },
    });
    
    const configMap: Record<string, string> = {};
    settings.forEach((s) => {
      configMap[s.key] = s.value;
    });

    const apiKey = configMap["STEADFAST_API_KEY"];
    const secretKey = configMap["STEADFAST_SECRET_KEY"];

    if (!apiKey || !secretKey) {
      return NextResponse.json({ success: false, error: "Steadfast API Key or Secret Key is missing in Settings." }, { status: 400 });
    }

    // 3. Send request to Steadfast API
    const customerNoteEntry = order.trackingHistory.find(t => t.status === "NOTE");
    const customerNote = customerNoteEntry ? customerNoteEntry.notes : "";

    const addressParts = order.deliveryAddress.split(",").map(s => s.trim());
    const thana = addressParts.length >= 3 ? addressParts[addressParts.length - 2] : "";
    const district = addressParts.length >= 3 ? addressParts[addressParts.length - 1] : "";

    const finalNote = customerNote ? `Police Station: ${thana} - ${customerNote}` : (thana ? `Police Station: ${thana}` : "N/A");

    const steadfastPayload = {
      invoice: order.orderNumber,
      recipient_name: order.customerName,
      recipient_phone: order.customerPhone.replace(/\D/g, '').slice(-11),
      recipient_address: order.deliveryAddress,
      cod_amount: Number(order.totalAmount),
      note: finalNote,
      nearest_police_station: thana,
      recipient_city: district,
      recipient_zone: thana,
      recipient_area: thana
    };

    const response = await fetch("https://portal.packzy.com/api/v1/create_order", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Api-Key": apiKey,
        "Secret-Key": secretKey
      },
      body: JSON.stringify(steadfastPayload)
    });

    const data = await response.json();

    if (response.ok && data.status === 200) {
      const trackingCode = data.consignment?.tracking_code || "Unknown";
      
      // 4. Update order tracking history
      await prisma.orderTracking.create({
        data: {
          orderId: order.id,
          status: "SENT_TO_STEADFAST",
          notes: `Sent to Steadfast Courier. Tracking Code: ${trackingCode}`,
        }
      });

      // Auto-notify customer via SMS / Email
      sendOrderNotification({
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        customerEmail: order.customerEmail || null,
        totalAmount: Number(order.totalAmount),
        status: "SHIPPED",
        courierName: "স্টেডফাস্ট কুরিয়ার (Steadfast)",
        trackingCode: trackingCode,
      }).catch((e) => console.error("Notification dispatch error on Steadfast create:", e));

      return NextResponse.json({ success: true, trackingCode });
    } else {
      console.error("Steadfast API Error:", data);
      return NextResponse.json({ 
        success: false, 
        error: data.message || "Failed to create parcel in Steadfast" 
      }, { status: 400 });
    }

  } catch (error: any) {
    console.error("Error sending to Steadfast:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
