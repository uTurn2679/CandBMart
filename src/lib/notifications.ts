import prisma from "@/lib/prisma";
import nodemailer from "nodemailer";
import { generateInvoicePdfBuffer } from "@/lib/pdfGenerator";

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
            "ADMIN_ALERT_EMAIL",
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
    const adminEmail = config["ADMIN_ALERT_EMAIL"] || config["SMTP_USER"] || "22cseahsanhabib@gmail.com";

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

    // 4. Dispatch Email with official Cash Memo & Direct PDF Attachment
    if (emailEnabled) {
      // Generate PDF buffer for invoice attachment
      let pdfAttachment: { filename: string; content: Buffer; contentType: string } | undefined = undefined;
      try {
        if (orderRecord) {
          const pdfBuffer = await generateInvoicePdfBuffer(orderRecord);
          const safeOrderNum = (payload.orderNumber || "memo").replace(/[^a-zA-Z0-9_-]/g, "_");
          pdfAttachment = {
            filename: `Cash-Memo-${safeOrderNum}.pdf`,
            content: pdfBuffer,
            contentType: "application/pdf",
          };
        }
      } catch (pdfErr) {
        console.error("Failed to generate PDF buffer for email attachment:", pdfErr);
      }

      // A. Send to customer if email is provided
      if (targetEmail) {
        await dispatchEmail(targetEmail, emailSubject, emailHtml, config, pdfAttachment).catch((e) =>
          console.error("Customer email dispatch failed:", e)
        );
      } else {
        console.log(`[Auto-Email Preview] No customer email provided for order #${payload.orderNumber}`);
      }

      // B. When order is placed (CONFIRMED), also send Cash Memo copy to store Admin
      if (payload.status === "CONFIRMED" && adminEmail && adminEmail.toLowerCase() !== targetEmail?.toLowerCase()) {
        const adminSubject = `[নতুন অর্ডার ক্যাশ মেমো] #${payload.orderNumber} - ${payload.customerName} (৳${payload.totalAmount.toLocaleString()})`;
        await dispatchEmail(adminEmail, adminSubject, emailHtml, config, pdfAttachment).catch((e) =>
          console.error("Admin cash memo copy email dispatch failed:", e)
        );
      }
    }
  } catch (err) {
    console.error("Error in sendOrderNotification:", err);
  }
}

function generateCashMemoEmailHtml(order: any, payload: NotificationPayload, trackingUrl: string) {
  const { orderNumber, customerName, customerPhone, totalAmount } = payload;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://grihokathon.com";
  const dateFormatted = order?.createdAt
    ? new Date(order.createdAt).toLocaleDateString("bn-BD", { year: "numeric", month: "long", day: "numeric" })
    : new Date().toLocaleDateString("bn-BD", { year: "numeric", month: "long", day: "numeric" });

  const itemsRows = (order?.items || [])
    .map((item: any) => {
      const unitPrice = Number(item.unitPrice || item.variant?.priceOverride || 0);
      const qty = Number(item.quantity || 1);
      const total = Number(item.totalPrice || unitPrice * qty);

      const rawName = String(item.productName || item.product?.name || "পণ্য").trim();
      const parenMatch = rawName.match(/^(.*?)\s*(\([a-zA-Z0-9\s.,\-_&'"]+\))\s*$/);
      const bnName = parenMatch ? parenMatch[1].trim() : rawName;
      const enName = parenMatch ? parenMatch[2].trim() : null;

      const nameHtml = enName
        ? `<div style="font-size: 13.5px; font-weight: 700; color: #0f172a; font-family: 'Hind Siliguri', sans-serif;">${bnName}</div><div style="font-size: 11px; color: #64748b; font-family: 'Times New Roman', serif; margin-top: 2px;">${enName}</div>`
        : `<div style="font-size: 13.5px; font-weight: 700; color: #0f172a; font-family: 'Hind Siliguri', sans-serif;">${bnName}</div>`;

      return `
        <tr style="border-bottom: 1px solid #e2e8f0;">
          <td style="padding: 10px 8px; vertical-align: top;">
            ${nameHtml}
          </td>
          <td style="padding: 10px 8px; font-size: 12px; color: #64748b; text-align: center; vertical-align: top;">
            ${item.variantName || item.variant?.variantName || "Standard"}
          </td>
          <td style="padding: 10px 8px; font-size: 12px; color: #0f172a; font-weight: 700; text-align: center; vertical-align: top;">
            ${qty}
          </td>
          <td style="padding: 10px 8px; font-size: 12px; color: #334155; text-align: right; vertical-align: top;">
            ৳${unitPrice.toLocaleString()}
          </td>
          <td style="padding: 10px 8px; font-size: 13px; color: #0f172a; font-weight: 800; text-align: right; vertical-align: top;">
            ৳${total.toLocaleString()}
          </td>
        </tr>
      `;
    })
    .join("");

  const subtotal = Number(order?.subtotalAmount) || (Number(totalAmount) - (Number(order?.deliveryCharge) || 0) + (Number(order?.discountAmount) || 0)) || Number(totalAmount);
  const deliveryCharge = Number(order?.deliveryCharge || 0);
  const discount = Number(order?.discountAmount || 0);
  const grandTotal = Number(totalAmount || order?.totalAmount || 0);

  return `
    <!DOCTYPE html>
    <html lang="bn">
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>গৃহকথন: অফিসিয়াল ক্যাশ মেমো #${orderNumber}</title>
      <link rel="preconnect" href="https://fonts.googleapis.com">
      <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
      <link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    </head>
    <body style="margin: 0; padding: 24px 12px; background-color: #f1f5f9; font-family: 'Hind Siliguri', 'Noto Sans Bengali', 'SolaimanLipi', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a;">
      <div style="max-width: 620px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 16px rgba(0,0,0,0.06);">
        
        <!-- Memo Brand Header -->
        <div style="padding: 24px 28px; background: #fafafa; border-bottom: 2px solid #f48721;">
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="vertical-align: top;">
                <div style="display: flex; align-items: center; gap: 12px;">
                  <img src="${appUrl}/logo.jpg" alt="Grihokathon" style="width: 52px; height: 52px; object-fit: contain; border-radius: 10px; border: 1px solid #e2e8f0; vertical-align: middle;" />
                  <div style="display: inline-block; vertical-align: middle; margin-left: 10px;">
                    <h1 style="margin: 0; font-size: 22px; font-weight: 900; color: #09090b; letter-spacing: -0.5px;">
                      Grihokathon <span style="color: #f48721; font-size: 16px;">(গৃহকথন)</span>
                    </h1>
                    <p style="margin: 2px 0 0 0; font-size: 12px; font-weight: 700; color: #f48721;">ঘর সাজাতে আপনার সাথে</p>
                    <p style="margin: 2px 0 0 0; font-size: 11px; color: #64748b;">হটলাইন: +880 1804-914606 | ঢাকা, বাংলাদেশ</p>
                  </div>
                </div>
              </td>
              <td style="text-align: right; vertical-align: top;">
                <div style="display: inline-block; background: #fff7ed; color: #ea580c; font-size: 11px; font-weight: 800; padding: 4px 12px; border-radius: 20px; border: 1px solid #fed7aa; text-transform: uppercase;">
                  INVOICE / ক্যাশ মেমো
                </div>
                <div style="font-size: 14px; font-weight: 900; color: #0f172a; margin-top: 6px;">#${orderNumber}</div>
                <div style="font-size: 11px; color: #64748b; margin-top: 2px;">তারিখ: ${dateFormatted}</div>
                <div style="font-size: 11px; font-weight: 700; color: #16a34a; margin-top: 2px;">স্ট্যাটাস: অর্ডার নিশ্চিত হয়েছে</div>
              </td>
            </tr>
          </table>
        </div>

        <div style="padding: 24px 28px;">

          <!-- Customer & Payment Details (Bill To) -->
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 18px; margin-bottom: 24px;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="width: 55%; vertical-align: top; padding-right: 12px;">
                  <span style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: #94a3b8; display: block; margin-bottom: 4px;">ক্রেতার তথ্য (Bill To):</span>
                  <div style="font-size: 14px; font-weight: 800; color: #0f172a;">${customerName}</div>
                  <div style="font-size: 12px; color: #475569; font-weight: 600; margin-top: 2px;">📞 ${customerPhone}</div>
                  <div style="font-size: 12px; color: #475569; margin-top: 3px; line-height: 1.4;">📍 ${order?.deliveryAddress || "ঠিকানা সংরক্ষিত"}</div>
                </td>
                <td style="width: 45%; vertical-align: top; text-align: right;">
                  <span style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: #94a3b8; display: block; margin-bottom: 4px;">পেমেন্ট ও ডেলিভারি:</span>
                  <div style="font-size: 12px; font-weight: 700; color: #0f172a;">
                    পদ্ধতি: ${order?.payment?.paymentMethod === "COD" ? "Cash on Delivery" : (order?.payment?.paymentMethod || "COD")}
                  </div>
                  <div style="font-size: 11px; font-weight: 600; color: #475569; margin-top: 2px;">
                    জোন: ${order?.deliveryZone === "INSIDE_DHAKA" ? "ঢাকার ভিতরে" : "ঢাকার বাইরে"}
                  </div>
                  ${order?.payment?.transactionId ? `<div style="font-size: 11px; font-weight: 600; color: #475569; margin-top: 2px;">TrxID: ${order.payment.transactionId}</div>` : ""}
                  <div style="font-size: 11px; font-weight: 700; color: #d97706; margin-top: 2px;">পেমেন্ট স্ট্যাটাস: ${order?.paymentStatus || "PENDING"}</div>
                </td>
              </tr>
            </table>
          </div>

          <!-- Items Table -->
          <div style="margin-bottom: 24px;">
            <table style="width: 100%; border-collapse: collapse;">
              <thead>
                <tr style="border-bottom: 2px solid #cbd5e1; background: #f8fafc;">
                  <th style="padding: 10px 8px; text-align: left; font-size: 11px; font-weight: 800; color: #475569; text-transform: uppercase;">বিবরণ (Item)</th>
                  <th style="padding: 10px 8px; text-align: center; font-size: 11px; font-weight: 800; color: #475569; text-transform: uppercase;">ভ্যারিয়েন্ট</th>
                  <th style="padding: 10px 8px; text-align: center; font-size: 11px; font-weight: 800; color: #475569; text-transform: uppercase;">পরিমাণ</th>
                  <th style="padding: 10px 8px; text-align: right; font-size: 11px; font-weight: 800; color: #475569; text-transform: uppercase;">একক মূল্য</th>
                  <th style="padding: 10px 8px; text-align: right; font-size: 11px; font-weight: 800; color: #475569; text-transform: uppercase;">মোট টাকা</th>
                </tr>
              </thead>
              <tbody>
                ${itemsRows}
              </tbody>
            </table>
          </div>

          <!-- Bill Summary Calculation -->
          <div style="border-top: 2px solid #e2e8f0; padding-top: 14px; margin-bottom: 24px;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="width: 50%; vertical-align: top; padding-right: 14px;">
                  <div style="font-size: 11px; color: #64748b; line-height: 1.6; background: #f8fafc; padding: 12px; border-radius: 8px; border: 1px dashed #cbd5e1;">
                    <strong style="color: #0f172a;">শর্তাবলী ও নোটিশ:</strong><br>
                    পণ্য গ্রহণের সময় ডেলিভারি রাইডারের সামনে চেক করে বুঝে নিন। কোনো সমস্যা পরিলক্ষিত হলে সাথে সাথে আমাদের হটলাইনে (+880 1804-914606) জানান।
                  </div>
                </td>
                <td style="width: 50%; vertical-align: top;">
                  <table style="width: 100%; font-size: 12px; border-collapse: collapse;">
                    <tr>
                      <td style="padding: 4px 0; color: #64748b; font-weight: 600;">সাবটোটাল:</td>
                      <td style="padding: 4px 0; text-align: right; font-weight: 700; color: #0f172a;">৳${subtotal.toLocaleString()}</td>
                    </tr>
                    <tr>
                      <td style="padding: 4px 0; color: #64748b; font-weight: 600;">ডেলিভারি চার্জ:</td>
                      <td style="padding: 4px 0; text-align: right; font-weight: 700; color: #0f172a;">${deliveryCharge === 0 ? "ফ্রি (৳০)" : `৳${deliveryCharge.toLocaleString()}`}</td>
                    </tr>
                    <tr>
                      <td style="padding: 4px 0; color: #64748b; font-weight: 600;">বিশেষ ছাড় / ডিসকাউন্ট:</td>
                      <td style="padding: 4px 0; text-align: right; font-weight: 700; color: ${discount > 0 ? '#16a34a' : '#0f172a'};">${discount > 0 ? `-৳${discount.toLocaleString()}` : "৳০"}</td>
                    </tr>
                    <tr style="border-top: 2px solid #e2e8f0;">
                      <td style="padding: 10px 0 2px 0; font-size: 14px; font-weight: 900; color: #0f172a;">সর্বমোট প্রদেয়:</td>
                      <td style="padding: 10px 0 2px 0; font-size: 18px; font-weight: 900; color: #f48721; text-align: right;">৳${grandTotal.toLocaleString()}</td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </div>

          <!-- Authority Signature and Verification -->
          <div style="border-top: 1px solid #f1f5f9; padding-top: 18px; margin-bottom: 24px;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="vertical-align: middle; font-size: 11px; color: #94a3b8;">
                  <div>✓ কম্পিউটার জেনারেটেড ডিজিটাল ইনভয়েস/ক্যাশ মেমো।</div>
                  <div style="font-weight: 700; color: #64748b; margin-top: 2px;">গৃহকথন বেছে নেওয়ার জন্য আপনাকে ধন্যবাদ!</div>
                </td>
                <td style="text-align: right; vertical-align: middle;">
                  <div style="display: inline-block; text-align: center;">
                    <div style="border-bottom: 1px solid #94a3b8; width: 140px; margin-bottom: 4px;"></div>
                    <span style="font-size: 10px; font-weight: 800; color: #64748b; text-transform: uppercase;">কর্তৃপক্ষের স্বাক্ষর</span>
                  </div>
                </td>
              </tr>
            </table>
          </div>

          <!-- Action Buttons (View Memo Online / PDF & Live Tracking) -->
          <div style="text-align: center; padding-top: 10px; border-top: 1px dashed #e2e8f0;">
            <table style="margin: 0 auto; border-collapse: collapse;">
              <tr>
                <td style="padding: 6px;">
                  <a href="${trackingUrl}" style="display: inline-block; background: #f48721; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: 800; padding: 12px 24px; border-radius: 12px; box-shadow: 0 4px 12px rgba(244, 135, 33, 0.25);">
                    📄 ক্যাশ মেমো দেখুন ও PDF ডাউনলোড করুন ➔
                  </a>
                </td>
                <td style="padding: 6px;">
                  <a href="${trackingUrl}" style="display: inline-block; background: #0f172a; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: 800; padding: 12px 24px; border-radius: 12px;">
                    🚚 লাইভ কুরিয়ার ট্র্যাকিং
                  </a>
                </td>
              </tr>
            </table>
          </div>

        </div>

        <!-- Memo Email Footer -->
        <div style="background: #f8fafc; border-top: 1px solid #f1f5f9; padding: 14px 20px; text-align: center; font-size: 11px; color: #64748b;">
          গৃহকথন (Grihokathon) • ঘর সাজাতে আপনার সাথে • ঢাকা, বাংলাদেশ
        </div>

      </div>
    </body>
    </html>
  `;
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
      // For CONFIRMED, return the dedicated Cash Memo template
      smsText = `প্রিয় ${customerName}, গৃহকথনে আপনার অর্ডার #${orderNumber} নিশ্চিত হয়েছে। মোট মূল্য: ৳${totalAmount.toLocaleString()}। ক্যাশ মেমো ও ট্র্যাকিং: ${trackingUrl}`;
      emailSubject = `গৃহকথন: অফিসিয়াল ক্যাশ মেমো ও চালান (#${orderNumber})`;
      return {
        smsText,
        emailSubject,
        emailHtml: generateCashMemoEmailHtml(order, payload, trackingUrl),
      };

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

  // Generate minimalist items list for lifecycle updates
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
              <tr>
                <td style="padding: 3px 0; color: #64748b;">বিশেষ ছাড় / ডিসকাউন্ট:</td>
                <td style="padding: 3px 0; text-align: right; font-weight: 600; color: ${Number(order?.discountAmount || 0) > 0 ? '#16a34a' : '#0f172a'};">${Number(order?.discountAmount || 0) > 0 ? `-৳${Number(order.discountAmount).toLocaleString()}` : "৳০"}</td>
              </tr>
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

// Dual Email Dispatcher: Resend REST API or Nodemailer SMTP with optional PDF Attachment
async function dispatchEmail(
  to: string,
  subject: string,
  html: string,
  config: Record<string, string>,
  attachment?: { filename: string; content: Buffer; contentType: string }
) {
  const resendApiKey = config["RESEND_API_KEY"] || process.env.RESEND_API_KEY || "";
  const fromEmail = config["SMTP_FROM_EMAIL"] || process.env.SMTP_FROM_EMAIL || "Grihokathon <22cseahsanhabib@gmail.com>";

  // 1. If Resend API Key is provided, use Resend directly
  if (resendApiKey) {
    try {
      const resendBody: any = {
        from: fromEmail,
        to: [to],
        subject,
        html,
      };

      if (attachment) {
        resendBody.attachments = [
          {
            filename: attachment.filename,
            content: attachment.content.toString("base64"),
          },
        ];
      }

      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(resendBody),
      });
      const data = await res.json();
      if (res.ok) {
        console.log(`[Resend Email Sent with Attachment] Id: ${data.id} to ${to}`);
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

  const mailOptions: any = {
    from: fromEmail,
    to,
    subject,
    html,
  };

  if (attachment) {
    mailOptions.attachments = [
      {
        filename: attachment.filename,
        content: attachment.content,
        contentType: attachment.contentType,
      },
    ];
  }

  const info = await transporter.sendMail(mailOptions);

  console.log(`[Email with PDF Attachment Sent Successfully] MessageId: ${info.messageId} to ${to}`);
}

export interface LowStockAlertItem {
  productId: string;
  productName: string;
  sku?: string | null;
  variantName?: string | null;
  remainingStock: number;
  threshold: number;
}

export async function sendLowStockAlert(items: LowStockAlertItem[], forceEmail?: string) {
  if (!items || items.length === 0) return { success: false, message: "No items provided." };

  try {
    const settings = await prisma.systemSetting.findMany({
      where: {
        key: {
          in: [
            "LOW_STOCK_ALERT_ENABLED",
            "LOW_STOCK_THRESHOLD",
            "ADMIN_ALERT_EMAIL",
            "SMTP_HOST",
            "SMTP_PORT",
            "SMTP_USER",
            "SMTP_PASS",
            "SMTP_FROM_EMAIL",
            "RESEND_API_KEY",
          ],
        },
      },
    });

    const config: Record<string, string> = {};
    settings.forEach((s) => {
      config[s.key] = s.value;
    });

    // Check if enabled (unless forced by manual test)
    if (!forceEmail && config["LOW_STOCK_ALERT_ENABLED"] === "false") {
      console.log("[Stock Alert] Automatic low stock alerts are disabled in settings.");
      return { success: false, message: "Stock alerts are disabled in settings." };
    }

    const adminEmail =
      forceEmail ||
      config["ADMIN_ALERT_EMAIL"] ||
      config["SMTP_USER"] ||
      process.env.ADMIN_ALERT_EMAIL ||
      "22cseahsanhabib@gmail.com";

    if (!adminEmail) {
      console.warn("[Stock Alert] No recipient admin email configured.");
      return { success: false, message: "No admin alert email configured." };
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://grihokathon.com";
    const adminUrl = `${appUrl}/admin`;

    const subject = `⚠️ [স্টক অ্যালার্ট] ${items.length}টি পণ্যের স্টক কমে গেছে! (Grihokathon Alert)`;

    const itemsRows = items
      .map((item) => {
        const isOut = item.remainingStock <= 0;
        return `
          <tr style="border-bottom: 1px solid #fee2e2;">
            <td style="padding: 12px 10px; font-size: 13px; color: #1e293b;">
              <div style="font-weight: 700; color: #0f172a; font-size: 14px;">${item.productName}</div>
              ${item.variantName ? `<div style="font-size: 11px; color: #64748b; margin-top: 2px;">ভ্যারিয়েন্ট: ${item.variantName}</div>` : ""}
              ${item.sku ? `<div style="font-size: 10px; color: #94a3b8; margin-top: 1px;">SKU: ${item.sku}</div>` : ""}
            </td>
            <td style="padding: 12px 10px; text-align: center;">
              <span style="display: inline-block; padding: 4px 10px; border-radius: 9999px; font-size: 12px; font-weight: 800; ${
                isOut
                  ? "background-color: #fee2e2; color: #dc2626;"
                  : "background-color: #fef3c7; color: #d97706;"
              }">
                ${isOut ? "🔴 স্টক শেষ (০)" : `⚠️ ${item.remainingStock} টি বাকি`}
              </span>
            </td>
            <td style="padding: 12px 10px; text-align: center; font-size: 12px; color: #64748b; font-weight: 700;">
              ${item.threshold} টি
            </td>
          </tr>
        `;
      })
      .join("");

    const emailHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px; color: #1e293b;">
        <div style="max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 14px rgba(0, 0, 0, 0.06);">
          
          <!-- Urgent Header Banner -->
          <div style="background: linear-gradient(135deg, #ef4444 0%, #b91c1c 100%); padding: 26px 20px; color: #ffffff; text-align: center;">
            <div style="font-size: 36px; line-height: 1; margin-bottom: 8px;">⚠️</div>
            <h1 style="margin: 0; font-size: 20px; font-weight: 900; letter-spacing: -0.3px;">ইনভেন্টরি স্টক সতর্কবার্তা</h1>
            <p style="margin: 6px 0 0 0; font-size: 13px; color: #fee2e2; font-weight: 500;">
              নিচের পণ্যগুলোর মজুত নির্ধারিত ন্যূনতম সীমার নিচে নেমে এসেছে
            </p>
          </div>

          <!-- Content Body -->
          <div style="padding: 24px;">
            <p style="font-size: 13px; color: #334155; margin-top: 0; line-height: 1.6;">
              সম্মানিত অ্যাডমিন,<br>
              আপনার স্টোরের নিম্নোক্ত পণ্যগুলোর স্টক আশঙ্কাজনকভাবে কমে গেছে। ক্রেতাদের অর্ডার যেন স্টক সংকটে বাতিল না হয়, সে লক্ষ্যে অবিলম্বে পণ্যগুলো রিস্টক করার জন্য অনুরোধ করা হচ্ছে:
            </p>

            <!-- Stock Table -->
            <table style="width: 100%; border-collapse: collapse; margin: 18px 0; background: #fffdfd; border: 1px solid #fecaca; border-radius: 10px; overflow: hidden;">
              <thead>
                <tr style="background: #fee2e2; text-align: left; font-size: 11px; text-transform: uppercase; color: #991b1b; font-weight: 800;">
                  <th style="padding: 10px 10px;">পণ্যের বিবরণ</th>
                  <th style="padding: 10px 10px; text-align: center;">বর্তমান স্টক</th>
                  <th style="padding: 10px 10px; text-align: center;">অ্যালার্ট সীমা</th>
                </tr>
              </thead>
              <tbody>
                ${itemsRows}
              </tbody>
            </table>

            <!-- Quick Restock Button -->
            <div style="text-align: center; margin: 26px 0 14px 0;">
              <a href="${adminUrl}" style="display: inline-block; background: #f48721; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 800; padding: 12px 28px; border-radius: 12px; box-shadow: 0 4px 12px rgba(244, 135, 33, 0.35);">
                অ্যাডমিন প্যানেলে স্টক আপডেট করুন ➔
              </a>
            </div>
            <p style="text-align: center; font-size: 11px; color: #94a3b8; margin: 0;">
              গৃহকথন ই-কমার্স অটোমেটেড ইনভেন্টরি ট্র্যাকিং সিস্টেম
            </p>
          </div>

          <!-- Footer -->
          <div style="background: #f8fafc; border-top: 1px solid #f1f5f9; padding: 12px 20px; text-align: center; font-size: 11px; color: #64748b;">
            গৃহকথন অ্যাডমিন কন্ট্রোল সিস্টেম • Grihokathon Automated Inventory Monitor
          </div>
        </div>
      </body>
      </html>
    `;

    await dispatchEmail(adminEmail, subject, emailHtml, config);

    // Also send instant Telegram notification if configured
    try {
      const telegramBotToken = "8790672203:AAESKrieWtqUf22QevTM9ARLai5qyLXbc5M";
      const telegramChatId = "7020994515";
      if (telegramBotToken && telegramChatId) {
        const itemLines = items
          .map(
            (i) =>
              `• ${i.productName}${i.variantName ? ` (${i.variantName})` : ""}: ${
                i.remainingStock <= 0 ? "❌ স্টক শেষ (0)" : `⚠️ ${i.remainingStock} টি বাকি`
              }`
          )
          .join("\n");
        const tgMsg = encodeURIComponent(
          `⚠️ [স্টক সতর্কবার্তা] ইনভেন্টরি অ্যালার্ট!\n\n${itemLines}\n\nদ্রুত অ্যাডমিন প্যানেলে লগইন করে স্টক রিস্টক করুন।`
        );
        const url = `https://api.telegram.org/bot${telegramBotToken}/sendMessage?chat_id=${telegramChatId}&text=${tgMsg}`;
        await fetch(url).catch((e) => console.error("Telegram Stock Alert Error:", e));
      }
    } catch (e) {
      console.error("Telegram alert error:", e);
    }

    return {
      success: true,
      message: `স্টক অ্যালার্ট সফলভাবে ${adminEmail} এ পাঠানো হয়েছে!`,
    };
  } catch (err: any) {
    console.error("sendLowStockAlert error:", err);
    return { success: false, error: err.message || "Failed to send stock alert." };
  }
}
