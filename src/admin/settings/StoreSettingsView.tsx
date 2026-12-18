/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useApp } from "../../core/providers/AppContext";
import { 
  Store, 
  Palette, 
  Globe, 
  ToggleLeft, 
  Mail, 
  Bell, 
  ShieldAlert, 
  Shield,
  Save, 
  Loader2, 
  CheckCircle, 
  AlertTriangle,
  HelpCircle,
  Truck,
  CreditCard,
  Database,
  MapPin,
  MessageSquare,
  BarChart3,
  Link,
  Image
} from "lucide-react";
import { AdminShippingView } from "../shipping/AdminShippingView";
import { AdminDeliveryView } from "../delivery/AdminDeliveryView";
import { PaymentGatewayView } from "./PaymentGatewayView";
import { AdminBackupRestoreView } from "./BackupRestoreView";
import { AdminAuthSettingsView } from "./AdminAuthSettingsView";
import { WhatsAppSupportView } from "./WhatsAppSupportView";
import { 
  StoreSettingsGeneral, 
  StoreSettingsBranding, 
  StoreSettingsLocalization, 
  StoreSettingsStatus, 
  StoreSettingsEmail, 
  StoreSettingsNotifications, 
  StoreSettingsSecurity,
  StoreSettingsFeatures,
  StoreSettingsAnalytics,
  StoreSettingsIntegrations,
  StoreSettingsMedia
} from "../../types";

type SettingsTab = 
  | "general" 
  | "features"
  | "delivery"
  | "branding" 
  | "localization" 
  | "status" 
  | "email" 
  | "notifications" 
  | "security"
  | "analytics"
  | "integrations"
  | "media"
  | "authentication"
  | "shipping"
  | "payment"
  | "backup"
  | "support_whatsapp";

export const StoreSettingsView: React.FC = () => {
  const {
    storeSettingsGeneral,
    storeSettingsFeatures,
    storeSettingsBranding,
    storeSettingsLocalization,
    storeSettingsStatus,
    storeSettingsEmail,
    storeSettingsNotifications,
    storeSettingsSecurity,
    storeSettingsAnalytics,
    storeSettingsIntegrations,
    storeSettingsMedia,

    updateStoreSettingsGeneral,
    updateStoreSettingsFeatures,
    updateStoreSettingsBranding,
    updateStoreSettingsLocalization,
    updateStoreSettingsStatus,
    updateStoreSettingsEmail,
    updateStoreSettingsNotifications,
    updateStoreSettingsSecurity,
    updateStoreSettingsAnalytics,
    updateStoreSettingsIntegrations,
    updateStoreSettingsMedia,
    updateStoreSettingsSection,
    addNotification
  } = useApp();

  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  // ==========================================
  // STATE DEFINITIONS & INITIALIZATION
  // ==========================================
  
  // 1. General
  const [general, setGeneral] = useState<StoreSettingsGeneral>(storeSettingsGeneral);
  // 1.5 Features
  const [features, setFeatures] = useState<StoreSettingsFeatures>(storeSettingsFeatures);
  // 2. Branding
  const [branding, setBranding] = useState<StoreSettingsBranding>(storeSettingsBranding);
  // 3. Localization
  const [localization, setLocalization] = useState<StoreSettingsLocalization>(storeSettingsLocalization);
  // 4. Status
  const [status, setStatus] = useState<StoreSettingsStatus>(storeSettingsStatus);
  // 6. Email
  const [emailSettings, setEmailSettings] = useState<StoreSettingsEmail>(storeSettingsEmail);
  // 7. Notifications
  const [notifications, setNotifications] = useState<StoreSettingsNotifications>(storeSettingsNotifications);
  // 8. Security
  const [security, setSecurity] = useState<StoreSettingsSecurity>(storeSettingsSecurity);
  // 13. Analytics
  const [analytics, setAnalytics] = useState<StoreSettingsAnalytics>(storeSettingsAnalytics);
  // 14. Integrations
  const [integrations, setIntegrations] = useState<StoreSettingsIntegrations>(storeSettingsIntegrations);
  // 16. Media
  const [media, setMedia] = useState<StoreSettingsMedia>(storeSettingsMedia);

  // Sync state with Context when real-time updates come in
  useEffect(() => { setGeneral(storeSettingsGeneral); }, [storeSettingsGeneral]);
  useEffect(() => { setFeatures(storeSettingsFeatures); }, [storeSettingsFeatures]);
  useEffect(() => { setBranding(storeSettingsBranding); }, [storeSettingsBranding]);
  useEffect(() => { setLocalization(storeSettingsLocalization); }, [storeSettingsLocalization]);
  useEffect(() => { setStatus(storeSettingsStatus); }, [storeSettingsStatus]);
  useEffect(() => { setEmailSettings(storeSettingsEmail); }, [storeSettingsEmail]);
  useEffect(() => { setNotifications(storeSettingsNotifications); }, [storeSettingsNotifications]);
  useEffect(() => { setSecurity(storeSettingsSecurity); }, [storeSettingsSecurity]);
  useEffect(() => { setAnalytics(storeSettingsAnalytics); }, [storeSettingsAnalytics]);
  useEffect(() => { setIntegrations(storeSettingsIntegrations); }, [storeSettingsIntegrations]);
  useEffect(() => { setMedia(storeSettingsMedia); }, [storeSettingsMedia]);

  // ==========================================
  // FORM VALIDATIONS
  // ==========================================
  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const validatePhone = (phone: string) => {
    // Allows optional +, spaces, hyphens, parentheses, and at least 7 digits
    return /^\+?[\d\s\-()]{7,20}$/.test(phone);
  };

  const validateUrl = (url: string) => {
    if (!url) return true;
    try {
      const parsed = new URL(url);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch (_) {
      return false;
    }
  };

  const validateSection = (tab: string): boolean => {
    setError("");

    if (tab === "general") {
      if (!general.storeName.trim()) {
        setError("Store Name is required under General settings.");
        return false;
      }
      if (!validateEmail(general.businessEmail)) {
        setError("Please input a valid Business Email.");
        return false;
      }
      if (!validateEmail(general.supportEmail)) {
        setError("Please input a valid Support Email under General settings.");
        return false;
      }
      if (!validatePhone(general.phoneNumber)) {
        setError("Please input a valid Phone Number under General settings.");
        return false;
      }
      if (general.whatsappNumber && !validatePhone(general.whatsappNumber)) {
        setError("Please input a valid WhatsApp Number under General settings.");
        return false;
      }
      if (general.websiteUrl && !validateUrl(general.websiteUrl)) {
        setError("Please input a valid absolute Website URL (e.g. https://...) under General settings.");
        return false;
      }
    }

    if (tab === "branding") {
      const currentMode = branding.headerDisplayType || "logo";
      if (currentMode === "logo" || currentMode === "logo_name" || currentMode === "both") {
        if (!branding.storeLogo || !branding.storeLogo.trim() || !validateUrl(branding.storeLogo.trim())) {
          setError("A valid logo URL (starting with http:// or https://) is required for Store Logo.");
          return false;
        }
      }
      if (branding.favicon && branding.favicon.trim() && !validateUrl(branding.favicon.trim())) {
        setError("A valid URL starting with http:// or https:// is required for Favicon.");
        return false;
      }
    }

    if (tab === "localization") {
      if (!localization.currency.trim()) {
        setError("Currency is required under Localization.");
        return false;
      }
      if (!localization.currencySymbol.trim()) {
        setError("Currency Symbol is required under Localization.");
        return false;
      }
    }

    if (tab === "email") {
      if (!validateEmail(emailSettings.supportEmail)) {
        setError("Please input a valid Support Email under Email settings.");
        return false;
      }
      if (!validateEmail(emailSettings.salesEmail)) {
        setError("Please input a valid Sales Email under Email settings.");
        return false;
      }
      if (!validateEmail(emailSettings.orderEmail)) {
        setError("Please input a valid Order Transactional Email.");
        return false;
      }
      if (!validateEmail(emailSettings.replyToEmail)) {
        setError("Please input a valid Reply-To Alias Email.");
        return false;
      }
    }

    if (tab === "security") {
      if (security.sessionTimeout < 1 || security.sessionTimeout > 1440) {
        setError("Session timeout must be between 1 and 1440 minutes.");
        return false;
      }
      if (security.maxLoginAttempts < 1 || security.maxLoginAttempts > 20) {
        setError("Max login attempts must be between 1 and 20.");
        return false;
      }
    }

    return true;
  };

  // ==========================================
  // SAVE TRANSACTION HANDLER
  // ==========================================
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateSection(activeTab)) return;

    setSaving(true);
    setSuccess(false);
    setError("");

    try {
      if (activeTab === "general") {
        await updateStoreSettingsGeneral(general);
      } else if (activeTab === "features") {
        await updateStoreSettingsFeatures(features);
      } else if (activeTab === "branding") {
        await updateStoreSettingsBranding(branding);
      } else if (activeTab === "localization") {
        await updateStoreSettingsLocalization(localization);
      } else if (activeTab === "status") {
        await updateStoreSettingsStatus(status);
      } else if (activeTab === "email") {
        await updateStoreSettingsEmail(emailSettings);
      } else if (activeTab === "notifications") {
        await updateStoreSettingsNotifications(notifications);
      } else if (activeTab === "security") {
        await updateStoreSettingsSecurity(security);
      } else if (activeTab === "analytics") {
        await updateStoreSettingsAnalytics(analytics);
      } else if (activeTab === "integrations") {
        await updateStoreSettingsIntegrations(integrations);
      } else if (activeTab === "media") {
        await updateStoreSettingsMedia(media);
      } else {
        await updateStoreSettingsSection(activeTab, {});
      }

      setSuccess(true);
      // The individual save functions inside AppContext already trigger exactly one toast notification.
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred while saving store configurations.");
      addNotification("Save Settings Failed", err.message || "Failed to commit store settings.", "system");
    } finally {
      setSaving(false);
    }
  };

  // Helper component for tooltips
  const Tooltip: React.FC<{ text: string }> = ({ text }) => (
    <div className="group relative inline-block ml-1 cursor-help text-gray-400 hover:text-luxury-gold transition-colors">
      <HelpCircle size={13} className="inline" />
      <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 w-56 -translate-x-1/2 rounded bg-black p-2 text-[10px] leading-relaxed text-white opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100 font-sans tracking-wide">
        {text}
      </div>
    </div>
  );

  return (
    <div className="flex-1 flex flex-col h-full bg-luxury-gray-light overflow-hidden select-text">
      
      {/* Header Bar */}
      <div className="border-b border-gray-200 bg-white px-4 md:px-8 py-4 md:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm z-10 flex-shrink-0">
        <div>
          <h1 className="text-base md:text-xl font-serif text-luxury-black tracking-widest flex items-center gap-2 uppercase">
            <Store size={20} className="text-luxury-gold flex-shrink-0" />
            Store Settings
          </h1>
          <p className="text-[10px] md:text-[11px] text-gray-500 font-sans uppercase tracking-[0.15em] mt-1">
            Production-grade configuration suite synchronized in real-time with your digital storefront
          </p>
        </div>

        {!["shipping", "payment", "backup"].includes(activeTab) && (
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center justify-center gap-2 px-6 py-2.5 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black text-xs uppercase tracking-widest transition-all duration-300 shadow-md font-sans font-medium disabled:opacity-50 cursor-pointer w-full sm:w-auto"
          >
            {saving ? (
              <>
                <Loader2 size={13} className="animate-spin" />
                Saving Settings...
              </>
            ) : (
              <>
                <Save size={13} />
                Save Config
              </>
            )}
          </button>
        )}
      </div>

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Navigation Sidebar */}
        <div className="w-full lg:w-64 border-b lg:border-b-0 lg:border-r border-gray-200 bg-white flex flex-row lg:flex-col gap-3 lg:gap-2 p-2 lg:p-4 overflow-x-auto lg:overflow-y-auto flex-shrink-0 scrollbar-none scroll-smooth items-center lg:items-stretch justify-start">
          <p className="hidden lg:block text-[10px] text-gray-400 font-serif tracking-widest uppercase mb-2 px-2">Settings Sections</p>
          
          <button
            type="button"
            onClick={() => setActiveTab("general")}
            className={`flex items-center gap-2 lg:gap-3 px-3 py-2 lg:py-2.5 text-[10px] lg:text-xs tracking-wider uppercase font-sans transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
              activeTab === "general"
                ? "bg-luxury-black text-white font-medium border-b-2 lg:border-b-0 lg:border-l-2 border-luxury-gold"
                : "text-gray-600 hover:bg-luxury-gray-light hover:text-luxury-black"
            }`}
          >
            <Store size={14} className="flex-shrink-0" />
            General
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("features")}
            className={`flex items-center gap-2 lg:gap-3 px-3 py-2 lg:py-2.5 text-[10px] lg:text-xs tracking-wider uppercase font-sans transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
              activeTab === "features"
                ? "bg-luxury-black text-white font-medium border-b-2 lg:border-b-0 lg:border-l-2 border-luxury-gold"
                : "text-gray-600 hover:bg-luxury-gray-light hover:text-luxury-black"
            }`}
          >
            <Database size={14} className="flex-shrink-0" />
            Feature Management
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("branding")}
            className={`flex items-center gap-2 lg:gap-3 px-3 py-2 lg:py-2.5 text-[10px] lg:text-xs tracking-wider uppercase font-sans transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
              activeTab === "branding"
                ? "bg-luxury-black text-white font-medium border-b-2 lg:border-b-0 lg:border-l-2 border-luxury-gold"
                : "text-gray-600 hover:bg-luxury-gray-light hover:text-luxury-black"
            }`}
          >
            <Palette size={14} className="flex-shrink-0" />
            Branding
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("localization")}
            className={`flex items-center gap-2 lg:gap-3 px-3 py-2 lg:py-2.5 text-[10px] lg:text-xs tracking-wider uppercase font-sans transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
              activeTab === "localization"
                ? "bg-luxury-black text-white font-medium border-b-2 lg:border-b-0 lg:border-l-2 border-luxury-gold"
                : "text-gray-600 hover:bg-luxury-gray-light hover:text-luxury-black"
            }`}
          >
            <Globe size={14} className="flex-shrink-0" />
            Localization
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("status")}
            className={`flex items-center gap-2 lg:gap-3 px-3 py-2 lg:py-2.5 text-[10px] lg:text-xs tracking-wider uppercase font-sans transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
              activeTab === "status"
                ? "bg-luxury-black text-white font-medium border-b-2 lg:border-b-0 lg:border-l-2 border-luxury-gold"
                : "text-gray-600 hover:bg-luxury-gray-light hover:text-luxury-black"
            }`}
          >
            <ToggleLeft size={14} className="flex-shrink-0" />
            Store Status
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("email")}
            className={`flex items-center gap-2 lg:gap-3 px-3 py-2 lg:py-2.5 text-[10px] lg:text-xs tracking-wider uppercase font-sans transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
              activeTab === "email"
                ? "bg-luxury-black text-white font-medium border-b-2 lg:border-b-0 lg:border-l-2 border-luxury-gold"
                : "text-gray-600 hover:bg-luxury-gray-light hover:text-luxury-black"
            }`}
          >
            <Mail size={14} className="flex-shrink-0" />
            Email Settings
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("notifications")}
            className={`flex items-center gap-2 lg:gap-3 px-3 py-2 lg:py-2.5 text-[10px] lg:text-xs tracking-wider uppercase font-sans transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
              activeTab === "notifications"
                ? "bg-luxury-black text-white font-medium border-b-2 lg:border-b-0 lg:border-l-2 border-luxury-gold"
                : "text-gray-600 hover:bg-luxury-gray-light hover:text-luxury-black"
            }`}
          >
            <Bell size={14} className="flex-shrink-0" />
            Notifications
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("security")}
            className={`flex items-center gap-2 lg:gap-3 px-3 py-2 lg:py-2.5 text-[10px] lg:text-xs tracking-wider uppercase font-sans transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
              activeTab === "security"
                ? "bg-luxury-black text-white font-medium border-b-2 lg:border-b-0 lg:border-l-2 border-luxury-gold"
                : "text-gray-600 hover:bg-luxury-gray-light hover:text-luxury-black"
            }`}
          >
            <ShieldAlert size={14} className="flex-shrink-0" />
            Security
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("analytics")}
            className={`flex items-center gap-2 lg:gap-3 px-3 py-2 lg:py-2.5 text-[10px] lg:text-xs tracking-wider uppercase font-sans transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
              activeTab === "analytics"
                ? "bg-luxury-black text-white font-medium border-b-2 lg:border-b-0 lg:border-l-2 border-luxury-gold"
                : "text-gray-600 hover:bg-luxury-gray-light hover:text-luxury-black"
            }`}
          >
            <BarChart3 size={14} className="flex-shrink-0" />
            Analytics
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("integrations")}
            className={`flex items-center gap-2 lg:gap-3 px-3 py-2 lg:py-2.5 text-[10px] lg:text-xs tracking-wider uppercase font-sans transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
              activeTab === "integrations"
                ? "bg-luxury-black text-white font-medium border-b-2 lg:border-b-0 lg:border-l-2 border-luxury-gold"
                : "text-gray-600 hover:bg-luxury-gray-light hover:text-luxury-black"
            }`}
          >
            <Link size={14} className="flex-shrink-0" />
            Integrations
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("media")}
            className={`flex items-center gap-2 lg:gap-3 px-3 py-2 lg:py-2.5 text-[10px] lg:text-xs tracking-wider uppercase font-sans transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
              activeTab === "media"
                ? "bg-luxury-black text-white font-medium border-b-2 lg:border-b-0 lg:border-l-2 border-luxury-gold"
                : "text-gray-600 hover:bg-luxury-gray-light hover:text-luxury-black"
            }`}
          >
            <Image size={14} className="flex-shrink-0" />
            Media
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("authentication")}
            className={`flex items-center gap-2 lg:gap-3 px-3 py-2 lg:py-2.5 text-[10px] lg:text-xs tracking-wider uppercase font-sans transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
              activeTab === "authentication"
                ? "bg-luxury-black text-white font-medium border-b-2 lg:border-b-0 lg:border-l-2 border-luxury-gold"
                : "text-gray-600 hover:bg-luxury-gray-light hover:text-luxury-black"
            }`}
          >
            <Shield size={14} className="flex-shrink-0" />
            Authentication
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("delivery")}
            className={`flex items-center gap-2 lg:gap-3 px-3 py-2 lg:py-2.5 text-[10px] lg:text-xs tracking-wider uppercase font-sans transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
              activeTab === "delivery"
                ? "bg-luxury-black text-white font-medium border-b-2 lg:border-b-0 lg:border-l-2 border-luxury-gold"
                : "text-gray-600 hover:bg-luxury-gray-light hover:text-luxury-black"
            }`}
          >
            <MapPin size={14} className="flex-shrink-0" />
            Delivery Management
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("shipping")}
            className={`flex items-center gap-2 lg:gap-3 px-3 py-2 lg:py-2.5 text-[10px] lg:text-xs tracking-wider uppercase font-sans transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
              activeTab === "shipping"
                ? "bg-luxury-black text-white font-medium border-b-2 lg:border-b-0 lg:border-l-2 border-luxury-gold"
                : "text-gray-600 hover:bg-luxury-gray-light hover:text-luxury-black"
            }`}
          >
            <Truck size={14} className="flex-shrink-0" />
            Shipping
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("payment")}
            className={`flex items-center gap-2 lg:gap-3 px-3 py-2 lg:py-2.5 text-[10px] lg:text-xs tracking-wider uppercase font-sans transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
              activeTab === "payment"
                ? "bg-luxury-black text-white font-medium border-b-2 lg:border-b-0 lg:border-l-2 border-luxury-gold"
                : "text-gray-600 hover:bg-luxury-gray-light hover:text-luxury-black"
            }`}
          >
            <CreditCard size={14} className="flex-shrink-0" />
            Payment
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("backup")}
            className={`flex items-center gap-2 lg:gap-3 px-3 py-2 lg:py-2.5 text-[10px] lg:text-xs tracking-wider uppercase font-sans transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
              activeTab === "backup"
                ? "bg-luxury-black text-white font-medium border-b-2 lg:border-b-0 lg:border-l-2 border-luxury-gold"
                : "text-gray-600 hover:bg-luxury-gray-light hover:text-luxury-black"
            }`}
          >
            <Database size={14} className="flex-shrink-0" />
            Backup
          </button>

          {/* Customer Support Category */}
          <div className="hidden lg:block h-[1px] bg-gray-200 lg:my-2 lg:w-full flex-shrink-0 lg:self-stretch" />
          <div className="hidden lg:block px-3 py-1 text-[10px] tracking-widest text-neutral-400 uppercase font-bold flex-shrink-0 lg:self-start whitespace-nowrap">
            Customer Support
          </div>

          <button
            type="button"
            onClick={() => setActiveTab("support_whatsapp")}
            className={`flex items-center gap-2 lg:gap-3 px-3 py-2 lg:py-2.5 text-[10px] lg:text-xs tracking-wider uppercase font-sans transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
              activeTab === "support_whatsapp"
                ? "bg-luxury-black text-white font-medium border-b-2 lg:border-b-0 lg:border-l-2 border-[#25D366]"
                : "text-gray-600 hover:bg-luxury-gray-light hover:text-luxury-black"
            }`}
          >
            <MessageSquare size={14} className="flex-shrink-0 text-[#25D366]" />
            WhatsApp Support
          </button>
        </div>

        {/* Content Panel */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Success / Error banners */}
          {success && (
            <div className="bg-emerald-50 border-b border-emerald-200 px-4 md:px-8 py-3 text-emerald-800 text-xs font-sans tracking-wide flex items-center gap-2 flex-shrink-0 animate-fade-in">
              <CheckCircle size={14} className="text-emerald-600" />
              Settings saved successfully and synchronized with Firestore!
            </div>
          )}

          {error && (
            <div className="bg-red-50 border-b border-red-200 px-4 md:px-8 py-3 text-red-800 text-xs font-sans tracking-wide flex items-center gap-2 flex-shrink-0 animate-fade-in">
              <AlertTriangle size={14} className="text-red-600" />
              {error}
            </div>
          )}

          <div className="flex-grow p-4 md:p-8 overflow-y-auto bg-gray-50/50">
            <form onSubmit={handleSave} className="max-w-4xl mx-auto space-y-6">

              {/* SECTION 1.5: FEATURES */}
              {activeTab === "features" && (
                <div className="bg-white border border-gray-200 shadow-sm p-6 space-y-6">
                  <h2 className="text-sm font-serif tracking-widest text-luxury-black uppercase border-b pb-3 mb-4">
                    Feature Ecosystem Management
                  </h2>
                  
                  <div className="space-y-6">
                    <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-100 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${features.isGiftCardsEnabled ? 'bg-green-100 text-green-600' : 'bg-gray-200 text-gray-400'}`}>
                          <CreditCard size={18} />
                        </div>
                        <div>
                          <p className="text-[11px] font-bold tracking-widest uppercase text-luxury-black">Enable Gift Cards</p>
                          <p className="text-[9px] text-gray-500 uppercase tracking-tighter mt-0.5">Control customer-facing gift card redemption and checkout usage.</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFeatures({ ...features, isGiftCardsEnabled: !features.isGiftCardsEnabled })}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                          features.isGiftCardsEnabled ? "bg-luxury-black" : "bg-gray-300"
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            features.isGiftCardsEnabled ? "translate-x-6" : "translate-x-1"
                          }`}
                        />
                      </button>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-100 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${features.isLoyaltyEnabled ? 'bg-green-100 text-green-600' : 'bg-gray-200 text-gray-400'}`}>
                          <CheckCircle size={18} />
                        </div>
                        <div>
                          <p className="text-[11px] font-bold tracking-widest uppercase text-luxury-black">Loyalty Program</p>
                          <p className="text-[9px] text-gray-500 uppercase tracking-tighter mt-0.5">Activate points-based reward system and customer wallet credits.</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFeatures({ ...features, isLoyaltyEnabled: !features.isLoyaltyEnabled })}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                          features.isLoyaltyEnabled ? "bg-luxury-black" : "bg-gray-300"
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            features.isLoyaltyEnabled ? "translate-x-6" : "translate-x-1"
                          }`}
                        />
                      </button>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-100 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${features.isReviewsEnabled ? 'bg-green-100 text-green-600' : 'bg-gray-200 text-gray-400'}`}>
                          <Globe size={18} />
                        </div>
                        <div>
                          <p className="text-[11px] font-bold tracking-widest uppercase text-luxury-black">Product Reviews</p>
                          <p className="text-[9px] text-gray-500 uppercase tracking-tighter mt-0.5">Allow verified purchasers to leave feedback and ratings.</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFeatures({ ...features, isReviewsEnabled: !features.isReviewsEnabled })}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                          features.isReviewsEnabled ? "bg-luxury-black" : "bg-gray-300"
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            features.isReviewsEnabled ? "translate-x-6" : "translate-x-1"
                          }`}
                        />
                      </button>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-100 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${features.isPincodeCheckerEnabled !== false ? 'bg-green-100 text-green-600' : 'bg-gray-200 text-gray-400'}`}>
                          <MapPin size={18} />
                        </div>
                        <div>
                          <p className="text-[11px] font-bold tracking-widest uppercase text-luxury-black">Enable Pincode Checker</p>
                          <p className="text-[9px] text-gray-500 uppercase tracking-tighter mt-0.5">Show delivery checker on product pages for pincode verification and COD availability.</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFeatures({ ...features, isPincodeCheckerEnabled: features.isPincodeCheckerEnabled === false })}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                          features.isPincodeCheckerEnabled !== false ? "bg-luxury-black" : "bg-gray-300"
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            features.isPincodeCheckerEnabled !== false ? "translate-x-6" : "translate-x-1"
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION 1: GENERAL */}
              {activeTab === "general" && (
                <div className="bg-white border border-gray-200 shadow-sm p-6 space-y-5">
                  <h2 className="text-sm font-serif tracking-widest text-luxury-black uppercase border-b pb-3 mb-4">
                    General Store Parameters
                  </h2>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Store Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={general.storeName}
                        onChange={e => setGeneral({ ...general, storeName: e.target.value })}
                        required
                        placeholder="e.g. Woven Banaras"
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans uppercase tracking-wider"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Store Tagline
                      </label>
                      <input
                        type="text"
                        value={general.storeTagline}
                        onChange={e => setGeneral({ ...general, storeTagline: e.target.value })}
                        placeholder="e.g. Royal Handloom Elegance"
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans uppercase tracking-wider"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                      Store Description
                    </label>
                    <textarea
                      value={general.storeDescription}
                      onChange={e => setGeneral({ ...general, storeDescription: e.target.value })}
                      rows={3}
                      placeholder="Enter premium store intro description..."
                      className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wide"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Business Email <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="email"
                        value={general.businessEmail}
                        onChange={e => setGeneral({ ...general, businessEmail: e.target.value })}
                        required
                        placeholder="corporate@wovenbanaras.com"
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wider"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Support Email <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="email"
                        value={general.supportEmail}
                        onChange={e => setGeneral({ ...general, supportEmail: e.target.value })}
                        required
                        placeholder="support@wovenbanaras.com"
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wider"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Phone Number <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={general.phoneNumber}
                        onChange={e => setGeneral({ ...general, phoneNumber: e.target.value })}
                        required
                        placeholder="+91 98765 43210"
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wider"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        WhatsApp Number
                      </label>
                      <input
                        type="text"
                        value={general.whatsappNumber}
                        onChange={e => setGeneral({ ...general, whatsappNumber: e.target.value })}
                        placeholder="+91 98765 43210"
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wider"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5 md:col-span-2">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Website URL
                      </label>
                      <input
                        type="url"
                        value={general.websiteUrl}
                        onChange={e => setGeneral({ ...general, websiteUrl: e.target.value })}
                        placeholder="https://www.wovenbanaras.com"
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wider"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Business Showroom Address
                      </label>
                      <textarea
                        value={general.businessAddress}
                        onChange={e => setGeneral({ ...general, businessAddress: e.target.value })}
                        rows={2}
                        placeholder="Showroom physical coordinates..."
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wide"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Business Hours
                      </label>
                      <textarea
                        value={general.businessHours}
                        onChange={e => setGeneral({ ...general, businessHours: e.target.value })}
                        rows={2}
                        placeholder="Mon - Sat: 10:00 AM - 08:00 PM"
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wide"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION 2: BRANDING */}
              {activeTab === "branding" && (
                <div className="bg-white border border-gray-200 shadow-sm p-6 space-y-5">
                  <h2 className="text-sm font-serif tracking-widest text-luxury-black uppercase border-b pb-3 mb-4">
                    Digital Branding Assets
                  </h2>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Header Branding Display
                      </label>
                      <select
                        value={
                          branding.headerDisplayType === "both" || branding.headerDisplayType === "logo_name" 
                            ? "logo_name" 
                            : branding.headerDisplayType === "text" || branding.headerDisplayType === "name" 
                            ? "name" 
                            : "logo"
                        }
                        onChange={e => setBranding({ ...branding, headerDisplayType: e.target.value as any })}
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans uppercase tracking-wider"
                      >
                        <option value="logo" className="text-black bg-white">Logo Only (Display ONLY Logo Image)</option>
                        <option value="logo_name" className="text-black bg-white">Logo + Name (Display Logo & Store Name)</option>
                        <option value="name" className="text-black bg-white">Name Only (Display Store Name Text Only)</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Store Logo URL <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="url"
                        value={branding.storeLogo}
                        onChange={e => setBranding({ ...branding, storeLogo: e.target.value })}
                        required
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wide"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Mobile App Logo URL
                      </label>
                      <input
                        type="url"
                        value={branding.mobileLogo}
                        onChange={e => setBranding({ ...branding, mobileLogo: e.target.value })}
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wide"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Admin Portal Logo URL
                      </label>
                      <input
                        type="url"
                        value={branding.adminLogo}
                        onChange={e => setBranding({ ...branding, adminLogo: e.target.value })}
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wide"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Favicon URL <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="url"
                        value={branding.favicon}
                        onChange={e => setBranding({ ...branding, favicon: e.target.value })}
                        required
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wide"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Splash Screen Logo URL
                      </label>
                      <input
                        type="url"
                        value={branding.splashLogo}
                        onChange={e => setBranding({ ...branding, splashLogo: e.target.value })}
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wide"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        App Icon URL
                      </label>
                      <input
                        type="url"
                        value={branding.appIcon}
                        onChange={e => setBranding({ ...branding, appIcon: e.target.value })}
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wide"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5 md:col-span-2">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Default Placeholder Image URL
                      </label>
                      <input
                        type="url"
                        value={branding.defaultPlaceholderImage}
                        onChange={e => setBranding({ ...branding, defaultPlaceholderImage: e.target.value })}
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wide"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Browser Title
                      </label>
                      <input
                        type="text"
                        value={branding.browserTitle}
                        onChange={e => setBranding({ ...branding, browserTitle: e.target.value })}
                        placeholder="e.g. Woven Banaras Saree | Finest Handloom Artistry"
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans uppercase tracking-wider font-semibold"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Browser SEO Description
                      </label>
                      <input
                        type="text"
                        value={branding.browserDescription}
                        onChange={e => setBranding({ ...branding, browserDescription: e.target.value })}
                        placeholder="Meta description for search engine listings..."
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wide"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION 3: LOCALIZATION */}
              {activeTab === "localization" && (
                <div className="bg-white border border-gray-200 shadow-sm p-6 space-y-5">
                  <h2 className="text-sm font-serif tracking-widest text-luxury-black uppercase border-b pb-3 mb-4">
                    Store Regional Defaults
                  </h2>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Default Country
                      </label>
                      <input
                        type="text"
                        value={localization.country}
                        onChange={e => setLocalization({ ...localization, country: e.target.value })}
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans uppercase tracking-wider"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Default State
                      </label>
                      <input
                        type="text"
                        value={localization.state}
                        onChange={e => setLocalization({ ...localization, state: e.target.value })}
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans uppercase tracking-wider"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Default City
                      </label>
                      <input
                        type="text"
                        value={localization.city}
                        onChange={e => setLocalization({ ...localization, city: e.target.value })}
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans uppercase tracking-wider"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Store Base Language
                      </label>
                      <select
                        value={localization.language}
                        onChange={e => setLocalization({ ...localization, language: e.target.value })}
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans uppercase tracking-wider"
                      >
                        <option value="English">English</option>
                        <option value="Hindi">Hindi</option>
                        <option value="French">French</option>
                        <option value="Spanish">Spanish</option>
                        <option value="German">German</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Base Currency Code <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={localization.currency}
                        onChange={e => setLocalization({ ...localization, currency: e.target.value })}
                        required
                        placeholder="INR, USD, EUR"
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans uppercase tracking-wider font-semibold"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Currency Symbol <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={localization.currencySymbol}
                        onChange={e => setLocalization({ ...localization, currencySymbol: e.target.value })}
                        required
                        placeholder="₹, $, €"
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wider"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5 md:col-span-2">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Operational Time Zone
                      </label>
                      <input
                        type="text"
                        value={localization.timeZone}
                        onChange={e => setLocalization({ ...localization, timeZone: e.target.value })}
                        placeholder="e.g. Asia/Kolkata (GMT+5:30)"
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wide"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Preferred Date Format
                      </label>
                      <select
                        value={localization.dateFormat}
                        onChange={e => setLocalization({ ...localization, dateFormat: e.target.value })}
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans uppercase tracking-wider"
                      >
                        <option value="DD/MM/YYYY">DD/MM/YYYY (e.g. 15/07/2026)</option>
                        <option value="MM/DD/YYYY">MM/DD/YYYY (e.g. 07/15/2026)</option>
                        <option value="YYYY-MM-DD">YYYY-MM-DD (e.g. 2026-07-15)</option>
                        <option value="DD MMM YYYY">DD MMM YYYY (e.g. 15 Jul 2026)</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Preferred Time Format
                      </label>
                      <select
                        value={localization.timeFormat}
                        onChange={e => setLocalization({ ...localization, timeFormat: e.target.value })}
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans uppercase tracking-wider"
                      >
                        <option value="12-hour (hh:mm AM/PM)">12-hour (hh:mm AM/PM)</option>
                        <option value="24-hour (HH:mm)">24-hour (HH:mm)</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Weight Unit
                      </label>
                      <input
                        type="text"
                        value={localization.weightUnit}
                        onChange={e => setLocalization({ ...localization, weightUnit: e.target.value })}
                        placeholder="kg, g, lbs"
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans uppercase tracking-wider"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Dimension Unit
                      </label>
                      <input
                        type="text"
                        value={localization.dimensionUnit}
                        onChange={e => setLocalization({ ...localization, dimensionUnit: e.target.value })}
                        placeholder="cm, m, inches"
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans uppercase tracking-wider"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION 4: STORE STATUS */}
              {activeTab === "status" && (
                <div className="bg-white border border-gray-200 shadow-sm p-6 space-y-5">
                  <h2 className="text-sm font-serif tracking-widest text-luxury-black uppercase border-b pb-3 mb-4">
                    Showroom Operational Status
                  </h2>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-b pb-5">
                    {/* Store Open / Closed */}
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-bold">
                          Store Access status
                        </span>
                        <Tooltip text="If disabled, customers will see a 'Store Closed' or offline message on catalog pages." />
                      </div>
                      <button
                        type="button"
                        onClick={() => setStatus({ ...status, storeOpen: !status.storeOpen })}
                        className={`py-2 px-4 text-xs font-sans font-medium uppercase tracking-widest border transition-all cursor-pointer ${
                          status.storeOpen 
                            ? "bg-emerald-500 text-white border-emerald-500 shadow-sm" 
                            : "bg-gray-100 text-gray-500 border-gray-300"
                        }`}
                      >
                        {status.storeOpen ? "STORE IS OPEN" : "STORE IS CLOSED"}
                      </button>
                    </div>

                    {/* Maintenance Mode */}
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-bold">
                          Maintenance Mode
                        </span>
                        <Tooltip text="When active, covers the entire storefront under a premium maintenance screen for non-admin users." />
                      </div>
                      <button
                        type="button"
                        onClick={() => setStatus({ ...status, maintenanceMode: !status.maintenanceMode })}
                        className={`py-2 px-4 text-xs font-sans font-medium uppercase tracking-widest border transition-all cursor-pointer ${
                          status.maintenanceMode 
                            ? "bg-amber-500 text-white border-amber-500 shadow-sm" 
                            : "bg-gray-100 text-gray-500 border-gray-300"
                        }`}
                      >
                        {status.maintenanceMode ? "MAINTENANCE ACTIVE" : "MAINTENANCE INACTIVE"}
                      </button>
                    </div>

                    {/* Coming Soon Mode */}
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-bold">
                          Coming Soon Mode
                        </span>
                        <Tooltip text="Overrides the storefront to show a majestic Coming Soon landing module." />
                      </div>
                      <button
                        type="button"
                        onClick={() => setStatus({ ...status, comingSoonMode: !status.comingSoonMode })}
                        className={`py-2 px-4 text-xs font-sans font-medium uppercase tracking-widest border transition-all cursor-pointer ${
                          status.comingSoonMode 
                            ? "bg-purple-600 text-white border-purple-600 shadow-sm" 
                            : "bg-gray-100 text-gray-500 border-gray-300"
                        }`}
                      >
                        {status.comingSoonMode ? "COMING SOON ACTIVE" : "COMING SOON INACTIVE"}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-xs font-serif uppercase tracking-widest text-luxury-gold">Maintenance & Coming Soon Display details</h3>
                    
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Maintenance Broadcast Message
                      </label>
                      <textarea
                        value={status.maintenanceMessage}
                        onChange={e => setStatus({ ...status, maintenanceMessage: e.target.value })}
                        rows={3}
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wide"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                          Coming Soon Headline
                        </label>
                        <input
                          type="text"
                          value={status.comingSoonTitle}
                          onChange={e => setStatus({ ...status, comingSoonTitle: e.target.value })}
                          className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans uppercase tracking-wider"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                          Coming Soon Description
                        </label>
                        <input
                          type="text"
                          value={status.comingSoonDescription}
                          onChange={e => setStatus({ ...status, comingSoonDescription: e.target.value })}
                          className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wide"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION 6: EMAIL SETTINGS */}
              {activeTab === "email" && (
                <div className="bg-white border border-gray-200 shadow-sm p-6 space-y-5">
                  <h2 className="text-sm font-serif tracking-widest text-luxury-black uppercase border-b pb-3 mb-4">
                    Transactional & Support Mailboxes
                  </h2>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Customer Support Inbox <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="email"
                        value={emailSettings.supportEmail}
                        onChange={e => setEmailSettings({ ...emailSettings, supportEmail: e.target.value })}
                        required
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wider"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Sales Operations Inbox <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="email"
                        value={emailSettings.salesEmail}
                        onChange={e => setEmailSettings({ ...emailSettings, salesEmail: e.target.value })}
                        required
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wider"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Order Transactions Dispatch <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="email"
                        value={emailSettings.orderEmail}
                        onChange={e => setEmailSettings({ ...emailSettings, orderEmail: e.target.value })}
                        required
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wider"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Newsletter Broadcast Sender
                      </label>
                      <input
                        type="email"
                        value={emailSettings.newsletterEmail}
                        onChange={e => setEmailSettings({ ...emailSettings, newsletterEmail: e.target.value })}
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wider"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5 md:col-span-2">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-medium">
                        Reply-To Address Alias <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="email"
                        value={emailSettings.replyToEmail}
                        onChange={e => setEmailSettings({ ...emailSettings, replyToEmail: e.target.value })}
                        required
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wider"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION 7: NOTIFICATIONS */}
              {activeTab === "notifications" && (
                <div className="bg-white border border-gray-200 shadow-sm p-6 space-y-5">
                  <h2 className="text-sm font-serif tracking-widest text-luxury-black uppercase border-b pb-3 mb-4">
                    Notification & Broadcast preferences
                  </h2>

                  <div className="space-y-4">
                    {/* Enable Email Notifications */}
                    <div className="flex items-center justify-between p-3 bg-gray-50 border border-gray-100">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs uppercase tracking-wider text-luxury-black font-semibold font-sans">
                          Global Email Broadcasts
                        </span>
                        <span className="text-[10px] text-gray-400 font-sans">
                          Toggle all administrative/automated client communication dispatches
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setNotifications({ ...notifications, enableEmailNotifications: !notifications.enableEmailNotifications })}
                        className={`w-12 h-6 flex items-center rounded-full p-1 transition-all duration-300 cursor-pointer ${
                          notifications.enableEmailNotifications ? "bg-luxury-gold justify-end" : "bg-gray-300 justify-start"
                        }`}
                      >
                        <span className="bg-white w-4 h-4 rounded-full shadow-md" />
                      </button>
                    </div>

                    {/* Enable Order Notifications */}
                    <div className="flex items-center justify-between p-3 bg-gray-50 border border-gray-100">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs uppercase tracking-wider text-luxury-black font-semibold font-sans">
                          Order Dispatch Dispatches
                        </span>
                        <span className="text-[10px] text-gray-400 font-sans">
                          Send dynamic real-time email triggers to patrons on checkout, shipping, and delivery
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setNotifications({ ...notifications, enableOrderNotifications: !notifications.enableOrderNotifications })}
                        className={`w-12 h-6 flex items-center rounded-full p-1 transition-all duration-300 cursor-pointer ${
                          notifications.enableOrderNotifications ? "bg-luxury-gold justify-end" : "bg-gray-300 justify-start"
                        }`}
                      >
                        <span className="bg-white w-4 h-4 rounded-full shadow-md" />
                      </button>
                    </div>

                    {/* Enable Customer Notifications */}
                    <div className="flex items-center justify-between p-3 bg-gray-50 border border-gray-100">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs uppercase tracking-wider text-luxury-black font-semibold font-sans">
                          Customer Engagement Alerts
                        </span>
                        <span className="text-[10px] text-gray-400 font-sans">
                          Trigger automated welcome, password restoration, and profile security change warnings
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setNotifications({ ...notifications, enableCustomerNotifications: !notifications.enableCustomerNotifications })}
                        className={`w-12 h-6 flex items-center rounded-full p-1 transition-all duration-300 cursor-pointer ${
                          notifications.enableCustomerNotifications ? "bg-luxury-gold justify-end" : "bg-gray-300 justify-start"
                        }`}
                      >
                        <span className="bg-white w-4 h-4 rounded-full shadow-md" />
                      </button>
                    </div>

                    {/* Enable Newsletter Signups */}
                    <div className="flex items-center justify-between p-3 bg-gray-50 border border-gray-100">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs uppercase tracking-wider text-luxury-black font-semibold font-sans">
                          Allow newsletter subscriptions
                        </span>
                        <span className="text-[10px] text-gray-400 font-sans">
                          Allow visitors to enroll in the Woven Banaras Privilege Club newsletter from the footer block
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setNotifications({ ...notifications, enableNewsletter: !notifications.enableNewsletter })}
                        className={`w-12 h-6 flex items-center rounded-full p-1 transition-all duration-300 cursor-pointer ${
                          notifications.enableNewsletter ? "bg-luxury-gold justify-end" : "bg-gray-300 justify-start"
                        }`}
                      >
                        <span className="bg-white w-4 h-4 rounded-full shadow-md" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION 8: SECURITY */}
              {activeTab === "security" && (
                <div className="bg-white border border-gray-200 shadow-sm p-6 space-y-5">
                  <h2 className="text-sm font-serif tracking-widest text-luxury-black uppercase border-b pb-3 mb-4">
                    Security Protocols & Activity Logs
                  </h2>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-bold">
                          Admin Session Timeout (Minutes)
                        </label>
                        <Tooltip text="Forces inactive admin sessions to terminate after this period." />
                      </div>
                      <input
                        type="number"
                        min={1}
                        max={1440}
                        value={security.sessionTimeout}
                        onChange={e => setSecurity({ ...security, sessionTimeout: parseInt(e.target.value) || 30 })}
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wide"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-bold">
                          Max Login Failures Allowed
                        </label>
                        <Tooltip text="Temporarily blocks authentication attempts from an IP if failure threshold is reached." />
                      </div>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={security.maxLoginAttempts}
                        onChange={e => setSecurity({ ...security, maxLoginAttempts: parseInt(e.target.value) || 5 })}
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wide"
                      />
                    </div>
                  </div>

                  <div className="space-y-4 pt-3">
                    <h3 className="text-xs font-serif uppercase tracking-widest text-luxury-gold">Administrative Safeguards</h3>

                    {/* Auto Logout */}
                    <div className="flex items-center justify-between p-3 bg-gray-50 border border-gray-100">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs uppercase tracking-wider text-luxury-black font-semibold font-sans">
                          Enforce Auto-Logout
                        </span>
                        <span className="text-[10px] text-gray-400 font-sans">
                          Terminate admin authorization tokens immediately upon closing browser tab or browser crash
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSecurity({ ...security, autoLogout: !security.autoLogout })}
                        className={`w-12 h-6 flex items-center rounded-full p-1 transition-all duration-300 cursor-pointer ${
                          security.autoLogout ? "bg-luxury-gold justify-end" : "bg-gray-300 justify-start"
                        }`}
                      >
                        <span className="bg-white w-4 h-4 rounded-full shadow-md" />
                      </button>
                    </div>

                    {/* Admin Activity Log */}
                    <div className="flex items-center justify-between p-3 bg-gray-50 border border-gray-100">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs uppercase tracking-wider text-luxury-black font-semibold font-sans">
                          Write Administrative Activity logs
                        </span>
                        <span className="text-[10px] text-gray-400 font-sans">
                          Keep strict tamper-proof audit records in Firestore for every catalog modification, configuration change, and shipment status update
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSecurity({ ...security, adminActivityLog: !security.adminActivityLog })}
                        className={`w-12 h-6 flex items-center rounded-full p-1 transition-all duration-300 cursor-pointer ${
                          security.adminActivityLog ? "bg-luxury-gold justify-end" : "bg-gray-300 justify-start"
                        }`}
                      >
                        <span className="bg-white w-4 h-4 rounded-full shadow-md" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION: ANALYTICS */}
              {activeTab === "analytics" && (
                <div className="bg-white border border-gray-200 shadow-sm p-6 space-y-5">
                  <h2 className="text-sm font-serif tracking-widest text-luxury-black uppercase border-b pb-3 mb-4">
                    Analytics & Tracking
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-bold">Google Analytics ID</label>
                      <input
                        type="text"
                        placeholder="G-XXXXXXXXXX"
                        value={analytics.googleAnalyticsId}
                        onChange={e => setAnalytics({ ...analytics, googleAnalyticsId: e.target.value })}
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wide"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-bold">Facebook Pixel ID</label>
                      <input
                        type="text"
                        placeholder="1234567890"
                        value={analytics.facebookPixelId}
                        onChange={e => setAnalytics({ ...analytics, facebookPixelId: e.target.value })}
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wide"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION: INTEGRATIONS */}
              {activeTab === "integrations" && (
                <div className="bg-white border border-gray-200 shadow-sm p-6 space-y-5">
                  <h2 className="text-sm font-serif tracking-widest text-luxury-black uppercase border-b pb-3 mb-4">
                    External Integrations
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-bold">WhatsApp Support API Key</label>
                      <input
                        type="text"
                        value={integrations.whatsappApiKey}
                        onChange={e => setIntegrations({ ...integrations, whatsappApiKey: e.target.value })}
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wide"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-500 font-sans font-bold">Shiprocket Token</label>
                      <input
                        type="password"
                        value={integrations.shiprocketToken}
                        onChange={e => setIntegrations({ ...integrations, shiprocketToken: e.target.value })}
                        className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wide"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION: MEDIA */}
              {activeTab === "media" && (
                <div className="bg-white border border-gray-200 shadow-sm p-6 space-y-5">
                  <h2 className="text-sm font-serif tracking-widest text-luxury-black uppercase border-b pb-3 mb-4">
                    Media & Asset Storage
                  </h2>
                  <div className="flex items-center justify-between p-3 bg-gray-50 border border-gray-100">
                    <span className="text-xs uppercase tracking-wider text-luxury-black font-semibold font-sans">Enable WebP Image Compression</span>
                    <button
                      type="button"
                      onClick={() => setMedia({ ...media, enableWebpCompression: !media.enableWebpCompression })}
                      className={`w-12 h-6 flex items-center rounded-full p-1 transition-all duration-300 cursor-pointer ${
                        media.enableWebpCompression ? "bg-luxury-gold justify-end" : "bg-gray-300 justify-start"
                      }`}
                    >
                      <span className="bg-white w-4 h-4 rounded-full shadow-md" />
                    </button>
                  </div>
                </div>
              )}

            </form>
            {activeTab === "delivery" && <AdminDeliveryView />}
            {activeTab === "shipping" && <AdminShippingView />}
            {activeTab === "authentication" && <AdminAuthSettingsView />}
            {activeTab === "payment" && <PaymentGatewayView />}
            {activeTab === "backup" && <AdminBackupRestoreView />}
            {activeTab === "support_whatsapp" && <WhatsAppSupportView />}
          </div>
        </div>
      </div>
    </div>
  );
};
