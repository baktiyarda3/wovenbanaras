/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { useApp } from "../core/providers/AppContext";
import { ChevronRight, Home } from "lucide-react";
import { motion } from "motion/react";
import { AppRoute } from "../types";

export const Breadcrumbs: React.FC = () => {
  const { currentRoute, selectedProduct, navigateTo, cmsNavigation } = useApp();

  if (!cmsNavigation?.breadcrumbsEnabled) return null;

  // Hide on Home
  if (currentRoute === "home") return null;

  // Generate path segments
  const segments: { label: string; route: AppRoute }[] = [
    { label: "Home", route: "home" }
  ];

  if (currentRoute === "categories") {
    segments.push({ label: "Collections", route: "categories" });
  } else if (currentRoute === "product-details" && selectedProduct) {
    segments.push({ label: "Collections", route: "categories" });
    segments.push({ label: selectedProduct.category, route: "categories" }); // Could refine if we had category-specific routes
    segments.push({ label: selectedProduct.name, route: "product-details" });
  } else if (currentRoute === "cart") {
    segments.push({ label: "Shopping Bag", route: "cart" });
  } else if (currentRoute === "wishlist") {
    segments.push({ label: "Wishlist", route: "wishlist" });
  } else if (currentRoute === "checkout") {
    segments.push({ label: "Checkout", route: "checkout" });
  } else if (currentRoute === "orders") {
    segments.push({ label: "My Orders", route: "orders" });
  } else if (currentRoute === "profile") {
    segments.push({ label: "My Profile", route: "profile" });
  } else if (currentRoute === "search") {
    segments.push({ label: "Search Results", route: "search" });
  } else if (currentRoute === "notifications") {
    segments.push({ label: "Inbox", route: "notifications" });
  } else if (currentRoute === "settings") {
    segments.push({ label: "Preferences", route: "settings" });
  } else if (currentRoute.startsWith("admin")) {
    segments.push({ label: "Admin Hub", route: "admin-dashboard" });
  }

  // Schema Org Breadcrumbs
  const schemaMarkup = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": segments.map((seg, i) => ({
      "@type": "ListItem",
      "position": i + 1,
      "name": seg.label,
      "item": `${window.location.origin}${seg.route === "home" ? "/" : "/" + seg.route}`
    }))
  };

  return (
    <nav 
      aria-label="Breadcrumb"
      className="w-[min(1600px,96vw)] mx-auto px-4 sm:px-6 pt-2 pb-1"
    >
      <script type="application/ld+json">
        {JSON.stringify(schemaMarkup)}
      </script>
      <ol className="flex items-center space-x-2 text-[10px] uppercase tracking-widest font-bold">
        {segments.map((segment, index) => (
          <li key={index} className="flex items-center">
            {index > 0 && (
              <ChevronRight size={12} className="mx-2 text-gray-300" />
            )}
            {index === segments.length - 1 ? (
              <span className="text-luxury-gold truncate max-w-[150px] sm:max-w-none">
                {segment.label}
              </span>
            ) : (
              <button
                onClick={() => navigateTo(segment.route)}
                className="text-gray-400 hover:text-luxury-black transition-colors flex items-center gap-1"
              >
                {index === 0 && <Home size={10} className="mb-0.5" />}
                {segment.label}
              </button>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
};
