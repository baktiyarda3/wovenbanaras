/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { X, Plus, Sparkles, Check, ArrowRight, ShieldCheck, CreditCard } from "lucide-react";

interface AddPaymentMethodModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTemplate: (templateId: string, isCustom?: boolean) => void;
  existingGatewayIds: string[];
}

interface TemplateOption {
  id: string;
  name: string;
  category: string;
  description: string;
  badge: string;
  isCustom?: boolean;
}

const PRESET_TEMPLATES: TemplateOption[] = [
  {
    id: "razorpay",
    name: "Razorpay Privilege",
    category: "Cards, UPI & Netbanking",
    description: "India's premier gateway supporting Netbanking, Rupay cards, Wallets, EMI, and automatic settlement.",
    badge: "Recommended India"
  },
  {
    id: "cod",
    name: "Cash on Delivery (COD)",
    category: "Offline Cash",
    description: "Allow patrons to pay in physical currency upon courier delivery of their luxury handloom saree.",
    badge: "High Conversion"
  },
  {
    id: "paypal",
    name: "PayPal Global Premium",
    category: "International Cards",
    description: "Accept international payments in USD, EUR, GBP via PayPal wallets and international credit cards.",
    badge: "Global Choice"
  },
  {
    id: "stripe",
    name: "Stripe Secure Cards",
    category: "Global Credit & Debit",
    description: "Seamless acceptance of Visa, Mastercard, American Express, Apple Pay, and Google Pay.",
    badge: "Global Standard"
  },
  {
    id: "phonepe",
    name: "PhonePe Smart Gateway",
    category: "UPI & Wallets",
    description: "Instant UPI and wallet transactions powered by India's largest merchant payment ecosystem.",
    badge: "Fast Settlement"
  },
  {
    id: "paytm",
    name: "Paytm Business Gateway",
    category: "Wallets & UPI",
    description: "Enable checkout via Paytm Wallet, UPI QR codes, postpaid credit, and Netbanking.",
    badge: "Popular India"
  },
  {
    id: "gpay",
    name: "Google Pay Express",
    category: "UPI Direct",
    description: "One-click biometric authentication checkout for Android and iOS mobile devices.",
    badge: "1-Click Checkout"
  },
  {
    id: "upi",
    name: "UPI Direct QR / VPA",
    category: "Direct Bank to Bank",
    description: "Display your custom BHIM UPI QR code and VPA address for instant zero-fee transfers.",
    badge: "Zero Gateway Fees"
  },
  {
    id: "bank_transfer",
    name: "Bank Wire / RTGS / NEFT",
    category: "Corporate Wire",
    description: "Provide corporate bank routing numbers and IFSC codes for high-value saree purchases.",
    badge: "High Value Orders"
  },
  {
    id: "cash_pickup",
    name: "Boutique Cash Pickup",
    category: "In-Store & Pickup",
    description: "Patrons reserve online and complete payment in cash at the Woven Banaras physical store.",
    badge: "Omnichannel"
  },
  {
    id: "manual_payment",
    name: "Manual Payment Verification",
    category: "Custom Verification",
    description: "Custom offline payment method where admin verifies transaction receipt numbers manually.",
    badge: "Flexible Control"
  },
  {
    id: "custom",
    name: "Other / Custom Gateway",
    category: "Unlimited Custom Method",
    description: "Build a fully customized payment method with bespoke instructions, QR codes, WhatsApp verification, and rules.",
    badge: "Custom Builder",
    isCustom: true
  }
];

export const AddPaymentMethodModal: React.FC<AddPaymentMethodModalProps> = ({
  isOpen,
  onClose,
  onSelectTemplate,
  existingGatewayIds
}) => {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  if (!isOpen) return null;

  const filteredTemplates = PRESET_TEMPLATES.filter(tpl => {
    const matchesSearch = tpl.name.toLowerCase().includes(search.toLowerCase()) ||
                          tpl.description.toLowerCase().includes(search.toLowerCase()) ||
                          tpl.category.toLowerCase().includes(search.toLowerCase());
    const matchesCat = categoryFilter === "all" || tpl.category.toLowerCase().includes(categoryFilter.toLowerCase());
    return matchesSearch && matchesCat;
  });

  return (
    <div className="fixed inset-0 z-[9999] bg-luxury-black/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto animate-fade-in">
      <div className="bg-white border border-luxury-border/80 rounded-xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-slide-up">
        
        {/* Header */}
        <div className="p-5 sm:p-6 bg-luxury-cream/10 border-b border-luxury-border/40 flex items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="text-luxury-gold shrink-0" size={18} />
              <h2 className="text-sm sm:text-base font-serif font-bold tracking-wider text-luxury-black uppercase">
                Add Payment Method
              </h2>
            </div>
            <p className="text-xs text-gray-500 font-sans mt-1">
              Select an official gateway template or create an unlimited custom payment method.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-gray-400 hover:text-luxury-black hover:bg-gray-100 transition-colors cursor-pointer"
            title="Close Dialog"
          >
            <X size={20} />
          </button>
        </div>

        {/* Search & Category Filter Toolbar */}
        <div className="p-4 bg-gray-50/80 border-b border-luxury-border/30 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <input
              type="text"
              placeholder="Search payment templates..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-luxury-border/60 rounded-lg text-xs font-sans focus:outline-none focus:ring-1 focus:ring-luxury-gold bg-white"
            />
            <CreditCard size={15} className="absolute left-3 top-2.5 text-gray-400" />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            {["all", "cards", "upi", "offline", "custom"].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-full text-[10px] font-bold tracking-wider uppercase transition-all whitespace-nowrap cursor-pointer ${
                  categoryFilter === cat
                    ? "bg-luxury-black text-white shadow-xs"
                    : "bg-white border border-gray-200 text-gray-600 hover:border-luxury-gold"
                }`}
              >
                {cat === "all" ? "All Templates" : cat}
              </button>
            ))}
          </div>
        </div>

        {/* Template Cards Grid */}
        <div className="p-6 overflow-y-auto flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4.5 bg-luxury-gray-light/30">
          {filteredTemplates.map((tpl) => {
            const isAlreadyAdded = existingGatewayIds.includes(tpl.id) && !tpl.isCustom;

            return (
              <div
                key={tpl.id}
                onClick={() => onSelectTemplate(tpl.id, tpl.isCustom)}
                className={`group relative bg-white border rounded-xl p-5 transition-all duration-200 flex flex-col justify-between hover:shadow-lg cursor-pointer ${
                  tpl.isCustom 
                    ? "border-luxury-gold bg-gradient-to-br from-luxury-cream/20 via-white to-white ring-1 ring-luxury-gold/30 hover:ring-2 hover:ring-luxury-gold"
                    : isAlreadyAdded
                    ? "border-gray-200 bg-gray-50/80 hover:border-luxury-gold"
                    : "border-luxury-border/60 hover:border-luxury-gold hover:-translate-y-0.5"
                }`}
              >
                <div>
                  {/* Badge & Category */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-[9px] font-sans font-bold tracking-widest text-gray-400 uppercase">
                      {tpl.category}
                    </span>
                    <span className={`text-[8px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                      tpl.isCustom 
                        ? "bg-luxury-gold text-luxury-black font-extrabold shadow-xs" 
                        : isAlreadyAdded
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-gray-100 text-gray-700"
                    }`}>
                      {isAlreadyAdded ? "Configured" : tpl.badge}
                    </span>
                  </div>

                  {/* Title */}
                  <h3 className="text-sm font-serif font-bold text-luxury-black tracking-wide group-hover:text-luxury-gold transition-colors flex items-center justify-between">
                    <span>{tpl.name}</span>
                    <ArrowRight size={14} className="opacity-0 group-hover:opacity-100 transition-opacity text-luxury-gold -mr-1" />
                  </h3>

                  {/* Description */}
                  <p className="text-xs text-gray-500 font-sans leading-relaxed mt-2 line-clamp-3">
                    {tpl.description}
                  </p>
                </div>

                {/* Bottom CTA */}
                <div className="mt-5 pt-3 border-t border-gray-100 flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-luxury-gold flex items-center gap-1 group-hover:underline">
                    {tpl.isCustom ? "Build Custom Gateway" : isAlreadyAdded ? "Edit Configuration" : "Add Gateway"}
                  </span>
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center transition-transform group-hover:scale-110 ${
                    tpl.isCustom ? "bg-luxury-gold text-luxury-black" : "bg-luxury-black text-white"
                  }`}>
                    {isAlreadyAdded ? <Check size={12} /> : <Plus size={12} />}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-4 bg-white border-t border-luxury-border/40 flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-2">
            <ShieldCheck size={14} className="text-emerald-600" />
            <span>All gateway configurations are stored securely with 256-bit encryption in Firestore.</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded text-xs font-bold uppercase tracking-wider text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
          >
            Cancel
          </button>
        </div>

      </div>
    </div>
  );
};
