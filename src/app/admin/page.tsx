"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import AdminTopBar from "@/components/admin/AdminTopBar";
import AnalyticsDashboard from "@/components/admin/AnalyticsDashboard";
import CustomersManagement from "@/components/admin/CustomersManagement";
import CourierCheckWidget from "@/components/admin/CourierCheckWidget";
import ModeratorTracking from "@/components/admin/ModeratorTracking";
import InvoiceModal from "@/components/InvoiceModal";
import SteadfastLedger from "@/components/admin/SteadfastLedger";
import { useAuth } from "@/context/AuthContext";
import {
  ListOrdered,
  Percent,
  Settings,
  ShieldCheck,
  Truck,
  RotateCcw,
  CheckCircle,
  Plus,
  RefreshCw,
  Eye,
  Trash2,
  Edit,
  ClipboardList,
  Tags,
  Tag,
  Bell,
  AlertTriangle,
  Boxes,
  TrendingUp,
  Users,
  Star,
  MessageSquare,
  FileText,
  Printer,
  Mail,
  UserCheck,
  Search,
  Filter,
} from "lucide-react";

export default function AdminDashboard() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  // Tab navigation: "ANALYTICS" | "ORDERS" | "CUSTOMERS" | "PRODUCTS" | "COUPONS" | "SETTINGS" | "OFFER_ZONE" | "REVIEWS" | "MODERATORS" | "STEADFAST"
  const [activeTab, setActiveTab] = useState<"ANALYTICS" | "ORDERS" | "CUSTOMERS" | "PRODUCTS" | "COUPONS" | "SETTINGS" | "OFFER_ZONE" | "REVIEWS" | "MODERATORS" | "STEADFAST">("ANALYTICS");

  // Reviews Tab state
  const [allReviews, setAllReviews] = useState<any[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewSearch, setReviewSearch] = useState("");
  const [reviewRatingFilter, setReviewRatingFilter] = useState("");
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);

  // General Category reference list
  const [categories, setCategories] = useState<any[]>([]);

  // Orders Tab states
  const [orders, setOrders] = useState<any[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState<any | null>(null);
  const [sendingMemoEmail, setSendingMemoEmail] = useState(false);
  const [orderLoading, setOrderLoading] = useState(false);
  const [statusUpdateLoading, setStatusUpdateLoading] = useState(false);
  const [orderStatusFilter, setOrderStatusFilter] = useState("");
  const [orderDaysFilter, setOrderDaysFilter] = useState("4"); // Default to last 4 days as requested
  const [totalOrdersInDb, setTotalOrdersInDb] = useState(0);
  const [statusNotes, setStatusNotes] = useState("");
  const [sendingToSteadfast, setSendingToSteadfast] = useState(false);
  const [courierSearchPhone, setCourierSearchPhone] = useState("");
  const [activeCourierModalPhone, setActiveCourierModalPhone] = useState<string | null>(null);
  const [orderSearchQuery, setOrderSearchQuery] = useState("");
  const [verifyingOrder, setVerifyingOrder] = useState<any | null>(null);
  // Custom discount for bargaining / negotiated price
  const [customDiscountInput, setCustomDiscountInput] = useState("0");
  const [updatingDiscount, setUpdatingDiscount] = useState(false);

  useEffect(() => {
    if (selectedOrder) {
      setCustomDiscountInput(String(selectedOrder.discountAmount ?? 0));
    }
  }, [selectedOrder?.id]);

  const filteredOrders = orders.filter((o) => {
    if (!orderSearchQuery) return true;
    const q = orderSearchQuery.toLowerCase();
    const orderNum = (o.orderNumber || "").toLowerCase();
    const name = (o.customerName || "").toLowerCase();
    const phone = (o.customerPhone || "").toLowerCase();
    return orderNum.includes(q) || name.includes(q) || phone.includes(q);
  });

  // Coupon Tab states
  const [coupons, setCoupons] = useState<any[]>([]);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [discountType, setDiscountType] = useState("PERCENTAGE");
  const [discountValue, setDiscountValue] = useState("");
  const [minCartAmount, setMinCartAmount] = useState("");
  const [maxDiscountAmount, setMaxDiscountAmount] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [usageLimit, setUsageLimit] = useState("");
  const [couponError, setCouponError] = useState("");
  const [couponSuccess, setCouponSuccess] = useState("");

  // Settings Tab states
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [insideDhaka, setInsideDhaka] = useState("");
  const [outsideDhaka, setOutsideDhaka] = useState("");
  const [freeThreshold, setFreeThreshold] = useState("");
  const [steadfastApiKey, setSteadfastApiKey] = useState("");
  const [steadfastSecretKey, setSteadfastSecretKey] = useState("");
  // Pathao Settings states
  const [pathaoClientId, setPathaoClientId] = useState("");
  const [pathaoClientSecret, setPathaoClientSecret] = useState("");
  const [pathaoUsername, setPathaoUsername] = useState("");
  const [pathaoPassword, setPathaoPassword] = useState("");
  const [pathaoStoreId, setPathaoStoreId] = useState("");
  const [pathaoWebhookSecret, setPathaoWebhookSecret] = useState("");
  const [pathaoIsSandbox, setPathaoIsSandbox] = useState(false);
  const [sendingToPathao, setSendingToPathao] = useState(false);
  // SMS & Notification Settings states
  const [smsNotificationEnabled, setSmsNotificationEnabled] = useState(false);
  const [smsGatewayProvider, setSmsGatewayProvider] = useState("BULKSMSBD");
  const [smsApiKey, setSmsApiKey] = useState("");
  const [smsSenderId, setSmsSenderId] = useState("");
  const [emailNotificationEnabled, setEmailNotificationEnabled] = useState(false);
  const [resendApiKey, setResendApiKey] = useState("");
  const [smtpHost, setSmtpHost] = useState("smtp.gmail.com");
  const [smtpPort, setSmtpPort] = useState("465");
  const [smtpUser, setSmtpUser] = useState("");
  const [smtpPass, setSmtpPass] = useState("");
  const [smtpFromEmail, setSmtpFromEmail] = useState("");
  const [testEmailAddress, setTestEmailAddress] = useState("");
  const [testEmailLoading, setTestEmailLoading] = useState(false);
  const [testEmailResult, setTestEmailResult] = useState<{ success?: boolean; message?: string; error?: string } | null>(null);
  const [settingsError, setSettingsError] = useState("");
  const [settingsSuccess, setSettingsSuccess] = useState("");

  // Low Stock Notification & Inventory states
  const [lowStockAlertEnabled, setLowStockAlertEnabled] = useState(true);
  const [lowStockThreshold, setLowStockThreshold] = useState("5");
  const [adminAlertEmail, setAdminAlertEmail] = useState("");
  const [testStockAlertLoading, setTestStockAlertLoading] = useState(false);
  const [testStockAlertResult, setTestStockAlertResult] = useState<{ success?: boolean; message?: string; error?: string } | null>(null);

  // Products stock filter & quick restock
  const [productStockFilter, setProductStockFilter] = useState<"ALL" | "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK">("ALL");
  const [quickRestockProduct, setQuickRestockProduct] = useState<any>(null);
  const [quickRestockQty, setQuickRestockQty] = useState("");
  const [quickRestockLoading, setQuickRestockLoading] = useState(false);

  // Products Tab states
  const [adminProducts, setAdminProducts] = useState<any[]>([]);
  const [adminProductLoading, setAdminProductLoading] = useState(false);
  
  // Add product form states
  const [showAddProductForm, setShowAddProductForm] = useState(false);
  const [pName, setPName] = useState("");
  const [pDescription, setPDescription] = useState("");
  const [pPrice, setPPrice] = useState("");
  const [pCostPrice, setPCostPrice] = useState("");
  const [pComparePrice, setPComparePrice] = useState("");
  const [pSku, setPSku] = useState("");
  const [pCategoryId, setPCategoryId] = useState("");
  const [pImageUrl, setPImageUrl] = useState("");
  const [pVariantName, setPVariantName] = useState("Standard");
  const [pStock, setPStock] = useState("");
  const [productError, setProductError] = useState("");
  const [productSuccess, setProductSuccess] = useState("");

  // Helper to read image file and convert to Base64 for database storage
  const handleImageFileSelect = (e: React.ChangeEvent<HTMLInputElement>, setter: (val: string) => void) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // Quick size validation (> 5MB warn)
    if (file.size > 5 * 1024 * 1024) {
      alert("ছবি ৫ মেগাবাইটের থেকে ছোট হতে হবে।");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let { width, height } = img;
        const MAX_DIM = 1000;

        if (width > MAX_DIM || height > MAX_DIM) {
          if (width > height) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          } else {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, width, height);
        
        // Compress and convert to Base64 string
        const base64String = canvas.toDataURL("image/webp", 0.8);
        setter(base64String);
      };
      if (event.target?.result) {
        img.src = event.target.result as string;
      }
    };
    reader.readAsDataURL(file);
  };

  // Edit product form states
  const [editingProduct, setEditingProduct] = useState<any>(null);

  // Initial redirect if not authorized
  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push("/signin");
      } else if (user.role !== "ADMIN" && user.role !== "MODERATOR") {
        router.push("/");
      } else if (user.role === "MODERATOR" && activeTab === "ANALYTICS") {
        setActiveTab("ORDERS");
      }
    }
  }, [user, authLoading, router, activeTab]);

  // Load Data
  useEffect(() => {
    if (user && (user.role === "ADMIN" || user.role === "MODERATOR")) {
      loadOrders();
      loadCoupons();
      loadAdminProducts();
      loadCategories();
      if (user.role === "ADMIN") {
        loadSettings();
        loadAllReviews();
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const loadCategories = async () => {
    try {
      const res = await fetch("/api/categories");
      const data = await res.json();
      if (data.success) {
        setCategories(data.categories);
      }
    } catch (e) {
      console.error("Failed to load categories");
    }
  };

  const loadOrders = async (days?: string, status?: string) => {
    setOrderLoading(true);
    try {
      const activeDays = days !== undefined ? days : orderDaysFilter;
      const activeStatus = status !== undefined ? status : orderStatusFilter;
      const params = new URLSearchParams();
      if (activeStatus) params.append("status", activeStatus);
      if (activeDays) params.append("days", activeDays);
      const url = `/api/orders?${params.toString()}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setOrders(data.orders);
        if (data.totalInDb !== undefined) {
          setTotalOrdersInDb(data.totalInDb);
        }
      }
    } catch (e) {
      console.error("Failed to load orders");
    } finally {
      setOrderLoading(false);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (!window.confirm("Are you sure you want to permanently delete this order? This action cannot be undone.")) return;
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        if (selectedOrder?.id === orderId) {
          setSelectedOrder(null);
        }
        loadOrders();
      } else {
        alert("Failed to delete order");
      }
    } catch (e) {
      console.error("Failed to delete order", e);
    }
  };

  const loadCoupons = async () => {
    setCouponLoading(true);
    try {
      const res = await fetch("/api/coupons/manage");
      const data = await res.json();
      if (data.success) {
        setCoupons(data.coupons);
      }
    } catch (e) {
      console.error("Failed to load coupons");
    } finally {
      setCouponLoading(false);
    }
  };

  const loadAllReviews = async () => {
    setReviewsLoading(true);
    try {
      const res = await fetch("/api/reviews");
      const data = await res.json();
      if (data.success) {
        setAllReviews(data.reviews || []);
      }
    } catch (e) {
      console.error("Failed to load reviews", e);
    } finally {
      setReviewsLoading(false);
    }
  };

  const handleDeleteAdminReview = async (id: string) => {
    if (!window.confirm("আপনি কি নিশ্চিতভাবে এই কাস্টমার রিভিউটি স্থায়ীভাবে মুছে ফেলতে চান?")) {
      return;
    }
    try {
      setDeletingReviewId(id);
      const res = await fetch(`/api/reviews?id=${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        setAllReviews((prev) => prev.filter((r) => r.id !== id));
      } else {
        alert(data.error || "রিভিউ মুছতে সমস্যা হয়েছে।");
      }
    } catch (e) {
      console.error("Failed to delete review:", e);
      alert("রিভিউ মুছতে সমস্যা হয়েছে।");
    } finally {
      setDeletingReviewId(null);
    }
  };

  const loadSettings = async () => {
    setSettingsLoading(true);
    try {
      const res = await fetch("/api/admin/settings");
      const data = await res.json();
      if (data.success && data.settings) {
        setInsideDhaka(data.settings.DELIVERY_CHARGE_INSIDE_DHAKA || "");
        setOutsideDhaka(data.settings.DELIVERY_CHARGE_OUTSIDE_DHAKA || "");
        setFreeThreshold(data.settings.FREE_DELIVERY_THRESHOLD || "");
        setSteadfastApiKey(data.settings.STEADFAST_API_KEY || "");
        setSteadfastSecretKey(data.settings.STEADFAST_SECRET_KEY || "");
        setPathaoClientId(data.settings.PATHAO_CLIENT_ID || "");
        setPathaoClientSecret(data.settings.PATHAO_CLIENT_SECRET || "");
        setPathaoUsername(data.settings.PATHAO_USERNAME || "");
        setPathaoPassword(data.settings.PATHAO_PASSWORD || "");
        setPathaoStoreId(data.settings.PATHAO_STORE_ID || "");
        setPathaoWebhookSecret(data.settings.PATHAO_WEBHOOK_SECRET || "");
        setPathaoIsSandbox(data.settings.PATHAO_IS_SANDBOX === "true");
        setSmsNotificationEnabled(data.settings.NOTIFICATION_SMS_ENABLED === "true");
        setSmsGatewayProvider(data.settings.SMS_GATEWAY_PROVIDER || "BULKSMSBD");
        setSmsApiKey(data.settings.SMS_API_KEY || "");
        setSmsSenderId(data.settings.SMS_SENDER_ID || "");
        setEmailNotificationEnabled(data.settings.NOTIFICATION_EMAIL_ENABLED === "true");
        setResendApiKey(data.settings.RESEND_API_KEY || "");
        setSmtpHost(data.settings.SMTP_HOST || "smtp.gmail.com");
        setSmtpPort(data.settings.SMTP_PORT || "465");
        setSmtpUser(data.settings.SMTP_USER || "");
        setSmtpPass(data.settings.SMTP_PASS || "");
        setSmtpFromEmail(data.settings.SMTP_FROM_EMAIL || "");
        setLowStockAlertEnabled(data.settings.LOW_STOCK_ALERT_ENABLED !== "false");
        setLowStockThreshold(data.settings.LOW_STOCK_THRESHOLD || "5");
        setAdminAlertEmail(data.settings.ADMIN_ALERT_EMAIL || data.settings.SMTP_USER || "22cseahsanhabib@gmail.com");
      }
    } catch (e) {
      console.error("Failed to load settings");
    } finally {
      setSettingsLoading(false);
    }
  };

  const loadAdminProducts = async () => {
    setAdminProductLoading(true);
    try {
      const res = await fetch("/api/admin/products", { cache: "no-store" });
      const data = await res.json();
      if (data.success) {
        setAdminProducts(data.products);
      }
    } catch (e) {
      console.error("Failed to load products list");
    } finally {
      setAdminProductLoading(false);
    }
  };

  useEffect(() => {
    if (user && user.role === "ADMIN") {
      loadOrders();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderStatusFilter, orderDaysFilter]);

  // Update order status or payment status
  const handleUpdateOrder = async (orderId: string, statusPayload: { orderStatus?: string; paymentStatus?: string }) => {
    setStatusUpdateLoading(true);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...statusPayload, notes: statusNotes }),
      });
      const data = await res.json();
      if (data.success) {
        loadOrders();
        setSelectedOrder(data.order);
        setStatusNotes("");
      } else {
        alert(data.error || "Failed to update order");
      }
    } catch (error) {
      alert("Error occurred while updating order");
    } finally {
      setStatusUpdateLoading(false);
    }
  };

  // Handle Custom Discount Update (for customer bargaining / negotiated price)
  const handleApplyCustomDiscount = async (orderId: string) => {
    try {
      setUpdatingDiscount(true);
      const discount = Math.max(0, Number(customDiscountInput) || 0);
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ discountAmount: discount }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        loadOrders();
        setSelectedOrder((prev: any) => {
          if (!prev) return null;
          const subtotal = Number(prev.subtotalAmount || (Number(prev.totalAmount || 0) - Number(prev.deliveryCharge || 0)));
          const delivery = Number(prev.deliveryCharge || 0);
          return {
            ...prev,
            discountAmount: discount,
            totalAmount: Math.max(0, subtotal - discount + delivery),
          };
        });
      } else {
        alert(data.error || "ডিসকাউন্ট আপডেট করতে সমস্যা হয়েছে।");
      }
    } catch {
      alert("সার্ভার সংযোগ ত্রুটি!");
    } finally {
      setUpdatingDiscount(false);
    }
  };

  const handleSendToSteadfast = async (orderId: string) => {
    setSendingToSteadfast(true);
    try {
      const res = await fetch(`/api/orders/${orderId}/steadfast`, {
        method: "POST",
      });
      const data = await res.json();
      if (data.success) {
        alert(`Order successfully sent to Steadfast Courier!\nTracking Code: ${data.trackingCode}`);
        loadOrders();
      } else {
        alert(data.error || "Failed to send to Steadfast");
      }
    } catch (error) {
      alert("Error occurred while sending to Steadfast");
    } finally {
      setSendingToSteadfast(false);
    }
  };

  const handleSendToPathao = async (orderId: string) => {
    setSendingToPathao(true);
    try {
      const res = await fetch(`/api/orders/${orderId}/pathao`, {
        method: "POST",
      });
      const data = await res.json();
      if (data.success) {
        alert(`Order successfully sent to Pathao Courier!\nConsignment ID: ${data.consignmentId}\nStatus: ${data.orderStatus}`);
        loadOrders();
      } else {
        alert(data.error || "Failed to send to Pathao");
      }
    } catch (error) {
      alert("Error occurred while sending to Pathao");
    } finally {
      setSendingToPathao(false);
    }
  };

  const handleSendMemoEmail = async (order: any) => {
    if (!order) return;
    const defaultEmail = order.customerEmail || "";
    const promptMsg = defaultEmail
      ? `কাস্টমার (${order.customerName}) এর ইমেইল নিশ্চিত করুন:`
      : `কাস্টমার (${order.customerName}) এর কোনো ইমেইল সংরক্ষিত নেই। প্রাপকের ইমেইল লিখুন:`;
    const email = window.prompt(promptMsg, defaultEmail);
    if (!email || !email.trim()) return;

    try {
      setSendingMemoEmail(true);
      const res = await fetch(`/api/orders/${order.id}/send-memo`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        alert(data.message || "ক্যাশ মেমো সফলভাবে ইমেইল করা হয়েছে!");
        loadOrders();
      } else {
        alert(data.error || "ইমেইল পাঠাতে ব্যর্থ হয়েছে।");
      }
    } catch (err) {
      console.error("Memo email sending error:", err);
      alert("ইমেইল পাঠাতে ত্রুটি হয়েছে।");
    } finally {
      setSendingMemoEmail(false);
    }
  };

  // Create coupon code
  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError("");
    setCouponSuccess("");

    try {
      const res = await fetch("/api/coupons/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: couponCode,
          discountType,
          discountValue,
          minCartAmount,
          maxDiscountAmount,
          startsAt,
          expiresAt,
          usageLimit,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setCouponSuccess("Coupon created successfully!");
        setCouponCode("");
        setDiscountValue("");
        setMinCartAmount("");
        setMaxDiscountAmount("");
        setStartsAt("");
        setExpiresAt("");
        setUsageLimit("");
        loadCoupons();
      } else {
        setCouponError(data.error || "Failed to create coupon.");
      }
    } catch (err) {
      setCouponError("Network error. Please try again.");
    }
  };

  // Delete Coupon
  const handleDeleteCoupon = async (couponId: string) => {
    if (!window.confirm("Are you sure you want to delete this coupon? This action cannot be undone.")) return;
    try {
      const res = await fetch(`/api/coupons/manage?id=${couponId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        loadCoupons();
      } else {
        alert("Failed to delete coupon");
      }
    } catch (e) {
      console.error("Failed to delete coupon", e);
      alert("Error deleting coupon");
    }
  };

  const handleSendTestEmail = async () => {
    if (!testEmailAddress) {
      alert("টেস্ট ইমেইল পাঠানোর জন্য অনুগ্রহ করে একটি ইমেইল অ্যাড্রেস লিখুন।");
      return;
    }
    setTestEmailLoading(true);
    setTestEmailResult(null);
    try {
      const res = await fetch("/api/admin/test-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetEmail: testEmailAddress }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setTestEmailResult({ success: true, message: data.message });
      } else {
        setTestEmailResult({ success: false, error: data.error || "Failed to send test email" });
      }
    } catch (err: any) {
      setTestEmailResult({ success: false, error: err.message || "Network error" });
    } finally {
      setTestEmailLoading(false);
    }
  };

  const handleSendTestStockAlert = async () => {
    setTestStockAlertLoading(true);
    setTestStockAlertResult(null);
    try {
      const res = await fetch("/api/admin/stock-alerts/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetEmail: adminAlertEmail || smtpUser || "22cseahsanhabib@gmail.com" }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setTestStockAlertResult({ success: true, message: data.message });
      } else {
        setTestStockAlertResult({ success: false, error: data.error || "Failed to send test alert" });
      }
    } catch (err: any) {
      setTestStockAlertResult({ success: false, error: err.message || "Network error" });
    } finally {
      setTestStockAlertLoading(false);
    }
  };

  const handleQuickRestock = async (productId: string, newStock: number) => {
    setQuickRestockLoading(true);
    try {
      const res = await fetch(`/api/admin/products/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stockQuantity: newStock }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setQuickRestockProduct(null);
        setQuickRestockQty("");
        loadAdminProducts();
      } else {
        alert(data.error || "Failed to update stock");
      }
    } catch (e) {
      alert("Error updating product stock");
    } finally {
      setQuickRestockLoading(false);
    }
  };

  // Update System settings
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsError("");
    setSettingsSuccess("");

    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          DELIVERY_CHARGE_INSIDE_DHAKA: insideDhaka,
          DELIVERY_CHARGE_OUTSIDE_DHAKA: outsideDhaka,
          FREE_DELIVERY_THRESHOLD: freeThreshold,
          STEADFAST_API_KEY: steadfastApiKey,
          STEADFAST_SECRET_KEY: steadfastSecretKey,
          PATHAO_CLIENT_ID: pathaoClientId,
          PATHAO_CLIENT_SECRET: pathaoClientSecret,
          PATHAO_USERNAME: pathaoUsername,
          PATHAO_PASSWORD: pathaoPassword,
          PATHAO_STORE_ID: pathaoStoreId,
          PATHAO_WEBHOOK_SECRET: pathaoWebhookSecret,
          PATHAO_IS_SANDBOX: pathaoIsSandbox ? "true" : "false",
          NOTIFICATION_SMS_ENABLED: smsNotificationEnabled ? "true" : "false",
          SMS_GATEWAY_PROVIDER: smsGatewayProvider,
          SMS_API_KEY: smsApiKey,
          SMS_SENDER_ID: smsSenderId,
          NOTIFICATION_EMAIL_ENABLED: emailNotificationEnabled ? "true" : "false",
          RESEND_API_KEY: resendApiKey,
          SMTP_HOST: smtpHost,
          SMTP_PORT: smtpPort,
          SMTP_USER: smtpUser,
          SMTP_PASS: smtpPass,
          SMTP_FROM_EMAIL: smtpFromEmail,
          LOW_STOCK_ALERT_ENABLED: lowStockAlertEnabled ? "true" : "false",
          LOW_STOCK_THRESHOLD: lowStockThreshold,
          ADMIN_ALERT_EMAIL: adminAlertEmail,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSettingsSuccess("Delivery settings saved successfully.");
        loadSettings();
      } else {
        setSettingsError(data.error || "Failed to update settings.");
      }
    } catch (err) {
      setSettingsError("Failed to update settings.");
    }
  };

  // Upload Product form submission
  const handleUploadProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setProductError("");
    setProductSuccess("");

    const payload = {
      name: pName,
      description: pDescription,
      price: pPrice,
      costPrice: pCostPrice || undefined,
      compareAtPrice: pComparePrice || undefined,
      sku: pSku || undefined,
      categoryId: pCategoryId,
      imageUrl: pImageUrl,
      variantName: pVariantName,
      stockQuantity: pStock,
    };

    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setProductSuccess("Product uploaded successfully!");
        setPName("");
        setPDescription("");
        setPPrice("");
        setPCostPrice("");
        setPComparePrice("");
        setPSku("");
        setPCategoryId("");
        setPImageUrl("");
        setPVariantName("Standard");
        setPStock("");
        setShowAddProductForm(false);
        loadAdminProducts();
      } else {
        setProductError(data.error || "Failed to create product.");
      }
    } catch (err) {
      setProductError("Failed to connect to API.");
    }
  };

  // Toggle Product active status
  const handleToggleProductActive = async (prodId: string, currentStatus: boolean) => {
    try {
      const res = await fetch(`/api/admin/products/${prodId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !currentStatus }),
      });
      if (res.ok) {
        loadAdminProducts();
      }
    } catch (e) {
      console.error("Failed to toggle active status");
    }
  };

  // Toggle Banner status
  const handleToggleBanner = async (prodId: string, currentStatus: boolean) => {
    if (!currentStatus) {
      // Trying to add to banner, check limit
      const bannerCount = adminProducts.filter((p) => p.isBanner).length;
      if (bannerCount >= 4) {
        alert("আপনি সর্বোচ্চ ৪টি প্রোডাক্ট ব্যানারে রাখতে পারবেন। নতুনটি যোগ করার আগে একটি রিমুভ করুন।");
        return;
      }
    }

    try {
      const res = await fetch(`/api/admin/products/${prodId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isBanner: !currentStatus }),
      });
      if (res.ok) {
        loadAdminProducts();
      }
    } catch (e) {
      console.error("Failed to toggle banner status");
    }
  };

  // Save edited product
  const handleSaveEditProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setProductError("");

    try {
      const res = await fetch(`/api/admin/products/${editingProduct.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editingProduct.name,
          description: editingProduct.description,
          price: editingProduct.price,
          costPrice: editingProduct.costPrice || null,
          compareAtPrice: editingProduct.compareAtPrice || null,
          sku: editingProduct.sku,
          categoryId: editingProduct.categoryId,
          stockQuantity: editingProduct.stockQuantity,
          additionalInfo: editingProduct.additionalInfo || null,
          extraImages: editingProduct.extraImages || [],
        }),
      });

      if (res.ok) {
        setEditingProduct(null);
        loadAdminProducts();
      } else {
        const data = await res.json();
        setProductError(data.error || "Failed to update product.");
      }
    } catch (err) {
      setProductError("Failed to save changes.");
    }
  };

  // Delete product completely
  const handleDeleteProduct = async (prodId: string) => {
    if (!window.confirm("Are you sure you want to permanently delete this product? This action cannot be undone.")) return;
    try {
      const res = await fetch(`/api/admin/products/${prodId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        loadAdminProducts();
        if (editingProduct?.id === prodId) setEditingProduct(null);
      }
    } catch (e) {
      console.error("Failed to delete product");
    }
  };

  if (authLoading || !user || (user.role !== "ADMIN" && user.role !== "MODERATOR")) {
    return (
      <div className="flex flex-col min-h-screen bg-zinc-950 text-white">
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-brand-orange border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-bold text-zinc-400">Authenticating session...</p>
          </div>
        </div>
      </div>
    );
  }

  const isAdmin = user.role === "ADMIN";
  const isModerator = user.role === "MODERATOR";

  const currentThreshold = parseInt(lowStockThreshold, 10) || 5;
  const lowStockProductsList = adminProducts.filter((p) => p.stockQuantity <= currentThreshold);
  const outOfStockCount = adminProducts.filter((p) => p.stockQuantity <= 0).length;

  return (
    <div className="flex flex-col min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <AdminTopBar
        pendingOrdersCount={orders.filter((o) => o.orderStatus === "PENDING").length}
        lowStockCount={lowStockProductsList.length}
        onOpenOrders={() => setActiveTab("ORDERS")}
        onOpenLowStock={() => {
          setActiveTab("PRODUCTS");
          setProductStockFilter("LOW_STOCK");
        }}
        onOpenModerators={() => setActiveTab("MODERATORS")}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full flex flex-col gap-6">
        
        {/* Dashboard Title banner */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-zinc-150 dark:border-zinc-850 pb-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-zinc-905 dark:text-white flex items-center gap-3">
              {isAdmin ? "Admin Operations Console" : "মডারেটর কন্ট্রোল প্যানেল (Moderator Panel)"}
              
              {/* Notification & Alert Badges */}
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setActiveTab("ORDERS")}
                  className="relative p-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-full hover:bg-zinc-50 dark:hover:bg-zinc-800 transition shadow-sm"
                  title="New Orders"
                >
                  <Bell size={18} className="text-zinc-600 dark:text-zinc-300" />
                  {orders.filter(o => o.orderStatus === "PENDING").length > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center animate-pulse shadow-sm">
                      {orders.filter(o => o.orderStatus === "PENDING").length}
                    </span>
                  )}
                </button>

                {lowStockProductsList.length > 0 && (
                  <button 
                    onClick={() => {
                      setActiveTab("PRODUCTS");
                      setProductStockFilter("LOW_STOCK");
                    }}
                    className="relative p-2 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-full hover:bg-amber-100 dark:hover:bg-amber-900/40 transition shadow-sm"
                    title={`${lowStockProductsList.length}টি পণ্যের স্টক কম!`}
                  >
                    <AlertTriangle size={18} className="text-amber-600 dark:text-amber-400" />
                    <span className="absolute -top-1 -right-1 bg-amber-500 text-white text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center animate-pulse shadow-sm">
                      {lowStockProductsList.length}
                    </span>
                  </button>
                )}
              </div>
            </h1>
            <p className="text-xs text-zinc-400 mt-1 font-semibold">
              {isAdmin
                ? "Manage orders, catalog uploads, coupons, shipping, and automated notifications"
                : "অর্ডার কনফার্মেশন, প্রোডাক্ট ম্যানেজমেন্ট ও কুপন নিয়ন্ত্রণ পোর্টাল"}
            </p>
          </div>
          
          {/* Quick Stats overview */}
          <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-zinc-500">
            <span>Total Orders: <strong className="text-zinc-905 dark:text-white">{orders.length}</strong></span>
            <span>Active Products: <strong className="text-zinc-905 dark:text-white">{adminProducts.filter(p => p.isActive).length}</strong></span>
            <span>Active Coupons: <strong className="text-zinc-905 dark:text-white">{coupons.filter(c => c.isActive).length}</strong></span>
            <span className="flex items-center gap-1">
              স্টক সতর্কতা:{" "}
              <strong className={lowStockProductsList.length > 0 ? "text-amber-500 font-extrabold flex items-center gap-0.5" : "text-zinc-905 dark:text-white"}>
                {lowStockProductsList.length > 0 && <AlertTriangle size={12} className="inline text-amber-500" />}
                {lowStockProductsList.length} টি
              </strong>
            </span>
          </div>
        </div>

        {/* Low Stock Urgent Warning Banner */}
        {lowStockProductsList.length > 0 && (
          <div className="bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <AlertTriangle size={20} />
              </div>
              <div>
                <h3 className="text-xs font-black text-amber-900 dark:text-amber-200 flex items-center gap-2">
                  <span>ইনভেন্টরি সতর্কতা: {lowStockProductsList.length}টি পণ্যের স্টক আশঙ্কাজনকভাবে কমে গেছে!</span>
                  {outOfStockCount > 0 && (
                    <span className="bg-rose-500 text-white text-[9px] px-2 py-0.5 rounded-full font-bold">
                      {outOfStockCount} টি স্টক শেষ
                    </span>
                  )}
                </h3>
                <p className="text-[11px] text-amber-700 dark:text-amber-400 mt-0.5 font-medium">
                  গ্রাহকদের অর্ডার যেন বাতিল না হয়, সে লক্ষ্যে অবিলম্বে পণ্যগুলো রিস্টক করুন।
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                setActiveTab("PRODUCTS");
                setProductStockFilter("LOW_STOCK");
              }}
              className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold px-3.5 py-2 rounded-xl transition shadow-sm whitespace-nowrap self-stretch sm:self-auto text-center"
            >
              পণ্যগুলো দেখুন (View & Restock) ➔
            </button>
          </div>
        )}

        {/* Navigation tabs */}
        <div className="flex gap-2 border-b border-zinc-200 dark:border-zinc-800 overflow-x-auto scrollbar-none shrink-0 pb-2">
          {/* Dashboard Analytics (Admin Only) */}
          {isAdmin && (
            <button
              onClick={() => setActiveTab("ANALYTICS")}
              className={`px-4 py-2.5 text-xs font-extrabold rounded-2xl flex items-center gap-2 transition whitespace-nowrap shrink-0 ${
                activeTab === "ANALYTICS"
                  ? "bg-brand-orange text-white shadow-md shadow-brand-orange/20"
                  : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 border border-zinc-200/60 dark:border-zinc-800"
              }`}
            >
              <TrendingUp size={16} />
              <span>ড্যাশবোর্ড ও সেলস রিপোর্ট (Dashboard)</span>
            </button>
          )}

          {/* Orders (Both Admin & Moderator) */}
          <button
            onClick={() => setActiveTab("ORDERS")}
            className={`px-4 py-2.5 text-xs font-extrabold rounded-2xl flex items-center gap-2 transition whitespace-nowrap shrink-0 ${
              activeTab === "ORDERS"
                ? "bg-brand-orange text-white shadow-md shadow-brand-orange/20"
                : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 border border-zinc-200/60 dark:border-zinc-800"
            }`}
          >
            <ListOrdered size={16} />
            <span>অর্ডার ও ডেলিভারি (Orders)</span>
            {orders.filter((o) => o.orderStatus === "PENDING").length > 0 && (
              <span className="bg-red-500 text-white text-[9px] px-1.5 py-0.2 rounded-full font-black">
                {orders.filter((o) => o.orderStatus === "PENDING").length}
              </span>
            )}
          </button>

          {/* Steadfast Courier Deliveries & Accounting (Admin & Moderator) */}
          <button
            onClick={() => setActiveTab("STEADFAST")}
            className={`px-4 py-2.5 text-xs font-extrabold rounded-2xl flex items-center gap-2 transition whitespace-nowrap shrink-0 ${
              activeTab === "STEADFAST"
                ? "bg-brand-orange text-white shadow-md shadow-brand-orange/20"
                : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 border border-zinc-200/60 dark:border-zinc-800"
            }`}
          >
            <Truck size={16} />
            <span>স্টেডফাস্ট ডেলিভারি ও হিসাব (Steadfast)</span>
          </button>

          {/* Moderator Track (Admin Only) */}
          {isAdmin && (
            <button
              onClick={() => setActiveTab("MODERATORS")}
              className={`px-4 py-2.5 text-xs font-extrabold rounded-2xl flex items-center gap-2 transition whitespace-nowrap shrink-0 ${
                activeTab === "MODERATORS"
                  ? "bg-brand-orange text-white shadow-md shadow-brand-orange/20"
                  : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 border border-zinc-200/60 dark:border-zinc-800"
              }`}
            >
              <UserCheck size={16} />
              <span>মডারেটর ট্র্যাকিং (Moderator Track)</span>
            </button>
          )}

          {/* Customers Management (Admin Only) */}
          {isAdmin && (
            <button
              onClick={() => setActiveTab("CUSTOMERS")}
              className={`px-4 py-2.5 text-xs font-extrabold rounded-2xl flex items-center gap-2 transition whitespace-nowrap shrink-0 ${
                activeTab === "CUSTOMERS"
                  ? "bg-brand-orange text-white shadow-md shadow-brand-orange/20"
                  : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 border border-zinc-200/60 dark:border-zinc-800"
              }`}
            >
              <Users size={16} />
              <span>কাস্টমার ইনফরমেশন (Customers)</span>
            </button>
          )}

          {/* Products (Both Admin & Moderator) */}
          <button
            onClick={() => setActiveTab("PRODUCTS")}
            className={`px-4 py-2.5 text-xs font-extrabold rounded-2xl flex items-center gap-2 transition whitespace-nowrap shrink-0 ${
              activeTab === "PRODUCTS"
                ? "bg-brand-orange text-white shadow-md shadow-brand-orange/20"
                : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 border border-zinc-200/60 dark:border-zinc-800"
            }`}
          >
            <ClipboardList size={16} />
            <span>প্রোডাক্ট ও ইনভেন্টরি কন্ট্রোল (Products)</span>
            {lowStockProductsList.length > 0 && (
              <span className="bg-amber-500 text-white text-[9px] px-1.5 py-0.2 rounded-full font-black">
                {lowStockProductsList.length}
              </span>
            )}
          </button>

          {/* Coupons (Both Admin & Moderator) */}
          <button
            onClick={() => setActiveTab("COUPONS")}
            className={`px-4 py-2.5 text-xs font-extrabold rounded-2xl flex items-center gap-2 transition whitespace-nowrap shrink-0 ${
              activeTab === "COUPONS"
                ? "bg-brand-orange text-white shadow-md shadow-brand-orange/20"
                : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 border border-zinc-200/60 dark:border-zinc-800"
            }`}
          >
            <Percent size={16} />
            <span>কুপন ও ছাড় (Coupons)</span>
          </button>

          {/* Reviews (Admin Only) */}
          {isAdmin && (
            <button
              onClick={() => {
                setActiveTab("REVIEWS");
                loadAllReviews();
              }}
              className={`px-4 py-2.5 text-xs font-extrabold rounded-2xl flex items-center gap-2 transition whitespace-nowrap shrink-0 ${
                activeTab === "REVIEWS"
                  ? "bg-brand-orange text-white shadow-md shadow-brand-orange/20"
                  : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 border border-zinc-200/60 dark:border-zinc-800"
              }`}
            >
              <Star size={16} />
              <span>রিভিউ ও রেটিং (Reviews)</span>
              {allReviews.length > 0 && (
                <span className="bg-amber-500 text-white text-[9px] px-1.5 py-0.2 rounded-full font-black">
                  {allReviews.length}
                </span>
              )}
            </button>
          )}

          {/* Settings (Admin Only) */}
          {isAdmin && (
            <button
              onClick={() => setActiveTab("SETTINGS")}
              className={`px-4 py-2.5 text-xs font-extrabold rounded-2xl flex items-center gap-2 transition whitespace-nowrap shrink-0 ${
                activeTab === "SETTINGS"
                  ? "bg-brand-orange text-white shadow-md shadow-brand-orange/20"
                  : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 border border-zinc-200/60 dark:border-zinc-800"
              }`}
            >
              <Settings size={16} />
              <span>সিস্টেম ও নোটিফিকেশন (Settings)</span>
            </button>
          )}
        </div>

        {/* ================================== TAB 0: ANALYTICS & PROFIT ================================== */}
        {isAdmin && activeTab === "ANALYTICS" && (
          <AnalyticsDashboard
            onOpenModerators={() => setActiveTab("MODERATORS")}
            onOpenSteadfast={() => setActiveTab("STEADFAST")}
          />
        )}

        {/* ================================== TAB: STEADFAST COURIER LEDGER ================================== */}
        {activeTab === "STEADFAST" && <SteadfastLedger />}

        {/* ================================== TAB 1: ORDERS LISTINGS (MODERATOR STYLE) ================================== */}
        {activeTab === "ORDERS" && (
          <div className="space-y-4 animate-in fade-in">
            {/* Top Bar: Title & Timeframe Selector */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-5 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-extrabold text-zinc-900 dark:text-white">Customer Orders & Fulfillment</h2>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-orange-50 text-brand-orange border border-orange-200">
                    {orderDaysFilter === "all" ? "সকল অর্ডার" : `বিগত ${orderDaysFilter} দিন`}
                  </span>
                </div>
                <p className="text-xs text-zinc-500 font-medium mt-0.5">
                  {orderDaysFilter === "all"
                    ? `ডাটাবেজে সংরক্ষিত সর্বমোট ${orders.length}টি অর্ডার দেখাচ্ছে`
                    : `বিগত ${orderDaysFilter} দিনের ${orders.length}টি সক্রিয় অর্ডার (ডাটাবেজে সংরক্ষিত মোট ${totalOrdersInDb || orders.length}টি)`}
                </p>
              </div>

              {/* Timeframe Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { value: "4", label: "বিগত ৪ দিন" },
                  { value: "7", label: "বিগত ৭ দিন" },
                  { value: "15", label: "বিগত ১৫ দিন" },
                  { value: "30", label: "বিগত ৩০ দিন" },
                  { value: "all", label: "সকল অর্ডার" },
                ].map((tf) => (
                  <button
                    key={tf.value}
                    type="button"
                    onClick={() => {
                      setOrderDaysFilter(tf.value);
                      loadOrders(tf.value);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      orderDaysFilter === tf.value
                        ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-sm"
                        : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300"
                    }`}
                  >
                    {tf.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Filter Bar: Search + Live Phone Courier Fraud Check + Status Tabs */}
            <div className="bg-white dark:bg-zinc-900 p-4 rounded-3xl shadow-xs border border-zinc-100 dark:border-zinc-800 flex flex-col xl:flex-row gap-3 items-center justify-between">
              <div className="flex flex-col sm:flex-row gap-2.5 w-full xl:w-auto items-center">
                {/* Search Bar */}
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    placeholder="অর্ডার নং / কাস্টমার নাম / ফোন..."
                    value={orderSearchQuery}
                    onChange={(e) => setOrderSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs sm:text-sm text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-brand-orange"
                  />
                </div>

                {/* Live Phone Courier Fraud / History Check */}
                <div className="flex items-center gap-1.5 w-full sm:w-auto bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-2.5 py-1">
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
                          alert("অনুগ্রহ করে ১১ ডিজিটের মোবাইল নম্বর দিন");
                        }
                      }
                    }}
                    className="text-xs bg-transparent focus:outline-none w-44 sm:w-52 font-mono py-1 text-zinc-800 dark:text-zinc-200"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = courierSearchPhone.replace(/\D/g, "");
                      if (clean.length >= 11) {
                        setActiveCourierModalPhone(clean);
                      } else {
                        alert("অনুগ্রহ করে ১১ ডিজিটের মোবাইল নম্বর দিন");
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
                <span className="text-xs font-semibold text-zinc-500 mr-1 flex items-center gap-1">
                  <Filter className="w-3.5 h-3.5" /> স্ট্যাটাস:
                </span>
                {[
                  { id: "", label: "সব" },
                  { id: "PENDING", label: "পেন্ডিং" },
                  { id: "PROCESSING", label: "প্রসেসিং" },
                  { id: "SHIPPED", label: "শিপড" },
                  { id: "DELIVERED", label: "ডেলিভারড" },
                  { id: "CANCELLED", label: "বাতিল" },
                ].map((st) => (
                  <button
                    key={st.id}
                    onClick={() => {
                      setOrderStatusFilter(st.id);
                      loadOrders(orderDaysFilter, st.id);
                    }}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      orderStatusFilter === st.id
                        ? "bg-brand-orange text-white shadow-sm shadow-brand-orange/20"
                        : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300"
                    }`}
                  >
                    {st.label}
                  </button>
                ))}

                <button
                  onClick={() => loadOrders()}
                  className="p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 rounded-xl transition cursor-pointer ml-1"
                  title="রিফ্রেশ"
                >
                  <RefreshCw size={14} className={orderLoading ? "animate-spin" : ""} />
                </button>
              </div>
            </div>

            {/* Full Width Modern Orders Table */}
            <div className="bg-white dark:bg-zinc-900 rounded-3xl shadow-xs border border-zinc-100 dark:border-zinc-800 overflow-hidden">
              {orderLoading ? (
                <div className="py-20 text-center text-xs text-zinc-400 font-bold animate-pulse flex flex-col items-center gap-2">
                  <RefreshCw size={24} className="animate-spin text-brand-orange" />
                  <span>অর্ডার লোড হচ্ছে...</span>
                </div>
              ) : filteredOrders.length === 0 ? (
                <div className="py-20 text-center text-xs text-zinc-400 font-medium">
                  কোনো অর্ডার খুঁজে পাওয়া যায়নি।
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[900px]">
                    <thead>
                      <tr className="bg-zinc-50 dark:bg-zinc-950 border-b border-zinc-100 dark:border-zinc-800 text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
                        <th className="py-3.5 px-4">অর্ডার নং</th>
                        <th className="py-3.5 px-4">কাস্টমার তথ্য</th>
                        <th className="py-3.5 px-4">ডেলিভারি ঠিকানা</th>
                        <th className="py-3.5 px-4">মোট টাকা</th>
                        <th className="py-3.5 px-4">স্ট্যাটাস পরিবর্তন</th>
                        <th className="py-3.5 px-4">মডারেটর</th>
                        <th className="py-3.5 px-4 text-right">অ্যাকশন</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 text-xs sm:text-sm">
                      {filteredOrders.map((o: any) => (
                        <tr key={o.id} className="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40 transition">
                          {/* Order Info */}
                          <td className="py-3.5 px-4 font-mono font-semibold text-zinc-900 dark:text-white">
                            <div>#{o.orderNumber}</div>
                            <span className="text-[10px] text-zinc-400 font-sans font-normal block">
                              {new Date(o.createdAt).toLocaleDateString("bn-BD", {
                                day: "numeric",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                            {/* Products preview */}
                            <div className="mt-1 space-y-0.5 max-w-[200px]">
                              {o.items?.map((item: any, idx: number) => (
                                <div key={idx} className="flex items-center gap-1.5" title={`${item.productName} ${item.variantName ? `(${item.variantName})` : ''} (x${item.quantity})`}>
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={item.product?.images?.[0]?.imageUrl || "https://placehold.co/100x100?text=No+Image"} alt="" className="w-4 h-4 rounded object-cover shrink-0" />
                                  <p className="text-[10px] text-zinc-500 truncate">
                                    {item.productName} {item.variantName && <span className="text-zinc-400">({item.variantName})</span>} <span className="font-bold text-zinc-700 dark:text-zinc-300">x{item.quantity}</span>
                                  </p>
                                </div>
                              ))}
                            </div>
                          </td>

                          {/* Customer Info */}
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-zinc-900 dark:text-white">{o.customerName}</div>
                            <div className="text-xs text-zinc-500 font-mono">{o.customerPhone}</div>
                            <button
                              type="button"
                              onClick={() => setActiveCourierModalPhone(o.customerPhone)}
                              className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800 mt-1 transition cursor-pointer"
                              title="কাস্টমারের কুরিয়ার পার্সেল ডেলিভারি ও রিটার্ন রেকর্ড দেখুন"
                            >
                              <ShieldCheck size={11} className="text-emerald-600" />
                              <span>কুরিয়ার রেকর্ড</span>
                            </button>
                          </td>

                          {/* Delivery Address */}
                          <td className="py-3.5 px-4 max-w-xs text-xs text-zinc-600 dark:text-zinc-400">
                            <div className="truncate">{o.deliveryAddress}</div>
                            <span className="inline-block mt-0.5 text-[10px] font-semibold text-zinc-400">
                              {o.deliveryZone === "INSIDE_DHAKA" ? "ঢাকার ভেতরে (৭০ ৳)" : "ঢাকার বাইরে (১৫০ ৳)"}
                            </span>
                          </td>

                          {/* Total Amount */}
                          <td className="py-3.5 px-4">
                            <div className="font-black text-zinc-900 dark:text-white">{Number(o.totalAmount || 0).toLocaleString()} ৳</div>
                            <div className="mt-0.5">
                              <span className={`inline-block px-2 py-0.5 rounded-md text-[9px] font-bold ${
                                o.paymentStatus === "PAID"
                                  ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20"
                                  : "bg-amber-50 text-amber-700 dark:bg-amber-950/20"
                              }`}>
                                {o.payment?.paymentMethod || "COD"} • {o.paymentStatus || "PENDING"}
                              </span>
                            </div>
                          </td>

                          {/* Status Selector with Verification Modal */}
                          <td className="py-3.5 px-4">
                            {o.orderStatus === "PENDING" || o.orderStatus === "PROCESSING" ? (
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <select
                                  value={o.orderStatus}
                                  disabled={statusUpdateLoading}
                                  onChange={(e) => {
                                    if (e.target.value === "PROCESSING" && o.orderStatus === "PENDING") {
                                      setVerifyingOrder(o);
                                    } else {
                                      handleUpdateOrder(o.id, { orderStatus: e.target.value });
                                    }
                                  }}
                                  className={`text-xs font-semibold px-2.5 py-1.5 rounded-lg border focus:outline-none transition-colors ${
                                    o.orderStatus === "PROCESSING"
                                      ? "bg-blue-50 border-blue-300 text-blue-800"
                                      : "bg-amber-50 border-amber-300 text-amber-800"
                                  }`}
                                >
                                  <option value="PENDING">পেন্ডিং (PENDING)</option>
                                  <option value="PROCESSING">কনফার্ম ও প্রসেসিং (PROCESSING)</option>
                                  <option value="CANCELLED">✕ বাতিল করুন (CANCEL)</option>
                                </select>

                                {o.orderStatus === "PENDING" && (
                                  <button
                                    type="button"
                                    onClick={() => setVerifyingOrder(o)}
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
                                    o.orderStatus === "DELIVERED"
                                      ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                                      : o.orderStatus === "CANCELLED"
                                      ? "bg-rose-50 border-rose-300 text-rose-800"
                                      : o.orderStatus === "SHIPPED"
                                      ? "bg-indigo-50 border-indigo-300 text-indigo-800"
                                      : "bg-slate-50 border-slate-300 text-slate-800"
                                  }`}
                                >
                                  {o.orderStatus === "SHIPPED"
                                    ? "শিপড (Steadfast)"
                                    : o.orderStatus === "DELIVERED"
                                    ? "ডেলিভারড (স্বয়ংক্রিয়)"
                                    : o.orderStatus === "CANCELLED"
                                    ? "বাতিল"
                                    : o.orderStatus}
                                </span>
                                {(o.orderStatus === "SHIPPED" || o.orderStatus === "DELIVERED") && (
                                  <span className="text-[9px] text-zinc-400 font-medium text-center">
                                    Steadfast অটো-ট্র্যাক
                                  </span>
                                )}
                              </div>
                            )}
                          </td>

                          {/* Moderator Tag */}
                          <td className="py-3.5 px-4">
                            {o.moderator ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-orange-100 text-orange-800 dark:bg-orange-950/40 dark:text-orange-300">
                                {o.moderator.name || o.moderator.username}
                              </span>
                            ) : (
                              <span className="text-[11px] text-zinc-400 italic">অ্যাসাইন নেই</span>
                            )}
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5 flex-wrap">
                              {/* Steadfast Button */}
                              {(o.orderStatus === "PENDING" || o.orderStatus === "PROCESSING") && (
                                <button
                                  type="button"
                                  onClick={() => handleSendToSteadfast(o.id)}
                                  disabled={sendingToSteadfast}
                                  title="স্টেডফাস্ট কুরিয়ারে পাঠান"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#1da086] hover:bg-[#16856f] text-white text-xs font-bold rounded-lg transition shadow-xs cursor-pointer disabled:opacity-50"
                                >
                                  <Truck size={12} />
                                  <span>Steadfast</span>
                                </button>
                              )}

                              {/* Cash Memo Modal */}
                              <button
                                type="button"
                                onClick={() => setSelectedInvoiceOrder(o)}
                                className="inline-flex items-center gap-1 bg-orange-50 hover:bg-orange-100 dark:bg-orange-950/30 text-brand-orange p-1.5 px-2.5 rounded-lg text-xs font-bold border border-orange-200/60 transition cursor-pointer"
                                title="ক্যাশ মেমো প্রিন্ট ও PDF ডাউনলোড"
                              >
                                <Printer size={12} />
                                <span>মেমো</span>
                              </button>

                              {/* Email Memo */}
                              <button
                                type="button"
                                onClick={() => handleSendMemoEmail(o)}
                                disabled={sendingMemoEmail}
                                className="inline-flex items-center gap-1 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 p-1.5 px-2.5 rounded-lg text-xs font-bold border border-blue-200/60 transition cursor-pointer disabled:opacity-50"
                                title="কাস্টমার ও এডমিনকে ক্যাশ মেমো ইমেইল পাঠান"
                              >
                                <Mail size={12} />
                                <span>ইমেইল</span>
                              </button>

                              {/* Manage Button (Opens Order Manager Modal) */}
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedOrder(o);
                                  setStatusNotes("");
                                }}
                                className="inline-flex items-center gap-1 bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-white p-1.5 px-2.5 rounded-lg text-xs font-bold transition cursor-pointer"
                                title="অর্ডার বিস্তারিত ও ডিসকাউন্ট ম্যানেজ করুন"
                              >
                                <Eye size={12} />
                                <span>ম্যানেজ</span>
                              </button>

                              {/* Delete Order */}
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteOrder(o.id)}
                                  className="inline-flex items-center gap-0.5 bg-rose-50 hover:bg-rose-100 text-rose-600 p-1.5 px-2 rounded-lg text-xs font-bold transition cursor-pointer"
                                  title="অর্ডারটি স্থায়ীভাবে মুছে ফেলুন"
                                >
                                  <Trash2 size={12} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* ========================================================================= */}
            {/* ORDER MANAGER MODAL (DETAILED AUDIT, DISCOUNT, ACTIONS)                   */}
            {/* ========================================================================= */}
            {selectedOrder && (
              <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in overflow-y-auto">
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-5 my-auto">
                  <div className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-800 pb-3">
                    <div className="flex items-center gap-2">
                      <ClipboardList size={22} className="text-brand-orange" />
                      <div>
                        <h3 className="text-base font-extrabold text-zinc-900 dark:text-white">
                          Order Manager (#{selectedOrder.orderNumber})
                        </h3>
                        <p className="text-xs text-zinc-500 font-medium">
                          তারিখ: {new Date(selectedOrder.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setSelectedOrder(null)}
                      className="text-zinc-400 hover:text-zinc-600 dark:hover:text-white p-1 font-bold text-sm cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>

                  {/* Order Brief Summary */}
                  <div className="bg-zinc-50 dark:bg-zinc-950 p-4 rounded-2xl border border-zinc-100 dark:border-zinc-900 space-y-2 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-extrabold text-zinc-900 dark:text-white">
                        গ্রাহক: {selectedOrder.customerName} ({selectedOrder.customerPhone})
                      </span>
                      <a
                        href={`/order/${selectedOrder.id}`}
                        target="_blank"
                        className="text-xs text-brand-orange hover:underline font-bold"
                        rel="noreferrer"
                      >
                        পাবলিক ট্র্যাক পেজ ↗
                      </a>
                    </div>
                    <div className="text-zinc-500 space-y-1">
                      <p><strong>ঠিকানা:</strong> {selectedOrder.deliveryAddress} ({selectedOrder.deliveryZone})</p>
                      {selectedOrder.trackingHistory?.find((t: any) => t.status === "NOTE") && (
                        <div className="mt-2 p-2 bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-500 rounded border border-amber-200 dark:border-amber-900/50">
                          <strong>Order Notes:</strong> {selectedOrder.trackingHistory.find((t: any) => t.status === "NOTE").notes.replace("Customer Note: ", "")}
                        </div>
                      )}
                    </div>

                    {/* Print & Email Buttons */}
                    <div className="mt-2.5 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedInvoiceOrder(selectedOrder)}
                        className="flex items-center justify-center gap-2 bg-brand-orange hover:bg-brand-orange/90 text-white py-2 px-3 rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
                      >
                        <Printer size={13} />
                        <span>প্রিন্ট ও PDF মেমো</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSendMemoEmail(selectedOrder)}
                        disabled={sendingMemoEmail}
                        className="flex items-center justify-center gap-1.5 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 py-2 px-3 rounded-xl text-xs font-bold transition border border-zinc-200 dark:border-zinc-700 cursor-pointer disabled:opacity-50"
                      >
                        <Mail size={13} className="text-brand-orange" />
                        <span>{sendingMemoEmail ? "পাঠানো হচ্ছে..." : "ইমেইল মেমো পাঠান"}</span>
                      </button>
                    </div>
                  </div>

                  {/* Courier Fraud & Trust Check */}
                  <div className="space-y-1.5">
                    <CourierCheckWidget phone={selectedOrder.customerPhone} />
                  </div>

                  {/* Items list */}
                  <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                    <p className="text-[10px] font-black uppercase text-zinc-400 tracking-wider">অর্ডারকৃত পণ্য তালিকা</p>
                    <div className="space-y-1.5 font-medium text-xs">
                      {selectedOrder.items?.map((item: any) => (
                        <div key={item.id} className="flex justify-between items-center text-xs">
                          <span className="truncate max-w-[280px] font-bold text-zinc-800 dark:text-zinc-200">
                            {item.productName} ({item.variantName || "Standard"})
                          </span>
                          <span className="font-mono text-zinc-600 dark:text-zinc-400">
                            {item.quantity} x {Number(item.unitPrice).toLocaleString()} = {Number(item.totalPrice || item.quantity * item.unitPrice).toLocaleString()} ৳
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Financial Breakdown & Special Bargaining Discount Box */}
                  <div className="bg-zinc-50 dark:bg-zinc-950 p-4 rounded-2xl border border-zinc-100 dark:border-zinc-900 space-y-3">
                    <span className="text-[10px] font-black uppercase text-zinc-400 tracking-wider">হিসাব ও বিশেষ ছাড় (Discount)</span>

                    <div className="p-3 bg-orange-50/80 dark:bg-orange-950/20 rounded-xl border border-orange-200/60 dark:border-orange-900/40 space-y-2">
                      <label className="block text-[11px] font-bold text-orange-900 dark:text-orange-200">
                        বিশেষ ছাড় / ডিসকাউন্ট (টাকা):
                      </label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <input
                            type="number"
                            min="0"
                            placeholder="0"
                            value={customDiscountInput}
                            onChange={(e) => setCustomDiscountInput(e.target.value)}
                            className="w-full bg-white dark:bg-zinc-900 border border-orange-200 dark:border-orange-800 rounded-lg py-2 pl-3 pr-7 text-xs font-bold outline-none focus:border-brand-orange"
                          />
                          <span className="absolute right-2.5 top-2 text-xs text-zinc-400 font-bold">৳</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleApplyCustomDiscount(selectedOrder.id)}
                          disabled={updatingDiscount}
                          className="bg-brand-orange hover:bg-brand-orange/90 text-white text-xs font-bold px-4 py-2 rounded-lg transition disabled:opacity-50 cursor-pointer shadow-sm"
                        >
                          {updatingDiscount ? "সেভ হচ্ছে..." : "সেভ করুন"}
                        </button>
                      </div>
                      <p className="text-[10px] text-zinc-500">
                        * কাস্টমারের সাথে রফা করা ছাড়ের পরিমাণ লিখুন (ডিফল্ট 0)। ক্যাশ মেমো ও স্টেডফাস্ট COD-তে এই ছাড় স্বয়ংক্রিয়ভাবে কার্যকর হবে।
                      </p>
                    </div>

                    <div className="space-y-1.5 text-xs font-bold text-zinc-600 dark:text-zinc-400">
                      <div className="flex justify-between">
                        <span>পণ্য সাবটোটাল:</span>
                        <span className="text-zinc-900 dark:text-white">
                          {(
                            Number(selectedOrder.subtotalAmount) ||
                            Number(selectedOrder.totalAmount || 0) - Number(selectedOrder.deliveryCharge || 0)
                          ).toLocaleString()}{" "}
                          ৳
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>বিশেষ ছাড় (ডিসকাউন্ট):</span>
                        <span className={Number(selectedOrder.discountAmount || 0) > 0 ? "text-emerald-600 font-black" : "text-zinc-900 dark:text-white"}>
                          {Number(selectedOrder.discountAmount || 0) > 0 ? `-${Number(selectedOrder.discountAmount).toLocaleString()} ৳` : "0 ৳"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>ডেলিভারি চার্জ:</span>
                        <span className="text-zinc-900 dark:text-white">+{Number(selectedOrder.deliveryCharge || 0).toLocaleString()} ৳</span>
                      </div>
                      <div className="flex justify-between items-center text-sm font-black text-brand-orange pt-1.5 border-t border-zinc-200 dark:border-zinc-800">
                        <span>কাস্টমার পরিশোধ করবে (Net Total):</span>
                        <span className="text-base font-extrabold">{Number(selectedOrder.totalAmount || 0).toLocaleString()} ৳</span>
                      </div>
                    </div>
                  </div>

                  {/* Courier Actions (Steadfast / Pathao / Status / Notes) */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[10px] font-black uppercase text-zinc-400 tracking-wider">কুরিয়ার ও ডেলিভারি অ্যাকশন</h4>
                      <span className="text-xs font-bold text-zinc-500">
                        বর্তমান স্ট্যাটাস: <strong className="text-brand-orange">{selectedOrder.orderStatus}</strong>
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleSendToSteadfast(selectedOrder.id)}
                        disabled={sendingToSteadfast || selectedOrder.orderStatus === "SHIPPED" || selectedOrder.orderStatus === "DELIVERED"}
                        className="bg-[#1da086] hover:bg-[#16856f] text-white p-2.5 rounded-xl text-xs font-bold transition shadow-sm flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                      >
                        <Truck size={14} />
                        <span>{sendingToSteadfast ? "পাঠানো হচ্ছে..." : "Steadfast এ পাঠান"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSendToPathao(selectedOrder.id)}
                        disabled={sendingToPathao || selectedOrder.orderStatus === "SHIPPED" || selectedOrder.orderStatus === "DELIVERED"}
                        className="bg-red-600 hover:bg-red-700 text-white p-2.5 rounded-xl text-xs font-bold transition shadow-sm flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                      >
                        <Truck size={14} />
                        <span>{sendingToPathao ? "পাঠানো হচ্ছে..." : "Pathao এ পাঠান"}</span>
                      </button>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-zinc-400 mb-1 uppercase">Audit Notes (ঐচ্ছিক)</label>
                      <input
                        type="text"
                        placeholder="e.g. কাস্টমারকে কল দিয়ে কনফার্ম করা হয়েছে"
                        value={statusNotes}
                        onChange={(e) => setStatusNotes(e.target.value)}
                        className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2 text-xs font-semibold outline-none focus:border-brand-orange"
                      />
                    </div>
                  </div>

                  {/* Close Button */}
                  <div className="pt-2 flex justify-end border-t border-zinc-100 dark:border-zinc-800">
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(null)}
                      className="px-5 py-2 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-750 text-zinc-700 dark:text-zinc-200 rounded-xl text-xs font-bold transition cursor-pointer"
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
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4 my-auto">
                  <div className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-800 pb-3">
                    <div className="flex items-center gap-2">
                      <ShieldCheck size={22} className="text-brand-orange" />
                      <div>
                        <h3 className="text-sm font-extrabold text-zinc-900 dark:text-white">
                          অর্ডার অনুমোদন ও কুরিয়ার সেফটি ভেরিফিকেশন (#{verifyingOrder.orderNumber})
                        </h3>
                        <p className="text-[11px] text-zinc-500 font-medium">
                          অর্ডার কনফার্ম করার আগে গ্রাহকের কুরিয়ার ডেলিভারি ও রিটার্ন রেকর্ড যাচাই করুন
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setVerifyingOrder(null)}
                      className="text-zinc-400 hover:text-zinc-600 dark:hover:text-white p-1 font-bold text-sm cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>

                  {/* Customer & Order Brief */}
                  <div className="bg-zinc-50 dark:bg-zinc-950 p-3.5 rounded-2xl border border-zinc-100 dark:border-zinc-800 grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-[10px] text-zinc-400 font-bold block uppercase">কাস্টমার:</span>
                      <span className="font-extrabold text-zinc-800 dark:text-zinc-200">{verifyingOrder.customerName}</span>
                      <span className="block text-zinc-500 font-mono mt-0.5">{verifyingOrder.customerPhone}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-zinc-400 font-bold block uppercase">মোট বিল:</span>
                      <span className="text-sm font-black text-brand-orange">
                        {Number(verifyingOrder.totalAmount || 0).toLocaleString()} ৳
                      </span>
                      <span className="block text-[11px] text-zinc-500 mt-0.5">
                        {verifyingOrder.deliveryZone === "INSIDE_DHAKA" ? "ঢাকার ভিতরে" : "ঢাকার বাইরে"}
                      </span>
                    </div>
                    <div className="col-span-2 text-zinc-600 dark:text-zinc-400 pt-1 border-t border-zinc-100 dark:border-zinc-800">
                      <span className="text-[10px] text-zinc-400 font-bold block uppercase">ডেলিভারি ঠিকানা:</span>
                      <span>{verifyingOrder.deliveryAddress}</span>
                    </div>
                  </div>

                  {/* Live Courier Trust Widget */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
                      <ShieldCheck size={13} className="text-emerald-600" />
                      <span>গ্রাহকের কুরিয়ার ট্রাস্ট ও সেফটি রেকর্ড (Steadfast + Store):</span>
                    </label>
                    <CourierCheckWidget phone={verifyingOrder.customerPhone} />
                  </div>

                  {/* Action Buttons */}
                  <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
                    <button
                      onClick={() => setVerifyingOrder(null)}
                      className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 rounded-xl text-xs font-bold transition cursor-pointer"
                    >
                      ফিরে যান
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          handleUpdateOrder(verifyingOrder.id, { orderStatus: "CANCELLED" });
                          setVerifyingOrder(null);
                        }}
                        disabled={statusUpdateLoading}
                        className="px-4 py-2 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400 rounded-xl text-xs font-bold transition cursor-pointer border border-rose-200 dark:border-rose-800"
                      >
                        ✕ অর্ডার বাতিল করুন
                      </button>
                      <button
                        onClick={() => {
                          handleUpdateOrder(verifyingOrder.id, { orderStatus: "PROCESSING" });
                          setVerifyingOrder(null);
                        }}
                        disabled={statusUpdateLoading}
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
        )}

        {/* ================================== TAB 1.5: CUSTOMERS MANAGEMENT ================================== */}
        {isAdmin && activeTab === "CUSTOMERS" && (
          <CustomersManagement
            onSelectOrder={() => {
              setActiveTab("ORDERS");
            }}
          />
        )}

        {/* ================================== TAB 2: PRODUCTS MANAGER (NEW) ================================== */}
        {activeTab === "PRODUCTS" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* Products Table (8 cols) */}
            <div className="lg:col-span-8 bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-900 rounded-3xl p-6 shadow-xs space-y-4">
              <div className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-900 pb-3">
                <h2 className="text-sm font-extrabold text-zinc-805 dark:text-zinc-200">System Product Catalog</h2>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setEditingProduct(null);
                      setShowAddProductForm(!showAddProductForm);
                      setProductError("");
                      setProductSuccess("");
                    }}
                    className="flex items-center gap-1 bg-brand-orange hover:bg-brand-orange/95 text-white py-1.5 px-3 rounded-xl text-[10px] font-extrabold transition shadow-md shadow-brand-orange/10"
                  >
                    <Plus size={12} />
                    <span>Add Product</span>
                  </button>
                  <button
                    onClick={loadAdminProducts}
                    className="p-1.5 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-400 rounded-xl transition"
                    title="Refresh product list"
                  >
                    <RefreshCw size={14} className={adminProductLoading ? "animate-spin" : ""} />
                  </button>
                </div>
              </div>

              {/* Stock Filter Pills */}
              <div className="flex flex-wrap items-center gap-2 pt-1 pb-1">
                <button
                  type="button"
                  onClick={() => setProductStockFilter("ALL")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                    productStockFilter === "ALL"
                      ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-sm"
                      : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300"
                  }`}
                >
                  <span>সকল পণ্য</span>
                  <span className="text-[10px] opacity-75 font-semibold">({adminProducts.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setProductStockFilter("IN_STOCK")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                    productStockFilter === "IN_STOCK"
                      ? "bg-emerald-600 text-white shadow-sm"
                      : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-400"
                  }`}
                >
                  <span>মজুত আছে</span>
                  <span className="text-[10px] font-semibold">({adminProducts.filter(p => p.stockQuantity > currentThreshold).length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setProductStockFilter("LOW_STOCK")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                    productStockFilter === "LOW_STOCK"
                      ? "bg-amber-600 text-white shadow-sm"
                      : "bg-amber-50 text-amber-700 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-400"
                  }`}
                >
                  <AlertTriangle size={12} />
                  <span>স্টক কম (≤ {currentThreshold})</span>
                  <span className="text-[10px] bg-amber-500/20 px-1.5 py-0.5 rounded-full font-extrabold">{lowStockProductsList.length}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setProductStockFilter("OUT_OF_STOCK")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                    productStockFilter === "OUT_OF_STOCK"
                      ? "bg-rose-600 text-white shadow-sm"
                      : "bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-400"
                  }`}
                >
                  <span>স্টক শেষ (০)</span>
                  <span className="text-[10px] bg-rose-500/20 px-1.5 py-0.5 rounded-full font-extrabold">{outOfStockCount}</span>
                </button>
              </div>

              {adminProductLoading ? (
                <div className="py-20 text-center text-xs text-zinc-400 font-bold animate-pulse">Loading products...</div>
              ) : adminProducts.length === 0 ? (
                <div className="py-20 text-center text-xs text-zinc-400 font-medium border border-dashed border-zinc-100 dark:border-zinc-900 rounded-2xl">
                  No products registered in database.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-semibold text-zinc-655 dark:text-zinc-345 border-collapse min-w-[700px]">
                    <thead>
                      <tr className="border-b border-zinc-100 dark:border-zinc-900 text-[10px] text-zinc-400 font-bold uppercase tracking-wider">
                        <th className="pb-3 pr-2">Product</th>
                        <th className="pb-3 pr-2">Category</th>
                        <th className="pb-3 pr-2">Price</th>
                        <th className="pb-3 pr-2">Stock</th>
                        <th className="pb-3 pr-2">Banner</th>
                        <th className="pb-3 pr-2">Active</th>
                        <th className="pb-3 pr-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-zinc-900">
                      {adminProducts
                        .filter((p) => {
                          if (productStockFilter === "IN_STOCK") return p.stockQuantity > currentThreshold;
                          if (productStockFilter === "LOW_STOCK") return p.stockQuantity <= currentThreshold && p.stockQuantity > 0;
                          if (productStockFilter === "OUT_OF_STOCK") return p.stockQuantity <= 0;
                          return true;
                        })
                        .map((p) => (
                        <tr key={p.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-900/30 transition">
                          <td className="py-3 pr-2 flex items-center gap-2">
                            <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-zinc-100 dark:border-zinc-800 bg-zinc-50">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={p.images?.[0]?.imageUrl || "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=100"} alt="" className="w-full h-full object-cover" />
                            </div>
                            <div className="truncate max-w-[130px]">
                              <p className="font-bold text-zinc-808 dark:text-zinc-200 truncate">{p.name}</p>
                              <p className="text-[9px] text-zinc-400 truncate">{p.sku}</p>
                            </div>
                          </td>
                          <td className="py-3 pr-2 font-bold">{p.category?.name}</td>
                          <td className="py-3 pr-2">
                            <div className="font-extrabold text-zinc-900 dark:text-white">
                              ৳{p.price}
                            </div>
                            <div className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400 flex items-center gap-1 mt-0.5">
                              <span>ক্রয়: ৳{p.costPrice || 0}</span>
                              {p.costPrice ? (
                                <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                                  (+৳{p.price - p.costPrice} লাভ)
                                </span>
                              ) : (
                                <span className="text-amber-500 font-medium">(ক্রয়মূল্য ০)</span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 pr-2">
                            <div className="flex items-center gap-1.5">
                              {p.stockQuantity <= 0 ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200/50">
                                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
                                  স্টক শেষ (০)
                                </span>
                              ) : p.stockQuantity <= currentThreshold ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200/50">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                                  {p.stockQuantity} টি বাকি (Low)
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                                  ✓ {p.stockQuantity} টি
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setQuickRestockProduct(p);
                                  setQuickRestockQty(String(p.stockQuantity));
                                }}
                                className="p-1 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-brand-orange rounded-lg transition"
                                title="দ্রুত স্টক আপডেট (Quick Restock)"
                              >
                                <Plus size={12} />
                              </button>
                            </div>
                          </td>
                          <td className="py-3 pr-2">
                            <button
                              onClick={() => handleToggleBanner(p.id, p.isBanner)}
                              className={`px-2 py-0.5 rounded-full text-[9px] font-black ${
                                p.isBanner
                                  ? "bg-amber-50 text-amber-600 dark:bg-amber-950/20"
                                  : "bg-zinc-100 text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400"
                              }`}
                            >
                              {p.isBanner ? "YES" : "NO"}
                            </button>
                          </td>
                          <td className="py-3 pr-2">
                            <button
                              onClick={() => handleToggleProductActive(p.id, p.isActive)}
                              className={`px-2 py-0.5 rounded-full text-[9px] font-black ${
                                p.isActive
                                  ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20"
                                  : "bg-rose-50 text-rose-600 dark:bg-rose-950/20"
                              }`}
                            >
                              {p.isActive ? "ACTIVE" : "DISABLED"}
                            </button>
                          </td>
                          <td className="py-3 text-right space-x-1 whitespace-nowrap">
                            <button
                              onClick={() => {
                                setShowAddProductForm(false);
                                setEditingProduct(p);
                                setProductError("");
                                setProductSuccess("");
                              }}
                              className="inline-flex items-center gap-0.5 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-750 dark:text-zinc-250 p-1 px-2.5 rounded-lg text-[9px] font-extrabold transition"
                            >
                              <Edit size={10} />
                              <span>Edit</span>
                            </button>
                            {isAdmin && (
                              <button
                                onClick={() => handleDeleteProduct(p.id)}
                                className="inline-flex items-center gap-0.5 bg-rose-50 hover:bg-rose-100 text-rose-600 p-1 px-2.5 rounded-lg text-[9px] font-extrabold transition"
                                title="Delete Product"
                              >
                                <Trash2 size={10} />
                                <span>Delete</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Left/Right Action Editor Panels (4 cols) */}
            <div className="lg:col-span-4 space-y-6">
              
              {/* Form A: Add Product */}
              {showAddProductForm && (
                <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-900 p-6 rounded-3xl shadow-xs space-y-4 animate-in fade-in duration-200">
                  <div>
                    <h3 className="font-extrabold text-sm text-zinc-900 dark:text-white">Upload New Product</h3>
                    <p className="text-[10px] text-zinc-400 font-semibold mt-0.5">Register a new product in the public catalog</p>
                  </div>

                  {productError && (
                    <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 text-[10px] p-2.5 rounded-lg font-bold">
                      {productError}
                    </div>
                  )}

                  <form onSubmit={handleUploadProduct} className="space-y-3.5 text-xs font-bold">
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 mb-1 uppercase tracking-wider">Product Name</label>
                      <input
                        type="text"
                        placeholder="e.g. Organic Wild Honey"
                        value={pName}
                        onChange={(e) => setPName(e.target.value)}
                        required
                        className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2 outline-none focus:border-brand-orange transition"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 mb-1 uppercase tracking-wider">Category</label>
                      <select
                        value={pCategoryId}
                        onChange={(e) => setPCategoryId(e.target.value)}
                        required
                        className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2 outline-none focus:border-brand-orange transition"
                      >
                        <option value="">Select a Category</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-zinc-500 mb-1 uppercase tracking-wider">
                          বিক্রয়মূল্য (Selling Price ৳) *
                        </label>
                        <input
                          type="number"
                          placeholder="e.g. 750"
                          value={pPrice}
                          onChange={(e) => setPPrice(e.target.value)}
                          required
                          className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2 outline-none focus:border-brand-orange transition font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mb-1 uppercase tracking-wider flex items-center gap-1">
                          <span>ক্রয়মূল্য (Buying Cost ৳) *</span>
                        </label>
                        <input
                          type="number"
                          placeholder="e.g. 450"
                          value={pCostPrice}
                          onChange={(e) => setPCostPrice(e.target.value)}
                          required
                          className="w-full bg-zinc-50 dark:bg-zinc-950 border border-emerald-300 dark:border-emerald-800 rounded-xl p-2 outline-none focus:border-emerald-500 transition font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-zinc-500 mb-1 uppercase tracking-wider">ডিসকাউন্ট পূর্বমূল্য</label>
                        <input
                          type="number"
                          placeholder="e.g. 950"
                          value={pComparePrice}
                          onChange={(e) => setPComparePrice(e.target.value)}
                          className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2 outline-none focus:border-brand-orange transition"
                        />
                      </div>

                      {/* Live Profit Preview */}
                      {pPrice && pCostPrice && Number(pPrice) > 0 && (
                        <div className="col-span-3 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 flex items-center justify-between text-xs">
                          <span className="text-emerald-800 dark:text-emerald-300 font-bold flex items-center gap-1.5">
                            <TrendingUp size={14} className="text-emerald-600" />
                            প্রতি পিসে লাভ (Gross Profit per unit):
                          </span>
                          <span className="font-black text-emerald-700 dark:text-emerald-300 text-sm">
                            ৳{Math.max(0, Number(pPrice) - Number(pCostPrice))}
                            <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 ml-1.5">
                              ({Math.round(((Number(pPrice) - Number(pCostPrice)) / Number(pPrice)) * 100)}% মার্জিন)
                            </span>
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-zinc-500 mb-1 uppercase tracking-wider">Initial Stock</label>
                        <input
                          type="number"
                          placeholder="e.g. 50"
                          value={pStock}
                          onChange={(e) => setPStock(e.target.value)}
                          required
                          className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2 outline-none focus:border-brand-orange transition"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 mb-1 uppercase tracking-wider">Product Image (Upload or URL)</label>
                      <div className="flex gap-2 items-center">
                        <label className="shrink-0 bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 cursor-pointer p-2 rounded-xl text-xs font-bold transition">
                          Upload Image
                          <input 
                            type="file" 
                            accept="image/*" 
                            className="hidden" 
                            onChange={(e) => handleImageFileSelect(e, setPImageUrl)}
                          />
                        </label>
                        <input
                          type="text"
                          placeholder="Or paste image URL"
                          value={pImageUrl}
                          onChange={(e) => setPImageUrl(e.target.value)}
                          required
                          className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2 outline-none focus:border-brand-orange text-[10px] transition"
                        />
                      </div>
                      {pImageUrl && pImageUrl.startsWith("data:image") && (
                        <div className="mt-2 text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">✓ Image loaded from memory</div>
                      )}
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 mb-1 uppercase tracking-wider">Default Variant Name</label>
                      <input
                        type="text"
                        placeholder="e.g. Size: Medium or Bottle: 250g"
                        value={pVariantName}
                        onChange={(e) => setPVariantName(e.target.value)}
                        required
                        className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2 outline-none focus:border-brand-orange transition"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 mb-1 uppercase tracking-wider">Product Description</label>
                      <textarea
                        placeholder="Detail details, extraction process, ingredients..."
                        value={pDescription}
                        onChange={(e) => setPDescription(e.target.value)}
                        rows={2}
                        className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2 outline-none focus:border-brand-orange transition resize-none"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-brand-orange hover:bg-brand-orange/95 text-white font-extrabold py-2.5 rounded-xl transition shadow-md shadow-brand-orange/10 active:scale-98 text-xs"
                    >
                      Upload Product & Variants
                    </button>
                  </form>
                </div>
              )}

              {/* Form B: Edit Product */}
              {editingProduct && (
                <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-900 p-6 rounded-3xl shadow-xs space-y-4 animate-in fade-in duration-200">
                  <div className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-900 pb-2">
                    <div>
                      <h3 className="font-extrabold text-sm text-zinc-900 dark:text-white">Edit Product</h3>
                      <p className="text-[10px] text-zinc-400 font-semibold mt-0.5">Modify parameters for active item</p>
                    </div>
                    <button
                      onClick={() => setEditingProduct(null)}
                      className="text-xs text-zinc-400 hover:text-zinc-600 font-bold"
                    >
                      Cancel
                    </button>
                  </div>

                  {productError && (
                    <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 text-[10px] p-2.5 rounded-lg font-bold">
                      {productError}
                    </div>
                  )}

                  <form onSubmit={handleSaveEditProduct} className="space-y-3.5 text-xs font-bold">
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 mb-1 uppercase tracking-wider">Product Name</label>
                      <input
                        type="text"
                        value={editingProduct.name}
                        onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                        required
                        className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2 outline-none focus:border-brand-orange transition"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 mb-1 uppercase tracking-wider">Category</label>
                      <select
                        value={editingProduct.categoryId}
                        onChange={(e) => setEditingProduct({ ...editingProduct, categoryId: e.target.value })}
                        required
                        className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2 outline-none focus:border-brand-orange transition"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-zinc-500 mb-1 uppercase tracking-wider">
                          বিক্রয়মূল্য (Selling Price ৳) *
                        </label>
                        <input
                          type="number"
                          value={editingProduct.price}
                          onChange={(e) => setEditingProduct({ ...editingProduct, price: e.target.value })}
                          required
                          className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2 outline-none focus:border-brand-orange transition font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mb-1 uppercase tracking-wider flex items-center gap-1">
                          <span>ক্রয়মূল্য (Buying Cost ৳) *</span>
                        </label>
                        <input
                          type="number"
                          placeholder="e.g. 450"
                          value={editingProduct.costPrice || ""}
                          onChange={(e) => setEditingProduct({ ...editingProduct, costPrice: e.target.value ? parseFloat(e.target.value) : null })}
                          required
                          className="w-full bg-zinc-50 dark:bg-zinc-950 border border-emerald-300 dark:border-emerald-800 rounded-xl p-2 outline-none focus:border-emerald-500 transition font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-zinc-500 mb-1 uppercase tracking-wider">ডিসকাউন্ট পূর্বমূল্য</label>
                        <input
                          type="number"
                          value={editingProduct.compareAtPrice || ""}
                          onChange={(e) => setEditingProduct({ ...editingProduct, compareAtPrice: e.target.value ? parseFloat(e.target.value) : null })}
                          className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2 outline-none focus:border-brand-orange transition font-bold"
                        />
                      </div>

                      {/* Live Profit Preview */}
                      {editingProduct.price && editingProduct.costPrice && Number(editingProduct.price) > 0 && (
                        <div className="col-span-3 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 flex items-center justify-between text-xs">
                          <span className="text-emerald-800 dark:text-emerald-300 font-bold flex items-center gap-1.5">
                            <TrendingUp size={14} className="text-emerald-600" />
                            প্রতি পিসে লাভ (Gross Profit per unit):
                          </span>
                          <span className="font-black text-emerald-700 dark:text-emerald-300 text-sm">
                            ৳{Math.max(0, Number(editingProduct.price) - Number(editingProduct.costPrice))}
                            <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 ml-1.5">
                              ({Math.round(((Number(editingProduct.price) - Number(editingProduct.costPrice)) / Number(editingProduct.price)) * 100)}% মার্জিন)
                            </span>
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-zinc-500 mb-1 uppercase tracking-wider">Product Code (SKU)</label>
                        <input
                          type="text"
                          value={editingProduct.sku || ""}
                          disabled
                          className="w-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2 outline-none text-zinc-500 cursor-not-allowed"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-zinc-500 mb-1 uppercase tracking-wider">Stock Level</label>
                        <input
                          type="number"
                          value={editingProduct.stockQuantity}
                          onChange={(e) => setEditingProduct({ ...editingProduct, stockQuantity: e.target.value })}
                          required
                          className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2 outline-none focus:border-brand-orange transition"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 mb-1 uppercase tracking-wider">Product Description</label>
                      <textarea
                        value={editingProduct.description || ""}
                        onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                        rows={3}
                        className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2 outline-none focus:border-brand-orange transition resize-none"
                      />
                    </div>

                    {/* Additional Info for Show More */}
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 mb-1 uppercase tracking-wider">Show More – অতিরিক্ত তথ্য</label>
                      <textarea
                        value={editingProduct.additionalInfo || ""}
                        onChange={(e) => setEditingProduct({ ...editingProduct, additionalInfo: e.target.value })}
                        rows={3}
                        placeholder="যেমন: উপাদান, সাইজ চার্ট, যত্নের নির্দেশনা..."
                        className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2 outline-none focus:border-brand-orange transition resize-none text-xs"
                      />
                    </div>

                    {/* Extra Color Images for Show More */}
                    <div>
                      <div className="flex justify-between items-end mb-1">
                        <div>
                          <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Show More – অন্য কালারের ছবি (Upload or URL)</label>
                          <p className="text-[9px] text-zinc-400 mt-0.5">প্রতিটি URL আলাদা লাইনে লিখুন, অথবা সরাসরি আপলোড করুন</p>
                        </div>
                        <label className="shrink-0 bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 cursor-pointer px-2 py-1 rounded-lg text-[9px] font-bold transition">
                          + Upload Image
                          <input 
                            type="file" 
                            accept="image/*" 
                            className="hidden" 
                            onChange={(e) => handleImageFileSelect(e, (base64) => {
                              const current = editingProduct.extraImages || [];
                              setEditingProduct({ ...editingProduct, extraImages: [...current, base64] });
                            })}
                          />
                        </label>
                      </div>
                      <textarea
                        value={(editingProduct.extraImages || []).join("\n")}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            extraImages: e.target.value
                              .split("\n")
                              .map((u: string) => u.trim())
                              .filter((u: string) => u.length > 0),
                          })
                        }
                        rows={4}
                        placeholder={"https://example.com/red.jpg\nhttps://example.com/blue.jpg"}
                        className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2 outline-none focus:border-brand-orange transition resize-none text-[10px] font-mono leading-tight whitespace-pre"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-white text-black border border-black hover:bg-zinc-100 font-extrabold py-2.5 rounded-xl transition active:scale-98 text-xs"
                    >
                      Save Catalog Updates
                    </button>
                  </form>
                </div>
              )}

              {/* Inactive Selector fallback panel */}
              {!showAddProductForm && !editingProduct && (
                <div className="py-20 text-center text-xs text-zinc-400 font-medium flex flex-col items-center gap-2 border border-dashed border-zinc-150 dark:border-zinc-850 rounded-3xl p-6 bg-white dark:bg-zinc-900/40">
                  <ClipboardList size={24} />
                  <span>Click **Add Product** at the top or **Edit** on a row to modify the catalog.</span>
                </div>
              )}

            </div>

          </div>
        )}

        {/* ================================== TAB 3: COUPON MANAGER ================================== */}
        {activeTab === "COUPONS" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* Generate Coupon Form */}
            <div className="lg:col-span-5 bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-900 rounded-3xl p-6 shadow-xs space-y-6">
              <div>
                <h2 className="text-sm font-extrabold text-zinc-805 dark:text-zinc-200">Create Discount Coupon</h2>
                <p className="text-[10px] text-zinc-400 mt-1 font-semibold">Define promotional campaign discount parameters</p>
              </div>

              {couponError && (
                <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 text-xs p-3 rounded-lg font-bold">
                  {couponError}
                </div>
              )}
              {couponSuccess && (
                <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/50 text-emerald-600 dark:text-emerald-400 text-xs p-3 rounded-lg font-bold">
                  {couponSuccess}
                </div>
              )}

              <form onSubmit={handleCreateCoupon} className="space-y-4 text-xs font-bold">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-zinc-500 mb-1.5 uppercase tracking-wider">Coupon Code</label>
                    <input
                      type="text"
                      placeholder="e.g. SPECIAL20"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      required
                      className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 outline-none uppercase tracking-wide focus:border-brand-orange transition"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-zinc-500 mb-1.5 uppercase tracking-wider">Discount Type</label>
                    <select
                      value={discountType}
                      onChange={(e) => setDiscountType(e.target.value)}
                      className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 outline-none focus:border-brand-orange transition"
                    >
                      <option value="PERCENTAGE">Percentage (%)</option>
                      <option value="FIXED">Fixed Amount (TK)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[9px] font-bold text-zinc-500 mb-1.5 uppercase">Value</label>
                    <input
                      type="number"
                      placeholder="e.g. 15"
                      value={discountValue}
                      onChange={(e) => setDiscountValue(e.target.value)}
                      required
                      className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2 outline-none focus:border-brand-orange transition"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-zinc-500 mb-1.5 uppercase">Min Order</label>
                    <input
                      type="number"
                      placeholder="e.g. 500"
                      value={minCartAmount}
                      onChange={(e) => setMinCartAmount(e.target.value)}
                      className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2 outline-none focus:border-brand-orange transition"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-zinc-500 mb-1.5 uppercase">Max Cap</label>
                    <input
                      type="number"
                      placeholder="e.g. 250"
                      value={maxDiscountAmount}
                      onChange={(e) => setMaxDiscountAmount(e.target.value)}
                      className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2 outline-none focus:border-brand-orange transition"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-zinc-500 mb-1.5 uppercase tracking-wider">Starts At</label>
                    <input
                      type="date"
                      value={startsAt}
                      onChange={(e) => setStartsAt(e.target.value)}
                      required
                      className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2 focus:border-brand-orange transition outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-zinc-500 mb-1.5 uppercase tracking-wider">Expires At</label>
                    <input
                      type="date"
                      value={expiresAt}
                      onChange={(e) => setExpiresAt(e.target.value)}
                      required
                      className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2 focus:border-brand-orange transition outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-zinc-500 mb-1.5 uppercase tracking-wider">Usage Limit (Max Uses)</label>
                  <input
                    type="number"
                    placeholder="e.g. 200 (Empty for unlimited)"
                    value={usageLimit}
                    onChange={(e) => setUsageLimit(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-850 rounded-xl p-2.5 outline-none focus:border-brand-orange transition"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-brand-orange hover:bg-brand-orange/95 text-white font-extrabold py-2.5 px-4 rounded-xl transition flex items-center justify-center gap-1 shadow-lg shadow-brand-orange/10 active:scale-98"
                >
                  <Plus size={14} />
                  <span>Generate Code</span>
                </button>
              </form>
            </div>

            {/* Coupons List */}
            <div className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-900 rounded-3xl p-6 shadow-xs space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-sm font-extrabold text-zinc-805 dark:text-zinc-200">Active Campaign Coupons</h2>
                <button
                  onClick={loadCoupons}
                  className="p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 rounded-xl transition"
                >
                  <RefreshCw size={14} className={couponLoading ? "animate-spin" : ""} />
                </button>
              </div>

              {couponLoading ? (
                <div className="py-20 text-center text-xs text-zinc-400 font-bold animate-pulse">Loading coupons...</div>
              ) : coupons.length === 0 ? (
                <div className="py-20 text-center text-xs text-zinc-400 font-medium border border-dashed border-zinc-100 dark:border-zinc-900 rounded-2xl">
                  No coupons registered in database yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-semibold text-zinc-655 dark:text-zinc-345 border-collapse min-w-[650px]">
                    <thead>
                      <tr className="border-b border-zinc-100 dark:border-zinc-900 text-[10px] text-zinc-400 font-bold uppercase tracking-wider">
                        <th className="pb-3 pr-2">Code</th>
                        <th className="pb-3 pr-2">Discount</th>
                        <th className="pb-3 pr-2">Min Spend</th>
                        <th className="pb-3 pr-2">Usage</th>
                        <th className="pb-3 pr-2">Expires</th>
                        <th className="pb-3 pr-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-zinc-900">
                      {coupons.map((c) => (
                        <tr key={c.id}>
                          <td className="py-3 font-bold text-zinc-808 dark:text-zinc-200">{c.code}</td>
                          <td className="py-3">
                            {c.discountType === "PERCENTAGE" ? `${c.discountValue}%` : `${c.discountValue} TK`}
                          </td>
                          <td className="py-3">{c.minCartAmount} TK</td>
                          <td className="py-3">
                            {c.usedCount} / {c.usageLimit || "∞"}
                          </td>
                          <td className="py-3 text-[10px] text-zinc-400">{new Date(c.expiresAt).toLocaleDateString()}</td>
                          <td className="py-3 text-right">
                            <button
                              onClick={() => handleDeleteCoupon(c.id)}
                              className="text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 p-1.5 rounded-lg transition"
                              title="Delete Coupon"
                            >
                              <Trash2 size={14} />
                            </button>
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

        {/* ================================== TAB 4: SYSTEM SETTINGS ================================== */}
        {isAdmin && activeTab === "SETTINGS" && (
          <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-900 rounded-3xl p-6 shadow-xs max-w-2xl">
            <div className="border-b border-zinc-155 dark:border-zinc-845 pb-4 mb-6">
              <h2 className="text-sm font-extrabold text-zinc-805 dark:text-zinc-200">Reconfigure Shipping Variables</h2>
              <p className="text-[10px] text-zinc-400 mt-1 font-semibold">Set rates inside/outside Dhaka and configure free shipping caps</p>
            </div>

            {settingsError && (
              <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 text-xs p-3 rounded-xl font-bold mb-6">
                {settingsError}
              </div>
            )}
            {settingsSuccess && (
              <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/50 text-emerald-600 dark:text-emerald-400 text-xs p-3 rounded-xl font-bold mb-6">
                {settingsSuccess}
              </div>
            )}

            {settingsLoading ? (
              <div className="py-20 text-center text-xs text-zinc-400 font-bold animate-pulse">Loading settings...</div>
            ) : (
              <form onSubmit={handleSaveSettings} className="space-y-6 text-xs font-bold">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-[10px] font-bold text-zinc-500 mb-1.5 uppercase tracking-wider flex items-center gap-1">
                      <Truck size={12} className="text-brand-orange" />
                      <span>Inside Dhaka Shipping Charge (TK)</span>
                    </label>
                    <input
                      type="number"
                      value={insideDhaka}
                      onChange={(e) => setInsideDhaka(e.target.value)}
                      required
                      className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 outline-none focus:border-brand-orange transition"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-zinc-500 mb-1.5 uppercase tracking-wider flex items-center gap-1">
                      <Truck size={12} className="text-brand-orange" />
                      <span>Outside Dhaka Shipping Charge (TK)</span>
                    </label>
                    <input
                      type="number"
                      value={outsideDhaka}
                      onChange={(e) => setOutsideDhaka(e.target.value)}
                      required
                      className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 outline-none focus:border-brand-orange transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-zinc-500 mb-1.5 uppercase tracking-wider flex items-center gap-1">
                    <CheckCircle size={12} className="text-brand-orange" />
                    <span>Free Shipping Cart Threshold (TK)</span>
                  </label>
                  <input
                    type="number"
                    value={freeThreshold}
                    onChange={(e) => setFreeThreshold(e.target.value)}
                    required
                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-850 rounded-xl p-2.5 outline-none focus:border-brand-orange transition"
                  />
                  <p className="text-[10px] text-zinc-400 mt-1 font-semibold leading-normal">Orders with subtotal values higher or equal to this amount will automatically receive 0 TK shipping fees.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                  <div>
                    <label className="block text-[10px] font-bold text-zinc-500 mb-1.5 uppercase tracking-wider flex items-center gap-1">
                      <ShieldCheck size={12} className="text-brand-orange" />
                      <span>Steadfast API Key</span>
                    </label>
                    <input
                      type="text"
                      value={steadfastApiKey}
                      onChange={(e) => setSteadfastApiKey(e.target.value)}
                      placeholder="e.g. qczyor8sv4rlo..."
                      className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 outline-none focus:border-brand-orange transition"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-zinc-500 mb-1.5 uppercase tracking-wider flex items-center gap-1">
                      <ShieldCheck size={12} className="text-brand-orange" />
                      <span>Steadfast Secret Key</span>
                    </label>
                    <input
                      type="password"
                      value={steadfastSecretKey}
                      onChange={(e) => setSteadfastSecretKey(e.target.value)}
                      placeholder="e.g. mxmaz9jl3dn..."
                      className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 outline-none focus:border-brand-orange transition"
                    />
                  </div>

                  {/* Steadfast Webhook URL Display */}
                  <div className="col-span-1 md:col-span-2 p-3.5 rounded-2xl bg-orange-50/80 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-900/60 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-brand-orange flex items-center gap-1.5">
                        <Truck size={14} />
                        Steadfast রিয়েল-টাইম লাইভ ওয়েবহুক (Webhook URL)
                      </span>
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-600 text-white">অটো-সিঙ্ক সক্রিয়</span>
                    </div>
                    <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-1">
                      Steadfast অ্যাপ বা প্যানেলে পার্সেলের ডেলিভারি স্ট্যাটাস পরিবর্তন হওয়ার সাথে সাথে ওয়েবসাইটে রিয়েল-টাইমে অটোমেটিক আপডেট হতে নিচের Webhook URL-টি কপি করে আপনার Steadfast মার্চেন্ট প্যানেলের Settings &gt; Webhook এ পেস্ট করুন:
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <code className="flex-1 bg-white dark:bg-zinc-900 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 font-mono text-[11px] select-all text-zinc-900 dark:text-zinc-100">
                        {typeof window !== "undefined" ? `${window.location.origin}/api/webhooks/steadfast` : "https://yourdomain.com/api/webhooks/steadfast"}
                      </code>
                    </div>
                  </div>
                </div>

                {/* Pathao Courier Configuration */}
                <div className="pt-6 border-t border-zinc-100 dark:border-zinc-800 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-black uppercase text-brand-orange tracking-wider flex items-center gap-1.5">
                        <Truck size={14} />
                        <span>Pathao Courier API & Live Webhook Settings</span>
                      </h3>
                      <p className="text-[10px] text-zinc-400 mt-0.5 font-semibold">
                        পাঠাও মার্চেন্ট ড্যাশবোর্ড থেকে অটোমেটিক লাইভ ট্র্যাকিং এবং ডেলিভারি স্ট্যাটাস সিঙ্ক
                      </p>
                    </div>
                    <label className="flex items-center gap-2 text-[10px] font-bold text-zinc-500 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={pathaoIsSandbox}
                        onChange={(e) => setPathaoIsSandbox(e.target.checked)}
                        className="rounded accent-brand-orange"
                      />
                      <span>Sandbox / Test Mode</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 mb-1">Pathao Client ID</label>
                      <input
                        type="text"
                        value={pathaoClientId}
                        onChange={(e) => setPathaoClientId(e.target.value)}
                        placeholder="Pathao Client ID"
                        className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs outline-none focus:border-brand-orange transition"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 mb-1">Pathao Client Secret</label>
                      <input
                        type="password"
                        value={pathaoClientSecret}
                        onChange={(e) => setPathaoClientSecret(e.target.value)}
                        placeholder="Pathao Client Secret"
                        className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs outline-none focus:border-brand-orange transition"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 mb-1">Pathao Account Email (Username)</label>
                      <input
                        type="email"
                        value={pathaoUsername}
                        onChange={(e) => setPathaoUsername(e.target.value)}
                        placeholder="merchant@example.com"
                        className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs outline-none focus:border-brand-orange transition"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 mb-1">Pathao Account Password</label>
                      <input
                        type="password"
                        value={pathaoPassword}
                        onChange={(e) => setPathaoPassword(e.target.value)}
                        placeholder="Pathao Account Password"
                        className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs outline-none focus:border-brand-orange transition"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 mb-1">Pathao Store ID (Optional)</label>
                      <input
                        type="text"
                        value={pathaoStoreId}
                        onChange={(e) => setPathaoStoreId(e.target.value)}
                        placeholder="e.g. 55876 (Empty for default store)"
                        className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs outline-none focus:border-brand-orange transition"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 mb-1">Webhook Secret (Optional)</label>
                      <input
                        type="text"
                        value={pathaoWebhookSecret}
                        onChange={(e) => setPathaoWebhookSecret(e.target.value)}
                        placeholder="Integration Secret Token"
                        className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs outline-none focus:border-brand-orange transition"
                      />
                    </div>
                  </div>

                  {/* Webhook Callback URL Notice */}
                  <div className="p-3 rounded-2xl bg-orange-50 dark:bg-orange-950/20 border border-orange-200/60 dark:border-orange-900/40 text-[11px] text-zinc-600 dark:text-zinc-300">
                    <p className="font-black text-brand-orange mb-0.5">পাঠাও অটোমেটিক লাইভ সিঙ্ক ওয়েবহুক লিংক (Webhook Callback URL):</p>
                    <code className="text-[10px] font-mono bg-white dark:bg-zinc-900 px-2 py-1 rounded block w-full mt-1 border select-all">
                      {typeof window !== "undefined" ? `${window.location.origin}/api/webhooks/pathao` : "https://yourdomain.com/api/webhooks/pathao"}
                    </code>
                    <p className="text-[10px] text-zinc-500 mt-1">
                      পাঠাও মার্চেন্ট প্যানেলে <strong>Developer API ➔ Webhook Integration</strong>-এ গিয়ে এই লিংকটি সেভ করুন। এতে কোনো অর্ডার পাঠাও কুরিয়ারে হ্যান্ডওভার হলে, কুরিয়ার প্রতিনিধি কোথায় আছে, পিকআপ হয়েছে কি না বা ডেলিভারি সম্পন্ন হয়েছে কি না—তা ওয়েবসাইটে অ্যাডমিনের হস্তক্ষেপ ছাড়াই নিজে নিজে আপডেট হয়ে যাবে।
                    </p>
                  </div>
                </div>

                {/* Customer SMS & Email Notifications Configuration */}
                <div className="pt-6 border-t border-zinc-100 dark:border-zinc-800 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-black uppercase text-brand-orange tracking-wider flex items-center gap-1.5">
                        <Bell size={14} />
                        <span>অটোমেটিক কাস্টমার SMS ও ইমেইল নোটিফিকেশন</span>
                      </h3>
                      <p className="text-[10px] text-zinc-400 mt-0.5 font-semibold">
                        অর্ডার কনফার্ম হলে বা ডেলিভারির জন্য বের হলে ক্রেতার ফোনে অটোমেটিক SMS / ইমেইল চলে যাওয়া
                      </p>
                    </div>
                  </div>

                  {/* SMS Notification Toggle */}
                  <div className="flex items-center justify-between p-3.5 bg-zinc-50 dark:bg-zinc-950 rounded-2xl border border-zinc-200/70 dark:border-zinc-800">
                    <div>
                      <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200">অটোমেটিক SMS নোটিফিকেশন সক্ষম করুন</p>
                      <p className="text-[10px] text-zinc-400">অর্ডার নিশ্চিতকরণ, কুরিয়ার বুকিং ও ডেলিভারিতে ক্রেতার মোবাইলে SMS যাবে</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={smsNotificationEnabled}
                        onChange={(e) => setSmsNotificationEnabled(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-zinc-200 peer-focus:outline-none rounded-full peer dark:bg-zinc-800 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-zinc-600 peer-checked:bg-brand-orange"></div>
                    </label>
                  </div>

                  {smsNotificationEnabled && (
                    <div className="space-y-4 p-4 bg-orange-50/40 dark:bg-zinc-950/50 rounded-2xl border border-orange-100 dark:border-zinc-800">
                      <div>
                        <label className="block text-[10px] font-bold text-zinc-500 mb-1">SMS গেটওয়ে প্রোভাইডার (SMS Gateway Provider)</label>
                        <select
                          value={smsGatewayProvider}
                          onChange={(e) => setSmsGatewayProvider(e.target.value)}
                          className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs font-bold outline-none focus:border-brand-orange transition"
                        >
                          <option value="BULKSMSBD">BulkSMSBD (bulksmsbd.net)</option>
                          <option value="GREENWEB">Greenweb (greenweb.com.bd)</option>
                          <option value="MIMSMS">MiMSMS (mimsms.com)</option>
                          <option value="CUSTOM_HTTP">Custom HTTP SMS API</option>
                        </select>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] font-bold text-zinc-500 mb-1">SMS API Key / Token</label>
                          <input
                            type="password"
                            value={smsApiKey}
                            onChange={(e) => setSmsApiKey(e.target.value)}
                            placeholder="আপনার বাল্ক এসএমএস API Key লিখুন"
                            className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs outline-none focus:border-brand-orange transition"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-zinc-500 mb-1">Sender ID / Masking Name (Optional)</label>
                          <input
                            type="text"
                            value={smsSenderId}
                            onChange={(e) => setSmsSenderId(e.target.value)}
                            placeholder="যেমন: 88096... অথবা অনুমোদিত প্রেরক নাম"
                            className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs outline-none focus:border-brand-orange transition"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Email Notification Toggle */}
                  <div className="flex items-center justify-between p-3.5 bg-zinc-50 dark:bg-zinc-950 rounded-2xl border border-zinc-200/70 dark:border-zinc-800">
                    <div>
                      <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200">অটোমেটিক ইমেইল নোটিফিকেশন সক্ষম করুন</p>
                      <p className="text-[10px] text-zinc-400">নিবন্ধিত ক্রেতাদের অ্যাকাউন্টে ইনভয়েস ও স্ট্যাটাস ইমেইল পাঠানো হবে</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={emailNotificationEnabled}
                        onChange={(e) => setEmailNotificationEnabled(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-zinc-200 peer-focus:outline-none rounded-full peer dark:bg-zinc-800 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-zinc-600 peer-checked:bg-brand-orange"></div>
                    </label>
                  </div>

                  {emailNotificationEnabled && (
                    <div className="space-y-4 p-4 bg-orange-50/40 dark:bg-zinc-950/50 rounded-2xl border border-orange-100 dark:border-zinc-800">
                      <div>
                        <label className="block text-[10px] font-bold text-zinc-500 mb-1 flex items-center justify-between">
                          <span>বিকল্প ১: Resend API Key (সহজে কোনো পাসওয়ার্ড ছাড়া ফ্রি ইমেইল পাঠাতে)</span>
                          <span className="text-[9px] text-brand-orange font-bold">resend.com (3,000 Free Emails)</span>
                        </label>
                        <input
                          type="password"
                          value={resendApiKey}
                          onChange={(e) => setResendApiKey(e.target.value)}
                          placeholder="re_xxxxxxxxxxxxxxxxx (রেসেন্ড এপিআই কি থাকলে সরাসরি মেইল যাবে)"
                          className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs outline-none focus:border-brand-orange transition font-mono"
                        />
                      </div>

                      <div className="relative flex py-1 items-center">
                        <div className="flex-grow border-t border-zinc-200 dark:border-zinc-800"></div>
                        <span className="flex-shrink mx-3 text-[10px] font-bold text-zinc-400 uppercase">অথবা বিকল্প ২: নিজস্ব Gmail / Webmail SMTP</span>
                        <div className="flex-grow border-t border-zinc-200 dark:border-zinc-800"></div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] font-bold text-zinc-500 mb-1">SMTP Host</label>
                          <input
                            type="text"
                            value={smtpHost}
                            onChange={(e) => setSmtpHost(e.target.value)}
                            placeholder="e.g. smtp.gmail.com"
                            className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs outline-none focus:border-brand-orange transition"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-zinc-500 mb-1">SMTP Port</label>
                          <input
                            type="text"
                            value={smtpPort}
                            onChange={(e) => setSmtpPort(e.target.value)}
                            placeholder="465 (SSL) or 587 (TLS)"
                            className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs outline-none focus:border-brand-orange transition"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] font-bold text-zinc-500 mb-1">SMTP Email / Username</label>
                          <input
                            type="email"
                            value={smtpUser}
                            onChange={(e) => setSmtpUser(e.target.value)}
                            placeholder="yourshop@gmail.com"
                            className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs outline-none focus:border-brand-orange transition"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-zinc-500 mb-1">SMTP Password / App Password</label>
                          <input
                            type="password"
                            value={smtpPass}
                            onChange={(e) => setSmtpPass(e.target.value)}
                            placeholder="Gmail 16-character App Password"
                            className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs outline-none focus:border-brand-orange transition"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-zinc-500 mb-1">প্রেরক ইমেইল অ্যাড্রেস (Sender From Email / Display Name)</label>
                        <input
                          type="text"
                          value={smtpFromEmail}
                          onChange={(e) => setSmtpFromEmail(e.target.value)}
                          placeholder='Grihokathon <noreply@grihokathon.com>'
                          className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs outline-none focus:border-brand-orange transition"
                        />
                        <p className="text-[10px] text-zinc-400 mt-1">গ্রাহকের কাছে ইনভয়েস ও অর্ডারের পূর্ণ বিবরণ এই ইমেইল আইডি থেকে প্রেরিত হবে।</p>
                      </div>

                      <div className="pt-3 border-t border-zinc-200/70 dark:border-zinc-800">
                        <label className="block text-[10px] font-bold text-zinc-600 dark:text-zinc-300 mb-1">কনফিগারেশন টেস্ট করুন (Send Test Email)</label>
                        <div className="flex gap-2">
                          <input
                            type="email"
                            value={testEmailAddress}
                            onChange={(e) => setTestEmailAddress(e.target.value)}
                            placeholder="আপনার ইমেইল দিন (e.g. yourname@gmail.com)"
                            className="flex-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2 text-xs outline-none focus:border-brand-orange transition"
                          />
                          <button
                            type="button"
                            onClick={handleSendTestEmail}
                            disabled={testEmailLoading}
                            className="bg-brand-dark hover:bg-zinc-800 text-white font-bold px-4 py-2 rounded-xl text-xs whitespace-nowrap transition disabled:opacity-50"
                          >
                            {testEmailLoading ? "পাঠানো হচ্ছে..." : "টেস্ট ইমেইল পাঠান"}
                          </button>
                        </div>
                        {testEmailResult?.success && (
                          <p className="text-[11px] font-bold text-emerald-600 mt-1.5">✓ {testEmailResult.message}</p>
                        )}
                        {testEmailResult?.error && (
                          <p className="text-[11px] font-bold text-rose-500 mt-1.5">✕ {testEmailResult.error}</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Low Stock Alerts Configuration */}
                <div className="pt-6 border-t border-zinc-100 dark:border-zinc-800 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-black uppercase text-brand-orange tracking-wider flex items-center gap-1.5">
                        <AlertTriangle size={14} />
                        <span>স্টক কমে গেলে অটোমেটিক অ্যালার্ট (Low Stock Automated Alert)</span>
                      </h3>
                      <p className="text-[10px] text-zinc-400 mt-0.5 font-semibold">
                        অর্ডারের ফলে কোনো পণ্যের স্টক নির্ধারিত সীমার নিচে নেমে গেলে বা শেষ হয়ে গেলে অ্যাডমিনকে স্বয়ংক্রিয়ভাবে ইমেইল ও টেলিগ্রামে নোটিফিকেশন পাঠানো
                      </p>
                    </div>
                  </div>

                  {/* Low Stock Notification Toggle */}
                  <div className="flex items-center justify-between p-3.5 bg-zinc-50 dark:bg-zinc-950 rounded-2xl border border-zinc-200/70 dark:border-zinc-800">
                    <div>
                      <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200">অটোমেটিক স্টক অ্যালার্ট সক্রিয় রাখুন</p>
                      <p className="text-[10px] text-zinc-400">স্টক কমে গেলে সাথে সাথে অ্যালার্ট ইমেইল ও সতর্কবার্তা যাবে</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={lowStockAlertEnabled}
                        onChange={(e) => setLowStockAlertEnabled(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-zinc-200 peer-focus:outline-none rounded-full peer dark:bg-zinc-800 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-zinc-600 peer-checked:bg-brand-orange"></div>
                    </label>
                  </div>

                  {lowStockAlertEnabled && (
                    <div className="space-y-4 p-4 bg-amber-50/40 dark:bg-zinc-950/50 rounded-2xl border border-amber-200/60 dark:border-zinc-800">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] font-bold text-zinc-500 mb-1 flex items-center gap-1">
                            <Boxes size={12} className="text-amber-600" />
                            <span>লো-স্টক থ্রেশহোল্ড / সীমা (Low Stock Threshold)</span>
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={lowStockThreshold}
                            onChange={(e) => setLowStockThreshold(e.target.value)}
                            placeholder="e.g. 5"
                            className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs outline-none focus:border-brand-orange transition font-bold"
                          />
                          <p className="text-[10px] text-zinc-400 mt-1">পণ্যের মজুত সংখ্যা এই পরিমাণের সমান বা নিচে নামলে অটোমেটিক সতর্কবার্তা যাবে (ডিফল্ট: ৫)।</p>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-zinc-500 mb-1 flex items-center gap-1">
                            <Bell size={12} className="text-amber-600" />
                            <span>অ্যাডমিন অ্যালার্ট ইমেইল (Admin Alert Email)</span>
                          </label>
                          <input
                            type="email"
                            value={adminAlertEmail}
                            onChange={(e) => setAdminAlertEmail(e.target.value)}
                            placeholder="22cseahsanhabib@gmail.com"
                            className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs outline-none focus:border-brand-orange transition"
                          />
                          <p className="text-[10px] text-zinc-400 mt-1">স্টক অ্যালার্ট সতর্কবার্তা এই ইমেইল ঠিকানায় পাঠানো হবে।</p>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-amber-200/50 dark:border-zinc-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200">স্টক অ্যালার্ট ইমেইল টেস্ট করুন</p>
                          <p className="text-[10px] text-zinc-400">একটি নমুনা স্টক অ্যালার্ট ইমেইল পাঠিয়ে যাচাই করুন সংযোগ ঠিক আছে কিনা</p>
                        </div>
                        <button
                          type="button"
                          onClick={handleSendTestStockAlert}
                          disabled={testStockAlertLoading}
                          className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-4 py-2 rounded-xl text-xs whitespace-nowrap transition disabled:opacity-50 flex items-center gap-1.5 shadow-sm"
                        >
                          <AlertTriangle size={13} />
                          <span>{testStockAlertLoading ? "অ্যালার্ট পাঠানো হচ্ছে..." : "টেস্ট স্টক অ্যালার্ট পাঠান"}</span>
                        </button>
                      </div>

                      {testStockAlertResult?.success && (
                        <p className="text-[11px] font-bold text-emerald-600 mt-1">✓ {testStockAlertResult.message}</p>
                      )}
                      {testStockAlertResult?.error && (
                        <p className="text-[11px] font-bold text-rose-500 mt-1">✕ {testStockAlertResult.error}</p>
                      )}
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="bg-brand-orange hover:bg-brand-orange/95 text-white font-extrabold py-2.5 px-6 rounded-xl transition shadow-lg shadow-brand-orange/10 active:scale-98"
                >
                  Save Configuration
                </button>
              </form>
            )}
          </div>
        )}

        {/* ================================== TAB 6: REVIEWS MANAGEMENT ================================== */}
        {isAdmin && activeTab === "REVIEWS" && (
          <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-6 shadow-xs space-y-6">
            
            {/* Header & Filter Controls */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-zinc-100 dark:border-zinc-800">
              <div>
                <h2 className="text-base font-black text-zinc-900 dark:text-white flex items-center gap-2">
                  <Star size={20} className="text-brand-orange fill-brand-orange" />
                  <span>ক্রেতাদের রিভিউ ও রেটিং কন্ট্রোল (Reviews Management)</span>
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5 font-medium">
                  ওয়েবসাইটের সমস্ত প্রোডাক্টের রিভিউ মনিটর করুন এবং অপ্রয়োজনীয় বা স্প্যাম রিভিউ এক ক্লিকে মুছে ফেলুন।
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={loadAllReviews}
                  disabled={reviewsLoading}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 text-xs font-bold transition disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw size={13} className={reviewsLoading ? "animate-spin text-brand-orange" : ""} />
                  <span>রিফ্রেশ</span>
                </button>
              </div>
            </div>

            {/* Filter Bar */}
            <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder="ক্রেতার নাম, ফোন নম্বর, মন্তব্য বা প্রোডাক্ট দিয়ে খুঁজুন..."
                  value={reviewSearch}
                  onChange={(e) => setReviewSearch(e.target.value)}
                  className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-2 text-xs font-semibold outline-none focus:border-brand-orange transition text-zinc-900 dark:text-white"
                />
              </div>

              <select
                value={reviewRatingFilter}
                onChange={(e) => setReviewRatingFilter(e.target.value)}
                className="bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs font-bold rounded-xl px-3 py-2 outline-none text-zinc-700 dark:text-zinc-200"
              >
                <option value="">সকল স্টার রেটিং ({allReviews.length})</option>
                <option value="5">⭐⭐⭐⭐⭐ (৫ স্টার)</option>
                <option value="4">⭐⭐⭐⭐ (৪ স্টার)</option>
                <option value="3">⭐⭐⭐ (৩ স্টার)</option>
                <option value="2">⭐⭐ (২ স্টার)</option>
                <option value="1">⭐ (১ স্টার)</option>
              </select>
            </div>

            {/* Review Cards Grid */}
            {reviewsLoading ? (
              <div className="py-20 text-center text-xs text-zinc-400 font-bold animate-pulse">
                রিভিউ তালিকা লোড হচ্ছে...
              </div>
            ) : allReviews.length === 0 ? (
              <div className="py-20 text-center text-xs text-zinc-400 font-medium border border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl">
                কোনো প্রোডাক্ট রিভিউ পাওয়া যায়নি।
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {allReviews
                  .filter((r) => {
                    if (reviewRatingFilter && String(r.rating) !== reviewRatingFilter) return false;
                    if (!reviewSearch.trim()) return true;
                    const q = reviewSearch.toLowerCase();
                    return (
                      r.customerName?.toLowerCase().includes(q) ||
                      r.customerPhone?.toLowerCase().includes(q) ||
                      r.comment?.toLowerCase().includes(q) ||
                      r.product?.name?.toLowerCase().includes(q)
                    );
                  })
                  .map((r) => (
                    <div
                      key={r.id}
                      className="p-5 rounded-2xl bg-zinc-50/70 dark:bg-zinc-950/50 border border-zinc-200 dark:border-zinc-800 space-y-3 flex flex-col justify-between hover:border-zinc-300 transition"
                    >
                      <div className="space-y-3">
                        {/* Product Info Bar */}
                        {r.product && (
                          <div className="flex items-center justify-between pb-2.5 border-b border-zinc-200/60 dark:border-zinc-800 text-xs">
                            <div className="flex items-center gap-2 min-w-0">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={r.product.images?.[0]?.imageUrl || "https://placehold.co/100x100?text=No+Image"}
                                alt=""
                                className="w-8 h-8 rounded-lg object-cover shrink-0 border border-zinc-200 dark:border-zinc-800"
                              />
                              <span className="font-extrabold text-zinc-900 dark:text-white truncate">
                                {r.product.name}
                              </span>
                            </div>
                            <span className="text-[10px] font-bold text-brand-orange shrink-0">
                              ৳{r.product.price}
                            </span>
                          </div>
                        )}

                        {/* Customer & Rating Header */}
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-black text-sm text-zinc-900 dark:text-white">
                                {r.customerName}
                              </span>
                              {r.verifiedPurchase && (
                                <span className="text-[9px] font-black px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-700">
                                  ভেরিফাইড ক্রেতা
                                </span>
                              )}
                            </div>
                            {r.customerPhone && (
                              <p className="text-[10px] text-zinc-400 font-semibold">{r.customerPhone}</p>
                            )}
                          </div>

                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                size={13}
                                className={s <= r.rating ? "text-amber-400 fill-amber-400" : "text-zinc-300 dark:text-zinc-700"}
                              />
                            ))}
                          </div>
                        </div>

                        {/* Comment Text */}
                        <p className="text-xs text-zinc-700 dark:text-zinc-300 whitespace-pre-line leading-relaxed">
                          {r.comment}
                        </p>

                        {/* Photos if any */}
                        {r.images && r.images.length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {r.images.map((img: string, idx: number) => (
                              <div
                                key={idx}
                                className="w-14 h-14 rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-700 cursor-pointer shadow-xs hover:scale-105 transition"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={img} alt="Customer upload" className="w-full h-full object-cover" />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Footer: Date & Delete Button */}
                      <div className="pt-3 border-t border-zinc-200/60 dark:border-zinc-800 flex items-center justify-between text-[11px] text-zinc-400">
                        <span>{new Date(r.createdAt).toLocaleDateString("bn-BD")}</span>

                        <button
                          type="button"
                          onClick={() => handleDeleteAdminReview(r.id)}
                          disabled={deletingReviewId === r.id}
                          className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:text-white bg-rose-50 hover:bg-rose-600 px-3 py-1.5 rounded-xl border border-rose-200 transition cursor-pointer shadow-xs disabled:opacity-50"
                        >
                          <Trash2 size={12} className={deletingReviewId === r.id ? "animate-spin" : ""} />
                          <span>{deletingReviewId === r.id ? "মুছছে..." : "রিভিউ মুছে ফেলুন"}</span>
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}

          </div>
        )}

        {/* ================================== TAB 7: MODERATOR TRACKING ================================== */}
        {isAdmin && activeTab === "MODERATORS" && <ModeratorTracking />}

        {/* Quick Restock Modal */}
        {quickRestockProduct && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 w-full max-w-sm shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-sm font-black text-zinc-900 dark:text-white flex items-center gap-1.5">
                    <Boxes size={16} className="text-brand-orange" />
                    <span>দ্রুত স্টক আপডেট (Quick Restock)</span>
                  </h3>
                  <p className="text-[11px] text-zinc-400 font-semibold mt-0.5 truncate max-w-[240px]">
                    {quickRestockProduct.name}
                  </p>
                </div>
                <button
                  onClick={() => setQuickRestockProduct(null)}
                  className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 text-xs font-bold p-1"
                >
                  ✕
                </button>
              </div>

              <div className="p-3 bg-zinc-50 dark:bg-zinc-950 rounded-2xl border border-zinc-100 dark:border-zinc-800 flex justify-between items-center text-xs">
                <span className="text-zinc-500 font-bold">বর্তমান স্টক:</span>
                <span className={`font-black px-2 py-0.5 rounded-full ${quickRestockProduct.stockQuantity <= 0 ? 'bg-rose-100 text-rose-600' : quickRestockProduct.stockQuantity <= currentThreshold ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                  {quickRestockProduct.stockQuantity} টি
                </span>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-zinc-500 mb-1.5 uppercase tracking-wider">
                  নতুন স্টক সংখ্যা লিখুন
                </label>
                <input
                  type="number"
                  min="0"
                  value={quickRestockQty}
                  onChange={(e) => setQuickRestockQty(e.target.value)}
                  className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-sm font-extrabold outline-none focus:border-brand-orange transition"
                />
              </div>

              {/* Quick increment buttons */}
              <div className="flex gap-2">
                {[10, 25, 50, 100].map((addAmount) => (
                  <button
                    key={addAmount}
                    type="button"
                    onClick={() => {
                      const current = parseInt(quickRestockQty, 10) || quickRestockProduct.stockQuantity || 0;
                      setQuickRestockQty(String(current + addAmount));
                    }}
                    className="flex-1 py-1.5 text-[10px] font-black bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 rounded-xl transition"
                  >
                    +{addAmount}
                  </button>
                ))}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setQuickRestockProduct(null)}
                  className="flex-1 py-2 text-xs font-bold text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl transition"
                >
                  বাতিল
                </button>
                <button
                  type="button"
                  disabled={quickRestockLoading || quickRestockQty === ""}
                  onClick={() => handleQuickRestock(quickRestockProduct.id, parseInt(quickRestockQty, 10))}
                  className="flex-1 py-2 text-xs font-extrabold bg-brand-orange hover:bg-brand-orange/95 text-white rounded-xl transition shadow-md shadow-brand-orange/20 disabled:opacity-50"
                >
                  {quickRestockLoading ? "আপডেট হচ্ছে..." : "স্টক সেভ করুন"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Courier Phone Fraud Check Modal */}
        {activeCourierModalPhone && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
              <div className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-800 pb-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={20} className="text-brand-orange" />
                  <div>
                    <h3 className="text-sm font-black text-zinc-900 dark:text-white">
                      কুরিয়ার পার্সেল ডেলিভারি ও ফ্রড ট্র্যাকিং
                    </h3>
                    <p className="text-[10px] text-zinc-400 font-semibold mt-0.5">
                      Steadfast, Pathao ও বিগত কুরিয়ার অর্ডার হিস্ট্রি চেক
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setActiveCourierModalPhone(null)}
                  className="text-zinc-400 hover:text-zinc-600 dark:hover:text-white p-1"
                >
                  ✕
                </button>
              </div>

              <CourierCheckWidget phone={activeCourierModalPhone} />

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => setActiveCourierModalPhone(null)}
                  className="px-5 py-2 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 rounded-xl text-xs font-bold transition"
                >
                  বন্ধ করুন
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Invoice Modal for Admin */}
        {selectedInvoiceOrder && (
          <InvoiceModal
            order={selectedInvoiceOrder}
            onClose={() => setSelectedInvoiceOrder(null)}
          />
        )}

      </div>
    </div>
  );
}
