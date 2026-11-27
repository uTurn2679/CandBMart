import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { setSessionCookie, hashPassword } from "@/lib/session";

export async function POST(request: Request) {
  try {
    const { name, email, phone_number, password, address } = await request.json();

    if (!password || !phone_number) {
      return NextResponse.json(
        { error: "Phone number and password are required." },
        { status: 400 }
      );
    }

    const cleanPhone = phone_number ? phone_number.trim() : null;
    const cleanEmail = email && typeof email === "string" && email.trim().length > 0 ? email.trim().toLowerCase() : null;

    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return NextResponse.json({ error: "Please provide a valid email address." }, { status: 400 });
    }

    // Check if email already exists
    if (cleanEmail) {
      const existingEmail = await prisma.user.findUnique({ where: { email: cleanEmail } });
      if (existingEmail) {
        return NextResponse.json({ error: "This email address is already registered." }, { status: 400 });
      }
    }

    // Check if phone number already exists
    if (cleanPhone) {
      const existingPhone = await prisma.user.findUnique({ where: { phone_number: cleanPhone } });
      if (existingPhone) {
        return NextResponse.json({ error: "Phone number already registered." }, { status: 400 });
      }
    }

    const passwordHash = hashPassword(password);

    const user = await prisma.user.create({
      data: {
        name: name || "Customer",
        email: cleanEmail,
        phone_number: cleanPhone,
        address: address ? address.trim() : null,
        passwordHash,
        role: "USER",
        isPhoneVerified: false,
      },
    });

    // Automatically log user in upon registration
    await setSessionCookie(user.id, user.role);

    return NextResponse.json({
      success: true,
      message: "Registration successful.",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone_number: user.phone_number,
        address: user.address,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Error in registration route:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
