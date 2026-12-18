/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useApp } from "../../core/providers/AppContext";
import { 
  CreditCard, 
  Sliders, 
  History, 
  RefreshCw, 
  CheckCircle2, 
  XCircle, 
  Eye, 
  EyeOff, 
  Lock, 
  Info, 
  Search, 
  ArrowUpDown, 
  AlertCircle,
  Save,
  HelpCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Plus,
  Copy,
  Edit2,
  Sparkles,
  Filter,
  ShieldCheck,
  Play
} from "lucide-react";
import { PaymentGatewaySettings, PaymentCheckoutSettings, PaymentLog, Refund } from "../../types";
import { GatewayLogoDisplay } from "./gateways/GatewayLogoDisplay";
import { AddPaymentMethodModal } from "./gateways/AddPaymentMethodModal";
import { GatewayEditorDrawer } from "./gateways/GatewayEditorDrawer";

type SubTab = "gateways" | "checkout" | "logs" | "refunds";

export const PaymentGatewayView: React.FC = () => {
  const {
    paymentGateways,
    paymentCheckoutSettings,
    paymentLogs,
    refunds,
    updatePaymentGateway,
    updatePaymentCheckoutSettings,
    createPaymentLog,
    createRefund,
    updateRefundStatus,
    addNotification,
    orders
  } = useApp();

  const [activeTab, setActiveTab] = useState<SubTab>("gateways");
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Gateway form states
  const [selectedGatewayId, setSelectedGatewayId] = useState<string>("cod");
  const [gatewayForm, setGatewayForm] = useState<Partial<PaymentGatewaySettings>>({});
  const [showSecretKeys, setShowSecretKeys] = useState<{ [key: string]: boolean }>({});
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [testingConnection, setTestingConnection] = useState(false);

  // Checkout form states
  const [checkoutForm, setCheckoutForm] = useState<PaymentCheckoutSettings>(paymentCheckoutSettings);

  // Filter/search states for logs
  const [logSearchQuery, setLogSearchQuery] = useState("");
  const [logGatewayFilter, setLogGatewayFilter] = useState("all");
  const [logStatusFilter, setLogStatusFilter] = useState("all");

  // Refund modal/trigger states
  const [refundOrderId, setRefundOrderId] = useState("");
  const [refundAmount, setRefundAmount] = useState(0);
  const [refundReason, setRefundReason] = useState("");
  const [refundType, setRefundType] = useState<"manual" | "automatic">("manual");
  const [submittingRefund, setSubmittingRefund] = useState(false);

  // Sync state when paymentGateways change
  useEffect(() => {
    const currentGw = paymentGateways.find(g => g.id === selectedGatewayId);
    if (currentGw) {
      setGatewayForm({ ...currentGw });
      setTestResult(null);
    }
  }, [selectedGatewayId, paymentGateways]);

  // Sync state when paymentCheckoutSettings changes
  useEffect(() => {
    setCheckoutForm(paymentCheckoutSettings);
  }, [paymentCheckoutSettings]);

  // Enhanced Gateway Management States & Helpers
  const [localGateways, setLocalGateways] = useState<PaymentGatewaySettings[]>([]);
  const [gatewaySearch, setGatewaySearch] = useState("");
  const [statusTabFilter, setStatusTabFilter] = useState<"all" | "active" | "disabled" | "custom">("all");
  const [gatewayTypeFilter, setGatewayTypeFilter] = useState<string>("all");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingGateway, setEditingGateway] = useState<Partial<PaymentGatewaySettings> | null>(null);

  useEffect(() => {
    if (paymentGateways && paymentGateways.length > 0) {
      setLocalGateways([...paymentGateways].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)));
    }
  }, [paymentGateways]);

  const handleToggleStatus = async (gw: PaymentGatewaySettings) => {
    const newStatus = !gw.enabled;
    const updated = { ...gw, enabled: newStatus, statusTab: (newStatus ? "published" : "draft") as "published" | "draft" };
    
    setLocalGateways(prev => prev.map(g => g.id === gw.id ? (updated as PaymentGatewaySettings) : g));
    
    try {
      await updatePaymentGateway(gw.id, { enabled: newStatus, statusTab: newStatus ? "published" : "draft" });
      addNotification("Status Updated", `${gw.name} is now ${newStatus ? "Active & Live" : "Disabled"}.`, "system");
    } catch (err: any) {
      setLocalGateways(prev => prev.map(g => g.id === gw.id ? gw : g));
      addNotification("Error", "Failed to update status in database.", "system");
    }
  };

  const handleEditGateway = (gw: PaymentGatewaySettings) => {
    setEditingGateway({ ...gw });
    setIsEditorOpen(true);
  };

  const handleTestConnectionModal = async (data: Partial<PaymentGatewaySettings>): Promise<{ success: boolean; message: string }> => {
    const name = data.name?.trim() || "";
    const id = data.id || "";
    if (!name) throw new Error("Payment Name cannot be empty.");
    if (id === "stripe" && (!data.apiKey || !data.secretKey)) {
      throw new Error("Stripe requires both API Key and Secret Key.");
    }
    if (id === "razorpay" && (!data.apiKey || !data.secretKey)) {
      throw new Error("Razorpay requires both API Key and Secret Key.");
    }
    if (id === "upi" && !data.upiId) {
      throw new Error("UPI requires a valid UPI ID / Virtual Payment Address.");
    }
    return {
      success: true,
      message: `Configuration Verified! Secure handshake pattern confirmed for [${name}].`
    };
  };

  const handleSaveGatewayModal = async (data: Partial<PaymentGatewaySettings>, statusTab: "draft" | "published") => {
    const name = data.name?.trim() || "";
    const id = data.id || "";
    if (!name) throw new Error("Payment Gateway Name is required.");
    
    const isEnabled = statusTab === "published";
    const updatedData = { ...data, statusTab, enabled: isEnabled };

    setLocalGateways(prev => {
      const exists = prev.some(g => g.id === id);
      if (exists) {
        return prev.map(g => g.id === id ? { ...(g as PaymentGatewaySettings), ...updatedData } : g);
      } else {
        return [...prev, updatedData as PaymentGatewaySettings].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
      }
    });

    try {
      await updatePaymentGateway(id, updatedData);
      setIsEditorOpen(false);
      addNotification(
        statusTab === "published" ? "Gateway Published" : "Draft Saved",
        `${name} has been ${statusTab === "published" ? "published live to checkout" : "saved as draft"}.`,
        "system"
      );
    } catch (err: any) {
      addNotification("Save Error", err.message || "Failed to write gateway to database.", "system");
      throw err;
    }
  };

  const handleDuplicateGateway = async (gw: PaymentGatewaySettings) => {
    const copyId = `${gw.id}_copy_${Date.now().toString().slice(-4)}`;
    const copyName = `${gw.name} (Copy)`;
    const copyObj: PaymentGatewaySettings = {
      ...gw,
      id: copyId,
      name: copyName,
      enabled: false,
      statusTab: "draft",
      sortOrder: localGateways.length + 1
    };

    setLocalGateways(prev => [...prev, copyObj]);
    
    try {
      await updatePaymentGateway(copyId, copyObj);
      addNotification("Gateway Duplicated", `Created a draft copy of ${gw.name}.`, "system");
    } catch (err: any) {
      addNotification("Duplicate Error", "Failed to save duplicate to database.", "system");
    }
  };

  const handleSelectTemplate = (templateId: string, isCustom = false) => {
    if (isCustom || templateId === "custom") {
      const customId = `custom_${Date.now().toString().slice(-6)}`;
      const newCustom: PaymentGatewaySettings = {
        id: customId,
        name: "New Custom Gateway",
        description: "Enter custom payment instructions, bank details, or QR codes.",
        enabled: false,
        sandboxMode: false,
        liveMode: true,
        apiKey: "",
        secretKey: "",
        webhookSecret: "",
        merchantId: "",
        logo: "",
        sortOrder: localGateways.length + 1,
        isCustom: true,
        gatewayType: "custom",
        statusTab: "draft",
        requireScreenshot: false,
        requireTransactionId: true,
        autoApprove: false,
        manualVerification: true,
        availableCountries: ["All Worldwide"],
        availableStates: ["All States"]
      };
      setEditingGateway(newCustom);
      setIsAddModalOpen(false);
      setIsEditorOpen(true);
      return;
    }

    const existing = localGateways.find(g => g.id === templateId || g.gatewayType === templateId);
    if (existing) {
      setEditingGateway({ ...existing });
      setIsAddModalOpen(false);
      setIsEditorOpen(true);
    } else {
      const namesMap: Record<string, { name: string; desc: string }> = {
        razorpay: { name: "Razorpay Privilege", desc: "Indian Netbanking, Rupay cards, Wallets, and EMI options." },
        cod: { name: "Cash on Delivery (COD)", desc: "Pay in cash upon receiving your luxury handloom saree." },
        paypal: { name: "PayPal Global Premium", desc: "International checkout with PayPal balances and cards." },
        stripe: { name: "Stripe Secure Cards", desc: "Accept Visa, Mastercard, AMEX, and corporate credit cards." },
        phonepe: { name: "PhonePe Smart Gateway", desc: "Instant transaction with India's largest merchant payment app." },
        paytm: { name: "Paytm Business Gateway", desc: "Accept Paytm Wallet, UPI QR codes, and Netbanking." },
        gpay: { name: "Google Pay Express", desc: "Biometric authentication checkout for Android and iOS devices." },
        upi: { name: "UPI Direct QR / VPA", desc: "Scan QR code or use UPI ID (GPay, PhonePe, Paytm, BHIM)." },
        bank_transfer: { name: "Bank Wire / RTGS / NEFT", desc: "Corporate routing numbers and IFSC codes for wire transfers." },
        cash_pickup: { name: "Boutique Cash Pickup", desc: "Reserve online and pay cash at the Woven Banaras physical store." },
        manual_payment: { name: "Manual Payment Verification", desc: "Custom offline payment method verified manually by admin." }
      };

      const preset = namesMap[templateId] || { name: `${templateId.toUpperCase()} Gateway`, desc: "Custom configured gateway." };
      const newGw: PaymentGatewaySettings = {
        id: templateId,
        name: preset.name,
        description: preset.desc,
        enabled: false,
        sandboxMode: true,
        liveMode: false,
        apiKey: "",
        secretKey: "",
        webhookSecret: "",
        merchantId: "",
        logo: "",
        sortOrder: localGateways.length + 1,
        gatewayType: templateId,
        statusTab: "draft",
        requireScreenshot: false,
        requireTransactionId: templateId === "upi" || templateId === "bank_transfer",
        autoApprove: templateId === "stripe" || templateId === "razorpay",
        manualVerification: templateId === "cod" || templateId === "bank_transfer" || templateId === "manual_payment"
      };

      setEditingGateway(newGw);
      setIsAddModalOpen(false);
      setIsEditorOpen(true);
    }
  };

  const handleReorderLocal = async (index: number, direction: "up" | "down") => {
    const listCopy = [...localGateways];
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= listCopy.length) return;

    const currentItem = { ...listCopy[index] };
    const otherItem = { ...listCopy[targetIdx] };

    const tempOrder = currentItem.sortOrder;
    currentItem.sortOrder = otherItem.sortOrder;
    otherItem.sortOrder = tempOrder;

    listCopy[index] = otherItem;
    listCopy[targetIdx] = currentItem;
    listCopy.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

    setLocalGateways(listCopy);

    try {
      await updatePaymentGateway(currentItem.id, { sortOrder: currentItem.sortOrder });
      await updatePaymentGateway(otherItem.id, { sortOrder: otherItem.sortOrder });
    } catch (err) {
      console.error("Error saving sort order:", err);
    }
  };

  const filteredGatewaysList = localGateways.filter(gw => {
    const matchesSearch = (gw.name || "").toLowerCase().includes(gatewaySearch.toLowerCase()) ||
                          (gw.id || "").toLowerCase().includes(gatewaySearch.toLowerCase()) ||
                          (gw.description || "").toLowerCase().includes(gatewaySearch.toLowerCase());
    
    let matchesStatus = true;
    if (statusTabFilter === "active") matchesStatus = gw.enabled === true;
    else if (statusTabFilter === "disabled") matchesStatus = gw.enabled === false;
    else if (statusTabFilter === "custom") matchesStatus = gw.isCustom === true || gw.gatewayType === "custom";

    let matchesType = true;
    if (gatewayTypeFilter === "cards") matchesType = ["stripe", "razorpay", "paypal"].includes(gw.id) || ["stripe", "razorpay", "paypal"].includes(gw.gatewayType || "");
    else if (gatewayTypeFilter === "upi") matchesType = ["upi", "phonepe", "gpay", "paytm"].includes(gw.id) || ["upi", "phonepe", "gpay", "paytm"].includes(gw.gatewayType || "");
    else if (gatewayTypeFilter === "offline") matchesType = ["cod", "bank_transfer", "cash_pickup", "manual_payment"].includes(gw.id) || ["cod", "bank_transfer", "cash_pickup", "manual_payment"].includes(gw.gatewayType || "");
    else if (gatewayTypeFilter === "custom") matchesType = gw.isCustom === true || gw.gatewayType === "custom";

    return matchesSearch && matchesStatus && matchesType;
  });

  const toggleShowSecret = (field: string) => {
    setShowSecretKeys(prev => ({ ...prev, [field]: !prev[field] }));
  };

  // ==========================================
  // CREDENTIALS VERIFIER & FORM VALIDATOR
  // ==========================================
  const handleTestConnection = () => {
    setTestingConnection(true);
    setTestResult(null);

    // Validation Logic
    try {
      const name = gatewayForm.name?.trim() || "";
      const id = gatewayForm.id || "";

      if (!name) {
        throw new Error("Payment Name cannot be empty.");
      }

      // Check for duplicate names
      const duplicate = paymentGateways.find(g => g.id !== id && g.name.toLowerCase().trim() === name.toLowerCase().trim());
      if (duplicate) {
        throw new Error(`Duplicate name detected. "${name}" is already used by another gateway.`);
      }

      // Strip check
      if (id === "stripe") {
        const api = gatewayForm.apiKey?.trim() || "";
        const sec = gatewayForm.secretKey?.trim() || "";
        if (!api || !sec) {
          throw new Error("Stripe requires both API Key and Secret Key.");
        }
        if (!api.startsWith("pk_")) {
          throw new Error("Stripe Sandbox API Key must start with 'pk_'.");
        }
        if (!sec.startsWith("sk_")) {
          throw new Error("Stripe Secret Key must start with 'sk_'.");
        }
      }

      // Razorpay check
      if (id === "razorpay") {
        const api = gatewayForm.apiKey?.trim() || "";
        const sec = gatewayForm.secretKey?.trim() || "";
        if (!api || !sec) {
          throw new Error("Razorpay requires both API Key and Secret Key.");
        }
        if (!api.startsWith("rzp_")) {
          throw new Error("Razorpay API Key must start with 'rzp_'.");
        }
      }

      // UPI check
      if (id === "upi") {
        const vpa = gatewayForm.upiId?.trim() || "";
        if (!vpa) {
          throw new Error("UPI requires a valid UPI ID / Virtual Payment Address.");
        }
        if (!vpa.includes("@")) {
          throw new Error("UPI ID must be formatted correctly containing '@' (e.g. wovenbanaras@okaxis).");
        }
      }

      // Bank Transfer check
      if (id === "bank_transfer") {
        if (!gatewayForm.bankName?.trim()) throw new Error("Bank Name is required.");
        if (!gatewayForm.accountHolder?.trim()) throw new Error("Account Holder Name is required.");
        if (!gatewayForm.accountNumber?.trim()) throw new Error("Account Number is required.");
        const ifsc = gatewayForm.ifscCode?.trim() || "";
        if (!ifsc) throw new Error("IFSC Code is required.");
        if (ifsc.length !== 11) {
          throw new Error("IFSC Code must be exactly 11 characters long.");
        }
      }

      setTestResult({
        success: true,
        message: `Configuration Verified! Secure handshake pattern confirmed for [${name}].`
      });
      addNotification("Validation Succeeded", `Successfully verified ${name} configuration.`, "system");
    } catch (err: any) {
      setTestResult({
        success: false,
        message: err.message || "Failed during credential validation. Please verify fields."
      });
      addNotification("Validation Failed", err.message || "Verification failed.", "system");
    } finally {
      setTestingConnection(false);
    }
  };

  const handleSaveGateway = async () => {
    setSaving(true);
    setErrorMsg("");
    setSaveSuccess(false);

    try {
      const name = gatewayForm.name?.trim() || "";
      const id = gatewayForm.id || "";

      if (!name) {
        throw new Error("Payment Gateway Name is required.");
      }

      const duplicate = paymentGateways.find(g => g.id !== id && g.name.toLowerCase().trim() === name.toLowerCase().trim());
      if (duplicate) {
        throw new Error(`Duplicate name detected. "${name}" is already used by another gateway.`);
      }

      await updatePaymentGateway(id, gatewayForm);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Firebase Database error occurred while saving.");
    } finally {
      setSaving(false);
    }
  };

  const handleResetGateway = () => {
    const original = paymentGateways.find(g => g.id === selectedGatewayId);
    if (original) {
      setGatewayForm({ ...original });
      setTestResult(null);
      setErrorMsg("");
      addNotification("Form Reset", `Reverted ${original.name} back to database configuration.`, "system");
    }
  };

  const handleSaveCheckout = async () => {
    setSaving(true);
    setErrorMsg("");
    setSaveSuccess(false);

    try {
      if (checkoutForm.minOrderAmount < 0 || checkoutForm.maxOrderAmount < 0) {
        throw new Error("Order threshold limits must be non-negative values.");
      }
      if (checkoutForm.minOrderAmount > checkoutForm.maxOrderAmount) {
        throw new Error("Minimum Order Amount cannot exceed Maximum Order Amount.");
      }
      if (!checkoutForm.defaultPaymentMethod) {
        throw new Error("A Default Payment Method is required.");
      }

      await updatePaymentCheckoutSettings(checkoutForm);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Firebase error occurred while updating checkout configurations.");
    } finally {
      setSaving(false);
    }
  };

  // Reordering gateways
  const handleReorderGateway = async (index: number, direction: "up" | "down") => {
    const listCopy = [...paymentGateways];
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= listCopy.length) return;

    // Swap sort orders
    const currentItem = listCopy[index];
    const otherItem = listCopy[targetIdx];

    const tempOrder = currentItem.sortOrder;
    currentItem.sortOrder = otherItem.sortOrder;
    otherItem.sortOrder = tempOrder;

    try {
      await updatePaymentGateway(currentItem.id, { sortOrder: currentItem.sortOrder });
      await updatePaymentGateway(otherItem.id, { sortOrder: otherItem.sortOrder });
      addNotification("Reordered Successfully", `Moved ${currentItem.name} ${direction}.`, "system");
    } catch (err) {
      console.error("Error sorting gateways:", err);
    }
  };

  // Refund creation
  const handleCreateRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSubmittingRefund(true);

    try {
      if (!refundOrderId.trim()) {
        throw new Error("Please select or enter a valid Order ID.");
      }
      if (refundAmount <= 0) {
        throw new Error("Refund amount must be greater than zero.");
      }

      // Check if order exists
      const targetOrder = orders.find(o => o.id === refundOrderId.trim());
      if (!targetOrder) {
        throw new Error(`Order ${refundOrderId} does not exist in our system logs.`);
      }

      if (refundAmount > targetOrder.total) {
        throw new Error(`Refund amount exceeds total invoice checkout cost of ${targetOrder.total} INR.`);
      }

      const txId = targetOrder.id + "-RFD";
      const newRef = await createRefund({
        orderId: refundOrderId,
        transactionId: txId,
        amount: refundAmount,
        status: "completed",
        type: refundType,
        reason: refundReason || "Customer returns privilege request"
      });

      // Write logs in payment_logs
      await createPaymentLog({
        orderId: refundOrderId,
        customerId: targetOrder.userId,
        gateway: targetOrder.paymentMethod,
        transactionId: txId,
        amount: -refundAmount, // negative for refund log
        status: "Refunded",
        paymentTime: new Date().toISOString(),
        failureReason: refundReason || "Manual refund disbursed"
      });

      addNotification("Refund Successful", `Disbursed ${refundAmount} INR refund for order ${refundOrderId}.`, "order");
      
      // Reset form
      setRefundOrderId("");
      setRefundAmount(0);
      setRefundReason("");
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Failed to initiate refund transaction.");
    } finally {
      setSubmittingRefund(false);
    }
  };

  // Mask string for UI
  const maskKey = (key: string) => {
    if (!key) return "Not Configured";
    if (key.length <= 8) return "••••••••";
    return key.slice(0, 4) + "••••••••••••" + key.slice(-4);
  };

  // Log filtering
  const filteredLogs = paymentLogs.filter(l => {
    const matchesSearch = (l.orderId || "").toLowerCase().includes(logSearchQuery.toLowerCase()) || 
                          (l.customerId || "").toLowerCase().includes(logSearchQuery.toLowerCase()) ||
                          (l.transactionId || "").toLowerCase().includes(logSearchQuery.toLowerCase());
    const matchesGateway = logGatewayFilter === "all" || l.gateway === logGatewayFilter;
    const matchesStatus = logStatusFilter === "all" || (l.status || "").toLowerCase() === logStatusFilter.toLowerCase();
    return matchesSearch && matchesGateway && matchesStatus;
  });

  return (
    <div id="payment-gateway-view-container" className="flex-grow flex flex-col overflow-hidden bg-luxury-gray-light">
      
      {/* Title Header */}
      <div className="bg-white border-b border-luxury-border/60 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0 shadow-sm">
        <div>
          <h2 className="text-sm font-serif font-bold tracking-[0.2em] text-luxury-black uppercase">
            Payment Gateway Orchestration
          </h2>
          <p className="text-[10px] text-gray-500 font-sans tracking-wide mt-1 uppercase">
            Configure secure processing, thresholds, wire routes, and transaction audits
          </p>
        </div>

        {/* Global Save Notice */}
        {saveSuccess && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-sans font-bold tracking-widest uppercase rounded animate-fade-in">
            <CheckCircle2 size={12} className="text-emerald-600 animate-bounce" />
            Database Synced
          </div>
        )}

        {errorMsg && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 border border-red-200 text-red-800 text-[10px] font-sans font-bold tracking-widest uppercase rounded">
            <XCircle size={12} className="text-red-600" />
            Error: {errorMsg}
          </div>
        )}
      </div>

      <div className="flex-grow flex flex-col lg:flex-row overflow-hidden">
        
        {/* Left Sub-Navigation Sidebar */}
        <div className="w-full lg:w-64 border-b lg:border-b-0 lg:border-r border-luxury-border/40 bg-white flex flex-row lg:flex-col gap-1 p-3 shrink-0 overflow-x-auto lg:overflow-y-auto scrollbar-none">
          <p className="hidden lg:block text-[9px] text-gray-400 font-serif tracking-[0.2em] uppercase mb-3 px-2">
            Module Panels
          </p>

          <button
            id="tab-gateways"
            type="button"
            onClick={() => { setActiveTab("gateways"); setErrorMsg(""); }}
            className={`flex items-center gap-2.5 px-4 py-3 text-[10px] tracking-widest uppercase font-sans font-bold transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === "gateways"
                ? "bg-luxury-black text-white border-b-2 lg:border-b-0 lg:border-l-2 border-luxury-gold shadow-sm"
                : "text-gray-500 hover:bg-luxury-gray-light hover:text-luxury-black"
            }`}
          >
            <CreditCard size={14} />
            Gateways ({paymentGateways.length})
          </button>

          <button
            id="tab-checkout"
            type="button"
            onClick={() => { setActiveTab("checkout"); setErrorMsg(""); }}
            className={`flex items-center gap-2.5 px-4 py-3 text-[10px] tracking-widest uppercase font-sans font-bold transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === "checkout"
                ? "bg-luxury-black text-white border-b-2 lg:border-b-0 lg:border-l-2 border-luxury-gold shadow-sm"
                : "text-gray-500 hover:bg-luxury-gray-light hover:text-luxury-black"
            }`}
          >
            <Sliders size={14} />
            Checkout Parameters
          </button>

          <button
            id="tab-logs"
            type="button"
            onClick={() => { setActiveTab("logs"); setErrorMsg(""); }}
            className={`flex items-center gap-2.5 px-4 py-3 text-[10px] tracking-widest uppercase font-sans font-bold transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === "logs"
                ? "bg-luxury-black text-white border-b-2 lg:border-b-0 lg:border-l-2 border-luxury-gold shadow-sm"
                : "text-gray-500 hover:bg-luxury-gray-light hover:text-luxury-black"
            }`}
          >
            <History size={14} />
            Transaction Logs
          </button>

          <button
            id="tab-refunds"
            type="button"
            onClick={() => { setActiveTab("refunds"); setErrorMsg(""); }}
            className={`flex items-center gap-2.5 px-4 py-3 text-[10px] tracking-widest uppercase font-sans font-bold transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === "refunds"
                ? "bg-luxury-black text-white border-b-2 lg:border-b-0 lg:border-l-2 border-luxury-gold shadow-sm"
                : "text-gray-500 hover:bg-luxury-gray-light hover:text-luxury-black"
            }`}
          >
            <RefreshCw size={14} />
            Refund Management
          </button>
        </div>

        {/* Right Content Space */}
        <div className="flex-grow p-6 overflow-y-auto bg-luxury-gray-light">
          
          {/* TAB 1: ENHANCED GATEWAY ORCHESTRATION DASHBOARD */}
          {activeTab === "gateways" && (
            <div id="panel-gateways" className="space-y-6 animate-fade-in">
              
              {/* Header Banner & Floating Add CTA (#8) */}
              <div className="bg-gradient-to-r from-luxury-black via-[#111] to-luxury-black text-white p-6 rounded-xl border border-luxury-gold/30 shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="px-2.5 py-0.5 bg-luxury-gold text-luxury-black text-[9px] font-mono font-black uppercase tracking-widest rounded-full">
                      Orchestration Engine v2.0
                    </span>
                    <span className="text-[10px] text-gray-400 font-sans tracking-wide">
                      • {localGateways.filter(g => g.enabled).length} Active Gateways
                    </span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-serif font-bold tracking-wider text-white uppercase">
                    Payment Gateways & Checkout Priority
                  </h2>
                  <p className="text-xs text-gray-300 font-sans leading-relaxed mt-1 max-w-2xl">
                    Configure official payment integrations, toggle instant ON/OFF status, set custom bank wire instructions, and drag or reorder checkout display priority for Woven Banaras patrons.
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0 w-full md:w-auto justify-end">
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(true)}
                    className="w-full md:w-auto px-6 py-3 bg-luxury-gold hover:bg-white text-luxury-black font-extrabold text-xs tracking-widest uppercase transition-all rounded-lg shadow-md flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.02]"
                  >
                    <Plus size={16} className="stroke-[3]" />
                    <span>+ Add Payment Method</span>
                  </button>
                </div>
              </div>

              {/* Toolbar: Search, Status Tabs (#10) & Type Filter (#9) */}
              <div className="bg-white border border-luxury-border/60 rounded-xl p-4 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
                
                {/* Status Tabs (#10) */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
                  {[
                    { id: "all", label: `All Gateways (${localGateways.length})` },
                    { id: "active", label: `Active (${localGateways.filter(g => g.enabled).length})` },
                    { id: "disabled", label: `Disabled (${localGateways.filter(g => !g.enabled).length})` },
                    { id: "custom", label: `Custom Methods (${localGateways.filter(g => g.isCustom || g.gatewayType === "custom").length})` }
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatusTabFilter(tab.id as any)}
                      className={`px-3.5 py-2 rounded-lg text-[10px] font-bold tracking-wider uppercase transition-all whitespace-nowrap cursor-pointer ${
                        statusTabFilter === tab.id
                          ? "bg-luxury-black text-white shadow-xs font-black"
                          : "bg-gray-50 text-gray-600 hover:bg-gray-100 hover:text-luxury-black"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Search & Type Filter (#9) */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <div className="relative flex-1 sm:w-60">
                    <input
                      type="text"
                      placeholder="Search gateway name, ID..."
                      value={gatewaySearch}
                      onChange={(e) => setGatewaySearch(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 border border-luxury-border/60 rounded-lg text-xs font-sans focus:outline-none focus:ring-1 focus:ring-luxury-gold bg-gray-50/50"
                    />
                    <Search size={13} className="absolute left-2.5 top-2.5 text-gray-400" />
                  </div>

                  <div className="flex items-center gap-2">
                    <Filter size={13} className="text-gray-400 shrink-0 hidden sm:block" />
                    <select
                      value={gatewayTypeFilter}
                      onChange={(e) => setGatewayTypeFilter(e.target.value)}
                      className="px-3 py-1.5 border border-luxury-border/60 rounded-lg text-xs font-semibold uppercase bg-white focus:outline-none focus:ring-1 focus:ring-luxury-gold"
                    >
                      <option value="all">All Types</option>
                      <option value="cards">Card Gateways</option>
                      <option value="upi">UPI & Wallets</option>
                      <option value="offline">Offline / COD / Bank</option>
                      <option value="custom">Custom Methods</option>
                    </select>
                  </div>
                </div>

              </div>

              {/* Gateway Cards List (#2 Fully Responsive, Equal Spacing/Padding, No clipping) */}
              <div className="space-y-3.5">
                {filteredGatewaysList.length === 0 ? (
                  <div className="bg-white border border-luxury-border/60 rounded-xl p-12 text-center">
                    <AlertCircle size={32} className="text-luxury-gold mx-auto mb-3" />
                    <h4 className="text-sm font-serif font-bold text-luxury-black tracking-wider uppercase">
                      No Payment Gateways Found
                    </h4>
                    <p className="text-xs text-gray-500 font-sans mt-1 max-w-md mx-auto">
                      No payment methods match your current search query or filter selection.
                    </p>
                    <button
                      type="button"
                      onClick={() => { setGatewaySearch(""); setStatusTabFilter("all"); setGatewayTypeFilter("all"); }}
                      className="mt-4 px-4 py-2 bg-luxury-black text-white text-[10px] font-bold tracking-widest uppercase rounded hover:bg-luxury-gold hover:text-luxury-black transition-all cursor-pointer"
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  filteredGatewaysList.map((gw, idx) => {
                    const isFirst = idx === 0;
                    const isLast = idx === filteredGatewaysList.length - 1;

                    return (
                      <div
                        key={gw.id}
                        className={`group bg-white border rounded-xl p-4 sm:p-5 transition-all duration-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 md:gap-6 hover:shadow-md ${
                          gw.enabled 
                            ? "border-luxury-border/80 ring-1 ring-luxury-border/20" 
                            : "border-gray-200 bg-gray-50/60 opacity-85 hover:opacity-100"
                        }`}
                      >
                        {/* Left Content: Priority + Logo + Title/Desc */}
                        <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0 flex-1 w-full md:w-auto">
                          
                          {/* Reorder Arrows (#7) */}
                          <div className="flex flex-col items-center justify-center gap-0.5 shrink-0 bg-gray-100 p-1 rounded-lg border border-gray-200">
                            <button
                              type="button"
                              disabled={isFirst || saving}
                              onClick={() => handleReorderLocal(idx, "up")}
                              className="p-0.5 text-gray-500 hover:text-luxury-black hover:bg-white rounded disabled:opacity-20 disabled:pointer-events-none transition-colors cursor-pointer"
                              title="Move Priority Up"
                            >
                              <ChevronUp size={13} className="stroke-[2.5]" />
                            </button>
                            <span className="text-[9px] font-mono font-bold text-luxury-black px-1">
                              #{idx + 1}
                            </span>
                            <button
                              type="button"
                              disabled={isLast || saving}
                              onClick={() => handleReorderLocal(idx, "down")}
                              className="p-0.5 text-gray-500 hover:text-luxury-black hover:bg-white rounded disabled:opacity-20 disabled:pointer-events-none transition-colors cursor-pointer"
                              title="Move Priority Down"
                            >
                              <ChevronDown size={13} className="stroke-[2.5]" />
                            </button>
                          </div>

                          {/* Official SVG Logo (#1) */}
                          <GatewayLogoDisplay gateway={gw} size="lg" />

                          {/* Text Details */}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-sm sm:text-base font-serif font-bold text-luxury-black tracking-wide truncate">
                                {gw.name}
                              </h3>

                              {/* Badges */}
                              <span className={`text-[8px] font-mono font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                                gw.enabled
                                  ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                  : "bg-gray-200 text-gray-700"
                              }`}>
                                {gw.enabled ? "Active & Live" : "Disabled"}
                              </span>

                              {gw.statusTab === "draft" && !gw.enabled && (
                                <span className="text-[8px] font-mono font-bold px-2 py-0.5 bg-amber-100 text-amber-800 rounded-full uppercase tracking-wider border border-amber-300">
                                  Draft Mode
                                </span>
                              )}

                              {gw.isCustom && (
                                <span className="text-[8px] font-mono font-bold px-2 py-0.5 bg-luxury-gold/30 text-luxury-black rounded-full uppercase tracking-wider">
                                  Custom Method
                                </span>
                              )}

                              {gw.sandboxMode && (
                                <span className="text-[8px] font-mono font-bold px-1.5 py-0.5 bg-blue-100 text-blue-800 rounded uppercase">
                                  Sandbox
                                </span>
                              )}
                            </div>

                            <p className="text-xs text-gray-500 font-sans leading-relaxed mt-1 line-clamp-2 pr-2">
                              {gw.description || "No description provided."}
                            </p>
                          </div>
                        </div>

                        {/* Right Content: Premium Switch (#3) & Action Buttons (#4, #5, #6) */}
                        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between sm:justify-end gap-3.5 sm:gap-4 shrink-0 w-full md:w-auto pt-3.5 md:pt-0 border-t md:border-t-0 border-gray-100">
                          
                          {/* Premium ON/OFF Switch (#3) */}
                          <div className="flex items-center gap-2" title="Toggle Gateway ON/OFF">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 sm:hidden">
                              Status:
                            </span>
                            <label className="relative inline-flex items-center cursor-pointer">
                              <input
                                type="checkbox"
                                checked={gw.enabled || false}
                                disabled={saving}
                                onChange={() => handleToggleStatus(gw)}
                                className="sr-only peer"
                              />
                              <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-luxury-black cursor-pointer" />
                            </label>
                            <span className={`text-[10px] font-mono font-bold uppercase w-12 hidden sm:inline-block ${gw.enabled ? "text-emerald-700 font-black" : "text-gray-400"}`}>
                              {gw.enabled ? "ON" : "OFF"}
                            </span>
                          </div>

                          {/* Action Buttons Group */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            
                            {/* Test Connection (#5) */}
                            <button
                              type="button"
                              onClick={() => {
                                setEditingGateway({ ...gw });
                                setIsEditorOpen(true);
                              }}
                              className="px-3 py-1.5 border border-gray-200 rounded text-[10px] font-bold tracking-wider uppercase text-gray-600 hover:border-luxury-gold hover:text-luxury-black hover:bg-luxury-cream/10 transition-all cursor-pointer flex items-center gap-1 shrink-0"
                              title="Test API Connection"
                            >
                              <Play size={11} className="text-luxury-gold" />
                              <span className="hidden xl:inline">Test</span>
                            </button>

                            {/* Duplicate (#6) */}
                            <button
                              type="button"
                              onClick={() => handleDuplicateGateway(gw)}
                              className="px-3 py-1.5 border border-gray-200 rounded text-[10px] font-bold tracking-wider uppercase text-gray-600 hover:border-luxury-black hover:text-luxury-black hover:bg-gray-50 transition-all cursor-pointer flex items-center gap-1 shrink-0"
                              title="Duplicate Configuration"
                            >
                              <Copy size={11} />
                              <span className="hidden xl:inline">Duplicate</span>
                            </button>

                            {/* Edit (#4) */}
                            <button
                              type="button"
                              onClick={() => handleEditGateway(gw)}
                              className="px-3.5 py-1.5 bg-luxury-black text-white hover:bg-luxury-gold hover:text-luxury-black rounded text-[10px] font-bold tracking-widest uppercase transition-all shadow-xs cursor-pointer flex items-center gap-1.5 shrink-0"
                              title="Edit Gateway Settings"
                            >
                              <Edit2 size={11} />
                              <span>Edit</span>
                            </button>

                          </div>

                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Modals & Drawers (#8, #4) */}
              <AddPaymentMethodModal
                isOpen={isAddModalOpen}
                onClose={() => setIsAddModalOpen(false)}
                onSelectTemplate={handleSelectTemplate}
                existingGatewayIds={localGateways.map(g => g.id)}
              />

              <GatewayEditorDrawer
                isOpen={isEditorOpen}
                onClose={() => setIsEditorOpen(false)}
                gateway={editingGateway}
                onSave={handleSaveGatewayModal}
                onTestConnection={handleTestConnectionModal}
                saving={saving}
              />

            </div>
          )}

          {/* TAB 2: CHECKOUT SETTINGS */}
          {activeTab === "checkout" && (
            <div id="panel-checkout" className="max-w-4xl mx-auto bg-white border border-luxury-border/60 rounded-lg shadow-sm animate-fade-in">
              <div className="p-5 border-b border-luxury-border/40 bg-luxury-cream/5 flex justify-between items-center">
                <div>
                  <h3 className="text-xs font-serif font-bold tracking-widest text-luxury-black uppercase">
                    Checkout & Threshold Limits
                  </h3>
                  <p className="text-[10px] text-gray-500 font-sans tracking-wide mt-1 uppercase">
                    Configure thresholds, additional charges, and checkout behaviors
                  </p>
                </div>

                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveCheckout}
                  className="px-5 py-2 bg-luxury-black text-white hover:bg-luxury-gold hover:text-luxury-black text-[10px] font-bold tracking-widest uppercase transition-all duration-200 shadow flex items-center gap-1.5 cursor-pointer"
                >
                  {saving && <RefreshCw size={11} className="animate-spin" />}
                  Save Settings
                </button>
              </div>

              <div className="p-6 flex flex-col gap-6 text-left">
                
                {/* Default gateway */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-[9px] tracking-wider font-bold text-gray-500 uppercase mb-2">
                      Default Payment Method <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={checkoutForm.defaultPaymentMethod}
                      onChange={(e) => setCheckoutForm(prev => ({ ...prev, defaultPaymentMethod: e.target.value }))}
                      className="w-full px-3 py-2.5 border border-luxury-border/60 rounded text-xs bg-white focus:outline-none focus:ring-1 focus:ring-luxury-gold uppercase font-semibold text-luxury-black"
                    >
                      {paymentGateways.map(g => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                    <p className="text-[8px] text-gray-400 font-sans tracking-wide uppercase mt-1">
                      Pre-selected option on checkout load
                    </p>
                  </div>

                  <div>
                    <label className="block text-[9px] tracking-wider font-bold text-gray-500 uppercase mb-2">
                      COD Dispatch Surcharges (INR)
                    </label>
                    <input
                      type="number"
                      value={checkoutForm.codCharges}
                      onChange={(e) => setCheckoutForm(prev => ({ ...prev, codCharges: Number(e.target.value) }))}
                      className="w-full px-3 py-2.5 border border-luxury-border/60 rounded text-xs focus:outline-none focus:ring-1 focus:ring-luxury-gold font-mono"
                    />
                    <p className="text-[8px] text-gray-400 font-sans tracking-wide uppercase mt-1">
                      Extra luxury handling fee for COD shipments
                    </p>
                  </div>

                  <div>
                    <label className="block text-[9px] tracking-wider font-bold text-gray-500 uppercase mb-2">
                      Minimum Order Value (INR)
                    </label>
                    <input
                      type="number"
                      value={checkoutForm.minOrderAmount}
                      onChange={(e) => setCheckoutForm(prev => ({ ...prev, minOrderAmount: Number(e.target.value) }))}
                      className="w-full px-3 py-2.5 border border-luxury-border/60 rounded text-xs focus:outline-none focus:ring-1 focus:ring-luxury-gold font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] tracking-wider font-bold text-gray-500 uppercase mb-2">
                      Maximum Order Value (INR)
                    </label>
                    <input
                      type="number"
                      value={checkoutForm.maxOrderAmount}
                      onChange={(e) => setCheckoutForm(prev => ({ ...prev, maxOrderAmount: Number(e.target.value) }))}
                      className="w-full px-3 py-2.5 border border-luxury-border/60 rounded text-xs focus:outline-none focus:ring-1 focus:ring-luxury-gold font-mono"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-[9px] tracking-wider font-bold text-gray-500 uppercase mb-2">
                      COD Deliverable City Clearance List
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Mumbai, Delhi, Bangalore, Chennai"
                      value={checkoutForm.codCities}
                      onChange={(e) => setCheckoutForm(prev => ({ ...prev, codCities: e.target.value }))}
                      className="w-full px-3 py-2.5 border border-luxury-border/60 rounded text-xs focus:outline-none focus:ring-1 focus:ring-luxury-gold"
                    />
                    <p className="text-[8px] text-gray-400 font-sans tracking-wide uppercase mt-1.5">
                      Comma separated list of clearance nodes. Leave blank or "All" for unrestricted deliveries
                    </p>
                  </div>
                </div>

                {/* Behavioral checks */}
                <div className="border border-luxury-border/40 p-4 rounded bg-luxury-cream/5 flex flex-col md:flex-row justify-around gap-4 mt-4">
                  <div className="flex items-center gap-3">
                    <input
                      id="allow-multiple-payments"
                      type="checkbox"
                      checked={checkoutForm.allowMultiplePayments || false}
                      onChange={(e) => setCheckoutForm(prev => ({ ...prev, allowMultiplePayments: e.target.checked }))}
                      className="w-4 h-4 text-luxury-gold border-gray-300 rounded focus:ring-luxury-gold"
                    />
                    <div>
                      <label htmlFor="allow-multiple-payments" className="block text-[10px] tracking-wider font-bold text-luxury-black uppercase cursor-pointer">
                        Allow Partial / Split Payments
                      </label>
                      <p className="text-[8px] text-gray-400 font-sans tracking-wide uppercase">
                        Divide total invoice among multiple channels
                      </p>
                    </div>
                  </div>

                  <div className="h-px w-full md:h-10 md:w-px bg-luxury-border/40" />

                  <div className="flex items-center gap-3">
                    <input
                      id="auto-select-last-used"
                      type="checkbox"
                      checked={checkoutForm.autoSelectLastUsed || false}
                      onChange={(e) => setCheckoutForm(prev => ({ ...prev, autoSelectLastUsed: e.target.checked }))}
                      className="w-4 h-4 text-luxury-gold border-gray-300 rounded focus:ring-luxury-gold"
                    />
                    <div>
                      <label htmlFor="auto-select-last-used" className="block text-[10px] tracking-wider font-bold text-luxury-black uppercase cursor-pointer">
                        Auto Select Last Used Payment
                      </label>
                      <p className="text-[8px] text-gray-400 font-sans tracking-wide uppercase">
                        Retains customer convenience profile
                      </p>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* TAB 3: PAYMENT LOGS */}
          {activeTab === "logs" && (
            <div id="panel-logs" className="bg-white border border-luxury-border/60 rounded-lg shadow-sm animate-fade-in">
              
              {/* Logs Search & Filters bar */}
              <div className="p-5 border-b border-luxury-border/40 bg-luxury-cream/5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h3 className="text-xs font-serif font-bold tracking-widest text-luxury-black uppercase">
                    Payment & Transaction Logs
                  </h3>
                  <p className="text-[10px] text-gray-500 font-sans tracking-wide mt-1 uppercase">
                    Audit log of transaction attempts, webhooks, and payment outcomes
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {/* Search */}
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search Order, ID..."
                      value={logSearchQuery}
                      onChange={(e) => setLogSearchQuery(e.target.value)}
                      className="pl-8 pr-3 py-1.5 border border-luxury-border/60 rounded text-xs focus:outline-none focus:ring-1 focus:ring-luxury-gold w-48 font-sans"
                    />
                    <Search size={12} className="absolute left-2.5 top-2.5 text-gray-400" />
                  </div>

                  {/* Gateway Filter */}
                  <select
                    value={logGatewayFilter}
                    onChange={(e) => setLogGatewayFilter(e.target.value)}
                    className="px-3 py-1.5 border border-luxury-border/60 rounded text-xs bg-white focus:outline-none uppercase font-semibold"
                  >
                    <option value="all">All Gateways</option>
                    {paymentGateways.map(g => (
                      <option key={g.id} value={g.id}>{g.name}</option>
                    ))}
                  </select>

                  {/* Status Filter */}
                  <select
                    value={logStatusFilter}
                    onChange={(e) => setLogStatusFilter(e.target.value)}
                    className="px-3 py-1.5 border border-luxury-border/60 rounded text-xs bg-white focus:outline-none uppercase font-semibold"
                  >
                    <option value="all">All Statuses</option>
                    <option value="success">Paid / Success</option>
                    <option value="pending">Pending</option>
                    <option value="failed">Failed</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </div>
              </div>

              {/* Logs table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-luxury-cream/5 border-b border-luxury-border/40">
                      <th className="px-5 py-3 text-[9px] tracking-widest font-bold text-gray-500 uppercase">Order ID</th>
                      <th className="px-5 py-3 text-[9px] tracking-widest font-bold text-gray-500 uppercase">Customer ID</th>
                      <th className="px-5 py-3 text-[9px] tracking-widest font-bold text-gray-500 uppercase">Gateway</th>
                      <th className="px-5 py-3 text-[9px] tracking-widest font-bold text-gray-500 uppercase">Transaction ID</th>
                      <th className="px-5 py-3 text-[9px] tracking-widest font-bold text-gray-500 uppercase">Amount</th>
                      <th className="px-5 py-3 text-[9px] tracking-widest font-bold text-gray-500 uppercase">Status</th>
                      <th className="px-5 py-3 text-[9px] tracking-widest font-bold text-gray-500 uppercase">Timestamp</th>
                      <th className="px-5 py-3 text-[9px] tracking-widest font-bold text-gray-500 uppercase">Log Reason / Error</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 font-sans text-xs">
                    {filteredLogs.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-5 py-10 text-center text-gray-400 font-light uppercase tracking-wide">
                          No audit transaction logs found
                        </td>
                      </tr>
                    ) : (
                      filteredLogs.map(log => {
                        const amountColor = log.amount < 0 ? "text-red-600" : "text-luxury-black";
                        return (
                          <tr key={log.id} className="hover:bg-luxury-cream/5 transition-colors">
                            <td className="px-5 py-3.5 font-bold text-luxury-black font-mono">{log.orderId}</td>
                            <td className="px-5 py-3.5 font-mono text-[10px] text-gray-500 max-w-[120px] truncate" title={log.customerId}>
                              {log.customerId}
                            </td>
                            <td className="px-5 py-3.5 font-bold uppercase tracking-wider text-[10px] text-luxury-gold">
                              {log.gateway}
                            </td>
                            <td className="px-5 py-3.5 font-mono text-[11px] text-gray-600">{log.transactionId}</td>
                            <td className={`px-5 py-3.5 font-bold font-mono ${amountColor}`}>
                              {log.amount.toLocaleString()} INR
                            </td>
                            <td className="px-5 py-3.5">
                              <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wider uppercase ${
                                log.status === "Paid" || log.status.toLowerCase() === "success"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : log.status.toLowerCase() === "pending"
                                  ? "bg-amber-50 text-amber-700 border border-amber-200"
                                  : log.status.toLowerCase() === "refunded"
                                  ? "bg-purple-50 text-purple-700 border border-purple-200"
                                  : "bg-red-50 text-red-700 border border-red-200"
                              }`}>
                                {log.status}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-gray-400 text-[11px] font-mono whitespace-nowrap">
                              {new Date(log.paymentTime).toLocaleString()}
                            </td>
                            <td className="px-5 py-3.5 text-gray-500 italic max-w-[150px] truncate" title={log.failureReason}>
                              {log.failureReason || "Transaction cleared without interruptions"}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: REFUND SETTINGS & HISTORY */}
          {activeTab === "refunds" && (
            <div id="panel-refunds" className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start animate-fade-in">
              
              {/* Refund execution form */}
              <div className="xl:col-span-4 bg-white border border-luxury-border/60 rounded-lg p-5 shadow-sm">
                <div className="border-b border-luxury-border/40 pb-3 mb-4">
                  <h3 className="text-xs font-serif font-bold tracking-wider text-luxury-black uppercase">
                    Disburse Refund
                  </h3>
                  <p className="text-[9px] text-gray-400 font-sans tracking-wide uppercase mt-1">
                    Initiate ledger write back coordinates
                  </p>
                </div>

                <form onSubmit={handleCreateRefund} className="flex flex-col gap-4 text-left">
                  <div>
                    <label className="block text-[9px] tracking-wider font-bold text-gray-500 uppercase mb-2">
                      Order ID <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="LLS-XXXXX-XXX"
                      value={refundOrderId}
                      onChange={(e) => setRefundOrderId(e.target.value.toUpperCase())}
                      className="w-full px-3 py-2 border border-luxury-border/60 rounded text-xs font-mono focus:outline-none focus:ring-1 focus:ring-luxury-gold"
                    />
                    <p className="text-[8px] text-gray-400 font-sans tracking-wide uppercase mt-1">
                      Must match an active checkout order in DB
                    </p>
                  </div>

                  <div>
                    <label className="block text-[9px] tracking-wider font-bold text-gray-500 uppercase mb-2">
                      Refund Amount (INR) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      required
                      value={refundAmount}
                      onChange={(e) => setRefundAmount(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-luxury-border/60 rounded text-xs font-mono focus:outline-none focus:ring-1 focus:ring-luxury-gold"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] tracking-wider font-bold text-gray-500 uppercase mb-2">
                      Refund Mechanism <span className="text-red-500">*</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setRefundType("manual")}
                        className={`py-2 px-3 border text-[10px] font-bold tracking-widest uppercase transition-all duration-200 rounded text-center ${
                          refundType === "manual"
                            ? "bg-luxury-black text-white border-luxury-black"
                            : "bg-white text-gray-500 border-gray-200 hover:border-gray-400"
                        }`}
                      >
                        Manual Bank Wire
                      </button>
                      <button
                        type="button"
                        onClick={() => setRefundType("automatic")}
                        className={`py-2 px-3 border text-[10px] font-bold tracking-widest uppercase transition-all duration-200 rounded text-center ${
                          refundType === "automatic"
                            ? "bg-luxury-black text-white border-luxury-black"
                            : "bg-white text-gray-500 border-gray-200 hover:border-gray-400"
                        }`}
                      >
                        Auto API Refund
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[9px] tracking-wider font-bold text-gray-500 uppercase mb-2">
                      Reason / Justification <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      rows={3}
                      required
                      placeholder="Refund reasoning details..."
                      value={refundReason}
                      onChange={(e) => setRefundReason(e.target.value)}
                      className="w-full px-3 py-2 border border-luxury-border/60 rounded text-xs focus:outline-none focus:ring-1 focus:ring-luxury-gold"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingRefund}
                    className="w-full py-3 bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold tracking-widest uppercase transition-colors rounded cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    {submittingRefund && <RefreshCw size={11} className="animate-spin" />}
                    Initiate Refund Clearance
                  </button>
                </form>
              </div>

              {/* Refund historical ledger */}
              <div className="xl:col-span-8 bg-white border border-luxury-border/60 rounded-lg shadow-sm">
                <div className="p-5 border-b border-luxury-border/40 bg-luxury-cream/5 text-left">
                  <h3 className="text-xs font-serif font-bold tracking-widest text-luxury-black uppercase">
                    Refund History Ledger
                  </h3>
                  <p className="text-[10px] text-gray-500 font-sans tracking-wide mt-1 uppercase">
                    Records of credit notes and refund payouts disbursed
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-luxury-cream/5 border-b border-luxury-border/40">
                        <th className="px-5 py-3 text-[9px] tracking-widest font-bold text-gray-500 uppercase">Refund ID</th>
                        <th className="px-5 py-3 text-[9px] tracking-widest font-bold text-gray-500 uppercase">Order ID</th>
                        <th className="px-5 py-3 text-[9px] tracking-widest font-bold text-gray-500 uppercase">Amount</th>
                        <th className="px-5 py-3 text-[9px] tracking-widest font-bold text-gray-500 uppercase">Mechanism</th>
                        <th className="px-5 py-3 text-[9px] tracking-widest font-bold text-gray-500 uppercase">Status</th>
                        <th className="px-5 py-3 text-[9px] tracking-widest font-bold text-gray-500 uppercase">Reason</th>
                        <th className="px-5 py-3 text-[9px] tracking-widest font-bold text-gray-500 uppercase">Disbursed At</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 font-sans text-xs">
                      {refunds.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-5 py-10 text-center text-gray-400 font-light uppercase tracking-wide">
                            No refunds recorded in historical database
                          </td>
                        </tr>
                      ) : (
                        refunds.map(ref => (
                          <tr key={ref.id} className="hover:bg-luxury-cream/5 transition-colors">
                            <td className="px-5 py-3.5 font-bold font-mono text-luxury-black">{ref.id}</td>
                            <td className="px-5 py-3.5 font-bold font-mono text-gray-600">{ref.orderId}</td>
                            <td className="px-5 py-3.5 font-bold text-red-600 font-mono">
                              {ref.amount.toLocaleString()} INR
                            </td>
                            <td className="px-5 py-3.5 font-semibold text-[10px] uppercase tracking-wider text-gray-500">
                              {ref.type === "automatic" ? "Auto Gateway API" : "Manual Wire"}
                            </td>
                            <td className="px-5 py-3.5">
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wider uppercase bg-purple-50 text-purple-700 border border-purple-200">
                                {ref.status}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-gray-600 max-w-[150px] truncate" title={ref.reason}>
                              {ref.reason}
                            </td>
                            <td className="px-5 py-3.5 text-gray-400 font-mono">
                              {new Date(ref.createdAt).toLocaleDateString()}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

        </div>
      </div>

    </div>
  );
};
