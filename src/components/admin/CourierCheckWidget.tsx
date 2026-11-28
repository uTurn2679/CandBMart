"use client";

import React, { useState, useEffect } from "react";
import {
  ShieldCheck,
  AlertTriangle,
  XCircle,
  RefreshCw,
  Truck,
  CheckCircle2,
  Phone,
  AlertOctagon,
  Building2,
  ShoppingBag,
} from "lucide-react";

export interface InternalOrderRecord {
  id: string;
  orderNumber: string;
  createdAt: string;
  totalAmount: number;
  orderStatus: string;
  paymentStatus: string;
  deliveryAddress?: string;
  itemsSummary: string;
  isReturn: boolean;
  isDelivered: boolean;
  isLongShipped: boolean;
  daysAgo: number;
  trackingNotes?: string;
}

export interface CourierCheckData {
  phone: string;
  riskLevel: "SAFE" | "MODERATE" | "HIGH_RISK" | "NEW" | "NORMAL";
  riskTitle: string;
  riskColor: "emerald" | "amber" | "rose" | "blue";
  recommendation: string;
  internalOrders?: InternalOrderRecord[];
  stats: {
    totalParcels: number;
    deliveredParcels: number;
    cancelledParcels: number;
    deliverySuccessRate: string;
    returnRate: string;
  };
  couriers: {
    steadfast: {
      checked: boolean;
      configured: boolean;
      totalParcels: number;
      deliveredParcels: number;
      cancelledParcels: number;
      error?: string;
    };
    internalStore: {
      ordersCount: number;
      deliveredCount: number;
      cancelledCount: number;
      pendingCount: number;
    };
  };
}

export default function CourierCheckWidget({
  phone,
  compact = false,
}: {
  phone: string;
  compact?: boolean;
}) {
  const [data, setData] = useState<CourierCheckData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [markingId, setMarkingId] = useState<string | null>(null);

  const checkCourierRecord = async () => {
    if (!phone) return;
    try {
      setLoading(true);
      setError("");
      const res = await fetch(`/api/admin/courier-check?phone=${encodeURIComponent(phone)}`);
      const json = await res.json();
      if (json.success) {
        setData(json);
      } else {
        setError(json.error || "কুরিয়ার তথ্য যাচাই করতে ব্যর্থ হয়েছে।");
      }
    } catch (e) {
      setError("সার্ভার ত্রুটি। আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsReturned = async (orderId: string, orderNumber: string) => {
    if (
      !confirm(
        `অর্ডার #${orderNumber} কি কাস্টমার রিসিভ করেনি?\n\nএটিকে 'ক্যানসেল / রিটার্ন' হিসেবে মার্ক করতে নিশ্চিত করুন। এর ফলে গ্রাহকের কুরিয়ার প্রোফাইলে রিটার্ন যোগ হবে।`
      )
    ) {
      return;
    }
    try {
      setMarkingId(orderId);
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderStatus: "CANCELLED",
          notes: "কাস্টমার পণ্য রিসিভ করেনি (ডেলিভারি ব্যর্থ / রিটার্ন)",
        }),
      });
      if (res.ok) {
        await checkCourierRecord();
      } else {
        alert("স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে।");
      }
    } catch {
      alert("সার্ভার ত্রুটি। আবার চেষ্টা করুন।");
    } finally {
      setMarkingId(null);
    }
  };

  useEffect(() => {
    checkCourierRecord();
  }, [phone]);

  if (loading) {
    return (
      <div className="p-3.5 bg-zinc-50 dark:bg-zinc-950/60 rounded-2xl border border-zinc-200/70 dark:border-zinc-800 flex items-center justify-between text-xs font-bold text-zinc-500">
        <div className="flex items-center gap-2">
          <RefreshCw size={14} className="animate-spin text-brand-orange" />
          <span>কুরিয়ার হিস্ট্রি ও ফ্রড চেক লোড হচ্ছে ({phone})...</span>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-3 bg-zinc-50 dark:bg-zinc-950/60 rounded-2xl border border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs">
        <span className="text-zinc-500 font-medium">{error || "কুরিয়ার রেকর্ড লোড হয়নি"}</span>
        <button
          onClick={checkCourierRecord}
          className="text-[11px] font-bold text-brand-orange hover:underline flex items-center gap-1"
        >
          <RefreshCw size={12} /> আবার চেষ্টা করুন
        </button>
      </div>
    );
  }

  const { riskLevel, riskTitle, riskColor, recommendation, stats, couriers } = data;

  // Badge Styling based on Risk Color
  const colorStyles = {
    emerald: {
      bg: "bg-emerald-50 dark:bg-emerald-950/40",
      border: "border-emerald-200 dark:border-emerald-900/60",
      text: "text-emerald-800 dark:text-emerald-300",
      badge: "bg-emerald-600 text-white",
      icon: <CheckCircle2 size={16} className="text-emerald-600" />,
    },
    amber: {
      bg: "bg-amber-50 dark:bg-amber-950/40",
      border: "border-amber-200 dark:border-amber-900/60",
      text: "text-amber-800 dark:text-amber-300",
      badge: "bg-amber-500 text-white",
      icon: <AlertTriangle size={16} className="text-amber-600" />,
    },
    rose: {
      bg: "bg-rose-50 dark:bg-rose-950/40",
      border: "border-rose-200 dark:border-rose-900/60",
      text: "text-rose-800 dark:text-rose-300",
      badge: "bg-rose-600 text-white",
      icon: <AlertOctagon size={16} className="text-rose-600" />,
    },
    blue: {
      bg: "bg-blue-50 dark:bg-blue-950/40",
      border: "border-blue-200 dark:border-blue-900/60",
      text: "text-blue-800 dark:text-blue-300",
      badge: "bg-blue-600 text-white",
      icon: <ShieldCheck size={16} className="text-blue-600" />,
    },
  }[riskColor];

  return (
    <div className={`p-4 rounded-2xl border ${colorStyles.bg} ${colorStyles.border} space-y-3 animate-in fade-in`}>
      {/* Header Row: Title & Refresh */}
      <div className="flex items-center justify-between gap-2 border-b pb-2.5 border-zinc-200/60 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          {colorStyles.icon}
          <div>
            <h4 className="text-xs font-black text-zinc-900 dark:text-white flex items-center gap-1.5">
              <span>কুরিয়ার ট্রাস্ট ও ডেলিভারি হিস্ট্রি</span>
            </h4>
            <span className="text-[10px] text-zinc-500 font-semibold">{data.phone}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full ${colorStyles.badge}`}>
            {riskTitle}
          </span>
          <button
            onClick={checkCourierRecord}
            className="p-1 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-zinc-600 transition"
            title="রিফ্রেশ"
          >
            <RefreshCw size={12} />
          </button>
        </div>
      </div>

      {/* 3 Stats Boxes: Total, Delivered from other shops, Returned from other shops */}
      <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
        
        {/* Total Parcels */}
        <div className="p-2.5 rounded-xl bg-white/90 dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800">
          <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 block uppercase">মোট কুরিয়ার পার্সেল</span>
          <span className="text-lg font-black text-zinc-900 dark:text-white mt-0.5 block">
            {stats.totalParcels} <span className="text-[10px] font-bold text-zinc-400">টি</span>
          </span>
          <span className="text-[9px] font-bold text-zinc-400">
            সর্বমোট পার্সেল
          </span>
        </div>

        {/* Delivered Parcels */}
        <div className="p-2.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
          <span className="text-[10px] font-extrabold text-emerald-700 dark:text-emerald-400 block uppercase">সফল ডেলিভারি রিসিভ</span>
          <span className="text-lg font-black text-emerald-600 dark:text-emerald-300 mt-0.5 block">
            {stats.deliveredParcels} <span className="text-[10px] font-bold text-emerald-700/70">টি</span>
          </span>
          <span className="text-[9px] font-black text-emerald-700 dark:text-emerald-400">
            {stats.deliverySuccessRate} সাকসেস রেট
          </span>
        </div>

        {/* Returned Parcels */}
        <div className="p-2.5 rounded-xl bg-rose-50/80 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800">
          <span className="text-[10px] font-extrabold text-rose-700 dark:text-rose-400 block uppercase">ক্যানসেল / রিটার্ন</span>
          <span className="text-lg font-black text-rose-600 dark:text-rose-400 mt-0.5 block">
            {stats.cancelledParcels} <span className="text-[10px] font-bold text-rose-700/70">টি</span>
          </span>
          <span className="text-[9px] font-black text-rose-700 dark:text-rose-400">
            {stats.returnRate} রিটার্ন রেট
          </span>
        </div>

      </div>

      {/* Recommendation & Fraud Decision */}
      <div className="p-2.5 rounded-xl bg-white/95 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 text-xs">
        <p className="font-extrabold text-zinc-800 dark:text-zinc-200 flex items-start gap-1.5">
          <span className="font-black text-brand-orange shrink-0">সিদ্ধান্ত:</span>
          <span>{recommendation}</span>
        </p>
      </div>

      {/* Internal Order & Parcel Return History Breakdown */}
      {data.internalOrders && data.internalOrders.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-zinc-200/80 dark:border-zinc-800">
          <div className="flex items-center justify-between">
            <h5 className="text-[11px] font-black text-zinc-900 dark:text-white flex items-center gap-1.5">
              <ShoppingBag size={13} className="text-brand-orange" />
              <span>এই নম্বরের অর্ডার ও পার্সেল হিস্ট্রি ({data.internalOrders.length} টি)</span>
            </h5>
            <span className="text-[10px] font-bold text-zinc-400">
              {stats.cancelledParcels > 0 ? (
                <span className="text-rose-600 font-extrabold">{stats.cancelledParcels} টি রিটার্ন রেকর্ড</span>
              ) : (
                "এখনো কোনো রিটার্ন নেই"
              )}
            </span>
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {data.internalOrders.map((ord) => {
              const dateStr = ord.createdAt
                ? new Date(ord.createdAt).toLocaleDateString("bn-BD", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })
                : "N/A";

              return (
                <div
                  key={ord.id}
                  className={`p-2.5 rounded-xl border text-xs transition ${
                    ord.isReturn
                      ? "bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/60"
                      : ord.isDelivered
                      ? "bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/60"
                      : ord.isLongShipped
                      ? "bg-amber-50/70 dark:bg-amber-950/30 border-amber-300 dark:border-amber-900/60"
                      : "bg-white/90 dark:bg-zinc-900 border-zinc-200/70 dark:border-zinc-800"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 font-bold text-zinc-900 dark:text-white">
                      <span className="text-[11px] font-black">#{ord.orderNumber}</span>
                      <span className="text-[10px] text-zinc-400 font-normal">({dateStr})</span>
                    </div>

                    {/* Status Badge */}
                    <div>
                      {ord.isReturn ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-600 text-white flex items-center gap-1">
                          <XCircle size={11} /> পণ্য গ্রহণ করেনি (রিটার্ন)
                        </span>
                      ) : ord.isDelivered ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-600 text-white flex items-center gap-1">
                          <CheckCircle2 size={11} /> সফল ডেলিভারি
                        </span>
                      ) : ord.isLongShipped ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500 text-white flex items-center gap-1">
                          <Truck size={11} /> কুরিয়ারে আছে ({ord.daysAgo} দিন পার)
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                          {ord.orderStatus}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Items and Amount */}
                  <div className="mt-1 text-[11px] text-zinc-600 dark:text-zinc-400 flex items-center justify-between">
                    <span className="truncate max-w-[240px] font-medium" title={ord.itemsSummary}>
                      {ord.itemsSummary}
                    </span>
                    <span className="font-black text-zinc-800 dark:text-zinc-200 shrink-0">
                      {(ord.totalAmount || 0).toLocaleString()} ৳
                    </span>
                  </div>

                  {/* Quick Action Button to Mark as Unreceived/Returned */}
                  {!ord.isReturn && !ord.isDelivered && (
                    <div className="mt-2 pt-1.5 border-t border-zinc-200/60 dark:border-zinc-800 flex items-center justify-between gap-2">
                      <span className="text-[10px] text-zinc-500 font-medium">
                        কাস্টমার যদি এই পার্সেল রিসিভ না করে থাকে:
                      </span>
                      <button
                        type="button"
                        onClick={() => handleMarkAsReturned(ord.id, ord.orderNumber)}
                        disabled={markingId === ord.id}
                        className="text-[10px] font-black px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white flex items-center gap-1 transition shadow-sm disabled:opacity-50 shrink-0"
                        title="এই অর্ডারটিকে রিটার্ন / বাতিল হিসেবে মার্ক করুন"
                      >
                        {markingId === ord.id ? (
                          <>
                            <RefreshCw size={10} className="animate-spin" />
                            <span>আপডেট হচ্ছে...</span>
                          </>
                        ) : (
                          <>
                            <XCircle size={10} />
                            <span>❌ পণ্য রিসিভ করেনি (রিটার্ন মার্ক করুন)</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
      {couriers.steadfast.error && (
        <div className="p-3 rounded-xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 space-y-1">
          <div className="flex items-center gap-1.5 font-black text-amber-800 dark:text-amber-300">
            <AlertTriangle size={14} className="text-amber-600 shrink-0" />
            <span>
              {couriers.steadfast.error === "INVALID_API_KEY"
                ? "Steadfast এ API Key অনুমোদন মেলেনি (401 Unauthorized)"
                : couriers.steadfast.error === "NO_API_KEY"
                ? "Steadfast API Key সেট করা নেই"
                : `Steadfast সার্ভার সংযোগ সতর্কতা (${couriers.steadfast.error})`}
            </span>
          </div>
          <p className="text-[11px] font-medium leading-relaxed">
            Star Tech ও অন্যান্য সব শপের রিয়েল-টাইম লাইভ কুরিয়ার ডাটা পেতে আপনার নিজস্ব Steadfast Merchant প্যানেল থেকে <strong>Api-Key</strong> ও <strong>Secret-Key</strong> অ্যাডমিন সেটিংস ট্যাবে সেভ করুন।
          </p>
        </div>
      )}

      {/* Detailed Couriers Breakdown */}
      {!compact && (
        <div className="space-y-1.5 pt-1 text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
          <div className="flex justify-between items-center py-0.5">
            <span className="flex items-center gap-1.5">
              <Truck size={12} className="text-brand-orange" />
              Steadfast কুরিয়ার রেকর্ড:
            </span>
            <span className="font-bold text-zinc-900 dark:text-white">
              {couriers.steadfast.totalParcels > 0 ? (
                `মোট ${couriers.steadfast.totalParcels} টি (ডেলিভারি: ${couriers.steadfast.deliveredParcels}, রিটার্ন: ${couriers.steadfast.cancelledParcels})`
              ) : couriers.steadfast.configured ? (
                "কোনো রেকর্ড নেই"
              ) : (
                "সেটিংস এ API Key প্রয়োজন"
              )}
            </span>
          </div>

          <div className="flex justify-between items-center py-0.5">
            <span className="flex items-center gap-1.5">
              <ShoppingBag size={12} className="text-blue-500" />
              গৃহকথন শপ হিস্ট্রি:
            </span>
            <span className="font-bold text-zinc-900 dark:text-white">
              মোট {couriers.internalStore.ordersCount} টি অর্ডার (ডেলিভারি: {couriers.internalStore.deliveredCount}, বাতিল: {couriers.internalStore.cancelledCount})
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
