"use client";

import React, { useRef, useState, useEffect } from "react";
import { Printer, Download, Package, MapPin, Phone, Loader2, X } from "lucide-react";

interface InvoiceModalProps {
  order: any;
  onClose: () => void;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({ order, onClose }) => {
  const invoiceRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [logoBase64, setLogoBase64] = useState<string>("/logo.jpg");

  useEffect(() => {
    fetch("/logo.jpg")
      .then((res) => {
        if (!res.ok) throw new Error("Logo fetch failed");
        return res.blob();
      })
      .then((blob) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === "string") {
            setLogoBase64(reader.result);
          }
        };
        reader.readAsDataURL(blob);
      })
      .catch(() => {});
  }, []);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = async () => {
    try {
      setDownloading(true);
      const safeOrderNum = (order.orderNumber || "memo").replace(/[^a-zA-Z0-9_-]/g, "_");

      // 1. Client-side high-DPI rendering via html-to-image & jsPDF for 100% perfect Bengali ligatures & Times New Roman
      if (invoiceRef.current) {
        try {
          const { toPng } = await import("html-to-image");
          const { jsPDF } = await import("jspdf");

          const dataUrl = await toPng(invoiceRef.current, {
            quality: 1,
            pixelRatio: 2,
            backgroundColor: "#ffffff",
            cacheBust: true,
          });

          const img = new Image();
          img.src = dataUrl;
          await new Promise((resolve, reject) => {
            img.onload = () => resolve(true);
            img.onerror = reject;
          });

          const pdf = new jsPDF({
            orientation: "portrait",
            unit: "mm",
            format: "a4",
          });

          const imgWidth = 210;
          const pageHeight = 297;
          const imgHeight = (img.height * imgWidth) / img.width;
          let heightLeft = imgHeight;
          let position = 0;

          pdf.addImage(dataUrl, "PNG", 0, position, imgWidth, imgHeight, undefined, "FAST");
          heightLeft -= pageHeight;

          while (heightLeft > 0) {
            position = heightLeft - imgHeight;
            pdf.addPage();
            pdf.addImage(dataUrl, "PNG", 0, position, imgWidth, imgHeight, undefined, "FAST");
            heightLeft -= pageHeight;
          }

          pdf.save(`Cash-Memo-${safeOrderNum}.pdf`);
          return;
        } catch (canvasErr) {
          console.warn("Client-side html-to-image PDF export failed, trying server API:", canvasErr);
        }
      }

      // 2. Server API fallback
      const identifier = order.orderNumber || order.id;
      const res = await fetch(`/api/orders/${identifier}/pdf?v=${Date.now()}`, {
        cache: "no-store",
        headers: {
          "Cache-Control": "no-cache",
          Pragma: "no-cache",
        },
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.style.display = "none";
        a.href = url;
        a.download = `Cash-Memo-${safeOrderNum}.pdf`;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => {
          window.URL.revokeObjectURL(url);
          document.body.removeChild(a);
        }, 150);
        return;
      }
      throw new Error("Server PDF generation failed");
    } catch (err) {
      console.warn("Direct PDF download failed, using browser print fallback:", err);
      // Fallback: browser print dialog which has native 100% perfect Bengali HarfBuzz layout
      window.print();
    } finally {
      setDownloading(false);
    }
  };

  if (!order) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto print:p-0 print:bg-white print:static print:inset-auto">
      <div className="bg-white text-zinc-900 rounded-3xl shadow-2xl max-w-3xl w-full my-auto overflow-hidden animate-in fade-in zoom-in-95 duration-200 print:shadow-none print:rounded-none print:w-full print:max-w-none print:my-0">
        
        {/* Header Actions (hidden in print) */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 bg-zinc-900 text-white print:hidden no-print">
          <div className="flex items-center gap-2 font-bold text-sm">
            <Package size={18} className="text-brand-orange" />
            <span>অফিসিয়াল ইনভয়েস / ক্যাশ মেমো</span>
          </div>
          
          <div className="flex flex-wrap items-center gap-2">
            {/* Native Vector Print / Save as PDF Button */}
            <button
              onClick={handlePrint}
              type="button"
              className="flex items-center gap-1.5 bg-brand-orange hover:bg-brand-orange/90 active:scale-95 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-md shadow-brand-orange/20 transition cursor-pointer"
              title="১০০% নিখুঁত ভেক্টর বাংলা ও Times New Roman ফন্টে প্রিন্ট বা PDF হিসেবে সেভ করুন"
            >
              <Printer size={14} />
              <span>প্রিন্ট / সেভ PDF (নিখুঁত কোয়ালিটি)</span>
            </button>

            {/* Direct PDF Download Button */}
            <button
              onClick={handleDownloadPdf}
              disabled={downloading}
              type="button"
              className="flex items-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 active:scale-95 text-zinc-200 text-xs font-bold px-3.5 py-2 rounded-xl transition cursor-pointer border border-zinc-700 disabled:opacity-60 disabled:cursor-not-allowed"
              title="ক্যাশ মেমো সরাসরি PDF ফাইল হিসেবে ডাউনলোড করুন"
            >
              {downloading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>PDF তৈরি হচ্ছে...</span>
                </>
              ) : (
                <>
                  <Download size={14} />
                  <span>সরাসরি PDF ডাউনলোড</span>
                </>
              )}
            </button>

            {/* Close Button */}
            <button
              onClick={onClose}
              type="button"
              className="p-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white rounded-xl transition cursor-pointer"
              title="বন্ধ করুন"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Printable & Downloadable Invoice Body */}
        <div
          ref={invoiceRef}
          style={{ fontFamily: "'Times New Roman', 'Noto Sans Bengali', Times, 'Hind Siliguri', serif" }}
          className="p-8 sm:p-12 print:p-6 bg-white space-y-8 text-zinc-900 printable-area invoice-print-root"
        >
          
          {/* Brand & Invoice Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4 border-b border-zinc-200 pb-6">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={logoBase64}
                alt="Grihokathon"
                className="w-14 h-14 object-contain rounded-xl border border-zinc-200"
              />
              <div>
                <h1 className="text-2xl font-black tracking-tight text-zinc-900">Grihokathon</h1>
                <p className="text-xs font-bold text-brand-orange">ঘর সাজাতে আপনার সাথে</p>
                <p className="text-[11px] text-zinc-500 mt-1">হটলাইন: +880 1804-914606 | ঢাকা, বাংলাদেশ</p>
              </div>
            </div>

            <div className="sm:text-right">
              <span className="inline-block bg-orange-100 text-brand-orange font-black text-xs px-3 py-1 rounded-full uppercase mb-2">
                INVOICE / ক্যাশ মেমো
              </span>
              <p className="text-sm font-black text-zinc-900">#{order.orderNumber}</p>
              <p className="text-xs text-zinc-500 font-semibold mt-0.5">
                তারিখ: {new Date(order.createdAt).toLocaleDateString("bn-BD", { year: "numeric", month: "long", day: "numeric" })}
              </p>
              <p className="text-xs font-bold text-emerald-600 mt-0.5">
                অর্ডার স্ট্যাটাস: {order.orderStatus}
              </p>
            </div>
          </div>

          {/* Billing & Shipping Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-zinc-50 p-5 rounded-2xl border border-zinc-100">
            <div>
              <span className="text-[10px] font-black uppercase text-zinc-400 block mb-1">ক্রেতার তথ্য (Bill To):</span>
              <h3 className="font-extrabold text-sm text-zinc-900">{order.customerName}</h3>
              <p className="text-xs text-zinc-600 font-semibold mt-0.5 flex items-center gap-1">
                <Phone size={12} className="text-brand-orange" /> {order.customerPhone}
              </p>
              <p className="text-xs text-zinc-600 font-medium mt-1 leading-relaxed flex items-start gap-1">
                <MapPin size={12} className="text-brand-orange shrink-0 mt-0.5" />
                <span>{order.deliveryAddress}</span>
              </p>
            </div>

            <div className="sm:text-right">
              <span className="text-[10px] font-black uppercase text-zinc-400 block mb-1">পেমেন্ট ও ডেলিভারি:</span>
              <p className="text-xs font-bold text-zinc-800">
                পদ্ধতি: {order.payment?.paymentMethod === "COD" ? "Cash on Delivery (ক্যাশ অন ডেলিভারি)" : order.payment?.paymentMethod || "COD"}
              </p>
              <p className="text-xs font-bold text-zinc-600 mt-0.5">
                জোন: {order.deliveryZone === "INSIDE_DHAKA" ? "ঢাকার ভিতরে" : "ঢাকার বাইরে"}
              </p>
              {order.payment?.transactionId && (
                <p className="text-xs font-bold text-zinc-600 mt-0.5">
                  TrxID: {order.payment.transactionId}
                </p>
              )}
            </div>
          </div>

          {/* Products Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-zinc-200 text-xs font-black uppercase text-zinc-500">
                  <th className="py-3 px-2">বিবরণ (Item)</th>
                  <th className="py-3 px-2">ভ্যারিয়েন্ট</th>
                  <th className="py-3 px-2 text-center">পরিমাণ</th>
                  <th className="py-3 px-2 text-right">একক মূল্য</th>
                  <th className="py-3 px-2 text-right">মোট টাকা</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-xs font-semibold">
                {order.items?.map((item: any) => {
                  const rawName = String(item.productName || item.product?.name || "Product").trim();
                  const parenMatch = rawName.match(/^(.*?)\s*(\([a-zA-Z0-9\s.,\-_&'"]+\))\s*$/);
                  const bnName = parenMatch ? parenMatch[1].trim() : rawName;
                  const enName = parenMatch ? parenMatch[2].trim() : null;

                  return (
                    <tr key={item.id}>
                      <td className="py-3 px-2 font-bold text-zinc-900">
                        <div>{bnName}</div>
                        {enName && <div className="text-[11px] text-zinc-500 font-semibold mt-0.5">{enName}</div>}
                      </td>
                      <td className="py-3 px-2 text-zinc-500">{item.variantName || "Standard"}</td>
                      <td className="py-3 px-2 text-center font-bold text-zinc-800">{item.quantity}</td>
                      <td className="py-3 px-2 text-right text-zinc-700">{(item.unitPrice || 0).toLocaleString()} TK</td>
                      <td className="py-3 px-2 text-right font-black text-zinc-900">{(item.totalPrice || 0).toLocaleString()} TK</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Summary Math */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pt-4 border-t border-zinc-200">
            <div className="max-w-xs text-xs text-zinc-500 leading-relaxed">
              <p className="font-bold text-zinc-800 mb-1">শর্তাবলী ও নোটিশ:</p>
              <p>পণ্য গ্রহণের সময় ডেলিভারি ম্যানের সামনে চেক করে নিন। কোনো ত্রুটি থাকলে তৎক্ষণাৎ আমাদের হটলাইনে জানান।</p>
            </div>

            <div className="w-full sm:w-64 space-y-2 text-xs font-bold">
              <div className="flex justify-between text-zinc-600">
                <span>সাবটোটাল:</span>
                <span>{(order.subtotalAmount || 0).toLocaleString()} TK</span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>ডেলিভারি চার্জ:</span>
                <span>{order.deliveryCharge === 0 ? "ফ্রি" : `${order.deliveryCharge} TK`}</span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>বিশেষ ছাড় / ডিসকাউন্ট:</span>
                <span className={Number(order.discountAmount || 0) > 0 ? "text-emerald-600 font-black" : "text-zinc-800"}>
                  {Number(order.discountAmount || 0) > 0 ? `-${order.discountAmount} TK` : "0 TK"}
                </span>
              </div>
              <div className="flex justify-between text-base font-black text-zinc-900 pt-2 border-t border-zinc-200">
                <span>সর্বমোট প্রদেয়:</span>
                <span className="text-brand-orange">{(order.totalAmount || 0).toLocaleString()} TK</span>
              </div>
            </div>
          </div>

          {/* Footer Signature & Seal */}
          <div className="pt-10 flex justify-between items-end border-t border-zinc-100">
            <div className="text-[11px] text-zinc-400">
              <p>কম্পিউটার জেনারেটেড ইনভয়েস। কোনো সইয়ের প্রয়োজন নেই।</p>
              <p className="font-bold text-zinc-700 mt-0.5">গৃহকথন বেছে নেওয়ার জন্য ধন্যবাদ!</p>
            </div>
            <div className="text-center">
              <div className="border-b border-zinc-400 w-36 mb-1"></div>
              <span className="text-[10px] font-bold text-zinc-500 uppercase">কর্তৃপক্ষের স্বাক্ষর</span>
            </div>
          </div>

        </div>

      </div>

      <style jsx global>{`
        @media print {
          body {
            visibility: hidden !important;
            background: #ffffff !important;
          }
          .invoice-print-root, .invoice-print-root * {
            visibility: visible !important;
          }
          .invoice-print-root {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 20px !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
};

export default InvoiceModal;
