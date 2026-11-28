import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentUser, hashPassword } from "@/lib/session";

export const dynamic = "force-dynamic";

// GET: Fetch all moderators with their performance statistics, orders, and action logs
export async function GET() {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || currentUser.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized access. Only admin allowed." }, { status: 403 });
    }

    const moderators = await prisma.user.findMany({
      where: { role: "MODERATOR" },
      select: {
        id: true,
        name: true,
        username: true,
        phone_number: true,
        email: true,
        role: true,
        createdAt: true,
        moderatedOrders: {
          select: {
            id: true,
            orderNumber: true,
            customerName: true,
            customerPhone: true,
            totalAmount: true,
            orderStatus: true,
            paymentStatus: true,
            createdAt: true,
          },
          orderBy: { createdAt: "desc" },
        },
        moderatorActions: {
          select: {
            id: true,
            actionType: true,
            entityId: true,
            details: true,
            metadata: true,
            createdAt: true,
          },
          orderBy: { createdAt: "desc" },
          take: 50,
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const enrichedModerators = moderators.map((mod: any) => {
      const orders = mod.moderatedOrders || [];
      const totalOrders = orders.length;

      const successfulOrders = orders.filter((o: any) => o.orderStatus === "DELIVERED").length;
      const unsuccessfulOrders = orders.filter(
        (o: any) => o.orderStatus === "CANCELLED" || o.orderStatus === "RETURNED"
      ).length;
      const inProgressOrders = orders.filter(
        (o: any) =>
          o.orderStatus !== "DELIVERED" &&
          o.orderStatus !== "CANCELLED" &&
          o.orderStatus !== "RETURNED"
      ).length;

      const finishedCount = successfulOrders + unsuccessfulOrders;
      const successRate =
        finishedCount > 0
          ? Math.round((successfulOrders / finishedCount) * 100)
          : totalOrders > 0
          ? Math.round((successfulOrders / totalOrders) * 100)
          : 0;

      const totalRevenue = orders
        .filter((o: any) => o.orderStatus === "DELIVERED")
        .reduce((sum: number, o: any) => sum + Number(o.totalAmount || 0), 0);

      return {
        id: mod.id,
        name: mod.name || "Moderator",
        username: mod.username,
        phone_number: mod.phone_number,
        email: mod.email,
        createdAt: mod.createdAt,
        stats: {
          totalOrders,
          successfulOrders,
          unsuccessfulOrders,
          inProgressOrders,
          successRate,
          totalRevenue,
        },
        orders,
        actions: mod.moderatorActions,
      };
    });

    return NextResponse.json({ success: true, moderators: enrichedModerators });
  } catch (error) {
    console.error("Error fetching moderators:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// POST: Admin creates a new Moderator account
export async function POST(request: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || currentUser.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized access. Only admin allowed." }, { status: 403 });
    }

    const body = await request.json();
    const { name, username, password, phone_number, email } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: "মডারেটরের নাম প্রদান করা আবশ্যক।" }, { status: 400 });
    }

    if (!username || !username.trim()) {
      return NextResponse.json({ error: "মডারেটরের ইউজার আইডি (Username) আবশ্যক।" }, { status: 400 });
    }

    if (!password || password.length < 4) {
      return NextResponse.json({ error: "পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে।" }, { status: 400 });
    }

    const cleanUsername = username.trim().toLowerCase().replace(/\s+/g, "");

    // Check if username is already taken
    const existingUserByUsername = await prisma.user.findFirst({
      where: { username: cleanUsername },
    });
    if (existingUserByUsername) {
      return NextResponse.json({ error: "এই ইউজার আইডিটি ইতিমধ্যে ব্যবহৃত হয়েছে। ভিন্ন একটি আইডি বেছে নিন।" }, { status: 400 });
    }

    // Check phone if provided
    const cleanPhone = phone_number ? phone_number.trim() : null;
    if (cleanPhone) {
      const existingUserByPhone = await prisma.user.findFirst({
        where: { phone_number: cleanPhone },
      });
      if (existingUserByPhone) {
        return NextResponse.json({ error: "এই ফোন নম্বরটি ইতিমধ্যে অন্য অ্যাকাউন্টে ব্যবহৃত হয়েছে।" }, { status: 400 });
      }
    }

    // Check email if provided
    const cleanEmail = email ? email.trim().toLowerCase() : null;
    if (cleanEmail) {
      const existingUserByEmail = await prisma.user.findFirst({
        where: { email: cleanEmail },
      });
      if (existingUserByEmail) {
        return NextResponse.json({ error: "এই ইমেইলটি ইতিমধ্যে ব্যবহৃত হয়েছে।" }, { status: 400 });
      }
    }

    const passwordHash = hashPassword(password);

    const newModerator = await prisma.user.create({
      data: {
        name: name.trim(),
        username: cleanUsername,
        passwordHash: passwordHash,
        phone_number: cleanPhone,
        email: cleanEmail,
        role: "MODERATOR",
      },
      select: {
        id: true,
        name: true,
        username: true,
        phone_number: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: "নতুন মডারেটর অ্যাকাউন্ট সফলভাবে তৈরি হয়েছে!",
      moderator: newModerator,
    });
  } catch (error) {
    console.error("Error creating moderator:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// DELETE: Admin removes / deletes a Moderator account
export async function DELETE(request: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || currentUser.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized access. Only admin allowed." }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    let moderatorId = searchParams.get("id");

    if (!moderatorId) {
      try {
        const body = await request.json();
        moderatorId = body.id;
      } catch {}
    }

    if (!moderatorId) {
      return NextResponse.json({ error: "মডারেটর আইডি প্রদান করা আবশ্যক।" }, { status: 400 });
    }

    // Verify target user is a moderator
    const targetUser = await prisma.user.findUnique({
      where: { id: moderatorId },
    });

    if (!targetUser) {
      return NextResponse.json({ error: "মডারেটর অ্যাকাউন্টটি পাওয়া যায়নি।" }, { status: 404 });
    }

    if (targetUser.role !== "MODERATOR") {
      return NextResponse.json({ error: "শুধুমাত্র মডারেটর অ্যাকাউন্ট অপসারণ করা যাবে।" }, { status: 400 });
    }

    // Protect historical order & payment records by clearing foreign key references
    await prisma.order.updateMany({
      where: { moderatorId: moderatorId },
      data: { moderatorId: null },
    });

    await prisma.order.updateMany({
      where: { userId: moderatorId },
      data: { userId: null },
    });

    await prisma.payment.updateMany({
      where: { verifiedById: moderatorId },
      data: { verifiedById: null },
    });

    // Delete moderator actions log
    await prisma.moderatorAction.deleteMany({
      where: { moderatorId: moderatorId },
    });

    // Delete the moderator user
    await prisma.user.delete({
      where: { id: moderatorId },
    });

    return NextResponse.json({
      success: true,
      message: `মডারেটর '${targetUser.name || targetUser.username}' কে সফলভাবে অপসারণ করা হয়েছে।`,
    });
  } catch (error) {
    console.error("Error deleting moderator:", error);
    return NextResponse.json({ error: "মডারেটর অপসারণ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।" }, { status: 500 });
  }
}
