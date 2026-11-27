import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

// GET reviews for a specific product, or all reviews if admin
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get("productId");

    // 1. If no productId, check if admin wants all reviews across the website
    if (!productId) {
      const user = await getCurrentUser();
      if (!user || user.role !== "ADMIN") {
        return NextResponse.json({ error: "Product ID is required" }, { status: 400 });
      }

      const reviews = await prisma.review.findMany({
        include: {
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              price: true,
              images: { select: { imageUrl: true }, take: 1, orderBy: { displayOrder: "asc" } },
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      return NextResponse.json({
        success: true,
        reviews,
      });
    }

    // 2. Fetch public reviews for a specific product
    const reviews = await prisma.review.findMany({
      where: {
        productId,
        isApproved: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    // Calculate rating metrics
    const totalReviews = reviews.length;
    const avgRating =
      totalReviews > 0
        ? Number((reviews.reduce((acc, r) => acc + r.rating, 0) / totalReviews).toFixed(1))
        : 5.0;

    const ratingDistribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach((r) => {
      const star = r.rating as 1 | 2 | 3 | 4 | 5;
      if (ratingDistribution[star] !== undefined) {
        ratingDistribution[star]++;
      }
    });

    return NextResponse.json({
      success: true,
      reviews,
      metrics: {
        totalReviews,
        avgRating,
        ratingDistribution,
      },
    });
  } catch (error) {
    console.error("Error fetching reviews:", error);
    return NextResponse.json({ error: "Failed to fetch reviews" }, { status: 500 });
  }
}

// POST new customer review (with photo uploads)
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { productId, customerName, customerPhone, rating, comment, images } = body;

    if (!productId || !customerName || !comment) {
      return NextResponse.json(
        { error: "প্রোডাক্ট, নাম এবং রিভিউয়ের বিবরণ প্রয়োজন।" },
        { status: 400 }
      );
    }

    const parsedRating = Math.min(5, Math.max(1, parseInt(rating, 10) || 5));

    // Check if customer phone actually ordered this product
    let verifiedPurchase = true;
    if (customerPhone) {
      const cleanPhone = customerPhone.trim();
      const existingOrder = await prisma.order.findFirst({
        where: {
          customerPhone: { contains: cleanPhone.slice(-10) },
          items: {
            some: {
              productId,
            },
          },
        },
      });
      if (existingOrder) {
        verifiedPurchase = true;
      }
    }

    const review = await prisma.review.create({
      data: {
        productId,
        customerName: customerName.trim(),
        customerPhone: customerPhone ? customerPhone.trim() : null,
        rating: parsedRating,
        comment: comment.trim(),
        images: Array.isArray(images) ? images : [],
        isApproved: true, // Auto approved for instant customer feedback
        verifiedPurchase,
      },
    });

    return NextResponse.json({
      success: true,
      review,
      message: "রিভিউ সফলভাবে জমা হয়েছে! ধন্যবাদ!",
    });
  } catch (error) {
    console.error("Error submitting review:", error);
    return NextResponse.json({ error: "রিভিউ জমা করতে সমস্যা হয়েছে。" }, { status: 500 });
  }
}

// DELETE review (Admin only)
export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "অননুমোদিত অ্যাক্সেস। শুধুমাত্র অ্যাডমিন রিভিউ ডিলিট করতে পারবেন।" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    let id = searchParams.get("id");

    if (!id) {
      try {
        const body = await request.json();
        id = body.id;
      } catch {
        // ignore body parse error
      }
    }

    if (!id) {
      return NextResponse.json({ error: "Review ID is required" }, { status: 400 });
    }

    await prisma.review.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "রিভিউ সফলভাবে মুছে ফেলা হয়েছে!",
    });
  } catch (error) {
    console.error("Error deleting review:", error);
    return NextResponse.json({ error: "রিভিউ মুছে ফেলতে সমস্যা হয়েছে।" }, { status: 500 });
  }
}
