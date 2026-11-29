"use client";

import React, { useState, useEffect } from "react";
import {
  Truck,
  RefreshCw,
  Search,
  DollarSign,
  CheckCircle2,
  Phone,
  MapPin,
  Calendar,
  ExternalLink,
  Layers,
  Building,
  CreditCard,
  FileText,
  AlertCircle,
  Copy,
  Check,
} from "lucide-react";

interface SteadfastDelivery {
  consignment_id: number;
  invoice: string;
  tracking_code: string;
  recipient_name: string;
  recipient_phone: string;
  recipient_address: string;
  cod_amount: number;
  status: string;
  note: string;
  created_at: string;
  updated_at: string;
  payment_id: string;
  payment_method: string;
}

interface PaymentBatch {
  payment_id: string;
  amount: number;
  charges: number;
  total: number;
  method: string;
  status_label: string;
  paid_at: string;
}

interface SteadfastSummary {
  currentBalance: number;
  totalCodAmount: number;
  totalCharges: number;
  totalPaidOut: number;
  totalBatches: number;
  estimatedTotalDeliveries: number;
}

export default function SteadfastLedger() {
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState("");
  const [summary, setSummary] = useState<SteadfastSummary | null>(null);
  const [deliveries, setDeliveries] = useState<SteadfastDelivery[]>([]);
  const [batches, setBatches] = useState<PaymentBatch[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeSubTab, setActiveSubTab] = useState<"DELIVERIES" | "BATCHES">("DELIVERIES");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const fetchLedger = async (currentPage = 1, search = "") => {
    try {
      setLoading(true);
      const url = `/api/admin/steadfast/ledger?page=${currentPage}&search=${encodeURIComponent(search)}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setSummary(data.summary);
        setDeliveries(data.deliveries || []);
        setBatches(data.recentBatches || []);
        setTotalPages(data.pagination?.totalPages || 1);
      }
    } catch (e) {
      console.error("Failed to fetch Steadfast ledger:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLedger(page, searchTerm);
  }, [page]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchLedger(1, searchTerm);
  };

  const handleSyncNow = async () => {
    try {
      setSyncing(true);
      setSyncMessage("Steadfast থেকে সর্বশেষ ডেলিভারি ডাটা সিঙ্ক হচ্ছে...");
      const res = await fetch("/api/admin/steadfast/sync-customers", { method: "POST" });
      const json = await res.json();
      if (json.success) {
        setSyncMessage(json.message || "সিঙ্ক সম্পন্ন হয়েছে!");
        await fetchLedger(1, searchTerm);
        setTimeout(() => setSyncMessage(""), 4000);
      } else {
        setSyncMessage(json.message || "সিঙ্ক করতে সমস্যা হয়েছে");
      }
    } catch (err: any) {
      setSyncMessage("সার্ভার ত্রুটি: সিঙ্ক ব্যর্থ হয়েছে");
    } finally {
      setSyncing(false);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(text);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* ==================== 1. TOP HEADER & SYNC CONTROLS ==================== */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-orange-100 dark:bg-orange-950/60 text-brand-orange flex items-center justify-center font-bold">
              <Truck size={22} />
            </div>
            <div>
              <h2 className="text-lg font-black text-zinc-900 dark:text-white flex items-center gap-2">
                <span>স্টেডফাস্ট ডেলিভারি ও লেনদেনের হিসাব</span>
                <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  লাইভ ডাটা
                </span>
              </h2>
              <p className="text-xs text-zinc-500 font-medium mt-0.5">
                Steadfast কুরিয়ারের সকল সফল ডেলিভারি, ক্যাশ কালেকশন (COD) ও পেমেন্ট হিসেব
              </p>
            </div>
          </div>

          {syncMessage && (
            <div className="mt-3 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-orange-50 border border-orange-200 text-orange-800 text-xs font-bold animate-in fade-in">
              <RefreshCw size={13} className={syncing ? "animate-spin" : ""} />
              <span>{syncMessage}</span>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <button
            onClick={handleSyncNow}
            disabled={syncing}
            className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-brand-orange hover:bg-orange-600 text-white text-xs font-black transition shadow-sm disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw size={14} className={syncing ? "animate-spin" : ""} />
            <span>{syncing ? "সিঙ্ক হচ্ছে..." : "Steadfast লাইভ সিঙ্ক"}</span>
          </button>
        </div>
      </div>

      {/* ==================== 2. FINANCIAL STATS OVERVIEW ==================== */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* Card 1: Current Balance */}
        <div className="p-4 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between text-zinc-500 text-xs font-bold mb-1">
            <span>বর্তমান ব্যালেন্স</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400">
            ৳{(summary?.currentBalance || 0).toLocaleString()}
          </div>
          <p className="text-[10px] text-zinc-400 font-medium mt-1">Steadfast একাউন্টে তোলার অপেক্ষায়</p>
        </div>

        {/* Card 2: Total COD Delivered */}
        <div className="p-4 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center justify-between text-zinc-500 text-xs font-bold mb-1">
            <span>মোট ডেলিভারি কালেকশন</span>
            <DollarSign size={14} className="text-brand-orange" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-white">
            ৳{(summary?.totalCodAmount || 0).toLocaleString()}
          </div>
          <p className="text-[10px] text-zinc-400 font-medium mt-1">কাস্টমারদের থেকে সংগৃহীত COD</p>
        </div>

        {/* Card 3: Courier Delivery Charges */}
        <div className="p-4 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center justify-between text-zinc-500 text-xs font-bold mb-1">
            <span>কুরিয়ার চার্জ / ফি</span>
            <Truck size={14} className="text-rose-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-rose-600 dark:text-rose-400">
            ৳{(summary?.totalCharges || 0).toLocaleString()}
          </div>
          <p className="text-[10px] text-zinc-400 font-medium mt-1">কুরিয়ার ডেলিভারি ও সার্ভিস খরচ</p>
        </div>

        {/* Card 4: Total Paid Out */}
        <div className="p-4 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center justify-between text-zinc-500 text-xs font-bold mb-1">
            <span>নগদ / ব্যাংকে পরিশোধিত</span>
            <CreditCard size={14} className="text-blue-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-blue-600 dark:text-blue-400">
            ৳{(summary?.totalPaidOut || 0).toLocaleString()}
          </div>
          <p className="text-[10px] text-zinc-400 font-medium mt-1">আপনার একাউন্টে ট্রান্সফার হওয়া অর্থ</p>
        </div>

        {/* Card 5: Total Batches */}
        <div className="col-span-2 lg:col-span-1 p-4 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center justify-between text-zinc-500 text-xs font-bold mb-1">
            <span>পেমেন্ট ব্যাচ</span>
            <Layers size={14} className="text-purple-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-purple-600 dark:text-purple-400">
            {summary?.totalBatches || 0} <span className="text-xs font-bold text-zinc-400">টি</span>
          </div>
          <p className="text-[10px] text-zinc-400 font-medium mt-1">সম্পন্ন হওয়া লেনদেন চক্র</p>
        </div>
      </div>

      {/* ==================== 3. SEARCH & SUB-TABS ==================== */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Sub-tab Toggle */}
          <div className="flex items-center p-1 bg-zinc-100 dark:bg-zinc-800 rounded-2xl w-fit">
            <button
              onClick={() => setActiveSubTab("DELIVERIES")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                activeSubTab === "DELIVERIES"
                  ? "bg-white dark:bg-zinc-900 text-brand-orange shadow-xs"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900"
              }`}
            >
              ডেলিভারি পার্সেলের তালিকা
            </button>
            <button
              onClick={() => setActiveSubTab("BATCHES")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                activeSubTab === "BATCHES"
                  ? "bg-white dark:bg-zinc-900 text-brand-orange shadow-xs"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900"
              }`}
            >
              পেমেন্ট সেটেলমেন্ট ব্যাচ ({batches.length})
            </button>
          </div>

          {/* Search Bar */}
          <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              placeholder="নাম, ফোন নম্বর (017...), ট্র্যাকিং বা ইনভয়েস দিয়ে খুঁজুন..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-20 py-2 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 text-xs font-medium focus:outline-none focus:border-brand-orange transition"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-xl bg-brand-orange text-white text-[10px] font-black hover:bg-orange-600 transition"
            >
              সার্চ
            </button>
          </form>
        </div>

        {/* ==================== 4. DELIVERIES TABLE VIEW ==================== */}
        {activeSubTab === "DELIVERIES" && (
          <div className="space-y-4">
            {loading ? (
              <div className="py-16 text-center text-xs font-bold text-zinc-400 flex flex-col items-center justify-center gap-2">
                <RefreshCw size={24} className="animate-spin text-brand-orange" />
                <span>Steadfast ডেলিভারি তথ্য লোড হচ্ছে...</span>
              </div>
            ) : deliveries.length === 0 ? (
              <div className="py-16 text-center text-xs font-semibold text-zinc-500 bg-zinc-50 dark:bg-zinc-950/40 rounded-2xl border border-zinc-200/60 dark:border-zinc-800">
                কোনো ডেলিভারি রেকর্ড পাওয়া যায়নি।
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-zinc-200/80 dark:border-zinc-800 text-zinc-400 uppercase text-[10px] font-black tracking-wider">
                      <th className="py-3 px-3">তারিখ ও সময়</th>
                      <th className="py-3 px-3">ইনভয়েস / ট্র্যাকিং</th>
                      <th className="py-3 px-3">কাস্টমার তথ্য</th>
                      <th className="py-3 px-3">ডেলিভারি ঠিকানা</th>
                      <th className="py-3 px-3">নোট / বিবরণ</th>
                      <th className="py-3 px-3 text-right">COD কালেকশন</th>
                      <th className="py-3 px-3 text-center">স্ট্যাটাস</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60 font-medium">
                    {deliveries.map((item) => {
                      const dateStr = item.created_at
                        ? new Date(item.created_at).toLocaleDateString("bn-BD", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })
                        : "N/A";

                      return (
                        <tr
                          key={item.consignment_id}
                          className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40 transition"
                        >
                          {/* Date */}
                          <td className="py-3 px-3 text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                            <span className="font-bold text-zinc-800 dark:text-zinc-200 block">{dateStr}</span>
                            <span className="text-[10px] text-zinc-400">ব্যাচ: {item.payment_id}</span>
                          </td>

                          {/* Tracking & Invoice */}
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-1.5 font-mono font-bold text-zinc-900 dark:text-white">
                              <span>{item.tracking_code || item.invoice}</span>
                              {item.tracking_code && (
                                <button
                                  onClick={() => handleCopy(item.tracking_code)}
                                  className="text-zinc-400 hover:text-zinc-600"
                                  title="ট্র্যাকিং কোড কপি করুন"
                                >
                                  {copiedCode === item.tracking_code ? (
                                    <Check size={12} className="text-emerald-600" />
                                  ) : (
                                    <Copy size={12} />
                                  )}
                                </button>
                              )}
                            </div>
                            <span className="text-[10px] text-zinc-400 block mt-0.5">
                              ইনভয়েস: {item.invoice}
                            </span>
                          </td>

                          {/* Customer Info */}
                          <td className="py-3 px-3">
                            <span className="font-extrabold text-zinc-900 dark:text-white block">
                              {item.recipient_name}
                            </span>
                            <a
                              href={`tel:${item.recipient_phone}`}
                              className="text-[11px] font-bold text-brand-orange hover:underline inline-flex items-center gap-1 mt-0.5"
                            >
                              <Phone size={10} />
                              <span>{item.recipient_phone}</span>
                            </a>
                          </td>

                          {/* Delivery Address */}
                          <td className="py-3 px-3 text-zinc-600 dark:text-zinc-400 max-w-[200px]">
                            <div className="flex items-start gap-1">
                              <MapPin size={12} className="text-zinc-400 shrink-0 mt-0.5" />
                              <span className="truncate" title={item.recipient_address}>
                                {item.recipient_address}
                              </span>
                            </div>
                          </td>

                          {/* Note / Item Description */}
                          <td className="py-3 px-3 text-zinc-500 text-[11px] max-w-[150px]">
                            <span className="truncate block" title={item.note || "N/A"}>
                              {item.note || "—"}
                            </span>
                          </td>

                          {/* COD Amount */}
                          <td className="py-3 px-3 text-right">
                            <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">
                              ৳{item.cod_amount.toLocaleString()}
                            </span>
                            <span className="text-[10px] text-zinc-400 block font-semibold">
                              {item.payment_method}
                            </span>
                          </td>

                          {/* Status */}
                          <td className="py-3 px-3 text-center">
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 inline-flex items-center gap-1">
                              <CheckCircle2 size={11} /> ডেলিভার্ড
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-3 border-t border-zinc-100 dark:border-zinc-800 text-xs font-bold text-zinc-600 dark:text-zinc-400">
                <span>
                  পৃষ্ঠা {page} / {totalPages}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40 transition"
                  >
                    পূর্ববর্তী
                  </button>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40 transition"
                  >
                    পরবর্তী
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== 5. PAYMENT BATCHES VIEW ==================== */}
        {activeSubTab === "BATCHES" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-zinc-200/80 dark:border-zinc-800 text-zinc-400 uppercase text-[10px] font-black tracking-wider">
                  <th className="py-3 px-3">ব্যাচ নম্বর</th>
                  <th className="py-3 px-3">সেটেলমেন্ট তারিখ</th>
                  <th className="py-3 px-3">পেমেন্ট মেথড</th>
                  <th className="py-3 px-3 text-right">মোট COD কালেকশন</th>
                  <th className="py-3 px-3 text-right">কুরিয়ার চার্জ (-)</th>
                  <th className="py-3 px-3 text-right">পরিশোধিত নেট টাকা</th>
                  <th className="py-3 px-3 text-center">স্ট্যাটাস</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60 font-medium">
                {batches.map((b) => (
                  <tr key={b.payment_id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition">
                    <td className="py-3 px-3 font-mono font-bold text-zinc-900 dark:text-white">
                      {b.payment_id}
                    </td>
                    <td className="py-3 px-3 text-zinc-600 dark:text-zinc-400 font-semibold">
                      {b.paid_at || "—"}
                    </td>
                    <td className="py-3 px-3 font-bold text-zinc-800 dark:text-zinc-200">
                      {b.method || "Nagad"}
                    </td>
                    <td className="py-3 px-3 text-right font-black text-zinc-900 dark:text-white">
                      ৳{b.amount.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-rose-600">
                      -৳{b.charges.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-black text-emerald-600 text-sm">
                      ৳{b.total.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                        {b.status_label || "PAID"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
