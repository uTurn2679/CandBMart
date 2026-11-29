"use client";

import React, { useState, useEffect } from "react";
import {
  TrendingUp,
  DollarSign,
  ShoppingBag,
  Clock,
  CheckCircle2,
  XCircle,
  MapPin,
  Award,
  Target,
  RefreshCw,
  Download,
  FileSpreadsheet,
  Calendar,
  Settings2,
  PieChart,
  Users,
  Megaphone,
  Percent,
  Truck,
  Check,
  Briefcase,
  AlertCircle,
  UserCheck,
} from "lucide-react";

export type TimeSegmentKey = "daily" | "weekly" | "monthly" | "yearly";

export interface SegmentChartItem {
  label: string;
  count?: number;
  amount?: number;
  percent: number;
  color: string;
}

export interface SegmentData {
  key: TimeSegmentKey;
  label: string;
  periodDescription: string;
  ordersCount: number;
  deliveredCount: number;
  returnedCount: number;
  pendingCount: number;
  deliverySuccessRate: string;
  returnRate: string;
  grossRevenue: number;
  cogs: number;
  deliveryExpense: number;
  returnLoss: number;
  courierAndReturnLoss: number;
  marketingCost: number;
  employeeFees: number;
  otherCost: number;
  totalCost: number;
  netProfit: number;
  profitMargin: string;
  isProfit: boolean;
  orderPipelineChart: SegmentChartItem[];
  costBreakdownChart: SegmentChartItem[];
  financialRatioChart: SegmentChartItem[];
}

export interface ExpenseSettings {
  marketingCostMonthly: number;
  employeeFeesMonthly: number;
  otherCostsMonthly: number;
  defaultBuyingCostPercent: number;
  returnLossPerOrder: number;
}

export interface AnalyticsData {
  settings: ExpenseSettings;
  segments: {
    daily: SegmentData;
    weekly: SegmentData;
    monthly: SegmentData;
    yearly: SegmentData;
  };
  topPerforming: {
    topProducts: Array<{ id: string; name: string; image: string; quantity: number; revenue: number }>;
    topCategories: Array<{ name: string; count: number; revenue: number }>;
    topDistricts: Array<{ name: string; count: number; percent: number }>;
    zones: {
      insideDhakaCount: number;
      outsideDhakaCount: number;
      insideDhakaPercent: number;
      outsideDhakaPercent: number;
    };
  };
  conversionFunnel: {
    visitorsCount: number;
    addToCartCount: number;
    ordersCount: number;
    cartConversionRate: string;
    checkoutConversionRate: string;
    overallConversionRate: string;
  };
}

// Reusable Pure SVG Donut / Pie Chart Component
function SvgDonutChart({
  items,
  centerTitle,
  centerSubtitle,
  valuePrefix = "",
  valueSuffix = "",
}: {
  items: SegmentChartItem[];
  centerTitle: string;
  centerSubtitle: string;
  valuePrefix?: string;
  valueSuffix?: string;
}) {
  const radius = 42;
  const strokeWidth = 18;
  const circumference = 2 * Math.PI * radius;

  // Total percentage check
  const totalValue = items.reduce((acc, item) => acc + (item.amount ?? item.count ?? 0), 0);

  let accumulatedPercent = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6 bg-white p-5 rounded-3xl border border-zinc-200 shadow-xs">
      {/* SVG Donut Circle */}
      <div className="relative shrink-0 w-36 h-36 flex items-center justify-center">
        <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
          {/* Base Empty Circle */}
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-zinc-100 dark:text-zinc-800"
          />
          {totalValue > 0 &&
            items.map((item, idx) => {
              if (item.percent <= 0) return null;
              const dash = (item.percent / 100) * circumference;
              const offset = -((accumulatedPercent / 100) * circumference);
              accumulatedPercent += item.percent;

              return (
                <circle
                  key={idx}
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke={item.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${dash} ${circumference}`}
                  strokeDashoffset={offset}
                  strokeLinecap="round"
                  className="transition-all duration-500 hover:opacity-80"
                />
              );
            })}
        </svg>

        {/* Center Text inside Donut Hole */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-1">
          <span className="text-xs font-black text-zinc-900 leading-tight">
            {centerTitle}
          </span>
          <span className="text-[10px] text-zinc-500 font-semibold leading-tight mt-0.5">
            {centerSubtitle}
          </span>
        </div>
      </div>

      {/* Legend & Breakdown List */}
      <div className="flex-1 w-full space-y-2.5">
        {items.map((item, idx) => {
          const rawVal = item.amount ?? item.count ?? 0;
          return (
            <div key={idx} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 shadow-xs"
                  style={{ backgroundColor: item.color }}
                />
                <span className="font-semibold text-zinc-800 truncate">
                  {item.label}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-bold text-zinc-900">
                  {valuePrefix}
                  {rawVal.toLocaleString()}
                  {valueSuffix}
                </span>
                <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-zinc-100 text-zinc-600">
                  {item.percent}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface AnalyticsDashboardProps {
  onOpenModerators?: () => void;
  onOpenSteadfast?: () => void;
}

export default function AnalyticsDashboard({ onOpenModerators, onOpenSteadfast }: AnalyticsDashboardProps = {}) {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [downloadingExcel, setDownloadingExcel] = useState(false);

  // Timeframe Segment: Daily, Weekly, Monthly, Yearly
  const [activeSegment, setActiveSegment] = useState<TimeSegmentKey>("daily");

  // Expense Settings Modal State
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSuccess, setSettingsSuccess] = useState("");
  const [marketingInput, setMarketingInput] = useState("5000");
  const [employeeInput, setEmployeeInput] = useState("15000");
  const [otherCostInput, setOtherCostInput] = useState("3000");
  const [cogsPercentInput, setCogsPercentInput] = useState("60");
  const [returnLossInput, setReturnLossInput] = useState("120");

  const [syncingSteadfast, setSyncingSteadfast] = useState(false);
  const [syncToast, setSyncToast] = useState("");

  const handleSyncSteadfast = async () => {
    try {
      setSyncingSteadfast(true);
      setSyncToast("Steadfast কুরিয়ার থেকে সর্বশেষ ডেলিভারি ও রিটার্ন ডাটা সিঙ্ক হচ্ছে...");
      const res = await fetch("/api/admin/steadfast/sync-customers", { method: "POST" });
      const json = await res.json();
      if (json.success) {
        setSyncToast("Steadfast এর ডেলিভারি ও রিটার্ন তথ্য সফলভাবে সিঙ্ক হয়েছে! হিসাব আপডেট হচ্ছে...");
        await fetchAnalytics();
        setTimeout(() => setSyncToast(""), 4000);
      } else {
        alert(json.message || "Steadfast সিঙ্ক করতে সমস্যা হয়েছে।");
        setSyncToast("");
      }
    } catch (e) {
      console.error("Steadfast sync error:", e);
      setSyncToast("");
    } finally {
      setSyncingSteadfast(false);
    }
  };

  const fetchAnalytics = async () => {
    try {
      setRefreshing(true);
      const res = await fetch("/api/admin/analytics");
      const json = await res.json();
      if (json.success) {
        setData(json);
        if (json.settings) {
          setMarketingInput(String(json.settings.marketingCostMonthly || 5000));
          setEmployeeInput(String(json.settings.employeeFeesMonthly || 15000));
          setOtherCostInput(String(json.settings.otherCostsMonthly || 3000));
          setCogsPercentInput(String(json.settings.defaultBuyingCostPercent || 60));
          setReturnLossInput(String(json.settings.returnLossPerOrder || 120));
        }
      }
    } catch (e) {
      console.error("Failed to load analytics:", e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const handleDownloadExcel = async () => {
    try {
      setDownloadingExcel(true);
      const res = await fetch("/api/admin/analytics/export");
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `grihokathon_sales_report_${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (e) {
      alert("এক্সেল ফাইল ডাউনলোড করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setDownloadingExcel(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingSettings(true);
      setSettingsSuccess("");
      const res = await fetch("/api/admin/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          marketingCostMonthly: parseFloat(marketingInput) || 0,
          employeeFeesMonthly: parseFloat(employeeInput) || 0,
          otherCostsMonthly: parseFloat(otherCostInput) || 0,
          defaultBuyingCostPercent: parseFloat(cogsPercentInput) || 60,
          returnLossPerOrder: parseFloat(returnLossInput) || 120,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setSettingsSuccess("খরচ ও বাজেটের তথ্য সফলভাবে আপডেট হয়েছে!");
        setTimeout(() => {
          setSettingsSuccess("");
          setShowSettingsModal(false);
        }, 1200);
        await fetchAnalytics();
      } else {
        alert(json.error || "সেভ করতে সমস্যা হয়েছে");
      }
    } catch (err) {
      alert("সার্ভার সমস্যা। আবার চেষ্টা করুন।");
    } finally {
      setSavingSettings(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="flex flex-col items-center justify-center p-16 text-zinc-400 gap-3">
        <RefreshCw size={28} className="animate-spin text-brand-orange" />
        <span className="text-xs font-bold">অ্যানালিটিক্স ও সেলস হিসাব লোড হচ্ছে...</span>
      </div>
    );
  }

  const currentSegment = data?.segments?.[activeSegment] || {
    key: activeSegment,
    label: "দৈনিক",
    periodDescription: "হিসাব",
    ordersCount: 0,
    deliveredCount: 0,
    returnedCount: 0,
    pendingCount: 0,
    deliverySuccessRate: "0.0",
    returnRate: "0.0",
    grossRevenue: 0,
    cogs: 0,
    deliveryExpense: 0,
    returnLoss: 0,
    courierAndReturnLoss: 0,
    marketingCost: 0,
    employeeFees: 0,
    otherCost: 0,
    totalCost: 0,
    netProfit: 0,
    profitMargin: "0.0",
    isProfit: true,
    orderPipelineChart: [],
    costBreakdownChart: [],
    financialRatioChart: [],
  };

  const topProducts = data?.topPerforming?.topProducts || [];
  const topDistricts = data?.topPerforming?.topDistricts || [];
  const conversionFunnel = data?.conversionFunnel || {
    visitorsCount: 0,
    addToCartCount: 0,
    ordersCount: 0,
    overallConversionRate: "0.0",
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      
      {/* ========================================================================= */}
      {/* TOP HEADER & ACTION BAR */}
      {/* ========================================================================= */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-zinc-900 p-5 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-xs">
        <div>
          <h2 className="text-base font-black text-zinc-900 dark:text-white flex items-center gap-2">
            <TrendingUp size={20} className="text-brand-orange" />
            <span>অ্যানালিটিক্স, ব্যয় ও আসল লাভ ট্র্যাকিং</span>
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5 font-medium">
            প্রতিদিনের অর্ডার, Steadfast ডেলিভারি ও রিটার্ন, মার্কেটিং ও কর্মী বেতন সমন্বয় করে আসল লাভ হিসাব
          </p>
          {syncToast && (
            <p className="text-xs font-bold text-orange-600 bg-orange-50 px-3 py-1 rounded-xl border border-orange-200 mt-2 inline-flex items-center gap-1.5 animate-in fade-in">
              <RefreshCw size={12} className={syncingSteadfast ? "animate-spin" : ""} />
              <span>{syncToast}</span>
            </p>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          {/* Moderator Track Quick Link */}
          {onOpenModerators && (
            <button
              onClick={onOpenModerators}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-orange-50 hover:bg-orange-100 dark:bg-orange-950/40 dark:hover:bg-orange-900/50 text-brand-orange border border-orange-200/80 dark:border-orange-900/60 text-xs font-black transition cursor-pointer shadow-xs"
              title="মডারেটরদের কাজের হিসাব, সাকসেস/আনসাকসেসফুল ট্র্যাকিং"
            >
              <UserCheck size={14} className="text-brand-orange" />
              <span>মডারেটর ট্র্যাকিং (Moderator Track)</span>
            </button>
          )}

          {/* Steadfast Deliveries Ledger Button */}
          {onOpenSteadfast && (
            <button
              onClick={onOpenSteadfast}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-orange-50 hover:bg-orange-100 dark:bg-orange-950/40 dark:hover:bg-orange-900/50 text-brand-orange border border-orange-200/80 dark:border-orange-900/60 text-xs font-black transition cursor-pointer shadow-xs"
              title="Steadfast কুরিয়ার ডেলিভারি ও লেনদেনের সম্পূর্ণ হিসাব দেখুন"
            >
              <Truck size={14} className="text-brand-orange" />
              <span>স্টেডফাস্ট ডেলিভারি হিসাব (Steadfast Ledger)</span>
            </button>
          )}

          {/* Steadfast Live Sync Button */}
          <button
            onClick={handleSyncSteadfast}
            disabled={syncingSteadfast}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-brand-orange hover:bg-orange-600 text-white text-xs font-black transition shadow-sm disabled:opacity-50 cursor-pointer"
            title="Steadfast কুরিয়ার থেকে সর্বশেষ ডেলিভারি ও রিটার্ন ডাটা সিঙ্ক করে লাভ-ক্ষতি হিসাব করুন"
          >
            <RefreshCw size={13} className={syncingSteadfast ? "animate-spin" : ""} />
            <span>{syncingSteadfast ? "Steadfast সিঙ্ক হচ্ছে..." : "Steadfast লাইভ সিঙ্ক"}</span>
          </button>

          {/* Configure Operating Expenses Button */}
          <button
            onClick={() => setShowSettingsModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-bold transition cursor-pointer"
            title="মার্কেটিং ও কর্মী বেতন বাজেট সেটিংস"
          >
            <Settings2 size={14} className="text-brand-orange" />
            <span>খরচ ও বাজেট সেটিংস</span>
          </button>

          {/* Download Excel Sheet Button */}
          <button
            onClick={handleDownloadExcel}
            disabled={downloadingExcel}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2.5 rounded-2xl text-xs font-extrabold transition shadow-md shadow-emerald-600/20 disabled:opacity-50 cursor-pointer"
          >
            <FileSpreadsheet size={14} />
            <span>{downloadingExcel ? "ডাউনলোড..." : "এক্সেল শিট"}</span>
            <Download size={12} />
          </button>

          {/* Refresh */}
          <button
            onClick={fetchAnalytics}
            disabled={refreshing}
            className="p-2.5 rounded-2xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 transition cursor-pointer"
            title="রিফ্রেশ"
          >
            <RefreshCw size={14} className={refreshing ? "animate-spin text-brand-orange" : ""} />
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 1. TIMEFRAME SEGMENTATION SWITCHER (DAILY, WEEKLY, MONTHLY, YEARLY) */}
      {/* ========================================================================= */}
      <div className="bg-zinc-100 dark:bg-zinc-900/90 p-1.5 rounded-2xl flex flex-wrap gap-1.5 border border-zinc-200/70 dark:border-zinc-800">
        {(
          [
            { key: "daily", label: "দৈনিক (Daily)", desc: "আজকের সার্বিক হিসাব" },
            { key: "weekly", label: "সাপ্তাহিক (Weekly)", desc: "বিগত ৭ দিনের হিসাব" },
            { key: "monthly", label: "মাসিক (Monthly)", desc: "চলতি মাসের হিসাব" },
            { key: "yearly", label: "বাৎসরিক (Yearly)", desc: "চলতি বছরের হিসাব" },
          ] as const
        ).map((tab) => {
          const isActive = activeSegment === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveSegment(tab.key)}
              className={`flex-1 min-w-[130px] py-2.5 px-3 rounded-xl text-xs font-extrabold transition-all flex flex-col items-center justify-center text-center ${
                isActive
                  ? "bg-white dark:bg-zinc-800 text-brand-orange shadow-sm border border-zinc-200/50 dark:border-zinc-700 scale-[1.01]"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Calendar size={13} className={isActive ? "text-brand-orange" : "text-zinc-400"} />
                {tab.label}
              </span>
              <span className="text-[10px] opacity-70 font-normal mt-0.5">{tab.desc}</span>
            </button>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* 2. ORDER PIPELINE COUNTERS (কয়টা অর্ডার, কয়টা ডেলিভারি, কয়টা রিটার্ন) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        
        {/* Total Orders Placed */}
        <div className="bg-white border border-zinc-200 rounded-3xl p-4 sm:p-5 shadow-xs">
          <p className="text-[10px] sm:text-[11px] font-bold text-zinc-600 uppercase tracking-wider flex items-center gap-1">
            <ShoppingBag size={12} className="text-blue-500" />
            <span>মোট অর্ডার ({currentSegment.label})</span>
          </p>
          <h3 className="text-2xl sm:text-3xl font-black text-zinc-900 mt-1">
            {currentSegment.ordersCount} <span className="text-xs font-bold text-zinc-500">টি</span>
          </h3>
          <p className="text-[10px] sm:text-[11px] font-semibold text-blue-600 mt-1">
            বিক্রি: ৳{currentSegment.grossRevenue.toLocaleString()}
          </p>
        </div>

        {/* Delivered Orders */}
        <div className="bg-white border border-zinc-200 rounded-3xl p-4 sm:p-5 shadow-xs">
          <p className="text-[10px] sm:text-[11px] font-bold text-zinc-600 uppercase tracking-wider flex items-center gap-1">
            <CheckCircle2 size={12} className="text-emerald-500" />
            <span>সফল ডেলিভারি</span>
          </p>
          <h3 className="text-2xl sm:text-3xl font-black text-emerald-600 mt-1">
            {currentSegment.deliveredCount} <span className="text-xs font-bold text-zinc-500">টি</span>
          </h3>
          <p className="text-[10px] sm:text-[11px] font-semibold text-emerald-600 mt-1">
            {currentSegment.deliverySuccessRate}% ডেলিভারি সাকসেস
          </p>
        </div>

        {/* Returned / Cancelled Orders */}
        <div className="bg-white border border-zinc-200 rounded-3xl p-4 sm:p-5 shadow-xs">
          <p className="text-[10px] sm:text-[11px] font-bold text-zinc-600 uppercase tracking-wider flex items-center gap-1">
            <XCircle size={12} className="text-rose-500" />
            <span>রিটার্ন ও ক্যানসেল</span>
          </p>
          <h3 className="text-2xl sm:text-3xl font-black text-rose-500 mt-1">
            {currentSegment.returnedCount} <span className="text-xs font-bold text-zinc-500">টি</span>
          </h3>
          <p className="text-[10px] sm:text-[11px] font-semibold text-rose-500 mt-1">
            {currentSegment.returnRate}% রিটার্ন রেট (ক্ষতি: ৳{currentSegment.returnLoss})
          </p>
        </div>

        {/* Pending / In-Transit Orders */}
        <div className="bg-white border border-zinc-200 rounded-3xl p-4 sm:p-5 shadow-xs">
          <p className="text-[10px] sm:text-[11px] font-bold text-zinc-600 uppercase tracking-wider flex items-center gap-1">
            <Clock size={12} className="text-amber-500" />
            <span>পেন্ডিং ও প্রসেসিং</span>
          </p>
          <h3 className="text-2xl sm:text-3xl font-black text-amber-500 mt-1">
            {currentSegment.pendingCount} <span className="text-xs font-bold text-zinc-500">টি</span>
          </h3>
          <p className="text-[10px] sm:text-[11px] font-semibold text-zinc-600 mt-1">
            কুরিয়ার ডেলিভারিতে আছে
          </p>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* 3. COST TRACKING & NET PROFIT HERO CARD (WHITE BACKGROUND & CLEAN COLORS) */}
      {/* ========================================================================= */}
      <div className="bg-white text-zinc-900 rounded-3xl p-6 sm:p-7 shadow-sm border border-zinc-200 space-y-6">
        
        {/* Top Header Row: Revenue, Total Cost, Net Profit */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 pb-6 border-b border-zinc-200">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-black uppercase tracking-widest text-zinc-500">
                {currentSegment.label} আসল নিট লাভ (ACTUAL NET PROFIT)
              </span>
              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-zinc-100 text-zinc-700 border border-zinc-200 font-bold">
                {currentSegment.periodDescription}
              </span>
              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold flex items-center gap-1">
                <CheckCircle2 size={11} className="text-emerald-600" /> Steadfast ডেলিভারি ও রিটার্ন ডাটা সমন্বয়কৃত
              </span>
            </div>
            
            <div className="flex items-baseline gap-3 mt-2">
              <h3 className={`text-4xl sm:text-5xl font-black tracking-tight ${
                currentSegment.isProfit ? "text-emerald-600" : "text-rose-600"
              }`}>
                {currentSegment.isProfit ? "৳" : "-৳"}
                {Math.abs(currentSegment.netProfit).toLocaleString()}
              </h3>
              <span className={`text-xs font-black px-3 py-1 rounded-full border ${
                currentSegment.isProfit
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-rose-50 text-rose-700 border-rose-200"
              }`}>
                {currentSegment.profitMargin}% প্রফিট মার্জিন
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 self-stretch lg:self-auto">
            <button
              onClick={() => setShowSettingsModal(true)}
              className="flex-1 lg:flex-initial flex items-center justify-center gap-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 px-4 py-2.5 rounded-2xl text-xs font-bold transition border border-zinc-300 shadow-xs cursor-pointer"
            >
              <Settings2 size={13} className="text-brand-orange" />
              <span>বাজেট আপডেট করুন</span>
            </button>
          </div>
        </div>

        {/* Direct Input Section for Employee Salary & Marketing Cost */}
        <div className="bg-zinc-50 p-4 sm:p-5 rounded-2xl border border-zinc-200">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-3">
            <div>
              <h4 className="text-xs font-black text-zinc-900 flex items-center gap-1.5 uppercase">
                <DollarSign size={14} className="text-brand-orange" />
                <span>কর্মী বেতন ও মার্কেটিং খরচ ইনপুট করুন (Employee Salary & Marketing Inputs)</span>
              </h4>
              <p className="text-[11px] text-zinc-600 font-medium">
                এখানে মাসিক বাজেট লিখুন — বর্তমান {currentSegment.label} অনুযায়ী হিসাব নিজে থেকেই আপডেট হবে।
              </p>
            </div>
            {settingsSuccess && (
              <span className="text-xs font-bold text-emerald-700 flex items-center gap-1 bg-emerald-100 px-2.5 py-1 rounded-lg border border-emerald-300 animate-in fade-in">
                <Check size={12} /> {settingsSuccess}
              </span>
            )}
          </div>

          <form onSubmit={handleSaveSettings} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
            {/* Employee Salary Input */}
            <div>
              <label className="text-[11px] font-black text-zinc-900 block mb-1">
                কর্মী বেতন (Employee Salary)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-xs font-bold text-blue-500">৳</span>
                <input
                  type="number"
                  value={employeeInput}
                  onChange={(e) => setEmployeeInput(e.target.value)}
                  placeholder="যেমন: 15000"
                  className="w-full pl-7 pr-3 py-2 text-xs font-bold bg-white border border-zinc-300 rounded-xl text-zinc-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <span className="text-[10px] text-blue-700 font-bold mt-0.5 block">
                {currentSegment.label} ব্যয়: ৳{currentSegment.employeeFees.toLocaleString()}
              </span>
            </div>

            {/* Marketing Cost Input */}
            <div>
              <label className="text-[11px] font-black text-zinc-900 block mb-1">
                মার্কেটিং খরচ (Marketing Cost)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-xs font-bold text-purple-500">৳</span>
                <input
                  type="number"
                  value={marketingInput}
                  onChange={(e) => setMarketingInput(e.target.value)}
                  placeholder="যেমন: 5000"
                  className="w-full pl-7 pr-3 py-2 text-xs font-bold bg-white border border-zinc-300 rounded-xl text-zinc-900 focus:outline-hidden focus:ring-2 focus:ring-purple-500"
                />
              </div>
              <span className="text-[10px] text-purple-700 font-bold mt-0.5 block">
                {currentSegment.label} ব্যয়: ৳{currentSegment.marketingCost.toLocaleString()}
              </span>
            </div>

            {/* Other Costs Input */}
            <div>
              <label className="text-[11px] font-black text-zinc-900 block mb-1">
                অন্যান্য খরচ (Other Cost)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-xs font-bold text-zinc-500">৳</span>
                <input
                  type="number"
                  value={otherCostInput}
                  onChange={(e) => setOtherCostInput(e.target.value)}
                  placeholder="যেমন: 3000"
                  className="w-full pl-7 pr-3 py-2 text-xs font-bold bg-white border border-zinc-300 rounded-xl text-zinc-900 focus:outline-hidden focus:ring-2 focus:ring-zinc-500"
                />
              </div>
              <span className="text-[10px] text-zinc-600 font-bold mt-0.5 block">
                {currentSegment.label} ব্যয়: ৳{currentSegment.otherCost.toLocaleString()}
              </span>
            </div>

            {/* Save Button */}
            <div>
              <button
                type="submit"
                disabled={savingSettings}
                className="w-full py-2.5 px-4 rounded-xl bg-brand-orange hover:bg-orange-600 text-white font-extrabold text-xs transition shadow-sm disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check size={14} />
                <span>{savingSettings ? "সেভ হচ্ছে..." : "খরচ সেভ করুন"}</span>
              </button>
              <span className="text-[10px] text-zinc-500 font-medium mt-0.5 block text-center">
                ক্লিক করলেই রিয়েল-টাইমে আপডেট হবে
              </span>
            </div>
          </form>
        </div>

        {/* Financial Ledger Breakdown 6 Boxes (White Background, Black Text, Colored Values) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 pt-1 text-xs">
          
          {/* Gross Revenue (+) */}
          <div
            onClick={onOpenSteadfast}
            className={`p-3.5 rounded-2xl bg-white border border-zinc-200 shadow-xs hover:border-emerald-300 transition ${
              onOpenSteadfast ? "cursor-pointer hover:shadow-md" : ""
            }`}
          >
            <span className="text-zinc-900 block text-[11px] font-black uppercase flex items-center justify-between">
              <span className="flex items-center gap-1">
                <DollarSign size={13} className="text-emerald-600" />
                সফল ডেলিভারি বিক্রি (+)
              </span>
              {onOpenSteadfast && (
                <span className="text-[9px] font-black text-brand-orange hover:underline">খতিয়ান &rarr;</span>
              )}
            </span>
            <span className="text-lg font-black text-emerald-600 mt-1 block">
              ৳{currentSegment.grossRevenue.toLocaleString()}
            </span>
            <span className="text-[10px] text-zinc-500 font-semibold block mt-0.5">
              Steadfast ডেলিভারি কালেকশন
            </span>
          </div>

          {/* COGS (-) */}
          <div className="p-3.5 rounded-2xl bg-white border border-zinc-200 shadow-xs hover:border-amber-300 transition">
            <span className="text-zinc-900 block text-[11px] font-black uppercase flex items-center gap-1">
              <ShoppingBag size={13} className="text-amber-600" />
              ডেলিভারি পণ্যের ক্রয়মূল্য (-)
            </span>
            <span className="text-lg font-black text-amber-600 mt-1 block">
              -৳{currentSegment.cogs.toLocaleString()}
            </span>
            <span className="text-[10px] text-zinc-500 font-semibold block mt-0.5">
              বিক্রিত পণ্যের ক্রয়মূল্য
            </span>
          </div>

          {/* Marketing Cost (-) */}
          <div className="p-3.5 rounded-2xl bg-white border border-zinc-200 shadow-xs hover:border-purple-300 transition">
            <span className="text-zinc-900 block text-[11px] font-black uppercase flex items-center gap-1">
              <Megaphone size={13} className="text-purple-600" />
              মার্কেটিং ব্যয় (-)
            </span>
            <span className="text-lg font-black text-purple-600 mt-1 block">
              -৳{currentSegment.marketingCost.toLocaleString()}
            </span>
            <span className="text-[10px] text-zinc-500 font-semibold block mt-0.5">
              বুস্টিং ও বিজ্ঞাপন
            </span>
          </div>

          {/* Employee Salary / Staff Pay (-) */}
          <div className="p-3.5 rounded-2xl bg-white border border-zinc-200 shadow-xs hover:border-blue-300 transition">
            <span className="text-zinc-900 block text-[11px] font-black uppercase flex items-center gap-1">
              <Users size={13} className="text-blue-600" />
              কর্মী বেতন ও ফি (-)
            </span>
            <span className="text-lg font-black text-blue-600 mt-1 block">
              -৳{currentSegment.employeeFees.toLocaleString()}
            </span>
            <span className="text-[10px] text-zinc-500 font-semibold block mt-0.5">
              সকল কর্মচারীর বেতন
            </span>
          </div>

          {/* Other Costs (-) */}
          <div className="p-3.5 rounded-2xl bg-white border border-zinc-200 shadow-xs hover:border-zinc-300 transition">
            <span className="text-zinc-900 block text-[11px] font-black uppercase flex items-center gap-1">
              <Briefcase size={13} className="text-zinc-600" />
              অন্যান্য খরচ (-)
            </span>
            <span className="text-lg font-black text-zinc-700 mt-1 block">
              -৳{currentSegment.otherCost.toLocaleString()}
            </span>
            <span className="text-[10px] text-zinc-500 font-semibold block mt-0.5">
              প্যাকেজিং, বিদ্যুৎ ও অফিস
            </span>
          </div>

          {/* Courier & Return Loss (-) */}
          <div className="p-3.5 rounded-2xl bg-white border border-zinc-200 shadow-xs hover:border-rose-300 transition">
            <span className="text-zinc-900 block text-[11px] font-black uppercase flex items-center gap-1">
              <Truck size={13} className="text-rose-600" />
              কুরিয়ার রিটার্ন ক্ষতি (-)
            </span>
            <span className="text-lg font-black text-rose-600 mt-1 block">
              -৳{currentSegment.courierAndReturnLoss.toLocaleString()}
            </span>
            <span className="text-[10px] text-zinc-500 font-semibold block mt-0.5">
              Steadfast রিটার্ন পার্সেল ক্ষতি
            </span>
          </div>

        </div>

        {/* Cost Summary Banner */}
        <div className="pt-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-xs border-t border-zinc-200">
          <span className="text-zinc-700 font-bold">
            {currentSegment.label} সর্বমোট পরিচালন ব্যয় (Total Operating Cost):
          </span>
          <span className="text-base font-black text-rose-600">
            ৳{currentSegment.totalCost.toLocaleString()}
          </span>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* 4. TOP PRODUCTS & ORDER LOCATIONS (DISTRICTS) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Top Selling Products */}
        <div className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-5 shadow-xs space-y-4">
          <div className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-800 pb-3">
            <h4 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <Award size={14} className="text-amber-500" />
              <span>শীর্ষ বিক্রিত পণ্য (Top Selling Products)</span>
            </h4>
            <span className="text-[10px] text-zinc-400 font-semibold">পরিমাণ ও আয়</span>
          </div>

          {topProducts.length === 0 ? (
            <p className="text-xs text-zinc-400 py-6 text-center">এখনও কোনো অর্ডার তথ্য পাওয়া যায়নি।</p>
          ) : (
            <div className="space-y-3">
              {topProducts.map((p, idx) => (
                <div key={idx} className="flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-5 text-[11px] font-black text-zinc-400 text-center">#{idx + 1}</span>
                    <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 overflow-hidden shrink-0 flex items-center justify-center border border-zinc-200/50 dark:border-zinc-700">
                      {p.image ? (
                        <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                      ) : (
                        <ShoppingBag size={14} className="text-zinc-400" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-zinc-900 dark:text-white truncate">{p.name}</p>
                      <p className="text-[10px] text-zinc-400">{p.quantity} বার অর্ডার করা হয়েছে</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-black text-brand-orange">৳{p.revenue.toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Locations & Conversion Funnel */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Top Districts */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-5 shadow-xs space-y-3">
            <div className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-800 pb-2">
              <h4 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                <MapPin size={14} className="text-rose-500" />
                <span>শীর্ষ অর্ডার এলাকা (Top Locations)</span>
              </h4>
              <span className="text-[10px] text-zinc-400 font-semibold">অর্ডার অনুপাত</span>
            </div>

            <div className="space-y-2 text-xs">
              {topDistricts.length === 0 ? (
                <p className="text-xs text-zinc-400 py-3 text-center">লোকেশন ডাটা উপলব্ধ নয়।</p>
              ) : (
                topDistricts.map((d, idx) => (
                  <div key={idx} className="flex justify-between items-center py-1">
                    <span className="font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-brand-orange" />
                      {d.name}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-zinc-900 dark:text-white">{d.count} টি</span>
                      <span className="text-[10px] font-black text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded">
                        {d.percent}%
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Simple Conversion Funnel */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-5 shadow-xs space-y-3">
            <div className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-800 pb-2">
              <h4 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                <Target size={14} className="text-purple-500" />
                <span>কনভার্সন ফানেল (Conversion)</span>
              </h4>
              <span className="text-[10px] font-extrabold text-purple-600 dark:text-purple-400">
                {conversionFunnel.overallConversionRate}% সাকসেস
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2 rounded-xl bg-zinc-50 dark:bg-zinc-950">
                <span className="text-[10px] text-zinc-400 font-bold block">ভিজিটর</span>
                <span className="font-black text-zinc-900 dark:text-white">{conversionFunnel.visitorsCount}</span>
              </div>
              <div className="p-2 rounded-xl bg-zinc-50 dark:bg-zinc-950">
                <span className="text-[10px] text-zinc-400 font-bold block">কার্টে যোগ</span>
                <span className="font-black text-amber-600">{conversionFunnel.addToCartCount}</span>
              </div>
              <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40">
                <span className="text-[10px] text-emerald-600 font-bold block">অর্ডার</span>
                <span className="font-black text-emerald-700 dark:text-emerald-300">{conversionFunnel.ordersCount}</span>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* ========================================================================= */}
      {/* 5. VISUAL PIE CHARTS REPRESENTATION ("সব পাই চার্ট দিয়ে রিপ্রেজেন্ট করো") */}
      {/* ========================================================================= */}
      <div className="space-y-4 pt-2">
        <div className="flex items-center gap-2">
          <PieChart size={18} className="text-brand-orange" />
          <h3 className="text-sm font-black text-zinc-900 dark:text-white uppercase tracking-wider">
            {currentSegment.label} ভিজ্যুয়াল পাই চার্ট অ্যানালিটিক্স (Pie Chart Analytics)
          </h3>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          
          {/* Pie Chart 1: Order Pipeline (Delivered vs Pending vs Returned) */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-zinc-500 uppercase flex items-center gap-1.5">
              <CheckCircle2 size={13} className="text-emerald-500" />
              <span>১. অর্ডার স্ট্যাটাস ও ডেলিভারি পাই চার্ট</span>
            </h4>
            <SvgDonutChart
              items={currentSegment.orderPipelineChart}
              centerTitle={`${currentSegment.ordersCount}`}
              centerSubtitle="মোট অর্ডার"
              valueSuffix=" টি"
            />
          </div>

          {/* Pie Chart 2: Cost Breakdown (COGS, Marketing, Employee, Other, Courier) */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-zinc-500 uppercase flex items-center gap-1.5">
              <DollarSign size={13} className="text-rose-500" />
              <span>২. পরিচালন ব্যয় বিভাজন পাই চার্ট</span>
            </h4>
            <SvgDonutChart
              items={currentSegment.costBreakdownChart}
              centerTitle={`৳${Math.round(currentSegment.totalCost / 1000)}k`}
              centerSubtitle="মোট ব্যয়"
              valuePrefix="৳"
            />
          </div>

          {/* Pie Chart 3: Financial Ratio (Net Profit vs Total Cost) */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-zinc-500 uppercase flex items-center gap-1.5">
              <TrendingUp size={13} className="text-blue-500" />
              <span>৩. আয়, ব্যয় ও আসল লাভ অনুপাত</span>
            </h4>
            <SvgDonutChart
              items={currentSegment.financialRatioChart}
              centerTitle={`${currentSegment.profitMargin}%`}
              centerSubtitle="প্রফিট মার্জিন"
              valuePrefix="৳"
            />
          </div>

        </div>
      </div>

      {/* ========================================================================= */}
      {/* 6. DEDICATED EXCEL EXPORT BANNER CARD */}
      {/* ========================================================================= */}
      <div className="bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-black shadow-md shadow-emerald-600/20 shrink-0">
            <FileSpreadsheet size={22} />
          </div>
          <div>
            <h4 className="text-sm font-black text-emerald-950 dark:text-emerald-200">
              সমস্ত অর্ডারের সার্বিক রিপোর্ট এক্সেল শিট ডাউনলোড করুন
            </h4>
            <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-0.5 font-medium">
              তারিখ, মেমো নং, কাস্টমার ফোন, ডেলিভারি ঠিকানা, পণ্যের বিবরণ এবং অর্ডারের স্ট্যাটাস সহ পূর্ণাঙ্গ CSV/Excel ফাইল।
            </p>
          </div>
        </div>

        <button
          onClick={handleDownloadExcel}
          disabled={downloadingExcel}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-2xl text-xs font-black transition shadow-md shadow-emerald-600/20 flex items-center gap-2 whitespace-nowrap self-stretch sm:self-auto justify-center disabled:opacity-50"
        >
          <Download size={14} />
          <span>{downloadingExcel ? "ডাউনলোড হচ্ছে..." : "ডাউনলোড এক্সেল শিট (.CSV)"}</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* 7. EXPENSE BUDGET CONFIGURATION MODAL */}
      {/* ========================================================================= */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5">
            <div className="flex justify-between items-start border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <div>
                <h3 className="text-base font-black text-zinc-900 dark:text-white flex items-center gap-2">
                  <Settings2 size={18} className="text-brand-orange" />
                  <span>অপারেটিং খরচ ও বাজেট কনফিগারেশন</span>
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  মার্কেটিং, কর্মী বেতন ও অন্যান্য মাসিক খরচ সেট করুন। দৈনিক/সাপ্তাহিক হিসাবে এটি স্বয়ংক্রিয়ভাবে ভাগ হবে।
                </p>
              </div>
              <button
                onClick={() => setShowSettingsModal(false)}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-white p-1"
              >
                ✕
              </button>
            </div>

            {settingsSuccess && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 text-emerald-700 dark:text-emerald-300 text-xs rounded-xl flex items-center gap-2 font-bold">
                <Check size={14} />
                <span>{settingsSuccess}</span>
              </div>
            )}

            <form onSubmit={handleSaveSettings} className="space-y-4 text-xs font-bold">
              {/* Marketing Budget */}
              <div>
                <label className="text-zinc-600 dark:text-zinc-400 block mb-1">
                  মাসিক মার্কেটিং ও বুস্টিং বাজেট (টাকা)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-zinc-400 font-black">৳</span>
                  <input
                    type="number"
                    value={marketingInput}
                    onChange={(e) => setMarketingInput(e.target.value)}
                    required
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-white font-bold"
                  />
                </div>
                <span className="text-[10px] text-zinc-400 font-normal">দৈনিক খরচ হিসাবে এর ১/৩০ ভাগ ধরা হবে।</span>
              </div>

              {/* Employee Salary / Pay */}
              <div>
                <label className="text-zinc-600 dark:text-zinc-400 block mb-1">
                  মাসিক কর্মী বেতন ও ফি (Staff Pay - টাকা)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-zinc-400 font-black">৳</span>
                  <input
                    type="number"
                    value={employeeInput}
                    onChange={(e) => setEmployeeInput(e.target.value)}
                    required
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-white font-bold"
                  />
                </div>
                <span className="text-[10px] text-zinc-400 font-normal">সকল কর্মচারীর মোট মাসিক বেতন ও ফি।</span>
              </div>

              {/* Other Costs */}
              <div>
                <label className="text-zinc-600 dark:text-zinc-400 block mb-1">
                  মাসিক অন্যান্য পরিচালন ব্যয় (প্যাকেজিং, বিদ্যুৎ, অফিস - টাকা)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-zinc-400 font-black">৳</span>
                  <input
                    type="number"
                    value={otherCostInput}
                    onChange={(e) => setOtherCostInput(e.target.value)}
                    required
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-white font-bold"
                  />
                </div>
              </div>

              {/* Default Buying Cost % */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-zinc-600 dark:text-zinc-400 block mb-1">
                    ডিফল্ট ক্রয়মূল্য % (COGS)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      value={cogsPercentInput}
                      onChange={(e) => setCogsPercentInput(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-white font-bold"
                    />
                    <span className="absolute right-3 top-2.5 text-zinc-400">%</span>
                  </div>
                </div>

                <div>
                  <label className="text-zinc-600 dark:text-zinc-400 block mb-1">
                    রিটার্ন ক্ষতি / অর্ডার
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-zinc-400">৳</span>
                    <input
                      type="number"
                      value={returnLossInput}
                      onChange={(e) => setReturnLossInput(e.target.value)}
                      required
                      className="w-full pl-7 pr-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-white font-bold"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowSettingsModal(false)}
                  className="px-4 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-bold text-xs"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-5 py-2 rounded-xl bg-brand-orange hover:bg-orange-600 text-white font-bold text-xs transition disabled:opacity-50"
                >
                  {savingSettings ? "সেভ হচ্ছে..." : "বাজেট সেভ করুন"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
