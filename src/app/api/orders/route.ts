import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized access. Please log in." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || "";
    const daysParam = searchParams.get("days");

    const query: any = {};

    // Filter by user unless they are admin or moderator (who can view orders list)
    if (user.role !== "ADMIN" && user.role !== "MODERATOR") {
      query.userId = user.id;
    }

    // Filter by order status if provided
    if (status) {
      query.orderStatus = status;
    }

    // By default for staff (admin/moderator), only show last 4 days unless specific timeframe or 'all' is requested
    const isStaff = user.role === "ADMIN" || user.role === "MODERATOR";
    const effectiveDays = daysParam !== null ? daysParam : (isStaff ? "4" : "all");
    if (effectiveDays && effectiveDays !== "all") {
      const numDays = parseInt(effectiveDays, 10);
      if (!isNaN(numDays) && numDays > 0) {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - numDays);
        cutoffDate.setHours(0, 0, 0, 0);
        query.createdAt = { gte: cutoffDate };
      }
    }

    const [orders, totalInDb] = await Promise.all([
      prisma.order.findMany({
        where: query,
        include: {
          items: {
            include: {
              product: {
                select: { 
                  sku: true,
                  images: {
                    take: 1,
                    orderBy: { displayOrder: "asc" }
                  }
                },
              },
            },
          },
          payment: true,
          moderator: {
            select: { id: true, name: true, username: true },
          },
          trackingHistory: true,
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.order.count(),
    ]);

    return NextResponse.json({ success: true, orders, totalInDb });
  } catch (error) {
    console.error("Error in orders index route:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
