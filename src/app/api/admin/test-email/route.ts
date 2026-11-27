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

    // Fetch SMTP settings
    const settings = await prisma.systemSetting.findMany({
      where: {
        key: { in: ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS", "SMTP_FROM_EMAIL"] },
      },
    });

    const config: Record<string, string> = {};
    settings.forEach((s) => {
      config[s.key] = s.value;
    });

    const host = config["SMTP_HOST"] || process.env.SMTP_HOST || "smtp.gmail.com";
    const port = parseInt(config["SMTP_PORT"] || process.env.SMTP_PORT || "465", 10);
    const smtpUser = config["SMTP_USER"] || process.env.SMTP_USER || "";
    const pass = config["SMTP_PASS"] || process.env.SMTP_PASS || "";
    const fromEmail = config["SMTP_FROM_EMAIL"] || process.env.SMTP_FROM_EMAIL || smtpUser || "Grihokathon <noreply@grihokathon.com>";

    if (!smtpUser || !pass) {
      return NextResponse.json(
        {
          error: "SMTP Credentials missing! Please provide SMTP Email/Username and App Password in settings first.",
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
      from: fromEmail,
      to: targetEmail,
      subject: "গৃহকথন: টেস্ট ইমেইল নোটিফিকেশন (Test Email)",
      html: `
        <div style="font-family: sans-serif; padding: 20px; border: 1px solid #e4e4e7; border-radius: 12px; max-width: 500px; margin: auto;">
          <h2 style="color: #f48721; margin-top: 0;">অভিনন্দন! আপনার ইমেইল কনফিগারেশন সফল হয়েছে।</h2>
          <p>গৃহকথন ওয়েবসাইট থেকে স্বয়ংক্রিয়ভাবে কাস্টমারদের অর্ডারের বিবরণ, চালান ও ট্র্যাকিং তথ্য ইমেইলে পাঠানোর সুবিধা এখন সক্রিয়।</p>
          <hr style="border: none; border-top: 1px solid #f4f4f5; margin: 15px 0;">
          <p style="font-size: 11px; color: #71717a; margin: 0;">প্রেরক: ${fromEmail}</p>
        </div>
      `,
    });

    return NextResponse.json({
      success: true,
      message: `Test email successfully sent to ${targetEmail}! MessageId: ${info.messageId}`,
    });
  } catch (err: any) {
    console.error("Test email error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to send test email. Please check your SMTP credentials." },
      { status: 500 }
    );
  }
}
