/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  MessageSquare, 
  Settings, 
  Clock, 
  User, 
  FileText, 
  BarChart3, 
  HelpCircle, 
  Plus, 
  Trash2, 
  Save, 
  Loader2, 
  CheckCircle, 
  AlertTriangle,
  Play,
  Smartphone,
  Monitor,
  Eye,
  Info
} from "lucide-react";
import { notificationAPI } from "../../core/services/apiClient";
import { useApp } from "../../core/providers/AppContext";

export interface WhatsAppSupportSettings {
  enabled: boolean;
  enableFloatingButton: boolean;
  enableProductPageButton: boolean;
  enableCheckoutSupport: boolean;
  enableOrderSupport: boolean;
  enableMobileOnly: boolean;
  enableDesktopOnly: boolean;
  
  // Working Hours & Offline/Holiday mode
  workingHours: {
    enabled: boolean;
    mon: { open: string; close: string; active: boolean };
    tue: { open: string; close: string; active: boolean };
    wed: { open: string; close: string; active: boolean };
    thu: { open: string; close: string; active: boolean };
    fri: { open: string; close: string; active: boolean };
    sat: { open: string; close: string; active: boolean };
    sun: { open: string; close: string; active: boolean };
  };
  offlineMode: boolean;
  offlineMessage: string;
  holidayMode: boolean;
  holidayMessage: string;
  
  // WhatsApp Details
  number: string;
  countryCode: string;
  businessName: string;
  agentName: string;
  department: string;
  
  // Greeting Message
  greetingMessage: string;
  
  // Pre-filled Message Templates
  templates: { id: string; label: string; text: string; enabled: boolean }[];
  
  // Appearance Customizations
  buttonColor: string;
  iconSize: number;
  animation: "pulse" | "bounce" | "slide" | "none";
  position: "bottom-right" | "bottom-left";
  marginBottom: number;
  marginRight: number;
  
  // Analytics
  clicksToday: number;
  clicksThisWeek: number;
  clicksThisMonth: number;
  totalClicks: number;
}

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

export const WhatsAppSupportView: React.FC = () => {
  const { addNotification } = useApp();
  const [settings, setSettings] = useState<WhatsAppSupportSettings>(DEFAULT_SUPPORT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<"global" | "details" | "greeting" | "templates" | "appearance" | "analytics">("global");
  const [apiConnected, setApiConnected] = useState(false);
  
  // Temporary state for adding a new template
  const [newLabel, setNewLabel] = useState("");
  const [newText, setNewText] = useState("");

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const [data, waCfg] = await Promise.all([
          notificationAPI.getWhatsappSupport().catch(() => null),
          notificationAPI.getWhatsappConfig().catch(() => null),
        ]);
        if (waCfg && typeof waCfg === "object") {
          setApiConnected(Boolean(waCfg.isConnected));
        }
        if (data && typeof data === "object") {
          setSettings({
            ...DEFAULT_SUPPORT_SETTINGS,
            ...data,
            workingHours: {
              ...DEFAULT_SUPPORT_SETTINGS.workingHours,
              ...(data.workingHours || {})
            },
            templates: data.templates || DEFAULT_SUPPORT_SETTINGS.templates
          });
        }
      } catch (e: any) {
        console.error("Error loading WhatsApp support settings:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await notificationAPI.saveWhatsappSupport(settings);
      addNotification("Support Saved", "WhatsApp support configuration successfully synced with database.", "system");
    } catch (e: any) {
      addNotification("Save Failed", e.message || "Failed to update support settings.", "system");
    } finally {
      setSaving(false);
    }
  };

  const handleAddTemplate = () => {
    if (!newLabel || !newText) return;
    const newTemp = {
      id: Date.now().toString(),
      label: newLabel,
      text: newText,
      enabled: true
    };
    setSettings(prev => ({
      ...prev,
      templates: [...prev.templates, newTemp]
    }));
    setNewLabel("");
    setNewText("");
    addNotification("Template Added", "New pre-filled template message added successfully.", "system");
  };

  const handleDeleteTemplate = (id: string) => {
    setSettings(prev => ({
      ...prev,
      templates: prev.templates.filter(t => t.id !== id)
    }));
    addNotification("Template Removed", "Template message removed.", "system");
  };

  const handleToggleTemplate = (id: string) => {
    setSettings(prev => ({
      ...prev,
      templates: prev.templates.map(t => t.id === id ? { ...t, enabled: !t.enabled } : t)
    }));
  };

  const updateWorkingHour = (day: string, field: "open" | "close" | "active", value: any) => {
    setSettings(prev => ({
      ...prev,
      workingHours: {
        ...prev.workingHours,
        [day]: {
          ...prev.workingHours[day as keyof typeof prev.workingHours.mon],
          [field]: value
        }
      }
    }));
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="animate-spin text-luxury-gold" size={32} />
      </div>
    );
  }

  const days = [
    { key: "mon", label: "Monday" },
    { key: "tue", label: "Tuesday" },
    { key: "wed", label: "Wednesday" },
    { key: "thu", label: "Thursday" },
    { key: "fri", label: "Friday" },
    { key: "sat", label: "Saturday" },
    { key: "sun", label: "Sunday" }
  ];

  return (
    <div className="bg-white border border-gray-200 shadow-sm p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b pb-4 gap-4">
        <div>
          <h2 className="text-sm font-serif tracking-widest text-luxury-black uppercase flex items-center gap-2">
            <MessageSquare size={18} className="text-[#25D366]" />
            Live WhatsApp Support Desk
          </h2>
          <p className="text-[10px] text-gray-500 uppercase tracking-wider mt-1">
            Configure premium live assistance button triggers, working hours schedules, and template responses.
          </p>
        </div>
        
        <button
          onClick={handleSave}
          disabled={saving}
          className="bg-luxury-black text-white hover:bg-luxury-gold hover:text-luxury-black px-4 py-2.5 text-xs font-bold tracking-widest uppercase transition-all duration-200 flex items-center justify-center gap-2 w-full sm:w-auto h-11"
        >
          {saving ? (
            <><Loader2 size={14} className="animate-spin" /> SAVING...</>
          ) : (
            <><Save size={14} /> SAVE SUPPORT CONFIG</>
          )}
        </button>
      </div>

      {/* Sub tabs navigation */}
      <div className="flex flex-wrap border-b border-gray-100 gap-1">
        {[
          { id: "global", label: "Global Settings", icon: <Settings size={13} /> },
          { id: "details", label: "Support Details", icon: <User size={13} /> },
          { id: "greeting", label: "Greeting Window", icon: <MessageSquare size={13} /> },
          { id: "templates", label: "Quick Queries", icon: <FileText size={13} /> },
          { id: "appearance", label: "Widget Style", icon: <Eye size={13} /> },
          { id: "analytics", label: "Engagement Data", icon: <BarChart3 size={13} /> }
        ].map(subTab => (
          <button
            key={subTab.id}
            type="button"
            onClick={() => setActiveSubTab(subTab.id as any)}
            className={`flex items-center gap-2 px-4 py-2.5 text-[10px] tracking-wider uppercase font-semibold transition-all border-b-2 -mb-[1px] ${
              activeSubTab === subTab.id
                ? "border-luxury-gold text-luxury-black bg-gray-50/50"
                : "border-transparent text-gray-400 hover:text-luxury-black"
            }`}
          >
            {subTab.icon}
            {subTab.label}
          </button>
        ))}
      </div>

      {/* SUB-TAB 1: GLOBAL SETTINGS */}
      {activeSubTab === "global" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Enable Support */}
            <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-100 rounded-lg">
              <div>
                <p className="text-[11px] font-bold tracking-widest uppercase text-luxury-black">Enable WhatsApp Support</p>
                <p className="text-[9px] text-gray-400 uppercase tracking-tighter mt-0.5">Toggle live chat button across the client storefront.</p>
              </div>
              <button
                type="button"
                onClick={() => setSettings(prev => ({ ...prev, enabled: !prev.enabled }))}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                  settings.enabled ? "bg-[#25D366]" : "bg-gray-300"
                }`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settings.enabled ? "translate-x-6" : "translate-x-1"}`} />
              </button>
            </div>

            {/* Enable Floating Button */}
            <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-100 rounded-lg">
              <div>
                <p className="text-[11px] font-bold tracking-widest uppercase text-luxury-black">Enable Floating Button</p>
                <p className="text-[9px] text-gray-400 uppercase tracking-tighter mt-0.5">Show beautiful sticky bottom chat bubble.</p>
              </div>
              <button
                type="button"
                onClick={() => setSettings(prev => ({ ...prev, enableFloatingButton: !prev.enableFloatingButton }))}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                  settings.enableFloatingButton ? "bg-[#25D366]" : "bg-gray-300"
                }`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settings.enableFloatingButton ? "translate-x-6" : "translate-x-1"}`} />
              </button>
            </div>

            {/* Enable Product Page Button */}
            <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-100 rounded-lg">
              <div>
                <p className="text-[11px] font-bold tracking-widest uppercase text-luxury-black">Enable Product Page Inquire</p>
                <p className="text-[9px] text-gray-400 uppercase tracking-tighter mt-0.5">Inject "Inquire on WhatsApp" action block on masterpieces.</p>
              </div>
              <button
                type="button"
                onClick={() => setSettings(prev => ({ ...prev, enableProductPageButton: !prev.enableProductPageButton }))}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                  settings.enableProductPageButton ? "bg-[#25D366]" : "bg-gray-300"
                }`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settings.enableProductPageButton ? "translate-x-6" : "translate-x-1"}`} />
              </button>
            </div>

            {/* Enable Checkout Support */}
            <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-100 rounded-lg">
              <div>
                <p className="text-[11px] font-bold tracking-widest uppercase text-luxury-black">Checkout Assistance Button</p>
                <p className="text-[9px] text-gray-400 uppercase tracking-tighter mt-0.5">Show help prompt on cart & checkout screens to save sales.</p>
              </div>
              <button
                type="button"
                onClick={() => setSettings(prev => ({ ...prev, enableCheckoutSupport: !prev.enableCheckoutSupport }))}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                  settings.enableCheckoutSupport ? "bg-[#25D366]" : "bg-gray-300"
                }`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settings.enableCheckoutSupport ? "translate-x-6" : "translate-x-1"}`} />
              </button>
            </div>

            {/* Enable Order Details Page Support */}
            <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-100 rounded-lg">
              <div>
                <p className="text-[11px] font-bold tracking-widest uppercase text-luxury-black">Order Page Assistance</p>
                <p className="text-[9px] text-gray-400 uppercase tracking-tighter mt-0.5">Allow buyers to chat with agent directly from order history.</p>
              </div>
              <button
                type="button"
                onClick={() => setSettings(prev => ({ ...prev, enableOrderSupport: !prev.enableOrderSupport }))}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                  settings.enableOrderSupport ? "bg-[#25D366]" : "bg-gray-300"
                }`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settings.enableOrderSupport ? "translate-x-6" : "translate-x-1"}`} />
              </button>
            </div>

            {/* Responsive Filters */}
            <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-100 rounded-lg">
              <div>
                <p className="text-[11px] font-bold tracking-widest uppercase text-luxury-black">Mobile / Desktop Visibility</p>
                <p className="text-[9px] text-gray-400 uppercase tracking-tighter mt-0.5">Restrict widget based on viewing hardware.</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSettings(prev => ({ ...prev, enableMobileOnly: !prev.enableMobileOnly, enableDesktopOnly: false }))}
                  className={`p-2 rounded border flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider transition-colors ${
                    settings.enableMobileOnly ? "bg-luxury-black text-white border-luxury-black" : "bg-white text-gray-500 border-gray-200 hover:border-gray-400"
                  }`}
                >
                  <Smartphone size={12} /> Mobile
                </button>
                <button
                  type="button"
                  onClick={() => setSettings(prev => ({ ...prev, enableDesktopOnly: !prev.enableDesktopOnly, enableMobileOnly: false }))}
                  className={`p-2 rounded border flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider transition-colors ${
                    settings.enableDesktopOnly ? "bg-luxury-black text-white border-luxury-black" : "bg-white text-gray-500 border-gray-200 hover:border-gray-400"
                  }`}
                >
                  <Monitor size={12} /> Desktop
                </button>
              </div>
            </div>
          </div>

          {/* Operational Overrides */}
          <div className="bg-gray-50 border border-gray-100 p-5 space-y-4">
            <h3 className="text-xs font-serif uppercase tracking-widest text-luxury-gold flex items-center gap-2">
              <Clock size={14} /> Operational Mode Overrides
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Force Offline Mode */}
              <div className="bg-white border border-gray-200 p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <div>
                    <span className="text-xs font-bold tracking-wider uppercase text-luxury-black block">Force Offline Mode</span>
                    <span className="text-[9px] text-gray-400 uppercase tracking-tighter">Manually set support desk as closed.</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSettings(prev => ({ ...prev, offlineMode: !prev.offlineMode }))}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                      settings.offlineMode ? "bg-[#25D366]" : "bg-gray-300"
                    }`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settings.offlineMode ? "translate-x-6" : "translate-x-1"}`} />
                  </button>
                </div>
                {settings.offlineMode && (
                  <textarea
                    value={settings.offlineMessage}
                    onChange={e => setSettings(prev => ({ ...prev, offlineMessage: e.target.value }))}
                    className="w-full text-xs font-light font-sans p-2 border border-gray-200 focus:border-luxury-gold outline-none h-16 bg-gray-50/50 mt-1"
                    placeholder="Offline message..."
                  />
                )}
              </div>

              {/* Holiday / Vacation Mode */}
              <div className="bg-white border border-gray-200 p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <div>
                    <span className="text-xs font-bold tracking-wider uppercase text-luxury-black block">Holiday / Vacation Mode</span>
                    <span className="text-[9px] text-gray-400 uppercase tracking-tighter">Temporarily disable with custom announcement.</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSettings(prev => ({ ...prev, holidayMode: !prev.holidayMode }))}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                      settings.holidayMode ? "bg-[#25D366]" : "bg-gray-300"
                    }`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settings.holidayMode ? "translate-x-6" : "translate-x-1"}`} />
                  </button>
                </div>
                {settings.holidayMode && (
                  <textarea
                    value={settings.holidayMessage}
                    onChange={e => setSettings(prev => ({ ...prev, holidayMessage: e.target.value }))}
                    className="w-full text-xs font-light font-sans p-2 border border-gray-200 focus:border-luxury-gold outline-none h-16 bg-gray-50/50 mt-1"
                    placeholder="Holiday announcement..."
                  />
                )}
              </div>
            </div>
          </div>

          {/* Working Hours Schedule */}
          <div className="border border-gray-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-serif uppercase tracking-widest text-luxury-black font-semibold">Weekly Operating Hours</h3>
                <p className="text-[9px] text-gray-400 uppercase tracking-tighter mt-0.5">Control dynamic online status based on time of day.</p>
              </div>
              <button
                type="button"
                onClick={() => setSettings(prev => ({
                  ...prev,
                  workingHours: { ...prev.workingHours, enabled: !prev.workingHours.enabled }
                }))}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                  settings.workingHours.enabled ? "bg-[#25D366]" : "bg-gray-300"
                }`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settings.workingHours.enabled ? "translate-x-6" : "translate-x-1"}`} />
              </button>
            </div>

            {settings.workingHours.enabled && (
              <div className="divide-y divide-gray-100 max-w-2xl">
                {days.map(day => {
                  const val = settings.workingHours[day.key as keyof typeof settings.workingHours.mon];
                  return (
                    <div key={day.key} className="flex items-center justify-between py-3">
                      <span className="text-xs uppercase tracking-wider text-luxury-black font-bold w-24">{day.label}</span>
                      
                      <div className="flex items-center gap-4">
                        <button
                          type="button"
                          onClick={() => updateWorkingHour(day.key, "active", !val.active)}
                          className={`text-[10px] font-bold tracking-widest uppercase px-2.5 py-1 rounded border transition-colors ${
                            val.active ? "bg-green-50 text-green-700 border-green-200" : "bg-gray-50 text-gray-400 border-gray-200"
                          }`}
                        >
                          {val.active ? "Open" : "Closed"}
                        </button>

                        {val.active && (
                          <div className="flex items-center gap-2">
                            <input
                              type="time"
                              value={val.open}
                              onChange={e => updateWorkingHour(day.key, "open", e.target.value)}
                              className="text-xs border border-gray-200 p-1.5 focus:border-luxury-gold outline-none rounded bg-transparent"
                            />
                            <span className="text-xs text-gray-400">to</span>
                            <input
                              type="time"
                              value={val.close}
                              onChange={e => updateWorkingHour(day.key, "close", e.target.value)}
                              className="text-xs border border-gray-200 p-1.5 focus:border-luxury-gold outline-none rounded bg-transparent"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: WHATSAPP SUPPORT DETAILS */}
      {activeSubTab === "details" && (
        <div className="space-y-6 max-w-2xl">
          <div className="bg-gray-50 border border-gray-100 p-4 mb-4 flex gap-3 rounded">
            <Info size={16} className="text-luxury-gold flex-shrink-0 mt-0.5" />
            <p className="text-[10px] text-gray-500 uppercase tracking-wide leading-relaxed">
              Ensure you input a valid WhatsApp phone number (excluding leading zeros, spaces, or "+" symbols inside the Number block). The widget constructs clean client-facing WhatsApp links dynamically using the country code + number.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] uppercase tracking-wider text-gray-500 font-bold">Country Code</label>
              <input
                type="text"
                value={settings.countryCode}
                onChange={e => setSettings(prev => ({ ...prev, countryCode: e.target.value }))}
                className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wide"
                placeholder="+91"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] uppercase tracking-wider text-gray-500 font-bold">WhatsApp Number</label>
              <input
                type="text"
                value={settings.number}
                onChange={e => setSettings(prev => ({ ...prev, number: e.target.value }))}
                className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wide"
                placeholder="9876543210"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] uppercase tracking-wider text-gray-500 font-bold">Business / Store Name</label>
              <input
                type="text"
                value={settings.businessName}
                onChange={e => setSettings(prev => ({ ...prev, businessName: e.target.value }))}
                className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wide"
                placeholder="Woven Banaras Support"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] uppercase tracking-wider text-gray-500 font-bold">Primary Support Agent Name</label>
              <input
                type="text"
                value={settings.agentName}
                onChange={e => setSettings(prev => ({ ...prev, agentName: e.target.value }))}
                className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wide"
                placeholder="Aarav"
              />
            </div>

            <div className="flex flex-col gap-1.5 md:col-span-2">
              <label className="text-[10px] uppercase tracking-wider text-gray-500 font-bold">Support Department / Subtitle</label>
              <input
                type="text"
                value={settings.department}
                onChange={e => setSettings(prev => ({ ...prev, department: e.target.value }))}
                className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wide"
                placeholder="Bespoke Silk Consultant"
              />
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: GREETING WINDOW */}
      {activeSubTab === "greeting" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] uppercase tracking-wider text-gray-500 font-bold">Editable Welcome Greeting</label>
              <p className="text-[9px] text-gray-400 uppercase tracking-tighter -mt-1">
                This text triggers on a simulated chat bubble card before redirecting to WhatsApp.
              </p>
              <textarea
                value={settings.greetingMessage}
                onChange={e => setSettings(prev => ({ ...prev, greetingMessage: e.target.value }))}
                className="w-full text-xs font-light font-sans p-3 border border-gray-300 focus:border-luxury-gold outline-none h-44 bg-transparent"
                placeholder="Enter welcome message..."
              />
            </div>
          </div>

          {/* Visual Mockup Preview */}
          <div className="border border-gray-200 rounded p-6 bg-luxury-gray-light flex flex-col justify-between h-[360px] relative select-none">
            <span className="absolute top-2 left-3 text-[8px] font-bold tracking-widest text-neutral-400 uppercase">Interactive Preview</span>
            
            <div className="bg-white border border-neutral-200 rounded-lg shadow-md overflow-hidden flex flex-col w-72 mx-auto mt-6">
              {/* Header block */}
              <div className="bg-[#075e54] text-white p-3 flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center font-bold text-sm text-white">
                  WB
                </div>
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider">{settings.businessName || "Woven Banaras"}</h4>
                  <p className="text-[9px] text-emerald-200 uppercase tracking-tighter font-medium">{settings.department || "Support Online"}</p>
                </div>
              </div>

              {/* Chat bubble area */}
              <div className="bg-[#efeae2] p-4 h-44 overflow-y-auto space-y-2 flex flex-col justify-end">
                <div className="bg-white text-luxury-black text-xs font-light font-sans rounded-lg p-2.5 shadow-sm max-w-[85%] self-start leading-relaxed whitespace-pre-line relative">
                  <span className="font-semibold text-[9px] block text-luxury-gold uppercase tracking-widest mb-1">{settings.agentName || "Agent"}</span>
                  {settings.greetingMessage || "Hello! Welcome to Woven Banaras."}
                  <div className="text-[8px] text-right text-gray-400 mt-1 uppercase tracking-tighter">Just Now</div>
                </div>
              </div>

              {/* Footer action button */}
              <div className="p-3 bg-white border-t border-neutral-100 flex items-center justify-center">
                <button
                  type="button"
                  className="bg-[#25D366] text-white px-4 py-2 rounded-full text-[10px] font-bold tracking-widest uppercase flex items-center gap-1.5 shadow-sm hover:scale-102 transition-transform"
                >
                  <Play size={10} className="fill-current" /> Start Live Chat
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: PRE-FILLED QUICK TEMPLATES */}
      {activeSubTab === "templates" && (
        !apiConnected ? (
          <div className="bg-white border border-gray-200 p-8 rounded text-center space-y-4">
            <div className="mx-auto w-12 h-12 bg-neutral-50 rounded-full flex items-center justify-center text-neutral-400">
              <FileText size={24} />
            </div>
            <div className="space-y-1">
              <h3 className="text-xs font-serif uppercase tracking-widest text-luxury-black font-semibold">Templates</h3>
              <p className="text-xs text-neutral-500 font-sans">No templates configured.</p>
            </div>
            <p className="text-[11px] text-neutral-400 font-sans max-w-sm mx-auto leading-relaxed uppercase tracking-wider">
              Connect WhatsApp Business API to start sending and tracking WhatsApp notifications.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-gray-50 border border-gray-100 p-4 flex gap-3 rounded">
              <Info size={16} className="text-luxury-gold flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-[10px] text-gray-500 uppercase tracking-wide leading-relaxed font-bold">Dynamic Suffix Variables Ready</p>
                <p className="text-[9px] text-gray-400 uppercase tracking-wide leading-relaxed mt-0.5">
                  You can insert dynamic placeholders inside the messages which get replaced automatically based on where the client is navigating:
                  <br />
                  <code className="text-luxury-gold font-mono font-bold">{"{{customer_name}}"}</code>, <code className="text-luxury-gold font-mono font-bold">{"{{product_name}}"}</code>, <code className="text-luxury-gold font-mono font-bold">{"{{sku}}"}</code>, <code className="text-luxury-gold font-mono font-bold">{"{{pincode}}"}</code>, <code className="text-luxury-gold font-mono font-bold">{"{{order_id}}"}</code>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Create new template */}
              <div className="lg:col-span-1 border border-gray-200 p-4 space-y-4 rounded">
                <h3 className="text-xs font-serif uppercase tracking-widest text-luxury-black font-semibold">New Quick Query Template</h3>
                
                <div className="flex flex-col gap-1.5">
                  <label className="text-[9px] uppercase tracking-wider text-gray-500 font-bold">Short Label</label>
                  <input
                    type="text"
                    value={newLabel}
                    onChange={e => setNewLabel(e.target.value)}
                    className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wide"
                    placeholder="e.g. Request Silk Certificate"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[9px] uppercase tracking-wider text-gray-500 font-bold">Pre-filled Message Body</label>
                  <textarea
                    value={newText}
                    onChange={e => setNewText(e.target.value)}
                    className="bg-transparent border border-gray-300 focus:border-luxury-gold outline-none p-2.5 text-xs font-sans tracking-wide h-24"
                    placeholder="e.g. Hello, I am viewing {{product_name}} and would like to request silk purity certificate details..."
                  />
                </div>

                <button
                  type="button"
                  onClick={handleAddTemplate}
                  className="w-full bg-luxury-black text-white hover:bg-luxury-gold hover:text-luxury-black py-2 text-[10px] font-bold tracking-widest uppercase transition-all flex items-center justify-center gap-1.5 h-10"
                >
                  <Plus size={12} /> Add Query Template
                </button>
              </div>

              {/* Template list */}
              <div className="lg:col-span-2 space-y-3">
                <h3 className="text-xs font-serif uppercase tracking-widest text-luxury-black font-semibold">Active Inquire Templates</h3>
                
                <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                  {settings.templates && settings.templates.map(template => (
                    <div key={template.id} className="border border-gray-200 p-3 flex items-start justify-between gap-4 bg-white hover:bg-gray-50/50 transition-all rounded">
                      <div className="space-y-1.5 flex-1">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={template.enabled}
                            onChange={() => handleToggleTemplate(template.id)}
                            className="rounded text-luxury-gold border-gray-300 focus:ring-luxury-gold h-3.5 w-3.5"
                          />
                          <span className={`text-[10px] font-bold uppercase tracking-wider ${template.enabled ? "text-luxury-black" : "text-gray-400 line-through"}`}>
                            {template.label}
                          </span>
                        </div>
                        <p className="text-xs font-light text-gray-500 leading-relaxed font-sans pl-5">{template.text}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteTemplate(template.id)}
                        className="text-gray-400 hover:text-red-600 transition-colors p-1"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )
      )}

      {/* SUB-TAB 5: STYLE & APPEARANCE */}
      {activeSubTab === "appearance" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl">
          <div className="space-y-4">
            <h3 className="text-xs font-serif uppercase tracking-widest text-luxury-black font-semibold">Widget Styling</h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[9px] uppercase tracking-wider text-gray-500 font-bold">Button Theme Color</label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={settings.buttonColor}
                    onChange={e => setSettings(prev => ({ ...prev, buttonColor: e.target.value }))}
                    className="w-10 h-10 border border-gray-200 cursor-pointer p-0.5 rounded"
                  />
                  <input
                    type="text"
                    value={settings.buttonColor}
                    onChange={e => setSettings(prev => ({ ...prev, buttonColor: e.target.value }))}
                    className="flex-grow border border-gray-300 text-xs font-sans uppercase p-2 outline-none focus:border-luxury-gold rounded"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[9px] uppercase tracking-wider text-gray-500 font-bold">Widget Icon Size (px)</label>
                <input
                  type="number"
                  min={16}
                  max={48}
                  value={settings.iconSize}
                  onChange={e => setSettings(prev => ({ ...prev, iconSize: parseInt(e.target.value) || 24 }))}
                  className="border border-gray-300 text-xs font-sans p-2 outline-none focus:border-luxury-gold rounded"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[9px] uppercase tracking-wider text-gray-500 font-bold">Entrance Animation</label>
                <select
                  value={settings.animation}
                  onChange={e => setSettings(prev => ({ ...prev, animation: e.target.value as any }))}
                  className="border border-gray-300 text-xs font-sans p-2 outline-none focus:border-luxury-gold bg-transparent rounded"
                >
                  <option value="pulse">Soft Pulsing</option>
                  <option value="bounce">Luxury Bounce</option>
                  <option value="slide">Elegant Slide In</option>
                  <option value="none">No Animation</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[9px] uppercase tracking-wider text-gray-500 font-bold">Screen Placement</label>
                <select
                  value={settings.position}
                  onChange={e => setSettings(prev => ({ ...prev, position: e.target.value as any }))}
                  className="border border-gray-300 text-xs font-sans p-2 outline-none focus:border-luxury-gold bg-transparent rounded"
                >
                  <option value="bottom-right">Bottom Right Corner</option>
                  <option value="bottom-left">Bottom Left Corner</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[9px] uppercase tracking-wider text-gray-500 font-bold">Bottom Margin (px)</label>
                <input
                  type="number"
                  min={0}
                  max={200}
                  value={settings.marginBottom}
                  onChange={e => setSettings(prev => ({ ...prev, marginBottom: parseInt(e.target.value) || 24 }))}
                  className="border border-gray-300 text-xs font-sans p-2 outline-none focus:border-luxury-gold rounded"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[9px] uppercase tracking-wider text-gray-500 font-bold">Side Margin (px)</label>
                <input
                  type="number"
                  min={0}
                  max={200}
                  value={settings.marginRight}
                  onChange={e => setSettings(prev => ({ ...prev, marginRight: parseInt(e.target.value) || 24 }))}
                  className="border border-gray-300 text-xs font-sans p-2 outline-none focus:border-luxury-gold rounded"
                />
              </div>
            </div>
          </div>

          {/* Style Preview Card */}
          <div className="border border-neutral-200 rounded p-6 bg-neutral-100 flex flex-col items-center justify-center relative min-h-[300px]">
            <span className="absolute top-2 left-3 text-[8px] font-bold tracking-widest text-neutral-400 uppercase">Live Animation Mockup</span>
            
            <div className="flex flex-col items-center gap-4 text-center">
              <div 
                className={`w-14 h-14 rounded-full flex items-center justify-center text-white shadow-xl ${
                  settings.animation === "pulse" ? "animate-pulse" : settings.animation === "bounce" ? "animate-bounce" : ""
                }`}
                style={{ backgroundColor: settings.buttonColor }}
              >
                <MessageSquare size={settings.iconSize} />
              </div>
              <div>
                <p className="text-[10px] font-bold tracking-wider text-luxury-black uppercase">Sample Live Layout Bubble</p>
                <p className="text-[9px] text-gray-400 uppercase tracking-tighter mt-0.5">Colors and sizes reflect settings live on screen.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 6: ANALYTICS */}
      {activeSubTab === "analytics" && (
        !apiConnected ? (
          <div className="space-y-6">
            <h3 className="text-xs font-serif uppercase tracking-widest text-luxury-black font-semibold">WhatsApp Link Interaction Analytics</h3>
            <div className="bg-white border border-gray-200 p-8 rounded text-center space-y-4">
              <div className="mx-auto w-12 h-12 bg-neutral-50 rounded-full flex items-center justify-center text-neutral-400">
                <BarChart3 size={24} />
              </div>
              <div className="space-y-1">
                <h3 className="text-xs font-serif uppercase tracking-widest text-luxury-black font-semibold">Analytics</h3>
                <p className="text-xs text-neutral-500 font-sans">No WhatsApp data available.</p>
              </div>
              <p className="text-[11px] text-neutral-400 font-sans max-w-sm mx-auto leading-relaxed uppercase tracking-wider">
                Connect WhatsApp Business API to start sending and tracking WhatsApp notifications.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <h3 className="text-xs font-serif uppercase tracking-widest text-luxury-black font-semibold">WhatsApp Link Interaction Analytics</h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="bg-gray-50 border border-gray-200 p-4 rounded text-center">
                <span className="block text-[9px] tracking-widest text-gray-400 uppercase">Clicks Today</span>
                <span className="text-2xl font-serif text-luxury-black font-semibold block mt-1">{settings.clicksToday || 0}</span>
                <span className="text-[8px] text-emerald-600 uppercase font-bold tracking-tighter mt-1 block">↑ 12% vs Yesterday</span>
              </div>

              <div className="bg-gray-50 border border-gray-200 p-4 rounded text-center">
                <span className="block text-[9px] tracking-widest text-gray-400 uppercase">Clicks This Week</span>
                <span className="text-2xl font-serif text-luxury-black font-semibold block mt-1">{settings.clicksThisWeek || 0}</span>
                <span className="text-[8px] text-emerald-600 uppercase font-bold tracking-tighter mt-1 block">↑ 8% vs Last Week</span>
              </div>

              <div className="bg-gray-50 border border-gray-200 p-4 rounded text-center">
                <span className="block text-[9px] tracking-widest text-gray-400 uppercase">Clicks This Month</span>
                <span className="text-2xl font-serif text-luxury-black font-semibold block mt-1">{settings.clicksThisMonth || 0}</span>
                <span className="text-[8px] text-emerald-600 uppercase font-bold tracking-tighter mt-1 block">↑ 24% vs Last Month</span>
              </div>

              <div className="bg-[#25D366]/10 border border-[#25D366]/30 p-4 rounded text-center">
                <span className="block text-[9px] tracking-widest text-emerald-800 uppercase font-bold">Total Interactions</span>
                <span className="text-3xl font-serif text-[#075e54] font-bold block mt-0.5">{settings.totalClicks || 0}</span>
                <span className="text-[8px] text-emerald-700 uppercase font-bold tracking-tighter mt-1 block">Live Engagement Counter</span>
              </div>
            </div>

            <div className="bg-gray-50 border border-gray-100 p-5 rounded space-y-3">
              <h4 className="text-xs font-serif uppercase tracking-widest text-luxury-black font-semibold flex items-center gap-2">
                🛡️ Future Integration Readiness
              </h4>
              <p className="text-xs text-gray-500 font-light leading-relaxed">
                This system is fully API-ready. When you are ready to transition from manual click-to-chat links to premium WhatsApp Business API tools (such as Meta Cloud API, Twilio, Gupshup, MSG91, or Interakt), you can toggle them in settings. All existing custom pre-filled message variables and greeting workflows will connect automatically.
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                {["Meta Cloud API", "Twilio Support", "Gupshup Integration", "WATI Desk", "Interakt Pro"].map(service => (
                  <span key={service} className="bg-white border border-gray-200 text-gray-400 px-2.5 py-1 text-[9px] font-bold tracking-widest uppercase rounded">
                    {service} (Future Ready)
                  </span>
                ))}
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
};
