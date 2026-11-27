"use client";

import React, { useState, useEffect, useRef } from "react";
import { 
  Star, 
  Camera, 
  Upload, 
  CheckCircle2, 
  X, 
  ThumbsUp, 
  MessageSquare, 
  Image as ImageIcon,
  ShieldCheck,
  UserCheck,
  Trash2
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export interface ReviewItem {
  id: string;
  customerName: string;
  rating: number;
  comment: string;
  images: string[];
  verifiedPurchase: boolean;
  createdAt: string;
}

interface ReviewSectionProps {
  productId: string;
  productName: string;
}

export const ReviewSection: React.FC<ReviewSectionProps> = ({ productId, productName }) => {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [metrics, setMetrics] = useState({
    totalReviews: 0,
    avgRating: 5.0,
    ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } as Record<number, number>,
  });

  // Modal / Form state
  const [showForm, setShowForm] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Lightbox preview for full image viewing
  const [lightboxImg, setLightboxImg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Compress image client-side before upload to prevent size limit or filesystem errors
  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const MAX_DIM = 1200;
          let { width, height } = img;
          if (width > height) {
            if (width > MAX_DIM) {
              height = Math.round((height * MAX_DIM) / width);
              width = MAX_DIM;
            }
          } else {
            if (height > MAX_DIM) {
              width = Math.round((width * MAX_DIM) / height);
              height = MAX_DIM;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx?.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL("image/webp", 0.82));
        };
        img.onerror = () => resolve(e.target?.result as string);
        img.src = e.target?.result as string;
      };
      reader.onerror = () => resolve("");
      reader.readAsDataURL(file);
    });
  };

  const fetchReviews = async () => {
    try {
      const res = await fetch(`/api/reviews?productId=${productId}`);
      const data = await res.json();
      if (data.success) {
        setReviews(data.reviews || []);
        if (data.metrics) {
          setMetrics(data.metrics);
        }
      }
    } catch (err) {
      console.error("Failed to load reviews:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const files = Array.from(e.target.files);

    // Limit up to 4 images
    const combined = [...selectedFiles, ...files].slice(0, 4);
    setSelectedFiles(combined);

    // Create object URLs for immediate preview
    const urls = combined.map((f) => URL.createObjectURL(f));
    setPreviewUrls(urls);
  };

  const removeFile = (index: number) => {
    const updatedFiles = selectedFiles.filter((_, i) => i !== index);
    setSelectedFiles(updatedFiles);
    const updatedUrls = previewUrls.filter((_, i) => i !== index);
    setPreviewUrls(updatedUrls);
  };

  // Admin delete review handler
  const handleDeleteReview = async (reviewId: string) => {
    if (!window.confirm("আপনি কি নিশ্চিতভাবে এই রিভিউটি মুছে ফেলতে চান? এটি স্থায়ীভাবে ডিলিট হয়ে যাবে।")) {
      return;
    }

    try {
      setDeletingId(reviewId);
      const res = await fetch(`/api/reviews?id=${reviewId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        setReviews((prev) => prev.filter((r) => r.id !== reviewId));
        setMetrics((prev) => ({
          ...prev,
          totalReviews: Math.max(0, prev.totalReviews - 1),
        }));
      } else {
        alert(data.error || "রিভিউ মুছতে সমস্যা হয়েছে।");
      }
    } catch (err) {
      console.error("Error deleting review:", err);
      alert("সার্ভারে সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setDeletingId(null);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!customerName.trim() || !comment.trim()) {
      setErrorMsg("অনুগ্রহ করে আপনার নাম এবং রিভিউয়ের বিবরণ লিখুন।");
      return;
    }

    setSubmitting(true);
    let uploadedImageUrls: string[] = [];

    try {
      // 1. Process & Upload photos if attached
      if (selectedFiles.length > 0) {
        setUploading(true);
        // Compress client-side to optimized WebP
        const base64List = await Promise.all(selectedFiles.map((f) => compressImage(f)));
        const validImages = base64List.filter((b) => Boolean(b) && b.length > 50);

        if (validImages.length > 0) {
          try {
            const uploadRes = await fetch("/api/upload", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ images: validImages }),
            });
            const uploadData = await uploadRes.json();
            if (uploadData.success && Array.isArray(uploadData.urls) && uploadData.urls.length > 0) {
              uploadedImageUrls = uploadData.urls;
            } else {
              uploadedImageUrls = validImages;
            }
          } catch {
            // Direct base64 fallback so it never fails even if upload API fails
            uploadedImageUrls = validImages;
          }
        }
        setUploading(false);
      }

      // 2. Submit Review to DB
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim() || undefined,
          rating,
          comment: comment.trim(),
          images: uploadedImageUrls,
        }),
      });

      const resData = await res.json();
      if (res.ok && resData.success) {
        setSubmitSuccess(true);
        setCustomerName("");
        setCustomerPhone("");
        setComment("");
        setSelectedFiles([]);
        setPreviewUrls([]);
        fetchReviews();
        setTimeout(() => {
          setShowForm(false);
          setSubmitSuccess(false);
        }, 2200);
      } else {
        setErrorMsg(resData.error || "রিভিউ জমা দিতে সমস্যা হয়েছে।");
      }
    } catch (err) {
      console.error("Error submitting review:", err);
      setErrorMsg("সার্ভারে সংযোগ করা সম্ভব হয়নি।");
    } finally {
      setSubmitting(false);
      setUploading(false);
    }
  };

  return (
    <div className="mt-14 border-t border-zinc-200 dark:border-zinc-800 pt-10">
      {/* Header and Rating Overview */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-zinc-100 dark:border-zinc-800">
        <div>
          <div className="flex items-center gap-2">
            <MessageSquare className="text-brand-orange" size={24} />
            <h2 className="text-xl md:text-2xl font-black text-zinc-900 dark:text-white">
              ক্রেতাদের রিভিউ ও রেটিং ({metrics.totalReviews})
            </h2>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            পণ্যটি ব্যবহার করা সম্মানিত গ্রাহকদের বাস্তব অভিজ্ঞতা ও ছবি
          </p>
        </div>

        {/* CTA to write a review */}
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center justify-center gap-2 bg-brand-orange hover:bg-brand-orange/90 text-white font-extrabold text-xs sm:text-sm px-6 py-3 rounded-2xl shadow-lg shadow-brand-orange/25 active:scale-95 transition"
        >
          <Camera size={16} />
          <span>ছবিসহ রিভিউ লিখুন</span>
        </button>
      </div>

      {/* Rating Summary Bar */}
      <div className="my-8 p-6 rounded-3xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/60 dark:border-zinc-800 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        {/* Left: Big Score */}
        <div className="flex flex-col items-center justify-center md:border-r border-zinc-200 dark:border-zinc-800 py-2">
          <div className="text-5xl font-black text-zinc-900 dark:text-white leading-none mb-2">
            {metrics.avgRating}
          </div>
          <div className="flex gap-1 mb-1">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star
                key={s}
                size={18}
                className={`${
                  s <= Math.round(metrics.avgRating)
                    ? "text-amber-400 fill-amber-400"
                    : "text-zinc-300 dark:text-zinc-700"
                }`}
              />
            ))}
          </div>
          <span className="text-xs font-bold text-zinc-500">
            {metrics.totalReviews > 0 ? `${metrics.totalReviews} জন গ্রাহকের মতামত` : "এখনো কোনো রেটিং নেই"}
          </span>
        </div>

        {/* Middle: Rating Bars */}
        <div className="md:col-span-2 space-y-2 max-w-md">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = metrics.ratingDistribution[star] || 0;
            const pct = metrics.totalReviews > 0 ? (count / metrics.totalReviews) * 100 : 0;
            return (
              <div key={star} className="flex items-center gap-3 text-xs font-bold text-zinc-600 dark:text-zinc-400">
                <span className="w-12 flex items-center gap-1">
                  {star} <Star size={11} className="text-amber-400 fill-amber-400 inline" />
                </span>
                <div className="flex-1 h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-brand-orange rounded-full transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-8 text-right text-zinc-400 font-normal">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Review Submission Form Drawer / Panel */}
      {showForm && (
        <form
          onSubmit={handleSubmitReview}
          className="mb-10 bg-white dark:bg-zinc-900 border-2 border-brand-orange/30 rounded-3xl p-6 sm:p-8 shadow-2xl animate-in fade-in slide-in-from-top-4 duration-300"
        >
          <div className="flex items-center justify-between pb-4 border-b border-zinc-100 dark:border-zinc-800 mb-6">
            <h3 className="font-extrabold text-base sm:text-lg text-zinc-900 dark:text-white flex items-center gap-2">
              <Camera className="text-brand-orange" size={20} />
              আপনার অভিজ্ঞতা ও ছবি যুক্ত করুন
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full text-zinc-400 hover:text-zinc-700 transition"
            >
              <X size={18} />
            </button>
          </div>

          {submitSuccess ? (
            <div className="py-8 text-center flex flex-col items-center gap-3">
              <div className="w-14 h-14 bg-emerald-500/10 text-emerald-500 rounded-full flex items-center justify-center animate-bounce">
                <CheckCircle2 size={32} />
              </div>
              <h4 className="text-lg font-black text-zinc-800 dark:text-zinc-100">
                ধন্যবাদ! আপনার রিভিউ সফলভাবে জমা হয়েছে।
              </h4>
              <p className="text-xs text-zinc-500">অন্যান্য ক্রেতাদের সঠিক সিদ্ধান্ত নিতে এটি সহায়তা করবে।</p>
            </div>
          ) : (
            <div className="space-y-5">
              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-bold">
                  {errorMsg}
                </div>
              )}

              {/* Star Selection */}
              <div>
                <label className="block text-xs font-black uppercase text-zinc-500 dark:text-zinc-400 mb-2">
                  আপনার রেটিং নির্বাচন করুন
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setRating(star)}
                      className="p-1 hover:scale-125 transition-transform"
                    >
                      <Star
                        size={28}
                        className={`${
                          star <= rating
                            ? "text-amber-400 fill-amber-400"
                            : "text-zinc-300 dark:text-zinc-700 hover:text-amber-200"
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-black text-brand-orange">
                    {rating === 5 ? "চমৎকার (৫/৫)" : rating === 4 ? "খুব ভালো (৪/৫)" : `${rating}/৫`}
                  </span>
                </div>
              </div>

              {/* Name & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-600 dark:text-zinc-300 mb-1.5">
                    আপনার নাম *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="যেমন: তানিয়া ইসলাম"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-2.5 text-xs font-semibold outline-none focus:border-brand-orange text-zinc-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-600 dark:text-zinc-300 mb-1.5">
                    মোবাইল নম্বর (যাচাইয়ের জন্য, ঐচ্ছিক)
                  </label>
                  <input
                    type="tel"
                    placeholder="অর্ডারে ব্যবহৃত মোবাইল নম্বর"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-2.5 text-xs font-semibold outline-none focus:border-brand-orange text-zinc-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Review Comment */}
              <div>
                <label className="block text-xs font-bold text-zinc-600 dark:text-zinc-300 mb-1.5">
                  আপনার রিভিউ ও অভিজ্ঞতা *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="পণ্যটির কোয়ালিটি, রঙ, সেলাই এবং ডেলিভারি সম্পর্কে আপনার মতামত লিখুন..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 text-xs font-semibold outline-none focus:border-brand-orange text-zinc-900 dark:text-white"
                />
              </div>

              {/* Photo Upload Section */}
              <div>
                <label className="block text-xs font-bold text-zinc-600 dark:text-zinc-300 mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Camera size={14} className="text-brand-orange" />
                    প্রোডাক্টের ছবি সংযুক্ত করুন (সর্বোচ্চ ৪টি)
                  </span>
                  <span className="text-[10px] text-zinc-400">JPG, PNG বা WEBP</span>
                </label>

                {/* Upload Button */}
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="file"
                    ref={fileInputRef}
                    multiple
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  {previewUrls.length < 4 && (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-20 h-20 rounded-2xl border-2 border-dashed border-zinc-300 dark:border-zinc-700 hover:border-brand-orange hover:bg-orange-50/20 dark:hover:bg-zinc-800 flex flex-col items-center justify-center gap-1 text-zinc-500 hover:text-brand-orange transition cursor-pointer"
                    >
                      <Upload size={18} />
                      <span className="text-[10px] font-bold">ছবি দিন</span>
                    </button>
                  )}

                  {/* Previews */}
                  {previewUrls.map((url, idx) => (
                    <div key={idx} className="relative w-20 h-20 rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-700 group">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt={`Preview ${idx + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeFile(idx)}
                        className="absolute top-1 right-1 bg-black/70 hover:bg-rose-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={submitting || uploading}
                  className="px-7 py-2.5 rounded-xl text-xs font-extrabold text-white bg-brand-orange hover:bg-brand-orange/90 shadow-md shadow-brand-orange/30 disabled:opacity-70 transition flex items-center gap-2"
                >
                  {submitting || uploading ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>জমা হচ্ছে...</span>
                    </>
                  ) : (
                    <span>রিভিউ পাবলিশ করুন</span>
                  )}
                </button>
              </div>
            </div>
          )}
        </form>
      )}

      {/* Customer Reviews Feed */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="p-6 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 animate-pulse space-y-3">
              <div className="h-4 bg-zinc-200 dark:bg-zinc-800 w-1/4 rounded" />
              <div className="h-3 bg-zinc-200 dark:bg-zinc-800 w-3/4 rounded" />
            </div>
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <div className="py-14 text-center rounded-3xl bg-zinc-50 dark:bg-zinc-900/40 border border-dashed border-zinc-200 dark:border-zinc-800 flex flex-col items-center justify-center">
          <div className="w-12 h-12 rounded-full bg-brand-orange/10 flex items-center justify-center text-brand-orange mb-3">
            <MessageSquare size={22} />
          </div>
          <p className="font-extrabold text-zinc-800 dark:text-zinc-200 text-sm">
            এই প্রোডাক্টে এখনো কোনো রিভিউ দেওয়া হয়নি
          </p>
          <p className="text-xs text-zinc-400 mt-1 max-w-sm">
            আপনি কি এই পণ্যটি কিনেছেন? সবার প্রথমে আপনার অভিজ্ঞতা শেয়ার করে অন্য ক্রেতাদের সহায়তা করুন।
          </p>
          <button
            onClick={() => setShowForm(true)}
            className="mt-4 px-5 py-2 bg-brand-orange text-white text-xs font-bold rounded-xl shadow-md hover:bg-brand-orange/90 transition"
          >
            প্রথম রিভিউটি আপনি দিন
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          {reviews.map((r) => (
            <div
              key={r.id}
              className="bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition duration-200"
            >
              <div>
                {/* Header: Name, Verified Badge, Date */}
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-orange to-amber-500 text-white font-black text-sm flex items-center justify-center shadow-md">
                      {r.customerName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="font-extrabold text-sm text-zinc-900 dark:text-white leading-tight">
                        {r.customerName}
                      </h4>
                      {r.verifiedPurchase && (
                        <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                          <ShieldCheck size={12} />
                          <span>যাচাইকৃত ক্রেতা (Verified Buyer)</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Rating Stars */}
                  <div className="flex gap-0.5 shrink-0">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        size={14}
                        className={`${
                          s <= r.rating
                            ? "text-amber-400 fill-amber-400"
                            : "text-zinc-200 dark:text-zinc-800"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Comment */}
                <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed mb-4 whitespace-pre-line">
                  {r.comment}
                </p>

                {/* Attached Customer Photos */}
                {r.images && r.images.length > 0 && (
                  <div className="flex flex-wrap gap-2.5 mb-4">
                    {r.images.map((img, idx) => (
                      <div
                        key={idx}
                        onClick={() => setLightboxImg(img)}
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 cursor-pointer hover:opacity-90 hover:scale-105 transition-all shadow-sm"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={img} alt="Customer upload" className="w-full h-full object-cover" />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Date & Admin Actions */}
              <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/60 flex items-center justify-between text-[11px] text-zinc-400">
                <div className="flex items-center gap-2">
                  <span>{new Date(r.createdAt).toLocaleDateString("bn-BD")}</span>
                  <span className="flex items-center gap-1 text-zinc-400">
                    • <ThumbsUp size={11} /> সহায়ক
                  </span>
                </div>

                {user?.role === "ADMIN" && (
                  <button
                    type="button"
                    onClick={() => handleDeleteReview(r.id)}
                    disabled={deletingId === r.id}
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600 hover:text-white bg-rose-50 hover:bg-rose-600 dark:bg-rose-950/40 px-2.5 py-1 rounded-lg border border-rose-200 dark:border-rose-800 transition cursor-pointer shadow-xs disabled:opacity-50"
                    title="অ্যাডমিন: এই রিভিউটি মুছে ফেলুন"
                  >
                    <Trash2 size={11} className={deletingId === r.id ? "animate-spin" : ""} />
                    <span>{deletingId === r.id ? "মুছছে..." : "মুছে ফেলুন"}</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lightbox Modal */}
      {lightboxImg && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setLightboxImg(null)}
        >
          <div className="relative max-w-2xl max-h-[85vh] rounded-3xl overflow-hidden shadow-2xl bg-zinc-950">
            <button
              onClick={() => setLightboxImg(null)}
              className="absolute top-3 right-3 bg-black/60 hover:bg-black text-white p-2 rounded-full transition z-10"
            >
              <X size={18} />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={lightboxImg} alt="Review screenshot" className="w-full h-full max-h-[80vh] object-contain" />
          </div>
        </div>
      )}
    </div>
  );
};

export default ReviewSection;
