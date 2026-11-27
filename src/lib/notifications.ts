import prisma from "@/lib/prisma";
import nodemailer from "nodemailer";

export interface NotificationPayload {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  totalAmount: number;
  status: "CONFIRMED" | "PROCESSING" | "SHIPPED" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED";
  courierName?: string;
  trackingCode?: string;
  currentLocation?: string;
  notes?: string;
}

export async function sendOrderNotification(payload: NotificationPayload) {
  try {
    // 1. Fetch system notification settings
    const settings = await prisma.systemSetting.findMany({
      where: {
        key: {
          in: [
            "SMS_GATEWAY_PROVIDER",
            "SMS_API_KEY",
            "SMS_SENDER_ID",
            "SMS_API_URL",
            "NOTIFICATION_SMS_ENABLED",
            "SMTP_HOST",
            "SMTP_PORT",
            "SMTP_USER",
            "SMTP_PASS",
            "SMTP_FROM_EMAIL",
            "RESEND_API_KEY",
            "NOTIFICATION_EMAIL_ENABLED",
          ],
        },
      },
    });

    const config: Record<string, string> = {};
    settings.forEach((s) => {
      config[s.key] = s.value;
    });

    // 2. Fetch full order snapshot from database for complete email details
    const orderRecord = await prisma.order.findUnique({
      where: { orderNumber: payload.orderNumber },
      include: {
        items: {
          include: {
            product: { select: { name: true } },
            variant: { select: { variantName: true, priceOverride: true } },
          },
        },
        payment: true,
        coupon: true,
      },
    });

    const targetEmail = payload.customerEmail || orderRecord?.customerEmail || null;

    const smsEnabled = config["NOTIFICATION_SMS_ENABLED"] === "true";
    const emailEnabled = config["NOTIFICATION_EMAIL_ENABLED"] !== "false";

    // Prepare message texts based on status and complete order data
    const { smsText, emailSubject, emailHtml } = generateTemplates(payload, orderRecord);

    // 3. Dispatch SMS
    if (smsEnabled && payload.customerPhone) {
      await dispatchSms(payload.customerPhone, smsText, config).catch((e) =>
        console.error("SMS notification dispatch failed:", e)
      );
    } else {
      console.log(`[Auto-SMS Preview] To: ${payload.customerPhone} | Message: ${smsText}`);
    }

    // 4. Dispatch Email with all order information
    if (emailEnabled && targetEmail) {
      await dispatchEmail(targetEmail, emailSubject, emailHtml, config).catch((e) =>
        console.error("Email notification dispatch failed:", e)
      );
    } else {
      if (targetEmail) {
        console.log(`[Auto-Email Preview] Email to: ${targetEmail} | Subject: ${emailSubject}`);
      }
    }
  } catch (err) {
    console.error("Error in sendOrderNotification:", err);
  }
}

function generateTemplates(payload: NotificationPayload, order: any | null) {
  const { orderNumber, customerName, totalAmount, status, courierName, trackingCode, currentLocation, notes } = payload;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://grihokathon.com";
  const trackingUrl = `${appUrl}/order/${orderNumber}`;

  let smsText = "";
  let emailSubject = "";
  let statusBadgeColor = "#f48721";
  let statusBadgeBg = "#fff7ed";
  let statusTitle = "অর্ডার আপডেট";
  let statusNote = "";

  switch (status) {
    case "CONFIRMED":
      statusTitle = "অর্ডার নিশ্চিত হয়েছে";
      statusBadgeColor = "#16a34a";
      statusBadgeBg = "#f0fdf4";
      statusNote = "আপনার অর্ডারটি সফলভাবে গ্রহণ করা হয়েছে। পণ্যটি প্যাকিং সম্পন্ন করে দ্রুত কুরিয়ারে পাঠানো হবে।";
      smsText = `প্রিয় ${customerName}, গৃহকথনে আপনার অর্ডার #${orderNumber} নিশ্চিত হয়েছে। মোট মূল্য: ৳${totalAmount.toLocaleString()}। ট্র্যাকিং: ${trackingUrl}`;
      emailSubject = `গৃহকথন: অর্ডার #${orderNumber} নিশ্চিত হয়েছে`;
      break;

    case "PROCESSING":
      statusTitle = "প্যাকিং সম্পন্ন";
      statusBadgeColor = "#2563eb";
      statusBadgeBg = "#eff6ff";
      statusNote = "আপনার পণ্যটির কোয়ালিটি চেক ও প্যাকেজিং সম্পন্ন হয়েছে। এটি কুরিয়ারে হস্তান্তরের জন্য প্রস্তুত।";
      smsText = `প্রিয় ${customerName}, আপনার অর্ডার #${orderNumber} এর প্যাকেজিং সম্পন্ন হয়েছে। গৃহকথন।`;
      emailSubject = `গৃহকথন: অর্ডার #${orderNumber} প্যাকিং সম্পন্ন হয়েছে`;
      break;

    case "SHIPPED":
      statusTitle = "কুরিয়ারে হস্তান্তর সম্পন্ন";
      statusBadgeColor = "#f48721";
      statusBadgeBg = "#fff7ed";
      statusNote = `পার্সেলটি ${courierName ? courierName : "কুরিয়ারে"} হস্তান্তর করা হয়েছে এবং আপনার পথে রয়েছে।${trackingCode ? ` ট্র্যাকিং কোড: ${trackingCode}।` : ""}${currentLocation ? ` [অবস্থান: ${currentLocation}]` : ""}`;
      smsText = `প্রিয় ${customerName}, আপনার অর্ডার #${orderNumber} কুরিয়ারে পাঠানো হয়েছে${courierName ? ` (${courierName})` : ""}। ${trackingCode ? `ট্র্যাকিং: ${trackingCode}। ` : ""}গৃহকথন।`;
      emailSubject = `গৃহকথন: অর্ডার #${orderNumber} কুরিয়ারে পাঠানো হয়েছে`;
      break;

    case "OUT_FOR_DELIVERY":
      statusTitle = "ডেলিভারির জন্য বের হয়েছে";
      statusBadgeColor = "#d97706";
      statusBadgeBg = "#fffbeb";
      statusNote = "ডেলিভারি রাইডার পার্সেল নিয়ে আপনার ঠিকানায় রওনা হয়েছেন। অনুগ্রহ করে ফোনটি সচল রাখুন।";
      smsText = `প্রিয় ${customerName}, আপনার অর্ডার #${orderNumber} ডেলিভারির জন্য বের হয়েছে। রাইডার শীঘ্রই কল করবেন। গৃহকথন।`;
      emailSubject = `গৃহকথন: অর্ডার #${orderNumber} ডেলিভারির জন্য বের হয়েছে`;
      break;

    case "DELIVERED":
      statusTitle = "ডেলিভারি সম্পন্ন";
      statusBadgeColor = "#059669";
      statusBadgeBg = "#ecfdf5";
      statusNote = "পার্সেলটি সফলভাবে আপনার হাতে পৌঁছেছে। আমাদের সঙ্গে থাকার জন্য ধন্যবাদ!";
      smsText = `প্রিয় ${customerName}, আপনার অর্ডার #${orderNumber} সফলভাবে ডেলিভারি হয়েছে। আমাদের পণ্য ভালো লাগলে রিভিউ দিন। ধন্যবাদ!`;
      emailSubject = `গৃহকথন: অর্ডার #${orderNumber} ডেলিভারি সম্পন্ন হয়েছে`;
      break;

    case "CANCELLED":
      statusTitle = "অর্ডার বাতিল";
      statusBadgeColor = "#dc2626";
      statusBadgeBg = "#fef2f2";
      statusNote = "আপনার অর্ডারটি বাতিল করা হয়েছে। প্রয়োজনে আমাদের হেল্পলাইনে যোগাযোগ করুন।";
      smsText = `প্রিয় ${customerName}, আপনার অর্ডার #${orderNumber} বাতিল করা হয়েছে। প্রয়োজনে যোগাযোগ করুন। গৃহকথন।`;
      emailSubject = `গৃহকথন: অর্ডার #${orderNumber} বাতিল সংক্রান্ত`;
      break;

    default:
      statusTitle = `স্ট্যাটাস: ${status}`;
      statusNote = `আপনার অর্ডারের বর্তমান অবস্থা: ${status}।`;
      smsText = `প্রিয় ${customerName}, আপনার অর্ডার #${orderNumber} এর বর্তমান অবস্থা: ${status}। গৃহকথন।`;
      emailSubject = `গৃহকথন: অর্ডার #${orderNumber} আপডেট`;
  }

  // Generate minimalist items list
  const itemsHtml = (order?.items || [])
    .map((item: any) => {
      const price = Number(item.totalPrice ?? (item.unitPrice ? item.unitPrice * item.quantity : 0)) || 0;
      return `
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #f1f5f9; font-size: 13px; color: #1e293b;">
            <div style="font-weight: 600;">${item.productName || item.product?.name || "Product"}</div>
            ${item.variantName ? `<div style="font-size: 11px; color: #64748b; margin-top: 2px;">${item.variantName}</div>` : ""}
          </td>
          <td style="padding: 10px 0; border-bottom: 1px solid #f1f5f9; font-size: 12px; color: #64748b; text-align: center;">×${item.quantity || 1}</td>
          <td style="padding: 10px 0; border-bottom: 1px solid #f1f5f9; font-size: 13px; font-weight: 700; color: #0f172a; text-align: right;">৳${price.toLocaleString()}</td>
        </tr>
      `;
    })
    .join("");

  const emailHtml = `
    <!DOCTYPE html>
    <html lang="bn">
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${emailSubject}</title>
    </head>
    <body style="margin: 0; padding: 24px 12px; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0f172a;">
      <div style="max-width: 500px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.04);">
        
        <!-- Header -->
        <div style="padding: 20px 24px; text-align: center; border-bottom: 1px solid #f1f5f9;">
          <h1 style="margin: 0; font-size: 18px; font-weight: 800; color: #09090b; letter-spacing: -0.5px;">
            গৃহকথন <span style="color: #f48721;">Grihokathon</span>
          </h1>
        </div>

        <div style="padding: 24px;">
          
          <!-- Status Banner -->
          <div style="text-align: center; margin-bottom: 24px;">
            <span style="display: inline-block; background: ${statusBadgeBg}; color: ${statusBadgeColor}; font-size: 11px; font-weight: 800; padding: 4px 12px; border-radius: 20px; border: 1px solid ${statusBadgeColor}30; margin-bottom: 10px;">
              ${statusTitle}
            </span>
            <div style="font-size: 15px; font-weight: 800; color: #0f172a; margin-bottom: 4px;">অর্ডার #${orderNumber}</div>
            <p style="margin: 0; font-size: 13px; color: #475569; line-height: 1.5;">${statusNote}</p>
          </div>

          <!-- Items Table -->
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">
            <thead>
              <tr style="border-bottom: 1px solid #e2e8f0;">
                <th style="padding-bottom: 8px; text-align: left; font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase;">পণ্য</th>
                <th style="padding-bottom: 8px; text-align: center; font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase;">পরিমাণ</th>
                <th style="padding-bottom: 8px; text-align: right; font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase;">মূল্য</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>

          <!-- Bill Summary -->
          <div style="background: #f8fafc; border-radius: 12px; padding: 12px 16px; margin-bottom: 20px; border: 1px solid #f1f5f9;">
            <table style="width: 100%; font-size: 12px; border-collapse: collapse;">
              <tr>
                <td style="padding: 3px 0; color: #64748b;">সাবটোটাল:</td>
                <td style="padding: 3px 0; text-align: right; font-weight: 600; color: #0f172a;">৳${(Number(order?.subtotalAmount) || (Number(totalAmount) - (Number(order?.deliveryCharge) || 0)) || 0).toLocaleString()}</td>
              </tr>
              <tr>
                <td style="padding: 3px 0; color: #64748b;">ডেলিভারি চার্জ:</td>
                <td style="padding: 3px 0; text-align: right; font-weight: 600; color: #0f172a;">৳${(Number(order?.deliveryCharge) || 0).toLocaleString()}</td>
              </tr>
              ${
                Number(order?.discountAmount) > 0
                  ? `
              <tr>
                <td style="padding: 3px 0; color: #16a34a;">কুপন ছাড়:</td>
                <td style="padding: 3px 0; text-align: right; font-weight: 600; color: #16a34a;">-৳${Number(order.discountAmount).toLocaleString()}</td>
              </tr>
              `
                  : ""
              }
              <tr style="border-top: 1px solid #e2e8f0;">
                <td style="padding: 8px 0 2px 0; font-size: 13px; font-weight: 800; color: #0f172a;">সর্বমোট:</td>
                <td style="padding: 8px 0 2px 0; font-size: 15px; font-weight: 900; color: #f48721; text-align: right;">৳${(Number(totalAmount) || Number(order?.totalAmount) || 0).toLocaleString()}</td>
              </tr>
            </table>
          </div>

          <!-- Compact Details (Shipping & Payment) -->
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px 14px; margin-bottom: 24px; font-size: 12px; line-height: 1.5;">
            <div style="margin-bottom: 8px;">
              <span style="color: #64748b;">ডেলিভারি ঠিকানা:</span>
              <div style="font-weight: 600; color: #0f172a; margin-top: 1px;">${customerName} (${payload.customerPhone})</div>
              <div style="color: #475569;">${order?.deliveryAddress || "ঠিকানা সংরক্ষিত"}</div>
            </div>
            <div style="padding-top: 8px; border-top: 1px dashed #e2e8f0; display: flex; justify-content: space-between;">
              <div>
                <span style="color: #64748b;">পেমেন্ট:</span>
                <span style="font-weight: 600; color: #0f172a;"> ${order?.payment?.paymentMethod || "COD"} (${order?.paymentStatus || "PENDING"})</span>
              </div>
              ${
                courierName || trackingCode
                  ? `
              <div>
                <span style="color: #64748b;">কুরিয়ার:</span>
                <span style="font-weight: 600; color: #f48721;"> ${courierName || "কুরিয়ার"} (${trackingCode || "In Transit"})</span>
              </div>
              `
                  : ""
              }
            </div>
          </div>

          <!-- Track CTA Button -->
          <div style="text-align: center; margin-bottom: 12px;">
            <a href="${trackingUrl}" style="display: block; background: #f48721; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: 700; padding: 12px 24px; border-radius: 10px; text-align: center;">
              অর্ডার লাইভ ট্র্যাক করুন (Track Order) ➔
            </a>
          </div>

        </div>

        <!-- Footer -->
        <div style="background: #f8fafc; border-top: 1px solid #f1f5f9; padding: 14px 20px; text-align: center; font-size: 11px; color: #64748b;">
          গৃহকথন • ধন্যবাদ আমাদের সাথে থাকার জন্য।
        </div>

      </div>
    </body>
    </html>
  `;

  return { smsText, emailSubject, emailHtml };
}

// Universal Bangladesh Bulk SMS Dispatcher (BulkSMSBD / Greenweb / MiMSMS / Custom HTTP)
async function dispatchSms(phoneNumber: string, message: string, config: Record<string, string>) {
  const cleanPhone = phoneNumber.replace(/\D/g, "").slice(-11);
  const formattedPhone = cleanPhone.startsWith("88") ? cleanPhone : `88${cleanPhone}`;

  const provider = (config["SMS_GATEWAY_PROVIDER"] || "BULKSMSBD").toUpperCase();
  const apiKey = config["SMS_API_KEY"] || "";
  const senderId = config["SMS_SENDER_ID"] || "";

  if (!apiKey) {
    console.warn("SMS API Key not configured in admin settings.");
    return;
  }

  if (provider === "BULKSMSBD") {
    const url = "https://bulksmsbd.net/api/smsapi";
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: apiKey,
        senderid: senderId,
        number: formattedPhone,
        message: message,
      }),
    });
  } else if (provider === "GREENWEB") {
    const url = `http://api.greenweb.com.bd/api.php?token=${apiKey}&to=${formattedPhone}&message=${encodeURIComponent(message)}`;
    await fetch(url);
  } else if (provider === "MIMSMS") {
    const url = "https://api.mimsms.com/api/SmsSending/Send";
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        apiKey,
        senderName: senderId,
        mobileNumber: formattedPhone,
        message,
      }),
    });
  } else if (config["SMS_API_URL"]) {
    // Custom endpoint template
    const endpoint = config["SMS_API_URL"]
      .replace("{PHONE}", formattedPhone)
      .replace("{MESSAGE}", encodeURIComponent(message))
      .replace("{KEY}", apiKey)
      .replace("{SENDER}", senderId);
    await fetch(endpoint);
  }
}

// Dual Email Dispatcher: Resend REST API or Nodemailer SMTP
async function dispatchEmail(to: string, subject: string, html: string, config: Record<string, string>) {
  const resendApiKey = config["RESEND_API_KEY"] || process.env.RESEND_API_KEY || "";
  const fromEmail = config["SMTP_FROM_EMAIL"] || process.env.SMTP_FROM_EMAIL || "Grihokathon <onboarding@resend.dev>";

  // 1. If Resend API Key is provided, use Resend directly
  if (resendApiKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [to],
          subject,
          html,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        console.log(`[Resend Email Sent] Id: ${data.id} to ${to}`);
        return;
      } else {
        console.error("Resend API dispatch error:", data);
      }
    } catch (e) {
      console.error("Resend fetch error:", e);
    }
  }

  // 2. Otherwise use SMTP (Gmail / Webmail / Custom SMTP)
  const host = config["SMTP_HOST"] || process.env.SMTP_HOST || "smtp.gmail.com";
  const port = parseInt(config["SMTP_PORT"] || process.env.SMTP_PORT || "465", 10);
  const user = config["SMTP_USER"] || process.env.SMTP_USER || "";
  const pass = config["SMTP_PASS"] || process.env.SMTP_PASS || "";

  if (!user || !pass) {
    console.warn(`[Email Notification Queued] SMTP not configured. To: ${to} | Subject: ${subject}`);
    return;
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass,
    },
  });

  const info = await transporter.sendMail({
    from: fromEmail,
    to,
    subject,
    html,
  });

  console.log(`[Email Sent Successfully] MessageId: ${info.messageId} to ${to}`);
}
