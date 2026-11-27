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

    const thresholdSetting = await prisma.systemSetting.findUnique({
      where: { key: "LOW_STOCK_THRESHOLD" },
    });
    const threshold = parseInt(thresholdSetting?.value || "5", 10);

    // Fetch all products with variants
    const products = await prisma.product.findMany({
      include: {
        images: true,
        variants: true,
        category: {
          select: { name: true, slug: true },
        },
      },
      orderBy: { stockQuantity: "asc" },
    });

    // Filter low stock and out of stock items
    const lowStockProducts = products.filter((p) => {
      const isProductLow = p.stockQuantity <= threshold;
      const isVariantLow = p.variants?.some((v) => v.stockQuantity <= threshold);
      return isProductLow || isVariantLow;
    });

    const outOfStockCount = products.filter((p) => p.stockQuantity <= 0).length;

    return NextResponse.json({
      success: true,
      threshold,
      totalProducts: products.length,
      lowStockCount: lowStockProducts.length,
      outOfStockCount,
      lowStockProducts,
    });
  } catch (error) {
    console.error("Error fetching stock alerts:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
