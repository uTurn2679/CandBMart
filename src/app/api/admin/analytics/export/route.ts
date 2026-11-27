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

    // Load default buying cost setting
    const cogsSetting = await prisma.systemSetting.findUnique({
      where: { key: "DEFAULT_BUYING_COST_PERCENT" },
    });
    const defaultBuyingCostPercent = parseFloat(cogsSetting?.value || "60");

    // Fetch all orders with item details & products
    const orders = await prisma.order.findMany({
      include: {
        items: {
          include: {
            product: {
              select: {
                name: true,
                sku: true,
                costPrice: true,
                price: true,
              },
            },
          },
        },
        payment: true,
      },
      orderBy: { createdAt: "desc" },
    });

    let totalRevenueSum = 0;
    let totalCogsSum = 0;
    let totalDeliverySum = 0;
    let deliveredCount = 0;
    let cancelledCount = 0;

    // Helper to escape CSV fields
    const escapeCsv = (val: any) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows: string[] = [];

    // Detailed table headers
    const headers = [
      "অর্ডারের তারিখ (Date)",
      "অর্ডার নম্বর (Order No)",
      "গ্রাহকের নাম (Customer Name)",
      "মোবাইল নম্বর (Phone)",
      "ইমেইল (Email)",
      "ডেলিভারি ঠিকানা (Address)",
      "এলাকা (Zone)",
      "পণ্য ও পরিমাণ (Items)",
      "মোট পিস (Total Qty)",
      "সাবটোটাল (Subtotal TK)",
      "ডেলিভারি ফি (Delivery TK)",
      "ছাড় (Discount TK)",
      "সর্বমোট বিক্রি (Total TK)",
      "আনুমানিক ক্রয়মূল্য (COGS TK)",
      "আনুমানিক লাভ (Profit TK)",
      "অর্ডার স্ট্যাটাস (Status)",
      "পেমেন্ট মাধ্যম (Payment Method)",
    ];

    rows.push(headers.map(escapeCsv).join(","));

    for (const ord of orders) {
      const isCancelled = ord.orderStatus === "CANCELLED";
      if (ord.orderStatus === "DELIVERED") deliveredCount++;
      if (isCancelled) cancelledCount++;

      let orderCogs = 0;
      let totalQty = 0;
      const itemsDesc = ord.items
        .map((it) => {
          const qty = it.quantity || 1;
          totalQty += qty;
          const cost =
            it.product?.costPrice && it.product.costPrice > 0
              ? it.product.costPrice * qty
              : (it.totalPrice * defaultBuyingCostPercent) / 100;
          orderCogs += cost;
          return `${it.productName}${it.variantName ? ` (${it.variantName})` : ""} ×${qty}`;
        })
        .join(" | ");

      const orderRevenue = ord.totalAmount;
      const orderProfit = isCancelled ? 0 : Math.round(orderRevenue - orderCogs - (ord.deliveryCharge || 0));

      if (!isCancelled) {
        totalRevenueSum += orderRevenue;
        totalCogsSum += orderCogs;
        totalDeliverySum += ord.deliveryCharge || 0;
      }

      const dateStr = new Date(ord.createdAt).toLocaleDateString("en-CA"); // YYYY-MM-DD

      const row = [
        dateStr,
        ord.orderNumber,
        ord.customerName,
        ord.customerPhone,
        ord.customerEmail || "N/A",
        ord.deliveryAddress,
        ord.deliveryZone === "INSIDE_DHAKA" ? "ঢাকার ভেতরে" : "ঢাকার বাইরে",
        itemsDesc,
        totalQty,
        ord.subtotalAmount,
        ord.deliveryCharge,
        ord.discountAmount,
        orderRevenue,
        Math.round(orderCogs),
        orderProfit,
        ord.orderStatus,
        ord.payment?.paymentMethod || "COD",
      ];

      rows.push(row.map(escapeCsv).join(","));
    }

    const netProfitSum = Math.round(totalRevenueSum - totalCogsSum - totalDeliverySum);

    // Build multi-section CSV with UTF-8 BOM
    const summarySection = [
      escapeCsv("গৃহকথন (Grihokathon) - সার্বিক সেলস ও নেট প্রফিট এক্সেল শিট"),
      "",
      `${escapeCsv("রিপোর্ট তৈরির তারিখ:")},${escapeCsv(new Date().toLocaleString("bn-BD"))}`,
      `${escapeCsv("মোট অর্ডার সংখ্যা:")},${escapeCsv(orders.length)}`,
      `${escapeCsv("সফল ডেলিভার্ড অর্ডার:")},${escapeCsv(deliveredCount)}`,
      `${escapeCsv("ক্যানসেলড অর্ডার:")},${escapeCsv(cancelledCount)}`,
      `${escapeCsv("মোট বিক্রয় মূল্য (Gross Revenue):")},${escapeCsv(`৳ ${totalRevenueSum.toLocaleString()}`)}`,
      `${escapeCsv("মোট পণ্যের ক্রয়মূল্য (Total COGS):")},${escapeCsv(`৳ ${Math.round(totalCogsSum).toLocaleString()}`)}`,
      `${escapeCsv("মোট ডেলিভারি চার্জ (Delivery Cost):")},${escapeCsv(`৳ ${Math.round(totalDeliverySum).toLocaleString()}`)}`,
      `${escapeCsv("মোট আসল লাভ (Net Profit):")},${escapeCsv(`৳ ${netProfitSum.toLocaleString()}`)}`,
      "",
      escapeCsv("--- বিস্তারিত সকল অর্ডারের তালিকা (Order by Order Breakdown) ---"),
    ].join("\r\n");

    const csvContent = "\uFEFF" + summarySection + "\r\n\r\n" + rows.join("\r\n");

    const todayStr = new Date().toISOString().split("T")[0];
    const filename = `grihokathon_sales_and_profit_report_${todayStr}.csv`;

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("Error generating sales excel report:", error);
    return NextResponse.json({ error: "Failed to generate excel sheet" }, { status: 500 });
  }
}
