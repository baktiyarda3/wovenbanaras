/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { motion } from "motion/react";
import { ChevronRight } from "lucide-react";

interface DropdownItem {
  id: string;
  label: string;
  path: string;
  description?: string;
  icon?: React.ReactNode;
}

interface NavigationDropdownProps {
  items: DropdownItem[];
  onItemClick: (path: string) => void;
  title?: string;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

export const NavigationDropdown: React.FC<NavigationDropdownProps> = ({ 
  items, 
  onItemClick,
  title,
  onMouseEnter,
  onMouseLeave
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 4, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 4, scale: 0.99 }}
      transition={{ duration: 0.15, ease: "easeOut" }}
      className="absolute top-full left-0 mt-0 z-[99999] pointer-events-auto"
      style={{ minWidth: "300px" }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <div className="bg-white border border-gray-100 shadow-[0_20px_50px_rgba(0,0,0,0.15)] rounded-xl overflow-hidden flex flex-col max-h-[80vh]">
        {/* Decorative top bar */}
        <div className="h-0.5 w-full bg-luxury-gold" />
        
        <div className="p-4 flex flex-col overflow-y-auto custom-scrollbar">
          {title && (
            <div className="mb-3 pb-2 border-b border-gray-100">
              <span className="text-[10px] tracking-[0.2em] font-bold text-luxury-gold uppercase">
                {title}
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-1">
            {items.map((item) => (
              <button
                key={item.id}
                onClick={() => onItemClick(item.path)}
                className="group/item w-full flex items-center justify-between p-2.5 rounded-lg hover:bg-luxury-cream/20 transition-all duration-200 text-left cursor-pointer min-h-[44px]"
              >
                <div className="flex items-center gap-3">
                  {item.icon && (
                    <div className="text-luxury-black group-hover/item:text-luxury-gold transition-colors">
                      {item.icon}
                    </div>
                  )}
                  <div className="flex flex-col">
                    <span className="text-[11px] font-sans tracking-wider font-medium text-gray-800 group-hover/item:text-luxury-gold transition-colors uppercase leading-relaxed">
                      {item.label}
                    </span>
                    {item.description && (
                      <span className="text-[9px] text-gray-400 font-light mt-0.5 line-clamp-1">
                        {item.description}
                      </span>
                    )}
                  </div>
                </div>
                <ChevronRight 
                  size={12} 
                  className="text-gray-300 group-hover/item:text-luxury-gold group-hover/item:translate-x-1 transition-all" 
                />
              </button>
            ))}
          </div>
        </div>

        {/* Bottom indicator for long lists */}
        <div className="h-0.5 w-full bg-gray-50/50" />
      </div>
    </motion.div>
  );
};
