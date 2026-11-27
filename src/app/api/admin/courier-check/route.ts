import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawPhone = searchParams.get("phone");

    if (!rawPhone) {
      return NextResponse.json({ error: "Phone number is required." }, { status: 400 });
    }

    // Normalize phone number to 11 digits (e.g. 017XXXXXXXX)
    const digitsOnly = rawPhone.replace(/\D/g, "");
    let phone = digitsOnly;
    if (phone.startsWith("880")) {
      phone = "0" + phone.slice(3);
    } else if (!phone.startsWith("0") && phone.length === 10) {
      phone = "0" + phone;
    }

    if (phone.length < 11) {
      return NextResponse.json({ error: "Invalid Bangladeshi phone number (11 digits required)." }, { status: 400 });
    }
    phone = phone.slice(-11);

    // 1. Fetch Internal Order History from Database
    const internalOrders = await prisma.order.findMany({
      where: {
        customerPhone: {
          contains: phone.slice(-10),
        },
      },
      select: {
        id: true,
        orderNumber: true,
        orderStatus: true,
        totalAmount: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });

    const internalTotal = internalOrders.length;
    const internalDelivered = internalOrders.filter((o) => o.orderStatus === "DELIVERED").length;
    const internalCancelled = internalOrders.filter((o) => o.orderStatus === "CANCELLED").length;
    const internalPending = internalTotal - internalDelivered - internalCancelled;

    // 2. Fetch Steadfast Courier API Settings
    const settings = await prisma.systemSetting.findMany({
      where: {
        key: { in: ["STEADFAST_API_KEY", "STEADFAST_SECRET_KEY"] },
      },
    });

    const configMap: Record<string, string> = {};
    settings.forEach((s) => {
      configMap[s.key] = s.value;
    });

    const steadfastApiKey = configMap["STEADFAST_API_KEY"];
    const steadfastSecretKey = configMap["STEADFAST_SECRET_KEY"];

    let steadfastData: {
      checked: boolean;
      totalParcels: number;
      deliveredParcels: number;
      cancelledParcels: number;
      error?: string;
    } = {
      checked: false,
      totalParcels: 0,
      deliveredParcels: 0,
      cancelledParcels: 0,
    };

    // 3. Query Steadfast Courier Fraud / Delivery Check API if configured
    if (steadfastApiKey && steadfastSecretKey) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 6000);

        // Steadfast's official live API endpoint is hosted on portal.packzy.com
        const sfRes = await fetch(`https://portal.packzy.com/api/v1/fraud_check/${phone}`, {
          method: "GET",
          headers: {
            "Api-Key": steadfastApiKey,
            "Secret-Key": steadfastSecretKey,
            "Content-Type": "application/json",
            "Accept": "application/json",
          },
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (sfRes.ok) {
          const sfJson = await sfRes.json();
          // Steadfast typically returns: { status: 200, total_parcels: X, total_delivered: Y, total_cancelled: Z }
          const total = parseInt(sfJson.total_parcels ?? sfJson.total ?? sfJson.data?.total_parcels ?? 0, 10);
          const delivered = parseInt(sfJson.total_delivered ?? sfJson.success ?? sfJson.data?.total_delivered ?? 0, 10);
          const cancelled = parseInt(sfJson.total_cancelled ?? sfJson.cancelled ?? sfJson.data?.total_cancelled ?? 0, 10);

          steadfastData = {
            checked: true,
            totalParcels: isNaN(total) ? 0 : total,
            deliveredParcels: isNaN(delivered) ? 0 : delivered,
            cancelledParcels: isNaN(cancelled) ? 0 : cancelled,
          };
        } else if (sfRes.status === 401) {
          steadfastData.error = "INVALID_API_KEY";
        } else {
          steadfastData.error = `Steadfast API HTTP ${sfRes.status}`;
        }
      } catch (err: any) {
        steadfastData.error = err.name === "AbortError" ? "Steadfast API Timeout" : err.message;
      }
    } else {
      steadfastData.error = "NO_API_KEY";
    }

    // 4. Combined Aggregation (Multi-Courier + Internal Store History)
    const combinedTotal = steadfastData.totalParcels + internalTotal;
    const combinedDelivered = steadfastData.deliveredParcels + internalDelivered;
    const combinedCancelled = steadfastData.cancelledParcels + internalCancelled;

    const deliverySuccessRate =
      combinedTotal > 0 ? Math.round((combinedDelivered / combinedTotal) * 100) : null;
    const returnRate =
      combinedTotal > 0 ? Math.round((combinedCancelled / combinedTotal) * 100) : null;

    // 5. Fraud Risk Assessment Algorithm
    let riskLevel: "SAFE" | "MODERATE" | "HIGH_RISK" | "NEW" = "NEW";
    let riskTitle = "নতুন গ্রাহক (New Customer)";
    let recommendation = "এই নম্বরে আগের কোনো কুরিয়ার রেকর্ড পাওয়া যায়নি। প্রথম অর্ডারের জন্য ফোন দিয়ে ঠিকানা নিশ্চিত হোন।";
    let riskColor = "blue"; // blue, emerald, amber, rose

    if (combinedTotal === 0) {
      riskLevel = "NEW";
      riskTitle = "নতুন গ্রাহক (New Customer)";
      recommendation = "এই নম্বরে বিগত কোনো ডেলিভারি বা রিটার্ন রেকর্ড নেই। ফোন করে অর্ডার নিশ্চিত করুন।";
      riskColor = "blue";
    } else if (deliverySuccessRate !== null && deliverySuccessRate >= 80 && combinedCancelled <= 1) {
      riskLevel = "SAFE";
      riskTitle = "নিরাপদ গ্রাহক (Safe Buyer)";
      recommendation = `এই গ্রাহক কুরিয়ারে ${deliverySuccessRate}% পার্সেল সফলভাবে রিসিভ করেছেন। ক্যাশ অন ডেলিভারিতে নিশ্চিন্তে পাঠানো যাবে।`;
      riskColor = "emerald";
    } else if (deliverySuccessRate !== null && deliverySuccessRate >= 60) {
      riskLevel = "MODERATE";
      riskTitle = "মাঝারি ঝুঁকি (Moderate Risk)";
      recommendation = `এই নম্বরে কিছু রিটার্ন রয়েছে (${combinedCancelled} টি রিটার্ন)। পার্সেল পাঠানোর আগে ফোনে কথা বলে অর্ডার নিশ্চিত করুন।`;
      riskColor = "amber";
    } else {
      riskLevel = "HIGH_RISK";
      riskTitle = "উচ্চ ঝুঁকিপূর্ণ ও ভুয়া অর্ডারের সম্ভাবনা (High Risk)";
      recommendation = `সতর্কতা! এই গ্রাহকের রিটার্ন সংখ্যা বেশি (${combinedCancelled} টি ক্যানসেল/রিটার্ন, সাকসেস মাত্র ${deliverySuccessRate ?? 0}%)। ভুয়া অর্ডারের ক্ষতি এড়াতে ডেলিভারি চার্জ অগ্রিম (Advance) নেওয়ার পরামর্শ দেওয়া হচ্ছে।`;
      riskColor = "rose";
    }

    return NextResponse.json({
      success: true,
      phone,
      riskLevel,
      riskTitle,
      riskColor,
      recommendation,
      stats: {
        totalParcels: combinedTotal,
        deliveredParcels: combinedDelivered,
        cancelledParcels: combinedCancelled,
        deliverySuccessRate: deliverySuccessRate !== null ? `${deliverySuccessRate}%` : "N/A",
        returnRate: returnRate !== null ? `${returnRate}%` : "N/A",
        otherShopsDelivered: steadfastData.deliveredParcels,
        otherShopsCancelled: steadfastData.cancelledParcels,
        otherShopsTotal: steadfastData.totalParcels,
        internalDelivered,
        internalCancelled,
        internalTotal,
      },
      couriers: {
        steadfast: {
          checked: steadfastData.checked,
          configured: Boolean(steadfastApiKey && steadfastSecretKey),
          totalParcels: steadfastData.totalParcels,
          deliveredParcels: steadfastData.deliveredParcels,
          cancelledParcels: steadfastData.cancelledParcels,
          error: steadfastData.error,
        },
        internalStore: {
          ordersCount: internalTotal,
          deliveredCount: internalDelivered,
          cancelledCount: internalCancelled,
          pendingCount: internalPending,
        },
      },
    });
  } catch (error) {
    console.error("Error checking courier delivery record:", error);
    return NextResponse.json({ error: "Failed to check courier delivery record." }, { status: 500 });
  }
}
