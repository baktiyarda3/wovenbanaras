/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { useApp } from "../core/providers/AppContext";
import { motion } from "motion/react";
import { 
  ChevronRight, 
  Sparkles, 
  Star, 
  ArrowUpRight,
  ShieldCheck,
  Award,
  History
} from "lucide-react";

interface MegaMenuProps {
  onClose: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

export const MegaMenu: React.FC<MegaMenuProps> = ({ onClose, onMouseEnter, onMouseLeave }) => {
  const { navigateTo } = useApp();

  const featuredCollections = [
    "New Arrivals",
    "Best Sellers",
    "Bridal Collection",
    "Luxury Collection",
    "Banarasi Silk",
    "Katan Silk",
    "Organza Sarees",
    "Cotton Sarees",
    "Linen Sarees",
    "Tissue Sarees"
  ];

  const shopBy = [
    "Fabric",
    "Weave",
    "Occasion",
    "Price Range",
    "Color Palette",
    "Trending Weaves",
    "Wedding Store",
    "Party Wear",
    "Festive Collection"
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 4 }}
      transition={{ duration: 0.15, ease: "easeOut" }}
      className="w-full bg-white border-t border-b border-luxury-border/60 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.12)] z-[99999] pointer-events-auto"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <div className="w-[min(1600px,96vw)] mx-auto px-6 py-8 grid grid-cols-1 md:grid-cols-[280px_280px_1fr] gap-8 lg:gap-12">
        {/* Column 1: Featured Collections */}
        <div className="flex flex-col">
          <h3 className="text-[10px] font-bold uppercase tracking-[0.25em] text-luxury-gold mb-4 border-b border-luxury-border/30 pb-2.5 flex items-center justify-between">
            <span>Featured Collections</span>
            <Sparkles size={11} className="text-luxury-gold/70" />
          </h3>
          <ul className="flex flex-col space-y-1">
            {featuredCollections.map((item, i) => (
              <li key={i}>
                <button
                  onClick={() => { navigateTo("categories"); onClose(); }}
                  className="group w-full py-2 px-2 -mx-2 rounded hover:bg-luxury-cream/20 text-xs font-sans tracking-wider text-gray-700 hover:text-luxury-gold transition-all duration-200 text-left flex items-center justify-between cursor-pointer"
                >
                  <span className="font-medium uppercase">{item}</span>
                  <ChevronRight size={12} className="opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-luxury-gold" />
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Column 2: Shop By */}
        <div className="flex flex-col">
          <h3 className="text-[10px] font-bold uppercase tracking-[0.25em] text-luxury-gold mb-4 border-b border-luxury-border/30 pb-2.5 flex items-center justify-between">
            <span>Shop By Category</span>
            <Star size={11} className="text-luxury-gold/70" />
          </h3>
          <ul className="flex flex-col space-y-1">
            {shopBy.map((item, i) => (
              <li key={i}>
                <button
                  onClick={() => { navigateTo("categories"); onClose(); }}
                  className="group w-full py-2 px-2 -mx-2 rounded hover:bg-luxury-cream/20 text-xs font-sans tracking-wider text-gray-700 hover:text-luxury-gold transition-all duration-200 text-left flex items-center justify-between cursor-pointer"
                >
                  <span className="font-medium uppercase">{item}</span>
                  <ChevronRight size={12} className="opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-luxury-gold" />
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Column 3: Promotional Showcase Banner */}
        <div className="flex flex-col h-full min-h-[340px]">
          <div className="relative flex-1 rounded-xl overflow-hidden group shadow-md border border-luxury-border/40">
            <img 
              src="https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=1200" 
              alt="Handwoven Banarasi Silk Sarees" 
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-8 text-white">
              <span className="text-[9px] font-bold uppercase tracking-[0.4em] mb-2 text-luxury-gold flex items-center gap-1.5">
                <Award size={12} />
                <span>Signature Edition</span>
              </span>
              <h4 className="text-2xl lg:text-3xl font-serif italic mb-4 leading-snug">
                Timeless Handwoven <br/> Heritage Silk Sarees
              </h4>
              <p className="text-[11px] font-light text-gray-200 mb-5 max-w-sm line-clamp-2">
                Crafted by master artisans in Varanasi using pure gold zari and authentic raw silk weaves.
              </p>
              <button
                onClick={() => { navigateTo("categories"); onClose(); }}
                className="bg-white text-luxury-black text-[10px] font-bold uppercase tracking-[0.2em] px-6 py-3 rounded-full w-fit hover:bg-luxury-gold hover:text-white transition-all transform hover:-translate-y-0.5 flex items-center gap-2 cursor-pointer shadow-lg"
              >
                <span>Explore Masterpieces</span>
                <ArrowUpRight size={13} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
