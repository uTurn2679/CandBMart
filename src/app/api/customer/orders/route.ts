import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const phone = searchParams.get("phone") || "";
    const userId = searchParams.get("userId") || "";

    if (!phone && !userId) {
      return NextResponse.json({ error: "Phone number or user ID required" }, { status: 400 });
    }

    const whereClause: any = {};
    if (userId) {
      whereClause.OR = [
        { userId },
        ...(phone ? [{ customerPhone: { contains: phone.trim().slice(-10) } }] : [])
      ];
    } else if (phone) {
      const cleanPhone = phone.trim().replace(/^(\+880|880)/, "").replace(/^0/, "");
      whereClause.customerPhone = { contains: cleanPhone };
    }

    const orders = await prisma.order.findMany({
      where: whereClause,
      include: {
        items: {
          include: {
            product: {
              include: {
                images: {
                  take: 1,
                  orderBy: { displayOrder: "asc" }
                }
              }
            }
          }
        },
        payment: true,
        trackingHistory: {
          orderBy: { createdAt: "desc" }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json({
      success: true,
      orders
    });
  } catch (error) {
    console.error("Error fetching customer orders:", error);
    return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
  }
}
