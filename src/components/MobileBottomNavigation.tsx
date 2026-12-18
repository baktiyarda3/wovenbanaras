/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { useApp } from "../core/providers/AppContext";
import { motion, AnimatePresence } from "motion/react";
import { CmsIcon } from "./CmsIcon";

export const MobileBottomNavigation: React.FC = () => {
  const {
    currentRoute,
    navigateTo,
    cart,
    wishlist,
    mobileBottomNavigation
  } = useApp();

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  const getBadgeElement = (badge: string) => {
    if (!badge) return null;
    const trimmed = badge.trim().toLowerCase();
    
    if (trimmed === "wishlist") {
      if (wishlist.length === 0) return null;
      return (
        <AnimatePresence mode="wait">
          <motion.span
            key={wishlist.length}
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.5, opacity: 0 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="absolute -top-[4px] -right-[4px] bg-luxury-gold text-white text-[10px] font-bold font-sans rounded-full border-2 border-white flex items-center justify-center pointer-events-none z-10 leading-none select-none"
            style={{
              height: '18px',
              minWidth: '18px',
              paddingLeft: wishlist.length > 99 ? '3px' : '0px',
              paddingRight: wishlist.length > 99 ? '3px' : '0px'
            }}
          >
            {wishlist.length > 99 ? "99+" : wishlist.length}
          </motion.span>
        </AnimatePresence>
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
        </AnimatePresence>
      );
    }

    return (
      <span className="absolute -top-[4px] -right-[4px] bg-luxury-gold text-white text-[9px] font-sans px-1.5 py-0.5 rounded-full font-bold border-2 border-white pointer-events-none z-10 leading-none">
        {badge}
      </span>
    );
  };

  // Filter and sort the enabled bottom items
  const enabledBottomItems = mobileBottomNavigation
    .filter((item) => item.enabled !== false)
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  return (
    <nav className="fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-luxury-border/60 flex items-center justify-around z-[999] px-2 shadow-[0_-4px_16px_rgba(0,0,0,0.03)] md:hidden">
      {enabledBottomItems.map((item) => {
        const isActive = currentRoute === item.slug;

        return (
          <button
            key={item.id}
            onClick={() => navigateTo(item.slug as any)}
            className={`flex flex-col items-center justify-center w-14 h-12 transition-all cursor-pointer relative ${
              isActive ? "text-luxury-gold" : "text-luxury-black/60 hover:text-luxury-black"
            }`}
          >
            <div className="relative inline-flex items-center justify-center">
              {item.icon && (
                <CmsIcon 
                  name={item.icon} 
                  size={18} 
                  className={`${isActive ? "text-luxury-gold stroke-[2px]" : "text-luxury-black/60 stroke-[1.5px]"}`} 
                />
              )}
              {getBadgeElement(item.badge)}
            </div>
            <span className="text-[8px] font-sans tracking-wider mt-1 font-medium truncate max-w-full uppercase">
              {item.title}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
