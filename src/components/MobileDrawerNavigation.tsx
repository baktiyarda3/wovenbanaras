/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useApp } from "../core/providers/AppContext";
import { motion, AnimatePresence } from "motion/react";
import {
  User,
  Bell,
  Sparkles,
  ChevronRight,
  LogOut,
  X,
  Menu,
  ChevronDown
} from "lucide-react";
import { CmsIcon } from "./CmsIcon";
import { StoreHeaderLogo } from "./StoreHeaderLogo";

interface MobileDrawerNavigationProps {
  userWallet: any;
}

export const MobileDrawerNavigation: React.FC<MobileDrawerNavigationProps> = ({ userWallet }) => {
  const {
    currentRoute,
    navigateTo,
    user,
    cart,
    wishlist,
    notifications,
    logout,
    markNotificationAsRead,
    storeSettingsGeneral,
    storeSettingsBranding,
    mobileDrawerNavigation
  } = useApp();

  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.classList.add("drawer-open");
      document.body.style.overflow = "hidden";
    } else {
      document.body.classList.remove("drawer-open");
      document.body.style.overflow = "";
    }
    return () => {
      document.body.classList.remove("drawer-open");
      document.body.style.overflow = "";
    };
  }, [isMobileMenuOpen]);

  const persistentNotifications = notifications.filter(n => !n.toastOnly && n.type !== "cart" && n.type !== "wishlist");
  const unreadNotifs = persistentNotifications.filter(n => !n.read).length;

  const handleNavigate = (slug: string) => {
    setIsMobileMenuOpen(false);
    navigateTo(slug as any);
  };

  const toggleExpand = (id: string) => {
    setExpandedItems(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  const getBadgeElement = (badge: string) => {
    if (!badge) return null;
    const trimmed = badge.trim().toLowerCase();
    
    if (trimmed === "wishlist") {
      if (wishlist.length === 0) return null;
      return (
        <span className="bg-luxury-gold text-white text-[10px] font-bold h-[18px] min-w-[18px] px-1 rounded-full flex items-center justify-center border-2 border-white">
          {wishlist.length > 99 ? "99+" : wishlist.length}
        </span>
      );
    }
    
    if (trimmed === "cart") {
      if (cartCount === 0) return null;
      return (
        <AnimatePresence mode="wait">
          <motion.span
            key={cartCount}
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.5, opacity: 0 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="bg-[#111111] text-white text-[10px] font-bold h-[18px] min-w-[18px] px-1 rounded-full flex items-center justify-center border-2 border-white leading-none select-none"
          >
            {cartCount > 99 ? "99+" : cartCount}
          </motion.span>
        </AnimatePresence>
      );
    }

    // Standard string badge
    return (
      <span className="bg-luxury-gold/10 text-luxury-gold text-[8px] tracking-widest uppercase font-bold px-1.5 py-0.5 rounded-sm">
        {badge}
      </span>
    );
  };

  // Filter and sort the CMS Drawer collection
  const enabledDrawerItems = mobileDrawerNavigation
    .filter((item) => item.enabled !== false)
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  return (
    <>
      {/* Mobile Sticky Top Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-luxury-border/60">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          
          {/* Left Side Hamburger Button */}
          <div className="flex items-center shrink-0">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 text-luxury-black/80 hover:text-luxury-gold transition-colors"
              title="Main Menu"
              id="hamburger-menu-btn"
            >
              <Menu size={24} strokeWidth={1.5} />
            </button>
          </div>

          {/* Center Logo */}
          <div className="flex-1 min-w-0 px-1 sm:px-2 flex items-center justify-center overflow-hidden">
            <StoreHeaderLogo variant="mobile" onClick={() => navigateTo("home")} />
          </div>

          {/* Right Side Icons */}
          <div className="flex items-center gap-2 sm:gap-6 shrink-0">
            {/* Notification Hub */}
            <div className="relative">
              <button
                onClick={() => setIsNotifOpen(!isNotifOpen)}
                className="p-1.5 text-luxury-black/80 hover:text-luxury-gold transition-colors cursor-pointer relative"
                title="Notifications"
              >
                <Bell size={20} strokeWidth={1.5} />
                {unreadNotifs > 0 && (
                  <span className="absolute top-0 right-0 h-1.5 w-1.5 bg-luxury-gold rounded-full animate-ping"></span>
                )}
              </button>

              <AnimatePresence>
                {isNotifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="fixed top-16 left-4 right-4 z-50 bg-white border border-luxury-border shadow-2xl py-4 max-h-[70vh] overflow-y-auto"
                  >
                    <div className="flex items-center justify-between px-4 pb-2 border-b border-luxury-gray-light">
                      <h3 className="text-[10px] tracking-widest font-serif text-luxury-black">
                        NOTIFICATIONS
                      </h3>
                      <button onClick={() => setIsNotifOpen(false)} className="text-luxury-black hover:text-luxury-gold">
                        <X size={14} />
                      </button>
                    </div>
                    {persistentNotifications.length === 0 ? (
                      <div className="px-4 py-8 text-center text-xs text-gray-400 font-sans">
                        No active notifications
                      </div>
                    ) : (
                      <div className="divide-y divide-luxury-gray-light">
                        {persistentNotifications.map(notif => (
                          <div
                            key={notif.id}
                            className={`p-4 hover:bg-luxury-cream/50 transition-colors ${
                              !notif.read ? "bg-luxury-cream/30" : ""
                            }`}
                            onClick={() => markNotificationAsRead(notif.id)}
                          >
                            <div className="flex items-start justify-between">
                              <h4 className="text-[10px] tracking-wide font-sans font-bold uppercase text-luxury-black">
                                {notif.title}
                              </h4>
                              <span className="text-[8px] text-gray-400 font-sans">
                                {new Date(notif.createdAt).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit"
                                })}
                              </span>
                            </div>
                            <p className="text-[11px] text-gray-500 font-sans mt-1 leading-relaxed font-light">
                              {notif.message}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Profile Gateway */}
            <div className="relative">
              <button
                onClick={() => setIsProfileOpen(!isProfileOpen)}
                className="flex items-center gap-1.5 p-1.5 hover:text-luxury-gold transition-colors cursor-pointer"
                title="Profile"
              >
                <User size={20} strokeWidth={1.5} className="text-luxury-black" />
              </button>

              <AnimatePresence>
                {isProfileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute right-0 mt-3 w-64 bg-white border border-luxury-border shadow-2xl z-50 py-4 font-sans"
                  >
                    <div className="px-4 pb-3 border-b border-luxury-border/60">
                      <div className="flex items-center gap-1.5">
                        <Sparkles size={11} className="text-luxury-gold animate-pulse" />
                        <span className="text-[9px] tracking-widest text-luxury-gold font-bold">
                          {user ? "MEMBER" : "GUEST"}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-luxury-black mt-1 leading-none">
                        {user?.displayName || "Guest"}
                      </p>
                      <p className="text-[9px] text-gray-400 mt-0.5 font-light">{user?.email}</p>
                      {user && (
                        <p className="inline-block bg-luxury-black text-white text-[8px] tracking-widest font-bold px-2 py-0.5 mt-2">
                          {user.role.toUpperCase()}
                        </p>
                      )}
                    </div>

                    <div className="py-2">
                      <button
                        onClick={() => {
                          navigateTo(user ? "profile" : "login");
                          setIsProfileOpen(false);
                        }}
                        className="w-full text-left px-4 py-2.5 text-xs text-luxury-black hover:bg-luxury-cream hover:text-luxury-gold transition-colors flex items-center justify-between font-light cursor-pointer"
                      >
                        <span>My Profile</span>
                        <ChevronRight size={12} />
                      </button>
                      <button
                        onClick={() => {
                          navigateTo(user ? "profile" : "login");
                          setIsProfileOpen(false);
                        }}
                        className="w-full text-left px-4 py-2.5 text-xs text-luxury-black hover:bg-luxury-cream hover:text-luxury-gold transition-colors flex items-center justify-between font-light cursor-pointer"
                      >
                        <span>Track Orders</span>
                        <ChevronRight size={12} />
                      </button>
                    </div>

                    {user?.role === "admin" && (
                      <div className="bg-luxury-gray-light p-3 mx-2 my-1 border border-luxury-border/50">
                        <h4 className="text-[9px] tracking-widest font-serif text-luxury-black font-semibold mb-2">
                          ADMINISTRATION
                        </h4>
                        <button
                          onClick={() => {
                            navigateTo("admin-dashboard");
                            setIsProfileOpen(false);
                          }}
                          className="w-full py-2 bg-luxury-black text-white text-center text-[9px] font-sans font-bold tracking-widest hover:bg-luxury-gold hover:text-luxury-black transition-colors cursor-pointer"
                        >
                          ADMIN DASHBOARD
                        </button>
                      </div>
                    )}

                    <div className="px-2 pt-2 border-t border-luxury-border/60 mt-2">
                      {user ? (
                        <button
                          onClick={() => {
                            logout();
                            setIsProfileOpen(false);
                          }}
                          className="w-full py-2 px-4 text-xs text-red-600 hover:bg-red-50 transition-colors flex items-center justify-center gap-2 font-semibold cursor-pointer"
                        >
                          <LogOut size={13} />
                          <span>Sign Out Session</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            navigateTo("login");
                            setIsProfileOpen(false);
                          }}
                          className="w-full py-2 px-4 text-xs text-luxury-black bg-luxury-gold hover:bg-luxury-black hover:text-white transition-colors flex items-center justify-center gap-2 font-semibold cursor-pointer"
                        >
                          <User size={13} />
                          <span>Sign In / Register</span>
                        </button>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Drawer Navigation overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="fixed inset-0 bg-black/60 z-[99998] backdrop-blur-sm"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.4, ease: [0.25, 1, 0.5, 1] }}
              style={{
                height: "100dvh",
                maxHeight: "100dvh",
                overflowY: "auto",
                overflowX: "hidden",
                display: "flex",
                flexDirection: "column"
              }}
              className="fixed top-0 left-0 w-[82vw] max-w-sm bg-white z-[99999] shadow-2xl"
              id="storefront-side-menu-drawer"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-5 border-b border-luxury-border/30 bg-white shrink-0">
                <div className="flex items-center gap-3">
                  <Menu size={20} className="text-luxury-black" strokeWidth={1.5} />
                  <span className="text-xs font-serif tracking-[0.2em] text-luxury-black uppercase font-semibold">MENU</span>
                </div>
                <button 
                  onClick={() => setIsMobileMenuOpen(false)} 
                  className="p-2 text-luxury-black hover:text-luxury-gold transition-colors cursor-pointer bg-luxury-cream/50 rounded-full"
                  id="close-menu-drawer-btn"
                >
                  <X size={18} strokeWidth={1.5} />
                </button>
              </div>

              {/* Drawer Body */}
              <div 
                className="bg-white"
                style={{
                  flex: 1,
                  overflowY: "auto",
                  paddingBottom: "calc(120px + env(safe-area-inset-bottom))"
                }}
              >
                {/* Branding & Profile */}
                <div className="px-6 py-6 border-b border-luxury-border/30 flex flex-col gap-4">
                  <StoreHeaderLogo variant="mobile" onClick={() => navigateTo("home")} />
                  <div className="flex flex-col gap-1">
                    <span className="text-[13px] font-sans text-luxury-black font-semibold uppercase">
                      {user ? (user.displayName || user.name || "Dear Customer") : "DEAR GUEST"}
                    </span>
                    {user ? (
                      <span className="inline-flex items-center text-[10px] font-mono font-bold tracking-[0.1em] uppercase text-luxury-gold mt-0.5">
                        <Sparkles size={10} className="mr-1.5" />
                        {userWallet?.vipTier || "BRONZE"} MEMBER
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono text-gray-500 tracking-[0.1em] uppercase mt-0.5">
                        GUEST ACCESS
                      </span>
                    )}
                  </div>
                </div>

                {/* Main CMS Navigation Collection rendering directly */}
                <div className="py-2 flex flex-col">
                  {enabledDrawerItems.map((item) => {
                    const hasChildren = item.children && item.children.length > 0;
                    const isExpanded = !!expandedItems[item.id];

                    if (hasChildren) {
                      return (
                        <div key={item.id} className="border-b border-luxury-border/10">
                          <button 
                            onClick={() => toggleExpand(item.id)}
                            className="w-full flex items-center justify-between px-6 py-4 hover:bg-luxury-cream/20 transition-colors group"
                          >
                            <div className="flex items-center gap-4">
                              {item.icon && <CmsIcon name={item.icon} size={18} className="text-luxury-black/70 group-hover:text-luxury-gold" />}
                              <span className="text-[12px] font-sans tracking-[0.15em] text-luxury-black font-medium uppercase">{item.title}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              {getBadgeElement(item.badge)}
                              <ChevronDown size={14} className={`text-luxury-black/50 transition-transform duration-300 ${isExpanded ? "rotate-180" : ""}`} />
                            </div>
                          </button>
                          
                          <AnimatePresence initial={false}>
                            {isExpanded && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                className="overflow-hidden bg-luxury-gray-light/30"
                              >
                                <div className="py-1 flex flex-col">
                                  {item.children.map((child) => (
                                    <button 
                                      key={child.id} 
                                      onClick={() => handleNavigate(child.slug)}
                                      className="w-full flex items-center justify-between pl-14 pr-6 py-3 hover:bg-white text-left transition-colors"
                                    >
                                      <div className="flex items-center gap-3">
                                        {child.icon && <CmsIcon name={child.icon} size={12} className="text-luxury-black/50" />}
                                        <span className="text-[11px] font-sans tracking-[0.15em] text-luxury-black/80 uppercase">{child.title}</span>
                                      </div>
                                      {getBadgeElement(child.badge)}
                                    </button>
                                  ))}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    }

                    return (
                      <button 
                        key={item.id}
                        onClick={() => handleNavigate(item.slug)}
                        className="w-full flex items-center justify-between px-6 py-4 hover:bg-luxury-cream/20 transition-colors group border-b border-luxury-border/10"
                      >
                        <div className="flex items-center gap-4">
                          {item.icon && <CmsIcon name={item.icon} size={18} className="text-luxury-black/70 group-hover:text-luxury-gold" />}
                          <span className="text-[12px] font-sans tracking-[0.15em] text-luxury-black font-medium uppercase">{item.title}</span>
                        </div>
                        {getBadgeElement(item.badge)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Fixed Bottom Section */}
              <div 
                style={{
                  position: "sticky",
                  bottom: 0,
                  background: "#fff",
                  zIndex: 5,
                  padding: "20px",
                  borderTop: "1px solid #ececec"
                }}
                className="shrink-0 mt-auto shadow-[0_-4px_12px_rgba(0,0,0,0.03)]"
              >
                {user ? (
                  <button
                    onClick={() => {
                      logout();
                      setIsMobileMenuOpen(false);
                    }}
                    className="w-full bg-[#8B0000] hover:bg-[#660000] text-white py-4 px-6 flex items-center justify-center gap-3 transition-colors group rounded-sm"
                  >
                    <LogOut size={16} className="text-white/80 group-hover:text-white" strokeWidth={2} />
                    <span className="text-[12px] font-sans tracking-[0.2em] font-bold uppercase">Logout Securely</span>
                  </button>
                ) : (
                  <div className="flex gap-4">
                    <button
                      onClick={() => handleNavigate("login")}
                      className="flex-1 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black py-4 px-4 text-[11px] tracking-[0.2em] font-bold uppercase transition-colors rounded-sm"
                    >
                      Login
                    </button>
                    <button
                      onClick={() => handleNavigate("register")}
                      className="flex-1 bg-white border border-luxury-black text-luxury-black hover:bg-luxury-black hover:text-white py-4 px-4 text-[11px] tracking-[0.2em] font-bold uppercase transition-colors rounded-sm"
                    >
                      Register
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};
