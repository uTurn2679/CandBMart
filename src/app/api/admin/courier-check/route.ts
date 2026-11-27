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

        // Steadfast's active live score API endpoint returns real delivered_count & cancelled_count across Bangladesh
        const sfRes = await fetch(`https://portal.packzy.com/api/v1/fraud_check/score/${phone}`, {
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
          // Steadfast score endpoint returns: { delivered_count, cancelled_count, delivery_ratio, return_ratio, total_reports }
          const delivered = parseInt(sfJson.delivered_count ?? sfJson.total_delivered ?? sfJson.success ?? 0, 10);
          const cancelled = parseInt(sfJson.cancelled_count ?? sfJson.total_cancelled ?? sfJson.cancelled ?? 0, 10);
          const total = delivered + cancelled;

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

    // 4. Combined Aggregation (Completed Courier + Internal Store History)
    // NOTE: Pending orders that are currently in progress must NOT count as delivery failures!
    const completedDelivered = steadfastData.deliveredParcels + internalDelivered;
    const completedCancelled = steadfastData.cancelledParcels + internalCancelled;
    const completedTotal = completedDelivered + completedCancelled;
    const allParcelsTotal = completedTotal + internalPending;

    const deliverySuccessRate =
      completedTotal > 0 ? Math.round((completedDelivered / completedTotal) * 100) : 100;
    const returnRate =
      completedTotal > 0 ? Math.round((completedCancelled / completedTotal) * 100) : 0;

    // 5. Intelligent Fraud Risk Assessment Algorithm
    // High Risk should ONLY show when customer genuinely does NOT receive products or has high returns!
    let riskLevel: "SAFE" | "MODERATE" | "HIGH_RISK" | "NORMAL" = "NORMAL";
    let riskTitle = "স্বাভাবিক / সাধারণ গ্রাহক (Normal)";
    let recommendation = "এই নম্বরে কোনো নেতিবাচক রিটার্ন রেকর্ড নেই। স্বাভাবিক নিয়মে অর্ডার প্রসেস করুন।";
    let riskColor: "emerald" | "amber" | "rose" | "blue" = "emerald";

    // CASE 1: High Risk (Customer never receives products OR has frequent/high returns)
    if (
      (completedDelivered === 0 && completedCancelled >= 1) ||
      (completedCancelled >= 2 && returnRate >= 40) ||
      (completedCancelled >= 3)
    ) {
      riskLevel = "HIGH_RISK";
      riskTitle = "উচ্চ ঝুঁকিপূর্ণ ও ভুয়া অর্ডারের সম্ভাবনা (High Risk)";
      recommendation = `সতর্কতা! এই গ্রাহকের রিটার্ন সংখ্যা বেশি (${completedCancelled} টি রিটার্ন, সাকসেস মাত্র ${deliverySuccessRate}%)। পণ্য রিসিভ না করার ঝুঁকি রয়েছে। ডেলিভারি চার্জ অগ্রিম নেওয়া বা ফোনে নিশ্চিত হওয়া বাঞ্ছনীয়।`;
      riskColor = "rose";
    }
    // CASE 2: Moderate Risk (Customer has some cancellations, but also has successfully received orders)
    else if (completedCancelled >= 1 && returnRate >= 20) {
      riskLevel = "MODERATE";
      riskTitle = "মাঝারি ঝুঁকি (Moderate Risk)";
      recommendation = `এই গ্রাহকের কুরিয়ারে কিছু রিটার্ন রেকর্ড রয়েছে (${completedCancelled} টি রিটার্ন)। পার্সেল পাঠানোর আগে ফোনে কথা বলে ঠিকানা নিশ্চিত করুন।`;
      riskColor = "amber";
    }
    // CASE 3: Low Risk / Safe Buyer (Good delivery history, zero or very low cancellations)
    else if (completedDelivered >= 1 && (completedCancelled === 0 || returnRate < 20)) {
      riskLevel = "SAFE";
      riskTitle = "ঝুঁকিমুক্ত ও বিশ্বস্ত গ্রাহক (Low Risk)";
      recommendation = `নিরাপদ গ্রাহক! সফলভাবে পার্সেল রিসিভ করার হার ${deliverySuccessRate}%, রিটার্ন মাত্র ${completedCancelled} টি। ক্যাশ অন ডেলিভারিতে নিশ্চিন্তে পাঠানো যাবে।`;
      riskColor = "emerald";
    }
    // CASE 4: Normal / New Customer (0 cancellations, no negative track record)
    else {
      riskLevel = "NORMAL";
      riskTitle = "স্বাভাবিক / সাধারণ গ্রাহক (Normal)";
      recommendation = "এই নম্বরে কোনো নেতিবাচক রিটার্ন হিস্ট্রি নেই। নিশ্চিন্তে অর্ডার প্রসেস করুন।";
      riskColor = "emerald";
    }

    return NextResponse.json({
      success: true,
      phone,
      riskLevel,
      riskTitle,
      riskColor,
      recommendation,
      stats: {
        totalParcels: allParcelsTotal,
        deliveredParcels: completedDelivered,
        cancelledParcels: completedCancelled,
        deliverySuccessRate: `${deliverySuccessRate}%`,
        returnRate: `${returnRate}%`,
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
