"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { 
  ShoppingCart, 
  User, 
  LogOut, 
  LayoutDashboard, 
  Search, 
  Menu, 
  X, 
  MapPin, 
  Sparkles,
  ArrowRight,
  TrendingUp,
  Tag,
  UserCheck
} from "lucide-react";
import CartDrawer from "./CartDrawer";
import { ProductCard, ProductType } from "./ProductCard";

interface NavbarProps {
  searchQuery?: string;
  onSearchChange?: (val: string) => void;
  selectedCategory?: string;
  onCategoryChange?: (slug: string) => void;
}

const C_AND_B_MART_CATEGORIES = [
  { name: "Home", slug: "home", query: "", isHome: true },
  { name: "পর্দা (Curtains)", slug: "porda", query: "porda" },
  { name: "দোলনা (Swing)", slug: "dolna", query: "dolna" },
  { name: "বেডিং (Bedding)", slug: "bedding", query: "bedding" },
  { name: "মশারি (Mosquito Net)", slug: "moshari", query: "moshari" }
];

export const Navbar: React.FC<NavbarProps> = ({ 
  searchQuery: externalSearchQuery,
  onSearchChange, 
  selectedCategory, 
  onCategoryChange 
}) => {
  const { user, logout, setShowAuthModal } = useAuth();
  const { cartCount } = useCart();
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState(externalSearchQuery || "");
  const [suggestions, setSuggestions] = useState<ProductType[]>([]);
  const [suggestCategories, setSuggestCategories] = useState<Array<{ name: string; slug: string }>>([]);
  const [popularKeywords, setPopularKeywords] = useState<Array<{ label: string; query: string; category?: string }>>([]);
  const [suggestedCorrection, setSuggestedCorrection] = useState<string | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  // Telemetry: Log page view
  useEffect(() => {
    try {
      fetch("/api/analytics/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: "PAGE_VIEW",
          path: typeof window !== "undefined" ? window.location.pathname : "/",
        }),
      }).catch(() => {});
    } catch (e) {}
  }, []);

  // Sync with external search query if provided
  useEffect(() => {
    if (externalSearchQuery !== undefined) {
      setSearchQuery(externalSearchQuery);
    }
  }, [externalSearchQuery]);

  // Fetch auto-complete suggestions & typo corrections
  useEffect(() => {
    if (!searchQuery.trim()) {
      // Load popular recommendations when search bar is focused but empty
      fetch("/api/search/suggest")
        .then((res) => res.json())
        .then((data) => {
          if (data.success) {
            setPopularKeywords(data.popularKeywords || []);
            setSuggestCategories(data.categories || []);
          }
        })
        .catch(console.error);
      setSuggestions([]);
      setSuggestedCorrection(null);
      return;
    }

    setLoadingSuggestions(true);
    const timer = setTimeout(() => {
      fetch(`/api/search/suggest?q=${encodeURIComponent(searchQuery)}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success) {
            setSuggestions(data.products || []);
            setSuggestCategories(data.categories || []);
            setSuggestedCorrection(data.suggestedCorrection || null);
            setShowSuggestions(true);
          }
        })
        .catch(console.error)
        .finally(() => setLoadingSuggestions(false));
    }, 220);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = () => setShowSuggestions(false);
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent, overrideQuery?: string) => {
    e.preventDefault();
    const finalQ = overrideQuery !== undefined ? overrideQuery : searchQuery;
    setShowSuggestions(false);
    if (onSearchChange) {
      onSearchChange(finalQ);
      // Scroll to catalog section smoothly
      const catalogEl = document.getElementById("catalog");
      if (catalogEl) {
        catalogEl.scrollIntoView({ behavior: "smooth" });
      }
    } else {
      window.location.href = `/?q=${encodeURIComponent(finalQ)}#catalog`;
    }
  };

  const handleCategoryClick = (cat: typeof C_AND_B_MART_CATEGORIES[0]) => {
    if (cat.isHome) {
      if (onCategoryChange) {
        onCategoryChange("");
        if (onSearchChange) onSearchChange("");
      } else {
        window.location.href = "/";
      }
      return;
    }
    if (onCategoryChange) {
      if (selectedCategory === cat.slug) {
        onCategoryChange("");
        if (onSearchChange) onSearchChange("");
      } else {
        onCategoryChange(cat.slug);
        if (onSearchChange) onSearchChange(cat.query || "");
      }
    } else {
      window.location.href = `/?category=${cat.slug}`;
    }
  };

  const applyCorrection = (term: string) => {
    setSearchQuery(term);
    if (onSearchChange) onSearchChange(term);
    setShowSuggestions(false);
  };

  return (
    <>
      {/* Overlay Backdrop for Search */}
      {showSuggestions && (
        <div 
          className="fixed inset-0 bg-black/60 z-40 backdrop-blur-sm transition-opacity" 
          onClick={() => setShowSuggestions(false)} 
        />
      )}

      <header className={`sticky top-0 w-full bg-white dark:bg-zinc-950 transition shadow-xs border-b border-zinc-100 dark:border-zinc-900 ${showSuggestions ? "z-50" : "z-40"}`}>
        {/* Main Navbar Row */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          
          {/* Grihokathon Logo */}
          <Link href="/" className="flex items-center gap-3 shrink-0 group">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img 
              src="/logo.jpg" 
              alt="Grihokathon Logo" 
              className="w-11 h-11 object-contain rounded-xl border border-zinc-200/50 dark:border-zinc-800/80 shadow-md group-hover:scale-105 transition-transform duration-300 bg-white"
            />
            <div className="flex flex-col">
              <span className="font-black text-base sm:text-lg leading-none uppercase tracking-tight text-zinc-900 dark:text-white group-hover:text-brand-orange transition-colors">
                Grihokathon
              </span>
              <span className="text-[9px] font-bold text-brand-orange mt-0.5 whitespace-nowrap">
                ঘর সাজাতে আপনার সাথে
              </span>
            </div>
          </Link>

          {/* Centered Smart Search Bar */}
          <form 
            onSubmit={(e) => handleSearchSubmit(e)} 
            className="hidden md:flex flex-1 max-w-2xl relative mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative w-full">
              <input
                type="text"
                placeholder="Search any product..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (onSearchChange) onSearchChange(e.target.value);
                }}
                onFocus={() => setShowSuggestions(true)}
                className="w-full pl-5 pr-12 py-2.5 border border-zinc-205 dark:border-zinc-805 rounded-full bg-zinc-50 dark:bg-zinc-900/60 focus:bg-white focus:ring-2 focus:ring-brand-orange/15 focus:border-brand-orange outline-none text-sm text-zinc-900 dark:text-white transition shadow-inner"
              />
              <button 
                type="submit"
                className="absolute right-0 inset-y-0 pr-4 flex items-center text-zinc-405 hover:text-brand-orange transition cursor-pointer"
                title="Search"
              >
                <Search size={18} />
              </button>
            </div>

            {/* Smart Suggestions & Auto-complete Mega Dropdown */}
            {showSuggestions && (
              <div className="absolute top-full left-1/2 -translate-x-1/2 mt-3 w-[92vw] max-w-4xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.35)] overflow-hidden z-50 animate-in fade-in slide-in-from-top-3 duration-200">
                
                {/* Typo Correction Banner if any */}
                {suggestedCorrection && (
                  <div className="bg-amber-500/10 border-b border-amber-500/20 px-5 py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 text-zinc-800 dark:text-zinc-200">
                      <Sparkles size={15} className="text-brand-orange shrink-0 animate-pulse" />
                      <span>আপনি কি খুঁজছেন:</span>
                      <button
                        type="button"
                        onClick={() => applyCorrection(suggestedCorrection.split(" ")[0])}
                        className="font-bold text-brand-orange underline hover:opacity-80 transition"
                      >
                        {suggestedCorrection}
                      </button>
                    </div>
                    <span className="text-[10px] text-zinc-400">বানান সংশোধন সাজেশন</span>
                  </div>
                )}

                {/* Header bar */}
                <div className="px-5 py-3 border-b border-zinc-100 dark:border-zinc-850 flex items-center justify-between bg-zinc-50/80 dark:bg-zinc-900/80">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-xs uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                      {searchQuery ? "স্মার্ট সাজেশন" : "জনপ্রিয় অনুসন্ধান"}
                    </span>
                    {searchQuery && (
                      <span className="text-[11px] font-bold text-brand-orange bg-brand-orange/10 px-2 py-0.5 rounded-full">
                        {suggestions.length} টি পণ্য
                      </span>
                    )}
                  </div>
                  <button 
                    type="button" 
                    onClick={() => setShowSuggestions(false)} 
                    className="p-1 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 rounded-full text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className="p-5 max-h-[72vh] overflow-y-auto custom-scrollbar flex flex-col gap-5">
                  {/* Category Pills & Quick Filters */}
                  {suggestCategories.length > 0 && (
                    <div>
                      <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block mb-2">
                        ক্যাটাগরি
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {suggestCategories.map((c) => (
                          <button
                            key={c.slug}
                            type="button"
                            onClick={() => {
                              setShowSuggestions(false);
                              if (onCategoryChange) {
                                onCategoryChange(c.slug);
                              } else {
                                window.location.href = `/?category=${c.slug}`;
                              }
                            }}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-100 hover:bg-brand-orange/10 hover:text-brand-orange dark:bg-zinc-900 dark:hover:bg-zinc-800 text-xs font-bold rounded-xl text-zinc-700 dark:text-zinc-300 transition"
                          >
                            <Tag size={12} className="text-brand-orange" />
                            <span>{c.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Empty state or popular tags if no query */}
                  {!searchQuery.trim() && popularKeywords.length > 0 && (
                    <div>
                      <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5 mb-2.5">
                        <TrendingUp size={13} className="text-brand-orange" />
                        সবচেয়ে বেশি সার্চ করা পণ্য
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {popularKeywords.map((kw, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => {
                              setSearchQuery(kw.query);
                              if (onSearchChange) onSearchChange(kw.query);
                              setShowSuggestions(false);
                            }}
                            className="px-3.5 py-1.5 bg-zinc-100 hover:bg-brand-orange hover:text-white dark:bg-zinc-900 dark:hover:bg-brand-orange text-xs font-semibold rounded-full text-zinc-700 dark:text-zinc-300 transition"
                          >
                            {kw.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Auto-complete Product Grid */}
                  {suggestions.length > 0 ? (
                    <div>
                      <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block mb-3">
                        মিল থাকা পণ্যসমূহ
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                        {suggestions.slice(0, 8).map((p) => (
                          <div key={p.id} onClick={() => setShowSuggestions(false)}>
                            <ProductCard product={p} />
                          </div>
                        ))}
                      </div>
                      {suggestions.length > 8 && (
                        <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-850 flex justify-center">
                          <button
                            type="button"
                            onClick={(e) => handleSearchSubmit(e)}
                            className="flex items-center gap-1.5 text-xs font-bold text-brand-orange hover:underline py-1 px-4"
                          >
                            <span>সব {suggestions.length}টি ফলাফল দেখুন</span>
                            <ArrowRight size={14} />
                          </button>
                        </div>
                      )}
                    </div>
                  ) : searchQuery.trim() && !loadingSuggestions ? (
                    <div className="py-8 text-center">
                      <p className="text-sm font-bold text-zinc-700 dark:text-zinc-300">কোনো সরাসরি মিল পাওয়া যায়নি</p>
                      <p className="text-xs text-zinc-400 mt-1">ভিন্ন শব্দ বা ফিল্টার ব্যবহার করে চেষ্টা করুন</p>
                    </div>
                  ) : null}
                </div>
              </div>
            )}
          </form>

          {/* Right Actions */}
          <div className="flex items-center gap-4 sm:gap-6">
            
            {/* Track Order */}
            <Link 
              href="/track" 
              className="flex flex-col items-center cursor-pointer text-zinc-650 dark:text-zinc-350 hover:text-brand-orange transition"
              title="Track Order"
            >
              <MapPin size={20} className="stroke-[1.8]" />
              <span className="hidden sm:inline text-[10px] font-bold mt-1 whitespace-nowrap">Track Order</span>
            </Link>

            {/* User Sessions */}
            {user ? (
              <div className="flex items-center gap-2">
                {(user.role === "ADMIN" || user.role === "MODERATOR") && (
                  <Link
                    href={user.role === "MODERATOR" ? "/moderator" : "/admin"}
                    className="flex flex-col items-center cursor-pointer text-brand-orange hover:text-brand-orange/80 transition relative"
                    title={user.role === "MODERATOR" ? "মডারেটর ড্যাশবোর্ড" : "এডমিন ড্যাশবোর্ড"}
                  >
                    <div className="relative">
                      <LayoutDashboard size={20} className="stroke-[2.2]" />
                      <span className="absolute -top-1 -right-1 w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                    </div>
                    <span className="text-[10px] font-extrabold mt-1 text-brand-orange whitespace-nowrap">
                      {user.role === "MODERATOR" ? "মডারেটর" : "ড্যাশবোর্ড"}
                    </span>
                  </Link>
                )}
                <button
                  onClick={logout}
                  className="flex flex-col items-center cursor-pointer text-zinc-650 dark:text-zinc-355 hover:text-rose-500 transition"
                  title="Sign Out"
                >
                  <LogOut size={20} className="stroke-[1.8]" />
                  <span className="hidden sm:inline text-[10px] font-bold mt-1">Sign Out</span>
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowAuthModal(true)}
                className="flex flex-col items-center cursor-pointer text-zinc-650 dark:text-zinc-355 hover:text-brand-orange transition"
                title="Sign In"
              >
                <User size={20} className="stroke-[1.8]" />
                <span className="hidden sm:inline text-[10px] font-bold mt-1">Sign In</span>
              </button>
            )}

            {/* Shopping Cart Button */}
            <button
              onClick={() => setCartOpen(true)}
              className="flex flex-col items-center cursor-pointer text-zinc-650 dark:text-zinc-350 hover:text-brand-orange transition relative"
              title="Cart"
            >
              <div className="relative">
                <ShoppingCart size={20} className="stroke-[1.8]" />
                {cartCount > 0 && (
                  <span className="absolute -top-2 -right-2 w-5 h-5 bg-brand-orange text-white font-black text-[10px] rounded-full flex items-center justify-center border-2 border-white dark:border-zinc-950 shadow-md">
                    {cartCount}
                  </span>
                )}
              </div>
              <span className="hidden sm:inline text-[10px] font-bold mt-1">Cart</span>
            </button>

            {/* Mobile Menu */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden flex flex-col items-center cursor-pointer text-zinc-650 dark:text-zinc-350 hover:text-brand-orange transition"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
              <span className="text-[10px] font-bold mt-1">More</span>
            </button>

          </div>
        </div>

        {/* Mobile Search Bar Row */}
        <div className="md:hidden px-4 pb-3">
          <form 
            onSubmit={(e) => handleSearchSubmit(e)} 
            className="relative w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <input
              type="text"
              placeholder="Search any product..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (onSearchChange) onSearchChange(e.target.value);
              }}
              onFocus={() => setShowSuggestions(true)}
              className="w-full pl-4 pr-10 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 outline-none text-sm text-zinc-900 dark:text-white focus:bg-white focus:ring-2 focus:ring-brand-orange/15 focus:border-brand-orange transition"
            />
            <button 
              type="submit"
              className="absolute right-0 inset-y-0 pr-3 flex items-center text-zinc-400 hover:text-brand-orange transition"
            >
              <Search size={16} />
            </button>

            {/* Mobile Suggestions Dropdown */}
            {showSuggestions && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl overflow-hidden z-50 p-2.5 max-h-[60vh] overflow-y-auto">
                {suggestedCorrection && (
                  <div className="p-2 mb-2 bg-amber-500/10 rounded-xl text-xs flex items-center justify-between text-zinc-800 dark:text-zinc-200">
                    <span className="flex items-center gap-1.5">
                      <Sparkles size={13} className="text-brand-orange shrink-0" />
                      আপনি কি খুঁজছেন:
                    </span>
                    <button
                      type="button"
                      onClick={() => applyCorrection(suggestedCorrection.split(" ")[0])}
                      className="font-bold text-brand-orange underline"
                    >
                      {suggestedCorrection}
                    </button>
                  </div>
                )}
                
                {suggestions.map((p) => (
                  <Link 
                    key={p.id} 
                    href={`/product/${p.slug}`}
                    onClick={() => { setShowSuggestions(false); setMobileMenuOpen(false); }}
                    className="flex items-center gap-3 p-2.5 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-xl transition border-b border-zinc-100 dark:border-zinc-800/60 last:border-0"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img 
                      src={p.images?.[0]?.imageUrl || "/placeholder.jpg"} 
                      className="w-10 h-10 object-cover rounded-lg shrink-0 border border-zinc-100 dark:border-zinc-800" 
                      alt="" 
                    />
                    <div className="flex flex-col min-w-0 flex-1">
                      <span className="text-xs font-bold text-zinc-900 dark:text-white line-clamp-1">{p.name}</span>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[11px] font-black text-brand-orange">{p.price} TK</span>
                        {p.category && (
                          <span className="text-[9px] text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded">
                            {p.category.name}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </form>
        </div>

        {/* Deep Green Category Navigation Bar (Secondary Row) */}
        <div className="w-full bg-[#041f1e] dark:bg-zinc-900 border-t border-brand-orange/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-6 py-3 overflow-x-auto scrollbar-none scroll-smooth">
              {C_AND_B_MART_CATEGORIES.map((cat) => (
                <button
                  key={cat.slug}
                  onClick={() => handleCategoryClick(cat)}
                  className={`text-xs font-extrabold uppercase tracking-wide shrink-0 transition-colors duration-150 ${
                    (cat.isHome && !selectedCategory && searchQuery === "") ||
                    (cat.slug === "all" && !selectedCategory && searchQuery === "") ||
                    (selectedCategory === cat.slug && !cat.isHome && cat.slug !== "all")
                      ? "text-brand-orange"
                      : "text-zinc-205 hover:text-brand-orange"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Mobile menu panel */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-zinc-150 dark:border-zinc-855 bg-white dark:bg-zinc-950 p-4 space-y-4 animate-in slide-in-from-top-4 duration-200">
            <div className="flex flex-col gap-2.5 text-sm font-bold text-zinc-700 dark:text-zinc-300">
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 hover:bg-zinc-55 dark:hover:bg-zinc-900 rounded-xl transition"
              >
                Products
              </Link>
              <Link
                href="/checkout"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 hover:bg-zinc-55 dark:hover:bg-zinc-900 rounded-xl transition"
              >
                Checkout
              </Link>
              {user && (user.role === "ADMIN" || user.role === "MODERATOR") && (
                <Link
                  href={user.role === "MODERATOR" ? "/moderator" : "/admin"}
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3.5 py-2.5 bg-brand-orange/10 text-brand-orange hover:bg-brand-orange/20 rounded-xl transition flex items-center justify-between font-bold text-xs border border-brand-orange/20"
                >
                  <div className="flex items-center gap-2">
                    <LayoutDashboard size={18} />
                    <span>
                      {user.role === "MODERATOR" ? "মডারেটর ড্যাশবোর্ড (Moderator Panel)" : "এডমিন ড্যাশবোর্ড (Admin Dashboard)"}
                    </span>
                  </div>
                  <span className="text-[10px] bg-brand-orange text-white px-2 py-0.5 rounded-full font-black">
                    {user.role === "MODERATOR" ? "Moderator" : "Admin"}
                  </span>
                </Link>
              )}
              {!user && (
                <Link
                  href="/signin?portal=moderator"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2 text-zinc-600 dark:text-zinc-400 hover:text-brand-orange hover:bg-zinc-50 dark:hover:bg-zinc-900 rounded-xl transition flex items-center gap-2 text-xs font-semibold"
                >
                  <UserCheck size={16} className="text-brand-orange" />
                  <span>মডারেটর / স্টাফ লগইন</span>
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Cart Drawer */}
      <CartDrawer isOpen={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
};

export default Navbar;
