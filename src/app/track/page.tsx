"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { 
  Package, 
  Search, 
  MapPin, 
  Truck, 
  Clock, 
  FileText, 
  Printer, 
  ChevronRight, 
  ShoppingBag, 
  CheckCircle2, 
  AlertCircle,
  Phone,
  User,
  ArrowRight,
  RefreshCw
} from "lucide-react";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import InvoiceModal from "@/components/InvoiceModal";

export default function TrackOrderPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [searchVal, setSearchVal] = useState("");
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [customerOrders, setCustomerOrders] = useState<any[]>([]);
  const [errorMsg, setErrorMsg] = useState("");

  // Invoice modal
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState<any | null>(null);

  // If user is logged in, automatically load their previous orders
  useEffect(() => {
    if (user?.id || user?.phone_number) {
      loadOrdersByAuth();
    }
  }, [user]);

  const loadOrdersByAuth = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const url = user?.id 
        ? `/api/customer/orders?userId=${user.id}&phone=${encodeURIComponent(user?.phone_number || "")}`
        : `/api/customer/orders?phone=${encodeURIComponent(user?.phone_number || "")}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success && data.orders) {
        setCustomerOrders(data.orders);
        setSearched(true);
      }
    } catch (err) {
      console.error("Failed to load user orders", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchVal.trim();
    if (!query) return;

    // If query starts with order prefix or looks like single order id
    if (query.toUpperCase().startsWith("BD-") || query.length >= 15) {
      router.push(`/order/${query}`);
      return;
    }

    // Otherwise treat as phone number and fetch all customer's orders history
    setLoading(true);
    setErrorMsg("");
    setSearched(true);

    try {
      const res = await fetch(`/api/customer/orders?phone=${encodeURIComponent(query)}`);
      const data = await res.json();
      if (data.success) {
        if (data.orders.length === 0) {
          // If no batch found, try single order lookup
          router.push(`/order/${query}`);
        } else {
          setCustomerOrders(data.orders);
        }
      } else {
        setErrorMsg(data.error || "অর্ডার খুঁজে পাওয়া যায়নি।");
      }
    } catch (err) {
      setErrorMsg("সার্ভারের সাথে সংযোগ স্থাপন করা যায়নি।");
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "DELIVERED":
        return "bg-emerald-500/10 text-emerald-600 border-emerald-500/20";
      case "SHIPPED":
        return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      case "PROCESSING":
        return "bg-amber-500/10 text-amber-600 border-amber-500/20";
      case "CANCELLED":
        return "bg-rose-500/10 text-rose-600 border-rose-500/20";
      default:
        return "bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300";
    }
  };

  const getStatusLabelBengali = (status: string) => {
    switch (status) {
      case "PENDING":
        return "পেন্ডিং (অপেক্ষমান)";
      case "PROCESSING":
        return "প্রসেসিং (প্যাকিং চলছে)";
      case "SHIPPED":
        return "শিপড (ডেলিভারিতে আছে)";
      case "DELIVERED":
        return "ডেলিভার্ড (সম্পন্ন হয়েছে)";
      case "CANCELLED":
        return "বাতিল করা হয়েছে";
      default:
        return status;
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <Navbar />

      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full space-y-10">
        
        {/* Hero Search Section */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#041f1e] via-zinc-900 to-zinc-950 text-white p-6 sm:p-12 shadow-2xl border border-zinc-800">
          <div className="absolute top-0 right-0 w-96 h-96 bg-brand-orange/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="relative z-10 max-w-2xl mx-auto text-center space-y-4">
            <div className="inline-flex items-center gap-2 bg-brand-orange/20 text-brand-orange px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider">
              <Package size={14} />
              <span>কাস্টমার ড্যাশবোর্ড ও অর্ডার ট্র্যাকিং</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
              আপনার অর্ডারের বর্তমান অবস্থা জানুন
            </h1>
            <p className="text-xs sm:text-sm text-zinc-300 font-medium leading-relaxed">
              আপনার মোবাইল নম্বর অথবা অর্ডার নাম্বার (যেমন: 017XXXXXX বা BD-XXXXXX) লিখুন। আগের সকল অর্ডার হিস্ট্রি দেখতে পারবেন এবং ইনভয়েস ডাউনলোড করতে পারবেন।
            </p>

            <form onSubmit={handleSearchSubmit} className="pt-4 flex flex-col sm:flex-row gap-2 max-w-lg mx-auto">
              <div className="relative flex-1">
                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  required
                  placeholder="মোবাইল নম্বর বা অর্ডার নাম্বার..."
                  value={searchVal}
                  onChange={(e) => setSearchVal(e.target.value)}
                  className="w-full bg-white/10 dark:bg-zinc-900/80 border border-white/20 focus:border-brand-orange rounded-2xl py-3.5 pl-11 pr-4 text-sm font-bold text-white placeholder:text-zinc-400 outline-none backdrop-blur-md transition shadow-inner"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="bg-brand-orange hover:bg-brand-orange/90 text-white font-extrabold text-sm px-7 py-3.5 rounded-2xl transition shadow-lg shadow-brand-orange/30 disabled:opacity-70 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <RefreshCw size={16} className="animate-spin" />
                ) : (
                  <>
                    <span>ট্র্যাক করুন</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Live Tracking / Order History Section */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <div className="w-10 h-10 border-4 border-brand-orange border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-bold text-zinc-500">আপনার অর্ডারের তথ্য লোড হচ্ছে...</p>
          </div>
        ) : customerOrders.length > 0 ? (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-black text-zinc-900 dark:text-white flex items-center gap-2">
                  <Package className="text-brand-orange" size={20} />
                  <span>আপনার পূর্বের অর্ডারসমূহ ({customerOrders.length})</span>
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">যেকোনো অর্ডারের বিস্তারিত দেখতে ও লাইভ ট্র্যাকিং করতে ক্লিক করুন</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5">
              {customerOrders.map((ord) => (
                <div
                  key={ord.id}
                  className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-6"
                >
                  {/* Top Bar: Order ID, Date, Status */}
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-100 dark:border-zinc-800/80 pb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-orange-50 dark:bg-orange-950/30 flex items-center justify-center text-brand-orange shrink-0">
                        <ShoppingBag size={20} />
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">অর্ডার নাম্বার</span>
                        <span className="text-sm sm:text-base font-black text-zinc-900 dark:text-white">#{ord.orderNumber}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right hidden sm:block">
                        <span className="text-[10px] font-bold text-zinc-400 block">তারিখ</span>
                        <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                          {new Date(ord.createdAt).toLocaleDateString("bn-BD")}
                        </span>
                      </div>
                      <span className={`text-xs font-black px-3.5 py-1.5 rounded-full border ${getStatusColor(ord.orderStatus)}`}>
                        {getStatusLabelBengali(ord.orderStatus)}
                      </span>
                    </div>
                  </div>

                  {/* Middle: Items Thumbnail List & Shipping Address */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                    {/* Items (7 cols) */}
                    <div className="md:col-span-7 space-y-3">
                      {ord.items?.map((item: any) => (
                        <div key={item.id} className="flex items-center gap-3">
                          {item.product?.images?.[0]?.imageUrl ? (
                            <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-800">
                              <Image
                                src={item.product.images[0].imageUrl}
                                alt={item.productName}
                                width={48}
                                height={48}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          ) : (
                            <div className="w-12 h-12 rounded-xl shrink-0 bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-400">
                              <Package size={16} />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <h4 className="text-xs font-extrabold text-zinc-800 dark:text-zinc-200 truncate">
                              {item.productName}
                            </h4>
                            <p className="text-[11px] text-zinc-400 font-medium">
                              {item.variantName || "Standard"} • পরিমাণ: {item.quantity} টি
                            </p>
                          </div>
                          <span className="text-xs font-black text-zinc-900 dark:text-white">
                            {item.totalPrice?.toLocaleString()} TK
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Address & Total (5 cols) */}
                    <div className="md:col-span-5 bg-zinc-50 dark:bg-zinc-950/60 p-4 rounded-2xl border border-zinc-100 dark:border-zinc-800/80 space-y-2 text-xs">
                      <div className="flex items-start gap-1.5 text-zinc-600 dark:text-zinc-400">
                        <MapPin size={14} className="text-brand-orange shrink-0 mt-0.5" />
                        <span className="line-clamp-2 leading-relaxed">{ord.deliveryAddress}</span>
                      </div>
                      <div className="flex justify-between items-center pt-2 border-t border-zinc-200/60 dark:border-zinc-800 font-bold">
                        <span className="text-zinc-500">মোট পরিশোধযোগ্য:</span>
                        <span className="text-sm font-black text-brand-orange">{ord.totalAmount?.toLocaleString()} TK</span>
                      </div>
                    </div>
                  </div>

                  {/* Bottom: Action Buttons */}
                  <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                    {/* Invoice Download Button */}
                    <button
                      onClick={() => setSelectedInvoiceOrder(ord)}
                      className="flex items-center gap-1.5 text-xs font-bold text-zinc-700 dark:text-zinc-300 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-750 px-4 py-2.5 rounded-xl transition cursor-pointer"
                    >
                      <FileText size={14} className="text-brand-orange" />
                      <span>মেমো প্রিন্ট ও PDF ডাউনলোড</span>
                    </button>

                    {/* Live Tracker Page Button */}
                    <Link
                      href={`/order/${ord.orderNumber}`}
                      className="flex items-center gap-1.5 text-xs font-extrabold text-white bg-brand-orange hover:bg-brand-orange/90 px-5 py-2.5 rounded-xl shadow-md shadow-brand-orange/20 transition"
                    >
                      <Truck size={14} />
                      <span>লাইভ ট্র্যাকিং দেখুন</span>
                      <ChevronRight size={14} />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : searched ? (
          <div className="py-16 text-center rounded-3xl bg-white dark:bg-zinc-900 border border-dashed border-zinc-200 dark:border-zinc-800 flex flex-col items-center justify-center p-6 space-y-3">
            <div className="w-14 h-14 rounded-full bg-rose-50 dark:bg-rose-950/20 text-rose-500 flex items-center justify-center">
              <AlertCircle size={28} />
            </div>
            <h3 className="font-extrabold text-base text-zinc-800 dark:text-zinc-100">কোনো অর্ডার পাওয়া যায়নি</h3>
            <p className="text-xs text-zinc-400 max-w-sm">
              আপনার প্রদত্ত নম্বরে কোনো অর্ডার খুঁজে পাওয়া যায়নি। দয়া করে সঠিক মোবাইল নম্বর অথবা অর্ডার নাম্বারটি দিয়ে পুনরায় চেষ্টা করুন।
            </p>
          </div>
        ) : null}

      </main>

      {/* Invoice Modal for View / Print / PDF */}
      {selectedInvoiceOrder && (
        <InvoiceModal
          order={selectedInvoiceOrder}
          onClose={() => setSelectedInvoiceOrder(null)}
        />
      )}
    </div>
  );
}
