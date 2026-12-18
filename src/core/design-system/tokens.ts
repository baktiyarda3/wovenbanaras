/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";

// ==========================================
// 1. COLOR SYSTEM (Material 3 + ZARA Luxury)
// ==========================================
export const COLORS = {
  primary: "#111111",         // Luxury Black
  secondary: "#C8A96A",       // Luxury Gold
  background: "#FFFFFF",      // Pure White
  surface: "#FAFAFA",         // Soft Gray-Cream / MD3 Surface
  error: "#D32F2F",           // Error Red
  success: "#2E7D32",         // Success Green
  warning: "#F9A825",         // Warning Amber
  border: "#E5E5E5",          // Muted Border Gray
  cream: "#FAF9F6",           // Accent warm white
};

// ==========================================
// 2. SPACING SYSTEM (Global Constants)
// ==========================================
export const SPACING = {
  4: "4px",
  8: "8px",
  12: "12px",
  16: "16px",
  20: "20px",
  24: "24px",
  32: "32px",
  40: "40px",
  48: "48px",
  64: "64px",
} as const;

export const SPACING_TAILWIND = {
  4: "space-y-1 gap-1 p-1 m-1 h-1 w-1",
  8: "space-y-2 gap-2 p-2 m-2 h-2 w-2",
  12: "space-y-3 gap-3 p-3 m-3 h-3 w-3",
  16: "space-y-4 gap-4 p-4 m-4 h-4 w-4",
  20: "space-y-5 gap-5 p-5 m-5 h-5 w-5",
  24: "space-y-6 gap-6 p-6 m-6 h-6 w-6",
  32: "space-y-8 gap-8 p-8 m-8 h-8 w-8",
  40: "space-y-10 gap-10 p-10 m-10 h-10 w-10",
  48: "space-y-12 gap-12 p-12 m-12 h-12 w-12",
  64: "space-y-16 gap-16 p-16 m-16 h-16 w-16",
} as const;

// ==========================================
// 3. TYPOGRAPHY SYSTEM (ZARA & Editorial)
// ==========================================
export const TYPOGRAPHY = {
  displayLarge: "font-serif text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[0.25em] uppercase leading-tight",
  displayMedium: "font-serif text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-[0.2em] uppercase leading-snug",
  headline: "font-serif text-lg sm:text-xl lg:text-2xl tracking-[0.18em] uppercase font-medium",
  title: "font-serif text-sm sm:text-base tracking-[0.15em] uppercase font-semibold text-luxury-black",
  body: "font-sans text-xs sm:text-sm text-gray-600 font-light leading-relaxed tracking-normal",
  caption: "font-sans text-[10px] sm:text-xs text-gray-400 font-normal tracking-wide",
  button: "font-sans text-[10px] sm:text-xs font-bold tracking-[0.2em] uppercase",
  label: "font-mono text-[9px] sm:text-[10px] tracking-widest uppercase text-gray-500",
} as const;

// ==========================================
// 4. RESPONSIVE SYSTEM (Helper hooks & breakpoints)
// ==========================================
export const BREAKPOINTS = {
  mobile: 480,
  tablet: 768,
  laptop: 1024,
  desktop: 1280,
  largeDesktop: 1536,
} as const;

export type DeviceType = "mobile" | "tablet" | "laptop" | "desktop" | "largeDesktop";

export const useResponsive = () => {
  const [width, setWidth] = useState(typeof window !== "undefined" ? window.innerWidth : 1200);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleResize = () => {
      setWidth(window.innerWidth);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const isMobile = width < BREAKPOINTS.tablet;
  const isTablet = width >= BREAKPOINTS.tablet && width < BREAKPOINTS.laptop;
  const isLaptop = width >= BREAKPOINTS.laptop && width < BREAKPOINTS.desktop;
  const isDesktop = width >= BREAKPOINTS.desktop && width < BREAKPOINTS.largeDesktop;
  const isLargeDesktop = width >= BREAKPOINTS.largeDesktop;

  let device: DeviceType = "desktop";
  if (isMobile) device = "mobile";
  else if (isTablet) device = "tablet";
  else if (isLaptop) device = "laptop";
  else if (isDesktop) device = "desktop";
  else if (isLargeDesktop) device = "largeDesktop";

  return {
    width,
    device,
    isMobile,
    isTablet,
    isLaptop,
    isDesktop,
    isLargeDesktop,
    // Helper to select value based on breakpoint
    responsiveValue: <T>(values: {
      mobile?: T;
      tablet?: T;
      laptop?: T;
      desktop?: T;
      largeDesktop?: T;
      default: T;
    }): T => {
      if (isMobile && values.mobile !== undefined) return values.mobile;
      if (isTablet && values.tablet !== undefined) return values.tablet;
      if (isLaptop && values.laptop !== undefined) return values.laptop;
      if (isDesktop && values.desktop !== undefined) return values.desktop;
      if (isLargeDesktop && values.largeDesktop !== undefined) return values.largeDesktop;
      return values.default;
    }
  };
};
