import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { setSessionCookie, hashPassword } from "@/lib/session";

export async function POST(request: Request) {
  try {
    const { identifier, password, portal } = await request.json();

    if (!identifier || !password) {
      return NextResponse.json({ error: "মোবাইল নম্বর/ইমেইল এবং পাসওয়ার্ড আবশ্যক।" }, { status: 400 });
    }

    const cleanIdentifier = identifier.trim();

    // Retrieve user by username, email or phone
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { username: cleanIdentifier },
          { username: cleanIdentifier.toLowerCase() },
          { email: cleanIdentifier.toLowerCase() },
          { phone_number: cleanIdentifier },
        ],
      },
    });

    if (!user || !user.passwordHash) {
      return NextResponse.json({ error: "ভুল ইউজার আইডি বা পাসওয়ার্ড।" }, { status: 400 });
    }

    // Hash input password and compare
    const computedHash = hashPassword(password);
    if (computedHash !== user.passwordHash) {
      return NextResponse.json({ error: "ভুল ইউজার আইডি বা পাসওয়ার্ড।" }, { status: 400 });
    }

    // Role-based portal enforcement
    if (portal === "USER") {
      if (user.role === "ADMIN" || user.role === "MODERATOR") {
        return NextResponse.json(
          {
            error: "অ্যাডমিন বা মডারেটর আইডি দিয়ে 'ইউজার লগইন' সেকশনে প্রবেশ করা যাবে না। অনুগ্রহ করে 'মডারেটর লগইন' সেকশন ব্যবহার করুন।",
          },
          { status: 403 }
        );
      }
    } else if (portal === "STAFF") {
      if (user.role !== "ADMIN" && user.role !== "MODERATOR") {
        return NextResponse.json(
          {
            error: "সাধারণ কাস্টমার অ্যাকাউন্ট দিয়ে 'মডারেটর লগইন' সেকশনে প্রবেশ করা যাবে না। অনুগ্রহ করে 'ইউজার লগইন' সেকশন ব্যবহার করুন।",
          },
          { status: 403 }
        );
      }
    }

    // Set cookie
    await setSessionCookie(user.id, user.role);

    return NextResponse.json({
      success: true,
      message: "লগইন সফল হয়েছে।",
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        email: user.email,
        phone_number: user.phone_number,
        address: user.address,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Error in login route:", error);
    return NextResponse.json({ error: "সার্ভারে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।" }, { status: 500 });
  }
}
