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
  let statusTitle = "অর্ডার নিশ্চিত হয়েছে";
  let currentStageText = "";
  let productConditionDescription = "";
  let activeStep = 1; // 1: Confirmed, 2: Processing, 3: Shipped, 4: Out for delivery, 5: Delivered

  switch (status) {
    case "CONFIRMED":
      activeStep = 1;
      statusTitle = "আপনার অর্ডারটি সফলভাবে গ্রহণ ও নিশ্চিত হয়েছে!";
      statusBadgeColor = "#16a34a"; // green
      currentStageText = "অর্ডার নিশ্চিতকরণ সম্পন্ন (Order Confirmed)";
      productConditionDescription = "আপনার অর্ডারটি আমাদের সিস্টেমে সফলভাবে গৃহীত হয়েছে। পণ্যসমূহ বর্তমানে ওয়্যারহাউস ইনভেন্টরি থেকে সংগ্রহ করে কোয়ালিটি চেকিং ও প্যাকেজিংয়ের জন্য প্রস্তুত করা হচ্ছে।";
      smsText = `প্রিয় ${customerName}, গৃহকথন-এ আপনার অর্ডার #${orderNumber} নিশ্চিত হয়েছে। মোট মূল্য: ৳${totalAmount.toLocaleString()}। ট্র্যাকিং: ${trackingUrl}`;
      emailSubject = `গৃহকথন: আপনার অর্ডার #${orderNumber} নিশ্চিত হয়েছে - অর্ডারের বিস্তারিত তথ্য`;
      break;

    case "PROCESSING":
      activeStep = 2;
      statusTitle = "আপনার অর্ডারটির প্যাকেজিং ও প্রসেসিং সম্পন্ন হয়েছে!";
      statusBadgeColor = "#3b82f6"; // blue
      currentStageText = "প্যাকেজিং ও প্রসেসিং সম্পন্ন (Order Packaged)";
      productConditionDescription = "আপনার পণ্যটি মান নিয়ন্ত্রণ পরীক্ষায় উত্তীর্ণ হয়েছে এবং বাবল র‍্যাপ ও প্রটেক্টিভ বক্সে নিরাপদভাবে প্যাকেজিং করা হয়েছে। পার্সেলটি কুরিয়ার প্রতিনিধির কাছে হস্তান্তরের জন্য সম্পূর্ণ প্রস্তুত।";
      smsText = `প্রিয় ${customerName}, আপনার অর্ডার #${orderNumber} এর প্যাকেজিং সম্পন্ন হয়েছে। শীঘ্রই কুরিয়ারে হস্তান্তর করা হবে। গৃহকথন।`;
      emailSubject = `গৃহকথন: অর্ডার #${orderNumber} প্যাকেজিং সম্পন্ন হয়েছে`;
      break;

    case "SHIPPED":
      activeStep = 3;
      statusTitle = "আপনার পার্সেলটি কুরিয়ারে হস্তান্তর করা হয়েছে!";
      statusBadgeColor = "#f48721"; // orange
      currentStageText = `কুরিয়ারে হস্তান্তর ও ট্রানজিটে রয়েছে${courierName ? ` (${courierName})` : ""}`;
      productConditionDescription = `আপনার পার্সেলটি সফলভাবে ${courierName || "কুরিয়ার সার্ভিসে"} হস্তান্তর করা হয়েছে। পার্সেলটি এখন ট্রানজিটে রয়েছে এবং আপনার গন্তব্য জেলার ডেলিভারি হাবে প্রেরিত হচ্ছে।${currentLocation ? ` [বর্তমান অবস্থান: ${currentLocation}]` : ""}${notes ? ` [${notes}]` : ""}`;
      smsText = `প্রিয় ${customerName}, আপনার অর্ডার #${orderNumber} ডেলিভারির উদ্দেশ্যে পাঠানো হয়েছে${courierName ? ` (${courierName})` : ""}। ${trackingCode ? `ট্র্যাকিং কোড: ${trackingCode}। ` : ""}গৃহকথন।`;
      emailSubject = `গৃহকথন: আপনার অর্ডার #${orderNumber} কুরিয়ারে হস্তান্তর করা হয়েছে - বর্তমান অবস্থা`;
      break;

    case "OUT_FOR_DELIVERY":
      activeStep = 4;
      statusTitle = "ডেলিভারি রাইডার আপনার ঠিকানায় রওনা দিয়েছেন!";
      statusBadgeColor = "#f48721"; // orange
      currentStageText = "ডেলিভারির জন্য বের হয়েছে (Out for Delivery)";
      productConditionDescription = "আপনার পার্সেলটি আপনার স্থানীয় ডেলিভারি হাবে পৌঁছেছে এবং ডেলিভারি ম্যান পণ্যটি নিয়ে আপনার ঠিকানায় ডেলিভারির উদ্দেশ্যে রওনা হয়েছেন। যেকোনো সময় ডেলিভারি ম্যান আপনাকে কল করতে পারেন, অনুগ্রহ করে ফোনটি সচল রাখুন।";
      smsText = `প্রিয় ${customerName}, আপনার অর্ডার #${orderNumber} ডেলিভারির জন্য বের হয়েছে। রাইডার শীঘ্রই যোগাযোগ করবেন। ফোন সচল রাখুন। গৃহকথন।`;
      emailSubject = `গৃহকথন: অর্ডার #${orderNumber} ডেলিভারির জন্য বের হয়েছে`;
      break;

    case "DELIVERED":
      activeStep = 5;
      statusTitle = "আপনার পার্সেলটি সফলভাবে ডেলিভারি হয়েছে!";
      statusBadgeColor = "#059669"; // emerald
      currentStageText = "ডেলিভারি সম্পন্ন (Delivered Successfully)";
      productConditionDescription = "পার্সেলটি আপনার হাতে সফলভাবে হস্তান্তর করা হয়েছে। গৃহকথন থেকে কেনাকাটা করার জন্য ধন্যবাদ। আমাদের পণ্যের কোয়ালিটি ও ব্যবহারিক অভিজ্ঞতা কেমন হলো তা জানাতে আমাদের ওয়েবসাইটে ছবিসহ আপনার মূল্যবান রিভিউ দিন।";
      smsText = `প্রিয় ${customerName}, আপনার অর্ডার #${orderNumber} সফলভাবে ডেলিভারি হয়েছে। আমাদের পণ্য ব্যবহারের অভিজ্ঞতা শেয়ার করতে রিভিউ দিন। ধন্যবাদ!`;
      emailSubject = `গৃহকথন: অর্ডার #${orderNumber} ডেলিভারি সফলভাবে সম্পন্ন হয়েছে`;
      break;

    case "CANCELLED":
      activeStep = 0;
      statusTitle = "আপনার অর্ডারটি বাতিল করা হয়েছে";
      statusBadgeColor = "#dc2626"; // red
      currentStageText = "অর্ডার বাতিল (Order Cancelled)";
      productConditionDescription = "আপনার অর্ডারটি কোনো কারণে বাতিল করা হয়েছে। কোনো জিজ্ঞাসা বা পেমেন্ট রিফান্ড সংক্রান্ত প্রয়োজনে আমাদের হেল্পলাইনে যোগাযোগ করার অনুরোধ করা হলো।";
      smsText = `প্রিয় ${customerName}, আপনার অর্ডার #${orderNumber} বাতিল করা হয়েছে। প্রয়োজনে আমাদের হেল্পলাইনে যোগাযোগ করুন। গৃহকথন।`;
      emailSubject = `গৃহকথন: অর্ডার #${orderNumber} বাতিল সংক্রান্ত তথ্য`;
      break;

    default:
      statusTitle = `অর্ডার স্ট্যাটাস আপডেট: ${status}`;
      currentStageText = `স্ট্যাটাস: ${status}`;
      productConditionDescription = `আপনার অর্ডার #${orderNumber} এর স্ট্যাটাস আপডেট করা হয়েছে: ${status}।`;
      smsText = `প্রিয় ${customerName}, আপনার অর্ডার #${orderNumber} এর বর্তমান অবস্থা: ${status}। গৃহকথন।`;
      emailSubject = `গৃহকথন: অর্ডার #${orderNumber} আপডেট`;
  }

  // Visual Stepper HTML
  const steps = [
    { num: 1, name: "অর্ডার কনফার্ম" },
    { num: 2, name: "প্যাকেজিং" },
    { num: 3, name: "কুরিয়ারে হস্তান্তর" },
    { num: 4, name: "ডেলিভারির পথে" },
    { num: 5, name: "ডেলিভারি সম্পন্ন" },
  ];

  const stepperHtml = steps
    .map((s) => {
      const isCompleted = activeStep >= s.num && activeStep !== 0;
      const isCurrent = activeStep === s.num;
      const color = isCompleted ? "#f48721" : "#d1d5db";
      const textColor = isCurrent ? "#f48721" : isCompleted ? "#18181b" : "#9ca3af";
      const fontWeight = isCurrent ? "800" : "600";
      return `
        <td style="text-align: center; width: 20%; padding: 0 4px;">
          <div style="width: 24px; height: 24px; border-radius: 50%; background: ${isCompleted ? "#f48721" : "#f3f4f6"}; color: ${isCompleted ? "#ffffff" : "#9ca3af"}; display: inline-flex; align-items: center; justify-content: center; font-size: 11px; font-weight: bold; margin-bottom: 6px; border: 2px solid ${color};">
            ${isCompleted ? "✓" : s.num}
          </div>
          <div style="font-size: 10px; font-weight: ${fontWeight}; color: ${textColor}; line-height: 1.2;">
            ${s.name}
          </div>
        </td>
      `;
    })
    .join("");

  // Generate full HTML itemized order receipt
  const itemsHtml = (order?.items || [])
    .map(
      (item: any) => `
        <tr style="border-bottom: 1px solid #f4f4f5;">
          <td style="padding: 12px 8px; font-size: 13px; color: #18181b;">
            <strong>${item.productName || item.product?.name || "Product"}</strong>
            ${item.variantName ? `<br><span style="color: #71717a; font-size: 11px;">ভ্যারিয়েন্ট: ${item.variantName}</span>` : ""}
          </td>
          <td style="padding: 12px 8px; font-size: 13px; text-align: center; color: #52525b;">${item.quantity}</td>
          <td style="padding: 12px 8px; font-size: 13px; text-align: right; color: #18181b; font-weight: 600;">৳${Number(item.price).toLocaleString()}</td>
          <td style="padding: 12px 8px; font-size: 13px; text-align: right; color: #18181b; font-weight: bold;">৳${(Number(item.price) * item.quantity).toLocaleString()}</td>
        </tr>
      `
    )
    .join("");

  const emailHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${emailSubject}</title>
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px 12px; color: #18181b;">
      <div style="max-width: 620px; margin: 0 auto; background: #ffffff; border-radius: 20px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
        
        <!-- Header Banner -->
        <div style="background: linear-gradient(135deg, #18181b 0%, #27272a 100%); padding: 28px 24px; text-align: center;">
          <h1 style="color: #ffffff; margin: 0; font-size: 22px; font-weight: 800; letter-spacing: -0.5px;">গৃহকথন <span style="color: #f48721;">Grihokathon</span></h1>
          <p style="color: #a1a1aa; margin: 6px 0 0 0; font-size: 12px; font-weight: 500;">আপনার বিশ্বস্ত হোম ডেকর ও লাইফস্টাইল পার্টনার</p>
        </div>

        <div style="padding: 28px 24px;">
          <!-- Status Banner -->
          <div style="background: #fcfcfd; border: 1px solid #f1f5f9; border-left: 4px solid ${statusBadgeColor}; padding: 18px; border-radius: 12px; margin-bottom: 20px;">
            <div style="display: inline-block; background: ${statusBadgeColor}15; color: ${statusBadgeColor}; font-size: 10px; font-weight: 800; text-transform: uppercase; padding: 3px 8px; border-radius: 6px; margin-bottom: 6px;">
              ${currentStageText}
            </div>
            <h2 style="margin: 0; font-size: 16px; color: #09090b; font-weight: 700;">${statusTitle}</h2>
            <p style="margin: 6px 0 0 0; font-size: 13px; color: #52525b; line-height: 1.5;">
              প্রিয় <strong>${customerName}</strong>, আপনার অর্ডারের বর্তমান অবস্থা নিচে তুলে ধরা হলো।
            </p>
          </div>

          <!-- Product Current Condition Card -->
          <div style="background: #fffbeb; border: 1px solid #fef3c7; padding: 16px; border-radius: 14px; margin-bottom: 24px;">
            <p style="margin: 0 0 4px 0; font-size: 11px; font-weight: 800; color: #d97706; text-transform: uppercase; letter-spacing: 0.5px;">
              📦 পণ্যের বর্তমান অবস্থা ও বিবরণ (Product Condition & Location)
            </p>
            <p style="margin: 0; font-size: 13px; color: #92400e; line-height: 1.6; font-weight: 500;">
              ${productConditionDescription}
            </p>
          </div>

          <!-- Visual Progress Stepper -->
          ${
            activeStep > 0
              ? `
          <div style="background: #f8fafc; border: 1px solid #f1f5f9; padding: 18px 10px; border-radius: 14px; margin-bottom: 24px;">
            <p style="margin: 0 0 14px 10px; font-size: 11px; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;">
              ডেলিভারি অগ্রগতি (Delivery Progress)
            </p>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                ${stepperHtml}
              </tr>
            </table>
          </div>
          `
              : ""
          }

          <!-- Order Summary Meta Card -->
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px; background: #f8fafc; border-radius: 12px; border: 1px solid #f1f5f9;">
            <tr>
              <td style="padding: 12px 16px; font-size: 12px; color: #64748b; width: 50%;">
                <strong>অর্ডার নাম্বার:</strong> <span style="color: #0f172a; font-weight: bold;">#${orderNumber}</span>
              </td>
              <td style="padding: 12px 16px; font-size: 12px; color: #64748b; width: 50%; text-align: right;">
                <strong>অর্ডার তারিখ:</strong> <span style="color: #0f172a;">${order?.createdAt ? new Date(order.createdAt).toLocaleDateString("bn-BD", { day: "numeric", month: "short", year: "numeric" }) : new Date().toLocaleDateString()}</span>
              </td>
            </tr>
            <tr>
              <td style="padding: 12px 16px; font-size: 12px; color: #64748b; width: 50%; border-top: 1px solid #f1f5f9;">
                <strong>পেমেন্ট মেথড:</strong> <span style="color: #0f172a; font-weight: bold;">${order?.payment?.paymentMethod || "ক্যাশ অন ডেলিভারি (COD)"}</span>
              </td>
              <td style="padding: 12px 16px; font-size: 12px; color: #64748b; width: 50%; text-align: right; border-top: 1px solid #f1f5f9;">
                <strong>পেমেন্ট স্ট্যাটাস:</strong> <span style="color: #16a34a; font-weight: bold;">${order?.paymentStatus || "PENDING"}</span>
              </td>
            </tr>
            ${
              courierName
                ? `
            <tr>
              <td style="padding: 12px 16px; font-size: 12px; color: #64748b; width: 50%; border-top: 1px solid #f1f5f9;">
                <strong>কুরিয়ার সার্ভিস:</strong> <span style="color: #0f172a; font-weight: bold;">${courierName}</span>
              </td>
              <td style="padding: 12px 16px; font-size: 12px; color: #64748b; width: 50%; text-align: right; border-top: 1px solid #f1f5f9;">
                <strong>ট্র্যাকিং কোড:</strong> <span style="color: #f48721; font-weight: bold;">${trackingCode || "N/A"}</span>
              </td>
            </tr>
            `
                : ""
            }
          </table>

          <!-- Shipping Address -->
          <div style="margin-bottom: 24px; padding: 14px 16px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px;">
            <p style="margin: 0 0 6px 0; font-size: 11px; text-transform: uppercase; font-weight: 800; color: #94a3b8; letter-spacing: 0.5px;">ডেলিভারি ঠিকানা (Shipping Details)</p>
            <p style="margin: 0; font-size: 13px; font-weight: 600; color: #1e293b;">${customerName} (${payload.customerPhone})</p>
            <p style="margin: 4px 0 0 0; font-size: 12px; color: #475569;">${order?.deliveryAddress || "ঠিকানা সংরক্ষিত"}</p>
          </div>

          <!-- Product Items Table -->
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
            <thead>
              <tr style="background: #f1f5f9; text-transform: uppercase; font-size: 10px; font-weight: 800; color: #475569; letter-spacing: 0.5px;">
                <th style="padding: 10px 8px; text-align: left; border-radius: 8px 0 0 8px;">পণ্য (Product)</th>
                <th style="padding: 10px 8px; text-align: center;">পরিমাণ</th>
                <th style="padding: 10px 8px; text-align: right;">মূল্য</th>
                <th style="padding: 10px 8px; text-align: right; border-radius: 0 8px 8px 0;">মোট</th>
              </tr>
            </thead>
            <tbody>
              ${
                itemsHtml ||
                `
                <tr>
                  <td colspan="4" style="padding: 12px; text-align: center; color: #64748b; font-size: 12px;">অর্ডারের পণ্যসমূহ #${orderNumber}</td>
                </tr>
              `
              }
            </tbody>
          </table>

          <!-- Calculation Summary -->
          <div style="background: #f8fafc; border-radius: 12px; padding: 16px; border: 1px solid #f1f5f9; margin-bottom: 28px;">
            <table style="width: 100%; font-size: 13px; border-collapse: collapse;">
              <tr>
                <td style="padding: 4px 0; color: #64748b;">সাবটোটাল (Subtotal):</td>
                <td style="padding: 4px 0; text-align: right; font-weight: 600; color: #0f172a;">৳${Number(order?.subtotalAmount || totalAmount).toLocaleString()}</td>
              </tr>
              <tr>
                <td style="padding: 4px 0; color: #64748b;">ডেলিভারি চার্জ (Delivery Charge):</td>
                <td style="padding: 4px 0; text-align: right; font-weight: 600; color: #0f172a;">৳${Number(order?.deliveryCharge || 0).toLocaleString()}</td>
              </tr>
              ${
                order?.discountAmount > 0
                  ? `
              <tr>
                <td style="padding: 4px 0; color: #16a34a;">কুপন ডিসকাউন্ট (Discount):</td>
                <td style="padding: 4px 0; text-align: right; font-weight: 600; color: #16a34a;">-৳${Number(order.discountAmount).toLocaleString()}</td>
              </tr>
              `
                  : ""
              }
              <tr style="border-top: 1px solid #e2e8f0;">
                <td style="padding: 12px 0 4px 0; font-size: 15px; font-weight: 800; color: #09090b;">সর্বমোট প্রদেয় (Grand Total):</td>
                <td style="padding: 12px 0 4px 0; font-size: 16px; font-weight: 900; color: #f48721; text-align: right;">৳${totalAmount.toLocaleString()}</td>
              </tr>
            </table>
          </div>

          <!-- Action Button: Track Order -->
          <div style="text-align: center; margin-bottom: 24px;">
            <a href="${trackingUrl}" style="display: inline-block; background-color: #f48721; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 700; padding: 14px 32px; border-radius: 12px; box-shadow: 0 4px 12px rgba(244, 135, 33, 0.25);">
              অর্ডার লাইভ ট্র্যাক করুন (Track Order) ➔
            </a>
          </div>

          <p style="text-align: center; font-size: 11px; color: #94a3b8; margin: 0;">
            যেকোনো সহায়তায় আমাদের হটলাইনে কল করতে পারেন অথবা ওয়েবসাইট লাইভ চ্যাটে যোগাযোগ করুন।
          </p>
        </div>

        <!-- Footer -->
        <div style="background: #f8fafc; border-top: 1px solid #f1f5f9; padding: 16px 24px; text-align: center; font-size: 11px; color: #64748b;">
          <p style="margin: 0;">© ${new Date().getFullYear()} গৃহকথন (Grihokathon). সর্বস্বত্ব সংরক্ষিত।</p>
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
