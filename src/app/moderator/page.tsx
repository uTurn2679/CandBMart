"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import InvoiceModal from "@/components/InvoiceModal";
import CourierCheckWidget from "@/components/admin/CourierCheckWidget";
import {
  Package,
  ShoppingBag,
  Tag,
  Search,
  Filter,
  Calendar,
  Eye,
  Mail,
  PlusCircle,
  CheckCircle,
  Clock,
  Truck,
  XCircle,
  AlertCircle,
  LogOut,
  RefreshCw,
  ExternalLink,
  ChevronDown,
  UserCheck,
  Percent,
  Layers,
  FileText,
  ShieldCheck,
} from "lucide-react";

type OrderItem = {
  id: string;
  productName: string;
  variantName?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
};

type Order = {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  deliveryAddress: string;
  deliveryZone: string;
  totalAmount: number;
  subtotalAmount?: number;
  deliveryCharge?: number;
  orderStatus: string;
  paymentStatus: string;
  createdAt: string;
  items?: OrderItem[];
  moderatorId?: string | null;
  moderator?: {
    id: string;
    name: string;
    username?: string | null;
  } | null;
};

type Category = {
  id: string;
  name: string;
  slug: string;
};

type Product = {
  id: string;
  name: string;
  sku: string;
  price: number;
  costPrice?: number | null;
  stockQuantity: number;
  category?: { name: string };
  images?: { imageUrl: string }[];
  createdAt: string;
};

type Coupon = {
  id: string;
  code: string;
  discountType: string;
  discountValue: number;
  minCartAmount: number;
  startsAt: string;
  expiresAt: string;
  isActive: boolean;
};

export default function ModeratorDashboard() {
  const router = useRouter();
  const { user, loading: authLoading, logout } = useAuth();

  // Active Tab: "ORDERS" | "PRODUCTS" | "COUPONS"
  const [activeTab, setActiveTab] = useState<"ORDERS" | "PRODUCTS" | "COUPONS">("ORDERS");

  // Orders State
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [timeframe, setTimeframe] = useState<"4" | "7" | "15" | "30" | "ALL">("4");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [sendingEmailId, setSendingEmailId] = useState<string | null>(null);
  const [sendingSteadfastId, setSendingSteadfastId] = useState<string | null>(null);
  const [activeCourierModalPhone, setActiveCourierModalPhone] = useState<string | null>(null);
  const [verifyingOrder, setVerifyingOrder] = useState<Order | null>(null);
  const [courierSearchPhone, setCourierSearchPhone] = useState("");

  // Manual Order Modal State
  const [showManualOrderModal, setShowManualOrderModal] = useState(false);
  const [manualForm, setManualForm] = useState({
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    deliveryAddress: "",
    deliveryZone: "INSIDE_DHAKA",
    productName: "",
    quantity: 1,
    unitPrice: 0,
    deliveryCharge: 70,
    discountAmount: 0,
  });
  const [submittingManualOrder, setSubmittingManualOrder] = useState(false);

  // Products State
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [productForm, setProductForm] = useState({
    name: "",
    categoryId: "",
    price: "",
    costPrice: "",
    compareAtPrice: "",
    stockQuantity: "50",
    variantName: "Standard",
    imageUrl: "",
    description: "",
  });
  const [submittingProduct, setSubmittingProduct] = useState(false);

  // Coupons State
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loadingCoupons, setLoadingCoupons] = useState(false);
  const [showAddCouponModal, setShowAddCouponModal] = useState(false);
  const [couponForm, setCouponForm] = useState({
    code: "",
    discountType: "FIXED",
    discountValue: "",
    minCartAmount: "500",
    startsAt: new Date().toISOString().split("T")[0],
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
  });
  const [submittingCoupon, setSubmittingCoupon] = useState(false);

  // Toast / Notification
  const [toastMessage, setToastMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  const showToast = (text: string, type: "success" | "error" = "success") => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Auth Protection Guard
  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push("/signin");
      } else if (user.role !== "MODERATOR" && user.role !== "ADMIN") {
        router.push("/");
      }
    }
  }, [user, authLoading, router]);

  // Fetch Orders
  const fetchOrders = async (days: string = timeframe) => {
    try {
      setLoadingOrders(true);
      const url = days === "ALL" ? "/api/orders" : `/api/orders?days=${days}`;
      const res = await fetch(url);
      const data = await res.json();
      if (res.ok && data.orders) {
        setOrders(data.orders);
      }
    } catch (err) {
      console.error("Failed to load orders:", err);
    } finally {
      setLoadingOrders(false);
    }
  };

  // Fetch Products & Categories
  const fetchProducts = async () => {
    try {
      setLoadingProducts(true);
      const [prodRes, catRes] = await Promise.all([
        fetch("/api/admin/products"),
        fetch("/api/categories"),
      ]);
      const prodData = await prodRes.json();
      const catData = await catRes.json();
      if (prodRes.ok && prodData.products) setProducts(prodData.products);
      if (catRes.ok && catData.categories) setCategories(catData.categories);
    } catch (err) {
      console.error("Failed to load products/categories:", err);
    } finally {
      setLoadingProducts(false);
    }
  };

  // Fetch Coupons
  const fetchCoupons = async () => {
    try {
      setLoadingCoupons(true);
      const res = await fetch("/api/coupons/manage");
      const data = await res.json();
      if (res.ok && data.coupons) setCoupons(data.coupons);
    } catch (err) {
      console.error("Failed to load coupons:", err);
    } finally {
      setLoadingCoupons(false);
    }
  };

  useEffect(() => {
    if (user && (user.role === "MODERATOR" || user.role === "ADMIN")) {
      fetchOrders(timeframe);
      fetchProducts();
      fetchCoupons();
    }
  }, [user]);

  // Handle Order Status Change
  const handleStatusChange = async (orderId: string, newStatus: string) => {
    try {
      setUpdatingOrderId(orderId);
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderStatus: newStatus }),
      });
      const data = await res.json();
      if (res.ok) {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, orderStatus: newStatus, moderatorId: user?.id } : o))
        );
        showToast(`অর্ডার #${orderId.slice(-6)} এর স্ট্যাটাস '${newStatus}' এ পরিবর্তন হয়েছে!`);
      } else {
        showToast(data.error || "স্ট্যাটাস পরিবর্তন ব্যর্থ হয়েছে!", "error");
      }
    } catch (err) {
      showToast("নেটওয়ার্ক ত্রুটি! পুনরায় চেষ্টা করুন।", "error");
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // Handle Send Memo Email
  const handleSendEmail = async (order: Order) => {
    if (!order) return;
    const defaultEmail = order.customerEmail || "";
    const promptMsg = defaultEmail
      ? `কাস্টমার (${order.customerName}) এর ইমেইল ঠিকানা নিশ্চিত করুন:`
      : `কাস্টমার (${order.customerName}) এর কোনো ইমেইল সংরক্ষিত নেই। প্রাপকের ইমেইল লিখুন:`;
    const email = window.prompt(promptMsg, defaultEmail);
    if (email === null) return;
    if (!email.trim()) {
      showToast("ইমেইল ঠিকানা দেওয়া হয়নি!", "error");
      return;
    }

    try {
      setSendingEmailId(order.id);
      const res = await fetch(`/api/orders/${order.id}/send-memo`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(data.message || "ক্যাশ মেমো সরাসরি ইমেইলে পাঠিয়ে দেওয়া হয়েছে!");
        setOrders((prev) =>
          prev.map((o) => (o.id === order.id ? { ...o, customerEmail: email.trim() } : o))
        );
      } else {
        showToast(data.error || "ইমেইল পাঠাতে সমস্যা হয়েছে!", "error");
      }
    } catch (err) {
      showToast("ইমেইল সার্ভারে সংযোগ ব্যর্থ!", "error");
    } finally {
      setSendingEmailId(null);
    }
  };

  // Handle Send to Steadfast
  const handleSendToSteadfast = async (orderId: string) => {
    try {
      setSendingSteadfastId(orderId);
      const res = await fetch(`/api/orders/${orderId}/steadfast`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(`পার্সেলটি স্টেডফাস্টে পাঠানো হয়েছে! ট্র্যাকিং কোড: ${data.trackingCode}`);
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, orderStatus: "SHIPPED", moderatorId: user?.id } : o))
        );
      } else {
        showToast(data.error || "স্টেডফাস্টে পাঠাতে সমস্যা হয়েছে!", "error");
      }
    } catch {
      showToast("কুরিয়ার সার্ভার সংযোগ ত্রুটি!", "error");
    } finally {
      setSendingSteadfastId(null);
    }
  };

  // Handle Create Product
  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForm.name || !productForm.categoryId || !productForm.price || !productForm.imageUrl) {
      showToast("দয়া করে প্রয়োজনীয় সব তথ্য পূরণ করুন!", "error");
      return;
    }

    try {
      setSubmittingProduct(true);
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(productForm),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast("নতুন প্রোডাক্ট সফলভাবে যুক্ত করা হয়েছে!");
        setShowAddProductModal(false);
        setProductForm({
          name: "",
          categoryId: "",
          price: "",
          costPrice: "",
          compareAtPrice: "",
          stockQuantity: "50",
          variantName: "Standard",
          imageUrl: "",
          description: "",
        });
        fetchProducts();
      } else {
        showToast(data.error || "প্রোডাক্ট যুক্ত করা সম্ভব হয়নি!", "error");
      }
    } catch (err) {
      showToast("নেটওয়ার্ক ত্রুটি!", "error");
    } finally {
      setSubmittingProduct(false);
    }
  };

  // Handle Create Coupon
  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponForm.code || !couponForm.discountValue) {
      showToast("দয়া করে কুপন কোড ও ডিসকাউন্টের মান লিখুন!", "error");
      return;
    }

    try {
      setSubmittingCoupon(true);
      const res = await fetch("/api/coupons/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(couponForm),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(`কুপন '${couponForm.code.toUpperCase()}' তৈরি সফল হয়েছে!`);
        setShowAddCouponModal(false);
        setCouponForm({
          code: "",
          discountType: "FIXED",
          discountValue: "",
          minCartAmount: "500",
          startsAt: new Date().toISOString().split("T")[0],
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
        });
        fetchCoupons();
      } else {
        showToast(data.error || "কুপন তৈরি ব্যর্থ হয়েছে!", "error");
      }
    } catch (err) {
      showToast("সার্ভার ত্রুটি!", "error");
    } finally {
      setSubmittingCoupon(false);
    }
  };

  // Handle Manual Order Placement
  const handleCreateManualOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualForm.customerName || !manualForm.customerPhone || !manualForm.deliveryAddress || !manualForm.productName) {
      showToast("দয়া করে গ্রাহক ও পণ্যের বিবরণ দিন!", "error");
      return;
    }

    try {
      setSubmittingManualOrder(true);
      const subtotal = Number(manualForm.unitPrice) * Number(manualForm.quantity);
      const discount = Math.max(0, Number(manualForm.discountAmount || 0));
      const delivery = Number(manualForm.deliveryCharge);
      const totalAmount = Math.max(0, subtotal - discount + delivery);

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: manualForm.customerName,
          customerPhone: manualForm.customerPhone,
          customerEmail: manualForm.customerEmail || null,
          deliveryAddress: manualForm.deliveryAddress,
          deliveryZone: manualForm.deliveryZone,
          paymentMethod: "COD",
          deliveryCharge: delivery,
          discountAmount: discount,
          items: [
            {
              productName: manualForm.productName,
              variantName: "Standard",
              quantity: Number(manualForm.quantity),
              unitPrice: Number(manualForm.unitPrice),
              totalPrice: subtotal,
            },
          ],
        }),
      });

      const data = await res.json();
      if (res.ok && (data.success || data.order)) {
        showToast(
          manualForm.customerEmail
            ? `ম্যানুয়াল অর্ডার তৈরি হয়েছে এবং ${manualForm.customerEmail} এ ক্যাশ মেমো পাঠানো হয়েছে!`
            : "ম্যানুয়াল অর্ডার সফলভাবে তৈরি হয়েছে!"
        );
        setShowManualOrderModal(false);
        setManualForm({
          customerName: "",
          customerPhone: "",
          customerEmail: "",
          deliveryAddress: "",
          deliveryZone: "INSIDE_DHAKA",
          productName: "",
          quantity: 1,
          unitPrice: 0,
          deliveryCharge: 70,
          discountAmount: 0,
        });
        fetchOrders(timeframe);
      } else {
        showToast(data.error || "অর্ডার তৈরি সম্ভব হয়নি!", "error");
      }
    } catch (err) {
      showToast("সার্ভার ত্রুটি!", "error");
    } finally {
      setSubmittingManualOrder(false);
    }
  };

  // Filter Orders
  const filteredOrders = orders.filter((order) => {
    // Status Filter
    if (statusFilter !== "ALL" && order.orderStatus !== statusFilter) return false;
    // Search Query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchNum = order.orderNumber?.toLowerCase().includes(q);
      const matchName = order.customerName?.toLowerCase().includes(q);
      const matchPhone = order.customerPhone?.toLowerCase().includes(q);
      if (!matchNum && !matchName && !matchPhone) return false;
    }
    return true;
  });

  if (authLoading || (!user && typeof window !== "undefined")) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-8 h-8 text-orange-500 animate-spin" />
          <p className="text-sm font-medium text-slate-600">মডারেটর প্যানেল লোড হচ্ছে...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans">
      {/* Toast Alert */}
      {toastMessage && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium transition-all ${
            toastMessage.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {toastMessage.text}
        </div>
      )}

      {/* Top Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-orange-500 to-amber-400 flex items-center justify-center text-white font-bold shadow-md shadow-orange-500/20">
                GK
              </div>
              <div>
                <h1 className="text-lg font-bold text-slate-800 leading-tight">গৃহকথন মডারেটর ড্যাশবোর্ড</h1>
                <p className="text-xs text-slate-500">স্টাফ ও অর্ডার কন্ট্রোল প্যানেল</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {/* Moderator Badge */}
              <div className="flex items-center gap-2 bg-orange-50 border border-orange-200/60 px-3 py-1.5 rounded-xl">
                <UserCheck className="w-4 h-4 text-orange-600" />
                <div className="text-left">
                  <p className="text-xs font-semibold text-slate-800 leading-none">{user?.name || "Moderator"}</p>
                  <p className="text-[10px] text-orange-600 font-mono mt-0.5">@{user?.username || "mod"}</p>
                </div>
              </div>

              {/* Admin Link if Admin */}
              {user?.role === "ADMIN" && (
                <button
                  onClick={() => router.push("/admin")}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  এডমিন প্যানেলে যান
                </button>
              )}

              {/* Logout Button */}
              <button
                onClick={logout}
                title="লগআউট"
                className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Navigation Tabs - ONLY 3 Options */}
          <div className="flex space-x-1 sm:space-x-4 border-t border-slate-100 pt-1">
            <button
              onClick={() => setActiveTab("ORDERS")}
              className={`flex items-center gap-2 py-3 px-3 sm:px-4 border-b-2 font-medium text-xs sm:text-sm transition-colors ${
                activeTab === "ORDERS"
                  ? "border-orange-500 text-orange-600"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              <Package className="w-4 h-4" />
              <span>অর্ডার লিস্ট ({orders.length})</span>
            </button>

            <button
              onClick={() => setActiveTab("PRODUCTS")}
              className={`flex items-center gap-2 py-3 px-3 sm:px-4 border-b-2 font-medium text-xs sm:text-sm transition-colors ${
                activeTab === "PRODUCTS"
                  ? "border-orange-500 text-orange-600"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>প্রোডাক্ট যুক্ত করুন ({products.length})</span>
            </button>

            <button
              onClick={() => setActiveTab("COUPONS")}
              className={`flex items-center gap-2 py-3 px-3 sm:px-4 border-b-2 font-medium text-xs sm:text-sm transition-colors ${
                activeTab === "COUPONS"
                  ? "border-orange-500 text-orange-600"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              <Tag className="w-4 h-4" />
              <span>কুপন যুক্ত করুন ({coupons.length})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {/* ========================================================================= */}
        {/* TAB 1: ORDER MANAGEMENT                                                   */}
        {/* ========================================================================= */}
        {activeTab === "ORDERS" && (
          <div className="space-y-6">
            {/* Header / Filter Toolbar */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl shadow-sm border border-slate-200/80 flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
              {/* Left: Timeframe Filters */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5 mr-1">
                  <Calendar className="w-3.5 h-3.5" /> সময়সীমা:
                </span>
                {[
                  { id: "4", label: "শেষ ৪ দিন" },
                  { id: "7", label: "শেষ ৭ দিন" },
                  { id: "15", label: "শেষ ১৫ দিন" },
                  { id: "30", label: "শেষ ৩০ দিন" },
                  { id: "ALL", label: "সব রেকর্ড" },
                ].map((tf) => (
                  <button
                    key={tf.id}
                    onClick={() => {
                      setTimeframe(tf.id as any);
                      fetchOrders(tf.id);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      timeframe === tf.id
                        ? "bg-orange-500 text-white shadow-sm shadow-orange-500/20"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {tf.label}
                  </button>
                ))}
              </div>

              {/* Right: Manual Order Action */}
              <button
                onClick={() => setShowManualOrderModal(true)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white text-xs sm:text-sm font-semibold rounded-xl shadow-md shadow-orange-500/20 hover:brightness-105 transition-all"
              >
                <PlusCircle className="w-4 h-4" />
                নতুন অর্ডার তৈরি করুন
              </button>
            </div>

            {/* Filter Bar: Search + Courier Fraud Check + Status */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200/80 flex flex-col xl:flex-row gap-3 items-center justify-between">
              <div className="flex flex-col sm:flex-row gap-2.5 w-full xl:w-auto items-center">
                {/* Search Bar */}
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="অর্ডার নং / কাস্টমার নাম / ফোন..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  />
                </div>

                {/* Live Courier History / Fraud Check Input */}
                <div className="flex items-center gap-1.5 w-full sm:w-auto bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1">
                  <ShieldCheck size={16} className="text-emerald-600 shrink-0" />
                  <input
                    type="text"
                    placeholder="ফোন দিয়ে কুরিয়ার হিস্ট্রি চেক..."
                    value={courierSearchPhone}
                    onChange={(e) => setCourierSearchPhone(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        const clean = courierSearchPhone.replace(/\D/g, "");
                        if (clean.length >= 11) {
                          setActiveCourierModalPhone(clean);
                        } else {
                          showToast("অনুগ্রহ করে ১১ ডিজিটের মোবাইল নম্বর দিন!", "error");
                        }
                      }
                    }}
                    className="text-xs bg-transparent focus:outline-none w-44 sm:w-52 font-mono py-1"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = courierSearchPhone.replace(/\D/g, "");
                      if (clean.length >= 11) {
                        setActiveCourierModalPhone(clean);
                      } else {
                        showToast("অনুগ্রহ করে ১১ ডিজিটের মোবাইল নম্বর দিন!", "error");
                      }
                    }}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold px-2.5 py-1 rounded-lg transition cursor-pointer shrink-0"
                  >
                    যাচাই
                  </button>
                </div>
              </div>

              {/* Status Tabs */}
              <div className="flex flex-wrap items-center gap-1.5 w-full xl:w-auto">
                <span className="text-xs font-semibold text-slate-500 mr-1 flex items-center gap-1">
                  <Filter className="w-3.5 h-3.5" /> স্ট্যাটাস:
                </span>
                {[
                  { id: "ALL", label: "সব" },
                  { id: "PENDING", label: "পেন্ডিং", color: "bg-amber-100 text-amber-800" },
                  { id: "PROCESSING", label: "প্রসেসিং", color: "bg-blue-100 text-blue-800" },
                  { id: "SHIPPED", label: "শিপড", color: "bg-indigo-100 text-indigo-800" },
                  { id: "DELIVERED", label: "ডেলিভারড", color: "bg-emerald-100 text-emerald-800" },
                  { id: "CANCELLED", label: "বাতিল", color: "bg-rose-100 text-rose-800" },
                ].map((st) => (
                  <button
                    key={st.id}
                    onClick={() => setStatusFilter(st.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                      statusFilter === st.id
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Orders Table */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden">
              {loadingOrders ? (
                <div className="p-12 flex flex-col items-center justify-center gap-3">
                  <RefreshCw className="w-8 h-8 text-orange-500 animate-spin" />
                  <p className="text-sm font-medium text-slate-600">অর্ডার লোড হচ্ছে...</p>
                </div>
              ) : filteredOrders.length === 0 ? (
                <div className="p-12 text-center">
                  <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <p className="text-base font-semibold text-slate-700">কোনো অর্ডার পাওয়া যায়নি</p>
                  <p className="text-xs text-slate-400 mt-1">
                    ফিল্টার পরিবর্তন করুন বা নতুন অর্ডার এন্ট্রি করুন।
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                        <th className="py-3 px-4">অর্ডার নং</th>
                        <th className="py-3 px-4">কাস্টমার তথ্য</th>
                        <th className="py-3 px-4">ডেলিভারি ঠিকানা</th>
                        <th className="py-3 px-4">মোট টাকা</th>
                        <th className="py-3 px-4">স্ট্যাটাস পরিবর্তন</th>
                        <th className="py-3 px-4">মডারেটর</th>
                        <th className="py-3 px-4 text-right">অ্যাকশন</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                      {filteredOrders.map((order) => {
                        const isHandledByCurrent = order.moderatorId === user?.id;

                        return (
                          <tr key={order.id} className="hover:bg-slate-50/80 transition-colors">
                            {/* Order Number & Date */}
                            <td className="py-3.5 px-4 font-mono font-semibold text-slate-900">
                              <div>#{order.orderNumber}</div>
                              <span className="text-[10px] text-slate-400 font-sans font-normal block">
                                {new Date(order.createdAt).toLocaleDateString("bn-BD", {
                                  day: "numeric",
                                  month: "short",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                            </td>

                            {/* Customer Info */}
                            <td className="py-3.5 px-4">
                              <div className="font-medium text-slate-800">{order.customerName}</div>
                              <div className="text-xs text-slate-500 font-mono">{order.customerPhone}</div>
                              <button
                                type="button"
                                onClick={() => setActiveCourierModalPhone(order.customerPhone)}
                                className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded-md border border-emerald-200 mt-1 transition cursor-pointer"
                                title="কাস্টমারের কুরিয়ার পার্সেল ডেলিভারি ও রিটার্ন রেকর্ড দেখুন"
                              >
                                <ShieldCheck size={11} className="text-emerald-600" />
                                <span>কুরিয়ার রেকর্ড</span>
                              </button>
                            </td>

                            {/* Delivery Address */}
                            <td className="py-3.5 px-4 max-w-xs truncate text-xs text-slate-600">
                              {order.deliveryAddress}
                              <span className="block text-[10px] text-slate-400">
                                {order.deliveryZone === "INSIDE_DHAKA" ? "ঢাকার ভেতরে (70 TK)" : "ঢাকার বাইরে (150 TK)"}
                              </span>
                            </td>

                            {/* Total Amount */}
                            <td className="py-3.5 px-4 font-bold text-slate-900">
                              {Number(order.totalAmount || 0).toLocaleString()} ৳
                            </td>

                            {/* Status Selector */}
                            <td className="py-3.5 px-4">
                              {order.orderStatus === "PENDING" || order.orderStatus === "PROCESSING" ? (
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <select
                                    value={order.orderStatus}
                                    disabled={updatingOrderId === order.id}
                                    onChange={(e) => {
                                      if (e.target.value === "PROCESSING" && order.orderStatus === "PENDING") {
                                        setVerifyingOrder(order);
                                      } else {
                                        handleStatusChange(order.id, e.target.value);
                                      }
                                    }}
                                    className={`text-xs font-semibold px-2.5 py-1.5 rounded-lg border focus:outline-none transition-colors ${
                                      order.orderStatus === "PROCESSING"
                                        ? "bg-blue-50 border-blue-300 text-blue-800"
                                        : "bg-amber-50 border-amber-300 text-amber-800"
                                    }`}
                                  >
                                    <option value="PENDING">পেন্ডিং (PENDING)</option>
                                    <option value="PROCESSING">কনফার্ম ও প্রসেসিং (PROCESSING)</option>
                                    <option value="CANCELLED">✕ বাতিল করুন (CANCEL)</option>
                                  </select>

                                  {order.orderStatus === "PENDING" && (
                                    <button
                                      type="button"
                                      onClick={() => setVerifyingOrder(order)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold rounded-lg transition shadow-xs cursor-pointer shrink-0"
                                      title="কুরিয়ার হিস্ট্রি ও সেফটি চেক করে অর্ডার অনুমোদন করুন"
                                    >
                                      <ShieldCheck size={12} />
                                      <span>অ্যাপ্রুভ</span>
                                    </button>
                                  )}
                                </div>
                              ) : (
                                <div className="flex flex-col gap-0.5">
                                  <span
                                    className={`inline-block text-xs font-bold px-2.5 py-1 rounded-lg border text-center ${
                                      order.orderStatus === "DELIVERED"
                                        ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                                        : order.orderStatus === "CANCELLED"
                                        ? "bg-rose-50 border-rose-300 text-rose-800"
                                        : order.orderStatus === "SHIPPED"
                                        ? "bg-indigo-50 border-indigo-300 text-indigo-800"
                                        : "bg-slate-50 border-slate-300 text-slate-800"
                                    }`}
                                  >
                                    {order.orderStatus === "SHIPPED"
                                      ? "শিপড (Steadfast)"
                                      : order.orderStatus === "DELIVERED"
                                      ? "ডেলিভারড (স্বয়ংক্রিয়)"
                                      : order.orderStatus === "CANCELLED"
                                      ? "বাতিল"
                                      : order.orderStatus}
                                  </span>
                                  {(order.orderStatus === "SHIPPED" || order.orderStatus === "DELIVERED") && (
                                    <span className="text-[9px] text-zinc-400 font-medium text-center">
                                      Steadfast অটো-ট্র্যাক
                                    </span>
                                  )}
                                </div>
                              )}
                            </td>

                            {/* Moderator Tag */}
                            <td className="py-3.5 px-4">
                              {order.moderator ? (
                                <span
                                  className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md ${
                                    isHandledByCurrent
                                      ? "bg-orange-100 text-orange-800"
                                      : "bg-slate-100 text-slate-700"
                                  }`}
                                >
                                  {order.moderator.name}
                                </span>
                              ) : (
                                <span className="text-[11px] text-slate-400 italic">অ্যাসাইন নেই</span>
                              )}
                            </td>

                            {/* Actions */}
                            <td className="py-3.5 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {/* Send to Steadfast Button */}
                                {(order.orderStatus === "PENDING" || order.orderStatus === "PROCESSING") && (
                                  <button
                                    onClick={() => handleSendToSteadfast(order.id)}
                                    disabled={sendingSteadfastId === order.id}
                                    title="স্টেডফাস্ট কুরিয়ারে পাঠান"
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-colors shadow-xs disabled:opacity-50"
                                  >
                                    {sendingSteadfastId === order.id ? (
                                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <Truck className="w-3.5 h-3.5" />
                                    )}
                                    <span>Steadfast</span>
                                  </button>
                                )}

                                {/* Cash Memo Modal / Print / Download */}
                                <button
                                  onClick={() => setSelectedOrder(order)}
                                  title="ক্যাশ মেমো দেখুন ও ডাউনলোড করুন"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-orange-50 hover:bg-orange-100 text-orange-700 text-xs font-semibold rounded-lg transition-colors border border-orange-200/60"
                                >
                                  <FileText className="w-3.5 h-3.5" />
                                  <span>ক্যাশ মেমো</span>
                                </button>

                                {/* Send Memo via Email */}
                                <button
                                  onClick={() => handleSendEmail(order)}
                                  disabled={sendingEmailId === order.id}
                                  title="গ্রাহক ও এডমিনকে ইমেইল মেমো পাঠান"
                                  className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg transition-colors disabled:opacity-50"
                                >
                                  {sendingEmailId === order.id ? (
                                    <RefreshCw className="w-4 h-4 animate-spin text-orange-500" />
                                  ) : (
                                    <Mail className="w-4 h-4" />
                                  )}
                                </button>
                              </div>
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
        )}

        {/* ========================================================================= */}
        {/* TAB 2: ADD PRODUCT                                                        */}
        {/* ========================================================================= */}
        {activeTab === "PRODUCTS" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl shadow-sm border border-slate-200/80">
              <div>
                <h2 className="text-base font-bold text-slate-800">প্রোডাক্ট ক্যাটালগ ও নতুন প্রোডাক্ট এন্ট্রি</h2>
                <p className="text-xs text-slate-500">মডারেটর হিসেবে নতুন প্রোডাক্ট আপলোড ও স্টক পরিচালনা করুন</p>
              </div>

              <button
                onClick={() => setShowAddProductModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs sm:text-sm font-semibold rounded-xl shadow-md shadow-orange-500/20 transition-all"
              >
                <PlusCircle className="w-4 h-4" />
                নতুন প্রোডাক্ট যোগ করুন
              </button>
            </div>

            {/* Products Table */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden">
              {loadingProducts ? (
                <div className="p-12 flex flex-col items-center justify-center gap-3">
                  <RefreshCw className="w-8 h-8 text-orange-500 animate-spin" />
                  <p className="text-sm font-medium text-slate-600">প্রোডাক্ট লোড হচ্ছে...</p>
                </div>
              ) : products.length === 0 ? (
                <div className="p-12 text-center">
                  <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <p className="text-base font-semibold text-slate-700">কোনো প্রোডাক্ট পাওয়া যায়নি</p>
                  <p className="text-xs text-slate-400 mt-1">"+ নতুন প্রোডাক্ট যোগ করুন" বাটনে ক্লিক করে যুক্ত করুন।</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                        <th className="py-3 px-4">ছবি</th>
                        <th className="py-3 px-4">প্রোডাক্টের নাম ও SKU</th>
                        <th className="py-3 px-4">ক্যাটাগরি</th>
                        <th className="py-3 px-4">বিক্রয় মূল্য</th>
                        <th className="py-3 px-4">স্টক</th>
                        <th className="py-3 px-4">যুক্ত হওয়ার তারিখ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                      {products.map((p) => {
                        const img = p.images && p.images[0]?.imageUrl ? p.images[0].imageUrl : "/placeholder.png";
                        return (
                          <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-3 px-4">
                              <img
                                src={img}
                                alt={p.name}
                                className="w-10 h-10 object-cover rounded-lg border border-slate-200 bg-slate-100"
                              />
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-semibold text-slate-900">{p.name}</div>
                              <div className="text-[11px] text-slate-400 font-mono">{p.sku}</div>
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-600">
                              {p.category?.name || "সাধারণ"}
                            </td>
                            <td className="py-3 px-4 font-bold text-slate-800">
                              {Number(p.price).toLocaleString()} ৳
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                  p.stockQuantity > 10
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-rose-100 text-rose-800"
                                }`}
                              >
                                {p.stockQuantity} টি
                              </span>
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-400">
                              {new Date(p.createdAt).toLocaleDateString("bn-BD")}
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
        )}

        {/* ========================================================================= */}
        {/* TAB 3: ADD COUPON                                                         */}
        {/* ========================================================================= */}
        {activeTab === "COUPONS" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl shadow-sm border border-slate-200/80">
              <div>
                <h2 className="text-base font-bold text-slate-800">কুপন ও ডিসকাউন্ট পরিচালনা</h2>
                <p className="text-xs text-slate-500">গ্রাহকদের জন্য নতুন প্রমোশনাল কুপন কোড তৈরি করুন</p>
              </div>

              <button
                onClick={() => setShowAddCouponModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs sm:text-sm font-semibold rounded-xl shadow-md shadow-orange-500/20 transition-all"
              >
                <PlusCircle className="w-4 h-4" />
                নতুন কুপন তৈরি করুন
              </button>
            </div>

            {/* Coupons Table */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden">
              {loadingCoupons ? (
                <div className="p-12 flex flex-col items-center justify-center gap-3">
                  <RefreshCw className="w-8 h-8 text-orange-500 animate-spin" />
                  <p className="text-sm font-medium text-slate-600">কুপন লোড হচ্ছে...</p>
                </div>
              ) : coupons.length === 0 ? (
                <div className="p-12 text-center">
                  <Tag className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <p className="text-base font-semibold text-slate-700">কোনো সক্রিয় কুপন নেই</p>
                  <p className="text-xs text-slate-400 mt-1">"+ নতুন কুপন তৈরি করুন" দিয়ে কুপন কোড চালু করুন।</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                        <th className="py-3 px-4">কুপন কোড</th>
                        <th className="py-3 px-4">ডিসকাউন্ট টাইপ ও মান</th>
                        <th className="py-3 px-4">মিনিমাম অর্ডার</th>
                        <th className="py-3 px-4">মেয়াদ</th>
                        <th className="py-3 px-4">স্ট্যাটাস</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                      {coupons.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-orange-600 bg-orange-50/50">
                            {c.code}
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-800">
                            {c.discountType === "PERCENTAGE" ? `${c.discountValue}% ছাড়` : `${c.discountValue} ৳ ছাড়`}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600">
                            {Number(c.minCartAmount).toLocaleString()} ৳
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-500">
                            {new Date(c.startsAt).toLocaleDateString("bn-BD")} হতে{" "}
                            {new Date(c.expiresAt).toLocaleDateString("bn-BD")}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                c.isActive ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {c.isActive ? "সক্রিয়" : "নিষ্ক্রিয়"}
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
        )}
      </main>

      {/* ========================================================================= */}
      {/* MODAL: ADD PRODUCT                                                        */}
      {/* ========================================================================= */}
      {showAddProductModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-800">নতুন প্রোডাক্ট যোগ করুন</h3>
              <button
                onClick={() => setShowAddProductModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateProduct} className="space-y-3.5 text-xs sm:text-sm">
              <div>
                <label className="block font-medium text-slate-700 mb-1">প্রোডাক্টের নাম *</label>
                <input
                  type="text"
                  required
                  placeholder="যেমন: সুতি পর্দা (Cotton Curtain)"
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">ক্যাটাগরি *</label>
                  <select
                    required
                    value={productForm.categoryId}
                    onChange={(e) => setProductForm({ ...productForm, categoryId: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  >
                    <option value="">নির্বাচন করুন</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">স্টক পরিমাণ *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={productForm.stockQuantity}
                    onChange={(e) => setProductForm({ ...productForm, stockQuantity: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">বিক্রয় মূল্য (টাকা) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="750"
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">ক্রয় মূল্য (Cost Price)</label>
                  <input
                    type="number"
                    placeholder="450"
                    value={productForm.costPrice}
                    onChange={(e) => setProductForm({ ...productForm, costPrice: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">ছবির লিংক (Image URL) *</label>
                <input
                  type="text"
                  required
                  placeholder="https://... বা /uploads/..."
                  value={productForm.imageUrl}
                  onChange={(e) => setProductForm({ ...productForm, imageUrl: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">বিবরণ (ঐচ্ছিক)</label>
                <textarea
                  rows={2}
                  placeholder="প্রোডাক্টের বিবরণ লিখুন..."
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddProductModal(false)}
                  className="px-4 py-2 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl font-medium"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={submittingProduct}
                  className="px-5 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-semibold shadow-md shadow-orange-500/20 disabled:opacity-50 flex items-center gap-2"
                >
                  {submittingProduct && <RefreshCw className="w-4 h-4 animate-spin" />}
                  প্রোডাক্ট সেভ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ADD COUPON                                                         */}
      {/* ========================================================================= */}
      {showAddCouponModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-800">নতুন কুপন কোড তৈরি করুন</h3>
              <button
                onClick={() => setShowAddCouponModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateCoupon} className="space-y-3.5 text-xs sm:text-sm">
              <div>
                <label className="block font-medium text-slate-700 mb-1">কুপন কোড *</label>
                <input
                  type="text"
                  required
                  placeholder="যেমন: EID2026, DISCOUNT10"
                  value={couponForm.code}
                  onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl uppercase font-mono font-bold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">ডিসকাউন্ট টাইপ *</label>
                  <select
                    value={couponForm.discountType}
                    onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  >
                    <option value="FIXED">নির্দিষ্ট টাকা (Fixed TK)</option>
                    <option value="PERCENTAGE">শতকরা (Percentage %)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">ডিসকাউন্ট মান *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="100"
                    value={couponForm.discountValue}
                    onChange={(e) => setCouponForm({ ...couponForm, discountValue: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">মিনিমাম অর্ডার টাকা</label>
                <input
                  type="number"
                  placeholder="500"
                  value={couponForm.minCartAmount}
                  onChange={(e) => setCouponForm({ ...couponForm, minCartAmount: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">শুরুর তারিখ</label>
                  <input
                    type="date"
                    required
                    value={couponForm.startsAt}
                    onChange={(e) => setCouponForm({ ...couponForm, startsAt: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">মেয়াদ শেষ</label>
                  <input
                    type="date"
                    required
                    value={couponForm.expiresAt}
                    onChange={(e) => setCouponForm({ ...couponForm, expiresAt: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddCouponModal(false)}
                  className="px-4 py-2 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl font-medium"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={submittingCoupon}
                  className="px-5 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-semibold shadow-md shadow-orange-500/20 disabled:opacity-50 flex items-center gap-2"
                >
                  {submittingCoupon && <RefreshCw className="w-4 h-4 animate-spin" />}
                  কুপন তৈরি করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: MANUAL ORDER ENTRY                                                 */}
      {/* ========================================================================= */}
      {showManualOrderModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-800">ম্যানুয়াল অর্ডার তৈরি করুন (ফোন/চ্যাট)</h3>
              <button
                onClick={() => setShowManualOrderModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateManualOrder} className="space-y-3.5 text-xs sm:text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">গ্রাহকের নাম *</label>
                  <input
                    type="text"
                    required
                    placeholder="নাম লিখুন"
                    value={manualForm.customerName}
                    onChange={(e) => setManualForm({ ...manualForm, customerName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">মোবাইল নম্বর *</label>
                  <input
                    type="tel"
                    required
                    placeholder="017XXXXXXXX"
                    value={manualForm.customerPhone}
                    onChange={(e) => setManualForm({ ...manualForm, customerPhone: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">ডেলিভারি ঠিকানা *</label>
                <textarea
                  rows={2}
                  required
                  placeholder="বাড়ি, রাস্তা, থানা, জেলা..."
                  value={manualForm.deliveryAddress}
                  onChange={(e) => setManualForm({ ...manualForm, deliveryAddress: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">ডেলিভারি জোন *</label>
                  <select
                    value={manualForm.deliveryZone}
                    onChange={(e) => {
                      const zone = e.target.value;
                      setManualForm({
                        ...manualForm,
                        deliveryZone: zone,
                        deliveryCharge: zone === "INSIDE_DHAKA" ? 70 : 150,
                      });
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  >
                    <option value="INSIDE_DHAKA">ঢাকার ভেতরে (৭০ ৳)</option>
                    <option value="OUTSIDE_DHAKA">ঢাকার বাইরে (১৫০ ৳)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">কাস্টমার ইমেইল (মেমো পাঠানোর জন্য)</label>
                  <input
                    type="email"
                    placeholder="customer@gmail.com"
                    value={manualForm.customerEmail}
                    onChange={(e) => setManualForm({ ...manualForm, customerEmail: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3 space-y-3">
                <p className="font-semibold text-slate-800">পণ্যের বিবরণ</p>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">পণ্যের নাম *</label>
                  <input
                    type="text"
                    required
                    placeholder="পর্দা / বেডশিট..."
                    value={manualForm.productName}
                    onChange={(e) => setManualForm({ ...manualForm, productName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">একক নিয়মিত মূল্য (টাকা) *</label>
                    <input
                      type="number"
                      required
                      min="1"
                      placeholder="1000"
                      value={manualForm.unitPrice || ""}
                      onChange={(e) => setManualForm({ ...manualForm, unitPrice: Number(e.target.value) })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-slate-700 mb-1">পরিমাণ *</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={manualForm.quantity}
                      onChange={(e) => setManualForm({ ...manualForm, quantity: Number(e.target.value) })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                    />
                  </div>
                </div>

                {/* Special Discount Field for Customer Bargaining */}
                <div>
                  <label className="block font-medium text-slate-700 mb-1 flex items-center justify-between">
                    <span>বিশেষ ছাড় / ডিসকাউন্ট (টাকা - ঐচ্ছিক)</span>
                    <span className="text-[11px] text-emerald-600 font-bold">কাস্টমারকে যত টাকা ছাড় দিচ্ছেন</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 100"
                    value={manualForm.discountAmount || ""}
                    onChange={(e) => setManualForm({ ...manualForm, discountAmount: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    * পণ্যের নিয়মিত মূল্যের সাথে এই ছাড় বিয়োগ হয়ে ক্যাশ মেমোতে &apos;বিশেষ ছাড় / ডিসকাউন্ট&apos; হিসেবে স্পষ্ট দেখাবে।
                  </p>
                </div>

                <div className="bg-orange-50 p-3.5 rounded-xl space-y-1.5 text-xs text-orange-950 font-medium border border-orange-200/60">
                  <div className="flex justify-between">
                    <span>পণ্য সাবটোটাল:</span>
                    <span>{(Number(manualForm.unitPrice || 0) * Number(manualForm.quantity || 1)).toLocaleString()} ৳</span>
                  </div>
                  <div className="flex justify-between">
                    <span>বিশেষ ছাড় (ডিসকাউন্ট):</span>
                    <span className={Number(manualForm.discountAmount || 0) > 0 ? "text-emerald-700 font-bold" : "text-slate-600"}>
                      {Number(manualForm.discountAmount || 0) > 0 ? `-${Number(manualForm.discountAmount || 0).toLocaleString()} ৳` : "0 ৳"}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>ডেলিভারি চার্জ:</span>
                    <span>+{Number(manualForm.deliveryCharge || 0).toLocaleString()} ৳</span>
                  </div>
                  <div className="flex justify-between items-center text-sm font-black text-orange-600 pt-1.5 border-t border-orange-200/80">
                    <span>সর্বমোট প্রদেয় (Net Payable):</span>
                    <span className="text-base font-extrabold">
                      {Math.max(
                        0,
                        Number(manualForm.unitPrice || 0) * Number(manualForm.quantity || 1) -
                          Number(manualForm.discountAmount || 0) +
                          Number(manualForm.deliveryCharge || 0)
                      ).toLocaleString()}{" "}
                      ৳
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowManualOrderModal(false)}
                  className="px-4 py-2 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl font-medium"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={submittingManualOrder}
                  className="px-5 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-semibold shadow-md shadow-orange-500/20 disabled:opacity-50 flex items-center gap-2"
                >
                  {submittingManualOrder && <RefreshCw className="w-4 h-4 animate-spin" />}
                  অর্ডার কনফার্ম করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* CASH MEMO MODAL (PRINT & PDF DOWNLOAD)                                    */}
      {/* ========================================================================= */}
      {selectedOrder && (
        <InvoiceModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
        />
      )}

      {/* ========================================================================= */}
      {/* COURIER CHECK MODAL (STEADFAST & ORDER HISTORY FRAUD/TRUST CHECK)          */}
      {/* ========================================================================= */}
      {activeCourierModalPhone && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck size={20} className="text-orange-500" />
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">কাস্টমার কুরিয়ার ও ফ্রড চেক</h3>
                  <p className="text-[11px] text-slate-500 font-medium">Steadfast ও বিগত কুরিয়ার পার্সেল হিস্ট্রি</p>
                </div>
              </div>
              <button
                onClick={() => setActiveCourierModalPhone(null)}
                className="text-slate-400 hover:text-slate-600 p-1 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <CourierCheckWidget phone={activeCourierModalPhone} />

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setActiveCourierModalPhone(null)}
                className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ORDER APPROVAL & CUSTOMER SAFETY VERIFICATION MODAL                        */}
      {/* ========================================================================= */}
      {verifyingOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4 my-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck size={22} className="text-orange-500" />
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    অর্ডার অনুমোদন ও কুরিয়ার সেফটি ভেরিফিকেশন (#{verifyingOrder.orderNumber})
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium">
                    অর্ডার কনফার্ম করার আগে গ্রাহকের কুরিয়ার ডেলিভারি ও রিটার্ন রেকর্ড যাচাই করুন
                  </p>
                </div>
              </div>
              <button
                onClick={() => setVerifyingOrder(null)}
                className="text-slate-400 hover:text-slate-600 p-1 font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Customer & Order Brief */}
            <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80 grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-[10px] text-slate-400 font-bold block uppercase">কাস্টমার:</span>
                <span className="font-extrabold text-slate-800">{verifyingOrder.customerName}</span>
                <span className="block text-slate-500 font-mono mt-0.5">{verifyingOrder.customerPhone}</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-400 font-bold block uppercase">মোট বিল:</span>
                <span className="text-sm font-black text-orange-600">
                  {Number(verifyingOrder.totalAmount || 0).toLocaleString()} ৳
                </span>
                <span className="block text-[11px] text-slate-500 mt-0.5">
                  {verifyingOrder.deliveryZone === "INSIDE_DHAKA" ? "ঢাকার ভিতরে" : "ঢাকার বাইরে"}
                </span>
              </div>
              <div className="col-span-2 text-slate-600 pt-1 border-t border-slate-200/60">
                <span className="text-[10px] text-slate-400 font-bold block uppercase">ডেলিভারি ঠিকানা:</span>
                <span>{verifyingOrder.deliveryAddress}</span>
              </div>
            </div>

            {/* Live Courier Trust Widget */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                <ShieldCheck size={13} className="text-emerald-600" />
                <span>গ্রাহকের কুরিয়ার ট্রাস্ট ও সেফটি রেকর্ড (Steadfast + Store):</span>
              </label>
              <CourierCheckWidget phone={verifyingOrder.customerPhone} />
            </div>

            {/* Action Buttons */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <button
                onClick={() => setVerifyingOrder(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer"
              >
                ফিরে যান
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    handleStatusChange(verifyingOrder.id, "CANCELLED");
                    setVerifyingOrder(null);
                  }}
                  disabled={updatingOrderId === verifyingOrder.id}
                  className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold transition cursor-pointer border border-rose-200"
                >
                  ✕ অর্ডার বাতিল করুন
                </button>
                <button
                  onClick={() => {
                    handleStatusChange(verifyingOrder.id, "PROCESSING");
                    setVerifyingOrder(null);
                  }}
                  disabled={updatingOrderId === verifyingOrder.id}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-md shadow-emerald-600/20 flex items-center gap-1.5"
                >
                  <CheckCircle size={14} />
                  <span>✓ অনুমোদন দিন (PROCESSING)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
