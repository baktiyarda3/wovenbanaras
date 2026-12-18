/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  X, 
  Save, 
  RefreshCw, 
  Lock, 
  Sliders, 
  HelpCircle, 
  CheckCircle2, 
  XCircle, 
  Eye, 
  EyeOff, 
  CreditCard,
  Building2,
  Globe,
  Shield,
  MessageSquare,
  DollarSign,
  QrCode,
  Upload,
  Check,
  Plus
} from "lucide-react";
import { PaymentGatewaySettings } from "../../../types";
import { GatewayLogoDisplay } from "./GatewayLogoDisplay";

interface GatewayEditorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  gateway: Partial<PaymentGatewaySettings> | null;
  onSave: (data: Partial<PaymentGatewaySettings>, statusTab: "draft" | "published") => Promise<void>;
  onTestConnection: (data: Partial<PaymentGatewaySettings>) => Promise<{ success: boolean; message: string }>;
  saving: boolean;
  isCustomMode?: boolean;
}

type EditorTab = "general" | "instructions" | "thresholds" | "advanced";

const COUNTRY_PRESETS = ["All Worldwide", "India", "United States", "United Kingdom", "United Arab Emirates", "Canada", "Australia", "Singapore"];
const STATE_PRESETS = ["All States", "Maharashtra", "Uttar Pradesh", "Delhi", "Karnataka", "Tamil Nadu", "West Bengal", "Gujarat", "Rajasthan", "Telangana"];

export const GatewayEditorDrawer: React.FC<GatewayEditorDrawerProps> = ({
  isOpen,
  onClose,
  gateway,
  onSave,
  onTestConnection,
  saving,
  isCustomMode = false
}) => {
  const [form, setForm] = useState<Partial<PaymentGatewaySettings>>({});
  const [activeTab, setActiveTab] = useState<EditorTab>("general");
  const [showSecret, setShowSecret] = useState<{ [key: string]: boolean }>({});
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [testing, setTesting] = useState(false);
  const [newCountry, setNewCountry] = useState("");
  const [newState, setNewState] = useState("");

  useEffect(() => {
    if (gateway) {
      setForm({
        ...gateway,
        availableCountries: gateway.availableCountries || ["All Worldwide"],
        availableStates: gateway.availableStates || ["All States"],
        minOrderAmount: gateway.minOrderAmount ?? 0,
        maxOrderAmount: gateway.maxOrderAmount ?? 500000,
        requireScreenshot: gateway.requireScreenshot ?? false,
        requireTransactionId: gateway.requireTransactionId ?? (gateway.id === "upi" || gateway.id === "bank_transfer"),
        autoApprove: gateway.autoApprove ?? (gateway.id === "stripe" || gateway.id === "razorpay"),
        manualVerification: gateway.manualVerification ?? (gateway.id === "cod" || gateway.id === "bank_transfer" || gateway.isCustom)
      });
      setTestResult(null);
    }
  }, [gateway, isOpen]);

  if (!isOpen || !gateway) return null;

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await onTestConnection(form);
      setTestResult(res);
    } catch (err: any) {
      setTestResult({ success: false, message: err.message || "Connection verification failed." });
    } finally {
      setTesting(false);
    }
  };

  const toggleShow = (field: string) => {
    setShowSecret(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const addCountry = (c: string) => {
    if (!c) return;
    const current = form.availableCountries || [];
    if (!current.includes(c)) {
      setForm(prev => ({ ...prev, availableCountries: [...current, c] }));
    }
    setNewCountry("");
  };

  const removeCountry = (c: string) => {
    setForm(prev => ({ ...prev, availableCountries: (prev.availableCountries || []).filter(x => x !== c) }));
  };

  const addState = (s: string) => {
    if (!s) return;
    const current = form.availableStates || [];
    if (!current.includes(s)) {
      setForm(prev => ({ ...prev, availableStates: [...current, s] }));
    }
    setNewState("");
  };

  const removeState = (s: string) => {
    setForm(prev => ({ ...prev, availableStates: (prev.availableStates || []).filter(x => x !== s) }));
  };

  const isApiGateway = !["cod", "bank_transfer", "upi", "cash_pickup", "manual_payment"].includes(form.id || "") && !form.isCustom;

  return (
    <div className="fixed inset-0 z-[9999] bg-luxury-black/80 backdrop-blur-md flex justify-end animate-fade-in overflow-hidden">
      <div className="bg-white w-full max-w-4xl h-full flex flex-col shadow-2xl overflow-hidden animate-slide-left">
        
        {/* Header */}
        <div className="p-5 sm:p-6 bg-luxury-cream/10 border-b border-luxury-border/50 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <GatewayLogoDisplay gateway={form as PaymentGatewaySettings} size="lg" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-serif font-bold text-luxury-black tracking-wider uppercase truncate">
                  {form.name || "Configure Gateway"}
                </h2>
                <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full uppercase ${
                  form.statusTab === "published" || form.enabled ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                }`}>
                  {form.statusTab === "published" || form.enabled ? "Published Active" : "Draft Mode"}
                </span>
              </div>
              <p className="text-xs text-gray-500 font-mono mt-0.5">
                ID Endpoint: <code className="bg-gray-100 text-luxury-black px-1.5 py-0.5 rounded">{form.id}</code>
                {form.isCustom && <span className="ml-2 text-luxury-gold font-bold uppercase text-[10px]">• Custom Gateway</span>}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2.5 rounded-full text-gray-400 hover:text-luxury-black hover:bg-gray-100 transition-colors cursor-pointer shrink-0"
            title="Close Editor"
          >
            <X size={20} />
          </button>
        </div>

        {/* Editor Tabs Navigation */}
        <div className="bg-gray-50/90 border-b border-luxury-border/30 px-4 sm:px-6 flex items-center gap-2 overflow-x-auto shrink-0 scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveTab("general")}
            className={`py-3.5 px-4 text-[10px] font-bold tracking-widest uppercase transition-all border-b-2 whitespace-nowrap cursor-pointer flex items-center gap-2 ${
              activeTab === "general"
                ? "border-luxury-gold text-luxury-black bg-white/80 shadow-xs"
                : "border-transparent text-gray-500 hover:text-luxury-black"
            }`}
          >
            <CreditCard size={13} className="text-luxury-gold" />
            General & Credentials
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("instructions")}
            className={`py-3.5 px-4 text-[10px] font-bold tracking-widest uppercase transition-all border-b-2 whitespace-nowrap cursor-pointer flex items-center gap-2 ${
              activeTab === "instructions"
                ? "border-luxury-gold text-luxury-black bg-white/80 shadow-xs"
                : "border-transparent text-gray-500 hover:text-luxury-black"
            }`}
          >
            <Building2 size={13} className="text-luxury-gold" />
            Account & Instructions
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("thresholds")}
            className={`py-3.5 px-4 text-[10px] font-bold tracking-widest uppercase transition-all border-b-2 whitespace-nowrap cursor-pointer flex items-center gap-2 ${
              activeTab === "thresholds"
                ? "border-luxury-gold text-luxury-black bg-white/80 shadow-xs"
                : "border-transparent text-gray-500 hover:text-luxury-black"
            }`}
          >
            <Globe size={13} className="text-luxury-gold" />
            Thresholds & Geo
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("advanced")}
            className={`py-3.5 px-4 text-[10px] font-bold tracking-widest uppercase transition-all border-b-2 whitespace-nowrap cursor-pointer flex items-center gap-2 ${
              activeTab === "advanced"
                ? "border-luxury-gold text-luxury-black bg-white/80 shadow-xs"
                : "border-transparent text-gray-500 hover:text-luxury-black"
            }`}
          >
            <Shield size={13} className="text-luxury-gold" />
            Advanced Verification
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="p-6 sm:p-8 overflow-y-auto flex-1 bg-white space-y-6">
          
          {/* TAB 1: GENERAL & CREDENTIALS */}
          {activeTab === "general" && (
            <div className="space-y-6 animate-fade-in">
              {/* Premium ON/OFF Switch & Modes */}
              <div className="bg-luxury-cream/10 border border-luxury-border/50 rounded-xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                
                {/* ON/OFF Switch */}
                <div className="flex items-center gap-3.5">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.enabled || false}
                      onChange={(e) => setForm(prev => ({ ...prev, enabled: e.target.checked }))}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-luxury-black" />
                  </label>
                  <div>
                    <span className="text-xs font-serif font-bold uppercase tracking-wider text-luxury-black block">
                      {form.enabled ? "Gateway Active & Live" : "Gateway Disabled"}
                    </span>
                    <span className="text-[10px] text-gray-500 font-sans">
                      Toggle whether patrons can select this payment method at checkout.
                    </span>
                  </div>
                </div>

                {/* Mode Selectors */}
                <div className="flex items-center gap-4 bg-white px-3 py-2 rounded-lg border border-luxury-border/40">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="mode-select"
                      checked={form.liveMode || false}
                      onChange={() => setForm(prev => ({ ...prev, liveMode: true, sandboxMode: false }))}
                      className="text-luxury-gold focus:ring-luxury-gold"
                    />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-luxury-black">Live Mode</span>
                  </label>
                  <div className="w-px h-4 bg-gray-200" />
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="mode-select"
                      checked={form.sandboxMode || false}
                      onChange={() => setForm(prev => ({ ...prev, sandboxMode: true, liveMode: false }))}
                      className="text-luxury-gold focus:ring-luxury-gold"
                    />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-600">Sandbox Test</span>
                  </label>
                </div>
              </div>

              {/* Basic Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-[10px] font-bold tracking-wider text-gray-600 uppercase mb-2">
                    Payment Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name || ""}
                    onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g. Razorpay Privilege, UPI Direct..."
                    className="w-full px-3.5 py-2.5 border border-luxury-border/60 rounded-lg text-xs font-sans focus:outline-none focus:ring-1 focus:ring-luxury-gold"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold tracking-wider text-gray-600 uppercase mb-2">
                    Display Priority Order
                  </label>
                  <input
                    type="number"
                    value={form.sortOrder || 1}
                    onChange={(e) => setForm(prev => ({ ...prev, sortOrder: Number(e.target.value) }))}
                    className="w-full px-3.5 py-2.5 border border-luxury-border/60 rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-luxury-gold"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold tracking-wider text-gray-600 uppercase mb-2">
                    Payment Logo Upload / Image URL
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="text"
                      value={form.logo || ""}
                      onChange={(e) => setForm(prev => ({ ...prev, logo: e.target.value }))}
                      placeholder="https://... or leave empty to use official vector SVG badge"
                      className="flex-1 px-3.5 py-2.5 border border-luxury-border/60 rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-luxury-gold"
                    />
                    <button
                      type="button"
                      onClick={() => setForm(prev => ({ ...prev, logo: "" }))}
                      className="px-3 py-2.5 border border-gray-300 rounded-lg text-[10px] font-bold uppercase tracking-wider text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Use Default SVG
                    </button>
                  </div>
                  <p className="text-[9px] text-gray-400 mt-1">
                    If left empty, Woven Banaras will render the official vector SVG badge for this payment gateway.
                  </p>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold tracking-wider text-gray-600 uppercase mb-2">
                    Description / Checkout Prompt <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={3}
                    value={form.description || ""}
                    onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Provide clear payment guidance displayed to customers during checkout..."
                    className="w-full px-3.5 py-2.5 border border-luxury-border/60 rounded-lg text-xs font-sans focus:outline-none focus:ring-1 focus:ring-luxury-gold"
                  />
                </div>
              </div>

              {/* API Credentials Section (For API Gateways) */}
              {isApiGateway && (
                <div className="border-t border-luxury-border/40 pt-6">
                  <h3 className="text-xs font-serif font-bold tracking-wider text-luxury-black uppercase flex items-center gap-2 mb-4">
                    <Lock size={14} className="text-luxury-gold" />
                    Secure API Gateways & Credentials
                  </h3>
                  <p className="text-[10px] text-gray-500 mb-5">
                    Enter your merchant API credentials. Secret keys are encrypted and hidden by default.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-[10px] font-bold tracking-wider text-gray-600 uppercase mb-2">
                        API Public / Client Key
                      </label>
                      <input
                        type="text"
                        value={form.apiKey || ""}
                        onChange={(e) => setForm(prev => ({ ...prev, apiKey: e.target.value }))}
                        placeholder="pk_test_... or rzp_test_..."
                        className="w-full px-3.5 py-2.5 border border-luxury-border/60 rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-luxury-gold bg-gray-50/50"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold tracking-wider text-gray-600 uppercase mb-2">
                        Merchant / Account ID
                      </label>
                      <input
                        type="text"
                        value={form.merchantId || ""}
                        onChange={(e) => setForm(prev => ({ ...prev, merchantId: e.target.value }))}
                        placeholder="MID-..."
                        className="w-full px-3.5 py-2.5 border border-luxury-border/60 rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-luxury-gold bg-gray-50/50"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <label className="block text-[10px] font-bold tracking-wider text-gray-600 uppercase">
                          Secret / Authorization Key
                        </label>
                        <button
                          type="button"
                          onClick={() => toggleShow("secretKey")}
                          className="text-[9px] font-bold uppercase tracking-widest text-luxury-gold hover:text-luxury-black transition-colors cursor-pointer"
                        >
                          {showSecret["secretKey"] ? "Hide Key" : "Show Key"}
                        </button>
                      </div>
                      <input
                        type={showSecret["secretKey"] ? "text" : "password"}
                        value={form.secretKey || ""}
                        onChange={(e) => setForm(prev => ({ ...prev, secretKey: e.target.value }))}
                        placeholder="••••••••••••••••••••••••"
                        className="w-full px-3.5 py-2.5 border border-luxury-border/60 rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-luxury-gold bg-gray-50/50"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <label className="block text-[10px] font-bold tracking-wider text-gray-600 uppercase">
                          Webhook Signing Secret
                        </label>
                        <button
                          type="button"
                          onClick={() => toggleShow("webhookSecret")}
                          className="text-[9px] font-bold uppercase tracking-widest text-luxury-gold hover:text-luxury-black transition-colors cursor-pointer"
                        >
                          {showSecret["webhookSecret"] ? "Hide Key" : "Show Key"}
                        </button>
                      </div>
                      <input
                        type={showSecret["webhookSecret"] ? "text" : "password"}
                        value={form.webhookSecret || ""}
                        onChange={(e) => setForm(prev => ({ ...prev, webhookSecret: e.target.value }))}
                        placeholder="whsec_..."
                        className="w-full px-3.5 py-2.5 border border-luxury-border/60 rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-luxury-gold bg-gray-50/50"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ACCOUNT & INSTRUCTIONS */}
          {activeTab === "instructions" && (
            <div className="space-y-6 animate-fade-in">
              <div className="border-b border-luxury-border/30 pb-3">
                <h3 className="text-xs font-serif font-bold tracking-wider text-luxury-black uppercase">
                  Payment Instructions & Account Coordinates
                </h3>
                <p className="text-xs text-gray-500 font-sans mt-0.5">
                  Configure banking numbers, UPI IDs, QR codes, and WhatsApp support numbers for offline verification.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold tracking-wider text-gray-600 uppercase mb-2">
                    Customer Payment Instructions / Step-by-Step Guide
                  </label>
                  <textarea
                    rows={4}
                    value={form.paymentInstructions || ""}
                    onChange={(e) => setForm(prev => ({ ...prev, paymentInstructions: e.target.value }))}
                    placeholder="e.g. 1. Transfer amount to UPI ID below. 2. Take a screenshot of the payment confirmation. 3. Enter transaction ID below or send via WhatsApp."
                    className="w-full px-3.5 py-2.5 border border-luxury-border/60 rounded-lg text-xs font-sans focus:outline-none focus:ring-1 focus:ring-luxury-gold"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold tracking-wider text-gray-600 uppercase mb-2">
                    Account Holder Name / Merchant Title
                  </label>
                  <input
                    type="text"
                    value={form.accountHolder || form.merchantName || ""}
                    onChange={(e) => setForm(prev => ({ ...prev, accountHolder: e.target.value, merchantName: e.target.value }))}
                    placeholder="e.g. WOVEN BANARAS WEAVES PVT LTD"
                    className="w-full px-3.5 py-2.5 border border-luxury-border/60 rounded-lg text-xs font-sans focus:outline-none focus:ring-1 focus:ring-luxury-gold"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold tracking-wider text-gray-600 uppercase mb-2">
                    Bank Name
                  </label>
                  <input
                    type="text"
                    value={form.bankName || ""}
                    onChange={(e) => setForm(prev => ({ ...prev, bankName: e.target.value }))}
                    placeholder="e.g. State Bank of India / HDFC Bank"
                    className="w-full px-3.5 py-2.5 border border-luxury-border/60 rounded-lg text-xs font-sans focus:outline-none focus:ring-1 focus:ring-luxury-gold"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold tracking-wider text-gray-600 uppercase mb-2">
                    Account Number
                  </label>
                  <input
                    type="text"
                    value={form.accountNumber || ""}
                    onChange={(e) => setForm(prev => ({ ...prev, accountNumber: e.target.value }))}
                    placeholder="e.g. 50200012345678"
                    className="w-full px-3.5 py-2.5 border border-luxury-border/60 rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-luxury-gold"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold tracking-wider text-gray-600 uppercase mb-2">
                    IFSC / Routing Code
                  </label>
                  <input
                    type="text"
                    value={form.ifscCode || ""}
                    onChange={(e) => setForm(prev => ({ ...prev, ifscCode: e.target.value.toUpperCase() }))}
                    placeholder="e.g. SBIN0001234"
                    className="w-full px-3.5 py-2.5 border border-luxury-border/60 rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-luxury-gold"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold tracking-wider text-gray-600 uppercase mb-2">
                    UPI ID / VPA Address
                  </label>
                  <input
                    type="text"
                    value={form.upiId || ""}
                    onChange={(e) => setForm(prev => ({ ...prev, upiId: e.target.value }))}
                    placeholder="e.g. wovenbanaras@okaxis"
                    className="w-full px-3.5 py-2.5 border border-luxury-border/60 rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-luxury-gold"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold tracking-wider text-gray-600 uppercase mb-2">
                    WhatsApp Number for Screenshot Support
                  </label>
                  <input
                    type="text"
                    value={form.whatsAppNumber || ""}
                    onChange={(e) => setForm(prev => ({ ...prev, whatsAppNumber: e.target.value }))}
                    placeholder="e.g. +91 98765 43210"
                    className="w-full px-3.5 py-2.5 border border-luxury-border/60 rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-luxury-gold"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold tracking-wider text-gray-600 uppercase mb-2">
                    QR Code Upload / Image URL
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="text"
                      value={form.qrCode || ""}
                      onChange={(e) => setForm(prev => ({ ...prev, qrCode: e.target.value }))}
                      placeholder="https://... URL to payment QR code image"
                      className="flex-1 px-3.5 py-2.5 border border-luxury-border/60 rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-luxury-gold"
                    />
                    <button
                      type="button"
                      onClick={() => setForm(prev => ({ ...prev, qrCode: "https://images.unsplash.com/photo-1595079676339-1534801ad6cf?auto=format&fit=crop&q=80&w=250" }))}
                      className="px-3 py-2.5 border border-gray-300 rounded-lg text-[10px] font-bold uppercase tracking-wider text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Sample QR
                    </button>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold tracking-wider text-gray-600 uppercase mb-2">
                    Order Confirmation Message (Sent/Shown after Checkout)
                  </label>
                  <textarea
                    rows={2}
                    value={form.confirmationMessage || ""}
                    onChange={(e) => setForm(prev => ({ ...prev, confirmationMessage: e.target.value }))}
                    placeholder="e.g. Thank you! Your saree order is reserved. Please share your payment screenshot on WhatsApp to expedite weaving and dispatch."
                    className="w-full px-3.5 py-2.5 border border-luxury-border/60 rounded-lg text-xs font-sans focus:outline-none focus:ring-1 focus:ring-luxury-gold"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: THRESHOLDS & GEO AVAILABILITY */}
          {activeTab === "thresholds" && (
            <div className="space-y-6 animate-fade-in">
              <div className="border-b border-luxury-border/30 pb-3">
                <h3 className="text-xs font-serif font-bold tracking-wider text-luxury-black uppercase">
                  Order Thresholds & Geographic Eligibility
                </h3>
                <p className="text-xs text-gray-500 font-sans mt-0.5">
                  Restrict when this payment method appears based on cart value, country, or state.
                </p>
              </div>

              {/* Min / Max Order Amount */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 bg-gray-50/80 p-4 rounded-xl border border-luxury-border/40">
                <div>
                  <label className="block text-[10px] font-bold tracking-wider text-gray-600 uppercase mb-2">
                    Minimum Order Amount (INR)
                  </label>
                  <input
                    type="number"
                    value={form.minOrderAmount ?? 0}
                    onChange={(e) => setForm(prev => ({ ...prev, minOrderAmount: Number(e.target.value) }))}
                    className="w-full px-3.5 py-2.5 border border-luxury-border/60 rounded-lg text-xs font-mono bg-white focus:outline-none focus:ring-1 focus:ring-luxury-gold"
                  />
                  <p className="text-[9px] text-gray-400 mt-1">Set 0 for no minimum restriction.</p>
                </div>

                <div>
                  <label className="block text-[10px] font-bold tracking-wider text-gray-600 uppercase mb-2">
                    Maximum Order Amount (INR)
                  </label>
                  <input
                    type="number"
                    value={form.maxOrderAmount ?? 500000}
                    onChange={(e) => setForm(prev => ({ ...prev, maxOrderAmount: Number(e.target.value) }))}
                    className="w-full px-3.5 py-2.5 border border-luxury-border/60 rounded-lg text-xs font-mono bg-white focus:outline-none focus:ring-1 focus:ring-luxury-gold"
                  />
                  <p className="text-[9px] text-gray-400 mt-1">Set higher threshold for COD or custom rules.</p>
                </div>
              </div>

              {/* Available Countries */}
              <div>
                <label className="block text-[10px] font-bold tracking-wider text-gray-600 uppercase mb-2">
                  Available Countries
                </label>
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {(form.availableCountries || []).map((c) => (
                    <span
                      key={c}
                      className="px-3 py-1 bg-luxury-black text-white rounded-full text-[11px] font-bold tracking-wide flex items-center gap-1.5 shadow-xs"
                    >
                      <span>{c}</span>
                      <button
                        type="button"
                        onClick={() => removeCountry(c)}
                        className="text-gray-300 hover:text-white cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[9px] font-bold text-gray-400 uppercase mr-1">Quick Add:</span>
                  {COUNTRY_PRESETS.map((cp) => (
                    <button
                      key={cp}
                      type="button"
                      onClick={() => addCountry(cp)}
                      disabled={(form.availableCountries || []).includes(cp)}
                      className="px-2.5 py-1 border border-gray-200 rounded text-[10px] font-semibold text-gray-600 hover:border-luxury-gold disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer bg-white"
                    >
                      + {cp}
                    </button>
                  ))}
                </div>
              </div>

              {/* Available States */}
              <div className="border-t border-luxury-border/30 pt-5">
                <label className="block text-[10px] font-bold tracking-wider text-gray-600 uppercase mb-2">
                  Available States / Regions
                </label>
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {(form.availableStates || []).map((s) => (
                    <span
                      key={s}
                      className="px-3 py-1 bg-luxury-gold text-luxury-black rounded-full text-[11px] font-bold tracking-wide flex items-center gap-1.5 shadow-xs"
                    >
                      <span>{s}</span>
                      <button
                        type="button"
                        onClick={() => removeState(s)}
                        className="text-luxury-black hover:text-black cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[9px] font-bold text-gray-400 uppercase mr-1">Quick Add:</span>
                  {STATE_PRESETS.map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => addState(sp)}
                      disabled={(form.availableStates || []).includes(sp)}
                      className="px-2.5 py-1 border border-gray-200 rounded text-[10px] font-semibold text-gray-600 hover:border-luxury-gold disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer bg-white"
                    >
                      + {sp}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: ADVANCED VERIFICATION RULES */}
          {activeTab === "advanced" && (
            <div className="space-y-6 animate-fade-in">
              <div className="border-b border-luxury-border/30 pb-3">
                <h3 className="text-xs font-serif font-bold tracking-wider text-luxury-black uppercase">
                  Advanced Order Verification & Approval Automation
                </h3>
                <p className="text-xs text-gray-500 font-sans mt-0.5">
                  Configure verification requirements for custom methods, UPI, and manual bank transfers.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Require Screenshot */}
                <div className="p-4 border border-luxury-border/50 rounded-xl bg-gray-50/50 flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold text-luxury-black uppercase block">
                      Require Payment Screenshot
                    </span>
                    <p className="text-[10px] text-gray-500 font-sans mt-1">
                      Prompt customer to upload a transaction receipt screenshot after checkout.
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-0.5">
                    <input
                      type="checkbox"
                      checked={form.requireScreenshot || false}
                      onChange={(e) => setForm(prev => ({ ...prev, requireScreenshot: e.target.checked }))}
                      className="sr-only peer"
                    />
                    <div className="w-10 h-5 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-luxury-black" />
                  </label>
                </div>

                {/* Require Transaction ID */}
                <div className="p-4 border border-luxury-border/50 rounded-xl bg-gray-50/50 flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold text-luxury-black uppercase block">
                      Require Transaction ID / UTR
                    </span>
                    <p className="text-[10px] text-gray-500 font-sans mt-1">
                      Customer must input 12-digit UPI reference or bank wire UTR number.
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-0.5">
                    <input
                      type="checkbox"
                      checked={form.requireTransactionId || false}
                      onChange={(e) => setForm(prev => ({ ...prev, requireTransactionId: e.target.checked }))}
                      className="sr-only peer"
                    />
                    <div className="w-10 h-5 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-luxury-black" />
                  </label>
                </div>

                {/* Auto Approve */}
                <div className="p-4 border border-luxury-border/50 rounded-xl bg-gray-50/50 flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold text-luxury-black uppercase block">
                      Auto Approve Orders
                    </span>
                    <p className="text-[10px] text-gray-500 font-sans mt-1">
                      Automatically mark order as PAID upon receiving webhook or instant notification.
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-0.5">
                    <input
                      type="checkbox"
                      checked={form.autoApprove || false}
                      onChange={(e) => setForm(prev => ({ ...prev, autoApprove: e.target.checked, manualVerification: !e.target.checked }))}
                      className="sr-only peer"
                    />
                    <div className="w-10 h-5 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600" />
                  </label>
                </div>

                {/* Manual Verification */}
                <div className="p-4 border border-luxury-border/50 rounded-xl bg-gray-50/50 flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold text-luxury-black uppercase block">
                      Manual Verification Required
                    </span>
                    <p className="text-[10px] text-gray-500 font-sans mt-1">
                      Keep order status as AWAITING_PAYMENT until admin inspects bank statement.
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-0.5">
                    <input
                      type="checkbox"
                      checked={form.manualVerification || false}
                      onChange={(e) => setForm(prev => ({ ...prev, manualVerification: e.target.checked, autoApprove: !e.target.checked }))}
                      className="sr-only peer"
                    />
                    <div className="w-10 h-5 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-luxury-black" />
                  </label>
                </div>

              </div>
            </div>
          )}

          {/* Test Connection Output Banner */}
          {testResult && (
            <div className={`p-4 border rounded-xl animate-slide-up flex items-start gap-3 ${
              testResult.success 
                ? "bg-emerald-50 border-emerald-200 text-emerald-900" 
                : "bg-red-50 border-red-200 text-red-900"
            }`}>
              {testResult.success ? (
                <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <XCircle size={18} className="text-red-600 shrink-0 mt-0.5" />
              )}
              <div className="flex-1">
                <h6 className="font-bold uppercase tracking-wider text-xs mb-1">
                  {testResult.success ? "Connection Verified" : "Validation Failed"}
                </h6>
                <p className="font-sans text-xs leading-relaxed">{testResult.message}</p>
              </div>
            </div>
          )}

        </div>

        {/* Footer Sticky Toolbar */}
        <div className="p-4 sm:p-5 bg-gray-50 border-t border-luxury-border/60 flex flex-wrap items-center justify-end gap-3 sm:gap-4 shrink-0">
          
          <button
            type="button"
            disabled={testing || saving}
            onClick={handleTest}
            className="px-5 py-2.5 border border-luxury-black bg-white hover:bg-luxury-black hover:text-white text-[10px] font-bold tracking-widest uppercase transition-all rounded-lg cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {testing ? <RefreshCw size={13} className="animate-spin" /> : <HelpCircle size={13} className="text-luxury-gold" />}
            <span>Test Connection</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2.5 border border-gray-300 rounded-lg text-xs font-bold uppercase tracking-wider text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
          >
            Cancel
          </button>

          {/* Save Draft Button (#11) */}
          <button
            type="button"
            disabled={saving}
            onClick={() => onSave(form, "draft")}
            className="px-5 py-2.5 border border-luxury-gold bg-luxury-cream/30 hover:bg-luxury-gold text-luxury-black text-xs font-bold tracking-wider uppercase transition-all rounded-lg cursor-pointer flex items-center gap-1.5 shadow-xs disabled:opacity-50"
          >
            {saving && <RefreshCw size={13} className="animate-spin" />}
            <span>Save Draft</span>
          </button>

          {/* Publish Button (#11) */}
          <button
            type="button"
            disabled={saving}
            onClick={() => onSave(form, "published")}
            className="px-6 py-2.5 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black text-xs font-bold tracking-widest uppercase transition-all rounded-lg cursor-pointer flex items-center gap-1.5 shadow-md disabled:opacity-50"
          >
            {saving && <RefreshCw size={13} className="animate-spin" />}
            <span>Publish Gateway</span>
          </button>

        </div>

      </div>
    </div>
  );
};
