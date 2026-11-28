import fs from "fs";
import path from "path";
import os from "os";
import { exec } from "child_process";
import { promisify } from "util";
import { jsPDF } from "jspdf";
import sharp from "sharp";

const execAsync = promisify(exec);

function escapeXml(unsafe: string): string {
  return String(unsafe || "").replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case "<": return "&lt;";
      case ">": return "&gt;";
      case "&": return "&amp;";
      case "'": return "&apos;";
      case "\"": return "&quot;";
    }
    return c;
  });
}

// Memory cache for rendered Bengali image snippets via HarfBuzz
const textImgCache = new Map<string, { dataUrl: string; width: number; height: number }>();

async function renderBengaliSnippet(
  text: string,
  fontSize: number = 30,
  isBold: boolean = false,
  color: string = "#0f172a"
): Promise<{ dataUrl: string; width: number; height: number } | null> {
  const cleanText = String(text || "").trim();
  if (!cleanText) return null;

  const cacheKey = `${cleanText}_${fontSize}_${isBold}_${color}`;
  if (textImgCache.has(cacheKey)) {
    return textImgCache.get(cacheKey)!;
  }

  try {
    const fontPath = path.join(process.cwd(), "public", "fonts", "NotoSansBengali.ttf");
    const escaped = escapeXml(cleanText);

    const svg = `
    <svg width="1200" height="120" xmlns="http://www.w3.org/2000/svg">
      <style>
        @font-face {
          font-family: 'Noto Sans Bengali';
          src: url('${fontPath.replace(/\\/g, "/")}');
        }
      </style>
      <text x="10" y="70" fill="${color}" font-family="'Noto Sans Bengali', sans-serif" font-weight="${isBold ? "bold" : "normal"}" font-size="${fontSize}">${escaped}</text>
    </svg>
    `;

    const { data, info } = await sharp(Buffer.from(svg))
      .trim()
      .png()
      .toBuffer({ resolveWithObject: true });

    const res = {
      dataUrl: "data:image/png;base64," + data.toString("base64"),
      width: info.width,
      height: info.height,
    };
    textImgCache.set(cacheKey, res);
    return res;
  } catch (err) {
    console.warn("Failed to render Bengali snippet via HarfBuzz/Sharp:", err);
    return null;
  }
}

// Cache for public logo
let cachedLogoBase64: string | null = null;
function getLogoBase64(): string {
  if (cachedLogoBase64) return cachedLogoBase64;
  try {
    const logoPath = path.join(process.cwd(), "public", "logo.jpg");
    if (fs.existsSync(logoPath)) {
      const buffer = fs.readFileSync(logoPath);
      cachedLogoBase64 = `data:image/jpeg;base64,${buffer.toString("base64")}`;
      return cachedLogoBase64;
    }
  } catch (e) {
    console.error("Failed to load public/logo.jpg for PDF:", e);
  }
  return "";
}

// Cache for embedded Bengali TrueType font
let cachedFontBase64: string | null = null;
function getBengaliFontBase64(): string {
  if (cachedFontBase64) return cachedFontBase64;
  const candidatePaths = [
    path.join(process.cwd(), "public", "fonts", "NotoSansBengali.ttf"),
    path.join(process.cwd(), "public", "NotoSansBengali.ttf"),
    path.join(process.cwd(), "src", "assets", "fonts", "NotoSansBengali.ttf"),
    path.resolve("public/fonts/NotoSansBengali.ttf"),
    path.resolve("src/assets/fonts/NotoSansBengali.ttf"),
  ];

  for (const fontPath of candidatePaths) {
    try {
      if (fs.existsSync(fontPath)) {
        const buffer = fs.readFileSync(fontPath);
        if (buffer && buffer.length > 1000) {
          cachedFontBase64 = buffer.toString("base64");
          return cachedFontBase64;
        }
      }
    } catch {}
  }
  return "";
}

/**
 * Locate Chrome, Chromium, or Edge binary on the host system.
 */
function findSystemBrowserPath(): string | null {
  if (process.env.CHROME_BIN && fs.existsSync(process.env.CHROME_BIN)) {
    return process.env.CHROME_BIN;
  }
  if (process.env.PUPPETEER_EXECUTABLE_PATH && fs.existsSync(process.env.PUPPETEER_EXECUTABLE_PATH)) {
    return process.env.PUPPETEER_EXECUTABLE_PATH;
  }

  const candidatePaths = [
    // Windows Edge (Installed on all Windows 10/11)
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    // Windows Chrome
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    // Linux Chromium / Chrome
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/snap/bin/chromium",
    // macOS Chrome / Edge
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  ];

  for (const p of candidatePaths) {
    try {
      if (fs.existsSync(p)) {
        return p;
      }
    } catch {
      // Ignore permission or file-not-found errors
    }
  }

  return null;
}

/**
 * Generate HTML invoice string with modern styling & Bengali typography
 */
function buildInvoiceHtml(order: any): string {
  const logoDataUri = getLogoBase64();
  const bengaliFontBase64 = getBengaliFontBase64();
  const subtotal = Number(order.subtotalAmount || (Number(order.totalAmount || 0) - Number(order.deliveryCharge || 0)));
  const deliveryCharge = Number(order.deliveryCharge || 0);
  const discount = Number(order.discountAmount || 0);
  const grandTotal = Number(order.totalAmount || 0);

  const isInside = order.deliveryZone === "INSIDE_DHAKA";
  const zoneText = isInside ? "ঢাকার ভিতরে (Inside Dhaka)" : "ঢাকার বাইরে (Outside Dhaka)";

  const isCod = order.payment?.paymentMethod === "COD" || !order.payment?.paymentMethod;
  const paymentMethodText = isCod ? "ক্যাশ অন ডেলিভারি (Cash on Delivery)" : String(order.payment?.paymentMethod || "COD");

  const dateStr = order.createdAt
    ? new Date(order.createdAt).toLocaleDateString("bn-BD", { year: "numeric", month: "long", day: "numeric" })
    : new Date().toLocaleDateString("bn-BD", { year: "numeric", month: "long", day: "numeric" });

  const items = order.items || [];
  const rowsHtml = items
    .map((item: any, idx: number) => {
      const unitPrice = Number(item.unitPrice || 0);
      const qty = Number(item.quantity || 1);
      const totalPrice = Number(item.totalPrice || unitPrice * qty);
      const variantName = String(item.variantName || item.variant?.variantName || "Standard");
      const rawName = String(item.productName || item.product?.name || "Product").trim();
      const parenMatch = rawName.match(/^(.*?)\s*(\([a-zA-Z0-9\s.,\-_&'"]+\))\s*$/);
      const bnName = parenMatch ? parenMatch[1].trim() : rawName;
      const enName = parenMatch ? parenMatch[2].trim() : null;

      const nameHtml = enName
        ? `<div>${bnName}</div><div style="font-size: 11px; color: #64748b; font-family: 'Times New Roman', Times, serif; font-weight: normal; margin-top: 2px;">${enName}</div>`
        : bnName;

      return `
        <tr style="border-bottom: 1px solid #e2e8f0;">
          <td style="padding: 10px 8px; color: #64748b; font-size: 12px;">${idx + 1}</td>
          <td style="padding: 10px 8px; font-weight: 600; color: #0f172a; font-size: 13px;">${nameHtml}</td>
          <td style="padding: 10px 8px; color: #64748b; font-size: 12px;">${variantName}</td>
          <td style="padding: 10px 8px; text-align: center; font-weight: 600; color: #0f172a; font-size: 13px;">${qty}</td>
          <td style="padding: 10px 8px; text-align: right; color: #334155; font-size: 12px;">${unitPrice.toLocaleString("en-US")} TK</td>
          <td style="padding: 10px 8px; text-align: right; font-weight: 700; color: #0f172a; font-size: 13px;">${totalPrice.toLocaleString("en-US")} TK</td>
        </tr>
      `;
    })
    .join("");

  return `<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8">
  <title>Cash-Memo-${order.orderNumber || "Invoice"}</title>
  <style>
    ${
      bengaliFontBase64
        ? `
    @font-face {
      font-family: 'Noto Sans Bengali';
      src: url('data:font/ttf;base64,${bengaliFontBase64}') format('truetype');
      font-weight: 400 700;
      font-style: normal;
    }
    `
        : ""
    }
    @import url('https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&display=swap');
    
    @page {
      size: A4 portrait;
      margin: 12mm 15mm;
    }
    
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    
    body {
      font-family: 'Times New Roman', 'Noto Sans Bengali', Times, 'Hind Siliguri', serif;
      margin: 0;
      padding: 0;
      color: #0f172a;
      background: #ffffff;
      font-size: 13px;
      line-height: 1.45;
    }

    .top-bar {
      height: 4px;
      background: #f48721;
      width: 100%;
      border-radius: 2px;
      margin-bottom: 20px;
    }

    .header-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 16px;
      margin-bottom: 18px;
    }

    .brand-col {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .brand-logo {
      width: 54px;
      height: 54px;
      object-fit: contain;
      border-radius: 10px;
      border: 1px solid #fed7aa;
    }

    .brand-col h1 {
      margin: 0;
      font-size: 22px;
      font-weight: 700;
      color: #0f172a;
      line-height: 1.1;
    }

    .brand-col .slogan {
      margin: 3px 0 0 0;
      font-size: 12px;
      font-weight: 600;
      color: #ea580c;
    }

    .brand-col .hotline {
      margin: 4px 0 0 0;
      font-size: 11px;
      color: #64748b;
    }

    .invoice-meta {
      text-align: right;
    }

    .invoice-badge {
      display: inline-block;
      background: #ffedd5;
      color: #ea580c;
      border: 1px solid #fed7aa;
      font-size: 11px;
      font-weight: 700;
      padding: 4px 12px;
      border-radius: 9999px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .order-num {
      margin: 6px 0 2px 0;
      font-size: 15px;
      font-weight: 800;
      color: #0f172a;
    }

    .order-date {
      margin: 2px 0;
      font-size: 11px;
      color: #64748b;
      font-weight: 500;
    }

    .order-status {
      margin: 2px 0 0 0;
      font-size: 11px;
      font-weight: 700;
      color: #16a34a;
    }

    .info-grid {
      display: flex;
      gap: 16px;
      margin-bottom: 22px;
    }

    .info-card {
      flex: 1;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 12px 14px;
    }

    .info-card-title {
      font-size: 10.5px;
      font-weight: 700;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 6px;
    }

    .info-card-name {
      font-size: 14px;
      font-weight: 700;
      color: #0f172a;
      margin-bottom: 3px;
    }

    .info-card-text {
      font-size: 12px;
      color: #475569;
      margin: 2px 0;
    }

    .items-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 20px;
    }

    .items-table th {
      background: #f1f5f9;
      padding: 9px 8px;
      text-align: left;
      font-size: 11.5px;
      font-weight: 700;
      color: #475569;
      border-top: 1px solid #e2e8f0;
      border-bottom: 1px solid #cbd5e1;
    }

    .summary-row {
      display: flex;
      justify-content: space-between;
      gap: 20px;
      margin-bottom: 24px;
    }

    .terms-box {
      flex: 1.3;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 12px 14px;
    }

    .terms-box h4 {
      margin: 0 0 5px 0;
      font-size: 11px;
      font-weight: 700;
      color: #334155;
    }

    .terms-box p {
      margin: 0;
      font-size: 11px;
      color: #64748b;
      line-height: 1.5;
    }

    .calc-box {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .calc-row {
      display: flex;
      justify-content: space-between;
      font-size: 12.5px;
      color: #64748b;
    }

    .calc-row .val {
      font-weight: 600;
      color: #0f172a;
    }

    .calc-total {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-top: 1.5px solid #e2e8f0;
      padding-top: 8px;
      margin-top: 4px;
    }

    .calc-total .label {
      font-size: 13.5px;
      font-weight: 700;
      color: #0f172a;
    }

    .calc-total .total-amount {
      font-size: 17px;
      font-weight: 800;
      color: #ea580c;
    }

    .footer-row {
      border-top: 1px solid #e2e8f0;
      padding-top: 14px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      margin-top: 30px;
    }

    .footer-left {
      font-size: 11px;
      color: #94a3b8;
    }

    .footer-left .appreciation {
      color: #64748b;
      font-weight: 600;
      margin-top: 2px;
    }

    .footer-right {
      text-align: center;
      width: 170px;
    }

    .sig-line {
      border-top: 1px dashed #94a3b8;
      margin-bottom: 4px;
    }

    .sig-label {
      font-size: 11px;
      color: #64748b;
      font-weight: 600;
    }
  </style>
</head>
<body>
  <div class="top-bar"></div>

  <div class="header-row">
    <div class="brand-col">
      ${logoDataUri ? `<img src="${logoDataUri}" alt="Logo" class="brand-logo" />` : ""}
      <div>
        <h1>Grihokathon (গৃহকথন)</h1>
        <p class="slogan">ঘর সাজাতে আপনার সাথে</p>
        <p class="hotline">হটলাইন: +880 1804-914606 | ঢাকা, বাংলাদেশ</p>
      </div>
    </div>
    <div class="invoice-meta">
      <div class="invoice-badge">ক্যাশ মেমো / INVOICE</div>
      <div class="order-num">#${order.orderNumber || "MEMO"}</div>
      <div class="order-date">তারিখ: ${dateStr}</div>
      <div class="order-status">স্ট্যাটাস: ${order.orderStatus || "CONFIRMED"}</div>
    </div>
  </div>

  <div class="info-grid">
    <div class="info-card">
      <div class="info-card-title">ক্রেতার তথ্য (Bill To)</div>
      <div class="info-card-name">${order.customerName || "Customer"}</div>
      <div class="info-card-text"><strong>মোবাইল:</strong> ${order.customerPhone || "N/A"}</div>
      <div class="info-card-text"><strong>ঠিকানা:</strong> ${order.deliveryAddress || "Address on record"}</div>
    </div>
    <div class="info-card">
      <div class="info-card-title">পেমেন্ট ও ডেলিভারি বিবরণ</div>
      <div class="info-card-text"><strong>পদ্ধতি:</strong> ${paymentMethodText}</div>
      <div class="info-card-text"><strong>ডেলিভারি জোন:</strong> ${zoneText}</div>
      <div class="info-card-text"><strong>পেমেন্ট স্ট্যাটাস:</strong> ${order.paymentStatus || "PENDING"}</div>
      ${order.payment?.transactionId ? `<div class="info-card-text"><strong>TrxID:</strong> ${order.payment.transactionId}</div>` : ""}
    </div>
  </div>

  <table class="items-table">
    <thead>
      <tr>
        <th style="width: 35px;">#</th>
        <th>বিবরণ (Item Description)</th>
        <th style="width: 120px;">ভ্যারিয়েন্ট</th>
        <th style="width: 60px; text-align: center;">পরিমাণ</th>
        <th style="width: 100px; text-align: right;">একক মূল্য</th>
        <th style="width: 110px; text-align: right;">মোট টাকা</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>

  <div class="summary-row">
    <div class="terms-box">
      <h4>শর্তাবলী ও নোটিশ (Terms & Notice):</h4>
      <p>পণ্য গ্রহণের সময় ডেলিভারি রাইডারের সামনে চেক করে বুঝে নিন। কোনো সমস্যা পরিলক্ষিত হলে সাথে সাথে আমাদের হটলাইনে (+880 1804-914606) জানান।</p>
    </div>
    <div class="calc-box">
      <div class="calc-row">
        <span>সাবটোটাল (Subtotal):</span>
        <span class="val">${subtotal.toLocaleString("en-US")} TK</span>
      </div>
      <div class="calc-row">
        <span>ডেলিভারি চার্জ (Delivery):</span>
        <span class="val">${deliveryCharge === 0 ? "ফ্রি (0 TK)" : `${deliveryCharge.toLocaleString("en-US")} TK`}</span>
      </div>
      <div class="calc-row" style="${discount > 0 ? 'color: #16a34a;' : ''}">
        <span>বিশেষ ছাড় (Discount):</span>
        <span class="val" style="${discount > 0 ? 'color: #16a34a; font-weight: 700;' : ''}">${discount > 0 ? `-${discount.toLocaleString("en-US")} TK` : "0 TK"}</span>
      </div>
      <div class="calc-total">
        <span class="label">সর্বমোট প্রদেয় (Grand Total):</span>
        <span class="total-amount">${grandTotal.toLocaleString("en-US")} TK</span>
      </div>
    </div>
  </div>

  <div class="footer-row">
    <div class="footer-left">
      <div>✓ কম্পিউটার জেনারেটেড অফিশিয়াল ক্যাশ মেমো। কোনো ম্যানুয়াল সইয়ের প্রয়োজন নেই।</div>
      <div class="appreciation">গৃহকথন বেছে নেওয়ার জন্য ধন্যবাদ!</div>
    </div>
    <div class="footer-right">
      <div class="sig-line"></div>
      <div class="sig-label">কর্তৃপক্ষের স্বাক্ষর</div>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Fallback: Pure jsPDF generator with Times New Roman for English and HarfBuzz-shaped
 * Bengali typography for 100% flawless ligatures without hasants across all server environments.
 */
async function generateJsPdfFallback(order: any): Promise<Buffer> {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const fontBase64 = getBengaliFontBase64();
  if (fontBase64) {
    doc.addFileToVFS("NotoSansBengali.ttf", fontBase64);
    doc.addFont("NotoSansBengali.ttf", "NotoSansBengali", "normal");
    doc.addFont("NotoSansBengali.ttf", "NotoSansBengali", "bold");
  }

  function hasBengali(str: any): boolean {
    return /[\u0980-\u09FF]/.test(String(str || ""));
  }

  function setTimes(weight: "normal" | "bold" = "normal") {
    doc.setFont("times", weight === "bold" ? "bold" : "normal");
  }

  function setBengali(weight: "normal" | "bold" = "normal") {
    if (fontBase64) {
      doc.setFont("NotoSansBengali", weight === "bold" ? "bold" : "normal");
    } else {
      doc.setFont("times", weight === "bold" ? "bold" : "normal");
    }
  }

  function printSmart(text: any, x: number, y: number, options: any = {}, weight: "normal" | "bold" = "normal") {
    const s = String(text || "");
    if (hasBengali(s)) {
      setBengali(weight);
    } else {
      setTimes(weight);
    }
    doc.text(s, x, y, options);
  }

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  let y = 14;

  // Header Brand Top Line
  doc.setFillColor(230, 81, 0);
  doc.rect(0, 0, pageWidth, 2.5, "F");

  // Logo
  const logoBase64 = getLogoBase64();
  if (logoBase64) {
    doc.addImage(logoBase64, "JPEG", margin, y, 16, 16);
  }

  // Company Info in Times New Roman Bold
  setTimes("bold");
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text("Grihokathon", margin + 19, y + 4.5);

  // Bengali Tagline (HarfBuzz shaped)
  const tagImg = await renderBengaliSnippet("ঘর সাজাতে আপনার সাথে", 24, true, "#ea580c");
  if (tagImg && tagImg.height > 0) {
    const tagH = 3.2;
    const tagW = (tagImg.width / tagImg.height) * tagH;
    doc.addImage(tagImg.dataUrl, "PNG", margin + 19, y + 6.5, tagW, tagH);
  }

  setTimes("normal");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text("Hotline: +880 1804-914606 | Dhaka, Bangladesh", margin + 19, y + 14);

  // Badge Top Right
  doc.setFillColor(255, 247, 237);
  doc.roundedRect(pageWidth - margin - 52, y, 52, 6.5, 2, 2, "F");
  doc.setFontSize(8);
  setTimes("bold");
  doc.setTextColor(234, 88, 12);
  doc.text("INVOICE / CASH MEMO", pageWidth - margin - 26, y + 4.5, { align: "center" });

  // Order Number
  y += 10.5;
  setTimes("bold");
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`#${order.orderNumber || "MEMO"}`, pageWidth - margin, y, { align: "right" });

  y += 4.5;
  const dateStr = order.createdAt
    ? new Date(order.createdAt).toLocaleDateString("en-GB", { year: "numeric", month: "short", day: "numeric" })
    : new Date().toLocaleDateString("en-GB", { year: "numeric", month: "short", day: "numeric" });
  setTimes("normal");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Date: ${dateStr}`, pageWidth - margin, y, { align: "right" });

  y += 4.5;
  doc.setTextColor(22, 163, 74);
  setTimes("bold");
  doc.text(`Status: ${order.orderStatus || "CONFIRMED"}`, pageWidth - margin, y, { align: "right" });

  y += 5.5;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageWidth - margin, y);
  y += 5.5;

  // Box
  const boxHeight = 28;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, pageWidth - margin * 2, boxHeight, 3, 3, "FD");

  const midX = margin + (pageWidth - margin * 2) / 2;

  // Bill To
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  setTimes("bold");
  doc.text("BILL TO / CUSTOMER DETAILS:", margin + 4, y + 5);

  const custName = String(order.customerName || "Customer");
  if (hasBengali(custName)) {
    const custImg = await renderBengaliSnippet(custName, 28, true, "#0f172a");
    if (custImg && custImg.height > 0) {
      const custH = 4.2;
      const custW = Math.min(midX - margin - 8, (custImg.width / custImg.height) * custH);
      doc.addImage(custImg.dataUrl, "PNG", margin + 4, y + 7.5, custW, custH);
    } else {
      printSmart(custName, margin + 4, y + 10.5, {}, "bold");
    }
  } else {
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    setTimes("bold");
    doc.text(custName, margin + 4, y + 10.5);
  }

  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  setTimes("normal");
  doc.text(`Phone: ${order.customerPhone || "N/A"}`, margin + 4, y + 16);

  const addressText = String(order.deliveryAddress || "N/A");
  if (hasBengali(addressText)) {
    const addrImg = await renderBengaliSnippet(`Address: ${addressText}`, 24, false, "#475569");
    if (addrImg && addrImg.height > 0) {
      const addrH = 3.6;
      const addrW = Math.min(midX - margin - 8, (addrImg.width / addrImg.height) * addrH);
      doc.addImage(addrImg.dataUrl, "PNG", margin + 4, y + 18.5, addrW, addrH);
    } else {
      const addressLines = doc.splitTextToSize(`Address: ${addressText}`, midX - margin - 8);
      doc.text(addressLines.slice(0, 2), margin + 4, y + 21);
    }
  } else {
    const addressLines = doc.splitTextToSize(`Address: ${addressText}`, midX - margin - 8);
    doc.text(addressLines.slice(0, 2), margin + 4, y + 21);
  }

  // Meta Right
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  setTimes("bold");
  doc.text("PAYMENT & DELIVERY:", midX + 4, y + 5);

  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  setTimes("normal");
  const isCod = order.payment?.paymentMethod === "COD" || !order.payment?.paymentMethod;
  doc.text(`Method: ${isCod ? "Cash on Delivery (COD)" : String(order.payment?.paymentMethod || "COD")}`, midX + 4, y + 10.5);

  const isInside = order.deliveryZone === "INSIDE_DHAKA";
  doc.text(`Zone: ${isInside ? "Inside Dhaka" : "Outside Dhaka"}`, midX + 4, y + 16);
  doc.text(`Payment Status: ${order.paymentStatus || "PENDING"}`, midX + 4, y + 21);

  y += boxHeight + 7;

  // Table Header
  const tableWidth = pageWidth - margin * 2;
  const colX = {
    idx: margin + 3,
    item: margin + 12,
    variant: margin + 95,
    qty: margin + 130,
    unitPrice: margin + 152,
    totalPrice: margin + tableWidth - 3,
  };

  doc.setFillColor(241, 245, 249);
  doc.roundedRect(margin, y, tableWidth, 7.5, 1.5, 1.5, "F");

  doc.setFontSize(8);
  setTimes("bold");
  doc.setTextColor(71, 85, 105);
  doc.text("#", colX.idx, y + 5);
  doc.text("ITEM DESCRIPTION", colX.item, y + 5);
  doc.text("VARIANT", colX.variant, y + 5);
  doc.text("QTY", colX.qty, y + 5, { align: "center" });
  doc.text("UNIT PRICE", colX.unitPrice, y + 5, { align: "right" });
  doc.text("TOTAL", colX.totalPrice, y + 5, { align: "right" });

  y += 8.5;

  // Rows
  const items = order.items || [];
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const rowY = y + 4.5;
    const unitPrice = Number(item.unitPrice || 0);
    const qty = Number(item.quantity || 1);
    const totalPrice = Number(item.totalPrice || unitPrice * qty);

    setTimes("normal");
    doc.setFontSize(8.5);
    doc.setTextColor(148, 163, 184);
    doc.text(String(i + 1), colX.idx, rowY);

    const rawProdName = String(item.productName || item.product?.name || "Product").trim();
    const parenMatch = rawProdName.match(/^(.*?)\s*(\([a-zA-Z0-9\s.,\-_&'"]+\))\s*$/);
    const bnPart = parenMatch ? parenMatch[1].trim() : rawProdName;
    const enPart = parenMatch ? parenMatch[2].trim() : "";

    let rowHeight = 7.5;

    // Render Bengali Part via HarfBuzz / Sharp for 100% proper ligatures
    if (hasBengali(bnPart)) {
      const bnImg = await renderBengaliSnippet(bnPart, 32, true, "#0f172a");
      if (bnImg && bnImg.height > 0) {
        const bnH = 4.2;
        const bnW = Math.min(80, (bnImg.width / bnImg.height) * bnH);
        doc.addImage(bnImg.dataUrl, "PNG", colX.item, rowY - 3.4, bnW, bnH);
      } else {
        setBengali("bold");
        doc.text(bnPart, colX.item, rowY);
      }
    } else {
      setTimes("bold");
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text(bnPart, colX.item, rowY);
    }

    // Render English Part in Times New Roman
    if (enPart) {
      setTimes("normal");
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(enPart, colX.item, rowY + 4);
      rowHeight = 11.5;
    }

    // Variant
    doc.setTextColor(100, 116, 139);
    setTimes("normal");
    doc.setFontSize(8.5);
    const rawVariant = String(item.variantName || item.variant?.variantName || "Standard");
    printSmart(rawVariant, colX.variant, rowY);

    // Qty, Unit, Total
    doc.setTextColor(15, 23, 42);
    doc.text(String(qty), colX.qty, rowY, { align: "center" });
    doc.text(`${unitPrice.toLocaleString("en-US")} TK`, colX.unitPrice, rowY, { align: "right" });
    setTimes("bold");
    doc.text(`${totalPrice.toLocaleString("en-US")} TK`, colX.totalPrice, rowY, { align: "right" });

    y += rowHeight;
    doc.setDrawColor(241, 245, 249);
    doc.line(margin, y, pageWidth - margin, y);
  }

  y += 5;

  // Calculation
  const subtotal = Number(order.subtotalAmount || (Number(order.totalAmount || 0) - Number(order.deliveryCharge || 0)));
  const deliveryCharge = Number(order.deliveryCharge || 0);
  const discount = Number(order.discountAmount || 0);
  const grandTotal = Number(order.totalAmount || 0);

  const mathX = pageWidth - margin;
  const labelX = pageWidth - margin - 50;

  // Terms & Notice (HarfBuzz shaped Bengali)
  const noticeTitleImg = await renderBengaliSnippet("শর্তাবলী ও নোটিশ:", 24, true, "#0f172a");
  if (noticeTitleImg) {
    doc.addImage(noticeTitleImg.dataUrl, "PNG", margin, y, (noticeTitleImg.width / noticeTitleImg.height) * 3.5, 3.5);
  }

  const noticeBodyImg = await renderBengaliSnippet(
    "পণ্য গ্রহণের সময় ডেলিভারি ম্যানের সামনে চেক করে নিন। কোনো ত্রুটি থাকলে তৎক্ষণাৎ আমাদের হটলাইনে জানান।",
    20,
    false,
    "#64748b"
  );
  if (noticeBodyImg) {
    const bodyH = 3;
    const bodyW = Math.min(95, (noticeBodyImg.width / noticeBodyImg.height) * bodyH);
    doc.addImage(noticeBodyImg.dataUrl, "PNG", margin, y + 4.5, bodyW, bodyH);
  }

  doc.setFontSize(8.5);
  setTimes("normal");
  doc.setTextColor(100, 116, 139);
  doc.text("Subtotal:", labelX, y, { align: "right" });
  doc.setTextColor(15, 23, 42);
  doc.text(`${subtotal.toLocaleString("en-US")} TK`, mathX, y, { align: "right" });

  y += 5;
  doc.setTextColor(100, 116, 139);
  doc.text("Delivery Charge:", labelX, y, { align: "right" });
  doc.setTextColor(15, 23, 42);
  doc.text(deliveryCharge === 0 ? "FREE (0 TK)" : `${deliveryCharge.toLocaleString("en-US")} TK`, mathX, y, { align: "right" });

  y += 5;
  doc.setTextColor(100, 116, 139);
  doc.text("Discount (Chhar):", labelX, y, { align: "right" });
  doc.setTextColor(discount > 0 ? 22 : 15, discount > 0 ? 163 : 23, discount > 0 ? 74 : 42);
  doc.text(discount > 0 ? `-${discount.toLocaleString("en-US")} TK` : "0 TK", mathX, y, { align: "right" });

  y += 3;
  doc.setDrawColor(203, 213, 225);
  doc.line(labelX - 25, y, mathX, y);
  y += 5.5;

  // Grand Total in Times Bold
  setTimes("bold");
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text("Grand Total:", labelX, y, { align: "right" });

  doc.setFontSize(13);
  doc.setTextColor(234, 88, 12);
  doc.text(`${grandTotal.toLocaleString("en-US")} TK`, mathX, y, { align: "right" });

  // Footer in Times New Roman + Bengali Appreciation
  const footerY = 270;
  doc.setDrawColor(241, 245, 249);
  doc.line(margin, footerY, pageWidth - margin, footerY);

  const footerImg = await renderBengaliSnippet(
    "কম্পিউটার জেনারেটেড ইনভয়েস। কোনো সইয়ের প্রয়োজন নেই। গৃহকথন বেছে নেওয়ার জন্য ধন্যবাদ!",
    20,
    false,
    "#94a3b8"
  );
  if (footerImg) {
    const footH = 3;
    const footW = Math.min(125, (footerImg.width / footerImg.height) * footH);
    doc.addImage(footerImg.dataUrl, "PNG", margin, footerY + 3.5, footW, footH);
  }

  setTimes("bold");
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.setDrawColor(148, 163, 184);
  const sigX = pageWidth - margin - 35;
  doc.line(sigX, footerY + 8, pageWidth - margin, footerY + 8);
  doc.text("AUTHORIZED SIGNATURE", pageWidth - margin - 17.5, footerY + 11.5, { align: "center" });

  const arrayBuffer = doc.output("arraybuffer");
  return Buffer.from(arrayBuffer);
}

/**
 * Main export: generates PDF buffer using native Chromium/Edge for 100% pixel-perfect
 * Bengali typography, falling back to HarfBuzz-powered clean jsPDF if no headless browser is available.
 */
export async function generateInvoicePdfBuffer(order: any): Promise<Buffer> {
  const browserPath = findSystemBrowserPath();

  if (browserPath) {
    let tmpDir: string | null = null;
    try {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cash-memo-"));
      const htmlFile = path.join(tmpDir, "invoice.html");
      const pdfFile = path.join(tmpDir, "invoice.pdf");

      const htmlContent = buildInvoiceHtml(order);
      fs.writeFileSync(htmlFile, htmlContent, "utf-8");

      // Execute headless browser to print pixel-perfect PDF with full Bengali shaping (HarfBuzz)
      const fileUrl = "file:///" + htmlFile.replace(/\\/g, "/");
      const command = `"${browserPath}" --headless=new --no-sandbox --disable-gpu --disable-extensions --user-data-dir="${tmpDir}" --no-pdf-header-footer --print-to-pdf="${pdfFile}" "${fileUrl}"`;
      
      await execAsync(command, { timeout: 20000 });

      if (fs.existsSync(pdfFile) && fs.statSync(pdfFile).size > 1000) {
        const pdfBuffer = fs.readFileSync(pdfFile);
        return pdfBuffer;
      }
    } catch (browserError) {
      console.warn("Headless browser PDF printing failed, using fallback jsPDF:", browserError);
    } finally {
      if (tmpDir && fs.existsSync(tmpDir)) {
        try {
          fs.rmSync(tmpDir, { recursive: true, force: true });
        } catch {}
      }
    }
  }

  // Tier 2 Fallback: HarfBuzz-powered jsPDF
  return await generateJsPdfFallback(order);
}
