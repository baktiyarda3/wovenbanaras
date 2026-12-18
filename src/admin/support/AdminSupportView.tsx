/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  MessageSquare, 
  Phone, 
  Mail, 
  Plus, 
  Trash2, 
  Save, 
  Edit, 
  CheckCircle, 
  Calendar, 
  Clock, 
  Settings, 
  HelpCircle, 
  BarChart3, 
  ArrowUp, 
  ChevronDown, 
  ChevronUp, 
  Loader2, 
  ShieldAlert, 
  List, 
  Info,
  DollarSign,
  User,
  ArrowRight,
  Filter
} from "lucide-react";
import { supportService, SupportSettings, FAQItem, SupportTicket, SupportAnalytics, BusinessHour } from "../../core/services/supportService";
import { useApp } from "../../core/providers/AppContext";

type AdminSubTab = "analytics" | "channels" | "hours" | "faqs" | "tickets";

export function AdminSupportView() {
  const { addNotification } = useApp();
  const [activeSubTab, setActiveSubTab] = useState<AdminSubTab>("analytics");
  const [settings, setSettings] = useState<SupportSettings | null>(null);
  const [faqs, setFaqs] = useState<FAQItem[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [analytics, setAnalytics] = useState<SupportAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // FAQ CRUD State
  const [isFAQModalOpen, setIsFAQModalOpen] = useState(false);
  const [editingFAQ, setEditingFAQ] = useState<FAQItem | null>(null);
  const [faqQuestion, setFaqQuestion] = useState("");
  const [faqAnswer, setFaqAnswer] = useState("");
  const [faqCategory, setFaqCategory] = useState<FAQItem["category"]>("General");

  // Holiday Add State
  const [newHolidayName, setNewHolidayName] = useState("");
  const [newHolidayDate, setNewHolidayDate] = useState("");

  // Ticket processing state
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [processingStatus, setProcessingStatus] = useState<SupportTicket["status"]>("pending");
  const [refundStatus, setRefundStatus] = useState<SupportTicket["refundStatus"]>("Pending");
  const [refundAmount, setRefundAmount] = useState(0);

  useEffect(() => {
    loadAllAdminData();
  }, [activeSubTab]);

  async function loadAllAdminData() {
    try {
      setLoading(true);
      const [supportSettings, loadedFaqs, loadedTickets, loadedAnalytics] = await Promise.all([
        supportService.getSettings(),
        supportService.getFAQs(),
        supportService.getTickets(),
        supportService.getAnalytics()
      ]);
      setSettings(supportSettings);
      setFaqs(loadedFaqs);
      setTickets(loadedTickets.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
      setAnalytics(loadedAnalytics);
    } catch (err) {
      console.error("Error loading admin support data:", err);
    } finally {
      setLoading(false);
    }
  }

  // Save Settings Handlers
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setActionLoading(true);
    try {
      await supportService.saveSettings(settings);
      addNotification("Support Saved", "Support configuration updated successfully!", "system");
    } catch (err) {
      console.error(err);
      addNotification("Save Failed", "Failed to save support settings.", "system");
    } finally {
      setActionLoading(false);
    }
  };

  // Business Hours Update Helper
  const handleHourChange = (
    day: keyof SupportSettings["businessHours"], 
    field: keyof BusinessHour, 
    value: any
  ) => {
    if (!settings) return;
    setSettings({
      ...settings,
      businessHours: {
        ...settings.businessHours,
        [day]: {
          ...settings.businessHours[day],
          [field]: value
        }
      }
    });
  };

  // Holidays
  const handleAddHoliday = () => {
    if (!settings || !newHolidayName.trim() || !newHolidayDate) return;
    const newHoliday = {
      id: "hol-" + Math.floor(1000 + Math.random() * 9000),
      name: newHolidayName,
      date: newHolidayDate,
      active: true
    };
    setSettings({
      ...settings,
      holidays: [...settings.holidays, newHoliday]
    });
    setNewHolidayName("");
    setNewHolidayDate("");
  };

  const handleRemoveHoliday = (id: string) => {
    if (!settings) return;
    setSettings({
      ...settings,
      holidays: settings.holidays.filter(h => h.id !== id)
    });
  };

  // FAQ CRUD Methods
  const handleOpenAddFAQ = () => {
    setEditingFAQ(null);
    setFaqQuestion("");
    setFaqAnswer("");
    setFaqCategory("General");
    setIsFAQModalOpen(true);
  };

  const handleOpenEditFAQ = (faq: FAQItem) => {
    setEditingFAQ(faq);
    setFaqQuestion(faq.question);
    setFaqAnswer(faq.answer);
    setFaqCategory(faq.category);
    setIsFAQModalOpen(true);
  };

  const handleSaveFAQ = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!faqQuestion.trim() || !faqAnswer.trim()) return;
    setActionLoading(true);
    try {
      if (editingFAQ) {
        const updated = {
          ...editingFAQ,
          question: faqQuestion,
          answer: faqAnswer,
          category: faqCategory
        };
        await supportService.updateFAQ(updated);
        addNotification("FAQ Updated", "FAQ question updated successfully!", "system");
      } else {
        const newFaq: FAQItem = {
          id: "faq-" + Math.floor(10000 + Math.random() * 90000),
          question: faqQuestion,
          answer: faqAnswer,
          category: faqCategory,
          displayOrder: faqs.length + 1
        };
        await supportService.addFAQ(newFaq);
        addNotification("FAQ Added", "New FAQ question added to knowledge base!", "system");
      }
      setIsFAQModalOpen(false);
      // Reload FAQs
      const loadedFaqs = await supportService.getFAQs();
      setFaqs(loadedFaqs);
    } catch (err) {
      console.error(err);
      addNotification("Save Failed", "Failed to save FAQ.", "system");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteFAQ = async (id: string) => {
    if (!window.confirm("Are you sure you want to permanently delete this FAQ item?")) return;
    setActionLoading(true);
    try {
      await supportService.deleteFAQ(id);
      addNotification("FAQ Deleted", "FAQ item deleted.", "system");
      const loadedFaqs = await supportService.getFAQs();
      setFaqs(loadedFaqs);
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleMoveFAQ = async (index: number, direction: "up" | "down") => {
    const updated = [...faqs];
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= updated.length) return;
    
    // Swap
    const temp = updated[index];
    updated[index] = updated[targetIdx];
    updated[targetIdx] = temp;
    
    setActionLoading(true);
    try {
      await supportService.saveFAQsOrder(updated);
      setFaqs(updated);
      addNotification("Sequence Updated", "FAQ display sequence updated!", "system");
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  // Ticket processing methods
  const handleOpenProcessTicket = (ticket: SupportTicket) => {
    setSelectedTicket(ticket);
    setProcessingStatus(ticket.status);
    setRefundStatus(ticket.refundStatus || "Pending");
    setRefundAmount(ticket.refundAmount || 0);
  };

  const handleSaveTicketUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;
    setActionLoading(true);
    try {
      const updates: Partial<SupportTicket> = {
        status: processingStatus,
        refundStatus: selectedTicket.type === "return" ? refundStatus : undefined,
        refundAmount: selectedTicket.type === "return" ? Number(refundAmount) : undefined,
        refundDate: selectedTicket.type === "return" && refundStatus === "Processed" ? new Date().toISOString() : undefined
      };
      await supportService.updateTicket(selectedTicket.id, updates);
      addNotification("Request Processed", "Customer request processed successfully!", "system");
      setSelectedTicket(null);
      
      // Reload tickets
      const loadedTickets = await supportService.getTickets();
      setTickets(loadedTickets.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    } catch (err) {
      console.error(err);
      addNotification("Process Failed", "Failed to process request.", "system");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] py-12">
        <Loader2 className="animate-spin text-luxury-gold mb-3" size={32} />
        <p className="text-xs font-mono text-gray-500 uppercase tracking-widest">
          Assembling Support Command Desk...
        </p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-8" id="admin-support-desk">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-luxury-border/30 pb-5">
        <div>
          <h1 className="text-xl font-serif text-luxury-black tracking-[0.1em] uppercase font-bold">
            Customer Support Center Command
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Monitor support metrics, curate drapes channels, program business hours, and approve returns.
          </p>
        </div>
        
        {/* Dynamic status */}
        <div className="bg-luxury-black text-white px-3.5 py-1.5 text-[10px] tracking-widest uppercase font-mono font-bold border border-luxury-gold/50 flex items-center gap-2">
          <Clock size={11} className="text-luxury-gold" />
          SYSTEM INTEGRATED
        </div>
      </div>

      {/* SUBTABS BAR */}
      <div className="flex overflow-x-auto scrollbar-none gap-2 pb-px border-b border-luxury-border/20">
        {[
          { id: "analytics", label: "Analytics Desk", icon: <BarChart3 size={13} /> },
          { id: "channels", label: "Support Channels", icon: <Settings size={13} /> },
          { id: "hours", label: "Hours & Holidays", icon: <Clock size={13} /> },
          { id: "faqs", label: "FAQ Manager", icon: <HelpCircle size={13} /> },
          { id: "tickets", label: "Requests Queue", icon: <List size={13} /> }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveSubTab(tab.id as AdminSubTab)}
            className={`px-4 py-2.5 text-[10px] tracking-widest uppercase font-bold whitespace-nowrap flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
              activeSubTab === tab.id
                ? "border-luxury-black text-luxury-black font-extrabold"
                : "border-transparent text-gray-400 hover:text-luxury-black"
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* SUBTAB: ANALYTICS */}
      {activeSubTab === "analytics" && analytics && (
        <div className="space-y-6 animate-fadeIn">
          
          {/* STATS HIGHLIGHT */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            
            <div className="bg-white border border-luxury-border p-4">
              <p className="text-[9px] tracking-widest text-gray-400 uppercase font-mono mb-1">
                WhatsApp Clicks
              </p>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-xl font-mono font-bold text-luxury-black">
                  {analytics.whatsappClicks}
                </span>
                <span className="text-[9px] font-mono text-green-500 font-bold bg-green-50 px-1.5 border border-green-100">
                  +12%
                </span>
              </div>
            </div>

            <div className="bg-white border border-luxury-border p-4">
              <p className="text-[9px] tracking-widest text-gray-400 uppercase font-mono mb-1">
                Phone Calls Dialed
              </p>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-xl font-mono font-bold text-luxury-black">
                  {analytics.phoneCalls}
                </span>
                <span className="text-[9px] font-mono text-amber-500 font-bold bg-amber-50 px-1.5 border border-amber-100">
                  Stable
                </span>
              </div>
            </div>

            <div className="bg-white border border-luxury-border p-4">
              <p className="text-[9px] tracking-widest text-gray-400 uppercase font-mono mb-1">
                Email Clicks
              </p>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-xl font-mono font-bold text-luxury-black">
                  {analytics.emailClicks}
                </span>
                <span className="text-[9px] font-mono text-blue-500 font-bold bg-blue-50 px-1.5 border border-blue-100">
                  Active
                </span>
              </div>
            </div>

            <div className="bg-white border border-luxury-border p-4">
              <p className="text-[9px] tracking-widest text-gray-400 uppercase font-mono mb-1">
                FAQ / Help Reads
              </p>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-xl font-mono font-bold text-luxury-black">
                  {analytics.faqViews}
                </span>
                <span className="text-[9px] font-mono text-luxury-gold font-bold bg-luxury-gray-light px-1.5 border border-luxury-border/30">
                  Highest
                </span>
              </div>
            </div>

            <div className="bg-white border border-luxury-border p-4 col-span-2 md:col-span-1">
              <p className="text-[9px] tracking-widest text-gray-400 uppercase font-mono mb-1">
                Support Requests
              </p>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-xl font-mono font-bold text-luxury-black">
                  {analytics.supportRequests}
                </span>
                <span className="text-[9px] font-mono text-red-500 font-bold bg-red-50 px-1.5 border border-red-100">
                  {tickets.filter(t => t.status === "pending").length} New
                </span>
              </div>
            </div>

          </div>

          {/* TRAFFIC COMPARISON & GUIDE */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            <div className="bg-white border border-luxury-border p-6 space-y-4">
              <h3 className="text-xs tracking-[0.2em] font-serif uppercase font-bold text-luxury-black border-b border-luxury-border/30 pb-2">
                Helpdesk Distribution
              </h3>
              
              <div className="space-y-3 font-mono text-[11px]">
                {[
                  { name: "WhatsApp Chat", count: analytics.whatsappClicks, pct: analytics.whatsappClicks + analytics.phoneCalls + analytics.emailClicks === 0 ? 0 : Math.round((analytics.whatsappClicks / (analytics.whatsappClicks + analytics.phoneCalls + analytics.emailClicks)) * 100), color: "bg-green-600" },
                  { name: "Phone Calls", count: analytics.phoneCalls, pct: analytics.whatsappClicks + analytics.phoneCalls + analytics.emailClicks === 0 ? 0 : Math.round((analytics.phoneCalls / (analytics.whatsappClicks + analytics.phoneCalls + analytics.emailClicks)) * 100), color: "bg-luxury-black" },
                  { name: "Support Email", count: analytics.emailClicks, pct: analytics.whatsappClicks + analytics.phoneCalls + analytics.emailClicks === 0 ? 0 : Math.round((analytics.emailClicks / (analytics.whatsappClicks + analytics.phoneCalls + analytics.emailClicks)) * 100), color: "bg-amber-600" }
                ].map((item, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-luxury-black">
                      <span>{item.name} ({item.count})</span>
                      <span>{item.pct}%</span>
                    </div>
                    <div className="w-full bg-gray-100 h-2">
                      <div className={`h-full ${item.color}`} style={{ width: `${item.pct}%` }}></div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-3.5 bg-luxury-gray-light/40 border border-luxury-border/30 text-[10px] text-gray-500 leading-relaxed font-serif italic flex gap-2">
                <Info size={14} className="text-luxury-gold shrink-0 mt-0.5" />
                This distribution measures customer click-rates when browsing contact buttons. Clear FAQ pages reduce call workloads by up to 30%.
              </div>
            </div>

            <div className="bg-white border border-luxury-border p-6 flex flex-col justify-between">
              <div>
                <h3 className="text-xs tracking-[0.2em] font-serif uppercase font-bold text-luxury-black border-b border-luxury-border/30 pb-2 mb-3">
                  Pending Returns / Exchange
                </h3>
                {tickets.filter(t => t.status === "pending").length === 0 ? (
                  <p className="text-xs font-serif text-gray-400 italic py-6 text-center">
                    All customer return claims are fully up to date. Excellent work!
                  </p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {tickets.filter(t => t.status === "pending").map((ticket) => (
                      <div key={ticket.id} className="p-3 border border-luxury-border/30 bg-luxury-gray-light/20 flex justify-between items-center text-xs">
                        <div>
                          <span className="font-mono font-bold text-luxury-black">{ticket.id}</span>
                          <span className="text-gray-400 font-mono ml-2">({ticket.orderId})</span>
                          <p className="text-[10px] text-gray-500 font-serif line-clamp-1 mt-0.5">{ticket.reason}</p>
                        </div>
                        <button
                          onClick={() => { setActiveSubTab("tickets"); handleOpenProcessTicket(ticket); }}
                          className="bg-luxury-black text-white px-2.5 py-1 text-[9px] tracking-wider uppercase hover:bg-luxury-gold hover:text-luxury-black transition-colors cursor-pointer"
                        >
                          Review
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <button
                onClick={() => setActiveSubTab("tickets")}
                className="w-full mt-4 border border-luxury-black text-luxury-black text-[10px] tracking-widest font-mono font-bold uppercase py-2 hover:bg-luxury-gray-light transition-colors text-center"
              >
                Go to Requests Queue
              </button>
            </div>

          </div>

        </div>
      )}

      {/* SUBTAB: CHANNELS SETTINGS */}
      {activeSubTab === "channels" && settings && (
        <form onSubmit={handleSaveSettings} className="bg-white border border-luxury-border p-6 space-y-6 animate-fadeIn">
          <h3 className="text-xs tracking-[0.2em] font-serif uppercase font-bold text-luxury-black border-b border-luxury-border/30 pb-2">
            Channel Access & Routing
          </h3>

          {/* TELEPHONE CHANNEL */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-serif font-bold text-luxury-black uppercase flex items-center gap-2">
                <Phone size={14} className="text-luxury-gold" />
                Phone Support Desk
              </span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={settings.callEnabled}
                  onChange={(e) => setSettings({ ...settings, callEnabled: e.target.checked })}
                  className="sr-only peer" 
                />
                <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-luxury-black"></div>
              </label>
            </div>
            {settings.callEnabled && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] tracking-widest uppercase font-bold text-gray-400 mb-1">
                    Support Phone Number
                  </label>
                  <input
                    type="text"
                    value={settings.callNumber}
                    onChange={(e) => setSettings({ ...settings, callNumber: e.target.value })}
                    className="w-full border border-luxury-border/80 px-3 py-2 text-xs focus:outline-none focus:border-luxury-black font-mono"
                  />
                  <p className="text-[9px] text-gray-400 mt-1">
                    Provide the support contact phone with area country code (e.g. +91 98765 43210) for dialer trigger.
                  </p>
                </div>
              </div>
            )}
          </div>

          <hr className="border-luxury-border/30" />

          {/* EMAIL CHANNEL */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-serif font-bold text-luxury-black uppercase flex items-center gap-2">
                <Mail size={14} className="text-luxury-gold" />
                Email Support Team
              </span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={settings.emailEnabled}
                  onChange={(e) => setSettings({ ...settings, emailEnabled: e.target.checked })}
                  className="sr-only peer" 
                />
                <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-luxury-black"></div>
              </label>
            </div>
            {settings.emailEnabled && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] tracking-widest uppercase font-bold text-gray-400 mb-1">
                    Official Support Email Address
                  </label>
                  <input
                    type="email"
                    value={settings.supportEmail}
                    onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                    className="w-full border border-luxury-border/80 px-3 py-2 text-xs focus:outline-none focus:border-luxury-black"
                  />
                  <p className="text-[9px] text-gray-400 mt-1">
                    Official customer care inbox to receive order tracking or exchange issues.
                  </p>
                </div>
              </div>
            )}
          </div>

          <hr className="border-luxury-border/30" />

          {/* WHATSAPP SUPPORT COORDINATES */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-serif font-bold text-luxury-black uppercase flex items-center gap-2">
                <MessageSquare size={14} className="text-luxury-gold" />
                WhatsApp click-to-chat Integration
              </span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={settings.whatsappEnabled}
                  onChange={(e) => setSettings({ ...settings, whatsappEnabled: e.target.checked })}
                  className="sr-only peer" 
                />
                <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-luxury-black"></div>
              </label>
            </div>
            {settings.whatsappEnabled && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] tracking-widest uppercase font-bold text-gray-400 mb-1">
                    WhatsApp Support Number (Country Code Only digits)
                  </label>
                  <input
                    type="text"
                    value={settings.whatsappNumber}
                    onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
                    className="w-full border border-luxury-border/80 px-3 py-2 text-xs focus:outline-none focus:border-luxury-black font-mono"
                  />
                  <p className="text-[9px] text-gray-400 mt-1">
                    Include country code without special characters (e.g. 919876543210 for India).
                  </p>
                </div>
                <div>
                  <label className="block text-[10px] tracking-widest uppercase font-bold text-gray-400 mb-1">
                    Default Click Greeting Template
                  </label>
                  <input
                    type="text"
                    value={settings.whatsappGreeting}
                    onChange={(e) => setSettings({ ...settings, whatsappGreeting: e.target.value })}
                    className="w-full border border-luxury-border/80 px-3 py-2 text-xs focus:outline-none focus:border-luxury-black"
                  />
                  <p className="text-[9px] text-gray-400 mt-1">
                    Default message template pre-loaded on customer click-to-chat.
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-luxury-border/20 flex justify-end">
            <button
              type="submit"
              disabled={actionLoading}
              className="bg-luxury-black text-white px-6 py-2.5 text-[10px] tracking-widest font-mono font-bold uppercase hover:bg-luxury-gold hover:text-luxury-black transition-colors flex items-center gap-2 cursor-pointer"
            >
              {actionLoading ? <Loader2 className="animate-spin" size={12} /> : <Save size={12} />}
              Save Channels Settings
            </button>
          </div>
        </form>
      )}

      {/* SUBTAB: HOURS & HOLIDAYS */}
      {activeSubTab === "hours" && settings && (
        <form onSubmit={handleSaveSettings} className="space-y-6 animate-fadeIn">
          
          {/* BUSINESS HOURS GRID */}
          <div className="bg-white border border-luxury-border p-6 space-y-4">
            <h3 className="text-xs tracking-[0.2em] font-serif uppercase font-bold text-luxury-black border-b border-luxury-border/30 pb-2">
              Weavers Support working schedule
            </h3>
            
            <div className="divide-y divide-luxury-border/20">
              {(Object.keys(settings.businessHours) as Array<keyof SupportSettings["businessHours"]>).map((day) => {
                const dayLabel = day.toUpperCase();
                const sched = settings.businessHours[day];
                return (
                  <div key={day} className="py-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                    <div className="w-24 shrink-0">
                      <span className="text-xs font-mono font-bold text-luxury-black">
                        {dayLabel}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 flex-grow">
                      <div>
                        <label className="inline-flex items-center cursor-pointer gap-2">
                          <input 
                            type="checkbox" 
                            checked={sched.active}
                            onChange={(e) => handleHourChange(day, "active", e.target.checked)}
                            className="sr-only peer" 
                          />
                          <div className="w-8 h-4 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-luxury-black"></div>
                          <span className="text-[10px] font-mono tracking-wider font-bold">
                            {sched.active ? "ACTIVE SUPPORT" : "OFF / CLOSED"}
                          </span>
                        </label>
                      </div>

                      {sched.active && (
                        <div className="flex items-center gap-2">
                          <input
                            type="time"
                            value={sched.open}
                            onChange={(e) => handleHourChange(day, "open", e.target.value)}
                            className="border border-luxury-border/70 px-2 py-1 text-xs font-mono focus:outline-none"
                          />
                          <span className="text-xs text-gray-400 font-mono">to</span>
                          <input
                            type="time"
                            value={sched.close}
                            onChange={(e) => handleHourChange(day, "close", e.target.value)}
                            className="border border-luxury-border/70 px-2 py-1 text-xs font-mono focus:outline-none"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* HOLIDAY SCHEDULE */}
          <div className="bg-white border border-luxury-border p-6 space-y-4">
            <h3 className="text-xs tracking-[0.2em] font-serif uppercase font-bold text-luxury-black border-b border-luxury-border/30 pb-2">
              Festivities & Holidays Override
            </h3>

            {/* List Holidays */}
            {settings.holidays.length === 0 ? (
              <p className="text-xs font-serif text-gray-400 italic py-4">
                No active override holidays on calendar.
              </p>
            ) : (
              <div className="space-y-2 max-w-xl">
                {settings.holidays.map((hol) => (
                  <div key={hol.id} className="p-3 border border-luxury-border/30 bg-luxury-gray-light/10 flex items-center justify-between text-xs font-mono">
                    <div className="flex items-center gap-3">
                      <Calendar size={14} className="text-luxury-gold" />
                      <div>
                        <span className="font-bold text-luxury-black">{hol.name}</span>
                        <span className="text-gray-400 ml-3">({hol.date})</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <label className="inline-flex items-center cursor-pointer gap-2">
                        <input 
                          type="checkbox" 
                          checked={hol.active}
                          onChange={(e) => {
                            const updated = settings.holidays.map(h => h.id === hol.id ? { ...h, active: e.target.checked } : h);
                            setSettings({ ...settings, holidays: updated });
                          }}
                          className="sr-only peer" 
                        />
                        <div className="w-8 h-4 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-luxury-black"></div>
                        <span className="text-[9px] tracking-wider font-bold">
                          {hol.active ? "ON" : "OFF"}
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() => handleRemoveHoliday(hol.id)}
                        className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Add Holiday Form */}
            <div className="pt-4 border-t border-luxury-border/30 max-w-xl space-y-3">
              <p className="text-[10px] tracking-widest text-gray-400 uppercase font-bold">
                Add Calendar Holiday Override
              </p>
              <div className="flex gap-2 items-end">
                <div className="flex-1">
                  <input
                    type="text"
                    placeholder="Holiday Name (e.g. Diwali Festivities)"
                    value={newHolidayName}
                    onChange={(e) => setNewHolidayName(e.target.value)}
                    className="w-full border border-luxury-border/80 px-3 py-1.5 text-xs focus:outline-none focus:border-luxury-black placeholder-gray-400"
                  />
                </div>
                <div className="w-40">
                  <input
                    type="date"
                    value={newHolidayDate}
                    onChange={(e) => setNewHolidayDate(e.target.value)}
                    className="w-full border border-luxury-border/80 px-3 py-1.5 text-xs focus:outline-none focus:border-luxury-black font-mono"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddHoliday}
                  className="bg-luxury-black text-white px-4 py-1.5 text-[10px] tracking-widest font-mono font-bold uppercase hover:bg-luxury-gold hover:text-luxury-black transition-colors h-[32px] cursor-pointer"
                >
                  Add
                </button>
              </div>
            </div>

          </div>

          <div className="pt-4 flex justify-end">
            <button
              type="submit"
              disabled={actionLoading}
              className="bg-luxury-black text-white px-6 py-2.5 text-[10px] tracking-widest font-mono font-bold uppercase hover:bg-luxury-gold hover:text-luxury-black transition-colors flex items-center gap-2 cursor-pointer"
            >
              {actionLoading ? <Loader2 className="animate-spin" size={12} /> : <Save size={12} />}
              Save Schedules & overrides
            </button>
          </div>
        </form>
      )}

      {/* SUBTAB: FAQS MANAGER */}
      {activeSubTab === "faqs" && (
        <div className="bg-white border border-luxury-border p-6 space-y-4 animate-fadeIn">
          
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 border-b border-luxury-border/20 pb-4">
            <div>
              <h3 className="text-xs tracking-[0.2em] font-serif uppercase font-bold text-luxury-black">
                FAQ Knowledge Base Entries
              </h3>
              <p className="text-[10px] text-gray-400">
                Displaying {faqs.length} curated answers. Reorder questions to arrange desktop view sequence.
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenAddFAQ}
              className="bg-luxury-black text-white px-4 py-2 text-[10px] tracking-widest font-mono font-bold uppercase hover:bg-luxury-gold hover:text-luxury-black transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Plus size={12} /> Add FAQ
            </button>
          </div>

          {/* FAQS CRUD TABLE */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs divide-y divide-luxury-border/30">
              <thead className="bg-luxury-gray-light/30 text-[9px] tracking-widest uppercase font-mono text-gray-400">
                <tr>
                  <th className="px-4 py-2.5">Seq</th>
                  <th className="px-4 py-2.5">Category</th>
                  <th className="px-4 py-2.5">Question / Answer Summary</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-luxury-border/20">
                {faqs.map((faq, idx) => (
                  <tr key={faq.id} className="hover:bg-luxury-gray-light/15">
                    <td className="px-4 py-3 font-mono font-semibold text-luxury-black">
                      <div className="flex items-center gap-1.5">
                        <span>{idx + 1}</span>
                        <div className="flex flex-col">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveFAQ(idx, "up")}
                            className="text-gray-400 hover:text-luxury-black disabled:opacity-30 cursor-pointer"
                          >
                            <ChevronUp size={11} />
                          </button>
                          <button
                            type="button"
                            disabled={idx === faqs.length - 1}
                            onClick={() => handleMoveFAQ(idx, "down")}
                            className="text-gray-400 hover:text-luxury-black disabled:opacity-30 cursor-pointer"
                          >
                            <ChevronDown size={11} />
                          </button>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-[9px] tracking-widest uppercase font-bold text-luxury-gold bg-luxury-gray-light px-2 py-0.5 border border-luxury-border/20">
                        {faq.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 max-w-md">
                      <p className="font-serif font-bold text-luxury-black truncate">{faq.question}</p>
                      <p className="text-[10px] text-gray-400 truncate mt-0.5">{faq.answer}</p>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        onClick={() => handleOpenEditFAQ(faq)}
                        className="text-luxury-black hover:text-luxury-gold font-mono uppercase font-bold text-[9px] cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeleteFAQ(faq.id)}
                        className="text-red-500 hover:text-red-700 font-mono uppercase font-bold text-[9px] cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* FAQ ADD / EDIT MODAL */}
          {isFAQModalOpen && (
            <div className="fixed inset-0 z-50 bg-luxury-black/40 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white border border-luxury-border w-full max-w-lg p-6 space-y-4">
                <div className="flex justify-between items-center border-b border-luxury-border/30 pb-3">
                  <h4 className="text-sm font-serif font-bold text-luxury-black uppercase tracking-wider">
                    {editingFAQ ? "Edit FAQ Entry" : "Add New FAQ Entry"}
                  </h4>
                  <button onClick={() => setIsFAQModalOpen(false)} className="text-gray-400 hover:text-luxury-black">
                    <Trash2 size={15} />
                  </button>
                </div>

                <form onSubmit={handleSaveFAQ} className="space-y-4">
                  <div>
                    <label className="block text-[10px] tracking-widest uppercase font-bold text-gray-400 mb-1">
                      FAQ Category
                    </label>
                    <select
                      value={faqCategory}
                      onChange={(e) => setFaqCategory(e.target.value as FAQItem["category"])}
                      className="w-full border border-luxury-border/80 px-3 py-1.5 text-xs focus:outline-none"
                    >
                      {["Orders", "Shipping", "Payments", "Returns", "Products", "General"].map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] tracking-widest uppercase font-bold text-gray-400 mb-1">
                      Question *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Do you offer custom silk stitching?"
                      value={faqQuestion}
                      onChange={(e) => setFaqQuestion(e.target.value)}
                      className="w-full border border-luxury-border/80 px-3 py-1.5 text-xs focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] tracking-widest uppercase font-bold text-gray-400 mb-1">
                      CURATED ANSWER *
                    </label>
                    <textarea
                      required
                      rows={4}
                      placeholder="Type the fully resolved customer care answer clearly..."
                      value={faqAnswer}
                      onChange={(e) => setFaqAnswer(e.target.value)}
                      className="w-full border border-luxury-border/80 px-3 py-1.5 text-xs focus:outline-none leading-relaxed"
                    ></textarea>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsFAQModalOpen(false)}
                      className="border border-luxury-border text-gray-500 px-4 py-1.5 text-[10px] tracking-widest uppercase hover:bg-luxury-gray-light cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={actionLoading}
                      className="bg-luxury-black text-white px-5 py-1.5 text-[10px] tracking-widest font-mono font-bold uppercase hover:bg-luxury-gold hover:text-luxury-black transition-colors cursor-pointer"
                    >
                      Save FAQ
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

        </div>
      )}

      {/* SUBTAB: SUPPORT TICKETS & RETURNS QUEUE */}
      {activeSubTab === "tickets" && (
        <div className="bg-white border border-luxury-border p-6 space-y-4 animate-fadeIn">
          
          <div className="border-b border-luxury-border/20 pb-4">
            <h3 className="text-xs tracking-[0.2em] font-serif uppercase font-bold text-luxury-black">
              Returns, Exchanges, & Support Requests
            </h3>
            <p className="text-[10px] text-gray-400">
              Audit submitted claim proposals, coordinate reverse pick-ups, and process simulated payment refunds.
            </p>
          </div>

          {tickets.length === 0 ? (
            <div className="py-12 text-center text-xs text-gray-400 font-mono italic">
              No customer returns or tickets currently logged.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs divide-y divide-luxury-border/30">
                <thead className="bg-luxury-gray-light/30 text-[9px] tracking-widest uppercase font-mono text-gray-400">
                  <tr>
                    <th className="px-4 py-2.5">Request ID</th>
                    <th className="px-4 py-2.5">Customer / Contact</th>
                    <th className="px-4 py-2.5">Order / Type</th>
                    <th className="px-4 py-2.5">Date Created</th>
                    <th className="px-4 py-2.5">Claim Status</th>
                    <th className="px-4 py-2.5">Refund details</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-luxury-border/20 font-mono">
                  {tickets.map((t) => (
                    <tr key={t.id} className="hover:bg-luxury-gray-light/15">
                      <td className="px-4 py-3 font-bold text-luxury-black">
                        {t.id}
                      </td>
                      <td className="px-4 py-3 text-[11px] font-sans">
                        <span className="font-bold">{t.customerEmail}</span>
                        <p className="text-[10px] text-gray-400 font-mono mt-0.5">{t.customerPhone || "No Phone"}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-luxury-black font-bold">{t.orderId}</span>
                        <p className="text-[9px] tracking-widest uppercase font-mono text-luxury-gold font-bold mt-0.5">
                          {t.type?.toUpperCase()}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-[10px] text-gray-400">
                        {new Date(t.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 text-[9px] font-bold uppercase border ${
                          t.status === "resolved"
                            ? "bg-green-50 border-green-200 text-green-700"
                            : t.status === "rejected"
                            ? "bg-red-50 border-red-200 text-red-700"
                            : t.status === "processing"
                            ? "bg-blue-50 border-blue-200 text-blue-700"
                            : "bg-amber-50 border-amber-200 text-amber-700"
                        }`}>
                          {t.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono">
                        {t.type === "return" ? (
                          <div>
                            <p className="font-bold text-luxury-gold">₹{t.refundAmount || 0}</p>
                            <span className="text-[8px] uppercase font-bold text-gray-400">
                              {t.refundStatus || "Pending"}
                            </span>
                          </div>
                        ) : "-"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleOpenProcessTicket(t)}
                          className="bg-luxury-black text-white px-3 py-1 text-[9px] tracking-widest uppercase font-bold hover:bg-luxury-gold hover:text-luxury-black transition-all cursor-pointer"
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* TICKET PROCESSING DRAWER/MODAL */}
          {selectedTicket && (
            <div className="fixed inset-0 z-50 bg-luxury-black/40 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white border border-luxury-border w-full max-w-lg p-6 space-y-4">
                <div className="flex justify-between items-center border-b border-luxury-border/30 pb-3">
                  <h4 className="text-sm font-serif font-bold text-luxury-black uppercase tracking-wider">
                    Process Request: {selectedTicket.id}
                  </h4>
                  <button onClick={() => setSelectedTicket(null)} className="text-gray-400 hover:text-luxury-black">
                    <Trash2 size={15} />
                  </button>
                </div>

                <div className="space-y-3 text-xs bg-luxury-gray-light/30 p-3.5 border border-luxury-border/30">
                  <div className="flex justify-between">
                    <span className="text-gray-400 font-mono uppercase text-[9px] tracking-wider">Order ID</span>
                    <span className="font-mono font-bold text-luxury-black">{selectedTicket.orderId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400 font-mono uppercase text-[9px] tracking-wider">Claim Type</span>
                    <span className="font-bold text-luxury-gold uppercase">{selectedTicket.type}</span>
                  </div>
                  <div className="space-y-1 pt-1.5 border-t border-luxury-border/20">
                    <span className="text-gray-400 font-mono uppercase text-[9px] tracking-wider">Reason Details</span>
                    <p className="text-xs text-gray-700 leading-relaxed font-serif italic">"{selectedTicket.reason}"</p>
                  </div>
                </div>

                <form onSubmit={handleSaveTicketUpdate} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] tracking-widest uppercase font-bold text-gray-400 mb-1">
                        Claim Status
                      </label>
                      <select
                        value={processingStatus}
                        onChange={(e) => setProcessingStatus(e.target.value as SupportTicket["status"])}
                        className="w-full border border-luxury-border/80 px-3 py-1.5 text-xs focus:outline-none"
                      >
                        <option value="pending">Pending Review</option>
                        <option value="processing">Processing QC / Return Pickup</option>
                        <option value="resolved">Resolved & Closed</option>
                        <option value="rejected">Rejected / Closed</option>
                      </select>
                    </div>

                    {selectedTicket.type === "return" && (
                      <div>
                        <label className="block text-[10px] tracking-widest uppercase font-bold text-gray-400 mb-1">
                          Refund Status
                        </label>
                        <select
                          value={refundStatus}
                          onChange={(e) => setRefundStatus(e.target.value as SupportTicket["refundStatus"])}
                          className="w-full border border-luxury-border/80 px-3 py-1.5 text-xs focus:outline-none"
                        >
                          <option value="Pending">Awaiting QC</option>
                          <option value="Approved">Approved - Queueing Reversal</option>
                          <option value="Processed">Processed & Reversed</option>
                          <option value="Rejected">Rejected</option>
                        </select>
                      </div>
                    )}
                  </div>

                  {selectedTicket.type === "return" && (
                    <div>
                      <label className="block text-[10px] tracking-widest uppercase font-bold text-gray-400 mb-1">
                        Refund Amount (INR)
                      </label>
                      <input
                        type="number"
                        value={refundAmount}
                        onChange={(e) => setRefundAmount(Number(e.target.value))}
                        className="w-full border border-luxury-border/80 px-3 py-1.5 text-xs focus:outline-none font-mono"
                      />
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setSelectedTicket(null)}
                      className="border border-luxury-border text-gray-500 px-4 py-1.5 text-[10px] tracking-widest uppercase hover:bg-luxury-gray-light cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={actionLoading}
                      className="bg-luxury-black text-white px-5 py-1.5 text-[10px] tracking-widest font-mono font-bold uppercase hover:bg-luxury-gold hover:text-luxury-black transition-colors cursor-pointer"
                    >
                      Save Updates
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

        </div>
      )}

    </div>
  );
}
