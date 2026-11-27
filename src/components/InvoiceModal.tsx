"use client";

import React, { useRef } from "react";
import { Printer, Download, Package, Truck, MapPin, Phone, Calendar, CheckCircle2 } from "lucide-react";

interface InvoiceModalProps {
  order: any;
  onClose: () => void;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({ order, onClose }) => {
  const invoiceRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    window.print();
  };

  if (!order) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white text-zinc-900 rounded-3xl shadow-2xl max-w-3xl w-full my-auto overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header Actions (hidden in print) */}
        <div className="flex items-center justify-between px-6 py-4 bg-zinc-900 text-white print:hidden">
          <div className="flex items-center gap-2 font-bold text-sm">
            <Package size={18} className="text-brand-orange" />
            <span>অফিসিয়াল ইনভয়েস / ক্যাশ মেমো</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 bg-brand-orange hover:bg-brand-orange/90 text-white text-xs font-bold px-4 py-2 rounded-xl shadow transition"
            >
              <Printer size={14} />
              <span>প্রিন্ট / PDF ডাউনলোড</span>
            </button>
            <button
              onClick={onClose}
              className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-xs font-bold rounded-xl transition"
            >
              বন্ধ করুন
            </button>
          </div>
        </div>

        {/* Printable Invoice Body */}
        <div ref={invoiceRef} className="p-8 sm:p-12 print:p-6 bg-white space-y-8 text-zinc-900 printable-area">
          
          {/* Brand & Invoice Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4 border-b border-zinc-200 pb-6">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.jpg" alt="Grihokathon" className="w-14 h-14 object-contain rounded-xl border border-zinc-200" />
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
                {order.items?.map((item: any) => (
                  <tr key={item.id}>
                    <td className="py-3 px-2 font-bold text-zinc-900">{item.productName}</td>
                    <td className="py-3 px-2 text-zinc-500">{item.variantName || "Standard"}</td>
                    <td className="py-3 px-2 text-center font-bold text-zinc-800">{item.quantity}</td>
                    <td className="py-3 px-2 text-right text-zinc-700">{item.unitPrice.toLocaleString()} TK</td>
                    <td className="py-3 px-2 text-right font-black text-zinc-900">{item.totalPrice.toLocaleString()} TK</td>
                  </tr>
                ))}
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
                <span>{order.subtotalAmount?.toLocaleString()} TK</span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>ডেলিভারি চার্জ:</span>
                <span>{order.deliveryCharge === 0 ? "ফ্রি" : `${order.deliveryCharge} TK`}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-brand-orange">
                  <span>ডিসকাউন্ট:</span>
                  <span>-{order.discountAmount} TK</span>
                </div>
              )}
              <div className="flex justify-between text-base font-black text-zinc-900 pt-2 border-t border-zinc-200">
                <span>সর্বমোট প্রদেয়:</span>
                <span className="text-brand-orange">{order.totalAmount?.toLocaleString()} TK</span>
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
          body * {
            visibility: hidden;
          }
          .printable-area, .printable-area * {
            visibility: visible;
          }
          .printable-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
};

export default InvoiceModal;
