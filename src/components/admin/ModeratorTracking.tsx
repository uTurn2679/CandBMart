"use client";

import React, { useState, useEffect } from "react";
import {
  UserCheck,
  UserPlus,
  TrendingUp,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowLeft,
  Search,
  Calendar,
  Phone,
  Mail,
  Shield,
  FileText,
  Activity,
  Package,
  ShoppingBag,
  Tag,
  RefreshCw,
  Copy,
  Check,
  Percent,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import InvoiceModal from "@/components/InvoiceModal";

type ModeratorOrder = {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  totalAmount: number;
  orderStatus: string;
  paymentStatus: string;
  createdAt: string;
};

type ModeratorAction = {
  id: string;
  actionType: string;
  entityId?: string | null;
  details: string;
  metadata?: any;
  createdAt: string;
};

type Moderator = {
  id: string;
  name: string;
  username: string;
  phone_number?: string | null;
  email?: string | null;
  createdAt: string;
  stats: {
    totalOrders: number;
    successfulOrders: number;
    unsuccessfulOrders: number;
    inProgressOrders: number;
    successRate: number;
    totalRevenue: number;
  };
  orders: ModeratorOrder[];
  actions: ModeratorAction[];
};

export default function ModeratorTracking() {
  const [moderators, setModerators] = useState<Moderator[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedModerator, setSelectedModerator] = useState<Moderator | null>(null);

  // Filter inside selected moderator
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>("ALL");
  const [orderSearchQuery, setOrderSearchQuery] = useState("");

  // Create Moderator Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: "",
    username: "",
    password: "",
    phone_number: "",
    email: "",
  });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createdCredentials, setCreatedCredentials] = useState<{
    name: string;
    username: string;
    pass: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  // Moderator Delete Modal State
  const [moderatorToDelete, setModeratorToDelete] = useState<Moderator | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Selected Order for Cash Memo Invoice
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState<any | null>(null);

  // Handle Delete Moderator
  const handleDeleteModerator = async (id: string) => {
    try {
      setDeleting(true);
      const res = await fetch(`/api/admin/moderators?id=${id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setModeratorToDelete(null);
        if (selectedModerator?.id === id) {
          setSelectedModerator(null);
        }
        await loadModerators();
      } else {
        alert(data.error || "মডারেটর অপসারণ করা যায়নি।");
      }
    } catch (err) {
      console.error("Failed to delete moderator:", err);
      alert("নেটওয়ার্ক সমস্যা। আবার চেষ্টা করুন।");
    } finally {
      setDeleting(false);
    }
  };

  // Load Moderators List
  const loadModerators = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/moderators");
      const data = await res.json();
      if (res.ok && data.moderators) {
        setModerators(data.moderators);
        // If one was selected, update its reference
        if (selectedModerator) {
          const updated = data.moderators.find((m: Moderator) => m.id === selectedModerator.id);
          if (updated) setSelectedModerator(updated);
        }
      }
    } catch (err) {
      console.error("Failed to load moderators:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadModerators();
  }, []);

  // Handle Create Moderator
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    if (!createForm.name.trim() || !createForm.username.trim() || !createForm.password.trim()) {
      setCreateError("দয়া করে নাম, ইউজার আইডি এবং পাসওয়ার্ড প্রদান করুন।");
      return;
    }

    try {
      setCreating(true);
      const res = await fetch("/api/admin/moderators", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(createForm),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setCreatedCredentials({
          name: createForm.name.trim(),
          username: createForm.username.trim().toLowerCase(),
          pass: createForm.password,
        });
        setCreateForm({
          name: "",
          username: "",
          password: "",
          phone_number: "",
          email: "",
        });
        loadModerators();
      } else {
        setCreateError(data.error || "মডারেটর তৈরি করা সম্ভব হয়নি।");
      }
    } catch (err) {
      setCreateError("সার্ভার ত্রুটি! পুনরায় চেষ্টা করুন।");
    } finally {
      setCreating(false);
    }
  };

  // Copy credentials helper
  const handleCopyCredentials = () => {
    if (!createdCredentials) return;
    const text = `গৃহকথন মডারেটর লগইন তথ্য:\nনাম: ${createdCredentials.name}\nইউজার আইডি: ${createdCredentials.username}\nপাসওয়ার্ড: ${createdCredentials.pass}\nলগইন লিঙ্ক: ${window.location.origin}/signin`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  // Overall statistics
  const totalModerators = moderators.length;
  const overallTotalOrders = moderators.reduce((acc, m) => acc + m.stats.totalOrders, 0);
  const overallSuccessful = moderators.reduce((acc, m) => acc + m.stats.successfulOrders, 0);
  const overallUnsuccessful = moderators.reduce((acc, m) => acc + m.stats.unsuccessfulOrders, 0);
  const overallRevenue = moderators.reduce((acc, m) => acc + m.stats.totalRevenue, 0);
  const overallFinished = overallSuccessful + overallUnsuccessful;
  const overallSuccessRate =
    overallFinished > 0 ? Math.round((overallSuccessful / overallFinished) * 100) : 0;

  // Filter orders for selected moderator
  const filteredOrders = (selectedModerator?.orders || []).filter((order) => {
    if (orderStatusFilter !== "ALL") {
      if (orderStatusFilter === "DELIVERED" && order.orderStatus !== "DELIVERED") return false;
      if (
        orderStatusFilter === "UNSUCCESSFUL" &&
        order.orderStatus !== "CANCELLED" &&
        order.orderStatus !== "RETURNED"
      )
        return false;
      if (
        orderStatusFilter === "IN_PROGRESS" &&
        (order.orderStatus === "DELIVERED" ||
          order.orderStatus === "CANCELLED" ||
          order.orderStatus === "RETURNED")
      )
        return false;
    }
    if (orderSearchQuery.trim()) {
      const q = orderSearchQuery.toLowerCase();
      const matchNum = order.orderNumber?.toLowerCase().includes(q);
      const matchName = order.customerName?.toLowerCase().includes(q);
      const matchPhone = order.customerPhone?.toLowerCase().includes(q);
      if (!matchNum && !matchName && !matchPhone) return false;
    }
    return true;
  });

  // SVG Pie Chart Generator Helper
  const renderPieChart = (successful: number, unsuccessful: number, inProgress: number) => {
    const total = successful + unsuccessful + inProgress;
    if (total === 0) {
      return (
        <div className="flex flex-col items-center justify-center p-6 bg-slate-50 dark:bg-zinc-800/50 rounded-2xl border border-slate-100 dark:border-zinc-800">
          <div className="w-32 h-32 rounded-full border-4 border-dashed border-slate-200 dark:border-zinc-700 flex items-center justify-center text-slate-400 text-xs text-center p-2">
            এখনো কোনো অর্ডার নেই
          </div>
          <p className="text-xs text-slate-500 mt-3">অর্ডার সম্পন্ন হলে পাই চার্ট দৃশ্যমান হবে</p>
        </div>
      );
    }

    const radius = 60;
    const circumference = 2 * Math.PI * radius; // ~376.99

    const succPercent = Math.round((successful / total) * 100);
    const unsuccPercent = Math.round((unsuccessful / total) * 100);
    const inProgPercent = 100 - succPercent - unsuccPercent;

    const succDash = (successful / total) * circumference;
    const unsuccDash = (unsuccessful / total) * circumference;
    const inProgDash = (inProgress / total) * circumference;

    const succOffset = 0;
    const unsuccOffset = -succDash;
    const inProgOffset = -(succDash + unsuccDash);

    return (
      <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row items-center justify-around gap-6">
        {/* The Interactive SVG Donut / Pie Chart */}
        <div className="relative w-44 h-44 flex items-center justify-center">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 160 160">
            {/* Background Base Ring */}
            <circle
              cx="80"
              cy="80"
              r={radius}
              fill="transparent"
              stroke="#e2e8f0"
              strokeWidth="22"
              className="dark:stroke-zinc-800"
            />

            {/* Successful Slice (Green) */}
            {successful > 0 && (
              <circle
                cx="80"
                cy="80"
                r={radius}
                fill="transparent"
                stroke="#10b981"
                strokeWidth="22"
                strokeDasharray={`${succDash} ${circumference}`}
                strokeDashoffset={succOffset}
                strokeLinecap="round"
                className="transition-all duration-700 ease-out hover:opacity-90"
              />
            )}

            {/* Unsuccessful Slice (Red) */}
            {unsuccessful > 0 && (
              <circle
                cx="80"
                cy="80"
                r={radius}
                fill="transparent"
                stroke="#ef4444"
                strokeWidth="22"
                strokeDasharray={`${unsuccDash} ${circumference}`}
                strokeDashoffset={unsuccOffset}
                strokeLinecap="round"
                className="transition-all duration-700 ease-out hover:opacity-90"
              />
            )}

            {/* In Progress Slice (Orange) */}
            {inProgress > 0 && (
              <circle
                cx="80"
                cy="80"
                r={radius}
                fill="transparent"
                stroke="#f59e0b"
                strokeWidth="22"
                strokeDasharray={`${inProgDash} ${circumference}`}
                strokeDashoffset={inProgOffset}
                strokeLinecap="round"
                className="transition-all duration-700 ease-out hover:opacity-90"
              />
            )}
          </svg>

          {/* Center Info Text */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-2xl font-black text-slate-900 dark:text-white leading-none">
              {succPercent}%
            </span>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-1">
              সাকসেস রেট
            </span>
          </div>
        </div>

        {/* Legend with Metrics Breakdown */}
        <div className="flex-1 w-full max-w-sm space-y-3">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">
            অর্ডার ফলাফল বিশ্লেষণ (পাই চার্ট)
          </h4>

          {/* Successful */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40">
            <div className="flex items-center gap-2.5">
              <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" />
              <div>
                <span className="text-xs font-bold text-emerald-950 dark:text-emerald-200">
                  সফল ডেলিভারি (Delivered)
                </span>
                <span className="block text-[10px] text-emerald-600 font-medium">
                  {succPercent}% অনুপাত
                </span>
              </div>
            </div>
            <span className="text-sm font-black text-emerald-700 dark:text-emerald-400">
              {successful} টি
            </span>
          </div>

          {/* Unsuccessful */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/40">
            <div className="flex items-center gap-2.5">
              <span className="w-3.5 h-3.5 rounded-full bg-rose-500 shadow-sm shadow-rose-500/50" />
              <div>
                <span className="text-xs font-bold text-rose-950 dark:text-rose-200">
                  অসফল / বাতিল (Cancelled)
                </span>
                <span className="block text-[10px] text-rose-600 font-medium">
                  {unsuccPercent}% অনুপাত
                </span>
              </div>
            </div>
            <span className="text-sm font-black text-rose-700 dark:text-rose-400">
              {unsuccessful} টি
            </span>
          </div>

          {/* In Progress */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/40">
            <div className="flex items-center gap-2.5">
              <span className="w-3.5 h-3.5 rounded-full bg-amber-500 shadow-sm shadow-amber-500/50" />
              <div>
                <span className="text-xs font-bold text-amber-950 dark:text-amber-200">
                  চলমান / প্রক্রিয়াকরণ (In Progress)
                </span>
                <span className="block text-[10px] text-amber-600 font-medium">
                  {inProgPercent}% অনুপাত
                </span>
              </div>
            </div>
            <span className="text-sm font-black text-amber-700 dark:text-amber-400">
              {inProgress} টি
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Header / Action Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-zinc-900 p-5 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-orange to-amber-500 flex items-center justify-center text-white shadow-md shadow-brand-orange/20">
            <UserCheck size={24} />
          </div>
          <div>
            <h2 className="text-base font-black text-zinc-900 dark:text-white">
              মডারেটর ট্র্যাকিং ও পারফরম্যান্স (Moderator Track)
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              মডারেটরদের কাজের হিসাব, সাকসেস/আনসাকসেসফুল অর্ডার ট্র্যাকিং এবং অ্যাক্টিভিটি হিস্ট্রি
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => loadModerators()}
            title="রিফ্রেশ"
            className="p-2.5 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 rounded-2xl transition"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>

          <button
            onClick={() => {
              setCreatedCredentials(null);
              setCreateError(null);
              setShowCreateModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-brand-orange hover:bg-brand-orange/90 text-white rounded-2xl text-xs font-extrabold shadow-md shadow-brand-orange/20 transition"
          >
            <UserPlus size={16} />
            <span>নতুন মডারেটর তৈরি করুন</span>
          </button>
        </div>
      </div>

      {/* Global Overview Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="bg-white dark:bg-zinc-900 p-4 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-xs">
          <p className="text-[11px] font-bold text-zinc-400">মোট মডারেটর</p>
          <p className="text-xl font-black text-zinc-900 dark:text-white mt-1">
            {totalModerators} জন
          </p>
        </div>

        <div className="bg-white dark:bg-zinc-900 p-4 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-xs">
          <p className="text-[11px] font-bold text-zinc-400">মোট অর্ডার হ্যান্ডেল্ড</p>
          <p className="text-xl font-black text-zinc-900 dark:text-white mt-1">
            {overallTotalOrders} টি
          </p>
        </div>

        <div className="bg-white dark:bg-zinc-900 p-4 rounded-3xl border border-emerald-100 dark:border-emerald-950/40 bg-emerald-50/20 shadow-xs">
          <p className="text-[11px] font-bold text-emerald-600">সফল ডেলিভারি</p>
          <p className="text-xl font-black text-emerald-700 dark:text-emerald-400 mt-1">
            {overallSuccessful} টি
          </p>
        </div>

        <div className="bg-white dark:bg-zinc-900 p-4 rounded-3xl border border-rose-100 dark:border-rose-950/40 bg-rose-50/20 shadow-xs">
          <p className="text-[11px] font-bold text-rose-600">অসফল / বাতিল</p>
          <p className="text-xl font-black text-rose-700 dark:text-rose-400 mt-1">
            {overallUnsuccessful} টি
          </p>
        </div>

        <div className="bg-white dark:bg-zinc-900 p-4 rounded-3xl border border-brand-orange/20 bg-brand-orange/5 shadow-xs col-span-2 lg:col-span-1">
          <p className="text-[11px] font-bold text-brand-orange">গড় সাকসেস রেট</p>
          <p className="text-xl font-black text-brand-orange mt-1">
            {overallSuccessRate}%
          </p>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* VIEW 1: MODERATOR LIST (DEFAULT)                                          */}
      {/* ========================================================================= */}
      {!selectedModerator && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-1">
            <div>
              <h3 className="text-sm font-black text-zinc-900 dark:text-white flex items-center gap-2">
                <UserCheck size={18} className="text-brand-orange" />
                <span>উপলব্ধ মডারেটরগণ (Available Moderators) — {moderators.length} জন</span>
              </h3>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                মডারেটরের নামের উপর ক্লিক করে বিস্তারিত কাজ, অর্ডার রেকর্ড ও পাই চার্ট দেখুন
              </p>
            </div>

            <button
              onClick={() => {
                setCreatedCredentials(null);
                setCreateError(null);
                setShowCreateModal(true);
              }}
              className="px-4 py-2 bg-brand-orange hover:bg-orange-600 text-white rounded-xl text-xs font-extrabold shadow-sm transition inline-flex items-center gap-1.5"
            >
              <UserPlus size={14} />
              <span>+ নতুন মডারেটর তৈরি করুন</span>
            </button>
          </div>

          {loading ? (
            <div className="p-16 flex flex-col items-center justify-center gap-3 bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-100 dark:border-zinc-800">
              <RefreshCw className="w-8 h-8 text-brand-orange animate-spin" />
              <p className="text-xs font-bold text-zinc-500">মডারেটর তথ্য লোড হচ্ছে...</p>
            </div>
          ) : moderators.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-100 dark:border-zinc-800 space-y-3">
              <div className="w-16 h-16 rounded-full bg-orange-50 dark:bg-orange-950/40 text-brand-orange flex items-center justify-center mx-auto">
                <UserCheck size={32} />
              </div>
              <h4 className="text-base font-black text-zinc-900 dark:text-white">
                কোনো মডারেটর অ্যাকাউন্ট তৈরি করা নেই
              </h4>
              <p className="text-xs text-zinc-400 max-w-md mx-auto">
                আপনার কর্মীদের জন্য ইউজার আইডি ও পাসওয়ার্ড তৈরি করে দিন। তারা মডারেটর প্যানেলে লগইন করে অর্ডার ও প্রোডাক্ট পরিচালনা করতে পারবে।
              </p>
              <button
                onClick={() => {
                  setCreatedCredentials(null);
                  setCreateError(null);
                  setShowCreateModal(true);
                }}
                className="mt-2 px-6 py-3 bg-brand-orange hover:bg-orange-600 text-white rounded-2xl text-xs font-black shadow-lg shadow-brand-orange/30 inline-flex items-center gap-2 transition cursor-pointer"
              >
                <UserPlus size={16} />
                <span>নতুন মডারেটর তৈরি করুন (Create a New Moderator)</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {moderators.map((mod) => (
                <div
                  key={mod.id}
                  onClick={() => {
                    setSelectedModerator(mod);
                    setOrderStatusFilter("ALL");
                    setOrderSearchQuery("");
                  }}
                  className="group bg-white dark:bg-zinc-900 hover:border-brand-orange/60 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-5 shadow-xs transition-all cursor-pointer flex flex-col justify-between hover:shadow-lg hover:shadow-brand-orange/5"
                >
                  <div>
                    {/* Top User Info */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-2xl bg-orange-100 dark:bg-orange-950/40 text-brand-orange font-black flex items-center justify-center text-sm border border-orange-200/60 dark:border-orange-900/40">
                          {mod.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <h4 className="text-sm font-black text-zinc-900 dark:text-white group-hover:text-brand-orange transition-colors">
                            {mod.name}
                          </h4>
                          <span className="text-[11px] font-mono text-brand-orange font-bold">
                            @{mod.username}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                          {mod.stats.successRate}% সাকসেস
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setModeratorToDelete(mod);
                          }}
                          title="মডারেটর রিমুভ করুন"
                          className="p-1.5 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition cursor-pointer"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    {/* Contact Badges */}
                    <div className="mt-3.5 space-y-1 text-[11px] text-zinc-500">
                      {mod.phone_number && (
                        <div className="flex items-center gap-1.5 font-mono">
                          <Phone size={12} className="text-zinc-400" />
                          <span>{mod.phone_number}</span>
                        </div>
                      )}
                      {mod.email && (
                        <div className="flex items-center gap-1.5 truncate">
                          <Mail size={12} className="text-zinc-400" />
                          <span>{mod.email}</span>
                        </div>
                      )}
                    </div>

                    {/* Mini Stats Grid */}
                    <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800/80 text-center">
                      <div className="p-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/50">
                        <span className="text-[10px] text-zinc-400 block font-bold">মোট অর্ডার</span>
                        <span className="text-xs font-black text-zinc-800 dark:text-white">
                          {mod.stats.totalOrders}
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20">
                        <span className="text-[10px] text-emerald-600 block font-bold">সফল</span>
                        <span className="text-xs font-black text-emerald-700 dark:text-emerald-400">
                          {mod.stats.successfulOrders}
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-rose-50/60 dark:bg-rose-950/20">
                        <span className="text-[10px] text-rose-600 block font-bold">বাতিল</span>
                        <span className="text-xs font-black text-rose-700 dark:text-rose-400">
                          {mod.stats.unsuccessfulOrders}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer Call to Action */}
                  <div className="mt-4 pt-3 flex items-center justify-between text-xs font-bold text-brand-orange border-t border-zinc-50 dark:border-zinc-800/50">
                    <span>কাজের বিস্তারিত ও পাই চার্ট</span>
                    <span className="group-hover:translate-x-1 transition-transform">→</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW 2: SELECTED MODERATOR DETAILED BREAKDOWN & PIE CHART                 */}
      {/* ========================================================================= */}
      {selectedModerator && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Back Button & Moderator Info Header */}
          <div className="bg-white dark:bg-zinc-900 p-5 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setSelectedModerator(null)}
                className="p-2.5 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 rounded-2xl transition flex items-center gap-1.5 text-xs font-bold"
              >
                <ArrowLeft size={16} />
                <span>মডারেটর তালিকায় ফিরে যান</span>
              </button>

              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-black text-zinc-900 dark:text-white">
                    {selectedModerator.name}
                  </h3>
                  <span className="text-xs font-mono font-bold text-brand-orange bg-orange-50 dark:bg-orange-950/40 px-2 py-0.5 rounded-lg">
                    @{selectedModerator.username}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs text-zinc-500 mt-1">
                  <span>ফোন: {selectedModerator.phone_number || "প্রদান করা হয়নি"}</span>
                  <span>•</span>
                  <span>
                    যুক্ত হয়েছেন:{" "}
                    {new Date(selectedModerator.createdAt).toLocaleDateString("bn-BD", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                {selectedModerator.stats.successRate}% সার্বিক সাফল্য
              </span>
              <button
                type="button"
                onClick={() => setModeratorToDelete(selectedModerator)}
                className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/40 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Trash2 size={14} />
                <span>মডারেটর রিমুভ করুন</span>
              </button>
            </div>
          </div>

          {/* Metric Cards for this Moderator */}
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="bg-white dark:bg-zinc-900 p-4 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-xs">
              <span className="text-[10px] font-bold text-zinc-400 block">মোট হ্যান্ডেলকৃত</span>
              <span className="text-xl font-black text-zinc-900 dark:text-white mt-1 block">
                {selectedModerator.stats.totalOrders} টি
              </span>
            </div>

            <div className="bg-white dark:bg-zinc-900 p-4 rounded-3xl border border-emerald-100 dark:border-emerald-950/40 bg-emerald-50/20 shadow-xs">
              <span className="text-[10px] font-bold text-emerald-600 block">সফল ডেলিভারি</span>
              <span className="text-xl font-black text-emerald-700 dark:text-emerald-400 mt-1 block">
                {selectedModerator.stats.successfulOrders} টি
              </span>
            </div>

            <div className="bg-white dark:bg-zinc-900 p-4 rounded-3xl border border-rose-100 dark:border-rose-950/40 bg-rose-50/20 shadow-xs">
              <span className="text-[10px] font-bold text-rose-600 block">অসফল / বাতিল</span>
              <span className="text-xl font-black text-rose-700 dark:text-rose-400 mt-1 block">
                {selectedModerator.stats.unsuccessfulOrders} টি
              </span>
            </div>

            <div className="bg-white dark:bg-zinc-900 p-4 rounded-3xl border border-amber-100 dark:border-amber-950/40 bg-amber-50/20 shadow-xs">
              <span className="text-[10px] font-bold text-amber-600 block">চলমান প্রসেসিং</span>
              <span className="text-xl font-black text-amber-700 dark:text-amber-400 mt-1 block">
                {selectedModerator.stats.inProgressOrders} টি
              </span>
            </div>

            <div className="bg-white dark:bg-zinc-900 p-4 rounded-3xl border border-brand-orange/20 bg-brand-orange/5 shadow-xs">
              <span className="text-[10px] font-bold text-brand-orange block">সাকসেস রেট</span>
              <span className="text-xl font-black text-brand-orange mt-1 block">
                {selectedModerator.stats.successRate}%
              </span>
            </div>

            <div className="bg-white dark:bg-zinc-900 p-4 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-xs">
              <span className="text-[10px] font-bold text-zinc-400 block">ডেলিভারড সেলস</span>
              <span className="text-lg font-black text-zinc-900 dark:text-white mt-1 block">
                {selectedModerator.stats.totalRevenue.toLocaleString()} ৳
              </span>
            </div>
          </div>

          {/* ===================================================================== */}
          {/* INTERACTIVE PIE CHART SECTION                                         */}
          {/* ===================================================================== */}
          <div className="space-y-2">
            <h4 className="text-xs font-black uppercase tracking-wider text-zinc-400">
              পারফরম্যান্স পাই চার্ট (Pie Chart)
            </h4>
            {renderPieChart(
              selectedModerator.stats.successfulOrders,
              selectedModerator.stats.unsuccessfulOrders,
              selectedModerator.stats.inProgressOrders
            )}
          </div>

          {/* ===================================================================== */}
          {/* ORDERS HANDLED BY THIS MODERATOR                                      */}
          {/* ===================================================================== */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <div>
                <h4 className="text-sm font-black text-zinc-900 dark:text-white">
                  মডারেটরের অর্ডার হিস্ট্রি ({selectedModerator.orders.length})
                </h4>
                <p className="text-xs text-zinc-500">
                  এই মডারেটর যেসকল অর্ডার হ্যান্ডেল ও স্ট্যাটাস আপডেট করেছেন
                </p>
              </div>

              {/* Status Tabs Filter */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: "ALL", label: "সব" },
                  { id: "DELIVERED", label: "সফল (Delivered)" },
                  { id: "UNSUCCESSFUL", label: "বাতিল (Cancelled)" },
                  { id: "IN_PROGRESS", label: "চলমান (In Progress)" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setOrderStatusFilter(tab.id)}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
                      orderStatusFilter === tab.id
                        ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                        : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Orders Table */}
            {filteredOrders.length === 0 ? (
              <div className="p-8 text-center text-xs text-zinc-400">
                এই ক্যাটাগরিতে কোনো অর্ডার পাওয়া যায়নি।
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-zinc-50 dark:bg-zinc-800/50 text-zinc-400 font-bold uppercase text-[10px] tracking-wider border-b border-zinc-100 dark:border-zinc-800">
                      <th className="py-2.5 px-3">অর্ডার নং</th>
                      <th className="py-2.5 px-3">তারিখ</th>
                      <th className="py-2.5 px-3">গ্রাহক</th>
                      <th className="py-2.5 px-3">টাকার পরিমাণ</th>
                      <th className="py-2.5 px-3">স্ট্যাটাস</th>
                      <th className="py-2.5 px-3 text-right">ক্যাশ মেমো</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                    {filteredOrders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/30">
                        <td className="py-3 px-3 font-mono font-bold text-zinc-900 dark:text-white">
                          #{ord.orderNumber}
                        </td>
                        <td className="py-3 px-3 text-zinc-500">
                          {new Date(ord.createdAt).toLocaleDateString("bn-BD")}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-zinc-800 dark:text-zinc-200">
                            {ord.customerName}
                          </div>
                          <div className="text-[10px] text-zinc-400 font-mono">
                            {ord.customerPhone}
                          </div>
                        </td>
                        <td className="py-3 px-3 font-bold text-zinc-900 dark:text-white">
                          {Number(ord.totalAmount).toLocaleString()} ৳
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              ord.orderStatus === "DELIVERED"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : ord.orderStatus === "CANCELLED" || ord.orderStatus === "RETURNED"
                                ? "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                                : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                            }`}
                          >
                            {ord.orderStatus}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <button
                            onClick={() => setSelectedInvoiceOrder(ord)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-orange-50 hover:bg-orange-100 text-brand-orange rounded-lg font-bold text-[11px] transition"
                          >
                            <FileText size={12} />
                            <span>মেমো</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* ===================================================================== */}
          {/* MODERATOR ACTION LOG TIMELINE                                         */}
          {/* ===================================================================== */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <Activity size={18} className="text-brand-orange" />
              <div>
                <h4 className="text-sm font-black text-zinc-900 dark:text-white">
                  কাজের বিস্তারিত হিস্ট্রি ও অ্যাকশন লগ (Activity Timeline)
                </h4>
                <p className="text-xs text-zinc-500">
                  মডারেটরের প্রতিটি স্ট্যাটাস আপডেট, প্রোডাক্ট আপলোড এবং কুপন তৈরির রিয়েল-টাইম লগ
                </p>
              </div>
            </div>

            {selectedModerator.actions.length === 0 ? (
              <div className="p-8 text-center text-xs text-zinc-400">
                এখনো কোনো অ্যাকশন লগ রেকর্ড হয়নি।
              </div>
            ) : (
              <div className="space-y-3">
                {selectedModerator.actions.map((act) => (
                  <div
                    key={act.id}
                    className="flex items-start gap-3 p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-100 dark:border-zinc-800"
                  >
                    <div className="w-8 h-8 rounded-xl bg-orange-100 dark:bg-orange-950/50 text-brand-orange flex items-center justify-center shrink-0 mt-0.5">
                      {act.actionType === "ORDER_STATUS_UPDATE" ? (
                        <Package size={16} />
                      ) : act.actionType === "PRODUCT_CREATE" ? (
                        <ShoppingBag size={16} />
                      ) : (
                        <Tag size={16} />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-zinc-900 dark:text-white">
                          {act.details}
                        </span>
                        <span className="text-[10px] text-zinc-400 shrink-0">
                          {new Date(act.createdAt).toLocaleDateString("bn-BD", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>

                      <div className="mt-1 flex items-center gap-2 text-[10px] text-zinc-500">
                        <span className="font-mono bg-zinc-200/60 dark:bg-zinc-700/60 px-1.5 py-0.2 rounded font-semibold">
                          {act.actionType}
                        </span>
                        {act.entityId && (
                          <span className="font-mono text-zinc-400">ID: {act.entityId.slice(-8)}</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: CREATE NEW MODERATOR                                               */}
      {/* ========================================================================= */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <UserPlus size={20} className="text-brand-orange" />
                <h3 className="text-sm font-black text-zinc-900 dark:text-white">
                  নতুন মডারেটর অ্যাকাউন্ট তৈরি করুন
                </h3>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-white p-1"
              >
                ✕
              </button>
            </div>

            {/* Created Success Display with Copyable Credentials */}
            {createdCredentials ? (
              <div className="space-y-4 py-2">
                <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/40 text-emerald-900 dark:text-emerald-200 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-xs">
                    <CheckCircle2 size={16} className="text-emerald-600" />
                    <span>মডারেটর অ্যাকাউন্ট সফলভাবে তৈরি হয়েছে!</span>
                  </div>
                  <p className="text-[11px] text-emerald-800 dark:text-emerald-300">
                    নিচের তথ্যগুলো সংরক্ষণ করুন এবং মডারেটর কর্মীকে প্রদান করুন:
                  </p>

                  <div className="bg-white dark:bg-zinc-900 p-3 rounded-xl border border-emerald-200 dark:border-zinc-800 space-y-1.5 text-xs font-mono">
                    <div>
                      <span className="text-zinc-400">নাম: </span>
                      <span className="font-bold text-zinc-900 dark:text-white">
                        {createdCredentials.name}
                      </span>
                    </div>
                    <div>
                      <span className="text-zinc-400">ইউজার আইডি: </span>
                      <span className="font-bold text-brand-orange">{createdCredentials.username}</span>
                    </div>
                    <div>
                      <span className="text-zinc-400">পাসওয়ার্ড: </span>
                      <span className="font-bold text-zinc-900 dark:text-white">
                        {createdCredentials.pass}
                      </span>
                    </div>
                    <div>
                      <span className="text-zinc-400">লগইন লিঙ্ক: </span>
                      <span className="text-[11px] text-zinc-500 font-sans">
                        {typeof window !== "undefined" ? `${window.location.origin}/signin` : "/signin"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={handleCopyCredentials}
                    className="flex-1 py-2.5 px-3 bg-brand-orange text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-brand-orange/20"
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copied ? "কপি সম্পন্ন!" : "লগইন তথ্য কপি করুন"}</span>
                  </button>
                  <button
                    onClick={() => {
                      setCreatedCredentials(null);
                      setShowCreateModal(false);
                    }}
                    className="py-2.5 px-4 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 rounded-xl text-xs font-bold"
                  >
                    সম্পন্ন
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreateSubmit} className="space-y-3.5 text-xs">
                {createError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[11px] font-semibold">
                    {createError}
                  </div>
                )}

                <div>
                  <label className="block font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                    মডারেটরের নাম *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="যেমন: মোঃ সাব্বির আহমেদ"
                    value={createForm.name}
                    onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                    className="w-full px-3 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange"
                  />
                </div>

                <div>
                  <label className="block font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                    ইউজার আইডি (Username) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="যেমন: sabbir26, mod_rahim"
                    value={createForm.username}
                    onChange={(e) =>
                      setCreateForm({
                        ...createForm,
                        username: e.target.value.toLowerCase().replace(/\s+/g, ""),
                      })
                    }
                    className="w-full px-3 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange"
                  />
                  <span className="text-[10px] text-zinc-400 mt-0.5 block">
                    মডারেটর এই আইডি দিয়ে ওয়েবসাইটে লগইন করবে।
                  </span>
                </div>

                <div>
                  <label className="block font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                    লগইন পাসওয়ার্ড *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={4}
                    placeholder="কমপক্ষে ৪ অক্ষরের পাসওয়ার্ড"
                    value={createForm.password}
                    onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                    className="w-full px-3 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                      মোবাইল নম্বর (ঐচ্ছিক)
                    </label>
                    <input
                      type="tel"
                      placeholder="017XXXXXXXX"
                      value={createForm.phone_number}
                      onChange={(e) => setCreateForm({ ...createForm, phone_number: e.target.value })}
                      className="w-full px-3 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                      ইমেইল (ঐচ্ছিক)
                    </label>
                    <input
                      type="email"
                      placeholder="mod@grihokathon.com"
                      value={createForm.email}
                      onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                      className="w-full px-3 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange"
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="flex-1 py-2.5 text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 rounded-xl font-bold"
                  >
                    বাতিল
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="flex-1 py-2.5 bg-brand-orange hover:bg-brand-orange/90 text-white rounded-xl font-extrabold shadow-md shadow-brand-orange/20 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {creating && <RefreshCw size={14} className="animate-spin" />}
                    <span>অ্যাকাউন্ট তৈরি করুন</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Delete Moderator Confirmation Modal */}
      {moderatorToDelete && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle size={24} />
            </div>

            <div className="text-center">
              <h3 className="text-base font-black text-zinc-900 dark:text-white">
                মডারেটর রিমুভ নিশ্চিতকরণ
              </h3>
              <p className="text-xs text-zinc-500 mt-1">
                আপনি কি নিশ্চিত যে আপনি <strong className="text-zinc-800 dark:text-zinc-200">{moderatorToDelete.name}</strong> (@{moderatorToDelete.username}) কে মডারেটর থেকে স্থায়ীভাবে অপসারণ করতে চান?
              </p>
            </div>

            <div className="p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 rounded-xl text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed">
              ⚠️ তিনি আর মডারেটর হিসেবে লগইন করতে পারবেন না। তবে এই মডারেটরের প্রসেস করা সমস্ত পূর্বের অর্ডার ডাটাবেজে অক্ষত থাকবে।
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setModeratorToDelete(null)}
                className="flex-1 py-2.5 text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 rounded-xl text-xs font-bold transition cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => handleDeleteModerator(moderatorToDelete.id)}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black shadow-md shadow-rose-600/20 transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {deleting && <RefreshCw size={13} className="animate-spin" />}
                <span>{deleting ? "মুছে ফেলা হচ্ছে..." : "হ্যাঁ, রিমুভ করুন"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cash Memo Invoice Modal */}
      {selectedInvoiceOrder && (
        <InvoiceModal
          order={selectedInvoiceOrder}
          onClose={() => setSelectedInvoiceOrder(null)}
        />
      )}
    </div>
  );
}
