/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useApp } from "../../../core/providers/AppContext";
import { 
  CreditCard, 
  Plus, 
  History, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  Calendar,
  Gift,
  ChevronRight,
  ArrowRight
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export const GiftCardsTab: React.FC = () => {
  const { customerGiftCards, redeemGiftCard } = useApp();
  const [redeemCode, setRedeemCode] = useState("");
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!redeemCode.trim()) return;

    setIsRedeeming(true);
    setError(null);
    setSuccess(null);

    try {
      await redeemGiftCard(redeemCode);
      setSuccess("Gift card successfully added to your account.");
      setRedeemCode("");
    } catch (err: any) {
      setError(err.message || "Failed to redeem gift card.");
    } finally {
      setIsRedeeming(false);
    }
  };

  const availableCards = customerGiftCards.filter(c => c.status === "active" && (!c.expiryDate || new Date(c.expiryDate) > new Date()));
  const usedCards = customerGiftCards.filter(c => c.status === "used");
  const expiredCards = customerGiftCards.filter(c => c.expiryDate && new Date(c.expiryDate) < new Date() && c.status !== "used");

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <h3 className="text-sm font-serif font-bold tracking-[0.2em] text-luxury-black uppercase mb-1">Gift Card Treasury</h3>
        <p className="text-[10px] text-gray-500 tracking-wider">Redeem, manage and track your Woven Banaras gift vouchers.</p>
      </div>

      {/* Redeem Form */}
      <div className="bg-luxury-cream/10 border border-luxury-border/60 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-luxury-gold/10 rounded-lg">
            <Plus size={16} className="text-luxury-gold" />
          </div>
          <div>
            <h4 className="text-[11px] font-bold tracking-widest uppercase">Redeem New Voucher</h4>
            <p className="text-[9px] text-gray-400 mt-0.5 uppercase tracking-tighter">ENTER YOUR GIFT CARD CODE BELOW</p>
          </div>
        </div>

        <form onSubmit={handleRedeem} className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-grow">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Gift size={14} className="text-gray-400" />
              </div>
              <input
                type="text"
                value={redeemCode}
                onChange={(e) => setRedeemCode(e.target.value)}
                placeholder="WB-XXXX-XXXX"
                className="w-full pl-10 pr-4 py-3 bg-white border border-luxury-border/40 text-[11px] tracking-[0.2em] uppercase focus:border-luxury-gold focus:outline-none transition-all font-sans"
              />
            </div>
            <button
              type="submit"
              disabled={isRedeeming || !redeemCode.trim()}
              className="px-8 py-3 bg-luxury-black text-white text-[10px] font-bold tracking-widest uppercase hover:bg-luxury-gold hover:text-luxury-black transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isRedeeming ? "Verifying..." : "Redeem Now"}
            </button>
          </div>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 text-red-600 rounded-lg text-[10px] font-medium"
              >
                <AlertCircle size={14} />
                <span>{error}</span>
              </motion.div>
            )}
            {success && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-2 p-3 bg-green-50 border border-green-100 text-green-600 rounded-lg text-[10px] font-medium"
              >
                <CheckCircle2 size={14} />
                <span>{success}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </form>
      </div>

      {/* Available Cards */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={14} className="text-luxury-gold" />
            <h4 className="text-[11px] font-bold tracking-widest uppercase">Available Balance</h4>
          </div>
          <span className="text-[10px] font-mono text-gray-400">{availableCards.length} Cards</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {availableCards.length > 0 ? (
            availableCards.map(card => (
              <div 
                key={card.id} 
                className="group relative bg-white border border-luxury-border/40 rounded-xl p-5 hover:border-luxury-gold/50 transition-all shadow-sm hover:shadow-md"
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h5 className="text-[10px] font-bold tracking-widest uppercase mb-1">{card.title}</h5>
                    <p className="text-[9px] text-luxury-gold font-mono tracking-widest">{card.code}</p>
                  </div>
                  <div className="p-1.5 bg-luxury-cream/30 rounded-lg">
                    <Gift size={14} className="text-luxury-gold" />
                  </div>
                </div>

                <div className="flex items-end justify-between">
                  <div>
                    <span className="text-[8px] text-gray-400 uppercase tracking-widest block mb-0.5">Remaining</span>
                    <p className="text-xl font-serif font-bold text-luxury-black">
                      ₹{card.remainingBalance.toLocaleString("en-IN")}
                    </p>
                  </div>
                  {card.expiryDate && (
                    <div className="text-right">
                      <span className="text-[8px] text-gray-400 uppercase tracking-widest block mb-0.5">Expires</span>
                      <p className="text-[9px] font-semibold text-gray-600">
                        {new Date(card.expiryDate).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}
                      </p>
                    </div>
                  )}
                </div>

                {/* Card footer / Action */}
                <div className="mt-4 pt-4 border-t border-luxury-border/20 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-[8px] text-gray-400 uppercase font-bold">
                    <History size={10} />
                    <span>{card.usageHistory?.length || 0} Transactions</span>
                  </div>
                  <button className="text-[9px] text-luxury-gold font-bold tracking-widest uppercase flex items-center gap-1 hover:gap-2 transition-all">
                    Usage History <ArrowRight size={10} />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-full py-12 flex flex-col items-center justify-center text-center bg-gray-50 rounded-xl border border-dashed border-gray-200">
              <Gift size={32} className="text-gray-300 mb-3" />
              <p className="text-[11px] text-gray-400 uppercase tracking-widest">No active gift cards found</p>
              <p className="text-[9px] text-gray-300 mt-1 uppercase">Redeem a code above to get started</p>
            </div>
          )}
        </div>
      </div>

      {/* Secondary Status Tabs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
        {/* Used History */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <History size={14} className="text-gray-400" />
            <h4 className="text-[11px] font-bold tracking-widest uppercase">Used Vouchers</h4>
          </div>
          <div className="space-y-3">
            {usedCards.length > 0 ? (
              usedCards.map(card => (
                <div key={card.id} className="flex items-center justify-between p-3 border border-luxury-border/30 rounded-lg bg-gray-50/50">
                  <div>
                    <p className="text-[10px] font-bold tracking-widest uppercase">{card.title}</p>
                    <p className="text-[8px] font-mono text-gray-400 mt-0.5">{card.code}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-bold text-gray-400 line-through">₹{card.originalAmount}</p>
                    <span className="text-[8px] text-gray-400 uppercase tracking-tighter">FULLY REDEEMED</span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-[10px] text-gray-400 italic">No fully used vouchers yet.</p>
            )}
          </div>
        </div>

        {/* Expired / Void */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Clock size={14} className="text-gray-400" />
            <h4 className="text-[11px] font-bold tracking-widest uppercase">Expired / Void</h4>
          </div>
          <div className="space-y-3">
            {expiredCards.length > 0 ? (
              expiredCards.map(card => (
                <div key={card.id} className="flex items-center justify-between p-3 border border-luxury-border/30 rounded-lg bg-red-50/20">
                  <div>
                    <p className="text-[10px] font-bold tracking-widest uppercase text-gray-500">{card.title}</p>
                    <p className="text-[8px] font-mono text-gray-400 mt-0.5">{card.code}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-bold text-red-300">₹{card.remainingBalance}</p>
                    <span className="text-[8px] text-red-300 uppercase tracking-tighter">EXPIRED</span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-[10px] text-gray-400 italic">No expired vouchers found.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
