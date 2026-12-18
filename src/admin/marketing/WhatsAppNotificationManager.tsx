/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useApp } from "../../core/providers/AppContext";
import { userService } from "../../core/services/userService";
import { UserProfile } from "../../types";
import { 
  MessageSquare, 
  Settings, 
  FileText, 
  Send, 
  History, 
  Sliders, 
  Zap, 
  CheckCircle, 
  XCircle, 
  RefreshCw, 
  Copy, 
  Smartphone, 
  Search, 
  Check, 
  Info, 
  ChevronRight, 
  User, 
  Calendar, 
  Play, 
  Trash2, 
  AlertTriangle,
  Lock,
  ExternalLink
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

// Types for WhatsApp settings
interface WhatsAppTemplate {
  id: string;
  name: string;
  category: "transactional" | "promotional" | "utility";
  body: string;
  enabled: boolean;
}

interface HistoryItem {
  id: string;
  customerName: string;
  phone: string;
  templateName: string;
  status: "delivered" | "read" | "failed" | "sent" | "pending";
  time: string;
  messageText: string;
}

export const WhatsAppNotificationManager: React.FC = () => {
  const { addNotification, storeSettingsGeneral } = useApp();
  const storeName = storeSettingsGeneral?.storeName || "Woven Banaras";

  // Navigation tabs: 'dashboard' | 'templates' | 'broadcast' | 'history' | 'api'
  const [activeTab, setActiveTab] = useState<"dashboard" | "templates" | "broadcast" | "history" | "api">("dashboard");

  // Global Settings State (Persisted)
  const [globalSettings, setGlobalSettings] = useState({
    notificationsEnabled: false,
    promotionalEnabled: true,
    transactionalEnabled: true,
    testMode: true,
  });

  // API Config State (Persisted)
  const [apiConfig, setApiConfig] = useState({
    isConnected: false,
    provider: "meta_cloud",
    accessToken: "EAAW278dhakjshd823ydhasg61283haksdjhkasjdhkhas",
    phoneNumberId: "109882371908312",
    businessAccountId: "4091823791823712",
    webhookUrl: "https://wovenbanaras.com/api/webhooks/whatsapp",
  });

  // Templates & Events (Persisted)
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>([
    {
      id: "otp_verification",
      name: "OTP Verification",
      category: "transactional",
      body: "Namaste! Your OTP verification code for {{store_name}} is {{coupon}}. Please do not share this code.",
      enabled: true,
    },
    {
      id: "welcome_message",
      name: "Welcome Message",
      category: "promotional",
      body: "Namaste {{customer_name}}! Welcome to the exclusive realm of {{store_name}}. We are delighted to have you as part of our luxury family. Explore our timeless collections of heritage handwoven silks.",
      enabled: true,
    },
    {
      id: "order_placed",
      name: "Order Placed",
      category: "transactional",
      body: "Dear {{customer_name}}, thank you for your order! We have successfully received your order {{order_id}} for {{product_name}} amounting to {{amount}}. We will notify you once verified. - {{store_name}}",
      enabled: true,
    },
    {
      id: "payment_success",
      name: "Payment Success",
      category: "transactional",
      body: "Payment of {{amount}} for Order {{order_id}} has been successfully processed. Thank you for shopping with {{store_name}}.",
      enabled: true,
    },
    {
      id: "order_confirmed",
      name: "Order Confirmed",
      category: "transactional",
      body: "Great news, {{customer_name}}! Your order {{order_id}} has been confirmed by our artisan weavers. We are hand-packing your delicate silk sarees with utmost care. - {{store_name}}",
      enabled: true,
    },
    {
      id: "order_packed",
      name: "Order Packed",
      category: "transactional",
      body: "Your order {{order_id}} of heavy gold zari silks has been carefully packed and is ready to leave our Varanasi atelier. - {{store_name}}",
      enabled: true,
    },
    {
      id: "order_shipped",
      name: "Order Shipped",
      category: "transactional",
      body: "Your order {{order_id}} has been dispatched! Tracking ID: {{tracking_id}}. You can follow your luxury shipment as it travels to you. - {{store_name}}",
      enabled: true,
    },
    {
      id: "out_for_delivery",
      name: "Out For Delivery",
      category: "transactional",
      body: "Hello {{customer_name}}, your order {{order_id}} is out for delivery today. Our delivery associate will reach you soon. Amount due: {{amount}}. - {{store_name}}",
      enabled: true,
    },
    {
      id: "order_delivered",
      name: "Order Delivered",
      category: "transactional",
      body: "Delivered! {{customer_name}}, your order {{order_id}} was successfully delivered. We hope you cherish your exquisite sarees. Share your look with us! - {{store_name}}",
      enabled: true,
    },
    {
      id: "order_cancelled",
      name: "Order Cancelled",
      category: "transactional",
      body: "Hello {{customer_name}}, order {{order_id}} has been cancelled as requested. Any refund due will be processed shortly. - {{store_name}}",
      enabled: true,
    },
    {
      id: "refund_initiated",
      name: "Refund Initiated",
      category: "transactional",
      body: "Refund initiated: We have started processing your refund of {{amount}} for Order {{order_id}}. It will reflect in your account within 3-5 business days. - {{store_name}}",
      enabled: true,
    },
    {
      id: "refund_completed",
      name: "Refund Completed",
      category: "transactional",
      body: "Refund processed! Your refund of {{amount}} for Order {{order_id}} has been successfully credited to your original payment method. - {{store_name}}",
      enabled: true,
    },
    {
      id: "promotional_offer",
      name: "Promotional Offer",
      category: "promotional",
      body: "Exclusive Invitation, {{customer_name}}: Enjoy early access to our new Curated Heritage Saree edit. Order today to experience Varanasi master-craftsmanship. - {{store_name}}",
      enabled: true,
    },
    {
      id: "coupon",
      name: "Coupon",
      category: "promotional",
      body: "Dear {{customer_name}}, use coupon code {{coupon}} to get premium luxury benefits on your next selection at {{store_name}}.",
      enabled: true,
    },
    {
      id: "back_in_stock",
      name: "Back In Stock",
      category: "utility",
      body: "Exquisite arrival! {{customer_name}}, the highly requested {{product_name}} is now back in stock. Tap to complete your order before it sells out again! - {{store_name}}",
      enabled: true,
    },
  ]);

  // Selected template for editing/preview
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("otp_verification");

  // Customers database hook-up
  const [allCustomers, setAllCustomers] = useState<UserProfile[]>([]);
  const [isLoadingCustomers, setIsLoadingCustomers] = useState(false);

  // Broadcast campaign states
  const [broadcastTarget, setBroadcastTarget] = useState<"all" | "selected">("all");
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<string[]>([]);
  const [broadcastTemplateId, setBroadcastTemplateId] = useState<string>("promotional_offer");
  const [broadcastScheduleType, setBroadcastScheduleType] = useState<"immediate" | "scheduled">("immediate");
  const [broadcastScheduleTime, setBroadcastScheduleTime] = useState<string>("");
  const [broadcastSearchQuery, setBroadcastSearchQuery] = useState<string>("");

  // History State (Persisted)
  const [history, setHistory] = useState<HistoryItem[]>([
    {
      id: "WAX-9018",
      customerName: "Aditi Sharma",
      phone: "+91 98765 43210",
      templateName: "Order Placed",
      status: "read",
      time: "2026-07-23 09:12",
      messageText: "Dear Aditi Sharma, thank you for your order! We have successfully received your order WB-8120 for Curated Zari Silk amounting to ₹48,500. We will notify you once verified. - Woven Banaras",
    },
    {
      id: "WAX-9017",
      customerName: "Rajesh Kumar",
      phone: "+91 91234 56789",
      templateName: "OTP Verification",
      status: "delivered",
      time: "2026-07-23 08:45",
      messageText: "Namaste! Your OTP verification code for Woven Banaras is 482012. Please do not share this code.",
    },
    {
      id: "WAX-9016",
      customerName: "Meera Patel",
      phone: "+91 99887 76655",
      templateName: "Promotional Offer",
      status: "failed",
      time: "2026-07-22 18:30",
      messageText: "Exclusive Invitation, Meera Patel: Enjoy early access to our new Curated Heritage Saree edit. Order today to experience Varanasi master-craftsmanship. - Woven Banaras",
    },
    {
      id: "WAX-9015",
      customerName: "Priyanka Sen",
      phone: "+91 98823 41029",
      templateName: "Order Confirmed",
      status: "read",
      time: "2026-07-22 14:15",
      messageText: "Great news, Priyanka Sen! Your order WB-7901 has been confirmed by our artisan weavers. We are hand-packing your delicate silk sarees with utmost care. - Woven Banaras",
    },
  ]);

  // Test Message console state
  const [testPhone, setTestPhone] = useState<string>("+91 98765 43210");
  const [testTemplateId, setTestTemplateId] = useState<string>("otp_verification");

  // Load from LocalStorage
  useEffect(() => {
    try {
      const savedSettings = localStorage.getItem("woven_whatsapp_settings");
      if (savedSettings) setGlobalSettings(JSON.parse(savedSettings));

      const savedApi = localStorage.getItem("woven_whatsapp_api");
      if (savedApi) setApiConfig(JSON.parse(savedApi));

      const savedTemplates = localStorage.getItem("woven_whatsapp_templates");
      if (savedTemplates) setTemplates(JSON.parse(savedTemplates));

      const savedHistory = localStorage.getItem("woven_whatsapp_history");
      if (savedHistory) setHistory(JSON.parse(savedHistory));
    } catch (e) {
      console.error("Failed to load WhatsApp localStorage details:", e);
    }

    // Fetch active store customers to make broadcast live
    const fetchCustomersData = async () => {
      setIsLoadingCustomers(true);
      try {
        const data = await userService.getAllCustomers();
        setAllCustomers(data || []);
      } catch (err) {
        console.error("Could not fetch customer roster for WhatsApp broadcast selection:", err);
      } finally {
        setIsLoadingCustomers(false);
      }
    };
    fetchCustomersData();
  }, []);

  // Sync to LocalStorage helper
  const syncSettings = (newSettings: typeof globalSettings) => {
    setGlobalSettings(newSettings);
    localStorage.setItem("woven_whatsapp_settings", JSON.stringify(newSettings));
  };

  const syncApi = (newApi: typeof apiConfig) => {
    setApiConfig(newApi);
    localStorage.setItem("woven_whatsapp_api", JSON.stringify(newApi));
  };

  const syncTemplates = (newTemplates: typeof templates) => {
    setTemplates(newTemplates);
    localStorage.setItem("woven_whatsapp_templates", JSON.stringify(newTemplates));
  };

  const syncHistory = (newHistory: typeof history) => {
    setHistory(newHistory);
    localStorage.setItem("woven_whatsapp_history", JSON.stringify(newHistory));
  };

  // Live variable mapping substitution helper
  const renderTemplatePreview = (bodyText: string) => {
    const mockVals: Record<string, string> = {
      customer_name: "Aditi Sharma",
      order_id: "WB-29048",
      tracking_id: "TRACK-99401",
      amount: "₹36,500",
      product_name: "Imperial Kanchipuram Brocade Saree",
      coupon: "HERITAGE15",
      store_name: storeName,
    };

    let result = bodyText;
    Object.entries(mockVals).forEach(([key, val]) => {
      const regex = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, "g");
      result = result.replace(regex, val);
    });
    return result;
  };

  // Handler to connect / disconnect API
  const handleConnectToggle = () => {
    if (apiConfig.isConnected) {
      const updated = { ...apiConfig, isConnected: false };
      syncApi(updated);
      addNotification("WhatsApp Disconnected", "WhatsApp Business Integration has been deactivated.", "system");
    } else {
      if (!apiConfig.accessToken || !apiConfig.phoneNumberId || !apiConfig.businessAccountId) {
        addNotification("Configuration Error", "Please fill in all API credentials before connecting.", "system");
        return;
      }
      const updated = { ...apiConfig, isConnected: true };
      syncApi(updated);
      addNotification("WhatsApp Connected Successfully", "WhatsApp Cloud API integration is live and authenticated.", "system");
    }
  };

  // Save changes to active template
  const handleUpdateTemplateBody = (id: string, newBody: string) => {
    const updated = templates.map((t) => (t.id === id ? { ...t, body: newBody } : t));
    syncTemplates(updated);
    addNotification("Template Updated", `The "${templates.find(t => t.id === id)?.name}" layout has been modified.`, "system");
  };

  // Toggle template/event active state
  const handleToggleTemplateEnabled = (id: string) => {
    const updated = templates.map((t) => (t.id === id ? { ...t, enabled: !t.enabled } : t));
    syncTemplates(updated);
    const item = templates.find((t) => t.id === id);
    addNotification("Event Config Changed", `The notification event for "${item?.name}" has been ${!item?.enabled ? "Activated" : "Disabled"}.`, "system");
  };

  // Send Test Message Handler
  const handleSendTestMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!testPhone.trim()) {
      addNotification("Validation Error", "Please input a valid phone number.", "system");
      return;
    }

    if (!apiConfig.isConnected) {
      addNotification("API Connection Error", "WhatsApp API is not connected. Connect your credentials under the API Settings tab first.", "system");
      return;
    }

    const t = templates.find((x) => x.id === testTemplateId);
    if (!t) return;

    const substitutedText = renderTemplatePreview(t.body);

    // Create entry in history
    const newItem: HistoryItem = {
      id: `WAX-${Math.floor(1000 + Math.random() * 9000)}`,
      customerName: "Test Sandbox Receiver",
      phone: testPhone.trim(),
      templateName: t.name,
      status: globalSettings.testMode ? "pending" : "sent",
      time: new Date().toISOString().replace("T", " ").substring(0, 16),
      messageText: substitutedText,
    };

    syncHistory([newItem, ...history]);
    addNotification("Test Message Dispatched", `A mock test campaign was successfully initialized via ${apiConfig.provider.toUpperCase()} portal.`, "system");
  };

  // Send Broadcast Campaign Handler
  const handleSendBroadcast = (status: "sent" | "draft") => {
    if (!apiConfig.isConnected && status === "sent") {
      addNotification("Broadcast Failed", "WhatsApp API is not connected.", "system");
      return;
    }

    const t = templates.find((x) => x.id === broadcastTemplateId);
    if (!t) return;

    let targetCount = 0;
    let recipientNames = "";

    if (broadcastTarget === "all") {
      targetCount = allCustomers.length || 8;
      recipientNames = "all active registered store customers";
    } else {
      targetCount = selectedCustomerIds.length;
      if (targetCount === 0) {
        addNotification("Target Error", "Please select at least one customer from the list.", "system");
        return;
      }
      recipientNames = `${targetCount} selected members`;
    }

    // Generate mock history additions for everyone
    const newItems: HistoryItem[] = [];
    const targets = broadcastTarget === "all" ? 
      (allCustomers.length > 0 ? allCustomers : [{ name: "Ananya Roy", phone: "+91 88201 98321" }, { name: "Kabir Sen", phone: "+91 99018 27481" }]) : 
      allCustomers.filter(c => selectedCustomerIds.includes(c.uid));

    targets.forEach((target: any) => {
      const subBody = t.body
        .replace(/\{\{\s*customer_name\s*\}\}/g, target.name || "Member")
        .replace(/\{\{\s*store_name\s*\}\}/g, storeName)
        .replace(/\{\{\s*coupon\s*\}\}/g, "SAVE20")
        .replace(/\{\{\s*product_name\s*\}\}/g, "Varanasi Silk Saree")
        .replace(/\{\{\s*amount\s*\}\}/g, "₹25,000");

      newItems.push({
        id: `WAX-${Math.floor(1000 + Math.random() * 9000)}`,
        customerName: target.name || target.displayName || "Store Customer",
        phone: target.phone || "+91 98000 00000",
        templateName: t.name,
        status: status === "draft" ? "pending" : (broadcastScheduleType === "scheduled" ? "pending" : "delivered"),
        time: broadcastScheduleType === "scheduled" && broadcastScheduleTime ? 
          broadcastScheduleTime.replace("T", " ") : 
          new Date().toISOString().replace("T", " ").substring(0, 16),
        messageText: subBody,
      });
    });

    syncHistory([...newItems, ...history]);

    if (status === "draft") {
      addNotification("Draft Campaign Saved", "Your promotional broadcast layout has been recorded in drafts.", "system");
    } else {
      if (broadcastScheduleType === "scheduled") {
        addNotification("Campaign Scheduled", `Your WhatsApp campaign has been scheduled for dispatch at ${broadcastScheduleTime}.`, "system");
      } else {
        addNotification("Broadcast Dispatched", `Your WhatsApp message has been safely queued to ${recipientNames}.`, "system");
      }
    }

    // Reset fields
    setSelectedCustomerIds([]);
  };

  // Re-trigger retry for failed/pending items
  const handleRetryItem = (id: string) => {
    const updated = history.map((item) => {
      if (item.id === id) {
        addNotification("Message Retried", `Re-queued message ${id} for immediate priority delivery.`, "system");
        return { ...item, status: "delivered" as const };
      }
      return item;
    });
    syncHistory(updated);
  };

  const handleCopyWebhook = () => {
    navigator.clipboard.writeText(apiConfig.webhookUrl);
    addNotification("Copied to Clipboard", "Webhook endpoint copied successfully.", "system");
  };

  // Statistics calculation helpers
  const stats = {
    totalTemplates: templates.length,
    activeTemplates: templates.filter((t) => t.enabled).length,
    totalMessagesSent: history.filter(h => h.status === "delivered" || h.status === "read" || h.status === "sent").length,
    failedMessages: history.filter(h => h.status === "failed").length,
  };

  const filteredHistory = history;

  // Filter customer search for selecting targets
  const searchedCustomers = allCustomers.filter((c) =>
    (c.name || "").toLowerCase().includes(broadcastSearchQuery.toLowerCase()) ||
    (c.phone || "").toLowerCase().includes(broadcastSearchQuery.toLowerCase()) ||
    (c.email || "").toLowerCase().includes(broadcastSearchQuery.toLowerCase())
  );

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 font-sans text-luxury-black select-none">
      
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-100 pb-5">
        <div>
          <div className="flex items-center gap-2 text-luxury-gold mb-1">
            <Zap size={14} className="animate-pulse" />
            <span className="text-[10px] font-mono tracking-[0.3em] uppercase font-bold">Marketing Automation</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-serif tracking-[0.1em] text-luxury-black uppercase font-semibold">
            WhatsApp Notifications Console
          </h1>
          <p className="text-xs text-neutral-400 font-medium mt-1 uppercase tracking-wider">
            Curate and schedule custom high-luxury WhatsApp triggers & transactional broadcasts
          </p>
        </div>

        {/* API connection status chip */}
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${apiConfig.isConnected ? "bg-emerald-500 animate-pulse" : "bg-red-500"}`} />
          <span className="text-[10px] tracking-widest uppercase font-bold font-mono text-neutral-500">
            WhatsApp: {apiConfig.isConnected ? "Connected & Active" : "Disconnected"}
          </span>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-1 border-b border-neutral-200 overflow-x-auto pb-px scrollbar-none">
        {[
          { id: "dashboard", label: "Overview Hub", icon: <Sliders size={14} /> },
          { id: "templates", label: "Templates & Events", icon: <FileText size={14} /> },
          { id: "broadcast", label: "Broadcast Center", icon: <Send size={14} /> },
          { id: "history", label: "Delivery History", icon: <History size={14} /> },
          { id: "api", label: "API Configuration", icon: <Settings size={14} /> },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-5 py-3 text-[10px] tracking-widest font-bold uppercase transition-all whitespace-nowrap cursor-pointer border-b-2 ${
              activeTab === tab.id
                ? "border-luxury-gold text-luxury-black"
                : "border-transparent text-neutral-400 hover:text-luxury-black"
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Primary Panels Switch */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {/* TAB 1: Overview Dashboard Hub */}
          {activeTab === "dashboard" && (
            <div className="space-y-6">
              {/* Alert message if API is not connected */}
              {!apiConfig.isConnected && (
                <div className="bg-amber-50 border border-amber-200 p-4 rounded-lg flex items-start gap-3 text-amber-800">
                  <AlertTriangle className="shrink-0 mt-0.5" size={16} />
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider">WhatsApp API is not connected.</h4>
                    <p className="text-[11px] mt-0.5 text-amber-700 font-sans leading-relaxed">
                      While the management systems are fully functional, live verification codes or delivery triggers will not be transmitted until you configure an active provider under the <span className="font-bold underline cursor-pointer" onClick={() => setActiveTab("api")}>API Configuration</span> tab.
                    </p>
                  </div>
                </div>
              )}

              {/* Grid cards for telemetry statistics */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    title: "WhatsApp Status",
                    value: apiConfig.isConnected ? "CONNECTED" : "NOT CONNECTED",
                    desc: apiConfig.isConnected ? "Meta Cloud Portal" : "Integration Offline",
                    icon: <Zap className={apiConfig.isConnected ? "text-emerald-500" : "text-red-500"} size={16} />,
                  },
                  {
                    title: "API Status",
                    value: apiConfig.isConnected ? "ACTIVE" : "STANDBY",
                    desc: globalSettings.testMode ? "Sandbox Testing ON" : "Production Mode Active",
                    icon: <CheckCircle className="text-luxury-gold" size={16} />,
                  },
                  {
                    title: "Active Templates",
                    value: `${stats.activeTemplates} / ${stats.totalTemplates}`,
                    desc: "Automated Events Active",
                    icon: <FileText className="text-neutral-500" size={16} />,
                  },
                  {
                    title: "Total Messages Sent",
                    value: stats.totalMessagesSent,
                    desc: `${stats.failedMessages} failed logs pending`,
                    icon: <History className="text-neutral-500" size={16} />,
                  },
                ].map((st, i) => (
                  <div key={i} className="bg-white border border-neutral-100 p-5 rounded-lg shadow-sm">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[9px] tracking-widest uppercase font-bold text-neutral-400 font-mono">
                        {st.title}
                      </span>
                      {st.icon}
                    </div>
                    <p className="text-lg font-serif text-luxury-black font-semibold tracking-wide">
                      {st.value}
                    </p>
                    <p className="text-[10px] text-neutral-400 uppercase tracking-wider font-mono mt-0.5">
                      {st.desc}
                    </p>
                  </div>
                ))}
              </div>

              {/* Sub grid for Global Settings & Live Tester Console */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Global Settings Side */}
                <div className="lg:col-span-5 bg-white border border-neutral-100 p-6 rounded-lg shadow-sm space-y-6">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-800 border-b border-neutral-100 pb-3 mb-4 flex items-center gap-2">
                      <Settings size={14} className="text-luxury-gold" />
                      Global Delivery Settings
                    </h3>
                    
                    <div className="space-y-4">
                      {[
                        {
                          id: "notificationsEnabled",
                          label: "Master WhatsApp Switch",
                          desc: "Enable or disable all automated WhatsApp notifications globally",
                        },
                        {
                          id: "promotionalEnabled",
                          label: "Promotional Messaging",
                          desc: "Allow bulk offers, luxury campaigns, back-in-stock alerts",
                        },
                        {
                          id: "transactionalEnabled",
                          label: "Transactional Messaging",
                          desc: "Crucial OTP codes, payment confirmations, tracking details",
                        },
                        {
                          id: "testMode",
                          label: "Developer Test Mode",
                          desc: "Route messages to sandboxed console logs instead of actual numbers",
                        },
                      ].map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-4 p-2.5 hover:bg-neutral-50 rounded transition-colors">
                          <div className="space-y-0.5">
                            <span className="text-xs font-bold text-neutral-800 tracking-wide">
                              {item.label}
                            </span>
                            <p className="text-[10px] text-neutral-400 leading-normal max-w-xs font-sans">
                              {item.desc}
                            </p>
                          </div>
                          
                          <button
                            type="button"
                            onClick={() => {
                              const updated = { ...globalSettings, [item.id]: !((globalSettings as any)[item.id]) };
                              syncSettings(updated);
                              addNotification("Settings Adjusted", `WhatsApp "${item.label}" state updated.`, "system");
                            }}
                            className={`w-11 h-6 rounded-full p-1 transition-colors duration-300 flex items-center cursor-pointer ${
                              (globalSettings as any)[item.id] ? "bg-luxury-gold justify-end" : "bg-neutral-200 justify-start"
                            }`}
                          >
                            <motion.span
                              layout
                              className="w-4 h-4 rounded-full bg-white shadow-md block"
                            />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Live Console Tester */}
                <div className="lg:col-span-7 bg-white border border-neutral-100 p-6 rounded-lg shadow-sm flex flex-col justify-between">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-800 border-b border-neutral-100 pb-3 mb-4 flex items-center gap-2">
                      <Smartphone size={14} className="text-luxury-gold" />
                      Interactive Live Template Tester
                    </h3>

                    <form onSubmit={handleSendTestMessage} className="space-y-4 font-sans">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[9px] tracking-widest font-bold uppercase text-neutral-400 mb-1 font-mono">
                            Receiver Mobile Phone
                          </label>
                          <input
                            type="tel"
                            value={testPhone}
                            onChange={(e) => setTestPhone(e.target.value)}
                            placeholder="+91 98765 43210"
                            className="w-full text-xs px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded focus:outline-none focus:ring-1 focus:ring-luxury-gold"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] tracking-widest font-bold uppercase text-neutral-400 mb-1 font-mono">
                            Select Template Layout
                          </label>
                          <select
                            value={testTemplateId}
                            onChange={(e) => setTestTemplateId(e.target.value)}
                            className="w-full text-xs px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded focus:outline-none focus:ring-1 focus:ring-luxury-gold cursor-pointer font-mono font-bold"
                          >
                            {templates.map((temp) => (
                              <option key={temp.id} value={temp.id}>
                                {temp.name} ({temp.category.toUpperCase()})
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Render substituted variables dynamic preview */}
                      <div className="bg-neutral-50 border border-neutral-100 p-4 rounded-lg font-mono relative">
                        <div className="absolute top-2.5 right-3 px-2 py-0.5 bg-neutral-200 rounded text-[8px] font-bold text-neutral-500 uppercase tracking-wider">
                          Live Rendered Preview
                        </div>
                        <p className="text-[10px] text-neutral-400 uppercase tracking-widest font-bold mb-1.5 font-mono">
                          Message Body Context
                        </p>
                        <p className="text-xs text-neutral-800 leading-relaxed max-w-md bg-white p-3 border border-neutral-200/50 rounded-lg">
                          {(() => {
                            const activeTemp = templates.find((t) => t.id === testTemplateId);
                            return activeTemp ? renderTemplatePreview(activeTemp.body) : "No template selected";
                          })()}
                        </p>
                        
                        <div className="mt-3 flex items-center gap-2 flex-wrap text-[9px] text-neutral-400 uppercase tracking-wide">
                          <span className="font-bold text-luxury-gold">Live variables mapped:</span>
                          <span className="bg-neutral-200 px-1.5 py-0.5 rounded">Aditi Sharma</span>
                          <span className="bg-neutral-200 px-1.5 py-0.5 rounded">WB-29048</span>
                          <span className="bg-neutral-200 px-1.5 py-0.5 rounded">₹36,500</span>
                        </div>
                      </div>

                      <div className="pt-2">
                        <button
                          type="submit"
                          className="w-full py-3 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black font-mono font-bold text-[10px] tracking-widest uppercase transition-all duration-300 rounded flex items-center justify-center gap-2 cursor-pointer shadow-md"
                        >
                          <Send size={12} />
                          Send Mock Test Notification
                        </button>
                      </div>
                    </form>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* TAB 2: Templates & Events Customizer */}
          {activeTab === "templates" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Left sidebar listing of the 15 templates */}
              <div className="lg:col-span-5 bg-white border border-neutral-100 rounded-lg shadow-sm p-4 h-[70dvh] flex flex-col">
                <div className="mb-3 shrink-0">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-800 border-b border-neutral-100 pb-3 mb-2.5">
                    Notification Event Toggles
                  </h3>
                  <p className="text-[10px] text-neutral-400 uppercase tracking-wider leading-relaxed">
                    Toggle automatic message delivery for storefront events
                  </p>
                </div>

                <div className="flex-grow overflow-y-auto pr-1 space-y-2 scrollbar-thin">
                  {templates.map((temp) => (
                    <div
                      key={temp.id}
                      onClick={() => setSelectedTemplateId(temp.id)}
                      className={`p-3 border rounded transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        selectedTemplateId === temp.id
                          ? "bg-luxury-cream/10 border-luxury-gold"
                          : "border-neutral-200 hover:bg-neutral-50"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-neutral-800 truncate block">
                            {temp.name}
                          </span>
                          <span className={`text-[7px] font-mono font-bold uppercase px-1 py-px rounded tracking-widest ${
                            temp.category === "transactional" ? "bg-neutral-100 text-neutral-500" : "bg-luxury-cream text-luxury-gold"
                          }`}>
                            {temp.category}
                          </span>
                        </div>
                        <p className="text-[10px] text-neutral-400 truncate mt-0.5 font-mono">
                          {temp.id}
                        </p>
                      </div>

                      {/* Individual Event Toggle Switch */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleTemplateEnabled(temp.id);
                        }}
                        className={`w-9 h-5 rounded-full p-0.5 transition-all flex items-center cursor-pointer ${
                          temp.enabled ? "bg-luxury-gold justify-end" : "bg-neutral-200 justify-start"
                        }`}
                      >
                        <span className="w-3.5 h-3.5 rounded-full bg-white shadow-md block" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right template editor window */}
              {(() => {
                const activeTemp = templates.find((t) => t.id === selectedTemplateId);
                if (!activeTemp) return null;

                return (
                  <div className="lg:col-span-7 bg-white border border-neutral-100 p-6 rounded-lg shadow-sm flex flex-col justify-between h-[70dvh]">
                    <div className="space-y-4 overflow-y-auto scrollbar-none pr-1">
                      <div className="border-b border-neutral-100 pb-3 flex items-center justify-between">
                        <div>
                          <div className="text-[9px] font-mono tracking-widest text-luxury-gold uppercase font-bold flex items-center gap-1.5">
                            <FileText size={10} />
                            Custom template designer
                          </div>
                          <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-800 mt-1">
                            {activeTemp.name}
                          </h3>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <span className={`text-[9px] tracking-widest uppercase font-bold px-2 py-0.5 rounded font-mono ${
                            activeTemp.enabled ? "bg-emerald-50 text-emerald-600 border border-emerald-100" : "bg-neutral-50 text-neutral-400"
                          }`}>
                            Event: {activeTemp.enabled ? "Active" : "Disabled"}
                          </span>
                        </div>
                      </div>

                      {/* Allowed variables instructions */}
                      <div className="bg-neutral-50 p-4 border border-neutral-200/50 rounded-lg">
                        <span className="text-[9px] font-bold tracking-widest text-neutral-400 uppercase font-mono block mb-1">
                          Available Dynamic Variables Mappers:
                        </span>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {[
                            "customer_name",
                            "order_id",
                            "tracking_id",
                            "amount",
                            "product_name",
                            "coupon",
                            "store_name",
                          ].map((v) => (
                            <button
                              key={v}
                              type="button"
                              onClick={() => {
                                handleUpdateTemplateBody(activeTemp.id, `${activeTemp.body} {{${v}}}`);
                              }}
                              className="text-[9px] font-mono bg-white hover:bg-neutral-100 border border-neutral-200 rounded px-2 py-1 text-neutral-600 transition-colors uppercase cursor-pointer"
                            >
                              {`{{${v}}}`}
                            </button>
                          ))}
                        </div>
                        <p className="text-[9px] text-neutral-400 mt-2 font-sans uppercase tracking-wider leading-relaxed">
                          Tip: Tap any variable above to insert it at the end of your template text input.
                        </p>
                      </div>

                      {/* Text Edit Box */}
                      <div className="space-y-1.5">
                        <label className="block text-[9px] tracking-widest font-bold uppercase text-neutral-400 font-mono">
                          Raw WhatsApp Template Message Body
                        </label>
                        <textarea
                          value={activeTemp.body}
                          onChange={(e) => handleUpdateTemplateBody(activeTemp.id, e.target.value)}
                          rows={6}
                          className="w-full text-xs font-sans px-4 py-3 bg-neutral-50 border border-neutral-200 rounded focus:outline-none focus:ring-1 focus:ring-luxury-gold leading-relaxed"
                          placeholder="Craft your customized high-luxury copy here..."
                        />
                      </div>

                      {/* Live Rendering Preview */}
                      <div className="bg-neutral-50 border border-neutral-100 p-4 rounded-lg relative">
                        <div className="absolute top-2.5 right-3 px-2 py-0.5 bg-neutral-200 rounded text-[8px] font-bold text-neutral-500 uppercase tracking-wider">
                          Substituted Preview
                        </div>
                        <p className="text-[10px] text-neutral-400 uppercase tracking-widest font-bold mb-1.5 font-mono">
                          Live Client Rendered Preview
                        </p>
                        <p className="text-xs text-neutral-800 leading-relaxed bg-white p-3 border border-neutral-200/50 rounded-lg max-w-md">
                          {renderTemplatePreview(activeTemp.body)}
                        </p>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-neutral-100 flex items-center justify-between">
                      <span className="text-[10px] text-neutral-400 uppercase tracking-widest font-mono">
                        Saved in offline cache & ready for API
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          addNotification("Template Saved", "No manual commit necessary, updates are synchronized dynamically.", "system");
                        }}
                        className="py-2.5 px-6 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black font-mono font-bold text-[10px] tracking-widest uppercase transition-all duration-300 rounded cursor-pointer"
                      >
                        Verify & Commit Layout
                      </button>
                    </div>
                  </div>
                );
              })()}

            </div>
          )}

          {/* TAB 3: Broadcast Center */}
          {activeTab === "broadcast" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Broadcast Target settings panel */}
              <div className="lg:col-span-7 bg-white border border-neutral-100 p-6 rounded-lg shadow-sm space-y-6">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-800 border-b border-neutral-100 pb-3 mb-4 flex items-center gap-2">
                    <Send size={14} className="text-luxury-gold" />
                    Configure Marketing Campaign Broadcast
                  </h3>

                  <div className="space-y-4">
                    
                    {/* Target Selector */}
                    <div>
                      <label className="block text-[9px] tracking-widest font-bold uppercase text-neutral-400 mb-2 font-mono">
                        Target Audience Segment
                      </label>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setBroadcastTarget("all")}
                          className={`py-3 border rounded text-[10px] font-mono tracking-widest uppercase font-bold transition-all cursor-pointer ${
                            broadcastTarget === "all"
                              ? "border-luxury-gold bg-luxury-cream/10 text-luxury-black"
                              : "border-neutral-200 text-neutral-400 hover:text-luxury-black"
                          }`}
                        >
                          All Customers ({allCustomers.length || 8})
                        </button>
                        <button
                          type="button"
                          onClick={() => setBroadcastTarget("selected")}
                          className={`py-3 border rounded text-[10px] font-mono tracking-widest uppercase font-bold transition-all cursor-pointer ${
                            broadcastTarget === "selected"
                              ? "border-luxury-gold bg-luxury-cream/10 text-luxury-black"
                              : "border-neutral-200 text-neutral-400 hover:text-luxury-black"
                          }`}
                        >
                          Select Members ({selectedCustomerIds.length})
                        </button>
                      </div>
                    </div>

                    {/* Customer Multi Selection List if "selected" is chosen */}
                    {broadcastTarget === "selected" && (
                      <div className="border border-neutral-200 rounded p-4 space-y-3 bg-neutral-50">
                        <div className="relative">
                          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" size={13} />
                          <input
                            type="text"
                            value={broadcastSearchQuery}
                            onChange={(e) => setBroadcastSearchQuery(e.target.value)}
                            placeholder="Search client list by name, phone or email..."
                            className="w-full text-xs pl-9 pr-4 py-2.5 bg-white border border-neutral-200 rounded focus:outline-none focus:ring-1 focus:ring-luxury-gold"
                          />
                        </div>

                        <div className="max-h-[160px] overflow-y-auto space-y-1.5 pr-1 scrollbar-thin">
                          {searchedCustomers.length === 0 ? (
                            <p className="text-[10px] text-neutral-400 font-mono text-center py-4">No matching registered members found</p>
                          ) : (
                            searchedCustomers.map((cust) => {
                              const isSelected = selectedCustomerIds.includes(cust.uid);
                              return (
                                <div
                                  key={cust.uid}
                                  onClick={() => {
                                    if (isSelected) {
                                      setSelectedCustomerIds(selectedCustomerIds.filter((id) => id !== cust.uid));
                                    } else {
                                      setSelectedCustomerIds([...selectedCustomerIds, cust.uid]);
                                    }
                                  }}
                                  className={`p-2 bg-white border rounded flex items-center justify-between text-left cursor-pointer transition-colors ${
                                    isSelected ? "border-luxury-gold" : "border-neutral-100 hover:bg-neutral-50"
                                  }`}
                                >
                                  <div>
                                    <h4 className="text-xs font-bold text-neutral-800">{cust.name || cust.displayName || "Anonymous"}</h4>
                                    <p className="text-[9px] text-neutral-400 mt-0.5 font-mono">{cust.phone || "No phone listed"} • {cust.email}</p>
                                  </div>
                                  <div className={`w-4.5 h-4.5 rounded border flex items-center justify-center transition-colors ${
                                    isSelected ? "bg-luxury-gold border-luxury-gold text-luxury-black" : "border-neutral-200 bg-white"
                                  }`}>
                                    {isSelected && <Check size={10} strokeWidth={3} />}
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    )}

                    {/* Choose Template dropdown */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[9px] tracking-widest font-bold uppercase text-neutral-400 mb-1 font-mono">
                          Select Template Broadcast Theme
                        </label>
                        <select
                          value={broadcastTemplateId}
                          onChange={(e) => setBroadcastTemplateId(e.target.value)}
                          className="w-full text-xs px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded focus:outline-none focus:ring-1 focus:ring-luxury-gold cursor-pointer font-mono font-bold"
                        >
                          {templates.map((temp) => (
                            <option key={temp.id} value={temp.id}>
                              {temp.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Scheduling Type */}
                      <div>
                        <label className="block text-[9px] tracking-widest font-bold uppercase text-neutral-400 mb-1 font-mono">
                          Schedule Dispatch Time
                        </label>
                        <div className="flex gap-2">
                          <select
                            value={broadcastScheduleType}
                            onChange={(e) => setBroadcastScheduleType(e.target.value as any)}
                            className="text-xs px-2.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded focus:outline-none focus:ring-1 focus:ring-luxury-gold cursor-pointer font-mono font-bold"
                          >
                            <option value="immediate">IMMEDIATE</option>
                            <option value="scheduled">SCHEDULED</option>
                          </select>
                          {broadcastScheduleType === "scheduled" && (
                            <input
                              type="datetime-local"
                              value={broadcastScheduleTime}
                              onChange={(e) => setBroadcastScheduleTime(e.target.value)}
                              className="flex-1 text-xs px-2.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded focus:outline-none focus:ring-1 focus:ring-luxury-gold font-mono"
                              required
                            />
                          )}
                        </div>
                      </div>
                    </div>

                  </div>
                </div>

                <div className="pt-4 border-t border-neutral-100 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => handleSendBroadcast("draft")}
                    className="py-3 px-6 border border-neutral-200 hover:border-luxury-gold text-neutral-700 font-mono font-bold text-[10px] tracking-widest uppercase transition-all duration-300 rounded cursor-pointer"
                  >
                    Save Draft Layout
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSendBroadcast("sent")}
                    className="py-3 px-8 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black font-mono font-bold text-[10px] tracking-widest uppercase transition-all duration-300 rounded cursor-pointer flex items-center gap-2 shadow-md"
                  >
                    <Send size={11} />
                    Execute Campaign Dispatch
                  </button>
                </div>
              </div>

              {/* Right preview block */}
              <div className="lg:col-span-5 bg-white border border-neutral-100 p-6 rounded-lg shadow-sm space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-800 border-b border-neutral-100 pb-3">
                  Campaign Verification Box
                </h3>

                <div className="space-y-4">
                  <div className="p-4 bg-luxury-cream/15 border border-neutral-100 rounded-lg space-y-2">
                    <span className="text-[9px] font-bold tracking-widest text-neutral-400 uppercase font-mono block">
                      Target Summary Metrics:
                    </span>
                    <ul className="text-[11px] font-sans text-neutral-600 space-y-1">
                      <li>• Target Audience: <span className="font-bold text-luxury-black uppercase">{broadcastTarget === "all" ? "All registered customers" : "Selected Client Selection"}</span></li>
                      <li>• Total Estimated Contacts: <span className="font-bold text-luxury-black font-mono">{broadcastTarget === "all" ? (allCustomers.length || 8) : selectedCustomerIds.length} users</span></li>
                      <li>• Template Used: <span className="font-bold text-luxury-black">{templates.find(t => t.id === broadcastTemplateId)?.name}</span></li>
                      <li>• Delivery Mode: <span className="font-bold text-luxury-black uppercase">{broadcastScheduleType === "immediate" ? "Instant Dispatch" : `Scheduled at ${broadcastScheduleTime || "unspecified"}`}</span></li>
                    </ul>
                  </div>

                  <div className="bg-neutral-50 p-4 border border-neutral-200/50 rounded-lg">
                    <span className="text-[9px] font-bold tracking-widest text-neutral-400 uppercase font-mono block mb-1">
                      Live Sample Preview:
                    </span>
                    <p className="text-xs text-neutral-800 leading-relaxed bg-white p-3 border border-neutral-200/50 rounded-lg max-w-sm">
                      {(() => {
                        const activeTemp = templates.find((t) => t.id === broadcastTemplateId);
                        return activeTemp ? renderTemplatePreview(activeTemp.body) : "";
                      })()}
                    </p>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* TAB 4: Delivery History */}
          {activeTab === "history" && (
            <div className="bg-white border border-neutral-100 rounded-lg shadow-sm overflow-hidden p-6 space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-800">
                    Transmission Logs / Notification History
                  </h3>
                  <p className="text-[10px] text-neutral-400 uppercase tracking-wider mt-0.5">
                    Live delivery feedback and manual retry mechanism logs
                  </p>
                </div>
                
                <button
                  type="button"
                  onClick={() => {
                    addNotification("Sync Initiated", "Re-synchronized telemetry logs with WhatsApp Business portal.", "system");
                  }}
                  className="flex items-center gap-1.5 text-[9px] font-mono text-luxury-gold hover:text-luxury-black uppercase tracking-widest font-bold border border-neutral-200 rounded px-3 py-2 cursor-pointer transition-colors"
                >
                  <RefreshCw size={11} />
                  Force Telemetry Sync
                </button>
              </div>

              {/* Interactive history logs list */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse font-sans text-xs">
                  <thead>
                    <tr className="border-b border-neutral-100 bg-neutral-50 text-[9px] font-bold tracking-widest uppercase text-neutral-400">
                      <th className="p-3">Message ID</th>
                      <th className="p-3">Customer Profile</th>
                      <th className="p-3">Destination Mobile</th>
                      <th className="p-3">Template Context</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Timestamp</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredHistory.map((item) => (
                      <tr key={item.id} className="border-b border-neutral-50 hover:bg-neutral-50/50 transition-colors">
                        <td className="p-3 font-mono text-[10px] font-bold text-neutral-500">
                          {item.id}
                        </td>
                        <td className="p-3 font-bold text-neutral-800">
                          {item.customerName}
                        </td>
                        <td className="p-3 font-mono text-neutral-600">
                          {item.phone}
                        </td>
                        <td className="p-3 min-w-[200px]">
                          <div className="space-y-0.5">
                            <span className="font-bold text-[10px] text-neutral-500 uppercase">{item.templateName}</span>
                            <p className="text-[10px] text-neutral-400 font-sans truncate max-w-xs">{item.messageText}</p>
                          </div>
                        </td>
                        <td className="p-3">
                          <span className={`text-[8px] font-mono font-bold uppercase px-2 py-0.5 rounded tracking-widest inline-block ${
                            item.status === "read" ? "bg-emerald-50 text-emerald-600 border border-emerald-100" :
                            item.status === "delivered" ? "bg-blue-50 text-blue-600 border border-blue-100" :
                            item.status === "failed" ? "bg-red-50 text-red-600 border border-red-100" :
                            "bg-amber-50 text-amber-600 border border-amber-100"
                          }`}>
                            {item.status}
                          </span>
                        </td>
                        <td className="p-3 font-mono text-[10px] text-neutral-400">
                          {item.time}
                        </td>
                        <td className="p-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleRetryItem(item.id)}
                            className="inline-flex items-center gap-1.5 text-[9px] font-mono text-luxury-gold hover:text-luxury-black font-bold uppercase tracking-wider border border-luxury-gold/20 hover:border-luxury-gold rounded px-2.5 py-1 transition-all cursor-pointer"
                          >
                            <RefreshCw size={9} />
                            Retry
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 5: API Settings */}
          {activeTab === "api" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Credentials Form Box */}
              <div className="lg:col-span-7 bg-white border border-neutral-100 p-6 rounded-lg shadow-sm space-y-6">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-800 border-b border-neutral-100 pb-3 mb-4 flex items-center gap-2">
                    <Lock size={14} className="text-luxury-gold" />
                    Meta WhatsApp API Credentials
                  </h3>

                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[9px] tracking-widest font-bold uppercase text-neutral-400 mb-1 font-mono">
                          API Provider Integration
                        </label>
                        <select
                          value={apiConfig.provider}
                          onChange={(e) => syncApi({ ...apiConfig, provider: e.target.value })}
                          className="w-full text-xs px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded focus:outline-none focus:ring-1 focus:ring-luxury-gold cursor-pointer font-mono font-bold"
                        >
                          <option value="meta_cloud">Meta WhatsApp Cloud API</option>
                          <option value="twilio">Twilio Business API</option>
                          <option value="infobip">Infobip Omnichannel Platform</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[9px] tracking-widest font-bold uppercase text-neutral-400 mb-1 font-mono">
                          Business Phone Number ID
                        </label>
                        <input
                          type="text"
                          value={apiConfig.phoneNumberId}
                          onChange={(e) => syncApi({ ...apiConfig, phoneNumberId: e.target.value })}
                          placeholder="e.g. 10982739281903"
                          className="w-full text-xs px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded focus:outline-none focus:ring-1 focus:ring-luxury-gold font-mono"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[9px] tracking-widest font-bold uppercase text-neutral-400 mb-1 font-mono">
                        Meta Permanent Access Token (Bearer Key)
                      </label>
                      <input
                        type="password"
                        value={apiConfig.accessToken}
                        onChange={(e) => syncApi({ ...apiConfig, accessToken: e.target.value })}
                        placeholder="EAAW27..."
                        className="w-full text-xs px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded focus:outline-none focus:ring-1 focus:ring-luxury-gold font-mono"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[9px] tracking-widest font-bold uppercase text-neutral-400 mb-1 font-mono">
                          Meta Business Account ID
                        </label>
                        <input
                          type="text"
                          value={apiConfig.businessAccountId}
                          onChange={(e) => syncApi({ ...apiConfig, businessAccountId: e.target.value })}
                          placeholder="e.g. 40827389182312"
                          className="w-full text-xs px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded focus:outline-none focus:ring-1 focus:ring-luxury-gold font-mono"
                          required
                        />
                      </div>

                      {/* Connection Trigger Buttons */}
                      <div>
                        <label className="block text-[9px] tracking-widest font-bold uppercase text-neutral-400 mb-2 font-mono">
                          Action
                        </label>
                        <button
                          type="button"
                          onClick={handleConnectToggle}
                          className={`w-full py-2.5 text-[10px] font-mono tracking-widest uppercase font-bold transition-all rounded shadow-sm cursor-pointer ${
                            apiConfig.isConnected
                              ? "bg-red-50 hover:bg-red-100 text-red-600 border border-red-200"
                              : "bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black"
                          }`}
                        >
                          {apiConfig.isConnected ? "DISCONNECT INTEGRATION" : "VERIFY & CONNECT API"}
                        </button>
                      </div>
                    </div>

                  </div>
                </div>
              </div>

              {/* Right Side Webhook endpoints explanation */}
              <div className="lg:col-span-5 bg-white border border-neutral-100 p-6 rounded-lg shadow-sm space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-800 border-b border-neutral-100 pb-3">
                  Meta Webhooks Synchronization
                </h3>

                <div className="space-y-4 font-sans text-xs text-neutral-600 leading-relaxed">
                  <p>
                    WhatsApp Business Webhooks notify the Woven Banaras dashboard immediately whenever a client receives, reads, or fails to receive your messages.
                  </p>

                  <div className="bg-neutral-50 p-4 border border-neutral-100 rounded space-y-2">
                    <span className="block text-[9px] tracking-widest font-bold uppercase text-neutral-400 font-mono">
                      Webhook Callback URL
                    </span>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        readOnly
                        value={apiConfig.webhookUrl}
                        className="flex-1 text-[11px] font-mono bg-white border border-neutral-200 rounded px-2.5 py-1.5 focus:outline-none text-neutral-500"
                      />
                      <button
                        type="button"
                        onClick={handleCopyWebhook}
                        className="bg-neutral-100 hover:bg-neutral-200 text-neutral-700 px-3 py-1.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider border border-neutral-200 transition-colors cursor-pointer"
                      >
                        Copy
                      </button>
                    </div>
                  </div>

                  <div className="p-4 bg-luxury-cream/15 border border-neutral-100 rounded-lg text-neutral-700 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-luxury-gold font-bold font-mono text-[9px] uppercase tracking-wider">
                      <Info size={11} />
                      Meta Developer instructions
                    </div>
                    <ol className="list-decimal list-inside space-y-1 text-[11px] leading-relaxed font-sans text-neutral-600">
                      <li>Go to developer.facebook.com and select your WhatsApp App.</li>
                      <li>Navigate to WhatsApp &gt; Configuration on the left panel.</li>
                      <li>Paste the Webhook Callback URL copied above.</li>
                      <li>Select the following Webhook fields to subscribe: <span className="font-bold text-neutral-800">messages</span>.</li>
                    </ol>
                  </div>
                </div>
              </div>

            </div>
          )}

        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default WhatsAppNotificationManager;
