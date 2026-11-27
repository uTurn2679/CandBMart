import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const adminUser = await getCurrentUser();
    if (!adminUser || adminUser.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized access." }, { status: 403 });
    }

    // 1. Fetch registered users with their orders
    const registeredUsers = await prisma.user.findMany({
      where: { role: "USER" },
      include: {
        orders: {
          select: {
            id: true,
            orderNumber: true,
            totalAmount: true,
            orderStatus: true,
            createdAt: true,
          },
          orderBy: { createdAt: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // 2. Fetch all orders to capture guest customers
    const allOrders = await prisma.order.findMany({
      select: {
        id: true,
        orderNumber: true,
        userId: true,
        customerName: true,
        customerPhone: true,
        customerEmail: true,
        deliveryAddress: true,
        totalAmount: true,
        orderStatus: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });

    // 3. Aggregate customer records map (Key: phone number)
    const customerMap: Record<
      string,
      {
        id: string;
        name: string;
        phone: string;
        email: string | null;
        address: string;
        totalOrders: number;
        totalSpent: number;
        isRegistered: boolean;
        createdAt: string;
        lastOrderAt: string | null;
        orders: Array<{
          id: string;
          orderNumber: string;
          totalAmount: number;
          orderStatus: string;
          createdAt: string;
        }>;
      }
    > = {};

    // A. Add registered users
    for (const u of registeredUsers) {
      const phoneKey = u.phone_number?.replace(/\D/g, "").slice(-11) || u.id;
      const validOrders = u.orders.filter((o) => o.orderStatus !== "CANCELLED");
      const totalSpent = validOrders.reduce((sum, o) => sum + o.totalAmount, 0);

      customerMap[phoneKey] = {
        id: u.id,
        name: u.name || "Unnamed Customer",
        phone: u.phone_number || "No Phone",
        email: u.email || null,
        address: u.address || "",
        totalOrders: u.orders.length,
        totalSpent,
        isRegistered: true,
        createdAt: u.createdAt.toISOString(),
        lastOrderAt: u.orders[0]?.createdAt ? u.orders[0].createdAt.toISOString() : null,
        orders: u.orders.map((o) => ({
          id: o.id,
          orderNumber: o.orderNumber,
          totalAmount: o.totalAmount,
          orderStatus: o.orderStatus,
          createdAt: o.createdAt.toISOString(),
        })),
      };
    }

    // B. Merge orders (including guest checkouts)
    for (const o of allOrders) {
      const cleanPhone = o.customerPhone.replace(/\D/g, "").slice(-11);
      const key = cleanPhone || o.customerEmail || o.id;

      if (!customerMap[key]) {
        // Guest customer record
        customerMap[key] = {
          id: `guest_${key}`,
          name: o.customerName,
          phone: o.customerPhone,
          email: o.customerEmail,
          address: o.deliveryAddress,
          totalOrders: 0,
          totalSpent: 0,
          isRegistered: false,
          createdAt: o.createdAt.toISOString(),
          lastOrderAt: o.createdAt.toISOString(),
          orders: [],
        };
      } else {
        // Update missing fields if available
        if (!customerMap[key].address && o.deliveryAddress) {
          customerMap[key].address = o.deliveryAddress;
        }
        if (!customerMap[key].email && o.customerEmail) {
          customerMap[key].email = o.customerEmail;
        }
        if (customerMap[key].name === "Unnamed Customer" && o.customerName) {
          customerMap[key].name = o.customerName;
        }
      }

      // Check if order already in list (for registered users)
      const existingOrder = customerMap[key].orders.find((item) => item.orderNumber === o.orderNumber);
      if (!existingOrder) {
        customerMap[key].orders.push({
          id: o.id,
          orderNumber: o.orderNumber,
          totalAmount: o.totalAmount,
          orderStatus: o.orderStatus,
          createdAt: o.createdAt.toISOString(),
        });
        customerMap[key].totalOrders += 1;
        if (o.orderStatus !== "CANCELLED") {
          customerMap[key].totalSpent += o.totalAmount;
        }
        if (!customerMap[key].lastOrderAt || new Date(o.createdAt) > new Date(customerMap[key].lastOrderAt!)) {
          customerMap[key].lastOrderAt = o.createdAt.toISOString();
        }
      }
    }

    const customers = Object.values(customerMap).sort((a, b) => {
      // Sort by last order or total spent
      const dateA = a.lastOrderAt ? new Date(a.lastOrderAt).getTime() : new Date(a.createdAt).getTime();
      const dateB = b.lastOrderAt ? new Date(b.lastOrderAt).getTime() : new Date(b.createdAt).getTime();
      return dateB - dateA;
    });

    const totalCustomers = customers.length;
    const registeredCount = customers.filter((c) => c.isRegistered).length;
    const repeatCount = customers.filter((c) => c.totalOrders > 1).length;
    const totalSpentSum = customers.reduce((sum, c) => sum + c.totalSpent, 0);
    const averageLtv = totalCustomers > 0 ? Math.round(totalSpentSum / totalCustomers) : 0;

    return NextResponse.json({
      success: true,
      stats: {
        totalCustomers,
        registeredCount,
        repeatCount,
        repeatRate: totalCustomers > 0 ? Math.round((repeatCount / totalCustomers) * 100) : 0,
        averageLtv,
      },
      customers,
    });
  } catch (error) {
    console.error("Error fetching admin customers:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
