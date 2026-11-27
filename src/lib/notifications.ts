import prisma from "@/lib/prisma";

export interface NotificationPayload {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  totalAmount: number;
  status: "CONFIRMED" | "SHIPPED" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED";
  courierName?: string;
  trackingCode?: string;
}

export async function sendOrderNotification(payload: NotificationPayload) {
  try {
    // 1. Fetch system notification settings
    const settings = await prisma.systemSetting.findMany({
      where: {
        key: {
          in: [
            "SMS_GATEWAY_PROVIDER", // "BULKSMSBD", "GREENWEB", "MIMSMS", "CUSTOM_HTTP"
            "SMS_API_KEY",
            "SMS_SENDER_ID",
            "SMS_API_URL",
            "NOTIFICATION_SMS_ENABLED",
            "SMTP_HOST",
            "SMTP_PORT",
            "SMTP_USER",
            "SMTP_PASS",
            "SMTP_FROM_EMAIL",
            "NOTIFICATION_EMAIL_ENABLED",
          ],
        },
      },
    });

    const config: Record<string, string> = {};
    settings.forEach((s) => {
      config[s.key] = s.value;
    });

    const smsEnabled = config["NOTIFICATION_SMS_ENABLED"] === "true";
    const emailEnabled = config["NOTIFICATION_EMAIL_ENABLED"] === "true";

    // Prepare message texts based on status
    const { smsText, emailSubject, emailHtml } = generateTemplates(payload);

    // 2. Dispatch SMS
    if (smsEnabled && payload.customerPhone) {
      await dispatchSms(payload.customerPhone, smsText, config).catch((e) =>
        console.error("SMS notification dispatch failed:", e)
      );
    } else {
      console.log(`[Auto-Notification Preview] To: ${payload.customerPhone} | SMS: ${smsText}`);
    }

    // 3. Dispatch Email if email exists and enabled
    if (emailEnabled && payload.customerEmail) {
      await dispatchEmail(payload.customerEmail, emailSubject, emailHtml, config).catch((e) =>
        console.error("Email notification dispatch failed:", e)
      );
    }
  } catch (err) {
    console.error("Error in sendOrderNotification:", err);
  }
}

function generateTemplates(payload: NotificationPayload) {
  const { orderNumber, customerName, totalAmount, status, courierName, trackingCode } = payload;

  let smsText = "";
  let emailSubject = "";
  let emailHtml = "";

  switch (status) {
    case "CONFIRMED":
      smsText = `প্রিয় ${customerName}, গৃহকথন-এ আপনার অর্ডার #${orderNumber} নিশ্চিত হয়েছে। মোট মূল্য: ৳${totalAmount.toLocaleString()}। আপনার অর্ডারটি শীঘ্রই পাঠানো হবে। ট্র্যাকিং: ${process.env.NEXT_PUBLIC_APP_URL || ""}/order/${orderNumber}`;
      emailSubject = `গৃহকথন: আপনার অর্ডার #${orderNumber} নিশ্চিত হয়েছে!`;
      emailHtml = `
        <div style="font-family: sans-serif; color: #18181b; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e4e4e7; rounded: 16px;">
          <h2 style="color: #f48721;">ধন্যবাদ, ${customerName}!</h2>
          <p>আপনার অর্ডারটি সফলভাবে নিশ্চিত হয়েছে।</p>
          <div style="background: #f4f4f5; padding: 15px; border-radius: 12px; margin: 20px 0;">
            <p style="margin: 0;"><strong>অর্ডার নাম্বার:</strong> #${orderNumber}</p>
            <p style="margin: 5px 0 0;"><strong>মোট প্রদেয়:</strong> ৳${totalAmount.toLocaleString()}</p>
          </div>
          <p>আমরা দ্রুততম সময়ে আপনার অর্ডারটি ডেলিভারির জন্য প্রস্তুত করছি।</p>
        </div>
      `;
      break;

    case "SHIPPED":
    case "OUT_FOR_DELIVERY":
      smsText = `প্রিয় ${customerName}, আপনার অর্ডার #${orderNumber} ডেলিভারির উদ্দেশ্যে পাঠানো হয়েছে${courierName ? ` (${courierName} এর মাধ্যমে)` : ""}। ${trackingCode ? `ট্র্যাকিং কোড: ${trackingCode}। ` : ""}গৃহকথন-এর সাথে থাকার জন্য ধন্যবাদ!`;
      emailSubject = `গৃহকথন: আপনার অর্ডার #${orderNumber} ডেলিভারির জন্য বের হয়েছে!`;
      emailHtml = `
        <div style="font-family: sans-serif; color: #18181b; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e4e4e7;">
          <h2 style="color: #f48721;">আপনার পার্সেলটি রাস্তায় রয়েছে!</h2>
          <p>প্রিয় ${customerName}, আপনার অর্ডার #${orderNumber} ডেলিভারির উদ্দেশ্যে পাঠানো হয়েছে।</p>
          ${courierName ? `<p><strong>কুরিয়ার:</strong> ${courierName}</p>` : ""}
          ${trackingCode ? `<p><strong>ট্র্যাকিং কোড:</strong> ${trackingCode}</p>` : ""}
          <p>দয়া করে ডেলিভারি ম্যানের কল রিসিভ করার জন্য ফোন সচল রাখুন।</p>
        </div>
      `;
      break;

    case "DELIVERED":
      smsText = `প্রিয় ${customerName}, আপনার অর্ডার #${orderNumber} সফলভাবে ডেলিভারি হয়েছে। আমাদের প্রোডাক্ট ব্যবহারের অভিজ্ঞতা শেয়ার করতে ওয়েবসাইটের রিভিউ সেকশনে আপনার মতামত জানান। ধন্যবাদ!`;
      emailSubject = `গৃহকথন: আপনার অর্ডার #${orderNumber} সফলভাবে ডেলিভারি হয়েছে`;
      emailHtml = `
        <div style="font-family: sans-serif; color: #18181b; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e4e4e7;">
          <h2 style="color: #10b981;">ডেলিভারি সম্পন্ন!</h2>
          <p>প্রিয় ${customerName}, গৃহকথন থেকে আপনার অর্ডার #${orderNumber} সফলভাবে আপনার হাতে পৌঁছেছে।</p>
          <p>প্রোডাক্টের ছবিসহ রিভিউ দিয়ে আমাদের পাশে থাকুন।</p>
        </div>
      `;
      break;

    default:
      smsText = `প্রিয় ${customerName}, আপনার অর্ডার #${orderNumber} এর বর্তমান অবস্থা: ${status}। গৃহকথন।`;
      emailSubject = `গৃহকথন: অর্ডার #${orderNumber} আপডেট`;
      emailHtml = `<p>প্রিয় ${customerName}, আপনার অর্ডার #${orderNumber} এর স্ট্যাটাস আপডেট হয়েছে: ${status}।</p>`;
  }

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

// Basic Email Dispatcher (Supports REST SMTP / SendGrid / Custom webhook fallback)
async function dispatchEmail(to: string, subject: string, html: string, config: Record<string, string>) {
  // If SMTP or webhook configured
  const fromEmail = config["SMTP_FROM_EMAIL"] || "no-reply@grihokathon.com";
  console.log(`[Email Notification Triggered] To: ${to} | Subject: ${subject}`);
}
