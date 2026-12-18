/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Sparkles } from "lucide-react";
import { useApp } from "../core/providers/AppContext";

export const SplashView: React.FC = () => {
  const { storeSettingsGeneral, splashSettings } = useApp();

  // We lock the settings at the moment of the FIRST render (mount)
  // to guarantee that the content never changes or re-renders during its display.
  const [locked] = useState(() => {
    // Attempt to load from context if present, otherwise try to read the instant localStorage cache
    const cachedGeneralStr = typeof window !== "undefined" ? localStorage.getItem("cached_store_settings_general") : null;
    const cachedSplashStr = typeof window !== "undefined" ? localStorage.getItem("cached_splash_settings") : null;
    
    let generalObj = storeSettingsGeneral;
    let splashObj = splashSettings;
    
    if ((!generalObj || !generalObj.storeName) && cachedGeneralStr) {
      try {
        generalObj = JSON.parse(cachedGeneralStr);
      } catch (e) {}
    }
    if ((!splashObj || !splashObj.backgroundColor) && cachedSplashStr) {
      try {
        splashObj = JSON.parse(cachedSplashStr);
      } catch (e) {}
    }

    const storeName = generalObj?.storeName || "WOVEN BANARAS";
    const tagline = generalObj?.storeTagline || "The Pinnacle of Handwoven Luxury";
    const description = generalObj?.storeDescription || "Exquisite handloom sarees crafted for timeless elegance";

    const isCustom = splashObj?.enabled;
    const bgColor = isCustom ? splashObj.backgroundColor : "#111111";
    const bgImg = isCustom ? splashObj.imageUrl : "";
    const logoUrl = isCustom ? splashObj.logoUrl : "";
    const loadingText = isCustom ? splashObj.loadingText : "Synchronizing Cloud Vault";
    const loadingAnimation = isCustom ? splashObj.loadingAnimation : "slide";

    return {
      storeName,
      tagline,
      description,
      bgColor,
      bgImg,
      logoUrl,
      loadingText,
      loadingAnimation
    };
  });

  const {
    storeName,
    tagline,
    description,
    bgColor,
    bgImg,
    logoUrl,
    loadingText,
    loadingAnimation
  } = locked;

  return (
    <div 
      className="fixed inset-0 z-50 flex flex-col items-center justify-center text-white px-4 transition-colors duration-500 overflow-hidden"
      style={{ backgroundColor: bgColor }}
    >
      {/* Background Image if custom */}
      {bgImg && (
        <img
          src={bgImg}
          alt="Splash Background"
          className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
          referrerPolicy="no-referrer"
        />
      )}

      {/* Subtle gold ambient glow background */}
      {!bgImg && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] sm:w-[500px] h-[350px] sm:h-[500px] rounded-full bg-luxury-gold/5 blur-[80px] pointer-events-none"></div>
      )}

      <div className="flex flex-col items-center max-w-md w-full relative z-10 text-center select-none animate-fade-in">
        {/* Animated Icon / Custom Logo */}
        <div className="relative mb-8">
          {logoUrl ? (
            <div className="relative h-20 flex items-center justify-center">
              <img
                src={logoUrl}
                alt="Store Logo"
                className="max-h-20 w-auto object-contain relative z-10"
                referrerPolicy="no-referrer"
              />
            </div>
          ) : (
            <>
              <div className="absolute inset-0 bg-luxury-gold/20 rounded-full blur-md animate-ping"></div>
              <div className="h-16 w-16 border border-luxury-gold/40 flex items-center justify-center rounded-full bg-luxury-black relative">
                <Sparkles size={24} className="text-luxury-gold animate-spin-slow" />
              </div>
            </>
          )}
        </div>

        {/* Brand Name with tracked letters */}
        {!logoUrl ? (
          <>
            <h1 className="text-2xl xs:text-3xl sm:text-5xl font-serif tracking-[0.15em] xs:tracking-[0.25em] sm:tracking-[0.4em] font-bold text-white mb-2 leading-tight break-words max-w-full px-4 animate-tracking-wide">
              {storeName.toUpperCase()}
            </h1>

            <div className="flex items-center gap-3 w-full justify-center mb-6">
              <span className="h-[1px] w-8 bg-luxury-gold/30"></span>
              <span className="text-xs sm:text-sm tracking-[0.4em] text-luxury-gold uppercase font-light">
                {tagline}
              </span>
              <span className="h-[1px] w-8 bg-luxury-gold/30"></span>
            </div>

            <p className="text-[11px] text-gray-500 font-sans tracking-[0.15em] leading-relaxed max-w-[280px]">
              {description.toUpperCase()}
            </p>
          </>
        ) : (
          <>
            <div className="flex items-center gap-3 w-full justify-center mb-4">
              <span className="h-[1px] w-8 bg-luxury-gold/30"></span>
              <span className="text-xs sm:text-sm tracking-[0.4em] text-luxury-gold uppercase font-light">
                {tagline}
              </span>
              <span className="h-[1px] w-8 bg-luxury-gold/30"></span>
            </div>

            <p className="text-[11px] text-gray-500 font-sans tracking-[0.15em] leading-relaxed max-w-[280px]">
              {description.toUpperCase()}
            </p>
          </>
        )}

        {/* Progress Indication */}
        {loadingAnimation === "slide" && (
          <div className="w-48 h-[1px] bg-luxury-gray-dark relative mt-12 overflow-hidden">
            <div className="absolute top-0 left-0 h-full bg-luxury-gold w-1/3 animate-loading-slide"></div>
          </div>
        )}

        {loadingAnimation === "spin" && (
          <div className="mt-12 flex justify-center">
            <div className="h-6 w-6 border-2 border-luxury-gold border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}

        {loadingAnimation === "pulse" && (
          <div className="w-48 h-[2px] bg-luxury-gold/20 relative mt-12 overflow-hidden">
            <div className="w-full h-full bg-luxury-gold animate-pulse"></div>
          </div>
        )}

        {loadingAnimation === "none" && <div className="mt-12"></div>}
        
        {loadingText && (
          <span className="text-[8px] tracking-[0.3em] text-luxury-gold/60 uppercase font-sans font-medium mt-3">
            {loadingText}
          </span>
        )}
      </div>

      {/* Footer copyright within splash */}
      <div className="absolute bottom-8 text-[8px] text-gray-600 tracking-[0.25em] uppercase">
        © 2026 {storeName.toUpperCase()} INC.
      </div>
    </div>
  );
};
