"use client";

import React, { useState, useEffect } from "react";
import {
  Users,
  Search,
  Phone,
  Mail,
  MapPin,
  ShoppingBag,
  ExternalLink,
  RefreshCw,
  UserCheck,
  Calendar,
  X,
  CreditCard,
  CheckCircle2,
  Clock,
  XCircle,
} from "lucide-react";

interface CustomerOrder {
  id: string;
  orderNumber: string;
  totalAmount: number;
  orderStatus: string;
  createdAt: string;
}

interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  address: string;
  totalOrders: number;
  totalSpent: number;
  isRegistered: boolean;
  createdAt: string;
  lastOrderAt: string | null;
  orders: CustomerOrder[];
}

interface CustomerStats {
  totalCustomers: number;
  registeredCount: number;
  repeatCount: number;
  repeatRate: number;
  averageLtv: number;
}

export default function CustomersManagement({ onSelectOrder }: { onSelectOrder?: (orderNumber: string) => void }) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [stats, setStats] = useState<CustomerStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [filterType, setFilterType] = useState<"ALL" | "REGISTERED" | "REPEAT">("ALL");
  const [syncingSteadfast, setSyncingSteadfast] = useState(false);
  const [syncMessage, setSyncMessage] = useState("");

  const handleSyncSteadfast = async () => {
    try {
      setSyncingSteadfast(true);
      setSyncMessage("");
      const res = await fetch("/api/admin/steadfast/sync-customers", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        setSyncMessage(`সফলভাবে ${data.data?.uniqueBuyers || 0} জন বায়ারের ডাটা সিঙ্ক হয়েছে!`);
        await loadCustomers();
      } else {
        alert(data.message || "সিঙ্ক করতে ব্যর্থ হয়েছে।");
      }
    } catch (e) {
      console.error("Steadfast sync error:", e);
      alert("Steadfast থেকে তথ্য সিঙ্ক করার সময় সমস্যা হয়েছে।");
    } finally {
      setSyncingSteadfast(false);
      setTimeout(() => setSyncMessage(""), 5000);
    }
  };

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/customers");
      const data = await res.json();
      if (data.success) {
        setCustomers(data.customers);
        setStats(data.stats);
      }
    } catch (e) {
      console.error("Failed to load customers:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const filteredCustomers = customers.filter((c) => {
    if (filterType === "REGISTERED" && !c.isRegistered) return false;
    if (filterType === "REPEAT" && c.totalOrders <= 1) return false;

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      (c.email && c.email.toLowerCase().includes(q)) ||
      c.address.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Top Header Card */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-zinc-900 p-5 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-xs">
        <div>
          <h2 className="text-base font-black text-zinc-900 dark:text-white flex items-center gap-2">
            <Users size={20} className="text-brand-orange" />
            <span>কাস্টমার ডিরেক্টরি ও অর্ডার হিস্টোরি (Customer Information)</span>
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5 font-medium">
            নিবন্ধিত ইউজার ও ক্রেতাদের তথ্য, মোবাইল নম্বর, ঠিকানা, মোট অর্ডারের সংখ্যা ও লাইফটাইম ভ্যালু
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {syncMessage && (
            <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-3 py-1.5 rounded-xl border border-emerald-300 animate-in fade-in">
              {syncMessage}
            </span>
          )}
          <button
            onClick={handleSyncSteadfast}
            disabled={syncingSteadfast}
            className="flex items-center gap-1.5 bg-brand-orange hover:bg-orange-600 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition shadow-sm disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw size={13} className={syncingSteadfast ? "animate-spin" : ""} />
            <span>{syncingSteadfast ? "Steadfast সিঙ্ক হচ্ছে..." : "Steadfast থেকে কাস্টমার সিঙ্ক"}</span>
          </button>
          <button
            onClick={loadCustomers}
            disabled={loading}
            className="flex items-center gap-1.5 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 px-3.5 py-2 rounded-xl text-xs font-bold transition disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw size={13} className={loading ? "animate-spin text-brand-orange" : ""} />
            <span>রিফ্রেশ</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Overview */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-5 shadow-xs">
            <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">মোট কাস্টমার সংখ্যা</p>
            <h4 className="text-2xl font-black text-zinc-900 dark:text-white mt-1">
              {stats.totalCustomers.toLocaleString()} <span className="text-xs font-bold text-zinc-400">জন</span>
            </h4>
            <p className="text-[10px] text-zinc-400 mt-1 font-medium">ওয়েবসাইটে অর্ডারকারী ও ইউজার</p>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-5 shadow-xs">
            <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">নিবন্ধিত অ্যাকাউন্ট</p>
            <h4 className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-1">
              {stats.registeredCount.toLocaleString()} <span className="text-xs font-bold text-zinc-400">জন</span>
            </h4>
            <p className="text-[10px] text-zinc-400 mt-1 font-medium">লগইন প্রোফাইলধারী ইউজার</p>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-5 shadow-xs">
            <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">রিপিট ক্রেতা (Repeat Buyers)</p>
            <h4 className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
              {stats.repeatCount.toLocaleString()} <span className="text-xs font-bold text-zinc-400">জন ({stats.repeatRate}%)</span>
            </h4>
            <p className="text-[10px] text-zinc-400 mt-1 font-medium">একাধিকবার অর্ডারকারী গ্রাহক</p>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-5 shadow-xs">
            <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">গড় কাস্টমার ভ্যালু (Avg LTV)</p>
            <h4 className="text-2xl font-black text-brand-orange mt-1">
              ৳{stats.averageLtv.toLocaleString()}
            </h4>
            <p className="text-[10px] text-zinc-400 mt-1 font-medium">প্রতি গ্রাহকের গড় মোট কেনাকাটা</p>
          </div>
        </div>
      )}

      {/* Search and Filters Bar */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-4 shadow-xs flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="নাম, মোবাইল নম্বর, ইমেইল অথবা ঠিকানা দিয়ে খুঁজুন..."
            className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl pl-9 pr-4 py-2 text-xs font-semibold outline-none focus:border-brand-orange transition"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setFilterType("ALL")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
              filterType === "ALL"
                ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300"
            }`}
          >
            সকল গ্রাহক ({customers.length})
          </button>
          <button
            onClick={() => setFilterType("REGISTERED")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
              filterType === "REGISTERED"
                ? "bg-blue-600 text-white"
                : "bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/40 dark:text-blue-400"
            }`}
          >
            নিবন্ধিত ({stats?.registeredCount || 0})
          </button>
          <button
            onClick={() => setFilterType("REPEAT")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
              filterType === "REPEAT"
                ? "bg-emerald-600 text-white"
                : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-400"
            }`}
          >
            রিপিট ক্রেতা ({stats?.repeatCount || 0})
          </button>
        </div>
      </div>

      {/* Customers Table */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-6 shadow-xs">
        {loading ? (
          <div className="py-20 text-center text-xs text-zinc-400 font-bold animate-pulse">
            কাস্টমার তালিকা লোড হচ্ছে...
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="py-20 text-center text-xs text-zinc-400 font-semibold border border-dashed rounded-2xl">
            কোনো কাস্টমার পাওয়া যায়নি।
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-semibold text-zinc-655 dark:text-zinc-345 border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-zinc-100 dark:border-zinc-800 text-[10px] text-zinc-400 font-bold uppercase tracking-wider">
                  <th className="pb-3 pr-3">গ্রাহকের নাম ও প্রোফাইল</th>
                  <th className="pb-3 pr-3">মোবাইল ফোন</th>
                  <th className="pb-3 pr-3">ইমেইল</th>
                  <th className="pb-3 pr-3">ঠিকানা / ডেলিভারি এরিয়া</th>
                  <th className="pb-3 pr-3 text-center">মোট অর্ডার</th>
                  <th className="pb-3 pr-3 text-right">মোট ক্রয় (LTV)</th>
                  <th className="pb-3 text-right">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {filteredCustomers.map((c) => (
                  <tr key={c.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/20 transition">
                    
                    {/* Name & Badge */}
                    <td className="py-3.5 pr-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-orange-100 dark:bg-orange-950/40 text-brand-orange flex items-center justify-center font-black text-xs shrink-0">
                          {c.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-extrabold text-zinc-900 dark:text-white flex items-center gap-1.5">
                            <span>{c.name}</span>
                            {c.isRegistered && (
                              <span className="bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400 text-[9px] px-1.5 py-0.2 rounded font-bold">
                                ইউজার
                              </span>
                            )}
                          </p>
                          <p className="text-[10px] text-zinc-400">
                            {c.lastOrderAt
                              ? `সর্বশেষ অর্ডার: ${new Date(c.lastOrderAt).toLocaleDateString("bn-BD")}`
                              : "কোনো অর্ডার নেই"}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Phone */}
                    <td className="py-3.5 pr-3">
                      <a
                        href={`tel:${c.phone}`}
                        className="text-zinc-800 dark:text-zinc-200 font-bold hover:text-brand-orange flex items-center gap-1 transition"
                      >
                        <Phone size={12} className="text-zinc-400" />
                        <span>{c.phone}</span>
                      </a>
                    </td>

                    {/* Email */}
                    <td className="py-3.5 pr-3">
                      {c.email ? (
                        <a
                          href={`mailto:${c.email}`}
                          className="text-zinc-600 dark:text-zinc-300 hover:text-brand-orange flex items-center gap-1 transition truncate max-w-[140px]"
                        >
                          <Mail size={12} className="text-zinc-400 shrink-0" />
                          <span className="truncate">{c.email}</span>
                        </a>
                      ) : (
                        <span className="text-zinc-400 text-[10px]">উপলব্ধ নয়</span>
                      )}
                    </td>

                    {/* Address */}
                    <td className="py-3.5 pr-3 max-w-[160px]">
                      <div className="flex items-start gap-1 text-[11px] text-zinc-600 dark:text-zinc-300">
                        <MapPin size={12} className="text-zinc-400 shrink-0 mt-0.5" />
                        <span className="truncate">{c.address || "ঠিকানা দেওয়া হয়নি"}</span>
                      </div>
                    </td>

                    {/* Total Orders */}
                    <td className="py-3.5 pr-3 text-center">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-black ${
                        c.totalOrders > 1
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
                          : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                      }`}>
                        {c.totalOrders} টি
                      </span>
                    </td>

                    {/* Total Spent */}
                    <td className="py-3.5 pr-3 text-right">
                      <span className="font-extrabold text-zinc-900 dark:text-white">
                        ৳{c.totalSpent.toLocaleString()}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 text-right">
                      <button
                        onClick={() => setSelectedCustomer(c)}
                        className="bg-zinc-100 hover:bg-brand-orange hover:text-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 px-3 py-1.5 rounded-xl text-[10px] font-extrabold transition"
                      >
                        অর্ডার ইতিহাস ➔
                      </button>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Customer Orders History Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 w-full max-w-lg shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col">
            
            {/* Modal Header */}
            <div className="flex justify-between items-start border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <div>
                <h3 className="text-sm font-black text-zinc-900 dark:text-white flex items-center gap-2">
                  <UserCheck size={16} className="text-brand-orange" />
                  <span>{selectedCustomer.name} - এর অর্ডার হিস্টোরি</span>
                </h3>
                <p className="text-[11px] text-zinc-400 font-semibold mt-0.5">
                  ফোন: {selectedCustomer.phone} {selectedCustomer.email ? `• ${selectedCustomer.email}` : ""}
                </p>
              </div>
              <button
                onClick={() => setSelectedCustomer(null)}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 p-1"
              >
                <X size={16} />
              </button>
            </div>

            {/* Customer Summary Card */}
            <div className="grid grid-cols-2 gap-3 p-3 bg-zinc-50 dark:bg-zinc-950 rounded-2xl border border-zinc-100 dark:border-zinc-800 text-xs">
              <div>
                <span className="text-zinc-400 block text-[10px] font-bold uppercase">মোট অর্ডার:</span>
                <span className="font-extrabold text-zinc-900 dark:text-white text-sm">{selectedCustomer.totalOrders} টি</span>
              </div>
              <div>
                <span className="text-zinc-400 block text-[10px] font-bold uppercase">মোট কেনাকাটা (LTV):</span>
                <span className="font-extrabold text-brand-orange text-sm">৳{selectedCustomer.totalSpent.toLocaleString()}</span>
              </div>
            </div>

            {/* Address */}
            <div className="text-xs text-zinc-500 flex items-start gap-1.5">
              <MapPin size={13} className="text-zinc-400 shrink-0 mt-0.5" />
              <span><strong>ঠিকানা:</strong> {selectedCustomer.address || "ঠিকানা উল্লেখ নেই"}</span>
            </div>

            {/* Orders List */}
            <div className="flex-1 overflow-y-auto space-y-2 pt-2 pr-1">
              <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">অর্ডার তালিকা:</p>
              {selectedCustomer.orders.length === 0 ? (
                <p className="text-xs text-zinc-400 py-6 text-center">কোনো অর্ডার রেকর্ড পাওয়া যায়নি</p>
              ) : (
                selectedCustomer.orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-100 dark:border-zinc-800 flex justify-between items-center text-xs"
                  >
                    <div>
                      <p className="font-black text-zinc-900 dark:text-white flex items-center gap-1.5">
                        <span>#{ord.orderNumber}</span>
                        <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold ${
                          ord.orderStatus === "DELIVERED"
                            ? "bg-emerald-100 text-emerald-700"
                            : ord.orderStatus === "CANCELLED"
                            ? "bg-rose-100 text-rose-600"
                            : "bg-amber-100 text-amber-700"
                        }`}>
                          {ord.orderStatus}
                        </span>
                      </p>
                      <p className="text-[10px] text-zinc-400 mt-0.5 flex items-center gap-1">
                        <Calendar size={10} />
                        <span>{new Date(ord.createdAt).toLocaleString("bn-BD")}</span>
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="font-black text-brand-orange text-sm">৳{ord.totalAmount.toLocaleString()}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Modal Footer */}
            <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 text-right">
              <button
                onClick={() => setSelectedCustomer(null)}
                className="bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-white dark:text-zinc-900 font-bold text-xs px-4 py-2 rounded-xl transition"
              >
                বন্ধ করুন
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
