/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useApp } from "../../core/providers/AppContext";
import { 
  Sparkles, 
  MapPin, 
  Award, 
  User, 
  ShoppingBag, 
  Heart, 
  Bell, 
  Lock, 
  ChevronRight, 
  AlertCircle, 
  RefreshCw,
  LogOut,
  CreditCard
} from "lucide-react";

// Modular tab contents
import { ProfileTab } from "./components/ProfileTab";
import { AddressesTab } from "./components/AddressesTab";
import { NotificationsTab } from "./components/NotificationsTab";
import { LoyaltyTab } from "./components/LoyaltyTab";
import { SecurityPrivacyTab } from "./components/SecurityPrivacyTab";
import { OrdersReturns } from "./components/OrdersReturns";
import { WishlistCoupons } from "./components/WishlistCoupons";
import { GiftCardsTab } from "./components/GiftCardsTab";

type ProfileTabKey = "coordinates" | "addresses" | "orders" | "wishlist" | "giftcards" | "notifications" | "loyalty" | "security";

export const ProfileView: React.FC = () => {
  const { user, isLoading, globalError, navigateTo, logout, refreshAllData, storeSettingsGeneral, loyaltySettings, storeSettingsFeatures } = useApp();
  const [activeTab, setActiveTab] = useState<ProfileTabKey>("coordinates");
  const storeName = storeSettingsGeneral?.storeName || "WOVEN BANARAS";
  const [isRetrying, setIsRetrying] = useState(false);

  // Sync state or data when component mounts and handle hash tab selection
  useEffect(() => {
    refreshAllData();

    const handleHashChange = () => {
      const hash = window.location.hash.replace("#", "");
      if (hash && ["coordinates", "addresses", "orders", "wishlist", "notifications", "loyalty", "security"].includes(hash)) {
        setActiveTab(hash as ProfileTabKey);
      }
    };

    handleHashChange();
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  // Handle auto tab switching if activeTab becomes disabled
  useEffect(() => {
    if (loyaltySettings?.lotteryRewardsEnabled === false && activeTab === "loyalty") {
      setActiveTab("coordinates");
    }
  }, [loyaltySettings?.lotteryRewardsEnabled, activeTab]);

  const handleRetry = async () => {
    setIsRetrying(true);
    try {
      await refreshAllData();
    } catch (e) {
      console.error(e);
    } finally {
      setIsRetrying(false);
    }
  };

  // 1. SKELETON LOADER STATE
  if (isLoading) {
    return (
      <div className="w-full bg-white pb-24 px-4 sm:px-8 min-h-screen animate-pulse font-sans">
        <div className="max-w-7xl mx-auto py-12 border-b border-luxury-border/60 text-center">
          <div className="h-4 w-32 bg-gray-200 mx-auto rounded mb-3"></div>
          <div className="h-8 w-64 bg-gray-300 mx-auto rounded"></div>
        </div>
        <div className="max-w-7xl mx-auto mt-12 grid grid-cols-1 md:grid-cols-12 gap-12">
          <div className="md:col-span-5 space-y-6">
            <div className="h-44 bg-gray-200 rounded-2xl w-full"></div>
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map(n => (
                <div key={n} className="h-10 bg-gray-100 rounded w-full"></div>
              ))}
            </div>
          </div>
          <div className="md:col-span-7 space-y-4">
            <div className="h-8 bg-gray-200 rounded w-1/2 mb-6"></div>
            <div className="h-12 bg-gray-100 rounded w-full"></div>
            <div className="h-24 bg-gray-100 rounded w-full"></div>
            <div className="h-12 bg-gray-100 rounded w-3/4"></div>
          </div>
        </div>
      </div>
    );
  }

  // 2. ERROR STATE
  if (globalError) {
    return (
      <div className="w-full bg-white pb-24 px-4 sm:px-8 min-h-screen flex flex-col items-center justify-center font-sans text-center">
        <div className="p-4 bg-red-50 border border-red-200 text-red-600 rounded-2xl mb-6">
          <AlertCircle size={36} className="mx-auto" />
        </div>
        <span className="text-[10px] tracking-[0.3em] font-bold text-luxury-gold uppercase mb-1">CONNECTION ERROR</span>
        <h2 className="font-serif text-2xl font-bold tracking-widest text-luxury-black mb-3">Database Sync Error</h2>
        <p className="text-xs text-gray-500 max-w-sm mb-6 leading-relaxed">
          {globalError || "A secure connection to the database could not be established."}
        </p>
        <button
          onClick={handleRetry}
          disabled={isRetrying}
          className="px-6 py-3 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black text-[10px] tracking-widest font-bold uppercase transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          {isRetrying ? <RefreshCw size={12} className="animate-spin" /> : null}
          <span>RETRY CONNECTION LINK</span>
        </button>
      </div>
    );
  }

  // 3. EMPTY / UNAUTHENTICATED STATE
  if (!user) {
    return (
      <div className="w-full bg-white pb-24 px-4 sm:px-8 min-h-[85vh] flex flex-col items-center justify-center font-sans text-center">
        <div className="flex items-center justify-center gap-1.5 mb-2">
          <Sparkles size={11} className="text-luxury-gold animate-pulse" />
          <span className="text-[9px] tracking-[0.35em] text-luxury-gold uppercase font-bold">
            ACCOUNT ACCESS
          </span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-serif text-luxury-black tracking-[0.2em] font-bold mb-4">
          WELCOME TO {storeName.toUpperCase()}
        </h2>
        <p className="text-xs text-gray-400 max-w-sm mb-8 leading-relaxed">
          Unlock exclusive offers, order tracking, wishlist management, and a personalized shopping experience.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 w-full max-w-xs">
          <button
            onClick={() => navigateTo("login")}
            className="flex-1 py-3 px-6 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black text-[10px] tracking-widest font-bold uppercase transition-colors cursor-pointer"
          >
            SIGN IN TO ACCOUNT
          </button>
          <button
            onClick={() => navigateTo("register")}
            className="flex-1 py-3 px-6 border border-luxury-border hover:border-luxury-gold text-luxury-black text-[10px] tracking-widest font-bold uppercase transition-colors cursor-pointer"
          >
            CREATE ACCOUNT
          </button>
        </div>
      </div>
    );
  }

  // Define tab navigation buttons
  const isLotteryEnabled = loyaltySettings?.lotteryRewardsEnabled !== false;

  const tabItems = [
    { id: "coordinates", label: "Personal Credentials", icon: <User size={13} /> },
    { id: "addresses", label: "Address Coordinates", icon: <MapPin size={13} /> },
    { id: "orders", label: "My Orders & Returns", icon: <ShoppingBag size={13} /> },
    { id: "wishlist", label: "Wishlist & Coupons", icon: <Heart size={13} /> },
    ...(storeSettingsFeatures.isGiftCardsEnabled ? [{ id: "giftcards", label: "My Gift Cards", icon: <CreditCard size={13} /> }] : []),
    { id: "notifications", label: "Notification Channels", icon: <Bell size={13} /> },
    ...(isLotteryEnabled ? [{ id: "loyalty", label: "Loyalty & Wallet Credits", icon: <Award size={13} /> }] : []),
    { id: "security", label: "Security & GDPR Privacy", icon: <Lock size={13} /> },
  ] as const;

  const renderActiveTabContent = () => {
    switch (activeTab) {
      case "coordinates":
        return <ProfileTab />;
      case "addresses":
        return <AddressesTab />;
      case "orders":
        return <OrdersReturns />;
      case "wishlist":
        return <WishlistCoupons />;
      case "giftcards":
        return storeSettingsFeatures.isGiftCardsEnabled ? <GiftCardsTab /> : <ProfileTab />;
      case "notifications":
        return <NotificationsTab />;
      case "loyalty":
        return <LoyaltyTab />;
      case "security":
        return <SecurityPrivacyTab />;
      default:
        return <ProfileTab />;
    }
  };

  return (
    <div className="w-full bg-white pb-24 px-4 sm:px-8 min-h-screen animate-fade-in">
      {/* Title Header */}
      <div className="max-w-7xl mx-auto py-10 border-b border-luxury-border/60 text-center">
        <div className="flex items-center justify-center gap-1.5 mb-2">
          <Sparkles size={11} className="text-luxury-gold" />
          <span className="text-[10px] tracking-[0.35em] text-luxury-gold uppercase font-bold font-sans">
            MEMBER ACCOUNT
          </span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-serif text-luxury-black tracking-[0.2em] font-semibold uppercase">
          My Profile
        </h2>
      </div>

      <div className="max-w-7xl mx-auto mt-12 grid grid-cols-1 lg:grid-cols-12 gap-12 font-sans">
        
        {/* Left Side: Privilege ID Card + Premium Tab List (Col-span-5) */}
        <div className="lg:col-span-5 flex flex-col gap-8">
          <div>
            <span className="text-[9px] tracking-widest text-gray-400 font-bold uppercase block mb-3">
              ACCOUNT STATUS
            </span>

            {/* Luxury Privilege ID Card */}
            <div className="w-full bg-luxury-black text-white p-6 rounded-2xl border border-luxury-gold/30 shadow-xl relative overflow-hidden aspect-[1.6/1]">
              <div className="absolute top-0 right-0 -mt-8 -mr-8 h-32 w-32 rounded-full bg-luxury-gold/5 blur-xl"></div>
              
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-sm font-serif font-bold tracking-[0.25em] text-white">{storeName.toUpperCase()}</h3>
                  <span className="text-[7px] tracking-[0.3em] text-luxury-gold block font-light uppercase">MEMBER</span>
                </div>
                <Award size={18} className="text-luxury-gold animate-pulse" />
              </div>

              <div className="mt-8">
                <span className="text-[7px] tracking-widest text-gray-500 uppercase font-bold block mb-1">MEMBER</span>
                <p className="text-xs font-semibold tracking-wider font-sans truncate">{user.name?.toUpperCase() || user.displayName?.toUpperCase() || "MEMBER"}</p>
                <p className="text-[8px] text-gray-400 mt-0.5 font-mono truncate">{user.email}</p>
              </div>

              <div className="absolute bottom-6 left-6 right-6 flex justify-between items-end">
                <div>
                  <span className="text-[6px] tracking-widest text-gray-500 uppercase block">MEMBERSHIP ID</span>
                  <span className="font-mono text-[9px] tracking-widest text-luxury-gold">LL-2026-{user.uid.slice(-4).toUpperCase()}</span>
                </div>
                <span className="text-[8px] font-semibold tracking-widest text-luxury-gold uppercase">
                  {user.role === "admin" ? "ADMINISTRATOR" : "CUSTOMER"}
                </span>
              </div>
            </div>
          </div>

          {/* Premium Vertical Menu Tab Buttons */}
          <div className="space-y-1">
            <span className="text-[9px] tracking-widest text-gray-400 font-bold uppercase block mb-3">
              ACCOUNT SETTINGS
            </span>
            <div className="border border-luxury-border/60 rounded-xl overflow-hidden divide-y divide-luxury-border/30 bg-luxury-cream/5">
              {tabItems.map(item => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id as any)}
                    className={`w-full flex items-center justify-between px-5 py-3.5 text-[10px] tracking-wider font-bold uppercase transition-all cursor-pointer ${
                      isActive 
                        ? "bg-luxury-black text-white" 
                        : "text-gray-500 hover:bg-luxury-cream/45 hover:text-luxury-black"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className={isActive ? "text-luxury-gold" : "text-gray-400"}>
                        {item.icon}
                      </span>
                      <span>{item.label}</span>
                    </div>
                    <ChevronRight size={11} className={isActive ? "text-luxury-gold" : "text-gray-300"} />
                  </button>
                );
              })}
              
              {/* Logout inside menu block */}
              <button
                onClick={logout}
                className="w-full flex items-center justify-between px-5 py-3.5 text-[10px] tracking-wider font-bold uppercase text-red-600 hover:bg-red-50/50 cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <LogOut size={13} />
                  <span>LOGOUT SESSION</span>
                </div>
                <ChevronRight size={11} className="text-red-300" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Side: Active Settings Tab Content (Col-span-7) */}
        <div className="lg:col-span-7 bg-white p-2 md:p-6 border border-luxury-border/40 rounded-2xl min-h-[500px]">
          {renderActiveTabContent()}
        </div>

      </div>
    </div>
  );
};
