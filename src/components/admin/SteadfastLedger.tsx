"use client";

import React, { useState, useEffect } from "react";
import {
  Truck,
  RefreshCw,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Phone,
  MapPin,
  Calendar,
  Wallet,
  ShoppingBag,
} from "lucide-react";

interface SteadfastOrderItem {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  totalAmount: number;
  orderStatus: string;
  paymentStatus: string;
  itemsSummary: string;
  createdAt: string;
  type: "DELIVERED" | "CANCELLED" | "PENDING";
}

interface SteadfastMetrics {
  deliveredCount: number;
  deliveredAmount: number;
  cancelledCount: number;
  cancelledAmount: number;
  pendingCount: number;
  pendingAmount: number;
  totalOrders: number;
}

export default function SteadfastLedger() {
  const [days, setDays] = useState<1 | 7 | 30>(1);
  const [statusFilter, setStatusFilter] = useState<"ALL" | "DELIVERED" | "CANCELLED" | "PENDING">("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [currentBalance, setCurrentBalance] = useState(0);
  const [metrics, setMetrics] = useState<SteadfastMetrics>({
    deliveredCount: 0,
    deliveredAmount: 0,
    cancelledCount: 0,
    cancelledAmount: 0,
    pendingCount: 0,
    pendingAmount: 0,
    totalOrders: 0,
  });
  const [orders, setOrders] = useState<SteadfastOrderItem[]>([]);

  const fetchLedger = async (selectedDays = days, search = searchTerm) => {
    try {
      setLoading(true);
      const res = await fetch(
        `/api/admin/steadfast/ledger?days=${selectedDays}&search=${encodeURIComponent(search)}`
      );
      const data = await res.json();
      if (data.success) {
        setCurrentBalance(data.currentBalance || 0);
        setMetrics(data.metrics || {
          deliveredCount: 0,
          deliveredAmount: 0,
          cancelledCount: 0,
          cancelledAmount: 0,
          pendingCount: 0,
          pendingAmount: 0,
          totalOrders: 0,
        });
        setOrders(data.orders || []);
      }
    } catch (e) {
      console.error("Failed to load Steadfast ledger:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLedger(days, searchTerm);
  }, [days]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchLedger(days, searchTerm);
  };

  // Filter orders based on status tab
  const filteredOrders = orders.filter((o) => {
    if (statusFilter === "ALL") return true;
    return o.type === statusFilter;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* ==================== 1. TOP HEADER & TIMEFRAME SELECTOR ==================== */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-orange-100 dark:bg-orange-950/60 text-brand-orange flex items-center justify-center font-bold">
            <Truck size={24} />
          </div>
          <div>
            <h2 className="text-lg font-black text-zinc-900 dark:text-white flex items-center gap-2">
              <span>স্টেডফাস্ট ডেলিভারি ও হিসাব</span>
              <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                লাইভ
              </span>
            </h2>
            <p className="text-xs text-zinc-500 font-medium mt-0.5">
              আজকের, বিগত ৭ দিন ও ৩০ দিনের ডেলিভারি হিসাব ও বর্তমান ব্যালেন্স
            </p>
          </div>
        </div>

        {/* Timeframe Buttons: 1 Day, 7 Days, 30 Days */}
        <div className="flex items-center gap-2 w-full md:w-auto justify-between md:justify-end">
          <div className="flex items-center p-1 bg-zinc-100 dark:bg-zinc-800/80 rounded-2xl">
            <button
              onClick={() => setDays(1)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition ${
                days === 1
                  ? "bg-brand-orange text-white shadow-xs"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900"
              }`}
            >
              আজ (১ দিন)
            </button>
            <button
              onClick={() => setDays(7)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition ${
                days === 7
                  ? "bg-brand-orange text-white shadow-xs"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900"
              }`}
            >
              বিগত ৭ দিন
            </button>
            <button
              onClick={() => setDays(30)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition ${
                days === 30
                  ? "bg-brand-orange text-white shadow-xs"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900"
              }`}
            >
              বিগত ৩০ দিন
            </button>
          </div>

          <button
            onClick={() => fetchLedger(days, searchTerm)}
            disabled={loading}
            className="p-2.5 rounded-2xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300 transition"
            title="রিফ্রেশ করুন"
          >
            <RefreshCw size={15} className={loading ? "animate-spin text-brand-orange" : ""} />
          </button>
        </div>
      </div>

      {/* ==================== 2. EXACT 4 REQUESTED SUMMARY CARDS ==================== */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Current Balance (লাইভ Steadfast থেকে) */}
        <div className="p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between text-zinc-500 text-xs font-bold mb-1.5">
            <span className="flex items-center gap-1.5">
              <Wallet size={14} className="text-emerald-600" />
              বর্তমান ব্যালেন্স
            </span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400">
            ৳{currentBalance.toLocaleString()}
          </div>
          <p className="text-[11px] text-zinc-400 font-medium mt-1">Steadfast একাউন্টে লাইভ ব্যালেন্স</p>
        </div>

        {/* Card 2: All Delivered (সফল ডেলিভারি) */}
        <div className="p-5 rounded-3xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 shadow-xs">
          <div className="flex items-center justify-between text-emerald-800 dark:text-emerald-300 text-xs font-bold mb-1.5">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 size={14} className="text-emerald-600" />
              সফল ডেলিভারি
            </span>
            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-600 text-white">
              {metrics.deliveredCount} টি
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-emerald-700 dark:text-emerald-300">
            ৳{metrics.deliveredAmount.toLocaleString()}
          </div>
          <p className="text-[11px] text-emerald-700/70 dark:text-emerald-400/70 font-medium mt-1">
            {days === 1 ? "আজকের" : `বিগত ${days} দিনের`} আদায়কৃত COD
          </p>
        </div>

        {/* Card 3: Cancelled / Returned Delivery (ক্যানসেল / রিটার্ন) */}
        <div className="p-5 rounded-3xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 shadow-xs">
          <div className="flex items-center justify-between text-rose-800 dark:text-rose-300 text-xs font-bold mb-1.5">
            <span className="flex items-center gap-1.5">
              <XCircle size={14} className="text-rose-600" />
              ক্যানসেল / রিটার্ন
            </span>
            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-600 text-white">
              {metrics.cancelledCount} টি
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-rose-700 dark:text-rose-300">
            ৳{metrics.cancelledAmount.toLocaleString()}
          </div>
          <p className="text-[11px] text-rose-700/70 dark:text-rose-400/70 font-medium mt-1">
            {days === 1 ? "আজকের" : `বিগত ${days} দিনের`} ফেরত পার্সেল
          </p>
        </div>

        {/* Card 4: Pending Delivery (পেন্ডিং / কুরিয়ারে আছে) */}
        <div className="p-5 rounded-3xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 shadow-xs">
          <div className="flex items-center justify-between text-amber-800 dark:text-amber-300 text-xs font-bold mb-1.5">
            <span className="flex items-center gap-1.5">
              <Clock size={14} className="text-amber-600" />
              পেন্ডিং / কুরিয়ারে আছে
            </span>
            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500 text-white">
              {metrics.pendingCount} টি
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-amber-700 dark:text-amber-300">
            ৳{metrics.pendingAmount.toLocaleString()}
          </div>
          <p className="text-[11px] text-amber-700/70 dark:text-amber-400/70 font-medium mt-1">
            {days === 1 ? "আজকের" : `বিগত ${days} দিনের`} অনিষ্পন্ন পার্সেল
          </p>
        </div>
      </div>

      {/* ==================== 3. SEARCH & STATUS FILTER ==================== */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Status Tabs */}
          <div className="flex items-center p-1 bg-zinc-100 dark:bg-zinc-800 rounded-2xl w-fit">
            <button
              onClick={() => setStatusFilter("ALL")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                statusFilter === "ALL"
                  ? "bg-white dark:bg-zinc-900 text-brand-orange shadow-xs font-black"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900"
              }`}
            >
              সকল ({metrics.totalOrders})
            </button>
            <button
              onClick={() => setStatusFilter("DELIVERED")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                statusFilter === "DELIVERED"
                  ? "bg-white dark:bg-zinc-900 text-emerald-600 shadow-xs font-black"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900"
              }`}
            >
              ডেলিভার্ড ({metrics.deliveredCount})
            </button>
            <button
              onClick={() => setStatusFilter("CANCELLED")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                statusFilter === "CANCELLED"
                  ? "bg-white dark:bg-zinc-900 text-rose-600 shadow-xs font-black"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900"
              }`}
            >
              ক্যানসেল ({metrics.cancelledCount})
            </button>
            <button
              onClick={() => setStatusFilter("PENDING")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                statusFilter === "PENDING"
                  ? "bg-white dark:bg-zinc-900 text-amber-600 shadow-xs font-black"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900"
              }`}
            >
              পেন্ডিং ({metrics.pendingCount})
            </button>
          </div>

          {/* Search Form */}
          <form onSubmit={handleSearch} className="relative flex-1 max-w-sm">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              placeholder="নাম, ফোন বা অর্ডার নম্বর..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-16 py-2 rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs font-medium focus:outline-none focus:border-brand-orange transition"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-xl bg-brand-orange text-white text-[10px] font-black hover:bg-orange-600 transition"
            >
              সার্চ
            </button>
          </form>
        </div>

        {/* ==================== 4. DELIVERIES LIST TABLE ==================== */}
        {loading ? (
          <div className="py-16 text-center text-xs font-bold text-zinc-400 flex flex-col items-center justify-center gap-2">
            <RefreshCw size={22} className="animate-spin text-brand-orange" />
            <span>ডেলিভারি হিসাব লোড হচ্ছে...</span>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="py-14 text-center text-xs font-medium text-zinc-500 bg-zinc-50 dark:bg-zinc-950/40 rounded-2xl border border-zinc-200/60 dark:border-zinc-800">
            {days === 1
              ? "আজকে এই স্ট্যাটাসের কোনো পার্সেল নেই।"
              : `বিগত ${days} দিনে এই স্ট্যাটাসের কোনো পার্সেল পাওয়া যায়নি।`}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-zinc-200/80 dark:border-zinc-800 text-zinc-400 uppercase text-[10px] font-black tracking-wider">
                  <th className="py-3 px-3">তারিখ</th>
                  <th className="py-3 px-3">অর্ডার / ট্র্যাকিং</th>
                  <th className="py-3 px-3">কাস্টমার ও মোবাইল</th>
                  <th className="py-3 px-3">ঠিকানা</th>
                  <th className="py-3 px-3">পণ্যের বিবরণ</th>
                  <th className="py-3 px-3 text-right">টাকা (COD)</th>
                  <th className="py-3 px-3 text-center">স্ট্যাটাস</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60 font-medium">
                {filteredOrders.map((ord) => {
                  const dateStr = ord.createdAt
                    ? new Date(ord.createdAt).toLocaleDateString("bn-BD", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })
                    : "N/A";

                  return (
                    <tr
                      key={ord.id}
                      className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40 transition"
                    >
                      <td className="py-3 px-3 text-zinc-600 dark:text-zinc-400 whitespace-nowrap font-bold">
                        {dateStr}
                      </td>

                      <td className="py-3 px-3 font-mono font-bold text-zinc-900 dark:text-white">
                        #{ord.orderNumber}
                      </td>

                      <td className="py-3 px-3">
                        <span className="font-extrabold text-zinc-900 dark:text-white block">
                          {ord.customerName}
                        </span>
                        <a
                          href={`tel:${ord.customerPhone}`}
                          className="text-[11px] font-bold text-brand-orange hover:underline inline-flex items-center gap-1 mt-0.5"
                        >
                          <Phone size={10} />
                          <span>{ord.customerPhone}</span>
                        </a>
                      </td>

                      <td className="py-3 px-3 text-zinc-600 dark:text-zinc-400 max-w-[200px]">
                        <div className="flex items-start gap-1">
                          <MapPin size={12} className="text-zinc-400 shrink-0 mt-0.5" />
                          <span className="truncate" title={ord.deliveryAddress}>
                            {ord.deliveryAddress}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-3 text-zinc-500 text-[11px] max-w-[160px]">
                        <span className="truncate block" title={ord.itemsSummary}>
                          {ord.itemsSummary}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-right font-black text-sm">
                        <span
                          className={
                            ord.type === "DELIVERED"
                              ? "text-emerald-600 dark:text-emerald-400"
                              : ord.type === "CANCELLED"
                              ? "text-rose-600 dark:text-rose-400"
                              : "text-amber-600 dark:text-amber-400"
                          }
                        >
                          ৳{ord.totalAmount.toLocaleString()}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        {ord.type === "DELIVERED" ? (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 inline-flex items-center gap-1">
                            <CheckCircle2 size={11} /> ডেলিভার্ড
                          </span>
                        ) : ord.type === "CANCELLED" ? (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 inline-flex items-center gap-1">
                            <XCircle size={11} /> ক্যানসেল / রিটার্ন
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 inline-flex items-center gap-1">
                            <Clock size={11} /> পেন্ডিং
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
