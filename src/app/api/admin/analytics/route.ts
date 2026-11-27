import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized access." }, { status: 403 });
    }

    // 1. Load System Settings for Expenses and Operational Costs
    const settingsList = await prisma.systemSetting.findMany({
      where: {
        key: {
          in: [
            "DEFAULT_BUYING_COST_PERCENT",
            "MARKETING_COST_MONTHLY",
            "EMPLOYEE_FEES_MONTHLY",
            "OTHER_COSTS_MONTHLY",
            "RETURN_LOSS_PER_ORDER",
          ],
        },
      },
    });

    const config: Record<string, string> = {};
    settingsList.forEach((s) => {
      config[s.key] = s.value;
    });

    const defaultBuyingCostPercent = parseFloat(config["DEFAULT_BUYING_COST_PERCENT"] || "60");
    const marketingCostMonthly = parseFloat(config["MARKETING_COST_MONTHLY"] || "5000");
    const employeeFeesMonthly = parseFloat(config["EMPLOYEE_FEES_MONTHLY"] || "15000");
    const otherCostsMonthly = parseFloat(config["OTHER_COSTS_MONTHLY"] || "3000");
    const returnLossPerOrder = parseFloat(config["RETURN_LOSS_PER_ORDER"] || "120");

    // 2. Load all orders with items and products
    const orders = await prisma.order.findMany({
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                costPrice: true,
                price: true,
                images: { select: { imageUrl: true }, take: 1 },
                category: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const now = new Date();

    // 3. Define Segmentation Configs: Daily, Weekly, Monthly, Yearly
    const segmentConfigs = [
      {
        key: "daily" as const,
        label: "দৈনিক (Daily)",
        periodDescription: "আজকের সার্বিক হিসাব (Today)",
        startDate: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0),
        ratio: 1 / 30,
      },
      {
        key: "weekly" as const,
        label: "সাপ্তাহিক (Weekly)",
        periodDescription: "বিগত ৭ দিনের হিসাব (Past 7 Days)",
        startDate: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
        ratio: 7 / 30,
      },
      {
        key: "monthly" as const,
        label: "মাসিক (Monthly)",
        periodDescription: "চলতি মাসের হিসাব (This Month)",
        startDate: new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0),
        ratio: 1,
      },
      {
        key: "yearly" as const,
        label: "বাৎসরিক (Yearly)",
        periodDescription: "চলতি বছরের হিসাব (This Year)",
        startDate: new Date(now.getFullYear(), 0, 1, 0, 0, 0),
        ratio: 12,
      },
    ];

    const segmentsResult: Record<string, any> = {};

    for (const seg of segmentConfigs) {
      const segOrders = orders.filter((o) => new Date(o.createdAt) >= seg.startDate);
      const ordersCount = segOrders.length;
      let deliveredCount = 0;
      let returnedCount = 0;
      let pendingCount = 0;

      let grossRevenue = 0;
      let cogs = 0;
      let deliveryExpense = 0;

      for (const order of segOrders) {
        const isDelivered = order.orderStatus === "DELIVERED";
        const isCancelled = order.orderStatus === "CANCELLED";

        if (isDelivered) {
          deliveredCount++;
          // Only actual Steadfast delivered orders generate realized cash & revenue
          grossRevenue += order.totalAmount;
          deliveryExpense += order.deliveryCharge || 0;

          for (const item of order.items) {
            const itemQty = item.quantity || 1;
            const costPrice =
              item.product?.costPrice && item.product.costPrice > 0
                ? item.product.costPrice
                : (item.unitPrice * defaultBuyingCostPercent) / 100;
            cogs += costPrice * itemQty;
          }
        } else if (isCancelled) {
          returnedCount++;
          // Cancelled/returned orders return to inventory, but incur courier return loss below
        } else {
          pendingCount++;
        }
      }

      const returnLoss = returnedCount * returnLossPerOrder;
      const courierAndReturnLoss = deliveryExpense + returnLoss;

      const marketingCost = Math.round(marketingCostMonthly * seg.ratio);
      const employeeFees = Math.round(employeeFeesMonthly * seg.ratio);
      const otherCost = Math.round(otherCostsMonthly * seg.ratio);

      const totalCost = Math.round(cogs + courierAndReturnLoss + marketingCost + employeeFees + otherCost);
      const netProfit = Math.round(grossRevenue - totalCost);
      const profitMargin = grossRevenue > 0 ? ((netProfit / grossRevenue) * 100).toFixed(1) : "0.0";

      const deliverySuccessRate = ordersCount > 0 ? ((deliveredCount / ordersCount) * 100).toFixed(1) : "0.0";
      const returnRate = ordersCount > 0 ? ((returnedCount / ordersCount) * 100).toFixed(1) : "0.0";

      // Pie chart 1: Order Status Breakdown
      const orderPipelineChart = [
        {
          label: "ডেলিভারি সম্পন্ন",
          count: deliveredCount,
          percent: ordersCount > 0 ? Math.round((deliveredCount / ordersCount) * 100) : 0,
          color: "#10b981",
        },
        {
          label: "পেন্ডিং ও প্রসেসিং",
          count: pendingCount,
          percent: ordersCount > 0 ? Math.round((pendingCount / ordersCount) * 100) : 0,
          color: "#f59e0b",
        },
        {
          label: "রিটার্ন ও ক্যানসেল",
          count: returnedCount,
          percent: ordersCount > 0 ? Math.round((returnedCount / ordersCount) * 100) : 0,
          color: "#ef4444",
        },
      ];

      // Pie chart 2: Total Cost Breakdown
      const safeTotalCost = totalCost > 0 ? totalCost : 1;
      const costBreakdownChart = [
        {
          label: "পণ্যের ক্রয়মূল্য (COGS)",
          amount: Math.round(cogs),
          percent: Math.round((cogs / safeTotalCost) * 100),
          color: "#f97316",
        },
        {
          label: "মার্কেটিং ও বুস্টিং খরচ",
          amount: marketingCost,
          percent: Math.round((marketingCost / safeTotalCost) * 100),
          color: "#8b5cf6",
        },
        {
          label: "কর্মী বেতন ও ফি (Staff Pay)",
          amount: employeeFees,
          percent: Math.round((employeeFees / safeTotalCost) * 100),
          color: "#3b82f6",
        },
        {
          label: "অন্যান্য পরিচালন ব্যয়",
          amount: otherCost,
          percent: Math.round((otherCost / safeTotalCost) * 100),
          color: "#64748b",
        },
        {
          label: "কুরিয়ার ও রিটার্ন ক্ষতি",
          amount: Math.round(courierAndReturnLoss),
          percent: Math.round((courierAndReturnLoss / safeTotalCost) * 100),
          color: "#ec4899",
        },
      ];

      // Pie chart 3: Revenue vs Total Cost vs Net Profit
      const safeFinTotal = (Math.max(0, netProfit) + totalCost) || 1;
      const financialRatioChart = [
        {
          label: "আসল নিট লাভ (Net Profit)",
          amount: Math.max(0, netProfit),
          percent: Math.round((Math.max(0, netProfit) / safeFinTotal) * 100),
          color: "#10b981",
        },
        {
          label: "সর্বমোট ব্যয় (Total Cost)",
          amount: totalCost,
          percent: Math.round((totalCost / safeFinTotal) * 100),
          color: "#ef4444",
        },
      ];

      segmentsResult[seg.key] = {
        key: seg.key,
        label: seg.label,
        periodDescription: seg.periodDescription,
        ordersCount,
        deliveredCount,
        returnedCount,
        pendingCount,
        deliverySuccessRate,
        returnRate,
        grossRevenue,
        cogs: Math.round(cogs),
        deliveryExpense: Math.round(deliveryExpense),
        returnLoss: Math.round(returnLoss),
        courierAndReturnLoss: Math.round(courierAndReturnLoss),
        marketingCost,
        employeeFees,
        otherCost,
        totalCost,
        netProfit,
        profitMargin,
        isProfit: netProfit >= 0,
        orderPipelineChart,
        costBreakdownChart,
        financialRatioChart,
      };
    }

    // 4. Overall Top Products, Categories, Locations, Funnel
    const productSalesMap: Record<string, { id: string; name: string; image: string; quantity: number; revenue: number }> = {};
    const categorySalesMap: Record<string, { name: string; count: number; revenue: number }> = {};
    const districtSalesMap: Record<string, number> = {};
    let insideDhakaCount = 0;
    let outsideDhakaCount = 0;

    for (const order of orders) {
      if (order.deliveryZone === "INSIDE_DHAKA") insideDhakaCount++;
      else outsideDhakaCount++;

      const address = order.deliveryAddress.toLowerCase();
      let detectedDistrict = order.deliveryZone === "INSIDE_DHAKA" ? "ঢাকা (Dhaka)" : "ঢাকার বাইরে";
      const districtKeywords: Record<string, string> = {
        chittagong: "চট্টগ্রাম (Chittagong)",
        chattogram: "চট্টগ্রাম (Chittagong)",
        sylhet: "সিলেট (Sylhet)",
        rajshahi: "রাজশাহী (Rajshahi)",
        khulna: "খুলনা (Khulna)",
        barisal: "বরিশাল (Barishal)",
        rangpur: "রংপুর (Rangpur)",
        mymensingh: "ময়মনসিংহ (Mymensingh)",
        comilla: "কুমিল্লা (Cumilla)",
        cumilla: "কুমিল্লা (Cumilla)",
        gazipur: "গাজীপুর (Gazipur)",
        narayanganj: "নারায়ণগঞ্জ (Narayanganj)",
        bogra: "বগুড়া (Bogura)",
        bogura: "বগুড়া (Bogura)",
        jessore: "যশোর (Jashore)",
      };

      for (const [kw, name] of Object.entries(districtKeywords)) {
        if (address.includes(kw)) {
          detectedDistrict = name;
          break;
        }
      }
      districtSalesMap[detectedDistrict] = (districtSalesMap[detectedDistrict] || 0) + 1;

      if (order.orderStatus !== "CANCELLED") {
        for (const item of order.items) {
          const itemQty = item.quantity || 1;
          const itemTotal = item.totalPrice || item.unitPrice * itemQty;
          const pId = item.productId || item.productName;

          if (!productSalesMap[pId]) {
            productSalesMap[pId] = {
              id: item.productId || "",
              name: item.productName,
              image: item.product?.images?.[0]?.imageUrl || "",
              quantity: 0,
              revenue: 0,
            };
          }
          productSalesMap[pId].quantity += itemQty;
          productSalesMap[pId].revenue += itemTotal;

          const catName = item.product?.category?.name || "অন্যান্য (General)";
          if (!categorySalesMap[catName]) {
            categorySalesMap[catName] = { name: catName, count: 0, revenue: 0 };
          }
          categorySalesMap[catName].count += itemQty;
          categorySalesMap[catName].revenue += itemTotal;
        }
      }
    }

    const topProducts = Object.values(productSalesMap).sort((a, b) => b.quantity - a.quantity).slice(0, 5);
    const topCategories = Object.values(categorySalesMap).sort((a, b) => b.revenue - a.revenue).slice(0, 5);
    const topDistricts = Object.entries(districtSalesMap)
      .map(([name, count]) => ({
        name,
        count,
        percent: orders.length > 0 ? Math.round((count / orders.length) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    // 5. Conversion Funnel
    const totalOrdersCount = orders.length;
    const [pageViewCount, addToCartCount] = await Promise.all([
      prisma.analyticsEvent.count({ where: { type: "PAGE_VIEW" } }),
      prisma.analyticsEvent.count({ where: { type: "ADD_TO_CART" } }),
    ]);

    const estimatedBaselineVisitors = Math.max(pageViewCount, totalOrdersCount > 0 ? totalOrdersCount * 38 : 120);
    const estimatedBaselineCarts = Math.max(addToCartCount, totalOrdersCount > 0 ? Math.round(totalOrdersCount * 3.8) : 24);

    const cartConversionRate =
      estimatedBaselineVisitors > 0
        ? ((estimatedBaselineCarts / estimatedBaselineVisitors) * 100).toFixed(1)
        : "0.0";
    const checkoutConversionRate =
      estimatedBaselineCarts > 0
        ? ((totalOrdersCount / estimatedBaselineCarts) * 100).toFixed(1)
        : "0.0";
    const overallConversionRate =
      estimatedBaselineVisitors > 0
        ? ((totalOrdersCount / estimatedBaselineVisitors) * 100).toFixed(1)
        : "0.0";

    return NextResponse.json({
      success: true,
      settings: {
        marketingCostMonthly,
        employeeFeesMonthly,
        otherCostsMonthly,
        defaultBuyingCostPercent,
        returnLossPerOrder,
      },
      segments: segmentsResult,
      topPerforming: {
        topProducts,
        topCategories,
        topDistricts,
        zones: {
          insideDhakaCount,
          outsideDhakaCount,
          insideDhakaPercent: orders.length > 0 ? Math.round((insideDhakaCount / orders.length) * 100) : 0,
          outsideDhakaPercent: orders.length > 0 ? Math.round((outsideDhakaCount / orders.length) * 100) : 0,
        },
      },
      conversionFunnel: {
        visitorsCount: estimatedBaselineVisitors,
        addToCartCount: estimatedBaselineCarts,
        ordersCount: totalOrdersCount,
        cartConversionRate,
        checkoutConversionRate,
        overallConversionRate,
      },
    });
  } catch (error) {
    console.error("Error fetching analytics data:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// POST: Update operational expense configurations (Marketing, Employee Fees, Other Costs, COGS %)
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized access." }, { status: 403 });
    }

    const body = await request.json();
    const {
      marketingCostMonthly,
      employeeFeesMonthly,
      otherCostsMonthly,
      defaultBuyingCostPercent,
      returnLossPerOrder,
    } = body;

    const updates: Record<string, string> = {};
    if (marketingCostMonthly !== undefined) updates["MARKETING_COST_MONTHLY"] = String(marketingCostMonthly);
    if (employeeFeesMonthly !== undefined) updates["EMPLOYEE_FEES_MONTHLY"] = String(employeeFeesMonthly);
    if (otherCostsMonthly !== undefined) updates["OTHER_COSTS_MONTHLY"] = String(otherCostsMonthly);
    if (defaultBuyingCostPercent !== undefined) updates["DEFAULT_BUYING_COST_PERCENT"] = String(defaultBuyingCostPercent);
    if (returnLossPerOrder !== undefined) updates["RETURN_LOSS_PER_ORDER"] = String(returnLossPerOrder);

    await prisma.$transaction(
      Object.entries(updates).map(([key, value]) =>
        prisma.systemSetting.upsert({
          where: { key },
          update: { value },
          create: { key, value },
        })
      )
    );

    return NextResponse.json({ success: true, message: "অপারেটিং খরচের তথ্য সফলভাবে সেভ করা হয়েছে।" });
  } catch (error) {
    console.error("Error saving analytics expense settings:", error);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
