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

    // Fetch all orders with item details & products
    const orders = await prisma.order.findMany({
      include: {
        items: {
          include: {
            product: {
              select: {
                name: true,
                sku: true,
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
      "অর্ডার স্ট্যাটাস (Status)",
      "পেমেন্ট মাধ্যম (Payment Method)",
    ];

    rows.push(headers.map(escapeCsv).join(","));

    for (const ord of orders) {
      const isCancelled = ord.orderStatus === "CANCELLED";
      if (ord.orderStatus === "DELIVERED") deliveredCount++;
      if (isCancelled) cancelledCount++;

      let totalQty = 0;
      const itemsDesc = ord.items
        .map((it) => {
          const qty = it.quantity || 1;
          totalQty += qty;
          return `${it.productName}${it.variantName ? ` (${it.variantName})` : ""} ×${qty}`;
        })
        .join(" | ");

      const orderRevenue = ord.totalAmount;

      if (!isCancelled) {
        totalRevenueSum += orderRevenue;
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
        ord.orderStatus,
        ord.payment?.paymentMethod || "COD",
      ];

      rows.push(row.map(escapeCsv).join(","));
    }

    // Build multi-section CSV with UTF-8 BOM
    const summarySection = [
      escapeCsv("গৃহকথন (Grihokathon) - সার্বিক সেলস ও অর্ডার রিপোর্ট"),
      "",
      `${escapeCsv("রিপোর্ট তৈরির তারিখ:")},${escapeCsv(new Date().toLocaleString("bn-BD"))}`,
      `${escapeCsv("মোট অর্ডার সংখ্যা:")},${escapeCsv(orders.length)}`,
      `${escapeCsv("সফল ডেলিভার্ড অর্ডার:")},${escapeCsv(deliveredCount)}`,
      `${escapeCsv("ক্যানসেলড অর্ডার:")},${escapeCsv(cancelledCount)}`,
      `${escapeCsv("মোট বিক্রয় মূল্য (Gross Revenue):")},${escapeCsv(`৳ ${totalRevenueSum.toLocaleString()}`)}`,
      `${escapeCsv("মোট সংগৃহীত ডেলিভারি চার্জ:")},${escapeCsv(`৳ ${Math.round(totalDeliverySum).toLocaleString()}`)}`,
      "",
      escapeCsv("--- বিস্তারিত সকল অর্ডারের তালিকা (Order by Order Breakdown) ---"),
    ].join("\r\n");

    const csvContent = "\uFEFF" + summarySection + "\r\n\r\n" + rows.join("\r\n");

    const todayStr = new Date().toISOString().split("T")[0];
    const filename = `grihokathon_sales_report_${todayStr}.csv`;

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
