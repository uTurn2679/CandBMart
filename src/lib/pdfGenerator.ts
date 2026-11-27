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

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const margin = 14;
  let y = 16;

  // 1. Top Decorative Brand Bar
  doc.setFillColor(244, 135, 33); // Brand orange
  doc.rect(margin, y, pageWidth - margin * 2, 3, "F");
  y += 8;

  // 2. Header: Company Info (Left) & Invoice Title (Right)
  doc.setTextColor(15, 23, 42); // Zinc 900
  doc.setFontSize(18);
  doc.text("গৃহকথন (Grihokathon)", margin, y);

  // Invoice Tag (Right)
  doc.setFillColor(255, 247, 237);
  doc.setDrawColor(254, 215, 170);
  doc.roundedRect(pageWidth - margin - 50, y - 6, 50, 8, 2, 2, "FD");
  doc.setFontSize(10);
  doc.setTextColor(234, 88, 12);
  doc.text("INVOICE / ক্যাশ মেমো", pageWidth - margin - 25, y - 0.5, { align: "center" });

  y += 5;
  doc.setFontSize(10);
  doc.setTextColor(244, 135, 33);
  doc.text("ঘর সাজাতে আপনার সাথে", margin, y);

  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(`#${order.orderNumber}`, pageWidth - margin, y, { align: "right" });

  y += 4.5;
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text("হটলাইন: +880 1804-914606 | ঢাকা, বাংলাদেশ", margin, y);

  const dateStr = order.createdAt
    ? new Date(order.createdAt).toLocaleDateString("bn-BD", { year: "numeric", month: "long", day: "numeric" })
    : new Date().toLocaleDateString("bn-BD", { year: "numeric", month: "long", day: "numeric" });
  doc.text(`তারিখ: ${dateStr}`, pageWidth - margin, y, { align: "right" });

  y += 4.5;
  doc.setTextColor(22, 163, 74); // Emerald 600
  doc.setFontSize(8.5);
  doc.text(`অর্ডার স্ট্যাটাস: ${order.orderStatus || "CONFIRMED"}`, pageWidth - margin, y, { align: "right" });

  y += 7;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  // 3. Customer (Bill To) & Order Meta Box
  const boxHeight = 28;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, pageWidth - margin * 2, boxHeight, 3, 3, "FD");

  const midX = margin + (pageWidth - margin * 2) / 2;

  // Left: Bill To
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text("ক্রেতার তথ্য (BILL TO):", margin + 4, y + 5);

  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(String(order.customerName || "Customer"), margin + 4, y + 10);

  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`মোবাইল: ${order.customerPhone || ""}`, margin + 4, y + 15);

  const address = String(order.deliveryAddress || "ঠিকানা সংরক্ষিত");
  const splitAddress = doc.splitTextToSize(`ঠিকানা: ${address}`, midX - margin - 8);
  doc.text(splitAddress.slice(0, 2), margin + 4, y + 19.5);

  // Right: Payment & Delivery Meta
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text("পেমেন্ট ও ডেলিভারি বিবরণ:", midX + 4, y + 5);

  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  const methodStr = order.payment?.paymentMethod === "COD" ? "Cash on Delivery (ক্যাশ অন ডেলিভারি)" : order.payment?.paymentMethod || "COD";
  doc.text(`পদ্ধতি: ${methodStr}`, midX + 4, y + 10);

  const zoneStr = order.deliveryZone === "INSIDE_DHAKA" ? "ঢাকার ভিতরে" : "ঢাকার বাইরে";
  doc.text(`ডেলিভারি জোন: ${zoneStr}`, midX + 4, y + 15);

  if (order.payment?.transactionId) {
    doc.text(`TrxID: ${order.payment.transactionId}`, midX + 4, y + 19.5);
  } else {
    doc.text(`পেমেন্ট স্ট্যাটাস: ${order.paymentStatus || "PENDING"}`, midX + 4, y + 19.5);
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

  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text("#", colX.idx, y + 5.5);
  doc.text("বিবরণ (ITEM)", colX.item, y + 5.5);
  doc.text("ভ্যারিয়েন্ট", colX.variant, y + 5.5);
  doc.text("পরিমাণ", colX.qty, y + 5.5, { align: "center" });
  doc.text("একক মূল্য", colX.unitPrice, y + 5.5, { align: "right" });
  doc.text("মোট টাকা", colX.totalPrice, y + 5.5, { align: "right" });

  y += 9;

  // 5. Products Table Rows
  const items = order.items || [];
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);

  items.forEach((item: any, i: number) => {
    const rowY = y + 5;
    const unitPrice = Number(item.unitPrice || 0);
    const qty = Number(item.quantity || 1);
    const totalPrice = Number(item.totalPrice || unitPrice * qty);

    doc.setTextColor(148, 163, 184);
    doc.text(String(i + 1), colX.idx, rowY);

    doc.setTextColor(15, 23, 42);
    const prodName = doc.splitTextToSize(String(item.productName || item.product?.name || "Product"), 78);
    doc.text(prodName[0] || "", colX.item, rowY);

    doc.setTextColor(100, 116, 139);
    doc.text(String(item.variantName || item.variant?.variantName || "Standard"), colX.variant, rowY);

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
  doc.text("শর্তাবলী ও নোটিশ:", margin + 3, y + 5);
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  const noticeLines = doc.splitTextToSize(
    "পণ্য গ্রহণের সময় ডেলিভারি রাইডারের সামনে চেক করে বুঝে নিন। কোনো সমস্যা পরিলক্ষিত হলে সাথে সাথে আমাদের হটলাইনে (+880 1804-914606) জানান।",
    noticeWidth - 6
  );
  doc.text(noticeLines, margin + 3, y + 10);

  // Right: Calculation Math
  const mathX = pageWidth - margin;
  const labelX = pageWidth - margin - 50;

  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text("সাবটোটাল:", labelX, y + 4);
  doc.setTextColor(15, 23, 42);
  doc.text(`${subtotal.toLocaleString()} TK`, mathX, y + 4, { align: "right" });

  doc.setTextColor(100, 116, 139);
  doc.text("ডেলিভারি চার্জ:", labelX, y + 9);
  doc.setTextColor(15, 23, 42);
  doc.text(deliveryCharge === 0 ? "ফ্রি (0 TK)" : `${deliveryCharge.toLocaleString()} TK`, mathX, y + 9, { align: "right" });

  let offset = 0;
  if (discount > 0) {
    offset = 5;
    doc.setTextColor(22, 163, 74);
    doc.text("কুপন ডিসকাউন্ট:", labelX, y + 14);
    doc.text(`-${discount.toLocaleString()} TK`, mathX, y + 14, { align: "right" });
  }

  doc.setDrawColor(226, 232, 240);
  doc.line(labelX, y + 13 + offset, mathX, y + 13 + offset);

  // Grand Total Highlight
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text("সর্বমোট প্রদেয়:", labelX, y + 19 + offset);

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
  doc.text("✓ কম্পিউটার জেনারেটেড ডিজিটাল ক্যাশ মেমো। কোনো ম্যানুয়াল সইয়ের প্রয়োজন নেই।", margin, y);
  doc.text("গৃহকথন বেছে নেওয়ার জন্য ধন্যবাদ!", margin, y + 4.5);

  const sigX = pageWidth - margin - 35;
  doc.setDrawColor(148, 163, 184);
  doc.line(sigX - 10, y + 2, pageWidth - margin, y + 2);
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text("কর্তৃপক্ষের স্বাক্ষর", sigX + 10, y + 6, { align: "center" });

  const arrayBuffer = doc.output("arraybuffer");
  return Buffer.from(arrayBuffer);
}
