/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { useApp } from "../core/providers/AppContext";
import { motion, AnimatePresence, useScroll } from "motion/react";
import {
  ShoppingBag,
  Heart,
  Search,
  User,
  Bell,
  ChevronDown,
  ChevronRight,
  LogOut,
  X,
  LayoutDashboard,
  Scale
} from "lucide-react";
import { useResponsive } from "../core/design-system/tokens";
import { MegaMenu } from "./MegaMenu";
import { NavigationDropdown } from "./NavigationDropdown";
import { CmsIcon } from "./CmsIcon";
import { StoreHeaderLogo } from "./StoreHeaderLogo";

export const DesktopHeaderNavigation: React.FC = () => {
  const {
    currentRoute,
    navigateTo,
    cart,
    wishlist,
    user,
    notifications,
    logout,
    markNotificationAsRead,
    storeSettingsGeneral,
    storeSettingsBranding,
    cmsNavigation,
    searchQuery,
    setSearchQuery,
    setIsSearchOverlayOpen,
    isSearchOverlayOpen,
    compareList,
    setIsCompareModalOpen,
    desktopHeaderNavigation
  } = useApp();

  const { width } = useResponsive();
  
  // Responsive Breakpoints as per specifications:
  // Desktop: >= 1200px
  // Large Tablet: 768px - 1199px
  // Mobile: < 768px
  const isTabletView = width >= 768 && width < 1200;
  const isDesktopView = width >= 1200;
  const isSmallTablet = width < 1024; // Under 1024px, move Notification inside More menu

  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isBagHovered, setIsBagHovered] = useState(false);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [searchVal, setSearchVal] = useState("");
  const [activeMegaMenu, setActiveMegaMenu] = useState<string | null>(null);
  const [isTabletMoreOpen, setIsTabletMoreOpen] = useState(false);

  // Close delay timer for mega menu & dropdowns
  const closeTimerRef = useRef<NodeJS.Timeout | null>(null);
  const bagCloseTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      if (bagCloseTimerRef.current) clearTimeout(bagCloseTimerRef.current);
    };
  }, []);

  const handleMouseEnterItem = (itemId: string) => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setActiveMegaMenu(itemId);
  };

  const handleMouseLeaveItem = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = setTimeout(() => {
      setActiveMegaMenu(null);
    }, 150);
  };

  const handleMouseEnterMenu = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const handleMouseLeaveMenu = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = setTimeout(() => {
      setActiveMegaMenu(null);
      setIsTabletMoreOpen(false);
    }, 150);
  };

  const handleCloseImmediately = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setActiveMegaMenu(null);
    setIsTabletMoreOpen(false);
  };

  const handleBagMouseEnter = () => {
    if (bagCloseTimerRef.current) {
      clearTimeout(bagCloseTimerRef.current);
      bagCloseTimerRef.current = null;
    }
    setIsBagHovered(true);
  };

  const handleBagMouseLeave = () => {
    if (bagCloseTimerRef.current) {
      clearTimeout(bagCloseTimerRef.current);
    }
    bagCloseTimerRef.current = setTimeout(() => {
      setIsBagHovered(false);
    }, 150);
  };

  // Sticky Header State
  const { scrollY } = useScroll();
  const isStickyEnabled = cmsNavigation?.stickyHeaderEnabled !== false;
  const [isSticky, setIsSticky] = useState(false);

  useEffect(() => {
    return scrollY.on("change", (latest) => {
      if (isStickyEnabled) {
        setIsSticky(latest > 50);
      } else {
        setIsSticky(false);
      }
    });
  }, [scrollY, isStickyEnabled]);

  // Sync search input
  useEffect(() => {
    setSearchVal(searchQuery || "");
  }, [searchQuery]);

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  // Filtered Notifications
  const filteredNotifications = notifications
    .filter(n => {
      if (n.toastOnly) return false;
      if (n.type === "cart" || n.type === "wishlist") return false;
      return n.type === "order" || n.type === "offer" || n.type === "system";
    })
    .slice(0, 5);

  const unreadNotifs = filteredNotifications.filter(n => !n.read).length;

  // Filter and sort enabled navigation items
  const enabledHeaderItems = desktopHeaderNavigation
    .filter((item) => item.enabled !== false)
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  const handleDropdownItemClick = (slug: string) => {
    navigateTo(slug as any);
    handleCloseImmediately();
  };

  // tablet max 5 primary items on landscape, max 4 on portrait
  const maxPrimaryItems = width >= 1024 ? 5 : 4;

  const tabletPrimaryItems = enabledHeaderItems.length > maxPrimaryItems 
    ? enabledHeaderItems.slice(0, maxPrimaryItems - 1) 
    : enabledHeaderItems.slice(0, maxPrimaryItems);
  
  const tabletOverflowItems = enabledHeaderItems.length > maxPrimaryItems 
    ? enabledHeaderItems.slice(maxPrimaryItems - 1) 
    : [];

  // Find active mega menu item
  const activeHeaderItem = enabledHeaderItems.find(item => item.id === activeMegaMenu);
  const isMegaMenuActive = activeHeaderItem && (
    activeHeaderItem.slug === "categories" || 
    activeHeaderItem.slug === "collections" || 
    activeHeaderItem.type === "category" || 
    activeHeaderItem.type === "megamenu"
  ) && cmsNavigation?.megaMenuEnabled !== false && isDesktopView;

  // Render Logo Component (shared across headers)
  const renderLogo = (isTablet: boolean) => (
    <StoreHeaderLogo
      variant={isTablet ? "tablet" : "desktop"}
      onClick={() => {
        navigateTo("home");
        handleCloseImmediately();
      }}
    />
  );

  return (
    <>
      {/* ========================================================= */}
      {/* 1. LARGE TABLET NAVIGATION HEADER (768px - 1199px)        */}
      {/* ========================================================= */}
      {isTabletView && (
        <motion.header
          style={{ height: 72 }}
          className={`sticky top-0 left-0 right-0 z-50 bg-white transition-shadow duration-300 relative border-b ${
            isSticky ? "shadow-md border-gray-100" : "border-luxury-border/40"
          }`}
          id="tablet-main-header"
          onMouseLeave={handleMouseLeaveMenu}
        >
          <div className="w-full px-6 h-full flex items-center justify-between gap-4" id="tablet-header-container">
            
            {/* LEFT: Logo (Max 180-220px) */}
            <div className="flex items-center justify-start shrink-0 min-w-[160px] max-w-[280px] lg:max-w-[340px]" id="tablet-header-logo-col">
              {renderLogo(true)}
            </div>

            {/* CENTER: Navigation (Max 5 primary items, responsive gap and font size, centered) */}
            <nav className="flex-1 flex flex-row flex-nowrap items-center justify-center gap-[12px] lg:gap-[18px] text-[10px] lg:text-[11px] font-sans tracking-[0.12em] lg:tracking-[0.18em] text-luxury-black/80 font-medium relative select-none" id="tablet-header-nav-col">
              {tabletPrimaryItems.map((item) => {
                const hasChildren = item.children && item.children.length > 0;
                const isActive = currentRoute === item.slug;

                if (hasChildren) {
                  return (
                    <div 
                      key={item.id} 
                      className="relative py-2 group flex items-center"
                      onMouseEnter={() => handleMouseEnterItem(item.id)}
                      onMouseLeave={handleMouseLeaveItem}
                    >
                      <button
                        onClick={() => handleDropdownItemClick(item.slug)}
                        className={`hover:text-luxury-gold transition-colors duration-200 cursor-pointer flex items-center gap-1 uppercase font-medium border-b-2 py-0.5 whitespace-nowrap ${
                          isActive ? "text-luxury-gold font-bold border-luxury-gold" : "text-luxury-black/80 border-transparent hover:border-luxury-gold/30"
                        }`}
                      >
                        {item.icon && <CmsIcon name={item.icon} size={13} className="text-gray-400" />}
                        <span>{item.title}</span>
                        <ChevronDown size={10} className={`transition-transform duration-200 text-gray-400 ${activeMegaMenu === item.id ? "rotate-180 text-luxury-gold" : ""}`} />
                      </button>

                      <AnimatePresence>
                        {activeMegaMenu === item.id && (
                          <NavigationDropdown 
                            items={item.children.map((sub: any) => ({
                              id: sub.id,
                              label: sub.title,
                              path: sub.slug
                            }))}
                            onItemClick={handleDropdownItemClick}
                            title={item.title}
                            onMouseEnter={handleMouseEnterMenu}
                            onMouseLeave={handleMouseLeaveMenu}
                          />
                        )}
                      </AnimatePresence>
                    </div>
                  );
                }

                return (
                  <button
                    key={item.id}
                    onClick={() => handleDropdownItemClick(item.slug)}
                    onMouseEnter={() => handleMouseEnterItem(item.id)}
                    onMouseLeave={handleMouseLeaveItem}
                    className={`hover:text-luxury-gold transition-colors duration-200 cursor-pointer flex items-center gap-1 uppercase font-medium border-b-2 py-0.5 whitespace-nowrap ${
                      isActive ? "text-luxury-gold font-bold border-luxury-gold" : "text-luxury-black/80 border-transparent hover:border-luxury-gold/30"
                    }`}
                  >
                    {item.icon && <CmsIcon name={item.icon} size={13} className="text-gray-400" />}
                    <span>{item.title}</span>
                  </button>
                );
              })}

              {/* 5th Item: MORE Dropdown */}
              {(tabletOverflowItems.length > 0 || isSmallTablet) && (
                <div 
                  className="relative py-2 group flex items-center"
                  onMouseEnter={handleMouseEnterMenu}
                  onMouseLeave={handleMouseLeaveMenu}
                >
                  <button
                    onClick={() => setIsTabletMoreOpen(!isTabletMoreOpen)}
                    className={`hover:text-luxury-gold transition-colors duration-200 cursor-pointer flex items-center gap-1 uppercase font-medium border-b-2 py-0.5 whitespace-nowrap ${
                      isTabletMoreOpen ? "text-luxury-gold font-bold border-luxury-gold" : "text-luxury-black/80 border-transparent hover:border-luxury-gold/30"
                    }`}
                    id="tablet-more-menu-btn"
                  >
                    <span>More</span>
                    <ChevronDown size={11} className={`transition-transform duration-200 text-gray-400 ${isTabletMoreOpen ? "rotate-180 text-luxury-gold" : ""}`} />
                  </button>

                  <AnimatePresence>
                    {isTabletMoreOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.98 }}
                        transition={{ duration: 0.15, ease: "easeOut" }}
                        className="absolute top-full right-0 mt-1 w-[260px] z-[99999] pointer-events-auto bg-white border border-luxury-border shadow-2xl rounded-sm p-3"
                      >
                        <div className="absolute top-0 left-0 right-0 h-[2px] bg-luxury-gold" />
                        
                        <div className="text-[9px] tracking-widest font-serif font-bold text-luxury-gold uppercase pb-2 border-b border-luxury-border/30 mb-2">
                          MORE NAVIGATION
                        </div>

                        <div className="flex flex-col space-y-1 max-h-[320px] overflow-y-auto custom-scrollbar">
                          {tabletOverflowItems.map((overflowItem) => (
                            <button
                              key={overflowItem.id}
                              onClick={() => handleDropdownItemClick(overflowItem.slug)}
                              className="w-full text-left px-3 py-2 text-[11px] font-sans uppercase tracking-wider text-luxury-black hover:bg-luxury-cream/40 hover:text-luxury-gold transition-colors rounded-sm flex items-center justify-between font-medium cursor-pointer"
                            >
                              <div className="flex items-center gap-2">
                                {overflowItem.icon && <CmsIcon name={overflowItem.icon} size={13} className="text-gray-400" />}
                                <span>{overflowItem.title}</span>
                              </div>
                              <ChevronRight size={12} className="text-gray-300" />
                            </button>
                          ))}

                          {/* Notifications shortcut inside More dropdown when screen < 900px */}
                          {isSmallTablet && (
                            <div className="pt-2 border-t border-luxury-border/30 mt-2">
                              <button
                                onClick={() => {
                                  setIsNotifOpen(!isNotifOpen);
                                  setIsTabletMoreOpen(false);
                                }}
                                className="w-full text-left px-3 py-2 text-[11px] font-sans uppercase tracking-wider text-luxury-black hover:bg-luxury-cream/40 hover:text-luxury-gold transition-colors rounded-sm flex items-center justify-between font-medium cursor-pointer"
                              >
                                <div className="flex items-center gap-2">
                                  <Bell size={13} className="text-gray-500" />
                                  <span>Notifications</span>
                                </div>
                                {unreadNotifs > 0 ? (
                                  <span className="bg-luxury-gold text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                                    {unreadNotifs}
                                  </span>
                                ) : (
                                  <ChevronRight size={12} className="text-gray-300" />
                                )}
                              </button>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </nav>

            {/* RIGHT: Icons (Right aligned, search icon only, icons visible) */}
            <div className="flex items-center justify-end gap-[10px] lg:gap-[14px] shrink-0" id="tablet-header-right-col">
              
              {/* Search Icon Trigger ONLY */}
              <button
                onClick={() => setIsSearchOverlayOpen(true)}
                className="p-1.5 text-luxury-black/80 hover:text-luxury-gold transition-colors cursor-pointer"
                title="Search Collections"
                id="tablet-search-icon"
              >
                <Search size={18} />
              </button>

              {/* Wishlist */}
              <button
                onClick={() => navigateTo("wishlist")}
                className="p-1.5 text-luxury-black/80 hover:text-luxury-gold transition-colors cursor-pointer relative"
                title="Wishlist"
                id="tablet-wishlist-icon"
              >
                <Heart size={18} className={wishlist.length > 0 ? "fill-luxury-gold text-luxury-gold" : "text-luxury-black"} />
                {wishlist.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-luxury-gold text-white text-[8px] font-sans h-4 w-4 rounded-full flex items-center justify-center font-bold">
                    {wishlist.length}
                  </span>
                )}
              </button>

              {/* Compare */}
              <button
                onClick={() => setIsCompareModalOpen(true)}
                className="p-1.5 text-luxury-black/80 hover:text-luxury-gold transition-colors cursor-pointer relative"
                title="Compare Weaves"
                id="tablet-compare-icon"
              >
                <Scale size={18} className={compareList?.length > 0 ? "text-luxury-gold" : "text-luxury-black"} />
                {compareList?.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-luxury-black text-white text-[8px] font-sans h-4 w-4 rounded-full flex items-center justify-center font-bold border border-white">
                    {compareList.length}
                  </span>
                )}
              </button>

              {/* Shopping Bag */}
              <div 
                className="relative"
                onMouseEnter={handleBagMouseEnter}
                onMouseLeave={handleBagMouseLeave}
              >
                <button
                  onClick={() => navigateTo("cart")}
                  className="p-1.5 text-luxury-black/80 hover:text-luxury-gold transition-colors cursor-pointer relative flex items-center justify-center"
                  title="Shopping Bag"
                  id="tablet-cart-icon"
                >
                  <ShoppingBag size={18} />
                  {cartCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-[#111111] text-white text-[9px] font-bold h-4 min-w-[16px] px-1 rounded-full flex items-center justify-center border border-white select-none">
                      {cartCount > 99 ? "99+" : cartCount}
                    </span>
                  )}
                </button>

                <AnimatePresence>
                  {isBagHovered && (
                    <motion.div
                      initial={{ opacity: 0, y: 4, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.98 }}
                      transition={{ duration: 0.15 }}
                      className="absolute top-full right-0 mt-1 w-64 z-[99999] text-left font-sans rounded-sm pointer-events-auto"
                      onMouseEnter={handleBagMouseEnter}
                      onMouseLeave={handleBagMouseLeave}
                    >
                      <div className="bg-white border border-luxury-border shadow-2xl p-4 relative">
                        <div className="absolute top-0 left-0 right-0 h-[2px] bg-luxury-gold" />
                        <h3 className="text-[10px] tracking-widest font-serif text-luxury-black font-bold uppercase border-b border-luxury-border/30 pb-2 mb-2 flex items-center justify-between">
                          <span>Shopping Bag</span>
                          <span className="text-[8px] font-mono bg-luxury-cream text-luxury-gold px-1.5 py-0.5 rounded">
                            {cartCount} items
                          </span>
                        </h3>
                        <button
                          onClick={() => {
                            navigateTo("cart");
                            setIsBagHovered(false);
                          }}
                          className="w-full py-2 bg-luxury-black text-white text-[10px] tracking-widest font-bold uppercase hover:bg-luxury-gold hover:text-luxury-black transition-colors cursor-pointer mt-2"
                        >
                          View Full Bag
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Notification Icon (If width >= 900px) */}
              {!isSmallTablet && (
                <div className="relative">
                  <button
                    onClick={() => setIsNotifOpen(!isNotifOpen)}
                    className="p-1.5 text-luxury-black/80 hover:text-luxury-gold transition-colors cursor-pointer relative"
                    title="Notifications"
                    id="tablet-notification-icon"
                  >
                    <Bell size={18} />
                    {unreadNotifs > 0 && (
                      <span className="absolute top-0.5 right-0.5 h-2 w-2 bg-luxury-gold rounded-full animate-pulse" />
                    )}
                  </button>

                  <AnimatePresence>
                    {isNotifOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.95 }}
                        className="absolute top-full right-0 mt-2 w-80 max-h-[380px] z-[99999] bg-white border border-luxury-border shadow-2xl py-3 overflow-y-auto rounded-sm"
                      >
                        <div className="absolute top-0 left-0 right-0 h-[2px] bg-luxury-gold" />
                        <div className="flex items-center justify-between px-4 pb-2 border-b border-gray-100">
                          <h3 className="text-[10px] tracking-widest font-serif text-luxury-black font-bold uppercase">
                            NOTIFICATIONS
                          </h3>
                          <button onClick={() => setIsNotifOpen(false)} className="text-luxury-black hover:text-luxury-gold">
                            <X size={12} />
                          </button>
                        </div>
                        {filteredNotifications.length === 0 ? (
                          <div className="px-4 py-6 text-center text-xs text-gray-400 font-sans">
                            No active updates
                          </div>
                        ) : (
                          <div className="divide-y divide-luxury-cream/10">
                            {filteredNotifications.map(notif => (
                              <div
                                key={notif.id}
                                className={`p-3.5 hover:bg-luxury-cream/20 transition-colors cursor-pointer ${
                                  !notif.read ? "bg-luxury-cream/10" : ""
                                }`}
                                onClick={() => markNotificationAsRead(notif.id)}
                              >
                                <div className="flex items-start justify-between">
                                  <h4 className="text-[10px] tracking-wide font-sans font-bold uppercase text-luxury-black">
                                    {notif.title}
                                  </h4>
                                </div>
                                <p className="text-[11px] text-gray-500 font-sans mt-0.5 font-light">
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
              )}

              {/* Account Icon Button */}
              <div className="relative">
                <button
                  onClick={() => setIsProfileOpen(!isProfileOpen)}
                  className="flex items-center gap-1 p-1.5 border border-luxury-border hover:border-luxury-gold transition-colors cursor-pointer bg-luxury-cream/10 rounded-sm"
                  title="My Account"
                  id="tablet-account-icon"
                >
                  <User size={15} className="text-luxury-black" />
                </button>

                <AnimatePresence>
                  {isProfileOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.95 }}
                      className="absolute right-0 mt-2 w-60 bg-white border border-luxury-border shadow-2xl z-[99999] py-3 font-sans rounded-sm"
                    >
                      <div className="absolute top-0 left-0 right-0 h-[2px] bg-luxury-gold" />
                      <div className="px-4 pb-2 border-b border-luxury-border/30">
                        <p className="text-[9px] tracking-widest text-luxury-gold font-bold uppercase">
                          {user ? "MEMBER" : "GUEST"}
                        </p>
                        <p className="text-xs font-bold text-luxury-black mt-0.5 leading-none">
                          {user?.displayName || "Guest Profile"}
                        </p>
                      </div>

                      <div className="py-1">
                        <button
                          onClick={() => {
                            navigateTo(user ? "profile" : "login");
                            setIsProfileOpen(false);
                          }}
                          className="w-full text-left px-4 py-2 text-xs text-luxury-black hover:bg-luxury-cream hover:text-luxury-gold transition-colors flex items-center justify-between font-light cursor-pointer"
                        >
                          <span>My Profile</span>
                          <ChevronRight size={12} />
                        </button>
                        <button
                          onClick={() => {
                            navigateTo(user ? "profile" : "login");
                            setIsProfileOpen(false);
                          }}
                          className="w-full text-left px-4 py-2 text-xs text-luxury-black hover:bg-luxury-cream hover:text-luxury-gold transition-colors flex items-center justify-between font-light cursor-pointer"
                        >
                          <span>Track Orders</span>
                          <ChevronRight size={12} />
                        </button>
                      </div>

                      <div className="px-2 pt-2 border-t border-luxury-border/30 mt-1">
                        {user ? (
                          <button
                            onClick={() => {
                              logout();
                              setIsProfileOpen(false);
                            }}
                            className="w-full py-1.5 px-3 text-xs text-red-600 hover:bg-red-50 transition-colors flex items-center justify-center gap-1.5 font-semibold cursor-pointer"
                          >
                            <LogOut size={13} />
                            <span>Sign Out</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => {
                              navigateTo("login");
                              setIsProfileOpen(false);
                            }}
                            className="w-full py-1.5 px-3 text-xs text-luxury-black bg-luxury-gold hover:bg-luxury-black hover:text-white transition-colors flex items-center justify-center gap-1.5 font-semibold cursor-pointer"
                          >
                            <User size={13} />
                            <span>Sign In</span>
                          </button>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

            </div>
          </div>
        </motion.header>
      )}

      {/* ========================================================= */}
      {/* 2. DESKTOP NAVIGATION HEADER (>= 1200px)                 */}
      {/* ========================================================= */}
      {isDesktopView && (
        <motion.header 
          style={{ height: 88 }}
          className={`sticky top-0 left-0 right-0 z-50 bg-white transition-shadow duration-300 relative border-b ${
            isSticky ? "shadow-md border-gray-100" : "border-luxury-border/40"
          }`}
          id="desktop-main-header"
          onMouseLeave={handleMouseLeaveMenu}
        >
          <div className="w-[min(1600px,96vw)] mx-auto px-6 h-full grid grid-cols-[auto_1fr_auto] items-center" id="desktop-header-grid">
            
            {/* LEFT SECTION: Woven Banaras Logo */}
            <div className="flex items-center shrink-0" id="desktop-header-logo-col">
              {renderLogo(false)}
            </div>

            {/* CENTER MENU: Dynamic & CMS Controlled via desktopHeaderNavigation */}
            <nav className="h-full flex items-center justify-start gap-[16px] xl:gap-[28px] text-[10px] xl:text-[11px] font-sans tracking-[0.12em] xl:tracking-[0.2em] text-luxury-black/70 font-medium relative pl-[8px] xl:pl-[32px]" id="desktop-header-nav-col">
              {enabledHeaderItems.map((item) => {
                const hasChildren = item.children && item.children.length > 0;
                const isActive = currentRoute === item.slug;
                const isCollections = item.slug === "categories" || item.slug === "collections" || item.type === "category" || item.type === "megamenu";
                const useMegaMenu = isCollections && cmsNavigation?.megaMenuEnabled !== false;

                if (useMegaMenu) {
                  return (
                    <div 
                      key={item.id} 
                      className="relative py-4 group h-full flex items-center"
                      onMouseEnter={() => handleMouseEnterItem(item.id)}
                      onMouseLeave={handleMouseLeaveItem}
                    >
                      <button
                        onClick={() => handleDropdownItemClick(item.slug)}
                        className={`hover:text-luxury-gold transition-all duration-300 cursor-pointer flex items-center gap-1.5 uppercase font-medium border-b-2 py-1 ${
                          isActive ? "text-luxury-gold font-bold border-luxury-gold" : "text-luxury-black/80 border-transparent hover:border-luxury-gold/30"
                        }`}
                      >
                        {item.icon && <CmsIcon name={item.icon} size={14} className="text-gray-400" />}
                        <span>{item.title}</span>
                        <ChevronDown size={11} className={`transition-transform duration-300 text-gray-400 ${activeMegaMenu === item.id ? "rotate-180 text-luxury-gold" : ""}`} />
                      </button>
                    </div>
                  );
                }

                if (hasChildren) {
                  return (
                    <div 
                      key={item.id} 
                      className="relative py-4 group h-full flex items-center"
                      onMouseEnter={() => handleMouseEnterItem(item.id)}
                      onMouseLeave={handleMouseLeaveItem}
                    >
                      <button
                        onClick={() => handleDropdownItemClick(item.slug)}
                        className={`hover:text-luxury-gold transition-all duration-300 cursor-pointer flex items-center gap-1.5 uppercase font-medium border-b-2 py-1 ${
                          isActive ? "text-luxury-gold font-bold border-luxury-gold" : "text-luxury-black/80 border-transparent hover:border-luxury-gold/30"
                        }`}
                      >
                        {item.icon && <CmsIcon name={item.icon} size={14} className="text-gray-400" />}
                        <span>{item.title}</span>
                        <ChevronDown size={11} className={`transition-transform duration-300 text-gray-400 ${activeMegaMenu === item.id ? "rotate-180 text-luxury-gold" : ""}`} />
                      </button>
                      
                      <AnimatePresence>
                        {activeMegaMenu === item.id && (
                          <NavigationDropdown 
                            items={item.children.map((sub: any) => ({
                              id: sub.id,
                              label: sub.title,
                              path: sub.slug
                            }))}
                            onItemClick={handleDropdownItemClick}
                            title={item.title}
                            onMouseEnter={handleMouseEnterMenu}
                            onMouseLeave={handleMouseLeaveMenu}
                          />
                        )}
                      </AnimatePresence>
                    </div>
                  );
                }

                return (
                  <button
                    key={item.id}
                    onClick={() => handleDropdownItemClick(item.slug)}
                    onMouseEnter={() => handleMouseEnterItem(item.id)}
                    onMouseLeave={handleMouseLeaveItem}
                    className={`hover:text-luxury-gold transition-all duration-300 cursor-pointer h-full flex items-center gap-1.5 uppercase font-medium border-b-2 ${
                      isActive ? "text-luxury-gold font-bold border-luxury-gold" : "text-luxury-black/80 border-transparent hover:border-luxury-gold/30"
                    }`}
                  >
                    {item.icon && <CmsIcon name={item.icon} size={14} className="text-gray-400" />}
                    <span>{item.title}</span>
                  </button>
                );
              })}
            </nav>

            {/* RIGHT SECTION: Search, Wishlist, Compare, Shopping Bag, Notifications, Account */}
            <div className="flex items-center justify-end gap-[10px] xl:gap-[16px] h-full shrink-0" id="desktop-header-right-col">
              
              {/* Search Trigger */}
              <button
                onClick={() => {
                  if (cmsNavigation?.searchOverlayEnabled !== false) {
                    setIsSearchOverlayOpen(true);
                  } else {
                    setIsSearchExpanded(!isSearchExpanded);
                  }
                }}
                className="p-1.5 text-luxury-black/80 hover:text-luxury-gold transition-colors cursor-pointer"
                title="Search Collections"
                id="nav-search-button"
              >
                <Search size={18} />
              </button>

              {/* Wishlist */}
              <button
                onClick={() => navigateTo("wishlist")}
                className="p-1.5 text-luxury-black/80 hover:text-luxury-gold transition-colors cursor-pointer relative"
                title="Wishlist"
                id="nav-wishlist-button"
              >
                <Heart size={18} className={wishlist.length > 0 ? "fill-luxury-gold text-luxury-gold border-transparent" : "text-luxury-black"} />
                {wishlist.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-luxury-gold text-white text-[8px] font-sans h-4 w-4 rounded-full flex items-center justify-center font-bold">
                    {wishlist.length}
                  </span>
                )}
              </button>

              {/* Compare */}
              <button
                onClick={() => setIsCompareModalOpen(true)}
                className="p-1.5 text-luxury-black/80 hover:text-luxury-gold transition-colors cursor-pointer relative"
                title="Compare Weaves"
                id="nav-compare-button"
              >
                <Scale size={18} className={compareList?.length > 0 ? "text-luxury-gold" : "text-luxury-black"} />
                {compareList?.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-luxury-black text-white text-[8px] font-sans h-4 w-4 rounded-full flex items-center justify-center font-bold border border-white">
                    {compareList.length}
                  </span>
                )}
              </button>

              {/* Shopping Bag */}
              <div 
                className="relative"
                onMouseEnter={handleBagMouseEnter}
                onMouseLeave={handleBagMouseLeave}
              >
                <button
                  onClick={() => navigateTo("cart")}
                  className="p-1.5 text-luxury-black/80 hover:text-luxury-gold transition-colors cursor-pointer flex items-center justify-center"
                  title="Shopping Bag"
                  id="nav-cart-button"
                >
                  <div className="relative inline-flex items-center justify-center">
                    <ShoppingBag size={18} />
                    <AnimatePresence mode="wait">
                      {cartCount > 0 && (
                        <motion.span
                          key={cartCount}
                          initial={{ scale: 0.5, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.5, opacity: 0 }}
                          transition={{ duration: 0.18, ease: "easeOut" }}
                          className="absolute -top-[4px] -right-[4px] bg-[#111111] text-white text-[10px] font-bold font-sans rounded-full border-2 border-white flex items-center justify-center pointer-events-none z-10 leading-none select-none"
                          style={{
                            height: '18px',
                            minWidth: '18px',
                            paddingLeft: cartCount > 99 ? '3px' : '0px',
                            paddingRight: cartCount > 99 ? '3px' : '0px'
                          }}
                        >
                          {cartCount > 99 ? "99+" : cartCount}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </div>
                </button>

                <AnimatePresence>
                  {isBagHovered && (
                    <motion.div
                      initial={{ opacity: 0, y: 4, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.98 }}
                      transition={{ duration: 0.15 }}
                      className="absolute top-full right-0 mt-0 pt-2 w-64 z-50 text-left font-sans rounded-sm pointer-events-auto"
                      onMouseEnter={handleBagMouseEnter}
                      onMouseLeave={handleBagMouseLeave}
                    >
                      <div className="bg-white border border-luxury-border shadow-2xl p-4 relative">
                        <div className="absolute top-0 left-0 right-0 h-[2px] bg-luxury-gold" />
                        
                        <h3 className="text-[10px] tracking-widest font-serif text-luxury-black font-bold uppercase border-b border-luxury-border/30 pb-2 mb-3 flex items-center justify-between">
                          <span>Shopping Bag Status</span>
                          <span className="text-[8px] font-mono bg-luxury-cream text-luxury-gold px-1.5 py-0.5 rounded">
                            {user ? "Cloud Synced" : "Guest Mode"}
                          </span>
                        </h3>
                        <div className="space-y-2 text-xs">
                          <div className="flex justify-between items-center text-gray-600">
                            <span>Live Item Count:</span>
                            <span className="font-bold text-luxury-black">{cartCount} {cartCount === 1 ? "item" : "items"}</span>
                          </div>
                        </div>
                        <div className="mt-4 pt-3 border-t border-luxury-border/20">
                          <button
                            onClick={() => {
                              navigateTo("cart");
                              setIsBagHovered(false);
                            }}
                            className="w-full py-2 bg-luxury-black text-white text-[10px] tracking-widest font-bold uppercase hover:bg-luxury-gold hover:text-luxury-black transition-colors"
                          >
                            View Full Bag
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Notification Hub */}
              <div className="relative">
                <button
                  onClick={() => setIsNotifOpen(!isNotifOpen)}
                  className="p-1.5 text-luxury-black/80 hover:text-luxury-gold transition-colors cursor-pointer relative"
                  title="Notifications"
                  id="nav-notification-button"
                >
                  <Bell size={18} />
                  {unreadNotifs > 0 && (
                    <span className="absolute top-0.5 right-0.5 h-2 w-2 bg-luxury-gold rounded-full animate-pulse" />
                  )}
                </button>

                <AnimatePresence>
                  {isNotifOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute top-full right-0 mt-3 w-80 max-h-[400px] z-50 bg-white border border-luxury-border shadow-2xl py-4 overflow-y-auto rounded-sm"
                    >
                      <div className="absolute top-0 left-0 right-0 h-[2px] bg-luxury-gold" />
                      
                      <div className="flex items-center justify-between px-4 pb-2 border-b border-luxury-gray-light">
                        <h3 className="text-[10px] tracking-widest font-serif text-luxury-black font-bold">
                          NOTIFICATIONS
                        </h3>
                        <button onClick={() => setIsNotifOpen(false)} className="text-luxury-black hover:text-luxury-gold">
                          <X size={12} />
                        </button>
                      </div>
                      {filteredNotifications.length === 0 ? (
                        <div className="px-4 py-8 text-center text-xs text-gray-400 font-sans">
                          No active updates
                        </div>
                      ) : (
                        <div className="divide-y divide-luxury-cream/10">
                          {filteredNotifications.map(notif => (
                            <div
                              key={notif.id}
                              className={`p-4 hover:bg-luxury-cream/20 transition-colors cursor-pointer ${
                                !notif.read ? "bg-luxury-cream/10" : ""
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

              {/* My Account Profile Switcher */}
              <div className="relative">
                <button
                  onClick={() => setIsProfileOpen(!isProfileOpen)}
                  className="flex items-center gap-1.5 p-1.5 border border-luxury-border hover:border-luxury-gold transition-colors cursor-pointer bg-luxury-cream/10 rounded-sm"
                  title="My Account"
                  id="nav-profile-button"
                >
                  <User size={14} className="text-luxury-black" />
                  <span className="hidden lg:inline text-[9px] font-sans tracking-widest font-bold text-luxury-black pl-0.5">
                    {user ? user.displayName?.split(" ")[0].toUpperCase() : "ACCOUNT"}
                  </span>
                </button>

                <AnimatePresence>
                  {isProfileOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute right-0 mt-3 w-64 bg-white border border-luxury-border shadow-2xl z-50 py-4 font-sans rounded-sm"
                    >
                      <div className="absolute top-0 left-0 right-0 h-[2px] bg-luxury-gold" />
                      
                      <div className="px-4 pb-3 border-b border-luxury-border/30">
                        <p className="text-[9px] tracking-widest text-luxury-gold font-bold">
                          {user ? "MEMBER" : "GUEST"}
                        </p>
                        <p className="text-xs font-bold text-luxury-black mt-1 leading-none">
                          {user?.displayName || "Guest Profile"}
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

                      <div className="px-2 pt-2 border-t border-luxury-border/30 mt-2">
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

              {/* Admin Button */}
              {user?.role === "admin" && (
                <button
                  onClick={() => navigateTo("admin-dashboard")}
                  className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 border border-red-500/20 hover:border-red-500 bg-red-50 hover:bg-red-100 text-red-700 text-[9px] font-sans tracking-widest font-bold uppercase transition-all rounded-sm cursor-pointer"
                  title="Admin Control Panel"
                  id="nav-admin-dashboard-link"
                >
                  <LayoutDashboard size={12} />
                  <span>Admin Panel</span>
                </button>
              )}

            </div>
          </div>

          {/* MEGA MENU CONTAINER: Flush 0px gap below header */}
          <AnimatePresence>
            {isMegaMenuActive && (
              <div
                className="absolute top-full left-0 right-0 w-full z-[99999] pointer-events-auto"
                onMouseEnter={handleMouseEnterMenu}
                onMouseLeave={handleMouseLeaveMenu}
              >
                <MegaMenu onClose={handleCloseImmediately} />
              </div>
            )}
          </AnimatePresence>
        </motion.header>
      )}
    </>
  );
};
