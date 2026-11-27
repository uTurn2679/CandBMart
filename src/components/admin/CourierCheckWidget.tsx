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

export interface CourierCheckData {
  phone: string;
  riskLevel: "SAFE" | "MODERATE" | "HIGH_RISK" | "NEW";
  riskTitle: string;
  riskColor: "emerald" | "amber" | "rose" | "blue";
  recommendation: string;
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
          <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 block uppercase">অন্যান্য শপে মোট পার্সেল</span>
          <span className="text-lg font-black text-zinc-900 dark:text-white mt-0.5 block">
            {stats.totalParcels} <span className="text-[10px] font-bold text-zinc-400">টি</span>
          </span>
          <span className="text-[9px] font-bold text-zinc-400">
            সর্বমোট বুকিং
          </span>
        </div>

        {/* Delivered Parcels from other shops */}
        <div className="p-2.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
          <span className="text-[10px] font-extrabold text-emerald-700 dark:text-emerald-400 block uppercase">অন্য শপ থেকে রিসিভ</span>
          <span className="text-lg font-black text-emerald-600 dark:text-emerald-300 mt-0.5 block">
            {stats.deliveredParcels} <span className="text-[10px] font-bold text-emerald-700/70">টি</span>
          </span>
          <span className="text-[9px] font-black text-emerald-700 dark:text-emerald-400">
            {stats.deliverySuccessRate} ডেলিভারি সাকসেস
          </span>
        </div>

        {/* Returned Parcels from other shops */}
        <div className="p-2.5 rounded-xl bg-rose-50/80 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800">
          <span className="text-[10px] font-extrabold text-rose-700 dark:text-rose-400 block uppercase">অন্য শপ থেকে রিটার্ন</span>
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

      {/* Steadfast API Key Warning if Invalid or Unset */}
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
