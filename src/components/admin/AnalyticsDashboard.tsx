"use client";

import React, { useState, useEffect } from "react";
import {
  TrendingUp,
  DollarSign,
  ShoppingBag,
  Clock,
  CheckCircle2,
  XCircle,
  ArrowUpRight,
  ArrowDownRight,
  MapPin,
  Award,
  Target,
  RefreshCw,
  Download,
  FileSpreadsheet,
  Calendar,
} from "lucide-react";

interface AnalyticsData {
  salesOverview: {
    todayRevenue: number;
    todayOrdersCount: number;
    monthRevenue: number;
    monthOrdersCount: number;
    totalRevenue: number;
    totalOrdersCount: number;
    pendingCount: number;
    processingCount: number;
    shippedCount: number;
    deliveredCount: number;
    cancelledCount: number;
    averageOrderValue: number;
    cancellationRate: string;
    deliverySuccessRate: string;
    dailyTrend: Array<{ label: string; revenue: number; orders: number }>;
  };
  netProfitCalculator: {
    grossRevenue: number;
    totalCogs: number;
    totalDeliveryExpense: number;
    marketingCostMonthly: number;
    returnLosses: number;
    netProfit: number;
    profitMargin: string;
    defaultBuyingCostPercent: number;
    returnLossPerOrder: number;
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

export default function AnalyticsDashboard() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [downloadingExcel, setDownloadingExcel] = useState(false);

  const fetchAnalytics = async () => {
    try {
      setRefreshing(true);
      const res = await fetch("/api/admin/analytics");
      const json = await res.json();
      if (json.success) {
        setData(json);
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
      const today = new Date().toISOString().split("T")[0];
      a.download = `grihokathon_sales_and_profit_report_${today}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      alert("এক্সেল রিপোর্ট ডাউনলোড করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setDownloadingExcel(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-4 border-brand-orange border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-bold text-zinc-500">অ্যানালিটিক্স ও লাভ-ক্ষতির ডেটা লোড হচ্ছে...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="py-16 text-center text-xs text-zinc-400 font-semibold border border-dashed rounded-3xl">
        অ্যানালিটিক্স ডেটা পাওয়া যায়নি।
      </div>
    );
  }

  const { salesOverview, netProfitCalculator, topPerforming, conversionFunnel } = data;

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      
      {/* Top Header & Excel Export Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-zinc-900 p-5 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-xs">
        <div>
          <h2 className="text-base font-black text-zinc-900 dark:text-white flex items-center gap-2">
            <TrendingUp size={20} className="text-brand-orange" />
            <span>সেলস ওভারভিউ ও লাভ-ক্ষতি (Sales & Profit)</span>
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5 font-medium">
            আজকের ও মাসিক সেলস, আসল নিট লাভ এবং সম্পূর্ণ রিপোর্ট এক্সেল শিট
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          {/* Download Excel Sheet Button */}
          <button
            onClick={handleDownloadExcel}
            disabled={downloadingExcel}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-2xl text-xs font-extrabold transition shadow-md shadow-emerald-600/20 disabled:opacity-50"
          >
            <FileSpreadsheet size={15} />
            <span>{downloadingExcel ? "ডাউনলোড হচ্ছে..." : "এক্সেল শিট ডাউনলোড করুন"}</span>
            <Download size={13} />
          </button>

          <button
            onClick={fetchAnalytics}
            disabled={refreshing}
            className="p-2.5 rounded-2xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 transition"
            title="রিফ্রেশ"
          >
            <RefreshCw size={14} className={refreshing ? "animate-spin text-brand-orange" : ""} />
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 1. CORE SALES OVERVIEW (MAIN PART) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Today's Sales */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-5 shadow-xs">
          <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1">
            <Clock size={12} className="text-brand-orange" />
            <span>আজকের বিক্রি (Today)</span>
          </p>
          <h3 className="text-2xl font-black text-zinc-900 dark:text-white mt-1.5">
            ৳{salesOverview.todayRevenue.toLocaleString()}
          </h3>
          <p className="text-[11px] font-bold text-brand-orange mt-1">
            {salesOverview.todayOrdersCount} টি অর্ডার
          </p>
        </div>

        {/* This Month's Sales */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-5 shadow-xs">
          <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1">
            <Calendar size={12} className="text-blue-500" />
            <span>চলতি মাসের বিক্রি (This Month)</span>
          </p>
          <h3 className="text-2xl font-black text-zinc-900 dark:text-white mt-1.5">
            ৳{salesOverview.monthRevenue.toLocaleString()}
          </h3>
          <p className="text-[11px] font-bold text-blue-600 dark:text-blue-400 mt-1">
            {salesOverview.monthOrdersCount} টি অর্ডার
          </p>
        </div>

        {/* All-time Total Revenue */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-5 shadow-xs">
          <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1">
            <DollarSign size={12} className="text-emerald-500" />
            <span>সর্বমোট বিক্রি (Total Revenue)</span>
          </p>
          <h3 className="text-2xl font-black text-zinc-900 dark:text-white mt-1.5">
            ৳{salesOverview.totalRevenue.toLocaleString()}
          </h3>
          <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 mt-1">
            মোট অর্ডার: {salesOverview.totalOrdersCount} টি (গড়: ৳{salesOverview.averageOrderValue})
          </p>
        </div>

        {/* Order Status Counters */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
          <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">অর্ডার স্ট্যাটাস</p>
          <div className="space-y-1.5 pt-1 text-xs font-bold">
            <div className="flex justify-between items-center text-amber-600">
              <span className="text-zinc-500 font-semibold flex items-center gap-1"><Clock size={11} /> পেন্ডিং:</span>
              <span>{salesOverview.pendingCount} টি</span>
            </div>
            <div className="flex justify-between items-center text-emerald-600">
              <span className="text-zinc-500 font-semibold flex items-center gap-1"><CheckCircle2 size={11} /> ডেলিভার্ড:</span>
              <span>{salesOverview.deliveredCount} টি</span>
            </div>
            <div className="flex justify-between items-center text-rose-500">
              <span className="text-zinc-500 font-semibold flex items-center gap-1"><XCircle size={11} /> ক্যানসেল:</span>
              <span>{salesOverview.cancelledCount} টি</span>
            </div>
          </div>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* 2. NET PROFIT & FINANCIAL BREAKDOWN (MAIN PART) */}
      {/* ========================================================================= */}
      <div className="bg-gradient-to-br from-zinc-900 to-zinc-950 text-white rounded-3xl p-6 sm:p-7 shadow-xl border border-zinc-800">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 pb-6 border-b border-zinc-800">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-400">
              আসল নিট লাভ (Actual Net Profit)
            </span>
            <div className="flex items-baseline gap-3 mt-1.5">
              <h3 className="text-4xl sm:text-5xl font-black text-white tracking-tight">
                ৳{netProfitCalculator.netProfit.toLocaleString()}
              </h3>
              <span className="text-xs font-black px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                {netProfitCalculator.profitMargin}% প্রফিট মার্জিন
              </span>
            </div>
          </div>

          <button
            onClick={handleDownloadExcel}
            className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 rounded-2xl text-xs font-bold transition border border-white/10 self-stretch lg:self-auto text-center justify-center"
          >
            <Download size={14} className="text-emerald-400" />
            <span>লাভ-ক্ষতির বিস্তারিত এক্সেল শিট ➔</span>
          </button>
        </div>

        {/* Financial Breakdown Equation */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 pt-6 text-xs">
          <div>
            <span className="text-zinc-400 block text-[10px] font-bold uppercase">মোট বিক্রি (+)</span>
            <span className="text-sm font-black text-white mt-0.5 block">
              ৳{netProfitCalculator.grossRevenue.toLocaleString()}
            </span>
          </div>

          <div>
            <span className="text-rose-400 block text-[10px] font-bold uppercase">পণ্যের ক্রয়মূল্য (-)</span>
            <span className="text-sm font-black text-rose-400 mt-0.5 block">
              -৳{netProfitCalculator.totalCogs.toLocaleString()}
            </span>
          </div>

          <div>
            <span className="text-rose-400 block text-[10px] font-bold uppercase">ডেলিভারি খরচ (-)</span>
            <span className="text-sm font-black text-rose-400 mt-0.5 block">
              -৳{netProfitCalculator.totalDeliveryExpense.toLocaleString()}
            </span>
          </div>

          <div>
            <span className="text-rose-400 block text-[10px] font-bold uppercase">মার্কেটিং ব্যয় (-)</span>
            <span className="text-sm font-black text-rose-400 mt-0.5 block">
              -৳{netProfitCalculator.marketingCostMonthly.toLocaleString()}
            </span>
          </div>

          <div>
            <span className="text-rose-400 block text-[10px] font-bold uppercase">রিটার্ন ক্ষতি (-)</span>
            <span className="text-sm font-black text-rose-400 mt-0.5 block">
              -৳{netProfitCalculator.returnLosses.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. TOP SELLING PRODUCTS & TOP LOCATIONS */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Top Selling Products (7 Cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-5 shadow-xs space-y-4">
          <div className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-800 pb-3">
            <h4 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <Award size={14} className="text-amber-500" />
              <span>শীর্ষ বিক্রিত পণ্য (Top Selling Products)</span>
            </h4>
            <span className="text-[10px] text-zinc-400 font-semibold">পরিমাণ ও আয়</span>
          </div>

          {topPerforming.topProducts.length === 0 ? (
            <p className="py-8 text-center text-xs text-zinc-400 font-semibold">কোনো বিক্রয় রেকর্ড নেই</p>
          ) : (
            <div className="space-y-3">
              {topPerforming.topProducts.map((p, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs font-bold py-1 border-b border-zinc-50 dark:border-zinc-800/50 last:border-none">
                  <span className="flex items-center gap-2 truncate max-w-[240px]">
                    <span className="w-5 h-5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-[10px] font-black flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <span className="truncate text-zinc-800 dark:text-zinc-200">{p.name}</span>
                  </span>
                  <span className="text-brand-orange font-extrabold whitespace-nowrap">
                    {p.quantity} টি বিক্রি <span className="text-zinc-400 font-normal">• ৳{p.revenue.toLocaleString()}</span>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Locations & Conversion Summary (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          
          {/* Top Districts */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-5 shadow-xs space-y-3">
            <div className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-800 pb-2.5">
              <h4 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                <MapPin size={14} className="text-rose-500" />
                <span>শীর্ষ ডেলিভারি এলাকা (Top Locations)</span>
              </h4>
            </div>

            <div className="space-y-2 text-xs font-bold">
              <div className="flex justify-between text-[11px] text-zinc-500">
                <span>ঢাকার ভেতরে: <strong>{topPerforming.zones.insideDhakaPercent}%</strong></span>
                <span>ঢাকার বাইরে: <strong>{topPerforming.zones.outsideDhakaPercent}%</strong></span>
              </div>
              <div className="w-full h-2 rounded-full overflow-hidden flex bg-zinc-100 dark:bg-zinc-800">
                <div style={{ width: `${topPerforming.zones.insideDhakaPercent}%` }} className="bg-brand-orange h-full" />
                <div style={{ width: `${topPerforming.zones.outsideDhakaPercent}%` }} className="bg-blue-600 h-full" />
              </div>

              <div className="space-y-1.5 pt-1">
                {topPerforming.topDistricts.slice(0, 4).map((d, i) => (
                  <div key={i} className="flex justify-between text-[11px]">
                    <span className="text-zinc-600 dark:text-zinc-400">{d.name}</span>
                    <span className="font-extrabold text-zinc-900 dark:text-white">{d.count} টি ({d.percent}%)</span>
                  </div>
                ))}
              </div>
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
      {/* 4. DEDICATED EXCEL EXPORT BANNER CARD */}
      {/* ========================================================================= */}
      <div className="bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-black shadow-md shadow-emerald-600/20 shrink-0">
            <FileSpreadsheet size={22} />
          </div>
          <div>
            <h4 className="text-sm font-black text-emerald-950 dark:text-emerald-200">
              সমস্ত অর্ডারের সেলস ও লাভ-ক্ষতি এক্সেল শিট ডাউনলোড করুন
            </h4>
            <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-0.5 font-medium">
              তারিখ, মেমো নং, কাস্টমার ফোন, পণ্যের বিক্রয়মূল্য, ক্রয়মূল্য, কুরিয়ার চার্জ ও অর্ডারের আসল লাভ সহ পূর্ণাঙ্গ CSV/Excel ফাইল।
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

    </div>
  );
}
