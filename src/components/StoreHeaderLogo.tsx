/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Image as ImageIcon } from "lucide-react";
import { useApp } from "../core/providers/AppContext";

interface StoreHeaderLogoProps {
  variant?: "desktop" | "tablet" | "mobile";
  className?: string;
  onClick?: () => void;
}

export const StoreHeaderLogo: React.FC<StoreHeaderLogoProps> = ({
  variant = "desktop",
  className = "",
  onClick
}) => {
  const { storeSettingsBranding, storeSettingsGeneral } = useApp();
  const [imgError, setImgError] = useState(false);

  const rawLogoUrl = storeSettingsBranding?.storeLogo || "";
  
  // Reset image error state whenever logo URL changes
  useEffect(() => {
    setImgError(false);
  }, [rawLogoUrl]);

  const rawMode = storeSettingsBranding?.headerDisplayType as string | undefined;
  // Normalize branding modes:
  // "logo" -> Logo Only
  // "logo_name" / "both" / "logo+name" -> Logo + Name
  // "name" / "text" -> Name Only
  const mode: "logo" | "logo_name" | "name" = 
    rawMode === "name" || rawMode === "text" 
      ? "name" 
      : rawMode === "logo_name" || rawMode === "both" || rawMode === "logo+name"
      ? "logo_name"
      : "logo";

  const storeName = storeSettingsGeneral?.storeName || "WOVEN BANARAS";
  const storeTagline = storeSettingsGeneral?.storeTagline || "";

  // Logo height requirements:
  // Desktop: 48px
  // Tablet: 42px
  // Mobile: 36px
  const logoHeightClass = 
    variant === "desktop"
      ? "h-[48px]"
      : variant === "tablet"
      ? "h-[42px]"
      : "h-[36px]";

  const renderLogoImage = () => {
    if (!rawLogoUrl || imgError) {
      return (
        <div 
          className={`flex items-center justify-center bg-gray-100 border border-gray-200 text-gray-400 rounded px-2 ${logoHeightClass} aspect-square shrink-0`}
          title="Logo placeholder"
        >
          <ImageIcon size={variant === "mobile" ? 18 : 22} className="shrink-0" />
        </div>
      );
    }

    return (
      <img
        src={rawLogoUrl}
        alt={storeName}
        loading="eager"
        onError={() => setImgError(true)}
        className={`${logoHeightClass} w-auto object-contain shrink-0`}
        referrerPolicy="no-referrer"
      />
    );
  };

  // 1. Logo Only Mode: Render ONLY logo image or placeholder. No Store Name, no tagline.
  if (mode === "logo") {
    return (
      <div 
        onClick={onClick}
        className={`inline-flex items-center cursor-pointer select-none shrink-0 ${className}`}
      >
        {renderLogoImage()}
      </div>
    );
  }

  // 2. Logo + Name Mode: Render Logo and Store Name side-by-side, optional Tagline.
  if (mode === "logo_name") {
    return (
      <div 
        onClick={onClick}
        className={`inline-flex flex-col items-start cursor-pointer select-none shrink-0 group ${className}`}
      >
        <div className="flex items-center gap-2 sm:gap-2.5">
          {renderLogoImage()}
          <h1 className={`${variant === "mobile" ? "text-base sm:text-lg" : variant === "tablet" ? "text-lg lg:text-xl" : "text-xl xl:text-2xl"} font-serif font-bold text-luxury-black leading-none group-hover:text-luxury-gold transition-colors truncate max-w-full`}>
            {storeName}
          </h1>
        </div>
        {storeTagline && (
          <div className="flex items-center gap-1 sm:gap-1.5 mt-1 overflow-hidden max-w-full">
            <span className="h-[1px] w-2 bg-luxury-gold/50 shrink-0"></span>
            <span className={`${variant === "mobile" ? "text-[8px]" : "text-[9px] xl:text-[10px]"} tracking-[0.18em] text-luxury-gold font-sans font-light uppercase truncate`}>
              {storeTagline}
            </span>
            <span className="h-[1px] w-2 bg-luxury-gold/50 shrink-0"></span>
          </div>
        )}
      </div>
    );
  }

  // 3. Name Only Mode: Do NOT render logo. Display Store Name and optional Tagline.
  return (
    <div 
      onClick={onClick}
      className={`inline-flex flex-col items-start cursor-pointer select-none shrink-0 group ${className}`}
    >
      <h1 className={`${variant === "mobile" ? "text-lg sm:text-xl" : variant === "tablet" ? "text-xl lg:text-2xl" : "text-2xl xl:text-3xl"} font-serif font-bold text-luxury-black leading-none group-hover:text-luxury-gold transition-colors truncate max-w-full`}>
        {storeName}
      </h1>
      {storeTagline && (
        <div className="flex items-center gap-1 sm:gap-1.5 mt-1 overflow-hidden max-w-full">
          <span className="h-[1px] w-2.5 bg-luxury-gold/50 shrink-0"></span>
          <span className={`${variant === "mobile" ? "text-[8.5px]" : "text-[9px] xl:text-[10px]"} tracking-[0.18em] text-luxury-gold font-sans font-light uppercase truncate`}>
            {storeTagline}
          </span>
          <span className="h-[1px] w-2.5 bg-luxury-gold/50 shrink-0"></span>
        </div>
      )}
    </div>
  );
};

export default StoreHeaderLogo;
