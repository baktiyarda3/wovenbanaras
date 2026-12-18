/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useApp } from "../../core/providers/AppContext";
import { Sparkles, RefreshCw, Database, Check } from "lucide-react";

export const SettingsView: React.FC = () => {
  const { refreshAllData } = useApp();
  const [currency, setCurrency] = useState("INR");
  const [isLoading, setIsLoading] = useState(false);
  const [synced, setSynced] = useState(false);

  const handleManualSync = async () => {
    setIsLoading(true);
    try {
      await refreshAllData();
      setSynced(true);
      setTimeout(() => setSynced(false), 3000);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full bg-white pb-24 px-4 sm:px-8 min-h-screen animate-fade-in">
      {/* Title */}
      <div className="max-w-7xl mx-auto py-12 border-b border-luxury-border/60 text-center">
        <div className="flex items-center justify-center gap-1.5 mb-2">
          <Sparkles size={11} className="text-luxury-gold" />
          <span className="text-[10px] tracking-[0.35em] text-luxury-gold uppercase font-bold font-sans">
            ATELIER CONFIGURATIONS
          </span>
        </div>
        <h2 className="text-2xl sm:text-4xl font-serif text-luxury-black tracking-[0.2em] font-semibold">
          SYSTEM SETTINGS
        </h2>
      </div>

      <div className="max-w-xl mx-auto mt-12 flex flex-col gap-8 font-sans">
        {/* Currencies preferences */}
        <div>
          <h3 className="text-xs font-serif tracking-[0.25em] text-luxury-black font-bold uppercase mb-4 pb-2 border-b border-luxury-border/40">
            I. PREFERRED CURRENCY
          </h3>
          <div className="flex gap-4">
            {["INR (₹)", "USD ($)", "EUR (€)"].map(curr => {
              const code = curr.split(" ")[0];
              return (
                <button
                  key={code}
                  onClick={() => setCurrency(code)}
                  className={`flex-grow py-3 border text-center text-[10px] tracking-widest font-bold uppercase transition-all cursor-pointer ${
                    currency === code
                      ? "bg-luxury-black text-white border-luxury-black"
                      : "border-luxury-border bg-white text-luxury-black hover:border-luxury-gold hover:text-luxury-gold"
                  }`}
                >
                  {curr}
                </button>
              );
            })}
          </div>
          <p className="text-[10px] text-gray-400 font-light leading-relaxed mt-2.5">
            Saree prices will be displayed in INR (₹) in our database. Conversions are calculated based on daily luxury market index rates.
          </p>
        </div>

        {/* Database Diagnostics */}
        <div>
          <h3 className="text-xs font-serif tracking-[0.25em] text-luxury-black font-bold uppercase mb-4 pb-2 border-b border-luxury-border/40">
            II. DATABASE DIAGNOSTICS
          </h3>
          <div className="bg-luxury-cream/40 p-4 border border-luxury-border rounded flex flex-col gap-4 text-xs font-light text-luxury-black">
            <div className="flex items-start gap-3">
              <Database size={16} className="text-luxury-gold shrink-0 mt-0.5" />
              <div>
                <strong className="text-luxury-black font-semibold block uppercase text-[10px] tracking-wider mb-1">
                  CLOUD STORAGE SYNCHRONIZATION
                </strong>
                <p className="text-gray-500 leading-relaxed">
                  Woven Banaras connects to a live Firestore database in the cloud. Toggle standard synchronizations to clear local caches and fetch direct loom status updates.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 pt-2 border-t border-luxury-border/50">
              <button
                onClick={handleManualSync}
                disabled={isLoading}
                className="py-2.5 px-6 bg-luxury-black hover:bg-luxury-gold text-white text-[9px] tracking-widest font-bold uppercase hover:text-luxury-black transition-colors cursor-pointer flex items-center gap-2 rounded disabled:bg-gray-400"
              >
                <RefreshCw size={11} className={isLoading ? "animate-spin" : ""} />
                <span>{isLoading ? "RE-SYNCING VAULT..." : "FORCE FIREBASE SYNC"}</span>
              </button>

              {synced && (
                <span className="text-[9px] tracking-widest text-green-600 font-bold uppercase flex items-center gap-1">
                  <Check size={12} />
                  <span>VAULT OK</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Studio support details */}
        <div className="border-t border-luxury-border/60 pt-6 text-[10px] text-center text-gray-400 leading-relaxed tracking-wider uppercase">
          WOVEN BANARAS SAREE DIGITAL PORTAL v1.1<br />
          SECURED VIA FIREBASE CLOUD CONSOLE SYSTEM
        </div>
      </div>
    </div>
  );
};
