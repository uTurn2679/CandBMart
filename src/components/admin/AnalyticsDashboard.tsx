"use client";

import React, { useState, useEffect } from "react";
import {
  TrendingUp,
  BarChart3,
  DollarSign,
  PieChart,
  ShoppingBag,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  MapPin,
  Award,
  Users,
  Target,
  Layers,
  Calculator,
  RefreshCw,
  Save,
  HelpCircle,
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

  // Profit Simulator interactive states
  const [customCogsPercent, setCustomCogsPercent] = useState<number>(60);
  const [customMarketingCost, setCustomMarketingCost] = useState<number>(3000);
  const [customReturnCost, setCustomReturnCost] = useState<number>(120);
  const [savingSettings, setSavingSettings] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const fetchAnalytics = async () => {
    try {
      setRefreshing(true);
      const res = await fetch("/api/admin/analytics");
      const json = await res.json();
      if (json.success) {
        setData(json);
        setCustomCogsPercent(json.netProfitCalculator.defaultBuyingCostPercent || 60);
        setCustomMarketingCost(json.netProfitCalculator.marketingCostMonthly || 3000);
        setCustomReturnCost(json.netProfitCalculator.returnLossPerOrder || 120);
      }
    } catch (e) {
      console.error("Failed to fetch analytics:", e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  // Calculate simulated live profit based on custom inputs
  const simulatedCogs = data ? Math.round((data.salesOverview.totalRevenue * customCogsPercent) / 100) : 0;
  const simulatedReturnLoss = data ? data.salesOverview.cancelledCount * customReturnCost : 0;
  const simulatedNetProfit = data
    ? data.salesOverview.totalRevenue -
      simulatedCogs -
      data.netProfitCalculator.totalDeliveryExpense -
      customMarketingCost -
      simulatedReturnLoss
    : 0;
  const simulatedMargin =
    data && data.salesOverview.totalRevenue > 0
      ? ((simulatedNetProfit / data.salesOverview.totalRevenue) * 100).toFixed(1)
      : "0.0";

  const handleSaveCalculationSettings = async () => {
    setSavingSettings(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          DEFAULT_BUYING_COST_PERCENT: String(customCogsPercent),
          MARKETING_COST_MONTHLY: String(customMarketingCost),
          RETURN_LOSS_PER_ORDER: String(customReturnCost),
        }),
      });
      if (res.ok) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
        fetchAnalytics();
      }
    } catch (e) {
      console.error("Failed to save settings:", e);
    } finally {
      setSavingSettings(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-4 border-brand-orange border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-bold text-zinc-500">অ্যানালিটিক্স ও লাভ-ক্ষতির ডেটা লোড হচ্ছে...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="py-16 text-center text-xs text-zinc-400 font-semibold border border-dashed rounded-3xl">
        অ্যানালিটিক্স লোড করা সম্ভব হয়নি। অনুগ্রহ করে পেজ রিফ্রেশ করুন।
      </div>
    );
  }

  const { salesOverview, netProfitCalculator, topPerforming, conversionFunnel } = data;
  const maxTrendRevenue = Math.max(...salesOverview.dailyTrend.map((d) => d.revenue), 1000);

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-zinc-900 p-5 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-xs">
        <div>
          <h2 className="text-base font-black text-zinc-900 dark:text-white flex items-center gap-2">
            <TrendingUp size={20} className="text-brand-orange" />
            <span>বিজনেস ইন্টেলিজেন্স ও ফিন্যান্সিয়াল অ্যানালিটিক্স</span>
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5 font-medium">
            রিয়েল-টাইম সেলস, আসল নেট লাভ, টপ পারফর্মিং পণ্য ও কাস্টমার কনভার্সন ফানেল
          </p>
        </div>
        <button
          onClick={fetchAnalytics}
          disabled={refreshing}
          className="flex items-center gap-1.5 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 px-3.5 py-2 rounded-xl text-xs font-bold transition shadow-xs disabled:opacity-50"
        >
          <RefreshCw size={13} className={refreshing ? "animate-spin text-brand-orange" : ""} />
          <span>{refreshing ? "আপডেট হচ্ছে..." : "রিফ্রেশ ডেটা"}</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* SECTION 1: REAL-TIME SALES OVERVIEW */}
      {/* ========================================================================= */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-black uppercase text-zinc-400 tracking-wider flex items-center gap-1.5">
            <ShoppingBag size={14} className="text-brand-orange" />
            <span>১. রিয়েল-টাইম সেলস ওভারভিউ (Real-Time Sales Overview)</span>
          </h3>
          <span className="text-[10px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            লাইভ সেলস ট্র্যাকিং
          </span>
        </div>

        {/* 4 Main KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Card 1: Today's Sales */}
          <div className="bg-gradient-to-br from-orange-500/10 via-white to-white dark:from-orange-950/20 dark:via-zinc-900 dark:to-zinc-900 border border-orange-200/60 dark:border-zinc-800 rounded-3xl p-5 shadow-xs relative overflow-hidden">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">আজকের বিক্রি (Today)</p>
                <h4 className="text-2xl font-black text-zinc-900 dark:text-white mt-1">
                  ৳{salesOverview.todayRevenue.toLocaleString()}
                </h4>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-brand-orange text-white flex items-center justify-center font-black text-sm shadow-md shadow-brand-orange/20">
                <Clock size={18} />
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs">
              <span className="text-zinc-400 font-semibold">আজকের অর্ডার:</span>
              <span className="font-extrabold text-brand-orange">{salesOverview.todayOrdersCount} টি</span>
            </div>
          </div>

          {/* Card 2: This Month's Sales */}
          <div className="bg-gradient-to-br from-blue-500/10 via-white to-white dark:from-blue-950/20 dark:via-zinc-900 dark:to-zinc-900 border border-blue-200/60 dark:border-zinc-800 rounded-3xl p-5 shadow-xs relative overflow-hidden">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">চলতি মাসের বিক্রি (This Month)</p>
                <h4 className="text-2xl font-black text-zinc-900 dark:text-white mt-1">
                  ৳{salesOverview.monthRevenue.toLocaleString()}
                </h4>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-black text-sm shadow-md shadow-blue-600/20">
                <Calendar size={18} />
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs">
              <span className="text-zinc-400 font-semibold">মাসের মোট অর্ডার:</span>
              <span className="font-extrabold text-blue-600 dark:text-blue-400">{salesOverview.monthOrdersCount} টি</span>
            </div>
          </div>

          {/* Card 3: Total Orders & Revenue */}
          <div className="bg-gradient-to-br from-emerald-500/10 via-white to-white dark:from-emerald-950/20 dark:via-zinc-900 dark:to-zinc-900 border border-emerald-200/60 dark:border-zinc-800 rounded-3xl p-5 shadow-xs relative overflow-hidden">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">সর্বমোট বিক্রি (Total Revenue)</p>
                <h4 className="text-2xl font-black text-zinc-900 dark:text-white mt-1">
                  ৳{salesOverview.totalRevenue.toLocaleString()}
                </h4>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-black text-sm shadow-md shadow-emerald-600/20">
                <DollarSign size={18} />
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs">
              <span className="text-zinc-400 font-semibold">গড় অর্ডার মূল্য (AOV):</span>
              <span className="font-extrabold text-emerald-600 dark:text-emerald-400">৳{salesOverview.averageOrderValue.toLocaleString()}</span>
            </div>
          </div>

          {/* Card 4: Order Status Breakdown */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-5 shadow-xs">
            <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-2">অর্ডার পাইপলাইন স্ট্যাটাস</p>
            <div className="space-y-1.5 text-xs font-bold">
              <div className="flex justify-between items-center text-amber-600 dark:text-amber-400">
                <span className="flex items-center gap-1 font-semibold text-zinc-500"><Clock size={12} /> পেন্ডিং অর্ডার:</span>
                <span>{salesOverview.pendingCount} টি</span>
              </div>
              <div className="flex justify-between items-center text-emerald-600 dark:text-emerald-400">
                <span className="flex items-center gap-1 font-semibold text-zinc-500"><CheckCircle2 size={12} /> ডেলিভার্ড সম্পন্ন:</span>
                <span>{salesOverview.deliveredCount} টি ({salesOverview.deliverySuccessRate}%)</span>
              </div>
              <div className="flex justify-between items-center text-rose-600 dark:text-rose-400">
                <span className="flex items-center gap-1 font-semibold text-zinc-500"><XCircle size={12} /> ক্যানসেলড অর্ডার:</span>
                <span>{salesOverview.cancelledCount} টি ({salesOverview.cancellationRate}%)</span>
              </div>
            </div>
          </div>

        </div>

        {/* 7-Day Graphical Sales Trend */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-6 shadow-xs">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h4 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                <BarChart3 size={14} className="text-brand-orange" />
                <span>গত ৭ দিনের দৈনিক সেলস গ্রাফ (Daily Revenue Trend)</span>
              </h4>
              <p className="text-[10px] text-zinc-400 font-medium">প্রতিদিনের সেলস ভলিউম ও অর্ডার ঘনত্বের ভিজ্যুয়াল চার্ট</p>
            </div>
          </div>

          <div className="h-44 flex items-end gap-3 pt-6 pb-2 border-b border-zinc-100 dark:border-zinc-800">
            {salesOverview.dailyTrend.map((day, idx) => {
              const heightPercent = Math.max(12, Math.round((day.revenue / maxTrendRevenue) * 100));
              return (
                <div key={idx} className="flex-1 flex flex-col items-center h-full justify-end group">
                  <span className="text-[10px] font-black text-brand-orange opacity-0 group-hover:opacity-100 transition mb-1">
                    ৳{day.revenue > 0 ? day.revenue.toLocaleString() : 0}
                  </span>
                  <div
                    style={{ height: `${heightPercent}%` }}
                    className={`w-full max-w-[42px] rounded-t-xl transition-all duration-300 relative ${
                      day.revenue > 0
                        ? "bg-gradient-to-t from-orange-500 to-amber-400 group-hover:brightness-110 shadow-sm"
                        : "bg-zinc-100 dark:bg-zinc-800"
                    }`}
                  >
                    {day.orders > 0 && (
                      <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[9px] font-bold text-zinc-500">
                        {day.orders}টি
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-bold text-zinc-400 mt-2 truncate max-w-full text-center">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SECTION 2: NET PROFIT CALCULATOR & FINANCIAL BREAKDOWN */}
      {/* ========================================================================= */}
      <div className="space-y-4">
        <h3 className="text-xs font-black uppercase text-zinc-400 tracking-wider flex items-center gap-1.5">
          <Calculator size={14} className="text-brand-orange" />
          <span>২. নেট প্রফিট ক্যালকুলেটর ও আসল লাভ (Net Profit & Financial Intelligence)</span>
        </h3>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Net Profit Summary Card (5 Cols) */}
          <div className="lg:col-span-5 bg-gradient-to-br from-emerald-500/10 via-zinc-900 to-zinc-950 text-white rounded-3xl p-6 shadow-xl border border-emerald-500/20 space-y-6">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-400">
                  আসল নিট লাভ (Actual Net Profit)
                </span>
                <span className={`text-xs font-black px-2.5 py-1 rounded-full ${simulatedNetProfit >= 0 ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" : "bg-rose-500/20 text-rose-400 border border-rose-500/30"}`}>
                  {simulatedMargin}% মার্জিন
                </span>
              </div>
              <h3 className="text-4xl font-black mt-2 tracking-tight">
                ৳{simulatedNetProfit.toLocaleString()}
              </h3>
              <p className="text-[11px] text-zinc-400 mt-1 font-medium">
                ক্রয়মূল্য, কুরিয়ার খরচ, মার্কেটিং বিজ্ঞাপন ও রিটার্ন ক্ষতি বাদ দেওয়ার পর অবশিষ্ট চূড়ান্ত মুনাফা।
              </p>
            </div>

            {/* Financial Equation Breakdown */}
            <div className="space-y-2.5 pt-4 border-t border-zinc-800 text-xs">
              <div className="flex justify-between items-center text-zinc-300">
                <span className="flex items-center gap-1 font-semibold text-zinc-400">
                  <ArrowUpRight size={13} className="text-emerald-400" />
                  মোট সেলস রেভিনিউ:
                </span>
                <span className="font-extrabold text-white">৳{salesOverview.totalRevenue.toLocaleString()}</span>
              </div>

              <div className="flex justify-between items-center text-zinc-300">
                <span className="flex items-center gap-1 font-semibold text-zinc-400">
                  <ArrowDownRight size={13} className="text-rose-400" />
                  পণ্যের ক্রয়মূল্য (COGS @ {customCogsPercent}%):
                </span>
                <span className="font-bold text-rose-400">-৳{simulatedCogs.toLocaleString()}</span>
              </div>

              <div className="flex justify-between items-center text-zinc-300">
                <span className="flex items-center gap-1 font-semibold text-zinc-400">
                  <ArrowDownRight size={13} className="text-rose-400" />
                  ডেলিভারি/কুরিয়ার খরচ:
                </span>
                <span className="font-bold text-rose-400">-৳{netProfitCalculator.totalDeliveryExpense.toLocaleString()}</span>
              </div>

              <div className="flex justify-between items-center text-zinc-300">
                <span className="flex items-center gap-1 font-semibold text-zinc-400">
                  <ArrowDownRight size={13} className="text-rose-400" />
                  বিজ্ঞাপন ও মার্কেটিং খরচ:
                </span>
                <span className="font-bold text-rose-400">-৳{customMarketingCost.toLocaleString()}</span>
              </div>

              <div className="flex justify-between items-center text-zinc-300">
                <span className="flex items-center gap-1 font-semibold text-zinc-400">
                  <ArrowDownRight size={13} className="text-rose-400" />
                  ক্যানসেল/রিটার্ন ক্ষতি ({salesOverview.cancelledCount} টি):
                </span>
                <span className="font-bold text-rose-400">-৳{simulatedReturnLoss.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Interactive Cost Simulator (7 Cols) */}
          <div className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-6 shadow-xs space-y-5">
            <div className="flex justify-between items-start border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <div>
                <h4 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Calculator size={14} className="text-brand-orange" />
                  <span>লাইভ খরচ সিমুলেটর ও মার্জিন কন্ট্রোল (Interactive Profit Simulator)</span>
                </h4>
                <p className="text-[10px] text-zinc-400 mt-0.5 font-semibold">
                  খরচের অনুপাত পরিবর্তন করে লাইভ প্রফিট মার্জিন পরীক্ষা করুন এবং স্থায়ী সেটিংস হিসেবে সেভ করুন
                </p>
              </div>
            </div>

            <div className="space-y-4">
              
              {/* Slider 1: Buying Cost Percentage */}
              <div>
                <div className="flex justify-between text-xs font-bold mb-1.5">
                  <span className="text-zinc-600 dark:text-zinc-300">পণ্যের গড় ক্রয়মূল্য (Buying Cost / COGS %):</span>
                  <span className="text-brand-orange font-black text-sm">{customCogsPercent}%</span>
                </div>
                <input
                  type="range"
                  min="20"
                  max="90"
                  step="1"
                  value={customCogsPercent}
                  onChange={(e) => setCustomCogsPercent(Number(e.target.value))}
                  className="w-full accent-brand-orange cursor-pointer"
                />
                <p className="text-[10px] text-zinc-400 mt-0.5">
                  বিক্রয়মূল্যের কত শতাংশ পণ্যের কেনা খরচ (ব্যক্তিগত প্রোডাক্টে আলাদা ক্রয়মূল্য না থাকলে এটি ব্যবহৃত হয়)।
                </p>
              </div>

              {/* Input 2: Monthly Marketing Budget */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-300 mb-1">
                    মাসিক মার্কেটিং/অ্যাড খরচ (TK)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="500"
                    value={customMarketingCost}
                    onChange={(e) => setCustomMarketingCost(Number(e.target.value))}
                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs font-extrabold outline-none focus:border-brand-orange transition"
                  />
                  <p className="text-[10px] text-zinc-400 mt-0.5">ফেসবুক, গুগল বা ইনফ্লুয়েন্সার বিজ্ঞাপনী ব্যয়</p>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-300 mb-1">
                    রিটার্ন ক্ষতি প্রতি অর্ডার (TK)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="10"
                    value={customReturnCost}
                    onChange={(e) => setCustomReturnCost(Number(e.target.value))}
                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs font-extrabold outline-none focus:border-brand-orange transition"
                  />
                  <p className="text-[10px] text-zinc-400 mt-0.5">ক্যানসেলড পার্সেলের রিটার্ন কুরিয়ার ফি ক্ষতি</p>
                </div>
              </div>

              {/* Save settings CTA */}
              <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-3">
                <span className="text-[11px] text-zinc-400 font-semibold">
                  এই প্যারামিটারগুলো ডাটাবেজে ডিফল্ট প্রফিট ক্যালকুলেশনে সেভ করতে চান?
                </span>
                <button
                  type="button"
                  onClick={handleSaveCalculationSettings}
                  disabled={savingSettings}
                  className="bg-brand-orange hover:bg-brand-orange/95 text-white font-extrabold px-4 py-2 rounded-xl text-xs transition shadow-md shadow-brand-orange/15 disabled:opacity-50 flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Save size={13} />
                  <span>{savingSettings ? "সেভ হচ্ছে..." : "কনফিগারেশন সেভ করুন"}</span>
                </button>
              </div>

              {saveSuccess && (
                <p className="text-xs font-bold text-emerald-600 animate-in fade-in">
                  ✓ প্রফিট ক্যালকুলেটর সেটিংস সফলভাবে সেভ করা হয়েছে!
                </p>
              )}

            </div>
          </div>

        </div>
      </div>

      {/* ========================================================================= */}
      {/* SECTION 3: TOP PERFORMING CHARTS */}
      {/* ========================================================================= */}
      <div className="space-y-4">
        <h3 className="text-xs font-black uppercase text-zinc-400 tracking-wider flex items-center gap-1.5">
          <Award size={14} className="text-brand-orange" />
          <span>৩. টপ পারফর্মিং চার্ট (Top Performing Products, Categories & Locations)</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Card 1: Top Selling Products */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-5 shadow-xs space-y-4">
            <div className="border-b border-zinc-100 dark:border-zinc-800 pb-2.5 flex justify-between items-center">
              <div>
                <h4 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Award size={14} className="text-amber-500" />
                  <span>টপ বিক্রিত পণ্য (Top Products)</span>
                </h4>
                <p className="text-[10px] text-zinc-400 font-medium">সর্বোচ্চ পিস বিক্রি হওয়া পণ্যসমূহ</p>
              </div>
            </div>

            {topPerforming.topProducts.length === 0 ? (
              <p className="py-8 text-center text-xs text-zinc-400 font-semibold">কোনো বিক্রয় রেকর্ড পাওয়া যায়নি</p>
            ) : (
              <div className="space-y-3">
                {topPerforming.topProducts.map((p, idx) => {
                  const maxQty = topPerforming.topProducts[0]?.quantity || 1;
                  const percent = Math.round((p.quantity / maxQty) * 100);
                  const medals = ["🥇", "🥈", "🥉", "#4", "#5"];
                  return (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="truncate max-w-[160px] flex items-center gap-1.5 text-zinc-800 dark:text-zinc-200">
                          <span className="text-xs">{medals[idx]}</span>
                          <span className="truncate">{p.name}</span>
                        </span>
                        <span className="text-brand-orange font-extrabold whitespace-nowrap">
                          {p.quantity} টি (৳{p.revenue.toLocaleString()})
                        </span>
                      </div>
                      <div className="w-full bg-zinc-100 dark:bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${percent}%` }}
                          className="bg-brand-orange h-full rounded-full transition-all"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Card 2: Top Categories */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-5 shadow-xs space-y-4">
            <div className="border-b border-zinc-100 dark:border-zinc-800 pb-2.5 flex justify-between items-center">
              <div>
                <h4 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Layers size={14} className="text-blue-500" />
                  <span>শীর্ষ ক্যাটাগরি (Top Categories)</span>
                </h4>
                <p className="text-[10px] text-zinc-400 font-medium">ক্যাটাগরি অনুযায়ী সেলস শেয়ার</p>
              </div>
            </div>

            {topPerforming.topCategories.length === 0 ? (
              <p className="py-8 text-center text-xs text-zinc-400 font-semibold">কোনো ক্যাটাগরি সেলস রেকর্ড নেই</p>
            ) : (
              <div className="space-y-3">
                {topPerforming.topCategories.map((c, idx) => {
                  const totalCatRevenue = topPerforming.topCategories.reduce((sum, item) => sum + item.revenue, 0) || 1;
                  const percent = Math.round((c.revenue / totalCatRevenue) * 100);
                  const colors = ["bg-blue-500", "bg-purple-500", "bg-emerald-500", "bg-amber-500", "bg-rose-500"];
                  return (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-zinc-800 dark:text-zinc-200 truncate max-w-[150px]">{c.name}</span>
                        <span className="text-blue-600 dark:text-blue-400 font-extrabold whitespace-nowrap">
                          {percent}% (৳{c.revenue.toLocaleString()})
                        </span>
                      </div>
                      <div className="w-full bg-zinc-100 dark:bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${percent}%` }}
                          className={`${colors[idx % colors.length]} h-full rounded-full transition-all`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Card 3: Top Locations & Districts */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-5 shadow-xs space-y-4">
            <div className="border-b border-zinc-100 dark:border-zinc-800 pb-2.5 flex justify-between items-center">
              <div>
                <h4 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                  <MapPin size={14} className="text-rose-500" />
                  <span>এলাকা ও জেলাভিত্তিক সেলস (Locations)</span>
                </h4>
                <p className="text-[10px] text-zinc-400 font-medium">কোন অঞ্চল থেকে সবচেয়ে বেশি অর্ডার আসছে</p>
              </div>
            </div>

            {/* Dhaka vs Outside Dhaka Visual Ratio */}
            <div className="p-3 bg-zinc-50 dark:bg-zinc-950 rounded-2xl border border-zinc-100 dark:border-zinc-800 space-y-2">
              <div className="flex justify-between text-[11px] font-extrabold">
                <span className="text-zinc-600 dark:text-zinc-300">ঢাকার ভেতরে: {topPerforming.zones.insideDhakaPercent}%</span>
                <span className="text-zinc-600 dark:text-zinc-300">ঢাকার বাইরে: {topPerforming.zones.outsideDhakaPercent}%</span>
              </div>
              <div className="w-full h-2 rounded-full overflow-hidden flex bg-zinc-200 dark:bg-zinc-800">
                <div style={{ width: `${topPerforming.zones.insideDhakaPercent}%` }} className="bg-brand-orange h-full" />
                <div style={{ width: `${topPerforming.zones.outsideDhakaPercent}%` }} className="bg-blue-600 h-full" />
              </div>
            </div>

            {/* District list */}
            <div className="space-y-2 text-xs font-bold">
              {topPerforming.topDistricts.map((d, idx) => (
                <div key={idx} className="flex justify-between items-center text-zinc-700 dark:text-zinc-300 py-0.5 border-b border-zinc-50 dark:border-zinc-800/50 last:border-none">
                  <span className="flex items-center gap-1.5 truncate max-w-[170px]">
                    <span className="text-zinc-400 font-mono text-[10px]">{idx + 1}.</span>
                    <span>{d.name}</span>
                  </span>
                  <span className="font-extrabold text-zinc-900 dark:text-white">{d.count} টি ({d.percent}%)</span>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>

      {/* ========================================================================= */}
      {/* SECTION 4: CONVERSION FUNNEL */}
      {/* ========================================================================= */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-black uppercase text-zinc-400 tracking-wider flex items-center gap-1.5">
            <Target size={14} className="text-brand-orange" />
            <span>৪. ই-কমার্স কনভার্সন ফানেল (E-commerce Conversion Funnel)</span>
          </h3>
          <span className="text-[10px] bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 px-2.5 py-0.5 rounded-full font-bold">
            সার্বিক কনভার্সন রেট: {conversionFunnel.overallConversionRate}%
          </span>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-6 shadow-xs space-y-6">
          <div className="max-w-2xl">
            <p className="text-xs text-zinc-500 dark:text-zinc-400 font-medium leading-relaxed">
              কনভার্সন ফানেল দেখায় ওয়েবসাইটের কতজন দর্শক পণ্য দেখার পর কার্টে যোগ করছেন এবং তাদের কত শতাংশ চূড়ান্ত অর্ডার সম্পন্ন করছেন।
            </p>
          </div>

          {/* 3 Step Visual Funnel */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 relative">
            
            {/* Step 1: Total Visitors */}
            <div className="p-5 rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200/70 dark:border-zinc-800 space-y-2 relative">
              <div className="flex items-center justify-between text-zinc-400 text-xs font-bold">
                <span className="flex items-center gap-1"><Users size={14} className="text-blue-500" /> ধাপ ১: ভিজিটর</span>
                <span className="bg-blue-50 dark:bg-blue-950/40 text-blue-600 text-[10px] px-2 py-0.5 rounded-full font-extrabold">১০০% বেস</span>
              </div>
              <h4 className="text-2xl font-black text-zinc-900 dark:text-white">
                {conversionFunnel.visitorsCount.toLocaleString()} <span className="text-xs font-bold text-zinc-400">জন</span>
              </h4>
              <p className="text-[10px] text-zinc-400 font-medium">ওয়েবসাইটে আগত ট্রাফিক ও পেজ ভিউ</p>
            </div>

            {/* Step 2: Add to Cart */}
            <div className="p-5 rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200/70 dark:border-zinc-800 space-y-2 relative">
              <div className="flex items-center justify-between text-zinc-400 text-xs font-bold">
                <span className="flex items-center gap-1"><ShoppingBag size={14} className="text-amber-500" /> ধাপ ২: কার্টে যোগ</span>
                <span className="bg-amber-50 dark:bg-amber-950/40 text-amber-600 text-[10px] px-2 py-0.5 rounded-full font-extrabold">
                  {conversionFunnel.cartConversionRate}% কনভার্সন
                </span>
              </div>
              <h4 className="text-2xl font-black text-zinc-900 dark:text-white">
                {conversionFunnel.addToCartCount.toLocaleString()} <span className="text-xs font-bold text-zinc-400">বার</span>
              </h4>
              <p className="text-[10px] text-zinc-400 font-medium">কার্ট বাটনে ক্লিক ও পণ্য যুক্তকরণ</p>
            </div>

            {/* Step 3: Orders Confirmed */}
            <div className="p-5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-900/50 space-y-2 relative">
              <div className="flex items-center justify-between text-zinc-400 text-xs font-bold">
                <span className="flex items-center gap-1"><CheckCircle2 size={14} className="text-emerald-500" /> ধাপ ৩: অর্ডার কনফার্ম</span>
                <span className="bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-[10px] px-2 py-0.5 rounded-full font-extrabold">
                  {conversionFunnel.checkoutConversionRate}% পারচেজ
                </span>
              </div>
              <h4 className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                {conversionFunnel.ordersCount.toLocaleString()} <span className="text-xs font-bold text-zinc-400">টি অর্ডার</span>
              </h4>
              <p className="text-[10px] text-zinc-400 font-medium">সফলভাবে নিশ্চিত অর্ডার সংখ্যা</p>
            </div>

          </div>

          {/* Graphical Funnel Progress Bar */}
          <div className="space-y-1.5 pt-2">
            <div className="flex justify-between text-xs font-bold text-zinc-500">
              <span>ফানেল রিটেনশন প্রোগ্রেস:</span>
              <span className="font-extrabold text-brand-orange">{conversionFunnel.overallConversionRate}% চূড়ান্ত কনভার্সন রেট</span>
            </div>
            <div className="w-full h-3 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden flex">
              <div style={{ width: "100%" }} className="bg-blue-500 h-full" title="Visitors (100%)" />
              <div style={{ width: `${conversionFunnel.cartConversionRate}%` }} className="bg-amber-500 h-full" title="Cart Added" />
              <div style={{ width: `${conversionFunnel.overallConversionRate}%` }} className="bg-emerald-500 h-full" title="Orders Confirmed" />
            </div>
            <div className="flex justify-between text-[10px] text-zinc-400 font-medium pt-1">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500" /> ভিজিটর (১০০%)</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" /> কার্ট ড্রপ-ইন ({conversionFunnel.cartConversionRate}%)</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> সফল অর্ডার ({conversionFunnel.overallConversionRate}%)</span>
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}
