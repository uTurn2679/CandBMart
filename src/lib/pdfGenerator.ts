import { jsPDF } from "jspdf";
import fs from "fs";
import path from "path";

let cachedFontBase64: string | null = null;

function getBengaliFontBase64(): string | null {
  if (cachedFontBase64) return cachedFontBase64;
  try {
    const fontPath = path.join(process.cwd(), "src", "assets", "fonts", "NotoSansBengali.ttf");
    if (fs.existsSync(fontPath)) {
      const buffer = fs.readFileSync(fontPath);
      cachedFontBase64 = buffer.toString("base64");
      return cachedFontBase64;
    }
  } catch (e) {
    console.error("Failed to load NotoSansBengali font:", e);
  }
  return null;
}

/**
 * Reorders pre-base vowel signs (e-kar, i-kar, oi-kar) and decomposes composite vowels (o-kar, ou-kar)
 * so that linear font renderers without complex script shaping (like jsPDF) display them correctly.
 */
export function reorderBengaliText(text: string): string {
  if (!text) return "";
  let s = String(text);

  // 1. Decompose O-kar (\u09CB) -> pre-base e-kar (\u09C7) + post-base aa-kar (\u09BE)
  s = s.replace(/([\u0985-\u09B9\u09CE\u09DC-\u09DF](?:\u09CD[\u0985-\u09B9\u09CE\u09DC-\u09DF])*)(\u09CB)/g, "\u09C7$1\u09BE");

  // 2. Decompose Ou-kar (\u09CC) -> pre-base e-kar (\u09C7) + \u09D7
  s = s.replace(/([\u0985-\u09B9\u09CE\u09DC-\u09DF](?:\u09CD[\u0985-\u09B9\u09CE\u09DC-\u09DF])*)(\u09CC)/g, "\u09C7$1\u09D7");

  // 3. Move pre-base vowels (e-kar \u09C7, i-kar \u09BF, oi-kar \u09C8) to BEFORE their preceding consonant/cluster
  s = s.replace(/([\u0985-\u09B9\u09CE\u09DC-\u09DF](?:\u09CD[\u0985-\u09B9\u09CE\u09DC-\u09DF])*)([\u09BF\u09C7\u09C8])/g, "$2$1");

  return s;
}

export async function generateInvoicePdfBuffer(order: any): Promise<Buffer> {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const fontBase64 = getBengaliFontBase64();
  if (fontBase64) {
    doc.addFileToVFS("NotoSansBengali.ttf", fontBase64);
    doc.addFont("NotoSansBengali.ttf", "NotoSansBengali", "normal");
    doc.setFont("NotoSansBengali");
  }

  const b = (str: string) => reorderBengaliText(str);

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const margin = 14;
  let y = 16;

  // 1. Top Decorative Brand Bar
  doc.setFillColor(244, 135, 33); // Brand orange
  doc.rect(margin, y, pageWidth - margin * 2, 3, "F");
  y += 8;

  // 2. Header: Company Info (Left) & Invoice Title (Right)
  doc.setTextColor(15, 23, 42); // Zinc 900
  doc.setFontSize(17);
  doc.text(`Grihokathon - ${b("গৃহকথন")}`, margin, y);

  // Invoice Tag (Right)
  doc.setFillColor(255, 247, 237);
  doc.setDrawColor(254, 215, 170);
  doc.roundedRect(pageWidth - margin - 52, y - 6, 52, 8, 2, 2, "FD");
  doc.setFontSize(9.5);
  doc.setTextColor(234, 88, 12);
  doc.text(`INVOICE / ${b("ক্যাশ মেমো")}`, pageWidth - margin - 26, y - 0.5, { align: "center" });

  y += 5;
  doc.setFontSize(10);
  doc.setTextColor(244, 135, 33);
  doc.text(b("ঘর সাজাতে আপনার সাথে"), margin, y);

  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(`#${order.orderNumber}`, pageWidth - margin, y, { align: "right" });

  y += 4.5;
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Hotline: +880 1804-914606 | Dhaka, Bangladesh`, margin, y);

  const dateStr = order.createdAt
    ? new Date(order.createdAt).toLocaleDateString("en-GB", { year: "numeric", month: "short", day: "numeric" })
    : new Date().toLocaleDateString("en-GB", { year: "numeric", month: "short", day: "numeric" });
  doc.text(`Date: ${dateStr}`, pageWidth - margin, y, { align: "right" });

  y += 4.5;
  doc.setTextColor(22, 163, 74); // Emerald 600
  doc.setFontSize(8.5);
  doc.text(`Status: ${order.orderStatus || "CONFIRMED"}`, pageWidth - margin, y, { align: "right" });

  y += 7;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  // 3. Customer (Bill To) & Order Meta Box
  const boxHeight = 30;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, pageWidth - margin * 2, boxHeight, 3, 3, "FD");

  const midX = margin + (pageWidth - margin * 2) / 2;

  // Left: Bill To
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(`BILL TO / ${b("ক্রেতার তথ্য:")}`, margin + 4, y + 5);

  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(b(String(order.customerName || "Customer")), margin + 4, y + 10.5);

  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Phone: ${order.customerPhone || ""}`, margin + 4, y + 15.5);

  const rawAddress = String(order.deliveryAddress || "Address on record");
  const addressLines = doc.splitTextToSize(`Address: ${b(rawAddress)}`, midX - margin - 8);
  doc.text(addressLines.slice(0, 2), margin + 4, y + 20);

  // Right: Payment & Delivery Meta
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(`PAYMENT & SHIPPING / ${b("পেমেন্ট ও ডেলিভারি:")}`, midX + 4, y + 5);

  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  const isCod = order.payment?.paymentMethod === "COD" || !order.payment?.paymentMethod;
  const methodStr = isCod ? `Cash on Delivery (${b("ক্যাশ অন ডেলিভারি")})` : String(order.payment?.paymentMethod);
  doc.text(`Method: ${methodStr}`, midX + 4, y + 10.5);

  const isInside = order.deliveryZone === "INSIDE_DHAKA";
  const zoneStr = isInside ? `Inside Dhaka (${b("ঢাকার ভিতরে")})` : `Outside Dhaka (${b("ঢাকার বাইরে")})`;
  doc.text(`Zone: ${zoneStr}`, midX + 4, y + 15.5);

  if (order.payment?.transactionId) {
    doc.text(`TrxID: ${order.payment.transactionId}`, midX + 4, y + 20);
  } else {
    doc.text(`Payment Status: ${order.paymentStatus || "PENDING"}`, midX + 4, y + 20);
  }

  y += boxHeight + 8;

  // 4. Products Table Header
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
  doc.roundedRect(margin, y, tableWidth, 8, 1.5, 1.5, "F");

  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text("#", colX.idx, y + 5.5);
  doc.text(`ITEM DESCRIPTION (${b("বিবরণ")})`, colX.item, y + 5.5);
  doc.text(`VARIANT (${b("ভ্যারিয়েন্ট")})`, colX.variant, y + 5.5);
  doc.text(`QTY (${b("পরিমাণ")})`, colX.qty, y + 5.5, { align: "center" });
  doc.text(`UNIT PRICE`, colX.unitPrice, y + 5.5, { align: "right" });
  doc.text(`TOTAL (${b("মোট")})`, colX.totalPrice, y + 5.5, { align: "right" });

  y += 9;

  // 5. Products Table Rows
  const items = order.items || [];
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);

  items.forEach((item: any, i: number) => {
    const rowY = y + 5;
    const unitPrice = Number(item.unitPrice || 0);
    const qty = Number(item.quantity || 1);
    const totalPrice = Number(item.totalPrice || unitPrice * qty);

    doc.setTextColor(148, 163, 184);
    doc.text(String(i + 1), colX.idx, rowY);

    doc.setTextColor(15, 23, 42);
    const rawProdName = String(item.productName || item.product?.name || "Product");
    const prodName = doc.splitTextToSize(b(rawProdName), 78);
    doc.text(prodName[0] || "", colX.item, rowY);

    doc.setTextColor(100, 116, 139);
    const rawVariant = String(item.variantName || item.variant?.variantName || "Standard");
    doc.text(b(rawVariant), colX.variant, rowY);

    doc.setTextColor(15, 23, 42);
    doc.text(String(qty), colX.qty, rowY, { align: "center" });
    doc.text(`${unitPrice.toLocaleString()} TK`, colX.unitPrice, rowY, { align: "right" });

    doc.setTextColor(15, 23, 42);
    doc.text(`${totalPrice.toLocaleString()} TK`, colX.totalPrice, rowY, { align: "right" });

    y += 8;
    doc.setDrawColor(241, 245, 249);
    doc.line(margin, y, pageWidth - margin, y);
  });

  y += 6;

  // 6. Summary Box & Terms
  const subtotal = Number(order.subtotalAmount || (Number(order.totalAmount || 0) - Number(order.deliveryCharge || 0)));
  const deliveryCharge = Number(order.deliveryCharge || 0);
  const discount = Number(order.discountAmount || 0);
  const grandTotal = Number(order.totalAmount || 0);

  // Left: Notice
  const noticeWidth = 85;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, noticeWidth, 26, 2, 2, "FD");

  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(`Terms & Notice (${b("শর্তাবলী ও নোটিশ")}):`, margin + 3, y + 5);
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  const noticeLines = doc.splitTextToSize(
    b("পণ্য গ্রহণের সময় ডেলিভারি রাইডারের সামনে চেক করে বুঝে নিন। কোনো সমস্যা হলে হটলাইনে জানান (+880 1804-914606)।"),
    noticeWidth - 6
  );
  doc.text(noticeLines, margin + 3, y + 10);

  // Right: Calculation Math
  const mathX = pageWidth - margin;
  const labelX = pageWidth - margin - 55;

  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Subtotal (${b("সাবটোটাল")}):`, labelX, y + 4);
  doc.setTextColor(15, 23, 42);
  doc.text(`${subtotal.toLocaleString()} TK`, mathX, y + 4, { align: "right" });

  doc.setTextColor(100, 116, 139);
  doc.text(`Delivery (${b("ডেলিভারি")}):`, labelX, y + 9);
  doc.setTextColor(15, 23, 42);
  doc.text(deliveryCharge === 0 ? "FREE (0 TK)" : `${deliveryCharge.toLocaleString()} TK`, mathX, y + 9, { align: "right" });

  let offset = 0;
  if (discount > 0) {
    offset = 5;
    doc.setTextColor(22, 163, 74);
    doc.text(`Discount (${b("ডিসকাউন্ট")}):`, labelX, y + 14);
    doc.text(`-${discount.toLocaleString()} TK`, mathX, y + 14, { align: "right" });
  }

  doc.setDrawColor(226, 232, 240);
  doc.line(labelX, y + 13 + offset, mathX, y + 13 + offset);

  // Grand Total Highlight
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Total (${b("সর্বমোট প্রদেয়")}):`, labelX, y + 19 + offset);

  doc.setFontSize(13);
  doc.setTextColor(234, 88, 12); // Brand orange
  doc.text(`${grandTotal.toLocaleString()} TK`, mathX, y + 19 + offset, { align: "right" });

  y += 36 + offset;

  // 7. Signature & Footer Note
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageWidth - margin, y);
  y += 8;

  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(`✓ Computer generated official cash memo. No physical signature required.`, margin, y);
  doc.text(b("গৃহকথন বেছে নেওয়ার জন্য ধন্যবাদ!"), margin, y + 4.5);

  const sigX = pageWidth - margin - 35;
  doc.setDrawColor(148, 163, 184);
  doc.line(sigX - 10, y + 2, pageWidth - margin, y + 2);
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Authority Signature / ${b("কর্তৃপক্ষের স্বাক্ষর")}`, sigX + 10, y + 6, { align: "center" });

  const arrayBuffer = doc.output("arraybuffer");
  return Buffer.from(arrayBuffer);
}
