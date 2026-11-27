import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import nodemailer from "nodemailer";
import { getCurrentUser } from "@/lib/session";

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized access." }, { status: 403 });
    }

    const { targetEmail } = await request.json();
    if (!targetEmail) {
      return NextResponse.json({ error: "Please provide a recipient email address." }, { status: 400 });
    }

    // Fetch SMTP & Resend settings
    const settings = await prisma.systemSetting.findMany({
      where: {
        key: { in: ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS", "SMTP_FROM_EMAIL", "RESEND_API_KEY"] },
      },
    });

    const config: Record<string, string> = {};
    settings.forEach((s) => {
      config[s.key] = s.value;
    });

    const resendApiKey = config["RESEND_API_KEY"] || process.env.RESEND_API_KEY || "";
    const fromEmail = config["SMTP_FROM_EMAIL"] || process.env.SMTP_FROM_EMAIL || "Grihokathon <onboarding@resend.dev>";

    const testHtml = `
      <div style="font-family: sans-serif; padding: 24px; border: 1px solid #e4e4e7; border-radius: 16px; max-width: 520px; margin: auto; background: #ffffff;">
        <h2 style="color: #f48721; margin-top: 0; font-size: 20px;">অভিনন্দন! আপনার ইমেইল গেটওয়ে সফলভাবে কাজ করছে।</h2>
        <p style="color: #52525b; font-size: 14px; line-height: 1.5;">
          গৃহকথন ওয়েবসাইট থেকে স্বয়ংক্রিয়ভাবে গ্রাহকদের কাছে প্রতিটি অর্ডারের কনফার্মেশন, মেমো চালান ও লাইভ কুরিয়ার ট্র্যাকিং ইমেইল পাঠানোর সিস্টেম এখন সক্রিয়।
        </p>
        <div style="background: #f4f4f5; padding: 12px 16px; border-radius: 8px; margin: 16px 0; font-size: 12px; color: #18181b;">
          <strong>গেটওয়ে মাধ্যম:</strong> ${resendApiKey ? "Resend Direct API" : "SMTP Server"}<br>
          <strong>প্রেরক:</strong> ${fromEmail}
        </div>
        <p style="font-size: 11px; color: #a1a1aa; margin: 0;">গৃহকথন (Grihokathon) অটোমেটেড নোটিফিকেশন সিস্টেম</p>
      </div>
    `;

    // 1. Try Resend if configured
    if (resendApiKey) {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [targetEmail],
          subject: "গৃহকথন: টেস্ট ইমেইল নোটিফিকেশন (Resend API)",
          html: testHtml,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        return NextResponse.json({
          success: true,
          message: `Resend API এর মাধ্যমে টেস্ট ইমেইল সফলভাবে পাঠানো হয়েছে ${targetEmail} এ! (ID: ${data.id})`,
        });
      } else {
        return NextResponse.json({ error: data.message || "Resend API error" }, { status: 400 });
      }
    }

    // 2. Otherwise try SMTP
    const host = config["SMTP_HOST"] || process.env.SMTP_HOST || "smtp.gmail.com";
    const port = parseInt(config["SMTP_PORT"] || process.env.SMTP_PORT || "465", 10);
    const smtpUser = config["SMTP_USER"] || process.env.SMTP_USER || "";
    const pass = config["SMTP_PASS"] || process.env.SMTP_PASS || "";

    if (!smtpUser || !pass) {
      return NextResponse.json(
        {
          error: "কোনো ইমেইল ক্রেডেনশিয়াল পাওয়া যায়নি! অনুগ্রহ করে অ্যাডমিন প্যানেলে 'Resend API Key' অথবা 'SMTP Email ও App Password' সেভ করে টেস্ট করুন।",
        },
        { status: 400 }
      );
    }

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user: smtpUser,
        pass,
      },
    });

    const info = await transporter.sendMail({
      from: fromEmail || smtpUser,
      to: targetEmail,
      subject: "গৃহকথন: টেস্ট ইমেইল নোটিফিকেশন (SMTP)",
      html: testHtml,
    });

    return NextResponse.json({
      success: true,
      message: `SMTP এর মাধ্যমে টেস্ট ইমেইল সফলভাবে পাঠানো হয়েছে ${targetEmail} এ! (MessageId: ${info.messageId})`,
    });
  } catch (err: any) {
    console.error("Test email error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to send test email. Please check your credentials." },
      { status: 500 }
    );
  }
}
