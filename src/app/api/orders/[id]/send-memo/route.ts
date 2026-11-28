import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { sendOrderNotification } from "@/lib/notifications";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getCurrentUser();

    if (!user || (user.role !== "ADMIN" && user.role !== "MODERATOR")) {
      return NextResponse.json({ error: "Unauthorized access." }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const customEmail = body.email ? body.email.trim() : null;

    // Search by ID or orderNumber
    const order = await prisma.order.findFirst({
      where: {
        OR: [{ id: id }, { orderNumber: id }],
      },
      include: {
        items: true,
        payment: true,
        user: { select: { email: true } },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    const recipientEmail = customEmail || order.customerEmail || order.user?.email;

    if (!recipientEmail) {
      return NextResponse.json(
        { error: "এই অর্ডারে কোনো কাস্টমার ইমেইল নেই। অনুগ্রহ করে প্রাপকের ইমেইল লিখুন।" },
        { status: 400 }
      );
    }

    // If custom email provided, update order record
    if (customEmail && customEmail !== order.customerEmail) {
      await prisma.order.update({
        where: { id: order.id },
        data: { customerEmail: customEmail },
      }).catch(() => {});
    }

    await sendOrderNotification({
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      customerEmail: recipientEmail,
      totalAmount: order.totalAmount,
      status: "CONFIRMED",
    });

    return NextResponse.json({
      success: true,
      message: `অফিসিয়াল ক্যাশ মেমো সফলভাবে ${recipientEmail} এ পাঠানো হয়েছে!`,
    });
  } catch (error: any) {
    console.error("Error sending memo email:", error);
    return NextResponse.json({ error: error.message || "Failed to send memo email." }, { status: 500 });
  }
}
