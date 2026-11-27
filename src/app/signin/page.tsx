"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import { Mail, Phone, Lock, User, MapPin, ArrowRight, CheckCircle2 } from "lucide-react";

export default function SignInPage() {
  const router = useRouter();
  const { user, refreshUser } = useAuth();

  const [mode, setMode] = useState<"LOGIN" | "REGISTER">("LOGIN");

  // Login form states
  const [identifier, setIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Register form states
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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier || !loginPassword) {
      setErrorMsg("ইউজার আইডি/ফোন নম্বর/ইমেইল এবং পাসওয়ার্ড দিন।");
      return;
    }
    setErrorMsg("");
    setSuccessMsg("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password: loginPassword }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSuccessMsg("লগইন সফল হয়েছে! ড্যাশবোর্ডে নিয়ে যাওয়া হচ্ছে...");
        await refreshUser();
        setTimeout(() => {
          if (data.user?.role === "ADMIN") {
            router.push("/admin");
          } else if (data.user?.role === "MODERATOR") {
            router.push("/moderator");
          } else {
            router.push("/");
          }
        }, 600);
      } else {
        setErrorMsg(data.error || "লগইন ব্যর্থ হয়েছে। তথ্য যাচাই করুন।");
      }
    } catch {
      setErrorMsg("নেটওয়ার্ক সমস্যা। আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  };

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
        <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-zinc-200/50 dark:shadow-none">
          {/* Header */}
          <div className="text-center mb-6">
            <h1 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight">
              {mode === "LOGIN" ? "গৃহকথন অ্যাকাউন্টে লগইন" : "নতুন অ্যাকাউন্ট খুলুন"}
            </h1>
            <p className="text-xs text-zinc-400 font-semibold mt-1.5">
              {mode === "LOGIN"
                ? "অর্ডারের স্ট্যাটাস ও ইতিহাস দেখতে আপনার অ্যাকাউন্টে সাইন ইন করুন"
                : "অর্ডারের ইনভয়েস ও ট্র্যাকিং ইমেইলে পেতে রেজিস্ট্রেশন করুন"}
            </p>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex bg-zinc-100 dark:bg-zinc-800/80 p-1 rounded-2xl mb-6">
            <button
              type="button"
              onClick={() => {
                setMode("LOGIN");
                setErrorMsg("");
                setSuccessMsg("");
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition ${
                mode === "LOGIN"
                  ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-xs"
                  : "text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
              }`}
            >
              সাইন ইন (Sign In)
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("REGISTER");
                setErrorMsg("");
                setSuccessMsg("");
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition ${
                mode === "REGISTER"
                  ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-xs"
                  : "text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
              }`}
            >
              রেজিস্টার (Register)
            </button>
          </div>

          {/* Feedback messages */}
          {errorMsg && (
            <div className="p-3 mb-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/40 text-rose-600 dark:text-rose-400 text-xs font-bold">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="p-3 mb-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/40 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 size={16} />
              <span>{successMsg}</span>
            </div>
          )}

          {/* SIGN IN FORM */}
          {mode === "LOGIN" && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Mail size={13} className="text-brand-orange" />
                  <span>ইউজার আইডি / ইমেইল / মোবাইল নম্বর</span>
                </label>
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="e.g. mod_user, 017XXXXXXXX বা ইমেইল"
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
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 text-xs font-semibold outline-none focus:border-brand-orange transition text-zinc-900 dark:text-white"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-brand-orange hover:bg-brand-orange/95 disabled:opacity-60 text-white font-extrabold py-3 rounded-xl text-xs transition shadow-lg shadow-brand-orange/20 active:scale-98 flex items-center justify-center gap-2"
              >
                <span>{loading ? "লগইন হচ্ছে..." : "সাইন ইন করুন"}</span>
                <ArrowRight size={14} />
              </button>
            </form>
          )}

          {/* REGISTER FORM */}
          {mode === "REGISTER" && (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <User size={13} className="text-brand-orange" />
                  <span>পূর্ণ নাম (Full Name)</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Habibur Rahman"
                  required
                  className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs font-semibold outline-none focus:border-brand-orange transition text-zinc-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-1 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Mail size={13} className="text-brand-orange" />
                    <span>ইমেইল অ্যাড্রেস (Email Address)</span>
                  </span>
                  <span className="text-[10px] text-brand-orange font-bold">অটোমেটিক অর্ডারের তথ্য যাবে</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. yourname@gmail.com"
                  required
                  className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs font-semibold outline-none focus:border-brand-orange transition text-zinc-900 dark:text-white"
                />
                <p className="text-[10px] text-zinc-400 mt-1">অর্ডার নিশ্চিতকরণ ও মেমোর সমস্ত তথ্য এই ইমেইলে স্বয়ংক্রিয়ভাবে মেইল করা হবে।</p>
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
                  <span>সম্পূর্ণ ডেলিভারি ঠিকানা (Address)</span>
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                className="w-full bg-brand-orange hover:bg-brand-orange/95 disabled:opacity-60 text-white font-extrabold py-3 rounded-xl text-xs transition shadow-lg shadow-brand-orange/20 active:scale-98 flex items-center justify-center gap-2 mt-2"
              >
                <span>{loading ? "রেজিস্ট্রেশন হচ্ছে..." : "অ্যাকাউন্ট তৈরি করুন"}</span>
                <ArrowRight size={14} />
              </button>
            </form>
          )}

          <div className="mt-6 text-center text-xs text-zinc-400 font-semibold">
            <Link href="/" className="hover:text-brand-orange transition">
              ← হোমপেজে ফিরে যান
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
