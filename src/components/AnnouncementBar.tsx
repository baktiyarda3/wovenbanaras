/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { useApp } from "../core/providers/AppContext";
import { Sparkles } from "lucide-react";

export const AnnouncementBar: React.FC = () => {
  const { announcement } = useApp();

  if (!announcement || !announcement.isActive) return null;

  return (
    <div className="w-full bg-luxury-black text-white py-2 px-4 border-b border-luxury-gray-dark flex items-center justify-center relative overflow-hidden text-center">
      <div className="animate-pulse absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-luxury-gray-dark/30 via-transparent to-transparent pointer-events-none"></div>
      <div className="flex items-center justify-center gap-2 text-[10px] sm:text-xs font-sans tracking-[0.25em] font-light z-10">
        <Sparkles size={11} className="text-luxury-gold animate-spin-slow" />
        <span>{announcement.text}</span>
        <Sparkles size={11} className="text-luxury-gold animate-spin-slow" />
      </div>
    </div>
  );
};
