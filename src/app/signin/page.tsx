"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import {
  Mail,
  Phone,
  Lock,
  User,
  MapPin,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  KeyRound,
  Users,
  Store,
} from "lucide-react";

export default function SignInPage() {
  const router = useRouter();
  const { user, refreshUser } = useAuth();

  // Primary Segment: "USER" (Customer) vs "STAFF" (Moderators & Admin)
  const [segment, setSegment] = useState<"USER" | "STAFF">("USER");

  // User segment mode: "LOGIN" vs "REGISTER"
  const [userMode, setUserMode] = useState<"LOGIN" | "REGISTER">("LOGIN");

  // Customer Login form states
  const [userIdentifier, setUserIdentifier] = useState("");
  const [userPassword, setUserPassword] = useState("");

  // Moderator / Admin Login form states
  const [staffIdentifier, setStaffIdentifier] = useState("");
  const [staffPassword, setStaffPassword] = useState("");

  // Customer Register form states
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Common UI states
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Check URL query parameters for default segment selection
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const portal = params.get("portal") || params.get("role") || params.get("segment");
      if (portal === "moderator" || portal === "staff" || portal === "admin") {
        setSegment("STAFF");
      }
    }
  }, []);

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      if (user.role === "ADMIN") {
        router.push("/admin");
      } else if (user.role === "MODERATOR") {
        router.push("/moderator");
      } else {
        router.push("/");
      }
    }
  }, [user, router]);

  // Customer Login Handler
  const handleUserLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userIdentifier || !userPassword) {
      setErrorMsg("মোবাইল নম্বর বা ইমেইল এবং পাসওয়ার্ড দিন।");
      return;
    }
    setErrorMsg("");
    setSuccessMsg("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: userIdentifier, password: userPassword }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSuccessMsg("লগইন সফল হয়েছে! আপনাকে নিয়ে যাওয়া হচ্ছে...");
        await refreshUser();
        setTimeout(() => {
          if (data.user?.role === "ADMIN") {
            router.push("/admin");
          } else if (data.user?.role === "MODERATOR") {
            router.push("/moderator");
          } else {
            router.push("/");
          }
        }, 500);
      } else {
        setErrorMsg(data.error || "লগইন ব্যর্থ হয়েছে। মোবাইল নম্বর ও পাসওয়ার্ড যাচাই করুন।");
      }
    } catch {
      setErrorMsg("নেটওয়ার্ক সমস্যা। আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  };

  // Moderator & Admin Login Handler
  const handleStaffLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffIdentifier || !staffPassword) {
      setErrorMsg("মডারেটর ইউজার আইডি/ইমেইল এবং পাসওয়ার্ড দিন।");
      return;
    }
    setErrorMsg("");
    setSuccessMsg("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: staffIdentifier, password: staffPassword }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        // Enforce that only moderators and admins can log in through the Staff portal
        if (data.user?.role !== "MODERATOR" && data.user?.role !== "ADMIN") {
          setErrorMsg(
            "এই পোর্টালটি শুধুমাত্র মডারেটর ও অ্যাডমিনদের জন্য সংরক্ষিত। সাধারণ কাস্টমার অ্যাকাউন্টের জন্য 'ইউজার লগইন' ট্যাব ব্যবহার করুন।"
          );
          setLoading(false);
          return;
        }

        setSuccessMsg(
          data.user?.role === "ADMIN"
            ? "অ্যাডমিন লগইন সফল! অ্যাডমিন প্যানেলে নিয়ে যাওয়া হচ্ছে..."
            : "মডারেটর লগইন সফল! মডারেটর ড্যাশবোর্ডে নিয়ে যাওয়া হচ্ছে..."
        );
        await refreshUser();
        setTimeout(() => {
          if (data.user?.role === "ADMIN") {
            router.push("/admin");
          } else {
            router.push("/moderator");
          }
        }, 500);
      } else {
        setErrorMsg(data.error || "মডারেটর লগইন ব্যর্থ হয়েছে। আইডি ও পাসওয়ার্ড যাচাই করুন।");
      }
    } catch {
      setErrorMsg("নেটওয়ার্ক সমস্যা। আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  };

  // Customer Register Handler
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone || !regPassword || !address || !confirmPassword) {
      setErrorMsg("নাম, মোবাইল নম্বর, ঠিকানা এবং পাসওয়ার্ড আবশ্যক।");
      return;
    }
    if (regPassword !== confirmPassword) {
      setErrorMsg("উভয় পাসওয়ার্ড একই হতে হবে।");
      return;
    }
    setErrorMsg("");
    setSuccessMsg("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone_number: phone,
          password: regPassword,
          address,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSuccessMsg("অ্যাকাউন্ট সফলভাবে তৈরি হয়েছে! স্বাগতম গৃহকথন-এ।");
        await refreshUser();
        setTimeout(() => {
          router.push("/");
        }, 1000);
      } else {
        setErrorMsg(data.error || "রেজিস্ট্রেশন ব্যর্থ হয়েছে।");
      }
    } catch {
      setErrorMsg("নেটওয়ার্ক সমস্যা। আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex flex-col">
      <Navbar />

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-zinc-200/50 dark:shadow-none transition-all">
          
          {/* Top Segment Switcher: User Login vs Moderator Login */}
          <div className="grid grid-cols-2 p-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-2xl mb-6 gap-1">
            <button
              type="button"
              onClick={() => {
                setSegment("USER");
                setErrorMsg("");
                setSuccessMsg("");
              }}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                segment === "USER"
                  ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-sm font-black"
                  : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
              }`}
            >
              <Users size={15} className={segment === "USER" ? "text-brand-orange" : ""} />
              <span>ইউজার লগইন (User)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSegment("STAFF");
                setErrorMsg("");
                setSuccessMsg("");
              }}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                segment === "STAFF"
                  ? "bg-white dark:bg-zinc-900 text-brand-orange shadow-sm font-black"
                  : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
              }`}
            >
              <ShieldCheck size={15} className={segment === "STAFF" ? "text-brand-orange" : ""} />
              <span>মডারেটর লগইন</span>
            </button>
          </div>

          {/* Segment 1: USER / CUSTOMER SECTION */}
          {segment === "USER" && (
            <div>
              {/* Header */}
              <div className="text-center mb-5">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-orange-50 dark:bg-orange-950/30 text-brand-orange rounded-full text-[11px] font-bold mb-2">
                  <Store size={13} />
                  <span>কাস্টমার পোর্টাল (Customer Account)</span>
                </div>
                <h1 className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-white tracking-tight">
                  {userMode === "LOGIN" ? "গৃহকথন কাস্টমার লগইন" : "নতুন অ্যাকাউন্ট রেজিস্ট্রেশন"}
                </h1>
                <p className="text-xs text-zinc-400 font-medium mt-1">
                  {userMode === "LOGIN"
                    ? "আপনার পূর্বের অর্ডার, মেমো ও ডেলিভারি হিস্ট্রি দেখতে লগইন করুন"
                    : "নতুন অর্ডার ও ট্র্যাকিং সহজ করতে আপনার তথ্য দিয়ে অ্যাকাউন্ট খুলুন"}
                </p>
              </div>

              {/* Customer Mode Switcher: Sign In vs Register */}
              <div className="flex bg-zinc-100 dark:bg-zinc-800/80 p-1 rounded-2xl mb-5">
                <button
                  type="button"
                  onClick={() => {
                    setUserMode("LOGIN");
                    setErrorMsg("");
                    setSuccessMsg("");
                  }}
                  className={`flex-1 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
                    userMode === "LOGIN"
                      ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-xs"
                      : "text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                  }`}
                >
                  সাইন ইন (Sign In)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUserMode("REGISTER");
                    setErrorMsg("");
                    setSuccessMsg("");
                  }}
                  className={`flex-1 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
                    userMode === "REGISTER"
                      ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-xs"
                      : "text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                  }`}
                >
                  রেজিস্টার (Register)
                </button>
              </div>

              {/* Customer Sign In Form */}
              {userMode === "LOGIN" && (
                <form onSubmit={handleUserLogin} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                      <Phone size={13} className="text-brand-orange" />
                      <span>মোবাইল নম্বর / ইমেইল</span>
                    </label>
                    <input
                      type="text"
                      value={userIdentifier}
                      onChange={(e) => setUserIdentifier(e.target.value)}
                      placeholder="017XXXXXXXX বা ইমেইল"
                      required
                      className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 text-xs font-semibold outline-none focus:border-brand-orange transition text-zinc-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                      <Lock size={13} className="text-brand-orange" />
                      <span>পাসওয়ার্ড</span>
                    </label>
                    <input
                      type="password"
                      value={userPassword}
                      onChange={(e) => setUserPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 text-xs font-semibold outline-none focus:border-brand-orange transition text-zinc-900 dark:text-white"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-brand-orange hover:bg-brand-orange/95 disabled:opacity-60 text-white font-extrabold py-3 rounded-xl text-xs transition shadow-lg shadow-brand-orange/20 active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>{loading ? "লগইন হচ্ছে..." : "কাস্টমার সাইন ইন করুন"}</span>
                    <ArrowRight size={14} />
                  </button>
                </form>
              )}

              {/* Customer Register Form */}
              {userMode === "REGISTER" && (
                <form onSubmit={handleRegister} className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                      <User size={13} className="text-brand-orange" />
                      <span>পূর্ণ নাম (Full Name)</span>
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. আহসান হাবিব"
                      required
                      className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs font-semibold outline-none focus:border-brand-orange transition text-zinc-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-1 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Mail size={13} className="text-brand-orange" />
                        <span>ইমেইল অ্যাড্রেস</span>
                      </span>
                      <span className="text-[10px] text-brand-orange font-bold">অর্ডারের তথ্য যাবে</span>
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. yourname@gmail.com"
                      required
                      className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs font-semibold outline-none focus:border-brand-orange transition text-zinc-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                      <Phone size={13} className="text-brand-orange" />
                      <span>মোবাইল নম্বর (Phone Number)</span>
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="017XXXXXXXX"
                      required
                      className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs font-semibold outline-none focus:border-brand-orange transition text-zinc-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                      <MapPin size={13} className="text-brand-orange" />
                      <span>ডেলিভারি ঠিকানা (Address)</span>
                    </label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="বাসা নং, রোড, থানা, জেলা"
                      required
                      className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs font-semibold outline-none focus:border-brand-orange transition text-zinc-900 dark:text-white"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                        <Lock size={13} className="text-brand-orange" />
                        <span>পাসওয়ার্ড</span>
                      </label>
                      <input
                        type="password"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs font-semibold outline-none focus:border-brand-orange transition text-zinc-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                        <Lock size={13} className="text-brand-orange" />
                        <span>কনফার্ম পাসওয়ার্ড</span>
                      </label>
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs font-semibold outline-none focus:border-brand-orange transition text-zinc-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-brand-orange hover:bg-brand-orange/95 disabled:opacity-60 text-white font-extrabold py-3 rounded-xl text-xs transition shadow-lg shadow-brand-orange/20 active:scale-98 flex items-center justify-center gap-2 mt-2 cursor-pointer"
                  >
                    <span>{loading ? "রেজিস্ট্রেশন হচ্ছে..." : "অ্যাকাউন্ট তৈরি করুন"}</span>
                    <ArrowRight size={14} />
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Segment 2: MODERATOR & ADMIN SECTION */}
          {segment === "STAFF" && (
            <div>
              {/* Header */}
              <div className="text-center mb-5">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 rounded-full text-[11px] font-bold mb-2 border border-emerald-200 dark:border-emerald-800">
                  <ShieldCheck size={14} />
                  <span>মডারেটর ও অ্যাডমিন এক্সেস</span>
                </div>
                <h1 className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-white tracking-tight">
                  স্টাফ ও মডারেটর লগইন
                </h1>
                <p className="text-xs text-zinc-500 font-medium mt-1">
                  অর্ডার প্রসেসিং, কুরিয়ার বুকিং ও অ্যাডমিন কন্ট্রোল প্যানেল
                </p>
              </div>

              {/* Moderator / Admin Login Form */}
              <form onSubmit={handleStaffLogin} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                    <KeyRound size={13} className="text-brand-orange" />
                    <span>মডারেটর ইউজার আইডি বা স্টাফ ইমেইল</span>
                  </label>
                  <input
                    type="text"
                    value={staffIdentifier}
                    onChange={(e) => setStaffIdentifier(e.target.value)}
                    placeholder="e.g. mod_user, admin বা ইমেইল"
                    required
                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 text-xs font-semibold outline-none focus:border-brand-orange transition text-zinc-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                    <Lock size={13} className="text-brand-orange" />
                    <span>গোপন পাসওয়ার্ড</span>
                  </label>
                  <input
                    type="password"
                    value={staffPassword}
                    onChange={(e) => setStaffPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 text-xs font-semibold outline-none focus:border-brand-orange transition text-zinc-900 dark:text-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-extrabold py-3 rounded-xl text-xs transition shadow-lg shadow-emerald-700/20 active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShieldCheck size={15} />
                  <span>{loading ? "যাচাই করা হচ্ছে..." : "মডারেটর প্যানেলে প্রবেশ করুন"}</span>
                  <ArrowRight size={14} />
                </button>
              </form>

              <div className="mt-4 p-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200/80 dark:border-zinc-800 rounded-xl text-[11px] text-zinc-500 leading-relaxed">
                ℹ️ এই সেগমেন্টটি শুধুমাত্র গৃহকথন-এর অনুমোদিত <strong>মডারেটর</strong> এবং <strong>অ্যাডমিনদের</strong> জন্য। সফল লগইনে মডারেটরগণ সরাসরি <code>/moderator</code> ড্যাশবোর্ডে এবং অ্যাডমিনগণ <code>/admin</code> প্যানেলে প্রবেশ করবেন।
              </div>
            </div>
          )}

          {/* Feedback messages */}
          {errorMsg && (
            <div className="p-3 my-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/40 text-rose-600 dark:text-rose-400 text-xs font-bold animate-in fade-in">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="p-3 my-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/40 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 size={16} className="shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="mt-6 text-center text-xs text-zinc-400 font-semibold border-t border-zinc-100 dark:border-zinc-800/60 pt-4">
            <Link href="/" className="hover:text-brand-orange transition">
              ← হোমপেজে ফিরে যান
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
