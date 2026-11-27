import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { cookies } from "next/headers";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { event, path, metadata } = body;

    if (!event || typeof event !== "string") {
      return NextResponse.json({ error: "Event name required" }, { status: 400 });
    }

    const cookieStore = await cookies();
    let sessionId = cookieStore.get("visitor_session_id")?.value;
    let isNewSession = false;

    if (!sessionId) {
      sessionId = `sess_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      isNewSession = true;
    }

    await prisma.analyticsEvent.create({
      data: {
        type: event.toUpperCase(),
        path: path || null,
        sessionId,
        metadata: metadata ? JSON.stringify(metadata) : null,
      },
    });

    const response = NextResponse.json({ success: true });

    if (isNewSession) {
      response.cookies.set("visitor_session_id", sessionId, {
        path: "/",
        maxAge: 60 * 60 * 24 * 30, // 30 days
        httpOnly: true,
        sameSite: "lax",
      });
    }

    return response;
  } catch (error) {
    // Fail silently so tracking never disrupts UX
    return NextResponse.json({ success: false }, { status: 200 });
  }
}
