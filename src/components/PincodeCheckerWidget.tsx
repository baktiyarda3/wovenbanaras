/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useApp } from "../core/providers/AppContext";
import { pincodeService } from "../core/services/pincodeService";
import { PincodeRule } from "../types";
import { 
  MapPin, 
  CheckCircle2, 
  XCircle, 
  Truck, 
  Zap, 
  Banknote, 
  Bell, 
  RotateCcw, 
  Loader2, 
  ShieldCheck, 
  X,
  Sparkles
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface PincodeCheckerWidgetProps {
  productId?: string;
  productName?: string;
  className?: string;
}

const LAST_PINCODE_KEY = "loom_last_checked_pincode";

export const PincodeCheckerWidget: React.FC<PincodeCheckerWidgetProps> = ({
  productId,
  productName,
  className = ""
}) => {
  const { storeSettingsFeatures, addNotification } = useApp();

  // Master switch check
  const isEnabled = storeSettingsFeatures?.isPincodeCheckerEnabled !== false;

  const [pincode, setPincode] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [checked, setChecked] = useState<boolean>(false);
  const [result, setResult] = useState<{
    available: boolean;
    rule?: PincodeRule;
    city?: string;
    state?: string;
    country?: string;
    message?: string;
  } | null>(null);

  // Notify Me Modal state
  const [showNotifyModal, setShowNotifyModal] = useState<boolean>(false);
  const [notifyName, setNotifyName] = useState<string>("");
  const [notifyEmail, setNotifyEmail] = useState<string>("");
  const [notifyPhone, setNotifyPhone] = useState<string>("");
  const [submittingNotify, setSubmittingNotify] = useState<boolean>(false);
  const [notifySuccess, setNotifySuccess] = useState<boolean>(false);

  // Load last checked pincode on mount
  useEffect(() => {
    try {
      const savedPincode = localStorage.getItem(LAST_PINCODE_KEY);
      if (savedPincode && savedPincode.trim()) {
        setPincode(savedPincode.trim());
        handleCheckPincode(savedPincode.trim(), false);
      }
    } catch (e) {
      console.warn("Could not load last checked pincode:", e);
    }
  }, []);

  const handleCheckPincode = async (codeToCheck?: string, saveToLocal: boolean = true) => {
    const code = (codeToCheck || pincode).trim().toUpperCase();
    if (!code) return;

    setLoading(true);
    try {
      const res = await pincodeService.lookupPincode(code);

      if (saveToLocal) {
        localStorage.setItem(LAST_PINCODE_KEY, code);
      }

      if (res.found && res.rule && res.rule.deliveryAvailable) {
        setResult({
          available: true,
          rule: res.rule,
          city: res.city || res.rule.city,
          state: res.state || res.rule.state,
          country: res.country || res.rule.country
        });
      } else {
        setResult({
          available: false,
          city: res.city,
          state: res.state,
          country: res.country,
          message: "Sorry, Delivery is currently unavailable for this location."
        });
      }
      setChecked(true);
    } catch (err) {
      console.error("Error checking pincode:", err);
      setResult({
        available: false,
        message: "Unable to verify pincode at this moment."
      });
      setChecked(true);
    } finally {
      setLoading(false);
    }
  };

  // Debounced auto-check while typing for 6-digit Indian or 5-digit US pincode
  useEffect(() => {
    const clean = pincode.trim().toUpperCase();
    const isIndian = /^[1-9][0-9]{5}$/.test(clean);
    const isUS = /^\d{5}$/.test(clean);

    if ((isIndian || isUS) && !loading && pincode !== localStorage.getItem(LAST_PINCODE_KEY)) {
      const timer = setTimeout(() => {
        handleCheckPincode(clean, true);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [pincode]);

  const handleResetPincode = () => {
    setPincode("");
    setChecked(false);
    setResult(null);
    try {
      localStorage.removeItem(LAST_PINCODE_KEY);
    } catch (e) {
      console.warn("Error clearing last checked pincode:", e);
    }
  };

  const handleNotifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifyName.trim() || !notifyEmail.trim() || !notifyPhone.trim()) {
      addNotification("Required Fields Missing", "Please enter your name, email, and phone number.", "system");
      return;
    }

    setSubmittingNotify(true);
    try {
      await pincodeService.addDeliveryRequest({
        name: notifyName,
        email: notifyEmail,
        phone: notifyPhone,
        pincode: pincode.trim().toUpperCase(),
        productId,
        productName,
        notes: `Submitted from Product Details page for ${productName || "Selected Item"}`
      });

      setNotifySuccess(true);
      addNotification("Delivery Request Saved", "We will notify you as soon as delivery opens for your area!", "system");
      setTimeout(() => {
        setShowNotifyModal(false);
        setNotifySuccess(false);
        setNotifyName("");
        setNotifyEmail("");
        setNotifyPhone("");
      }, 2500);
    } catch (err) {
      console.error("Error submitting delivery request:", err);
      addNotification("Submission Failed", "Could not submit notification request.", "system");
    } finally {
      setSubmittingNotify(false);
    }
  };

  if (!isEnabled) return null;

  return (
    <div className={`my-6 select-text ${className}`}>
      <div className="rounded-2xl border border-luxury-border/40 bg-white p-5 md:p-6 shadow-sm hover:shadow-md transition-all duration-300 relative overflow-hidden">
        
        {/* Subtle Luxury Watermark / Header */}
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-luxury-black text-luxury-gold flex items-center justify-center font-serif text-xs shadow-sm">
              <MapPin size={14} />
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-[0.2em] text-luxury-black font-serif flex items-center gap-1.5">
                Deliver to your location
              </h4>
              <p className="text-[9px] text-gray-400 uppercase tracking-widest">
                Check delivery dates, COD & express availability
              </p>
            </div>
          </div>
          {checked && result?.available && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 text-[9px] font-bold tracking-wider uppercase border border-emerald-200">
              <CheckCircle2 size={11} className="text-emerald-600" />
              Verified Route
            </span>
          )}
        </div>

        {/* Input & Form Area */}
        <div className="space-y-4">
          {!checked ? (
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                handleCheckPincode();
              }} 
              className="flex items-center gap-2"
            >
              <div className="relative flex-1">
                <input
                  type="text"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="Enter 6-digit Pincode (e.g. 400001)"
                  maxLength={10}
                  className="w-full bg-gray-50/80 border border-gray-200 focus:border-luxury-gold focus:bg-white outline-none py-2.5 px-3.5 text-xs text-luxury-black font-sans tracking-widest placeholder:text-gray-400 rounded-lg transition-all"
                />
                {pincode && (
                  <button
                    type="button"
                    onClick={() => setPincode("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-luxury-black"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
              <button
                type="submit"
                disabled={loading || !pincode.trim()}
                className="px-5 py-2.5 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black text-xs font-bold uppercase tracking-widest transition-all duration-300 rounded-lg shadow-sm disabled:opacity-50 flex items-center justify-center gap-1.5 min-w-[90px] cursor-pointer"
              >
                {loading ? (
                  <Loader2 size={13} className="animate-spin text-luxury-gold" />
                ) : (
                  <>
                    <span>Check</span>
                    <Sparkles size={11} className="text-luxury-gold" />
                  </>
                )}
              </button>
            </form>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="space-y-4"
              >
                {result?.available ? (
                  /* AVAILABLE SERVICE CARD */
                  <div className="space-y-3">
                    <div className="flex items-center justify-between bg-emerald-50/60 border border-emerald-200/80 p-3.5 rounded-xl">
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 size={18} className="text-emerald-600 flex-shrink-0" />
                        <div>
                          <p className="text-xs font-bold text-emerald-950 uppercase tracking-wider">
                            ✓ Delivery Available
                          </p>
                          <p className="text-[10px] text-emerald-800 font-sans tracking-wide">
                            Delivering to {result.city ? `${result.city}, ${result.state || result.country}` : `Pincode ${pincode}`}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleResetPincode}
                        className="text-[10px] font-bold text-luxury-gold hover:text-luxury-black uppercase tracking-widest flex items-center gap-1 hover:underline cursor-pointer"
                      >
                        <RotateCcw size={11} /> Change
                      </button>
                    </div>

                    {/* Features List */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-gray-700 font-sans pt-1">
                      
                      {/* Estimated Delivery */}
                      <div className="flex items-center gap-2.5 bg-gray-50/80 p-2.5 rounded-lg border border-gray-100">
                        <div className="p-1.5 rounded bg-luxury-black/5 text-luxury-black">
                          <Truck size={14} />
                        </div>
                        <div>
                          <span className="block text-[9px] font-bold uppercase tracking-wider text-gray-400">Estimated Delivery</span>
                          <span className="font-semibold text-luxury-black text-xs">
                            {result.rule?.estimatedDays || "2-4 Business Days"}
                          </span>
                        </div>
                      </div>

                      {/* Shipping Fee */}
                      <div className="flex items-center gap-2.5 bg-gray-50/80 p-2.5 rounded-lg border border-gray-100">
                        <div className="p-1.5 rounded bg-luxury-black/5 text-luxury-black">
                          <ShieldCheck size={14} className="text-emerald-600" />
                        </div>
                        <div>
                          <span className="block text-[9px] font-bold uppercase tracking-wider text-gray-400">Shipping Charge</span>
                          <span className="font-semibold text-luxury-black text-xs">
                            {result.rule?.shippingCharge === 0 ? (
                              <span className="text-emerald-700 font-bold uppercase tracking-wider">Free Delivery</span>
                            ) : (
                              `₹${result.rule?.shippingCharge}`
                            )}
                          </span>
                        </div>
                      </div>

                      {/* Express Delivery */}
                      <div className="flex items-center gap-2.5 bg-gray-50/80 p-2.5 rounded-lg border border-gray-100">
                        <div className="p-1.5 rounded bg-luxury-black/5 text-luxury-black">
                          <Zap size={14} className={result.rule?.expressAvailable ? "text-amber-500" : "text-gray-400"} />
                        </div>
                        <div>
                          <span className="block text-[9px] font-bold uppercase tracking-wider text-gray-400">Express Delivery</span>
                          <span className={`font-semibold text-xs ${result.rule?.expressAvailable ? "text-emerald-700 font-bold" : "text-gray-400"}`}>
                            {result.rule?.expressAvailable ? "Express Available" : "Standard Speed"}
                          </span>
                        </div>
                      </div>

                      {/* Cash on Delivery */}
                      <div className="flex items-center gap-2.5 bg-gray-50/80 p-2.5 rounded-lg border border-gray-100">
                        <div className="p-1.5 rounded bg-luxury-black/5 text-luxury-black">
                          <Banknote size={14} className={result.rule?.codAvailable ? "text-emerald-600" : "text-gray-400"} />
                        </div>
                        <div>
                          <span className="block text-[9px] font-bold uppercase tracking-wider text-gray-400">Pay on Delivery</span>
                          <span className={`font-semibold text-xs ${result.rule?.codAvailable ? "text-emerald-700 font-bold" : "text-gray-500"}`}>
                            {result.rule?.codAvailable ? "Cash on Delivery Available" : "Prepaid Only"}
                          </span>
                        </div>
                      </div>

                    </div>

                    {result.rule?.freeShippingAbove && result.rule.freeShippingAbove > 0 && (
                      <div className="mt-2 text-[10px] text-gray-500 tracking-wider uppercase bg-amber-50/60 border border-amber-200/60 px-3 py-1.5 rounded-lg flex items-center justify-between">
                        <span>Free Shipping Above: <strong className="text-luxury-black">₹{result.rule.freeShippingAbove}</strong></span>
                        <span className="text-luxury-gold font-bold">Complimentary Packaging</span>
                      </div>
                    )}
                  </div>
                ) : (
                  /* UNAVAILABLE SERVICE CARD */
                  <div className="bg-red-50/60 border border-red-200/80 p-4 rounded-xl space-y-3">
                    <div className="flex items-start gap-3">
                      <XCircle size={20} className="text-red-500 flex-shrink-0 mt-0.5" />
                      <div>
                        <h5 className="text-xs font-bold text-red-950 uppercase tracking-wider">
                          Sorry, Delivery is currently unavailable for this location.
                        </h5>
                        <p className="text-[10px] text-red-800 font-sans mt-0.5">
                          Pincode: <strong>{pincode}</strong> is outside our active delivery courier range at this time.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-red-100">
                      <button
                        type="button"
                        onClick={handleResetPincode}
                        className="text-[10px] font-bold text-gray-600 hover:text-luxury-black uppercase tracking-widest flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw size={11} /> Try another pincode
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowNotifyModal(true)}
                        className="px-4 py-2 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black text-[10px] font-bold uppercase tracking-widest rounded-lg shadow-sm transition-all duration-300 flex items-center gap-1.5 cursor-pointer"
                      >
                        <Bell size={12} className="text-luxury-gold" />
                        <span>Notify Me</span>
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </div>

      {/* NOTIFY ME MODAL */}
      <AnimatePresence>
        {showNotifyModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-luxury-gold/40 max-w-md w-full rounded-2xl p-6 shadow-2xl relative overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setShowNotifyModal(false)}
                className="absolute right-4 top-4 text-gray-400 hover:text-luxury-black transition-colors"
              >
                <X size={18} />
              </button>

              <div className="flex items-center gap-3 mb-4 border-b border-gray-100 pb-3">
                <div className="p-2.5 bg-luxury-black text-luxury-gold rounded-xl">
                  <Bell size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-serif font-bold uppercase tracking-widest text-luxury-black">
                    Request Delivery Expansion
                  </h3>
                  <p className="text-[10px] text-gray-500 uppercase tracking-wider">
                    Pincode: <strong className="text-luxury-black">{pincode}</strong>
                  </p>
                </div>
              </div>

              {notifySuccess ? (
                <div className="py-8 text-center space-y-3">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 size={24} />
                  </div>
                  <h4 className="text-sm font-serif font-bold text-luxury-black uppercase tracking-wider">
                    Notification Request Logged
                  </h4>
                  <p className="text-xs text-gray-500 max-w-xs mx-auto">
                    Thank you! Our concierge logistics team has registered pincode <strong>{pincode}</strong> and will alert you via SMS/Email as soon as route coverage expands.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleNotifySubmit} className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={notifyName}
                      onChange={e => setNotifyName(e.target.value)}
                      placeholder="e.g. Radhika Sharma"
                      className="w-full bg-gray-50 border border-gray-200 focus:border-luxury-gold outline-none p-2.5 text-xs text-luxury-black rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                      Email Address <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      value={notifyEmail}
                      onChange={e => setNotifyEmail(e.target.value)}
                      placeholder="e.g. radhika@example.com"
                      className="w-full bg-gray-50 border border-gray-200 focus:border-luxury-gold outline-none p-2.5 text-xs text-luxury-black rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                      Phone Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      value={notifyPhone}
                      onChange={e => setNotifyPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full bg-gray-50 border border-gray-200 focus:border-luxury-gold outline-none p-2.5 text-xs text-luxury-black rounded-lg"
                    />
                  </div>

                  <div className="pt-2 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowNotifyModal(false)}
                      className="px-4 py-2 border border-gray-200 text-gray-600 hover:bg-gray-100 text-xs font-bold uppercase tracking-wider rounded-lg transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submittingNotify}
                      className="px-5 py-2 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black text-xs font-bold uppercase tracking-widest rounded-lg shadow-sm transition-all duration-300 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      {submittingNotify ? (
                        <>
                          <Loader2 size={13} className="animate-spin" />
                          Submitting...
                        </>
                      ) : (
                        "Submit Request"
                      )}
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
