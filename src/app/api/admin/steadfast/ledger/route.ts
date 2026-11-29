import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

const STEADFAST_BASE_URL = "https://portal.packzy.com/api/v1";

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "MODERATOR")) {
      return NextResponse.json({ error: "Unauthorized access." }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const daysParam = parseInt(searchParams.get("days") || "1", 10);
    const querySearch = (searchParams.get("search") || "").trim().toLowerCase();

    // 1. Fetch Live Current Balance directly from Steadfast
    let currentBalance = 0;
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
    } catch {}

    try {
      const balanceRes = await fetch(`${STEADFAST_BASE_URL}/get_balance`, {
        method: "GET",
        headers: {
          "Api-Key": apiKey,
          "Secret-Key": secretKey,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
      });
      if (balanceRes.ok) {
        const balanceJson = await balanceRes.json();
        currentBalance = Number(balanceJson.current_balance || 0);
      }
    } catch (balErr) {
      console.warn("Failed to fetch balance from Steadfast:", balErr);
    }

    // 2. Calculate Start Date for the selected timeframe (1 / 7 / 30 days)
    const now = new Date();
    let startDate: Date;

    if (daysParam === 1) {
      // Last 1 Day / Today (since 00:00:00 of today)
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    } else {
      // 7 or 30 days
      startDate = new Date(now.getTime() - daysParam * 24 * 60 * 60 * 1000);
    }

    // 3. Load orders in this timeframe
    const orders = await prisma.order.findMany({
      where: {
        createdAt: { gte: startDate },
      },
      select: {
        id: true,
        orderNumber: true,
        customerName: true,
        customerPhone: true,
        deliveryAddress: true,
        totalAmount: true,
        orderStatus: true,
        paymentStatus: true,
        createdAt: true,
        items: {
          select: {
            productName: true,
            quantity: true,
            unitPrice: true,
            totalPrice: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // 4. Calculate Delivered, Cancelled/Returned, and Pending for this timeframe
    let deliveredCount = 0;
    let deliveredAmount = 0;
    let cancelledCount = 0;
    let cancelledAmount = 0;
    let pendingCount = 0;
    let pendingAmount = 0;

    const formattedList = [];

    for (const ord of orders) {
      const s = String(ord.orderStatus || "").toUpperCase();
      const amt = Number(ord.totalAmount || 0);

      const isDelivered = s === "DELIVERED";
      const isCancelled = s === "CANCELLED" || s === "RETURNED" || s === "FAILED";
      const isPending = !isDelivered && !isCancelled;

      if (isDelivered) {
        deliveredCount++;
        deliveredAmount += amt;
      } else if (isCancelled) {
        cancelledCount++;
        cancelledAmount += amt;
      } else {
        pendingCount++;
        pendingAmount += amt;
      }

      const itemsSummary = (ord.items || [])
        .map((it) => `${it.productName} (x${it.quantity})`)
        .join(", ");

      const itemRecord = {
        id: ord.id,
        orderNumber: ord.orderNumber,
        customerName: ord.customerName || "Customer",
        customerPhone: ord.customerPhone || "N/A",
        deliveryAddress: ord.deliveryAddress || "বাংলাদেশ",
        totalAmount: amt,
        orderStatus: ord.orderStatus,
        paymentStatus: ord.paymentStatus,
        itemsSummary: itemsSummary || "পার্সেল আইটেম",
        createdAt: ord.createdAt,
        type: isDelivered ? "DELIVERED" : isCancelled ? "CANCELLED" : "PENDING",
      };

      // Search filter if provided
      if (querySearch) {
        const matches =
          itemRecord.orderNumber.toLowerCase().includes(querySearch) ||
          itemRecord.customerPhone.toLowerCase().includes(querySearch) ||
          itemRecord.customerName.toLowerCase().includes(querySearch) ||
          itemRecord.deliveryAddress.toLowerCase().includes(querySearch);
        if (matches) {
          formattedList.push(itemRecord);
        }
      } else {
        formattedList.push(itemRecord);
      }
    }

    return NextResponse.json({
      success: true,
      timeframeDays: daysParam,
      currentBalance,
      metrics: {
        deliveredCount,
        deliveredAmount,
        cancelledCount,
        cancelledAmount,
        pendingCount,
        pendingAmount,
        totalOrders: orders.length,
      },
      orders: formattedList,
    });
  } catch (error: any) {
    console.error("Steadfast ledger route error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to load Steadfast ledger." },
      { status: 500 }
    );
  }
}
