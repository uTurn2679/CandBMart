import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { sendLowStockAlert, LowStockAlertItem } from "@/lib/notifications";

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized access." }, { status: 403 });
    }

    const body = await request.json();
    const { targetEmail } = body;

    // Fetch low stock threshold setting
    const thresholdSetting = await prisma.systemSetting.findUnique({
      where: { key: "LOW_STOCK_THRESHOLD" },
    });
    const threshold = parseInt(thresholdSetting?.value || "5", 10);

    // Fetch real lowest stock product from DB or provide a high-fidelity demonstration
    const lowestStockProducts = await prisma.product.findMany({
      take: 2,
      orderBy: { stockQuantity: "asc" },
      include: { variants: true },
    });

    let sampleItems: LowStockAlertItem[] = [];

    if (lowestStockProducts.length > 0) {
      sampleItems = lowestStockProducts.map((p) => ({
        productId: p.id,
        productName: p.name,
        sku: p.sku || "PROD-SAMPLE",
        variantName: p.variants?.[0]?.variantName || "Standard",
        remainingStock: Math.min(p.stockQuantity, 3), // Show sample remaining stock for alert test
        threshold,
      }));
    } else {
      sampleItems = [
        {
          productId: "sample-1",
          productName: "স্বর্ন সূতা পর্দা (Sorno Sota)",
          sku: "SKU-CURTAIN-01",
          variantName: "Size: 7ft",
          remainingStock: 2,
          threshold,
        },
        {
          productId: "sample-2",
          productName: "কাটা গোলাপ লাল (Kata golap lal)",
          sku: "SKU-ROSE-02",
          variantName: "Color: Red",
          remainingStock: 0,
          threshold,
        },
      ];
    }

    const res = await sendLowStockAlert(sampleItems, targetEmail);

    if (res.success) {
      return NextResponse.json({
        success: true,
        message: res.message || "টেস্ট স্টক অ্যালার্ট সফলভাবে পাঠানো হয়েছে!",
      });
    } else {
      return NextResponse.json(
        { error: res.error || res.message || "Failed to dispatch test low stock alert." },
        { status: 400 }
      );
    }
  } catch (error: any) {
    console.error("Test stock alert error:", error);
    return NextResponse.json(
      { error: error.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
