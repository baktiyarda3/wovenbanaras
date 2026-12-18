/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  MessageSquare, 
  Phone, 
  Mail, 
  Search, 
  Truck, 
  RotateCcw, 
  DollarSign, 
  HelpCircle, 
  Send, 
  CheckCircle2, 
  ArrowRight, 
  Clock, 
  AlertCircle, 
  ChevronDown, 
  Upload, 
  X, 
  FileText, 
  Calendar, 
  ShieldCheck,
  ChevronRight,
  Info
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useApp } from "../../core/providers/AppContext";
import { supportService, SupportSettings, FAQItem, SupportTicket } from "../../core/services/supportService";
import { Order, OrderStatus } from "../../types";

type SupportTab = "home" | "track" | "return" | "refund" | "faq" | "ticket";

export function SupportView() {
  const { navigateTo } = useApp();
  const [activeTab, setActiveTab] = useState<SupportTab>("home");
  const [settings, setSettings] = useState<SupportSettings | null>(null);
  const [faqs, setFaqs] = useState<FAQItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Search and Input States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFAQCategory, setSelectedFAQCategory] = useState<string>("All");

  // Order Tracker State
  const [trackInput, setTrackInput] = useState("");
  const [trackedOrders, setTrackedOrders] = useState<Order[]>([]);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingSearched, setTrackingSearched] = useState(false);

  // Return/Exchange State
  const [returnOrderId, setReturnOrderId] = useState("");
  const [returnType, setReturnType] = useState<"return" | "exchange">("return");
  const [returnReason, setReturnReason] = useState("");
  const [returnEmail, setReturnEmail] = useState("");
  const [returnPhone, setReturnPhone] = useState("");
  const [returnImages, setReturnImages] = useState<string[]>([]);
  const [returnSubmitting, setReturnSubmitting] = useState(false);
  const [returnSuccess, setReturnSuccess] = useState(false);

  // Refund Status State
  const [refundOrderId, setRefundOrderId] = useState("");
  const [refundSearchLoading, setRefundSearchLoading] = useState(false);
  const [refundOrder, setRefundOrder] = useState<Order | null>(null);
  const [refundTicket, setRefundTicket] = useState<SupportTicket | null>(null);
  const [refundSearched, setRefundSearched] = useState(false);

  // Support Ticket State
  const [ticketOrderId, setTicketOrderId] = useState("");
  const [ticketReason, setTicketReason] = useState("");
  const [ticketEmail, setTicketEmail] = useState("");
  const [ticketPhone, setTicketPhone] = useState("");
  const [ticketSubmitting, setTicketSubmitting] = useState(false);
  const [ticketSuccess, setTicketSuccess] = useState(false);

  // UI accordion state for FAQs
  const [expandedFAQId, setExpandedFAQId] = useState<string | null>(null);

  // Load support configuration & FAQs
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [supportSettings, loadedFaqs] = await Promise.all([
          supportService.getSettings(),
          supportService.getFAQs()
        ]);
        setSettings(supportSettings);
        setFaqs(loadedFaqs);
      } catch (err) {
        console.error("Error loading support data:", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
    
    // Increment general FAQ/Support page view
    supportService.trackClick("faqViews");
  }, []);

  // Determine if business is currently online
  const isOnlineNow = (): { isOnline: boolean; currentSched?: string } => {
    if (!settings) return { isOnline: false };
    
    // Check if offline or holiday mode is explicitly active
    // But wait, the user's settings might have holidayMode or offlineMode
    // Let's check from the WhatsApp Support Widget logic or settings businessHours
    const now = new Date();
    const dayNames = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;
    const currentDay = dayNames[now.getDay()];
    const schedule = settings.businessHours[currentDay];

    if (!schedule || !schedule.active) {
      return { isOnline: false, currentSched: "Closed Today" };
    }

    const [openH, openM] = schedule.open.split(":").map(Number);
    const [closeH, closeM] = schedule.close.split(":").map(Number);

    const currentTimeInMinutes = now.getHours() * 60 + now.getMinutes();
    const openTimeInMinutes = openH * 60 + openM;
    const closeTimeInMinutes = closeH * 60 + closeM;

    const isOnline = currentTimeInMinutes >= openTimeInMinutes && currentTimeInMinutes <= closeTimeInMinutes;
    const formatTime = (t: string) => {
      const [h, m] = t.split(":");
      const hr = Number(h);
      const ampm = hr >= 12 ? "PM" : "AM";
      const displayHr = hr % 12 === 0 ? 12 : hr % 12;
      return `${displayHr}:${m} ${ampm}`;
    };

    return { 
      isOnline, 
      currentSched: `${formatTime(schedule.open)} - ${formatTime(schedule.close)}` 
    };
  };

  const { isOnline, currentSched } = isOnlineNow();

  // Handlers
  const handleWhatsAppClick = async () => {
    if (!settings) return;
    await supportService.trackClick("whatsappClicks");
    
    const formattedNum = settings.whatsappNumber.replace(/[^0-9]/g, "");
    const url = `https://wa.me/${formattedNum}?text=${encodeURIComponent(settings.whatsappGreeting)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleCallClick = async () => {
    if (!settings || !settings.callEnabled) return;
    await supportService.trackClick("phoneCalls");
    window.location.href = `tel:${settings.callNumber}`;
  };

  const handleEmailClick = async () => {
    if (!settings || !settings.emailEnabled) return;
    await supportService.trackClick("emailClicks");
    window.location.href = `mailto:${settings.supportEmail}?subject=${encodeURIComponent("Woven Banaras Support Request")}`;
  };

  const handleTrackOrderSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackInput.trim()) return;
    setTrackingLoading(true);
    setTrackingSearched(true);
    try {
      const results = await supportService.trackOrder(trackInput);
      setTrackedOrders(results);
    } catch (err) {
      console.error(err);
    } finally {
      setTrackingLoading(false);
    }
  };

  const handleReturnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnOrderId.trim() || !returnReason.trim() || !returnEmail.trim()) return;
    setReturnSubmitting(true);
    try {
      const ticketId = "REQ-" + Math.floor(100000 + Math.random() * 900000);
      await supportService.submitTicket({
        id: ticketId,
        orderId: returnOrderId,
        reason: returnReason,
        type: returnType,
        customerEmail: returnEmail,
        customerPhone: returnPhone,
        images: returnImages
      });
      setReturnSuccess(true);
      // Reset
      setReturnOrderId("");
      setReturnReason("");
      setReturnEmail("");
      setReturnPhone("");
      setReturnImages([]);
    } catch (err) {
      console.error(err);
    } finally {
      setReturnSubmitting(false);
    }
  };

  const handleRefundSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundOrderId.trim()) return;
    setRefundSearchLoading(true);
    setRefundSearched(true);
    try {
      // Find matching order
      const orders = await supportService.trackOrder(refundOrderId);
      if (orders.length > 0) {
        setRefundOrder(orders[0]);
      } else {
        setRefundOrder(null);
      }

      // Also search support tickets for any returns matching this order
      const tickets = await supportService.getTickets();
      const matchedTicket = tickets.find(t => t.orderId.toLowerCase() === refundOrderId.trim().toLowerCase());
      setRefundTicket(matchedTicket || null);
    } catch (err) {
      console.error(err);
    } finally {
      setRefundSearchLoading(false);
    }
  };

  const handleTicketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketOrderId.trim() || !ticketReason.trim() || !ticketEmail.trim()) return;
    setTicketSubmitting(true);
    try {
      const ticketId = "TCK-" + Math.floor(100000 + Math.random() * 900000);
      await supportService.submitTicket({
        id: ticketId,
        orderId: ticketOrderId,
        reason: ticketReason,
        type: "ticket",
        customerEmail: ticketEmail,
        customerPhone: ticketPhone
      });
      setTicketSuccess(true);
      // Reset
      setTicketOrderId("");
      setTicketReason("");
      setTicketEmail("");
      setTicketPhone("");
    } catch (err) {
      console.error(err);
    } finally {
      setTicketSubmitting(false);
    }
  };

  const toggleFAQ = async (id: string) => {
    if (expandedFAQId === id) {
      setExpandedFAQId(null);
    } else {
      setExpandedFAQId(id);
      await supportService.trackClick("faqViews");
    }
  };

  // Filter FAQs
  const filteredFAQs = faqs.filter(faq => {
    const matchesCategory = selectedFAQCategory === "All" || faq.category === selectedFAQCategory;
    const matchesQuery = faq.question.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         faq.answer.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesQuery;
  });

  const categories = ["All", "Orders", "Shipping", "Payments", "Returns", "Products", "General"];

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] py-12">
        <div className="w-10 h-10 border-4 border-luxury-gold/30 border-t-luxury-black rounded-full animate-spin"></div>
        <p className="mt-4 text-xs font-serif tracking-[0.2em] uppercase text-gray-500 animate-pulse">
          Curation Support Loading...
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10" id="support-center-container">
      
      {/* LUXURY HERO HEADER */}
      <div className="text-center mb-12 relative py-8 border-b border-luxury-border/30">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-px bg-luxury-gold/50"></div>
        <h1 className="text-3xl sm:text-4xl font-serif text-luxury-black tracking-[0.1em] mb-4">
          How can we help you today?
        </h1>
        <p className="max-w-2xl mx-auto text-sm text-gray-500 leading-relaxed font-serif italic">
          Welcome to Woven Banaras Customer Assistance. Our weavers, artisan managers, and customer concierges are available to make your drape experience seamless.
        </p>
        
        {/* ONLINE STATUS CARD */}
        <div className="mt-6 inline-flex items-center gap-3 bg-luxury-gray-light/40 border border-luxury-border/40 px-4 py-2 rounded-none">
          <span className={`w-2.5 h-2.5 rounded-full ${isOnline ? "bg-green-600 animate-pulse" : "bg-amber-500"}`}></span>
          <span className="text-[11px] tracking-widest font-mono uppercase font-bold text-luxury-black">
            Weavers Support: {isOnline ? "ONLINE" : "OFFLINE"}
          </span>
          <span className="text-[11px] font-mono text-gray-400">
            ({currentSched || "Closed"})
          </span>
        </div>
      </div>

      {/* QUICK CHANNELS GRID (Cards layout) */}
      {activeTab === "home" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          
          {/* WHATSAPP SUPPORT CARD */}
          <motion.div 
            whileHover={{ y: -4 }}
            className="border border-luxury-border/80 p-6 bg-white flex flex-col justify-between hover:shadow-lg transition-all duration-300"
            id="card-whatsapp"
          >
            <div>
              <div className="w-10 h-10 bg-green-50 flex items-center justify-center mb-4 border border-green-200">
                <MessageSquare className="text-green-600" size={20} />
              </div>
              <h3 className="text-sm font-serif tracking-[0.1em] font-semibold text-luxury-black uppercase mb-2">
                Chat on WhatsApp
              </h3>
              <p className="text-xs text-gray-500 leading-relaxed mb-4">
                Instantly connect with our master drapers for fabric videos, zari shine checks, and quick updates.
              </p>
            </div>
            <button
              onClick={handleWhatsAppClick}
              className="w-full flex items-center justify-center gap-2 py-2.5 text-[10px] font-bold tracking-[0.2em] uppercase border border-green-600 text-green-600 hover:bg-green-600 hover:text-white transition-all cursor-pointer"
            >
              Start Chat
              <ArrowRight size={12} />
            </button>
          </motion.div>

          {/* TELEPHONE SUPPORT CARD */}
          <motion.div 
            whileHover={{ y: -4 }}
            className={`border border-luxury-border/80 p-6 bg-white flex flex-col justify-between hover:shadow-lg transition-all duration-300 ${!settings?.callEnabled ? 'opacity-60' : ''}`}
            id="card-call"
          >
            <div>
              <div className="w-10 h-10 bg-luxury-gray-light flex items-center justify-center mb-4 border border-luxury-border">
                <Phone className="text-luxury-black" size={18} />
              </div>
              <h3 className="text-sm font-serif tracking-[0.1em] font-semibold text-luxury-black uppercase mb-2">
                Call Support
              </h3>
              <p className="text-xs text-gray-500 leading-relaxed mb-4">
                Speak directly with an expert advisor regarding silk marks, heritage handloom authenticity, or orders.
              </p>
            </div>
            <button
              onClick={handleCallClick}
              disabled={!settings?.callEnabled}
              className="w-full flex items-center justify-center gap-2 py-2.5 text-[10px] font-bold tracking-[0.2em] uppercase border border-luxury-black text-luxury-black hover:bg-luxury-black hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              {settings?.callEnabled ? "Call Advisor" : "Calls Unavailable"}
              <Phone size={11} />
            </button>
          </motion.div>

          {/* EMAIL SUPPORT CARD */}
          <motion.div 
            whileHover={{ y: -4 }}
            className={`border border-luxury-border/80 p-6 bg-white flex flex-col justify-between hover:shadow-lg transition-all duration-300 ${!settings?.emailEnabled ? 'opacity-60' : ''}`}
            id="card-email"
          >
            <div>
              <div className="w-10 h-10 bg-amber-50 flex items-center justify-center mb-4 border border-amber-200">
                <Mail className="text-amber-800" size={18} />
              </div>
              <h3 className="text-sm font-serif tracking-[0.1em] font-semibold text-luxury-black uppercase mb-2">
                Email Support
              </h3>
              <p className="text-xs text-gray-500 leading-relaxed mb-4">
                Submit complex requests, share custom wedding themes, or provide bank details for refund transfers.
              </p>
            </div>
            <button
              onClick={handleEmailClick}
              disabled={!settings?.emailEnabled}
              className="w-full flex items-center justify-center gap-2 py-2.5 text-[10px] font-bold tracking-[0.2em] uppercase border border-amber-800 text-amber-800 hover:bg-amber-800 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              {settings?.emailEnabled ? "Email Team" : "Email Offline"}
              <Mail size={11} />
            </button>
          </motion.div>

        </div>
      )}

      {/* CORE FUNCTIONAL SECTIONS SWITCHER */}
      <div className="border-b border-luxury-border/40 mb-8 flex overflow-x-auto scrollbar-none gap-2 sm:gap-4 pb-px">
        {[
          { id: "home", label: "Overview", icon: <ShieldCheck size={14} /> },
          { id: "track", label: "Track Order", icon: <Truck size={14} /> },
          { id: "return", label: "Return & Exchange", icon: <RotateCcw size={14} /> },
          { id: "refund", label: "Refund Status", icon: <DollarSign size={14} /> },
          { id: "faq", label: "FAQs & Guides", icon: <HelpCircle size={14} /> },
          { id: "ticket", label: "Submit Ticket", icon: <FileText size={14} /> }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as SupportTab)}
            className={`px-4 py-3 text-[10px] tracking-widest uppercase font-bold whitespace-nowrap flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
              activeTab === tab.id
                ? "border-luxury-black text-luxury-black font-extrabold"
                : "border-transparent text-gray-400 hover:text-luxury-black"
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* RENDER ACTIVE TAB WITH MOTION */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.25 }}
          className="bg-white"
        >
          {/* TAB: OVERVIEW / WELCOME */}
          {activeTab === "home" && (
            <div className="space-y-8" id="support-overview">
              <div className="bg-luxury-gray-light/30 p-8 border border-luxury-border/40">
                <div className="max-w-3xl">
                  <h2 className="text-xl font-serif text-luxury-black mb-3">
                    Assistance Tailored to Handwoven Craft
                  </h2>
                  <p className="text-xs text-gray-600 leading-relaxed mb-6">
                    Each Banarasi Saree is individually curated and double-inspected before leaving Varanasi. If you have questions about the handloom weave, silk-mark credentials, or wish to start a Return/Exchange, select the appropriate options above or search our Knowledge Base below.
                  </p>
                  <div className="flex flex-wrap gap-4">
                    <button
                      onClick={() => setActiveTab("faq")}
                      className="bg-luxury-black text-white px-5 py-2.5 text-[10px] tracking-widest font-bold uppercase hover:bg-luxury-gold hover:text-luxury-black transition-all cursor-pointer"
                    >
                      Browse FAQs
                    </button>
                    <button
                      onClick={() => setActiveTab("track")}
                      className="border border-luxury-black text-luxury-black px-5 py-2.5 text-[10px] tracking-widest font-bold uppercase hover:bg-luxury-gray-light transition-all cursor-pointer"
                    >
                      Track Order Status
                    </button>
                  </div>
                </div>
              </div>

              {/* QUICK LINKS BANNER */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="border border-luxury-border/50 p-6 flex items-start gap-4">
                  <div className="w-10 h-10 shrink-0 bg-luxury-gray-light flex items-center justify-center">
                    <RotateCcw size={16} className="text-luxury-black" />
                  </div>
                  <div>
                    <h4 className="text-xs tracking-wider uppercase font-bold text-luxury-black mb-1">
                      7-Day Hassle-Free Return policy
                    </h4>
                    <p className="text-xs text-gray-500 leading-relaxed mb-2">
                      Request return or exchange instantly online. A courier team will pick up the parcel from your address.
                    </p>
                    <button onClick={() => setActiveTab("return")} className="text-[10px] tracking-widest font-bold text-luxury-gold uppercase hover:underline">
                      Initiate Return <ArrowRight size={10} className="inline ml-1" />
                    </button>
                  </div>
                </div>

                <div className="border border-luxury-border/50 p-6 flex items-start gap-4">
                  <div className="w-10 h-10 shrink-0 bg-luxury-gray-light flex items-center justify-center">
                    <DollarSign size={16} className="text-luxury-black" />
                  </div>
                  <div>
                    <h4 className="text-xs tracking-wider uppercase font-bold text-luxury-black mb-1">
                      Transparent Refund Processing
                    </h4>
                    <p className="text-xs text-gray-500 leading-relaxed mb-2">
                      Track the direct refund status of your cancelled orders or verified return inspections instantly.
                    </p>
                    <button onClick={() => setActiveTab("refund")} className="text-[10px] tracking-widest font-bold text-luxury-gold uppercase hover:underline">
                      Check Refunds <ArrowRight size={10} className="inline ml-1" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: TRACK ORDER */}
          {activeTab === "track" && (
            <div className="space-y-8" id="track-order-section">
              <div className="max-w-xl border border-luxury-border p-8 bg-white">
                <h3 className="text-base font-serif tracking-wide text-luxury-black mb-2">
                  Track Your Dispatch Journey
                </h3>
                <p className="text-xs text-gray-500 mb-6 leading-relaxed">
                  Enter your unique Woven Banaras Order ID (e.g. `ORD-39420`) or registered Mobile Number to track the status of your order.
                </p>

                <form onSubmit={handleTrackOrderSearch} className="space-y-4">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Enter Order ID or Phone Number"
                      value={trackInput}
                      onChange={(e) => setTrackInput(e.target.value)}
                      className="flex-grow border border-luxury-border/85 px-4 py-2.5 text-xs focus:outline-none focus:border-luxury-black placeholder-gray-400 font-mono"
                    />
                    <button
                      type="submit"
                      disabled={trackingLoading}
                      className="bg-luxury-black text-white px-6 py-2.5 text-[10px] tracking-widest font-bold uppercase hover:bg-luxury-gold hover:text-luxury-black transition-all cursor-pointer flex items-center gap-2 shrink-0"
                    >
                      {trackingLoading ? "Searching..." : "Track"}
                      <Search size={12} />
                    </button>
                  </div>
                </form>
              </div>

              {/* TRACKING RESULTS VIEW */}
              {trackingSearched && (
                <div className="border border-luxury-border/60 p-6 md:p-8">
                  {trackingLoading ? (
                    <div className="py-12 text-center text-xs tracking-wider font-mono text-gray-400 animate-pulse">
                      Retrieving live logistics manifest...
                    </div>
                  ) : trackedOrders.length === 0 ? (
                    <div className="py-10 text-center space-y-3">
                      <AlertCircle className="mx-auto text-amber-500" size={32} />
                      <p className="text-sm font-serif text-luxury-black font-semibold">
                        No order matched your input
                      </p>
                      <p className="text-xs text-gray-400 max-w-sm mx-auto">
                        Please check if the Order ID matches your invoice, or verify your registered mobile number has the correct country code format.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-10">
                      <h4 className="text-xs tracking-[0.2em] font-serif uppercase text-luxury-black font-semibold border-b border-luxury-border/30 pb-3">
                        We found {trackedOrders.length} matching order(s)
                      </h4>

                      {trackedOrders.map((order) => (
                        <div key={order.id} className="border border-luxury-border/40 p-6 bg-luxury-gray-light/10 space-y-6">
                          
                          {/* Top Meta */}
                          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-luxury-border/30 pb-4">
                            <div>
                              <p className="text-[10px] tracking-widest text-gray-400 uppercase font-mono mb-1">
                                Order Identifier
                              </p>
                              <p className="text-xs font-mono font-bold text-luxury-black">
                                {order.id}
                              </p>
                            </div>
                            <div>
                              <p className="text-[10px] tracking-widest text-gray-400 uppercase font-mono mb-1">
                                Ordered Date
                              </p>
                              <p className="text-xs font-mono text-luxury-black">
                                {order.createdAt ? new Date(order.createdAt).toLocaleDateString("en-IN", { day: 'numeric', month: 'short', year: 'numeric' }) : "-"}
                              </p>
                            </div>
                            <div>
                              <p className="text-[10px] tracking-widest text-gray-400 uppercase font-mono mb-1">
                                Delivery Address
                              </p>
                              <p className="text-xs font-serif text-luxury-black">
                                {order.shippingAddress?.city}, {order.shippingAddress?.state}
                              </p>
                            </div>
                            <div>
                              <p className="text-[10px] tracking-widest text-gray-400 uppercase font-mono mb-1">
                                Total Paid
                              </p>
                              <p className="text-xs font-mono font-bold text-luxury-gold">
                                ₹{order.total?.toLocaleString("en-IN")}
                              </p>
                            </div>
                            <div>
                              <span className={`px-3 py-1 text-[9px] tracking-widest font-mono font-bold uppercase rounded-none border ${
                                order.status === "Delivered"
                                  ? "bg-green-50 border-green-200 text-green-700"
                                  : order.status === "Shipped"
                                  ? "bg-blue-50 border-blue-200 text-blue-700"
                                  : order.status === "Cancelled"
                                  ? "bg-red-50 border-red-200 text-red-700"
                                  : "bg-amber-50 border-amber-200 text-amber-700"
                              }`}>
                                {order.status}
                              </span>
                            </div>
                          </div>

                          {/* Items Breakdown */}
                          <div className="space-y-3">
                            <p className="text-[10px] tracking-widest text-gray-400 uppercase font-mono">
                              Items In Parcel
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              {order.items?.map((item, idx) => (
                                <div key={idx} className="flex gap-3 items-center">
                                  <img 
                                    src={item.productImage || "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=150&q=80"} 
                                    alt={item.productName} 
                                    className="w-12 h-16 object-cover border border-luxury-border/30 shrink-0"
                                    referrerPolicy="no-referrer"
                                  />
                                  <div className="min-w-0">
                                    <p className="text-xs font-serif text-luxury-black font-semibold truncate">
                                      {item.productName}
                                    </p>
                                    <p className="text-[10px] text-gray-400 font-mono">
                                      SKU: {item.sku} • Qty: {item.quantity}
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Timeline visualization */}
                          <div className="pt-4 border-t border-luxury-border/30">
                            <p className="text-[10px] tracking-widest text-gray-400 uppercase font-mono mb-6">
                              Logistics Progression
                            </p>
                            
                            <div className="relative flex flex-col md:flex-row justify-between gap-6 md:gap-2">
                              {/* Connector line (desktop) */}
                              <div className="absolute top-4 left-4 right-4 h-0.5 bg-gray-200 hidden md:block -z-10"></div>
                              
                              {[
                                { title: "Order Placed", desc: "Awaiting artisan check", done: true },
                                { title: "Double Inspected", desc: "Zari and thread verified", done: (order.status as string) !== "Pending" && order.status !== OrderStatus.PENDING },
                                { title: "Shipped", desc: order.tracking?.courier ? `via ${order.tracking.courier}` : "Awaiting dispatch", done: [OrderStatus.SHIPPED, OrderStatus.DELIVERED, "Shipped", "Delivered"].includes(order.status as any) },
                                { title: "Delivered", desc: "Handover complete", done: order.status === OrderStatus.DELIVERED || (order.status as string) === "Delivered" }
                              ].map((step, sIdx) => (
                                <div key={sIdx} className="flex md:flex-col items-start md:items-center gap-4 md:gap-2 text-left md:text-center md:flex-1 relative">
                                  <div className={`w-8 h-8 rounded-full border flex items-center justify-center font-mono font-bold text-xs shrink-0 ${
                                    step.done 
                                      ? "bg-luxury-black border-luxury-black text-white" 
                                      : "bg-white border-gray-200 text-gray-300"
                                  }`}>
                                    {step.done ? "✓" : sIdx + 1}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-xs font-serif font-bold text-luxury-black uppercase leading-none mb-1">
                                      {step.title}
                                    </p>
                                    <p className="text-[10px] text-gray-400">
                                      {step.desc}
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Courier tracking link */}
                          {order.tracking?.trackingNumber && (
                            <div className="p-4 bg-white border border-luxury-border/40 flex flex-wrap items-center justify-between gap-4">
                              <div className="flex items-center gap-3">
                                <Truck size={18} className="text-luxury-gold" />
                                <div>
                                  <p className="text-xs font-serif font-bold text-luxury-black uppercase leading-none mb-1">
                                    Tracking ID: {order.tracking.trackingNumber}
                                  </p>
                                  <p className="text-[10px] text-gray-400 font-mono">
                                    Courier Partner: {order.tracking.courier}
                                  </p>
                                </div>
                              </div>
                              <a
                                href={order.tracking.trackingUrl || "#"}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[10px] tracking-widest font-mono font-bold uppercase bg-luxury-black text-white px-4 py-2 hover:bg-luxury-gold hover:text-luxury-black transition-colors"
                              >
                                View Live Map Location
                              </a>
                            </div>
                          )}

                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB: RETURN & EXCHANGE */}
          {activeTab === "return" && (
            <div className="max-w-2xl border border-luxury-border p-8 bg-white" id="return-exchange-section">
              <h3 className="text-base font-serif tracking-wide text-luxury-black mb-2">
                Initiate a Return or Exchange
              </h3>
              <p className="text-xs text-gray-500 mb-6 leading-relaxed">
                We accept returns and exchanges within 7 days of delivery. Custom sarees with pre-stitched blouses or customized hand-embellishments cannot be returned.
              </p>

              {returnSuccess ? (
                <div className="text-center p-8 bg-green-50/50 border border-green-200 space-y-4">
                  <CheckCircle2 size={44} className="mx-auto text-green-600" />
                  <h4 className="text-sm font-serif font-bold text-luxury-black">
                    Return Request Submitted Successfully!
                  </h4>
                  <p className="text-xs text-gray-500 max-w-md mx-auto leading-relaxed">
                    We have received your return/exchange proposal. An artisan support representative will inspect the order history and contact you at your email within 12 business hours. Once approved, we will schedule a reverse pickup at no additional cost.
                  </p>
                  <button
                    onClick={() => setReturnSuccess(false)}
                    className="text-[10px] tracking-widest font-mono font-bold uppercase bg-luxury-black text-white px-5 py-2 hover:bg-luxury-gold hover:text-luxury-black transition-all cursor-pointer"
                  >
                    Initiate Another Request
                  </button>
                </div>
              ) : (
                <form onSubmit={handleReturnSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] tracking-widest uppercase font-bold text-gray-400 mb-1">
                        Order ID *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. ORD-10294"
                        value={returnOrderId}
                        onChange={(e) => setReturnOrderId(e.target.value)}
                        className="w-full border border-luxury-border/80 px-3 py-2 text-xs focus:outline-none focus:border-luxury-black placeholder-gray-400 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] tracking-widest uppercase font-bold text-gray-400 mb-1">
                        Request Type *
                      </label>
                      <select
                        value={returnType}
                        onChange={(e) => setReturnType(e.target.value as "return" | "exchange")}
                        className="w-full border border-luxury-border/80 px-3 py-2 text-xs focus:outline-none focus:border-luxury-black"
                      >
                        <option value="return">Return for Full Refund</option>
                        <option value="exchange">Exchange for Another Saree</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] tracking-widest uppercase font-bold text-gray-400 mb-1">
                        Registered Email *
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="e.g. customer@gmail.com"
                        value={returnEmail}
                        onChange={(e) => setReturnEmail(e.target.value)}
                        className="w-full border border-luxury-border/80 px-3 py-2 text-xs focus:outline-none focus:border-luxury-black placeholder-gray-400"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] tracking-widest uppercase font-bold text-gray-400 mb-1">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        placeholder="e.g. +91 98765 43210"
                        value={returnPhone}
                        onChange={(e) => setReturnPhone(e.target.value)}
                        className="w-full border border-luxury-border/80 px-3 py-2 text-xs focus:outline-none focus:border-luxury-black placeholder-gray-400 font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] tracking-widest uppercase font-bold text-gray-400 mb-1">
                      Reason for Return/Exchange *
                    </label>
                    <textarea
                      required
                      rows={3}
                      placeholder="Please describe why you would like to return or exchange the saree (e.g. color mismatch, weaving fault, fit issues)..."
                      value={returnReason}
                      onChange={(e) => setReturnReason(e.target.value)}
                      className="w-full border border-luxury-border/80 px-3 py-2 text-xs focus:outline-none focus:border-luxury-black placeholder-gray-400 leading-relaxed"
                    ></textarea>
                  </div>

                  {/* DRAG AND DROP FILE UPLOAD (Usability guidelines) */}
                  <div>
                    <label className="block text-[10px] tracking-widest uppercase font-bold text-gray-400 mb-1">
                      Upload Photos (Silk authenticity tag, defects if any) - Future Ready
                    </label>
                    <div className="border border-dashed border-luxury-border p-6 text-center hover:bg-luxury-gray-light/30 transition-colors cursor-pointer">
                      <Upload size={24} className="mx-auto text-gray-400 mb-2" />
                      <p className="text-xs text-luxury-black font-semibold">
                        Drag and drop files here, or click to select
                      </p>
                      <p className="text-[10px] text-gray-400 mt-1">
                        JPEG, PNG up to 10MB (Simulated upload)
                      </p>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={returnSubmitting}
                    className="w-full bg-luxury-black text-white py-3 text-[10px] tracking-widest font-bold uppercase hover:bg-luxury-gold hover:text-luxury-black transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {returnSubmitting ? "Submitting..." : "Submit Return Proposal"}
                    <Send size={11} />
                  </button>
                </form>
              )}
            </div>
          )}

          {/* TAB: REFUND STATUS */}
          {activeTab === "refund" && (
            <div className="space-y-8" id="refund-status-section">
              <div className="max-w-xl border border-luxury-border p-8 bg-white">
                <h3 className="text-base font-serif tracking-wide text-luxury-black mb-2">
                  Track Refund Progress
                </h3>
                <p className="text-xs text-gray-500 mb-6 leading-relaxed">
                  Enter your Order ID to check the payment reversal progress. Refunds are processed to the original payment method or secure bank transfer within 3 days of return approval.
                </p>

                <form onSubmit={handleRefundSearch} className="space-y-4">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="ORD-XXXXX"
                      value={refundOrderId}
                      onChange={(e) => setRefundOrderId(e.target.value)}
                      className="flex-grow border border-luxury-border/85 px-4 py-2.5 text-xs focus:outline-none focus:border-luxury-black placeholder-gray-400 font-mono"
                    />
                    <button
                      type="submit"
                      disabled={refundSearchLoading}
                      className="bg-luxury-black text-white px-6 py-2.5 text-[10px] tracking-widest font-bold uppercase hover:bg-luxury-gold hover:text-luxury-black transition-all cursor-pointer flex items-center gap-2 shrink-0"
                    >
                      {refundSearchLoading ? "Checking..." : "Verify"}
                      <DollarSign size={12} />
                    </button>
                  </div>
                </form>
              </div>

              {/* REFUND STATUS DETAILS CARDS */}
              {refundSearched && (
                <div className="border border-luxury-border/60 p-6 md:p-8">
                  {refundSearchLoading ? (
                    <div className="py-12 text-center text-xs tracking-wider font-mono text-gray-400 animate-pulse">
                      Retrieving payment merchant reversals...
                    </div>
                  ) : !refundOrder && !refundTicket ? (
                    <div className="py-10 text-center space-y-3">
                      <AlertCircle className="mx-auto text-amber-500" size={32} />
                      <p className="text-sm font-serif text-luxury-black font-semibold">
                        No refund data found for this ID
                      </p>
                      <p className="text-xs text-gray-400 max-w-sm mx-auto">
                        Please double check the Order ID. Refund records are populated once a Return Proposal is submitted or order is cancelled.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-6 max-w-2xl bg-luxury-gray-light/10 border border-luxury-border/30 p-6">
                      
                      <div className="flex items-center gap-3 border-b border-luxury-border/30 pb-4 mb-4">
                        <DollarSign size={20} className="text-luxury-gold" />
                        <div>
                          <h4 className="text-xs tracking-widest uppercase font-bold text-luxury-black font-serif">
                            Reversal Manifest: {refundOrderId}
                          </h4>
                          <p className="text-[10px] text-gray-400 font-mono">
                            Gateway: {refundOrder?.paymentMethod?.toUpperCase() || "CREDIT/UPI"}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-4 bg-white border border-luxury-border/30">
                          <p className="text-[10px] tracking-widest text-gray-400 uppercase font-mono mb-1">
                            Refund Status
                          </p>
                          <span className={`inline-block px-3 py-1 text-[10px] tracking-widest font-mono font-bold uppercase border ${
                            refundOrder?.paymentStatus === "Refunded" || refundTicket?.refundStatus === "Processed"
                              ? "bg-green-50 border-green-200 text-green-700"
                              : "bg-amber-50 border-amber-200 text-amber-700"
                          }`}>
                            {refundOrder?.paymentStatus === "Refunded" ? "PROCESSED & REVERSED" : (refundTicket?.refundStatus || "AWAITING ITEM RETURN")}
                          </span>
                        </div>

                        <div className="p-4 bg-white border border-luxury-border/30">
                          <p className="text-[10px] tracking-widest text-gray-400 uppercase font-mono mb-1">
                            Refundable Amount
                          </p>
                          <p className="text-sm font-mono font-bold text-luxury-gold">
                            ₹{(refundTicket?.refundAmount || refundOrder?.total || 0).toLocaleString("en-IN")}
                          </p>
                        </div>
                      </div>

                      {/* Refund steps */}
                      <div className="p-4 bg-white border border-luxury-border/30 space-y-3">
                        <p className="text-[10px] tracking-widest text-gray-400 uppercase font-mono">
                          Reversal Journey Timeline
                        </p>
                        
                        <div className="space-y-4 pt-2">
                          <div className="flex items-start gap-3">
                            <div className="w-5 h-5 rounded-full bg-luxury-black text-white flex items-center justify-center text-[9px] shrink-0 font-bold mt-0.5">
                              1
                            </div>
                            <div>
                              <p className="text-xs font-serif font-bold text-luxury-black uppercase">
                                Request Triggered
                              </p>
                              <p className="text-[10px] text-gray-400">
                                Refund initiated from return approval or order cancel validation.
                              </p>
                            </div>
                          </div>

                          <div className="flex items-start gap-3">
                            <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] shrink-0 font-bold mt-0.5 ${
                              refundTicket || refundOrder?.paymentStatus === "Refunded" ? "bg-luxury-black text-white" : "bg-gray-100 text-gray-300"
                            }`}>
                              2
                            </div>
                            <div>
                              <p className="text-xs font-serif font-bold text-luxury-black uppercase">
                                Item Quality Check (QC)
                              </p>
                              <p className="text-[10px] text-gray-400">
                                For returned sarees, our artisans verify the warp/weft fold integrity in our workshop.
                              </p>
                            </div>
                          </div>

                          <div className="flex items-start gap-3">
                            <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] shrink-0 font-bold mt-0.5 ${
                              refundOrder?.paymentStatus === "Refunded" ? "bg-luxury-black text-white" : "bg-gray-100 text-gray-300"
                            }`}>
                              3
                            </div>
                            <div>
                              <p className="text-xs font-serif font-bold text-luxury-black uppercase">
                                Refund Credited
                              </p>
                              <p className="text-[10px] text-gray-400">
                                Reversal processed via original merchant gateway route (takes 2-5 banking days to reflect).
                              </p>
                            </div>
                          </div>
                        </div>

                      </div>

                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB: FAQs */}
          {activeTab === "faq" && (
            <div className="space-y-8" id="faq-section">
              
              {/* Category selector + search bar */}
              <div className="flex flex-col sm:flex-row gap-4 justify-between items-stretch">
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedFAQCategory(cat)}
                      className={`px-3 py-1.5 text-[10px] tracking-widest uppercase font-bold border transition-colors cursor-pointer ${
                        selectedFAQCategory === cat
                          ? "bg-luxury-black text-white border-luxury-black"
                          : "bg-white text-gray-500 border-luxury-border hover:border-luxury-black hover:text-luxury-black"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="relative max-w-sm flex-grow">
                  <input
                    type="text"
                    placeholder="Search answers..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full border border-luxury-border/90 pl-9 pr-4 py-2 text-xs focus:outline-none focus:border-luxury-black placeholder-gray-400"
                  />
                  <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
                </div>
              </div>

              {/* Accordion container */}
              <div className="border border-luxury-border/60 divide-y divide-luxury-border/40">
                {filteredFAQs.length === 0 ? (
                  <div className="py-12 text-center text-xs text-gray-400 font-mono italic">
                    No FAQs match your search or filter selection. Try another term.
                  </div>
                ) : (
                  filteredFAQs.map((faq) => {
                    const isExpanded = expandedFAQId === faq.id;
                    return (
                      <div key={faq.id} className="bg-white hover:bg-luxury-gray-light/10 transition-colors">
                        <button
                          onClick={() => toggleFAQ(faq.id)}
                          className="w-full text-left px-6 py-4 flex items-center justify-between gap-4 cursor-pointer focus:outline-none"
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-[9px] tracking-widest uppercase font-bold text-luxury-gold bg-luxury-gray-light px-2 py-0.5 border border-luxury-border/20">
                              {faq.category}
                            </span>
                            <span className="text-xs sm:text-sm font-serif font-semibold text-luxury-black">
                              {faq.question}
                            </span>
                          </div>
                          <ChevronDown 
                            size={16} 
                            className={`text-gray-400 transition-transform duration-200 shrink-0 ${
                              isExpanded ? "rotate-180 text-luxury-black" : ""
                            }`} 
                          />
                        </button>

                        <AnimatePresence initial={false}>
                          {isExpanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2 }}
                              className="overflow-hidden"
                            >
                              <div className="px-6 pb-5 pt-1 text-xs sm:text-sm text-gray-600 leading-relaxed pl-[90px]">
                                {faq.answer}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Raise Ticket prompt */}
              <div className="p-6 bg-luxury-gray-light/30 border border-luxury-border/40 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <h4 className="text-xs tracking-wider uppercase font-bold text-luxury-black mb-1">
                    Still have questions about our weaves?
                  </h4>
                  <p className="text-xs text-gray-500">
                    Submit a direct support ticket and our team will get back to you with custom photos or answers.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab("ticket")}
                  className="bg-luxury-black text-white px-5 py-2 text-[10px] tracking-widest font-bold uppercase hover:bg-luxury-gold hover:text-luxury-black transition-colors shrink-0 cursor-pointer"
                >
                  Raise Ticket
                </button>
              </div>

            </div>
          )}

          {/* TAB: SUBMIT TICKET */}
          {activeTab === "ticket" && (
            <div className="max-w-xl border border-luxury-border p-8 bg-white" id="ticket-submit-section">
              <h3 className="text-base font-serif tracking-wide text-luxury-black mb-2">
                Raise Support Ticket
              </h3>
              <p className="text-xs text-gray-500 mb-6 leading-relaxed">
                Need specialized assistance? Raise a secure ticket. Our weaving manager will review and provide detailed guidance.
              </p>

              {ticketSuccess ? (
                <div className="text-center p-8 bg-green-50/50 border border-green-200 space-y-4">
                  <CheckCircle2 size={44} className="mx-auto text-green-600" />
                  <h4 className="text-sm font-serif font-bold text-luxury-black">
                    Support Ticket Logged!
                  </h4>
                  <p className="text-xs text-gray-500 max-w-md mx-auto leading-relaxed">
                    Your ticket has been logged in our system. A concierge agent will respond to you via your registered email address shortly.
                  </p>
                  <button
                    onClick={() => setTicketSuccess(false)}
                    className="text-[10px] tracking-widest font-mono font-bold uppercase bg-luxury-black text-white px-5 py-2 hover:bg-luxury-gold hover:text-luxury-black transition-all cursor-pointer"
                  >
                    Submit Another Ticket
                  </button>
                </div>
              ) : (
                <form onSubmit={handleTicketSubmit} className="space-y-4">
                  <div>
                    <label className="block text-[10px] tracking-widest uppercase font-bold text-gray-400 mb-1">
                      Order ID (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. ORD-39402"
                      value={ticketOrderId}
                      onChange={(e) => setTicketOrderId(e.target.value)}
                      className="w-full border border-luxury-border/80 px-3 py-2 text-xs focus:outline-none focus:border-luxury-black placeholder-gray-400 font-mono"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] tracking-widest uppercase font-bold text-gray-400 mb-1">
                        Registered Email *
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="e.g. yourname@domain.com"
                        value={ticketEmail}
                        onChange={(e) => setTicketEmail(e.target.value)}
                        className="w-full border border-luxury-border/80 px-3 py-2 text-xs focus:outline-none focus:border-luxury-black placeholder-gray-400"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] tracking-widest uppercase font-bold text-gray-400 mb-1">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        placeholder="e.g. +91 99999 88888"
                        value={ticketPhone}
                        onChange={(e) => setTicketPhone(e.target.value)}
                        className="w-full border border-luxury-border/80 px-3 py-2 text-xs focus:outline-none focus:border-luxury-black placeholder-gray-400 font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] tracking-widest uppercase font-bold text-gray-400 mb-1">
                      How Can We Help? *
                    </label>
                    <textarea
                      required
                      rows={4}
                      placeholder="Provide clear details on your question, customization requests, or logistics concerns..."
                      value={ticketReason}
                      onChange={(e) => setTicketReason(e.target.value)}
                      className="w-full border border-luxury-border/80 px-3 py-2 text-xs focus:outline-none focus:border-luxury-black placeholder-gray-400 leading-relaxed"
                    ></textarea>
                  </div>

                  <button
                    type="submit"
                    disabled={ticketSubmitting}
                    className="w-full bg-luxury-black text-white py-3 text-[10px] tracking-widest font-bold uppercase hover:bg-luxury-gold hover:text-luxury-black transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {ticketSubmitting ? "Submitting..." : "Submit Inquiry Ticket"}
                    <Send size={11} />
                  </button>
                </form>
              )}
            </div>
          )}

        </motion.div>
      </AnimatePresence>
      
    </div>
  );
}
