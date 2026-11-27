"use client";

import React from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import {
  ShieldCheck,
  ExternalLink,
  LogOut,
  Bell,
  AlertTriangle,
  User,
  ShoppingBag,
  UserCheck,
} from "lucide-react";

interface AdminTopBarProps {
  pendingOrdersCount: number;
  lowStockCount: number;
  onOpenOrders: () => void;
  onOpenLowStock: () => void;
  onOpenModerators?: () => void;
}

export default function AdminTopBar({
  pendingOrdersCount,
  lowStockCount,
  onOpenOrders,
  onOpenLowStock,
  onOpenModerators,
}: AdminTopBarProps) {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-40 bg-zinc-950 text-white border-b border-zinc-850 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        
        {/* Brand & Admin Badge */}
        <div className="flex items-center gap-3">
          <Link href="/admin" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-brand-orange text-white flex items-center justify-center font-black shadow-md shadow-brand-orange/30 group-hover:scale-105 transition">
              <ShieldCheck size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-base tracking-tight text-white">GRIHOKATHON</span>
                <span className="bg-brand-orange/20 text-brand-orange text-[9px] font-black uppercase px-2 py-0.5 rounded-full border border-brand-orange/30 whitespace-nowrap">
                  {user?.role === "MODERATOR" ? "মডারেটর প্যানেল" : "Admin Console"}
                </span>
              </div>
              <p className="hidden sm:block text-[10px] text-zinc-400 font-semibold leading-none mt-0.5">
                অপারেশন্স, সেলস ও ইনভেন্টরি কন্ট্রোল পোর্টাল
              </p>
            </div>
          </Link>
        </div>

        {/* Right Action Icons & Profile */}
        <div className="flex items-center gap-3">
          
          {/* Notification: Pending Orders */}
          <button
            type="button"
            onClick={onOpenOrders}
            className="relative p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 transition"
            title="পেন্ডিং নতুন অর্ডার"
          >
            <Bell size={16} />
            {pendingOrdersCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center animate-pulse">
                {pendingOrdersCount}
              </span>
            )}
          </button>

          {/* Notification: Low Stock Alert */}
          {lowStockCount > 0 && (
            <button
              type="button"
              onClick={onOpenLowStock}
              className="relative p-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 transition"
              title={`${lowStockCount}টি পণ্যের স্টক কম!`}
            >
              <AlertTriangle size={16} />
              <span className="absolute -top-1 -right-1 bg-amber-500 text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center animate-pulse">
                {lowStockCount}
              </span>
            </button>
          )}

          {/* Moderator Track Quick Button (Admin Only) */}
          {onOpenModerators && user?.role === "ADMIN" && (
            <button
              type="button"
              onClick={onOpenModerators}
              className="flex items-center gap-1.5 bg-brand-orange/15 hover:bg-brand-orange/25 text-brand-orange hover:text-white px-3 py-1.5 rounded-xl text-xs font-black border border-brand-orange/40 transition shadow-xs"
              title="মডারেটর ট্র্যাকিং ও অ্যাক্টিভিটি চেক করুন"
            >
              <UserCheck size={14} className="text-brand-orange" />
              <span>মডারেটর ট্র্যাকিং</span>
            </button>
          )}

          {/* View Public Storefront Link */}
          <Link
            href="/"
            target="_blank"
            className="hidden sm:flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white px-3 py-1.5 rounded-xl text-xs font-bold border border-zinc-800 transition"
            title="গ্রাহকদের লাইভ ওয়েবসাইট দেখুন"
          >
            <ShoppingBag size={13} className="text-brand-orange" />
            <span>স্টোর দেখুন</span>
            <ExternalLink size={11} className="text-zinc-500" />
          </Link>

          {/* User Account Capsule */}
          <div className="flex items-center gap-2 pl-2 border-l border-zinc-800">
            <div className="w-8 h-8 rounded-full bg-brand-orange/20 text-brand-orange flex items-center justify-center font-bold text-xs shrink-0 border border-brand-orange/30">
              <User size={14} />
            </div>
            <div className="hidden md:block text-left text-xs">
              <p className="font-extrabold text-white text-[11px] leading-tight truncate max-w-[150px]">
                {user?.name || user?.email || user?.phone_number || "Administrator"}
              </p>
              <p className="text-[9px] text-brand-orange font-bold uppercase">
                {user?.role === "MODERATOR" ? "Staff Moderator" : "Super Admin"}
              </p>
            </div>

            {/* Logout Button */}
            <button
              type="button"
              onClick={logout}
              className="p-2 text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition"
              title="অ্যাডমিন প্যানেল থেকে লগআউট করুন"
            >
              <LogOut size={16} />
            </button>
          </div>

        </div>

      </div>
    </header>
  );
}
