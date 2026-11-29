import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    // 1. Fetch Steadfast API credentials from Settings or use confirmed merchant credentials
    let apiKey = "jptvehnmm3jz6y18ohbyrwtx14ey0avt";
    let secretKey = "8kbx087tc3hny5yz25mp7ybn";

    try {
      const apiKeySetting = await prisma.systemSetting.findUnique({
        where: { key: "STEADFAST_API_KEY" },
      });
      const secretKeySetting = await prisma.systemSetting.findUnique({
        where: { key: "STEADFAST_SECRET_KEY" },
      });

      if (apiKeySetting?.value) apiKey = apiKeySetting.value.trim();
      if (secretKeySetting?.value) secretKey = secretKeySetting.value.trim();
    } catch (dbErr) {
      console.warn("Could not read credentials from settings table, using stored merchant keys:", dbErr);
    }

    if (!apiKey || !secretKey) {
      return NextResponse.json(
        { success: false, message: "Steadfast API Key বা Secret Key পাওয়া যায়নি।" },
        { status: 400 }
      );
    }

    const headers = {
      "Api-Key": apiKey,
      "Secret-Key": secretKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    };

    const host = "https://portal.packzy.com/api/v1";

    // 2. Fetch recent payment batches (pages 1 to 15 in parallel chunks)
    let allPaymentBatches: any[] = [];
    let pageChunk = 1;

    while (pageChunk <= 15) {
      const pages = [pageChunk, pageChunk + 1, pageChunk + 2];
      const pageResults = await Promise.all(
        pages.map((p) =>
          fetch(`${host}/payments?page=${p}`, {
            method: "GET",
            headers,
          })
            .then((res) => (res.ok ? res.json() : { payments: [] }))
            .catch(() => ({ payments: [] }))
        )
      );

      let reachedEnd = false;
      for (const json of pageResults) {
        const paymentsData = Array.isArray(json.payments)
          ? json.payments
          : Array.isArray(json.payments?.data)
          ? json.payments.data
          : [];

        if (!paymentsData || paymentsData.length === 0) {
          reachedEnd = true;
          break;
        }

        allPaymentBatches.push(...paymentsData);
        if (paymentsData.length < 10) {
          reachedEnd = true;
          break;
        }
      }

      if (reachedEnd) break;
      pageChunk += 3;
    }

    // 3. For each batch, fetch consignments concurrently in chunks of 5
    let totalConsignments = 0;
    let newOrdersCreated = 0;
    let existingOrdersUpdated = 0;
    const uniquePhones = new Set<string>();

    // Load existing order numbers in memory for ultra-fast checks
    const existingOrdersList = await prisma.order.findMany({
      select: { id: true, orderNumber: true },
    });
    const existingOrderMap = new Map<string, string>();
    for (const o of existingOrdersList) {
      existingOrderMap.set(o.orderNumber, o.id);
    }

    // Process batches in chunks of 6 to prevent connection saturation
    const chunkSize = 6;
    for (let i = 0; i < allPaymentBatches.length; i += chunkSize) {
      const batchSlice = allPaymentBatches.slice(i, i + chunkSize);

      const batchResults = await Promise.all(
        batchSlice.map(async (batch) => {
          const batchId = batch.payment_id || batch.id;
          if (!batchId) return [];
          try {
            const batchRes = await fetch(`${host}/payments/${batchId}`, {
              method: "GET",
              headers,
            });
            if (!batchRes.ok) return [];
            const batchJson = await batchRes.json();
            return batchJson.payment?.consignments || [];
          } catch {
            return [];
          }
        })
      );

      // Process consignments from this chunk
      for (const consignments of batchResults) {
        for (const c of consignments) {
          totalConsignments++;

          const rawPhone = String(c.recipient_phone || "").replace(/\D/g, "");
          const cleanPhone = rawPhone.length >= 11 ? rawPhone.slice(-11) : rawPhone || "01700000000";
          uniquePhones.add(cleanPhone);

          const orderNum = c.tracking_code || `SF-${c.consignment_id}`;
          const codAmount = parseFloat(c.cod_amount) || 0;
          const statusLower = String(c.status || "").toLowerCase();

          let orderStatus = "SHIPPED";
          let paymentStatus = "PENDING";

          if (statusLower === "delivered") {
            orderStatus = "DELIVERED";
            paymentStatus = "PAID";
          } else if (statusLower === "cancelled" || statusLower === "returned") {
            orderStatus = "CANCELLED";
            paymentStatus = "FAILED";
          }

          const recipientAddress = c.recipient_address || "বাংলাদেশ";
          const isInsideDhaka =
            recipientAddress.toLowerCase().includes("dhaka") || recipientAddress.includes("ঢাকা");

          const createdAtDate = c.created_at ? new Date(c.created_at) : new Date();

          const existingId = existingOrderMap.get(orderNum);

          if (!existingId) {
            const created = await prisma.order.create({
              data: {
                orderNumber: orderNum,
                customerName: c.recipient_name || "সম্মানিত কাস্টমার",
                customerPhone: cleanPhone,
                deliveryAddress: recipientAddress,
                deliveryZone: isInsideDhaka ? "INSIDE_DHAKA" : "OUTSIDE_DHAKA",
                subtotalAmount: codAmount,
                deliveryCharge: 0,
                discountAmount: 0,
                totalAmount: codAmount,
                orderStatus,
                paymentStatus,
                createdAt: isNaN(createdAtDate.getTime()) ? new Date() : createdAtDate,
                items: {
                  create: [
                    {
                      productName: c.note ? `Steadfast পার্সেল (${c.note})` : "Steadfast কুরিয়ার পার্সেল",
                      unitPrice: codAmount,
                      quantity: 1,
                      totalPrice: codAmount,
                    },
                  ],
                },
              },
            });
            existingOrderMap.set(orderNum, created.id);
            newOrdersCreated++;
          } else {
            await prisma.order.update({
              where: { id: existingId },
              data: {
                orderStatus,
                paymentStatus,
                customerName: c.recipient_name || undefined,
                deliveryAddress: recipientAddress || undefined,
              },
            });
            existingOrdersUpdated++;
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: `Steadfast থেকে সর্বমোট ${totalConsignments}টি পার্সেলের তথ্য ও ডেলিভারি হিসাব সফলভাবে সিঙ্ক করা হয়েছে!`,
      data: {
        totalBatches: allPaymentBatches.length,
        totalConsignments,
        newOrdersCreated,
        existingOrdersUpdated,
        uniqueBuyers: uniquePhones.size,
      },
    });
  } catch (error: any) {
    console.error("Steadfast sync error:", error);
    return NextResponse.json(
      { success: false, message: error.message || "সিঙ্ক করার সময় সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}
