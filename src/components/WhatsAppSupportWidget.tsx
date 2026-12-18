/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { MessageSquare, X, Send, Play, HelpCircle } from "lucide-react";
import { notificationAPI } from "../core/services/apiClient";
import { useApp } from "../core/providers/AppContext";
import { useResponsive } from "../core/design-system/tokens";
import { motion, AnimatePresence } from "motion/react";
import { WhatsAppSupportSettings } from "../admin/settings/WhatsAppSupportView";

const DEFAULT_SUPPORT_SETTINGS: WhatsAppSupportSettings = {
  enabled: true,
  enableFloatingButton: true,
  enableProductPageButton: true,
  enableCheckoutSupport: true,
  enableOrderSupport: true,
  enableMobileOnly: false,
  enableDesktopOnly: false,
  workingHours: {
    enabled: true,
    mon: { open: "09:00", close: "18:00", active: true },
    tue: { open: "09:00", close: "18:00", active: true },
    wed: { open: "09:00", close: "18:00", active: true },
    thu: { open: "09:00", close: "18:00", active: true },
    fri: { open: "09:00", close: "18:00", active: true },
    sat: { open: "10:00", close: "16:00", active: true },
    sun: { open: "10:00", close: "14:00", active: false }
  },
  offlineMode: false,
  offlineMessage: "We are currently offline. Leave us a message and we'll get back to you first thing tomorrow morning! ✨",
  holidayMode: false,
  holidayMessage: "Our weavers and support staff are celebrating holiday festivities today. We will reply to all inquiries on the next business day. 🌸",
  number: "9876543210",
  countryCode: "+91",
  businessName: "Woven Banaras Support",
  agentName: "Aarav Sharma",
  department: "Master Weaver Assistant",
  greetingMessage: "Hello 👋\nWelcome to Woven Banaras.\nHow can we help you today?",
  templates: [],
  buttonColor: "#25D366",
  iconSize: 24,
  animation: "pulse",
  position: "bottom-right",
  marginBottom: 24,
  marginRight: 24,
  clicksToday: 0,
  clicksThisWeek: 0,
  clicksThisMonth: 0,
  totalClicks: 0
};

// Robust Check if support agent is online based on schedule
export const checkOnlineStatus = (settings: WhatsAppSupportSettings): { isOnline: boolean; reason: "active" | "offline" | "holiday" | "closed" } => {
  if (!settings.enabled) return { isOnline: false, reason: "closed" };
  if (settings.offlineMode) return { isOnline: false, reason: "offline" };
  if (settings.holidayMode) return { isOnline: false, reason: "holiday" };
  if (!settings.workingHours.enabled) return { isOnline: true, reason: "active" };

  const now = new Date();
  const dayNames = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;
  const currentDay = dayNames[now.getDay()];
  const schedule = settings.workingHours[currentDay] as { open: string; close: string; active: boolean } | undefined;

  if (!schedule || !schedule.active) return { isOnline: false, reason: "closed" };

  const [openH, openM] = schedule.open.split(":").map(Number);
  const [closeH, closeM] = schedule.close.split(":").map(Number);

  const currentTimeInMinutes = now.getHours() * 60 + now.getMinutes();
  const openTimeInMinutes = openH * 60 + openM;
  const closeTimeInMinutes = closeH * 60 + closeM;

  const isOnline = currentTimeInMinutes >= openTimeInMinutes && currentTimeInMinutes <= closeTimeInMinutes;
  return {
    isOnline,
    reason: isOnline ? "active" : "closed"
  };
};

const trackInteraction = async () => {
  try {
    await notificationAPI.trackWhatsappSupport({ action: "click", page: window.location.pathname });
  } catch (e) {
    console.warn("Analytics write skipped.", e);
  }
};

// Safe helper to build WhatsApp URL with prefilled text replacements
export const getWhatsAppUrl = (
  settings: WhatsAppSupportSettings,
  rawText: string,
  context?: { productName?: string; sku?: string; pincode?: string; orderId?: string; customerName?: string }
): string => {
  let finalMsg = rawText;
  
  if (context) {
    finalMsg = finalMsg
      .replace(/\{\{product_name\}\}/g, context.productName || "Selected Saree")
      .replace(/\{\{sku\}\}/g, context.sku || "N/A")
      .replace(/\{\{pincode\}\}/g, context.pincode || "My Area")
      .replace(/\{\{order_id\}\}/g, context.orderId || "N/A")
      .replace(/\{\{customer_name\}\}/g, context.customerName || "Customer");
  }

  const cleanNum = `${settings.countryCode.replace(/\+/g, "")}${settings.number.replace(/\s+/g, "")}`;
  return `https://wa.me/${cleanNum}?text=${encodeURIComponent(finalMsg)}`;
};

export const WhatsAppSupportWidget: React.FC = () => {
  const { user, selectedProduct } = useApp();
  const { isMobile } = useResponsive();
  const [settings, setSettings] = useState<WhatsAppSupportSettings | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [customMsg, setCustomMsg] = useState("");

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const data = await notificationAPI.getWhatsappSupport();
        if (data) {
          setSettings({ ...DEFAULT_SUPPORT_SETTINGS, ...data });
        } else {
          setSettings(DEFAULT_SUPPORT_SETTINGS);
        }
      } catch (e) {
        setSettings(DEFAULT_SUPPORT_SETTINGS);
      }
    };
    loadSettings();
  }, []);

  if (!settings || !settings.enabled || !settings.enableFloatingButton) return null;

  // Responsive display controls
  if (settings.enableMobileOnly && !isMobile) return null;
  if (settings.enableDesktopOnly && isMobile) return null;

  const { isOnline, reason } = checkOnlineStatus(settings);

  // Determine actual display text
  let bubbleText = settings.greetingMessage;
  if (reason === "offline") {
    bubbleText = settings.offlineMessage;
  } else if (reason === "holiday") {
    bubbleText = settings.holidayMessage;
  } else if (!isOnline) {
    bubbleText = "Namaste! Our support studio is currently closed, but you can leave us a WhatsApp message and we'll reply right as our looms reopen! ✨";
  }

  const handleStartChat = (textToSend: string) => {
    trackInteraction();
    const url = getWhatsAppUrl(settings, textToSend, {
      productName: selectedProduct?.name,
      sku: selectedProduct?.sku,
      customerName: user?.displayName || user?.name
    });
    window.open(url, "_blank", "noopener,noreferrer");
    setIsOpen(false);
  };

  const activeTemplates = (settings.templates || []).filter(t => t.enabled);

  return (
    <div 
      className="fixed z-[99998] font-sans"
      style={{
        bottom: `${settings.marginBottom}px`,
        right: settings.position === "bottom-right" ? `${settings.marginRight}px` : "auto",
        left: settings.position === "bottom-left" ? `${settings.marginRight}px` : "auto"
      }}
    >
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="mb-4 w-80 sm:w-96 bg-white border border-gray-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
          >
            {/* Header Block */}
            <div className="bg-[#075e54] text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center font-bold text-sm text-white border border-white/20 relative">
                  WB
                  <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-[#075e54] ${isOnline ? "bg-emerald-500" : "bg-amber-500"}`} />
                </div>
                <div>
                  <h4 className="text-[12px] font-bold uppercase tracking-widest">{settings.businessName}</h4>
                  <p className="text-[10px] text-emerald-200 uppercase tracking-wider font-light">
                    {isOnline ? settings.department : "Offline - Replying Soon"}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="text-white/70 hover:text-white p-1 rounded-full hover:bg-white/10 transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {/* Chat Flow Window */}
            <div className="bg-[#efeae2] p-4 max-h-[320px] overflow-y-auto space-y-4 flex flex-col justify-start">
              {/* Automated Assistant Bubble */}
              <div className="bg-white text-luxury-black text-xs font-light font-sans rounded-xl p-3 shadow-sm max-w-[85%] self-start leading-relaxed whitespace-pre-line relative">
                <span className="font-bold text-[9px] block text-luxury-gold uppercase tracking-widest mb-1">{settings.agentName}</span>
                {bubbleText}
                <div className="text-[8px] text-right text-gray-400 mt-1 uppercase tracking-wider font-semibold">Support Desk</div>
              </div>

              {/* Quick Query suggestions */}
              {isOnline && activeTemplates.length > 0 && (
                <div className="space-y-1.5 self-stretch">
                  <span className="text-[8px] font-bold text-neutral-400 uppercase tracking-widest block mb-1">Select a Masterpiece Query</span>
                  <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto pr-1">
                    {activeTemplates.map(t => (
                      <button
                        key={t.id}
                        onClick={() => handleStartChat(t.text)}
                        className="bg-white border border-neutral-200 text-left px-3 py-2 text-[10px] font-bold text-neutral-600 hover:text-luxury-black hover:border-luxury-gold hover:bg-luxury-cream/10 rounded-lg shadow-sm transition-all flex items-center justify-between w-full"
                      >
                        <span>{t.label}</span>
                        <Play size={8} className="text-luxury-gold fill-current" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Manual custom message input block */}
            <div className="p-3 bg-white border-t border-gray-100 flex items-center gap-2">
              <input
                type="text"
                value={customMsg}
                onChange={e => setCustomMsg(e.target.value)}
                onKeyDown={e => {
                  if (e.key === "Enter" && customMsg.trim()) {
                    handleStartChat(customMsg);
                    setCustomMsg("");
                  }
                }}
                placeholder="Type your bespoke saree inquiry..."
                className="flex-grow bg-gray-50 border border-gray-200 focus:border-luxury-gold outline-none px-3 py-2 text-xs font-sans rounded-lg"
              />
              <button
                disabled={!customMsg.trim()}
                onClick={() => {
                  handleStartChat(customMsg);
                  setCustomMsg("");
                }}
                className={`p-2 rounded-lg transition-colors ${
                  customMsg.trim() ? "bg-[#25D366] text-white hover:bg-[#1ebe57]" : "bg-gray-100 text-gray-400 cursor-not-allowed"
                }`}
              >
                <Send size={14} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Button Bubble */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`w-14 h-14 rounded-full flex items-center justify-center text-white shadow-2xl hover:scale-105 active:scale-95 cursor-pointer relative border border-white/15 ${
          settings.animation === "pulse" ? "animate-pulse" : settings.animation === "bounce" ? "animate-bounce" : ""
        }`}
        style={{ backgroundColor: settings.buttonColor }}
      >
        <MessageSquare size={settings.iconSize} />
        {isOnline && (
          <span className="absolute top-1 right-1 w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full" />
        )}
      </button>
    </div>
  );
};

// ==========================================
// CONTEXT AWARE COMPONENT: Product Page Button
// ==========================================
export const WhatsAppProductButton: React.FC<{ 
  productName: string; 
  sku: string; 
  price: number; 
}> = ({ productName, sku, price }) => {
  const { user } = useApp();
  const [settings, setSettings] = useState<WhatsAppSupportSettings | null>(null);

  useEffect(() => {
    notificationAPI.getWhatsappSupport()
      .then((data) => { if (data) setSettings({ ...DEFAULT_SUPPORT_SETTINGS, ...data }); })
      .catch(() => {});
  }, []);

  if (!settings || !settings.enabled || !settings.enableProductPageButton) return null;

  const handleInquiry = () => {
    trackInteraction();
    const query = settings.templates.find(t => t.id === "2")?.text || "Hello, I am interested in Saree {{product_name}} (SKU: {{sku}}). Please share details.";
    const url = getWhatsAppUrl(settings, query, {
      productName,
      sku,
      customerName: user?.displayName || user?.name
    });
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <button
      onClick={handleInquiry}
      className="w-full h-14 bg-emerald-50 hover:bg-emerald-100 text-[#075e54] border border-[#25D366]/30 text-xs tracking-[0.2em] font-bold uppercase flex items-center justify-center gap-2.5 transition-all rounded-sm mt-3"
    >
      <MessageSquare size={16} className="text-[#25D366]" />
      INQUIRE ON WHATSAPP
    </button>
  );
};

// ==========================================
// CONTEXT AWARE COMPONENT: Checkout Help Banner
// ==========================================
export const WhatsAppCheckoutSupport: React.FC = () => {
  const [settings, setSettings] = useState<WhatsAppSupportSettings | null>(null);

  useEffect(() => {
    notificationAPI.getWhatsappSupport()
      .then((data) => { if (data) setSettings({ ...DEFAULT_SUPPORT_SETTINGS, ...data }); })
      .catch(() => {});
  }, []);

  if (!settings || !settings.enabled || !settings.enableCheckoutSupport) return null;

  const handleContact = () => {
    trackInteraction();
    const url = getWhatsAppUrl(settings, "Namaste! I am on the checkout page of Woven Banaras and need help completing my order or custom stitching choices. Please assist. ✨");
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="bg-[#efeae2]/40 border border-neutral-200/50 p-4 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-6">
      <div className="flex gap-3">
        <HelpCircle size={18} className="text-luxury-gold flex-shrink-0 mt-0.5" />
        <div>
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-luxury-black">Need Payment or Stitching Help?</h4>
          <p className="text-[10px] text-gray-500 uppercase tracking-wide mt-0.5">Chat live with our master assistant to complete your booking safely.</p>
        </div>
      </div>
      <button
        onClick={handleContact}
        className="bg-[#25D366] text-white hover:bg-[#1ebe57] px-4 py-2 text-[10px] font-bold tracking-widest uppercase rounded flex items-center gap-2 self-start sm:self-center shrink-0 transition-transform hover:scale-102"
      >
        <MessageSquare size={12} /> Contact Weaver
      </button>
    </div>
  );
};

// ==========================================
// CONTEXT AWARE COMPONENT: Order Details Help
// ==========================================
export const WhatsAppOrderSupport: React.FC<{ orderId: string }> = ({ orderId }) => {
  const [settings, setSettings] = useState<WhatsAppSupportSettings | null>(null);

  useEffect(() => {
    notificationAPI.getWhatsappSupport()
      .then((data) => { if (data) setSettings({ ...DEFAULT_SUPPORT_SETTINGS, ...data }); })
      .catch(() => {});
  }, []);

  if (!settings || !settings.enabled || !settings.enableOrderSupport) return null;

  const handleTrackQuery = () => {
    trackInteraction();
    const query = settings.templates.find(t => t.id === "6")?.text || "Hello support, I'd like to get an update on my Order ID {{order_id}}.";
    const url = getWhatsAppUrl(settings, query, { orderId });
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <button
      onClick={handleTrackQuery}
      className="bg-white hover:bg-gray-50 text-[#075e54] border border-gray-200 hover:border-[#25D366]/30 text-[10px] tracking-widest font-bold uppercase py-2.5 px-4 rounded transition-all flex items-center justify-center gap-2 w-full sm:w-auto shadow-sm"
    >
      <MessageSquare size={13} className="text-[#25D366]" />
      Order Help on WhatsApp
    </button>
  );
};
