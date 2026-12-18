/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useApp } from "../../../core/providers/AppContext";
import {
  List,
  Plus,
  Trash2,
  Check,
  AlertCircle,
  Instagram,
  Facebook,
  Twitter,
  Youtube,
  Send,
  Sparkles,
  ShieldCheck,
  Award,
  Layers,
  Phone,
  Mail,
  MapPin,
  Clock,
  ExternalLink,
  Download,
  Users,
  BarChart3,
  Smartphone,
  Eye,
  EyeOff,
  MoveUp,
  MoveDown,
  Globe,
  MessageCircle,
  CreditCard,
  Share2,
  HelpCircle,
  Lock,
  FileText,
  Truck,
  Heart,
  Gift,
  Search,
  BookOpen,
  ShoppingBag,
  RotateCcw,
  Palette,
  CheckSquare
} from "lucide-react";
import { CMSActionBar } from "./CMSActionBar";
import { useAutoSave } from "../hooks/useAutoSave";
import { cmsService } from "../../../core/services/cmsService";
import {
  CMSFooter,
  CMSFooterSubscriber,
  CMSFooterCollectionLink,
  CMSFooterWeaverCard,
  CMSFooterNavItem,
  CMSFooterSectionOrder
} from "../../../types";

type SectionTab =
  | "general"
  | "newsletter"
  | "collections"
  | "weaver"
  | "banner"
  | "privilege"
  | "navigation"
  | "social"
  | "payment"
  | "contact"
  | "mobile"
  | "analytics"
  | "ordering";

export const FooterEditor: React.FC = () => {
  const { cmsFooter, updateCMSFooter } = useApp();

  const [activeSection, setActiveSection] = useState<SectionTab>("general");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Subscribers state
  const [subscribers, setSubscribers] = useState<CMSFooterSubscriber[]>([]);
  const [loadingSubscribers, setLoadingSubscribers] = useState(false);

  // Analytics state
  const [analyticsData, setAnalyticsData] = useState<{
    totalClicks: number;
    topLinks: { label: string; count: number }[];
  }>({ totalClicks: 0, topLinks: [] });
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  // Form State
  const [formData, setFormData] = useState<CMSFooter>(cmsFooter);

  useEffect(() => {
    if (cmsFooter) {
      setFormData(cmsFooter);
    }
  }, [cmsFooter]);

  // Load subscribers and analytics on section change or mount
  useEffect(() => {
    if (activeSection === "analytics" || activeSection === "newsletter") {
      fetchSubscribers();
      fetchAnalytics();
    }
  }, [activeSection]);

  const fetchSubscribers = async () => {
    setLoadingSubscribers(true);
    try {
      const data = await cmsService.getNewsletterSubscribers();
      setSubscribers(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingSubscribers(false);
    }
  };

  const fetchAnalytics = async () => {
    setLoadingAnalytics(true);
    try {
      const data = await cmsService.getFooterClickAnalytics();
      setAnalyticsData(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingAnalytics(false);
    }
  };

  const handleDeleteSubscriber = async (id: string) => {
    if (!confirm("Are you sure you want to remove this newsletter subscriber?")) return;
    try {
      await cmsService.deleteNewsletterSubscriber(id);
      setSubscribers(prev => prev.filter(s => s.id !== id));
    } catch (err: any) {
      alert("Failed to delete subscriber: " + err.message);
    }
  };

  const handleExportCSV = () => {
    if (subscribers.length === 0) {
      alert("No subscribers available to export.");
      return;
    }
    const headers = ["ID,Email,SubscribedAt,Source"];
    const rows = subscribers.map(
      s => `"${s.id}","${s.email}","${s.subscribedAt}","${s.source || "footer"}"`
    );
    const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `newsletter_subscribers_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleAction = async (statusOverride?: "draft" | "published" | "archived") => {
    setError("");
    setSuccessMsg("");
    try {
      setSaving(true);
      const dataToSave = { ...formData };
      if (statusOverride) {
        dataToSave.status = statusOverride;
      }
      await updateCMSFooter(dataToSave);
      setSuccessMsg("Footer CMS configurations saved and published successfully!");
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err: any) {
      setError(err?.message || "Failed to save CMS Footer adjustments.");
    } finally {
      setSaving(false);
    }
  };

  const { autoSaveStatus } = useAutoSave(formData, async data => {
    await updateCMSFooter(data, { silent: true });
  });

  // Reorder helpers for Collections Links
  const moveCollectionLink = (index: number, direction: "up" | "down") => {
    const links = [...(formData.collectionsSection?.links || [])];
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= links.length) return;
    const temp = links[index];
    links[index] = links[targetIdx];
    links[targetIdx] = temp;
    // update order property
    links.forEach((item, idx) => (item.order = idx + 1));
    setFormData({
      ...formData,
      collectionsSection: { ...formData.collectionsSection!, links }
    });
  };

  // Reorder helpers for Weaver Cards
  const moveWeaverCard = (index: number, direction: "up" | "down") => {
    const cards = [...(formData.weaverSection?.cards || [])];
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= cards.length) return;
    const temp = cards[index];
    cards[index] = cards[targetIdx];
    cards[targetIdx] = temp;
    cards.forEach((item, idx) => (item.order = idx + 1));
    setFormData({
      ...formData,
      weaverSection: { ...formData.weaverSection!, cards }
    });
  };

  // Reorder helpers for Section Orders
  const moveSectionOrder = (index: number, direction: "up" | "down") => {
    const orders = [...(formData.sectionOrders || [])];
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= orders.length) return;
    const temp = orders[index];
    orders[index] = orders[targetIdx];
    orders[targetIdx] = temp;
    orders.forEach((item, idx) => (item.order = idx + 1));
    setFormData({ ...formData, sectionOrders: orders });
  };

  const sectionTabs = [
    { id: "general" as SectionTab, label: "1. General", icon: Globe },
    { id: "newsletter" as SectionTab, label: "2. Newsletter", icon: Send },
    { id: "collections" as SectionTab, label: "3. Collections", icon: Sparkles },
    { id: "weaver" as SectionTab, label: "4. Craftsmanship", icon: Layers },
    { id: "banner" as SectionTab, label: "5. Handloom Banner", icon: ShieldCheck },
    { id: "privilege" as SectionTab, label: "6. Privilege Club", icon: Award },
    { id: "navigation" as SectionTab, label: "7. Navigation Links", icon: List },
    { id: "social" as SectionTab, label: "8. Social Media", icon: Share2 },
    { id: "payment" as SectionTab, label: "9. Payment Icons", icon: CreditCard },
    { id: "contact" as SectionTab, label: "10. Contact Info", icon: Phone },
    { id: "mobile" as SectionTab, label: "11. Mobile Layout", icon: Smartphone },
    { id: "analytics" as SectionTab, label: "12. Analytics", icon: BarChart3 },
    { id: "ordering" as SectionTab, label: "13. Section Order", icon: MoveUp }
  ];

  return (
    <div className="w-full flex flex-col gap-6 animate-fade-in" id="cms-footer-cms-management">
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center gap-3 text-xs font-semibold">
          <AlertCircle size={16} className="text-red-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 bg-green-50 border border-green-200 text-green-700 rounded-xl flex items-center gap-3 text-xs font-semibold">
          <Check size={16} className="text-green-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Navigation Sub-Tabs Bar */}
      <div className="bg-white border border-luxury-border/60 rounded-xl p-2 shadow-sm">
        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
          {sectionTabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? "bg-luxury-black text-white shadow-sm"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                <Icon size={14} className={isActive ? "text-luxury-gold" : "text-gray-400"} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SECTION CONTENTS */}
      <div className="bg-white p-5 sm:p-7 border border-luxury-border/60 rounded-2xl shadow-sm">
        {/* 1. GENERAL FOOTER */}
        {activeSection === "general" && (
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div>
                <h4 className="text-sm font-serif font-bold text-luxury-black uppercase tracking-widest flex items-center gap-2">
                  <Globe size={16} className="text-luxury-gold" />
                  <span>1. Footer General Controls</span>
                </h4>
                <p className="text-[11px] text-gray-500 mt-1">Configure global footer branding, colors, background, logo and master visibility.</p>
              </div>

              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.enabled !== false}
                    onChange={e => setFormData({ ...formData, enabled: e.target.checked })}
                    className="w-4 h-4 rounded text-luxury-gold focus:ring-luxury-gold cursor-pointer"
                  />
                  <span>Enable Footer</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-1">Store Name</label>
                <input
                  type="text"
                  value={formData.storeName || ""}
                  onChange={e => setFormData({ ...formData, storeName: e.target.value })}
                  placeholder="e.g. WOVEN BANARAS"
                  className="w-full border border-luxury-border px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-luxury-gold bg-gray-50 rounded-lg uppercase tracking-wider"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-1">Logo URL (Optional)</label>
                <input
                  type="text"
                  value={formData.logoUrl || ""}
                  onChange={e => setFormData({ ...formData, logoUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full border border-luxury-border px-3.5 py-2.5 text-xs font-mono focus:outline-none focus:border-luxury-gold bg-gray-50 rounded-lg"
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-1">Store Description</label>
                <textarea
                  rows={3}
                  value={formData.storeDescription || ""}
                  onChange={e => setFormData({ ...formData, storeDescription: e.target.value })}
                  placeholder="Describe your brand heritage for the footer column..."
                  className="w-full border border-luxury-border p-3 text-xs leading-relaxed focus:outline-none focus:border-luxury-gold bg-gray-50 rounded-lg"
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-1">Copyright Declaration</label>
                <input
                  type="text"
                  value={formData.copyrightText || ""}
                  onChange={e => setFormData({ ...formData, copyrightText: e.target.value })}
                  placeholder="e.g. © 2026 WOVEN BANARAS. ALL RIGHTS RESERVED."
                  className="w-full border border-luxury-border px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-luxury-gold bg-gray-50 rounded-lg uppercase tracking-wider"
                />
              </div>

              {/* Theme Colors */}
              <div className="p-4 bg-gray-50 border border-gray-100 rounded-xl md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-[9px] font-bold tracking-widest text-gray-500 uppercase block mb-1">Background Color</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={formData.backgroundColor || "#0d0d0d"}
                      onChange={e => setFormData({ ...formData, backgroundColor: e.target.value })}
                      className="w-8 h-8 rounded border border-gray-300 cursor-pointer p-0"
                    />
                    <input
                      type="text"
                      value={formData.backgroundColor || "#0d0d0d"}
                      onChange={e => setFormData({ ...formData, backgroundColor: e.target.value })}
                      className="w-full border border-luxury-border px-3 py-1.5 text-xs font-mono rounded uppercase"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[9px] font-bold tracking-widest text-gray-500 uppercase block mb-1">Text Color</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={formData.textColor || "#ffffff"}
                      onChange={e => setFormData({ ...formData, textColor: e.target.value })}
                      className="w-8 h-8 rounded border border-gray-300 cursor-pointer p-0"
                    />
                    <input
                      type="text"
                      value={formData.textColor || "#ffffff"}
                      onChange={e => setFormData({ ...formData, textColor: e.target.value })}
                      className="w-full border border-luxury-border px-3 py-1.5 text-xs font-mono rounded uppercase"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[9px] font-bold tracking-widest text-gray-500 uppercase block mb-1">Accent Gold Color</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={formData.accentColor || "#c5a059"}
                      onChange={e => setFormData({ ...formData, accentColor: e.target.value })}
                      className="w-8 h-8 rounded border border-gray-300 cursor-pointer p-0"
                    />
                    <input
                      type="text"
                      value={formData.accentColor || "#c5a059"}
                      onChange={e => setFormData({ ...formData, accentColor: e.target.value })}
                      className="w-full border border-luxury-border px-3 py-1.5 text-xs font-mono rounded uppercase"
                    />
                  </div>
                </div>
              </div>

              {/* Toggles */}
              <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-100 rounded-xl md:col-span-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-luxury-black">Sticky Footer</p>
                  <p className="text-[10px] text-gray-500 mt-0.5">Keep footer pinned to bottom when page content is short.</p>
                </div>
                <input
                  type="checkbox"
                  checked={formData.stickyFooter === true}
                  onChange={e => setFormData({ ...formData, stickyFooter: e.target.checked })}
                  className="w-5 h-5 rounded text-luxury-black focus:ring-luxury-gold cursor-pointer"
                />
              </div>
            </div>
          </div>
        )}

        {/* 2. NEWSLETTER SECTION */}
        {activeSection === "newsletter" && (
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div>
                <h4 className="text-sm font-serif font-bold text-luxury-black uppercase tracking-widest flex items-center gap-2">
                  <Send size={16} className="text-luxury-gold" />
                  <span>2. Newsletter & Privilege Club Enrollment</span>
                </h4>
                <p className="text-[11px] text-gray-500 mt-1">Configure newsletter form, text copy, Firebase synchronization and subscriber list.</p>
              </div>

              <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.newsletterSection?.enabled !== false}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      newsletterSection: {
                        ...(formData.newsletterSection || {
                          enabled: true,
                          heading: "THE PRIVILEGE CLUB",
                          description: "",
                          placeholder: "YOUR EMAIL ADDRESS",
                          buttonText: "JOIN CLUB",
                          successMessage: "PRIVILEGE CONFIRMED",
                          connectFirebase: true
                        }),
                        enabled: e.target.checked
                      }
                    })
                  }
                  className="w-4 h-4 rounded text-luxury-gold focus:ring-luxury-gold cursor-pointer"
                />
                <span>Enable Newsletter</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-1">Section Heading</label>
                <input
                  type="text"
                  value={formData.newsletterSection?.heading || ""}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      newsletterSection: { ...formData.newsletterSection!, heading: e.target.value }
                    })
                  }
                  placeholder="e.g. THE PRIVILEGE CLUB"
                  className="w-full border border-luxury-border px-3.5 py-2.5 text-xs font-bold focus:outline-none focus:border-luxury-gold bg-gray-50 rounded-lg uppercase tracking-wider"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-1">Input Placeholder</label>
                <input
                  type="text"
                  value={formData.newsletterSection?.placeholder || ""}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      newsletterSection: { ...formData.newsletterSection!, placeholder: e.target.value }
                    })
                  }
                  placeholder="e.g. YOUR EMAIL ADDRESS"
                  className="w-full border border-luxury-border px-3.5 py-2.5 text-xs focus:outline-none focus:border-luxury-gold bg-gray-50 rounded-lg uppercase tracking-wider"
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-1">Description Copy</label>
                <textarea
                  rows={2}
                  value={formData.newsletterSection?.description || ""}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      newsletterSection: { ...formData.newsletterSection!, description: e.target.value }
                    })
                  }
                  placeholder="Register to unlock private collection viewings..."
                  className="w-full border border-luxury-border p-3 text-xs leading-relaxed focus:outline-none focus:border-luxury-gold bg-gray-50 rounded-lg"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-1">Button Text</label>
                <input
                  type="text"
                  value={formData.newsletterSection?.buttonText || ""}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      newsletterSection: { ...formData.newsletterSection!, buttonText: e.target.value }
                    })
                  }
                  placeholder="e.g. JOIN CLUB"
                  className="w-full border border-luxury-border px-3.5 py-2.5 text-xs font-bold focus:outline-none focus:border-luxury-gold bg-gray-50 rounded-lg uppercase tracking-wider"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-1">Success Confirmation Message</label>
                <input
                  type="text"
                  value={formData.newsletterSection?.successMessage || ""}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      newsletterSection: { ...formData.newsletterSection!, successMessage: e.target.value }
                    })
                  }
                  placeholder="e.g. PRIVILEGE CONFIRMED — EXPECT OUR DISPATCH"
                  className="w-full border border-luxury-border px-3.5 py-2.5 text-xs font-bold focus:outline-none focus:border-luxury-gold bg-gray-50 rounded-lg uppercase tracking-wider text-green-700"
                />
              </div>

              <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-100 rounded-xl md:col-span-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-luxury-black">Realtime Firestore Subscription</p>
                  <p className="text-[10px] text-gray-500 mt-0.5">Store email submissions instantly into "newsletter_subscribers" collection.</p>
                </div>
                <input
                  type="checkbox"
                  checked={formData.newsletterSection?.connectFirebase !== false}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      newsletterSection: { ...formData.newsletterSection!, connectFirebase: e.target.checked }
                    })
                  }
                  className="w-5 h-5 rounded text-luxury-gold focus:ring-luxury-gold cursor-pointer"
                />
              </div>
            </div>

            {/* SUBSCRIBERS TABLE */}
            <div className="mt-4 pt-6 border-t border-gray-100 flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <h5 className="text-xs font-bold uppercase tracking-widest text-luxury-black flex items-center gap-2">
                    <Users size={14} className="text-luxury-gold" />
                    <span>Realtime Newsletter Subscribers ({subscribers.length})</span>
                  </h5>
                  <p className="text-[10px] text-gray-400">List of clients enrolled in the store newsletter.</p>
                </div>

                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="px-3 py-1.5 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black rounded text-[10px] font-bold uppercase tracking-widest transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Download size={12} />
                  <span>Export CSV</span>
                </button>
              </div>

              {loadingSubscribers ? (
                <div className="p-8 text-center text-xs text-gray-400 animate-pulse">Loading subscriber list...</div>
              ) : subscribers.length === 0 ? (
                <div className="p-8 text-center border border-dashed border-gray-200 rounded-xl text-xs text-gray-400">
                  No subscribers recorded yet.
                </div>
              ) : (
                <div className="overflow-x-auto border border-gray-200 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50 text-[9px] uppercase tracking-wider text-gray-500 border-b border-gray-200">
                      <tr>
                        <th className="p-3">#</th>
                        <th className="p-3">Email Address</th>
                        <th className="p-3">Subscribed Date</th>
                        <th className="p-3">Source</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {subscribers.map((s, idx) => (
                        <tr key={s.id} className="hover:bg-gray-50/50">
                          <td className="p-3 text-gray-400 font-mono text-[10px]">{idx + 1}</td>
                          <td className="p-3 font-semibold text-luxury-black">{s.email}</td>
                          <td className="p-3 text-gray-500 font-mono text-[10px]">
                            {new Date(s.subscribedAt).toLocaleString()}
                          </td>
                          <td className="p-3 text-gray-500 uppercase tracking-widest text-[9px]">{s.source || "footer"}</td>
                          <td className="p-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeleteSubscriber(s.id)}
                              className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                              title="Delete Subscriber"
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. COLLECTIONS SECTION */}
        {activeSection === "collections" && (
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div>
                <h4 className="text-sm font-serif font-bold text-luxury-black uppercase tracking-widest flex items-center gap-2">
                  <Sparkles size={16} className="text-luxury-gold" />
                  <span>3. Curated Collections Section</span>
                </h4>
                <p className="text-[11px] text-gray-500 mt-1">Manage title and unlimited collection links with custom icons, target URL, new tab option & reordering.</p>
              </div>

              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.collectionsSection?.enabled !== false}
                    onChange={e =>
                      setFormData({
                        ...formData,
                        collectionsSection: {
                          ...(formData.collectionsSection || { enabled: true, title: "CURATED COLLECTIONS", links: [] }),
                          enabled: e.target.checked
                        }
                      })
                    }
                    className="w-4 h-4 rounded text-luxury-gold focus:ring-luxury-gold cursor-pointer"
                  />
                  <span>Enable Section</span>
                </label>
              </div>
            </div>

            <div className="flex flex-col gap-4">
              <div>
                <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-1">Section Title</label>
                <input
                  type="text"
                  value={formData.collectionsSection?.title || ""}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      collectionsSection: { ...formData.collectionsSection!, title: e.target.value }
                    })
                  }
                  placeholder="e.g. CURATED COLLECTIONS"
                  className="w-full border border-luxury-border px-3.5 py-2.5 text-xs font-bold focus:outline-none focus:border-luxury-gold bg-gray-50 rounded-lg uppercase tracking-wider"
                />
              </div>

              <div className="flex items-center justify-between mt-2">
                <h5 className="text-xs font-bold uppercase tracking-widest text-luxury-black">
                  Collection Links ({formData.collectionsSection?.links?.length || 0})
                </h5>
                <button
                  type="button"
                  onClick={() => {
                    const currentLinks = formData.collectionsSection?.links || [];
                    const newLink: CMSFooterCollectionLink = {
                      id: `col-${Date.now()}`,
                      title: "New Collection Link",
                      icon: "Sparkles",
                      url: "categories",
                      openNewTab: false,
                      visible: true,
                      order: currentLinks.length + 1
                    };
                    setFormData({
                      ...formData,
                      collectionsSection: {
                        ...(formData.collectionsSection || { enabled: true, title: "CURATED COLLECTIONS", links: [] }),
                        links: [...currentLinks, newLink]
                      }
                    });
                  }}
                  className="px-3 py-1.5 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black rounded text-[10px] font-bold uppercase tracking-widest transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={12} />
                  <span>Add Collection Link</span>
                </button>
              </div>

              {/* Links list */}
              <div className="flex flex-col gap-3">
                {(formData.collectionsSection?.links || []).map((linkItem, idx) => (
                  <div key={linkItem.id} className="p-4 border border-gray-200 bg-gray-50/60 rounded-xl flex flex-col md:flex-row items-start md:items-center gap-3">
                    <div className="flex items-center gap-1.5 text-gray-400">
                      <button
                        type="button"
                        onClick={() => moveCollectionLink(idx, "up")}
                        disabled={idx === 0}
                        className="p-1 hover:text-luxury-gold disabled:opacity-30"
                        title="Move Up"
                      >
                        <MoveUp size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveCollectionLink(idx, "down")}
                        disabled={idx === (formData.collectionsSection?.links?.length || 0) - 1}
                        className="p-1 hover:text-luxury-gold disabled:opacity-30"
                        title="Move Down"
                      >
                        <MoveDown size={14} />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 flex-grow w-full">
                      <input
                        type="text"
                        value={linkItem.title}
                        onChange={e => {
                          const links = [...(formData.collectionsSection?.links || [])];
                          links[idx] = { ...links[idx], title: e.target.value };
                          setFormData({ ...formData, collectionsSection: { ...formData.collectionsSection!, links } });
                        }}
                        placeholder="Link Title"
                        className="border border-gray-200 px-3 py-1.5 text-xs font-semibold rounded bg-white"
                      />

                      <input
                        type="text"
                        value={linkItem.url}
                        onChange={e => {
                          const links = [...(formData.collectionsSection?.links || [])];
                          links[idx] = { ...links[idx], url: e.target.value };
                          setFormData({ ...formData, collectionsSection: { ...formData.collectionsSection!, links } });
                        }}
                        placeholder="URL Target"
                        className="border border-gray-200 px-3 py-1.5 text-xs font-mono rounded bg-white"
                      />

                      <input
                        type="text"
                        value={linkItem.icon || ""}
                        onChange={e => {
                          const links = [...(formData.collectionsSection?.links || [])];
                          links[idx] = { ...links[idx], icon: e.target.value };
                          setFormData({ ...formData, collectionsSection: { ...formData.collectionsSection!, links } });
                        }}
                        placeholder="Icon Name (e.g. Crown, Sparkles)"
                        className="border border-gray-200 px-3 py-1.5 text-xs font-mono rounded bg-white"
                      />
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase cursor-pointer">
                        <input
                          type="checkbox"
                          checked={linkItem.openNewTab}
                          onChange={e => {
                            const links = [...(formData.collectionsSection?.links || [])];
                            links[idx] = { ...links[idx], openNewTab: e.target.checked };
                            setFormData({ ...formData, collectionsSection: { ...formData.collectionsSection!, links } });
                          }}
                          className="w-3.5 h-3.5 rounded text-luxury-gold"
                        />
                        <span>New Tab</span>
                      </label>

                      <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase cursor-pointer">
                        <input
                          type="checkbox"
                          checked={linkItem.visible !== false}
                          onChange={e => {
                            const links = [...(formData.collectionsSection?.links || [])];
                            links[idx] = { ...links[idx], visible: e.target.checked };
                            setFormData({ ...formData, collectionsSection: { ...formData.collectionsSection!, links } });
                          }}
                          className="w-3.5 h-3.5 rounded text-luxury-gold"
                        />
                        <span>Visible</span>
                      </label>

                      <button
                        type="button"
                        onClick={() => {
                          const links = (formData.collectionsSection?.links || []).filter((_, i) => i !== idx);
                          setFormData({ ...formData, collectionsSection: { ...formData.collectionsSection!, links } });
                        }}
                        className="p-1.5 text-gray-400 hover:text-red-600 transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 4. WEAVER / CRAFTSMANSHIP SECTION */}
        {activeSection === "weaver" && (
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div>
                <h4 className="text-sm font-serif font-bold text-luxury-black uppercase tracking-widest flex items-center gap-2">
                  <Layers size={16} className="text-luxury-gold" />
                  <span>4. Weaver & Craftsmanship Cards Section</span>
                </h4>
                <p className="text-[11px] text-gray-500 mt-1">Configure heritage weaver cards with custom titles, descriptions, imagery and display order.</p>
              </div>

              <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.weaverSection?.enabled !== false}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      weaverSection: {
                        ...(formData.weaverSection || { enabled: true, title: "HERITAGE CRAFTSMANSHIP", cards: [] }),
                        enabled: e.target.checked
                      }
                    })
                  }
                  className="w-4 h-4 rounded text-luxury-gold focus:ring-luxury-gold cursor-pointer"
                />
                <span>Enable Section</span>
              </label>
            </div>

            <div className="flex flex-col gap-4">
              <div>
                <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-1">Section Title</label>
                <input
                  type="text"
                  value={formData.weaverSection?.title || ""}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      weaverSection: { ...formData.weaverSection!, title: e.target.value }
                    })
                  }
                  placeholder="e.g. HERITAGE CRAFTSMANSHIP"
                  className="w-full border border-luxury-border px-3.5 py-2.5 text-xs font-bold focus:outline-none focus:border-luxury-gold bg-gray-50 rounded-lg uppercase tracking-wider"
                />
              </div>

              <div className="flex items-center justify-between mt-2">
                <h5 className="text-xs font-bold uppercase tracking-widest text-luxury-black">
                  Craftsmanship Cards ({formData.weaverSection?.cards?.length || 0})
                </h5>
                <button
                  type="button"
                  onClick={() => {
                    const currentCards = formData.weaverSection?.cards || [];
                    const newCard: CMSFooterWeaverCard = {
                      id: `weaver-${Date.now()}`,
                      title: "New Weaver Loom Card",
                      description: "Description of authentic technique...",
                      image: "",
                      order: currentCards.length + 1
                    };
                    setFormData({
                      ...formData,
                      weaverSection: {
                        ...(formData.weaverSection || { enabled: true, title: "HERITAGE CRAFTSMANSHIP", cards: [] }),
                        cards: [...currentCards, newCard]
                      }
                    });
                  }}
                  className="px-3 py-1.5 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black rounded text-[10px] font-bold uppercase tracking-widest transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={12} />
                  <span>Add Craftsmanship Card</span>
                </button>
              </div>

              <div className="flex flex-col gap-4">
                {(formData.weaverSection?.cards || []).map((card, idx) => (
                  <div key={card.id} className="p-4 border border-gray-200 bg-gray-50/60 rounded-xl flex flex-col gap-3 relative">
                    <div className="flex items-center justify-between border-b border-gray-200 pb-2">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-luxury-gold">Card #{idx + 1}</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => moveWeaverCard(idx, "up")}
                          disabled={idx === 0}
                          className="p-1 text-gray-500 hover:text-luxury-black disabled:opacity-30"
                        >
                          <MoveUp size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveWeaverCard(idx, "down")}
                          disabled={idx === (formData.weaverSection?.cards?.length || 0) - 1}
                          className="p-1 text-gray-500 hover:text-luxury-black disabled:opacity-30"
                        >
                          <MoveDown size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const cards = (formData.weaverSection?.cards || []).filter((_, i) => i !== idx);
                            setFormData({ ...formData, weaverSection: { ...formData.weaverSection!, cards } });
                          }}
                          className="p-1 text-gray-400 hover:text-red-600"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[9px] font-bold tracking-widest text-gray-400 uppercase block mb-1">Card Title</label>
                        <input
                          type="text"
                          value={card.title}
                          onChange={e => {
                            const cards = [...(formData.weaverSection?.cards || [])];
                            cards[idx] = { ...cards[idx], title: e.target.value };
                            setFormData({ ...formData, weaverSection: { ...formData.weaverSection!, cards } });
                          }}
                          className="w-full border border-gray-200 px-3 py-2 text-xs font-semibold rounded bg-white"
                        />
                      </div>

                      <div>
                        <label className="text-[9px] font-bold tracking-widest text-gray-400 uppercase block mb-1">Image URL (Optional)</label>
                        <input
                          type="text"
                          value={card.image || ""}
                          onChange={e => {
                            const cards = [...(formData.weaverSection?.cards || [])];
                            cards[idx] = { ...cards[idx], image: e.target.value };
                            setFormData({ ...formData, weaverSection: { ...formData.weaverSection!, cards } });
                          }}
                          className="w-full border border-gray-200 px-3 py-2 text-xs font-mono rounded bg-white"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="text-[9px] font-bold tracking-widest text-gray-400 uppercase block mb-1">Description</label>
                        <textarea
                          rows={2}
                          value={card.description}
                          onChange={e => {
                            const cards = [...(formData.weaverSection?.cards || [])];
                            cards[idx] = { ...cards[idx], description: e.target.value };
                            setFormData({ ...formData, weaverSection: { ...formData.weaverSection!, cards } });
                          }}
                          className="w-full border border-gray-200 p-2.5 text-xs rounded bg-white"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 5. CERTIFIED HANDLOOM BANNER */}
        {activeSection === "banner" && (
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div>
                <h4 className="text-sm font-serif font-bold text-luxury-black uppercase tracking-widest flex items-center gap-2">
                  <ShieldCheck size={16} className="text-luxury-gold" />
                  <span>5. Certified Handloom Banner</span>
                </h4>
                <p className="text-[11px] text-gray-500 mt-1">Configure the handloom mark bar banner text, icon and colors.</p>
              </div>

              <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.handloomBanner?.enabled !== false}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      handloomBanner: {
                        ...(formData.handloomBanner || {
                          enabled: true,
                          icon: "ShieldCheck",
                          text: "100% CERTIFIED HANDLOOM AUTHENTIC",
                          backgroundColor: "#1a1815",
                          textColor: "#c5a059"
                        }),
                        enabled: e.target.checked
                      }
                    })
                  }
                  className="w-4 h-4 rounded text-luxury-gold focus:ring-luxury-gold cursor-pointer"
                />
                <span>Enable Banner</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-1">Icon Name</label>
                <input
                  type="text"
                  value={formData.handloomBanner?.icon || "ShieldCheck"}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      handloomBanner: { ...formData.handloomBanner!, icon: e.target.value }
                    })
                  }
                  placeholder="e.g. ShieldCheck, Sparkles, Award"
                  className="w-full border border-luxury-border px-3.5 py-2.5 text-xs font-mono focus:outline-none focus:border-luxury-gold bg-gray-50 rounded-lg"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-1">Banner Text</label>
                <input
                  type="text"
                  value={formData.handloomBanner?.text || ""}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      handloomBanner: { ...formData.handloomBanner!, text: e.target.value }
                    })
                  }
                  placeholder="e.g. 100% CERTIFIED HANDLOOM AUTHENTIC"
                  className="w-full border border-luxury-border px-3.5 py-2.5 text-xs font-bold focus:outline-none focus:border-luxury-gold bg-gray-50 rounded-lg uppercase tracking-wider"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-1">Background Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={formData.handloomBanner?.backgroundColor || "#1a1815"}
                    onChange={e =>
                      setFormData({
                        ...formData,
                        handloomBanner: { ...formData.handloomBanner!, backgroundColor: e.target.value }
                      })
                    }
                    className="w-8 h-8 rounded border cursor-pointer p-0"
                  />
                  <input
                    type="text"
                    value={formData.handloomBanner?.backgroundColor || "#1a1815"}
                    onChange={e =>
                      setFormData({
                        ...formData,
                        handloomBanner: { ...formData.handloomBanner!, backgroundColor: e.target.value }
                      })
                    }
                    className="w-full border border-luxury-border px-3 py-1.5 text-xs font-mono rounded uppercase"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-1">Text Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={formData.handloomBanner?.textColor || "#c5a059"}
                    onChange={e =>
                      setFormData({
                        ...formData,
                        handloomBanner: { ...formData.handloomBanner!, textColor: e.target.value }
                      })
                    }
                    className="w-8 h-8 rounded border cursor-pointer p-0"
                  />
                  <input
                    type="text"
                    value={formData.handloomBanner?.textColor || "#c5a059"}
                    onChange={e =>
                      setFormData({
                        ...formData,
                        handloomBanner: { ...formData.handloomBanner!, textColor: e.target.value }
                      })
                    }
                    className="w-full border border-luxury-border px-3 py-1.5 text-xs font-mono rounded uppercase"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 6. PRIVILEGE CLUB */}
        {activeSection === "privilege" && (
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div>
                <h4 className="text-sm font-serif font-bold text-luxury-black uppercase tracking-widest flex items-center gap-2">
                  <Award size={16} className="text-luxury-gold" />
                  <span>6. Privilege Club & Private Client Section</span>
                </h4>
                <p className="text-[11px] text-gray-500 mt-1">Configure private client suite headline, consultation text and CTA buttons.</p>
              </div>

              <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.privilegeClub?.enabled !== false}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      privilegeClub: {
                        ...(formData.privilegeClub || {
                          enabled: true,
                          heading: "PRIVATE CLIENT SUITE",
                          description: "",
                          ctaButton: "BOOK CONSULTATION",
                          ctaLink: "contact"
                        }),
                        enabled: e.target.checked
                      }
                    })
                  }
                  className="w-4 h-4 rounded text-luxury-gold focus:ring-luxury-gold cursor-pointer"
                />
                <span>Enable Section</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-1">Heading</label>
                <input
                  type="text"
                  value={formData.privilegeClub?.heading || ""}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      privilegeClub: { ...formData.privilegeClub!, heading: e.target.value }
                    })
                  }
                  placeholder="e.g. PRIVATE CLIENT SUITE"
                  className="w-full border border-luxury-border px-3.5 py-2.5 text-xs font-bold focus:outline-none focus:border-luxury-gold bg-gray-50 rounded-lg uppercase tracking-wider"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-1">CTA Button Text</label>
                <input
                  type="text"
                  value={formData.privilegeClub?.ctaButton || ""}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      privilegeClub: { ...formData.privilegeClub!, ctaButton: e.target.value }
                    })
                  }
                  placeholder="e.g. BOOK CONSULTATION"
                  className="w-full border border-luxury-border px-3.5 py-2.5 text-xs font-bold focus:outline-none focus:border-luxury-gold bg-gray-50 rounded-lg uppercase tracking-wider"
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-1">Description</label>
                <textarea
                  rows={2}
                  value={formData.privilegeClub?.description || ""}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      privilegeClub: { ...formData.privilegeClub!, description: e.target.value }
                    })
                  }
                  placeholder="Bespoke styling consultations..."
                  className="w-full border border-luxury-border p-3 text-xs leading-relaxed focus:outline-none focus:border-luxury-gold bg-gray-50 rounded-lg"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-1">CTA Link Route</label>
                <input
                  type="text"
                  value={formData.privilegeClub?.ctaLink || "contact"}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      privilegeClub: { ...formData.privilegeClub!, ctaLink: e.target.value }
                    })
                  }
                  placeholder="e.g. contact"
                  className="w-full border border-luxury-border px-3.5 py-2.5 text-xs font-mono focus:outline-none focus:border-luxury-gold bg-gray-50 rounded-lg"
                />
              </div>
            </div>
          </div>
        )}

        {/* 7. FOOTER NAVIGATION */}
        {activeSection === "navigation" && (
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div>
                <h4 className="text-sm font-serif font-bold text-luxury-black uppercase tracking-widest flex items-center gap-2">
                  <List size={16} className="text-luxury-gold" />
                  <span>7. Footer Navigation Links</span>
                </h4>
                <p className="text-[11px] text-gray-500 mt-1">
                  Manage unlimited footer links (Privacy Policy, Terms, Shipping, Return, About, Contact, Care Guide, FAQ, Wishlist, Gift Card, Loyalty, etc.).
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  const currentNavs = formData.footerNavLinks || [];
                  const newItem: CMSFooterNavItem = {
                    id: `nav-${Date.now()}`,
                    label: "New Policy Link",
                    url: "about",
                    openNewTab: false,
                    visible: true,
                    group: "General",
                    order: currentNavs.length + 1
                  };
                  setFormData({ ...formData, footerNavLinks: [...currentNavs, newItem] });
                }}
                className="px-3.5 py-2 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black rounded-lg text-xs font-bold uppercase tracking-widest transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Plus size={14} />
                <span>Add Nav Link</span>
              </button>
            </div>

            <div className="flex flex-col gap-3">
              {(formData.footerNavLinks || []).map((nav, idx) => (
                <div key={nav.id} className="p-3.5 border border-gray-200 bg-gray-50/60 rounded-xl flex flex-col md:flex-row items-start md:items-center gap-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 flex-grow w-full">
                    <input
                      type="text"
                      value={nav.label}
                      onChange={e => {
                        const links = [...(formData.footerNavLinks || [])];
                        links[idx] = { ...links[idx], label: e.target.value };
                        setFormData({ ...formData, footerNavLinks: links });
                      }}
                      placeholder="Label (e.g. Privacy Policy)"
                      className="border border-gray-200 px-3 py-1.5 text-xs font-semibold rounded bg-white"
                    />

                    <input
                      type="text"
                      value={nav.url}
                      onChange={e => {
                        const links = [...(formData.footerNavLinks || [])];
                        links[idx] = { ...links[idx], url: e.target.value };
                        setFormData({ ...formData, footerNavLinks: links });
                      }}
                      placeholder="Route / Path"
                      className="border border-gray-200 px-3 py-1.5 text-xs font-mono rounded bg-white"
                    />

                    <select
                      value={nav.group || "Customer Care"}
                      onChange={e => {
                        const links = [...(formData.footerNavLinks || [])];
                        links[idx] = { ...links[idx], group: e.target.value };
                        setFormData({ ...formData, footerNavLinks: links });
                      }}
                      className="border border-gray-200 px-3 py-1.5 text-xs rounded bg-white"
                    >
                      <option value="About">Group: About</option>
                      <option value="Customer Care">Group: Customer Care</option>
                      <option value="Legal">Group: Legal</option>
                      <option value="Explore">Group: Explore</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase cursor-pointer">
                      <input
                        type="checkbox"
                        checked={nav.openNewTab}
                        onChange={e => {
                          const links = [...(formData.footerNavLinks || [])];
                          links[idx] = { ...links[idx], openNewTab: e.target.checked };
                          setFormData({ ...formData, footerNavLinks: links });
                        }}
                        className="w-3.5 h-3.5 rounded text-luxury-gold"
                      />
                      <span>New Tab</span>
                    </label>

                    <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase cursor-pointer">
                      <input
                        type="checkbox"
                        checked={nav.visible !== false}
                        onChange={e => {
                          const links = [...(formData.footerNavLinks || [])];
                          links[idx] = { ...links[idx], visible: e.target.checked };
                          setFormData({ ...formData, footerNavLinks: links });
                        }}
                        className="w-3.5 h-3.5 rounded text-luxury-gold"
                      />
                      <span>Visible</span>
                    </label>

                    <button
                      type="button"
                      onClick={() => {
                        const links = (formData.footerNavLinks || []).filter((_, i) => i !== idx);
                        setFormData({ ...formData, footerNavLinks: links });
                      }}
                      className="p-1.5 text-gray-400 hover:text-red-600 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 8. SOCIAL MEDIA */}
        {activeSection === "social" && (
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div>
                <h4 className="text-sm font-serif font-bold text-luxury-black uppercase tracking-widest flex items-center gap-2">
                  <Share2 size={16} className="text-luxury-gold" />
                  <span>8. Social Media Profiles</span>
                </h4>
                <p className="text-[11px] text-gray-500 mt-1">
                  Instagram, Facebook, YouTube, Pinterest, Twitter/X, WhatsApp, Telegram, LinkedIn & Threads endpoints.
                </p>
              </div>

              <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.socialMedia?.enabled !== false}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      socialMedia: { ...(formData.socialMedia || {}), enabled: e.target.checked }
                    })
                  }
                  className="w-4 h-4 rounded text-luxury-gold focus:ring-luxury-gold cursor-pointer"
                />
                <span>Enable Social Icons</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { key: "instagram", label: "Instagram URL", icon: Instagram, color: "text-pink-600" },
                { key: "facebook", label: "Facebook Page", icon: Facebook, color: "text-blue-700" },
                { key: "youtube", label: "YouTube Channel", icon: Youtube, color: "text-red-600" },
                { key: "pinterest", label: "Pinterest Profile", icon: Globe, color: "text-red-700" },
                { key: "twitter", label: "Twitter / X Profile", icon: Twitter, color: "text-sky-500" },
                { key: "whatsapp", label: "WhatsApp Direct Link", icon: MessageCircle, color: "text-green-600" },
                { key: "telegram", label: "Telegram Channel", icon: Send, color: "text-sky-600" },
                { key: "linkedin", label: "LinkedIn Company", icon: Globe, color: "text-blue-600" },
                { key: "threads", label: "Threads Profile", icon: Globe, color: "text-black" }
              ].map(social => {
                const Icon = social.icon;
                return (
                  <div key={social.key}>
                    <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-1 flex items-center gap-1.5">
                      <Icon size={12} className={social.color} />
                      <span>{social.label}</span>
                    </label>
                    <input
                      type="url"
                      value={(formData.socialMedia as any)?.[social.key] || ""}
                      onChange={e =>
                        setFormData({
                          ...formData,
                          socialMedia: {
                            ...(formData.socialMedia || {}),
                            [social.key]: e.target.value
                          }
                        })
                      }
                      placeholder={`https://${social.key}.com/...`}
                      className="w-full border border-luxury-border px-3.5 py-2 text-xs font-mono focus:outline-none focus:border-luxury-gold bg-gray-50 rounded-lg"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 9. PAYMENT ICONS */}
        {activeSection === "payment" && (
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div>
                <h4 className="text-sm font-serif font-bold text-luxury-black uppercase tracking-widest flex items-center gap-2">
                  <CreditCard size={16} className="text-luxury-gold" />
                  <span>9. Payment Gateway & Currency Badges</span>
                </h4>
                <p className="text-[11px] text-gray-500 mt-1">Select payment badges visible in the footer bar.</p>
              </div>

              <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.paymentIcons?.enabled !== false}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      paymentIcons: { ...(formData.paymentIcons || {}), enabled: e.target.checked }
                    })
                  }
                  className="w-4 h-4 rounded text-luxury-gold focus:ring-luxury-gold cursor-pointer"
                />
                <span>Enable Badges</span>
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 p-4 bg-gray-50 border border-gray-100 rounded-xl">
              {[
                { key: "upi", name: "UPI Auto-Pay" },
                { key: "visa", name: "Visa Credit/Debit" },
                { key: "mastercard", name: "MasterCard" },
                { key: "rupay", name: "RuPay Cards" },
                { key: "paytm", name: "Paytm Wallet" },
                { key: "gpay", name: "Google Pay" },
                { key: "phonepe", name: "PhonePe" },
                { key: "amazonpay", name: "Amazon Pay" },
                { key: "applepay", name: "Apple Pay" },
                { key: "cod", name: "Cash on Delivery (COD)" }
              ].map(pay => (
                <label key={pay.key} className="flex items-center gap-2.5 p-3 bg-white border border-gray-200 rounded-lg cursor-pointer hover:border-luxury-gold transition-colors">
                  <input
                    type="checkbox"
                    checked={(formData.paymentIcons as any)?.[pay.key] !== false}
                    onChange={e =>
                      setFormData({
                        ...formData,
                        paymentIcons: {
                          ...(formData.paymentIcons || {}),
                          [pay.key]: e.target.checked
                        }
                      })
                    }
                    className="w-4 h-4 rounded text-luxury-gold focus:ring-luxury-gold"
                  />
                  <span className="text-xs font-bold uppercase tracking-wider text-luxury-black">{pay.name}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* 10. CONTACT INFO */}
        {activeSection === "contact" && (
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div>
                <h4 className="text-sm font-serif font-bold text-luxury-black uppercase tracking-widest flex items-center gap-2">
                  <Phone size={16} className="text-luxury-gold" />
                  <span>10. Boutique Contact & Hours</span>
                </h4>
                <p className="text-[11px] text-gray-500 mt-1">Configure phone, email, WhatsApp, address, business hours & Google Maps location.</p>
              </div>

              <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.contactInfo?.enabled !== false}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      contactInfo: { ...(formData.contactInfo || {}), enabled: e.target.checked }
                    })
                  }
                  className="w-4 h-4 rounded text-luxury-gold focus:ring-luxury-gold cursor-pointer"
                />
                <span>Enable Contact Section</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-1">Phone Number</label>
                <input
                  type="text"
                  value={formData.contactInfo?.phone || ""}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      contactInfo: { ...(formData.contactInfo || {}), phone: e.target.value }
                    })
                  }
                  placeholder="+91 98765 43210"
                  className="w-full border border-luxury-border px-3.5 py-2.5 text-xs font-mono focus:outline-none focus:border-luxury-gold bg-gray-50 rounded-lg"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-1">Email Address</label>
                <input
                  type="email"
                  value={formData.contactInfo?.email || ""}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      contactInfo: { ...(formData.contactInfo || {}), email: e.target.value }
                    })
                  }
                  placeholder="concierge@wovenbanaras.com"
                  className="w-full border border-luxury-border px-3.5 py-2.5 text-xs font-mono focus:outline-none focus:border-luxury-gold bg-gray-50 rounded-lg"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-1">WhatsApp Hotline</label>
                <input
                  type="text"
                  value={formData.contactInfo?.whatsapp || ""}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      contactInfo: { ...(formData.contactInfo || {}), whatsapp: e.target.value }
                    })
                  }
                  placeholder="+91 98765 43210"
                  className="w-full border border-luxury-border px-3.5 py-2.5 text-xs font-mono focus:outline-none focus:border-luxury-gold bg-gray-50 rounded-lg"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-1">Business Hours</label>
                <input
                  type="text"
                  value={formData.contactInfo?.businessHours || ""}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      contactInfo: { ...(formData.contactInfo || {}), businessHours: e.target.value }
                    })
                  }
                  placeholder="Mon - Sat: 10:00 AM - 7:00 PM IST"
                  className="w-full border border-luxury-border px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-luxury-gold bg-gray-50 rounded-lg"
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-1">Physical Address</label>
                <input
                  type="text"
                  value={formData.contactInfo?.address || ""}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      contactInfo: { ...(formData.contactInfo || {}), address: e.target.value }
                    })
                  }
                  placeholder="74 Heritage Lane, Bunkar Colony, Varanasi, UP..."
                  className="w-full border border-luxury-border px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-luxury-gold bg-gray-50 rounded-lg"
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-[10px] font-bold tracking-widest text-gray-400 uppercase block mb-1">Google Maps Direct Link</label>
                <input
                  type="url"
                  value={formData.contactInfo?.googleMapsUrl || ""}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      contactInfo: { ...(formData.contactInfo || {}), googleMapsUrl: e.target.value }
                    })
                  }
                  placeholder="https://maps.google.com/..."
                  className="w-full border border-luxury-border px-3.5 py-2.5 text-xs font-mono focus:outline-none focus:border-luxury-gold bg-gray-50 rounded-lg"
                />
              </div>
            </div>
          </div>
        )}

        {/* 11. MOBILE FOOTER */}
        {activeSection === "mobile" && (
          <div className="flex flex-col gap-6">
            <div className="pb-4 border-b border-gray-100">
              <h4 className="text-sm font-serif font-bold text-luxury-black uppercase tracking-widest flex items-center gap-2">
                <Smartphone size={16} className="text-luxury-gold" />
                <span>11. Mobile Footer & Collapsible Accordion</span>
              </h4>
              <p className="text-[11px] text-gray-500 mt-1">Configure special layout behavior for smartphone viewports.</p>
            </div>

            <div className="flex flex-col gap-4">
              <label className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200 rounded-xl cursor-pointer hover:border-luxury-gold transition-colors">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-luxury-black">Mobile Optimized Accordion Layout</p>
                  <p className="text-[10px] text-gray-500">Render footer columns as collapsible accordions on mobile devices.</p>
                </div>
                <input
                  type="checkbox"
                  checked={formData.mobileConfig?.collapsibleSections !== false}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      mobileConfig: { ...(formData.mobileConfig || {}), collapsibleSections: e.target.checked }
                    })
                  }
                  className="w-5 h-5 rounded text-luxury-gold focus:ring-luxury-gold cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200 rounded-xl cursor-pointer hover:border-luxury-gold transition-colors">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-luxury-black">Expand Accordions By Default</p>
                  <p className="text-[10px] text-gray-500">Open mobile accordion sections automatically on initial load.</p>
                </div>
                <input
                  type="checkbox"
                  checked={formData.mobileConfig?.accordionDefaultOpen === true}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      mobileConfig: { ...(formData.mobileConfig || {}), accordionDefaultOpen: e.target.checked }
                    })
                  }
                  className="w-5 h-5 rounded text-luxury-gold focus:ring-luxury-gold cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200 rounded-xl cursor-pointer hover:border-luxury-gold transition-colors">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-luxury-black">Sticky Mobile Newsletter Bar</p>
                  <p className="text-[10px] text-gray-500">Display a subtle sticky email signup prompt at bottom on mobile screens.</p>
                </div>
                <input
                  type="checkbox"
                  checked={formData.mobileConfig?.stickyNewsletter === true}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      mobileConfig: { ...(formData.mobileConfig || {}), stickyNewsletter: e.target.checked }
                    })
                  }
                  className="w-5 h-5 rounded text-luxury-gold focus:ring-luxury-gold cursor-pointer"
                />
              </label>
            </div>
          </div>
        )}

        {/* 12. ANALYTICS */}
        {activeSection === "analytics" && (
          <div className="flex flex-col gap-6">
            <div className="pb-4 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h4 className="text-sm font-serif font-bold text-luxury-black uppercase tracking-widest flex items-center gap-2">
                  <BarChart3 size={16} className="text-luxury-gold" />
                  <span>12. Footer Performance Analytics</span>
                </h4>
                <p className="text-[11px] text-gray-500 mt-1">Real-time click tracking and newsletter conversion stats.</p>
              </div>

              <button
                type="button"
                onClick={fetchAnalytics}
                className="px-3 py-1.5 border border-gray-200 hover:border-luxury-gold rounded text-[10px] font-bold uppercase tracking-widest transition-colors flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw size={12} />
                <span>Refresh Stats</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <div className="p-5 bg-luxury-black text-white rounded-2xl shadow-sm flex flex-col justify-between">
                <span className="text-[10px] uppercase font-mono tracking-widest text-luxury-gold">Total Newsletter Subscribers</span>
                <span className="text-3xl font-serif font-bold my-2">{subscribers.length}</span>
                <span className="text-[9px] text-gray-400">Captured in Firestore database</span>
              </div>

              <div className="p-5 bg-luxury-gold text-luxury-black rounded-2xl shadow-sm flex flex-col justify-between">
                <span className="text-[10px] uppercase font-mono tracking-widest font-bold text-luxury-black/70">Total Footer Clicks Recorded</span>
                <span className="text-3xl font-serif font-bold my-2">{analyticsData.totalClicks}</span>
                <span className="text-[9px] font-medium opacity-80">Tracked across all storefront links</span>
              </div>

              <div className="p-5 bg-gray-50 border border-gray-200 rounded-2xl flex flex-col justify-between">
                <span className="text-[10px] uppercase font-mono tracking-widest text-gray-400 font-bold">Top Clicked Link</span>
                <span className="text-lg font-serif font-bold text-luxury-black my-2 truncate">
                  {analyticsData.topLinks[0]?.label || "N/A"}
                </span>
                <span className="text-[9px] text-gray-500">
                  {analyticsData.topLinks[0] ? `${analyticsData.topLinks[0].count} clicks` : "No clicks recorded yet"}
                </span>
              </div>
            </div>

            {/* Top clicked table */}
            <div className="mt-4 flex flex-col gap-3">
              <h5 className="text-xs font-bold uppercase tracking-widest text-luxury-black">Top Clicked Footer Links Ranking</h5>
              {loadingAnalytics ? (
                <div className="p-6 text-center text-xs text-gray-400">Loading analytics...</div>
              ) : analyticsData.topLinks.length === 0 ? (
                <div className="p-6 text-center border border-dashed border-gray-200 rounded-xl text-xs text-gray-400">
                  No link click events recorded yet. Click footer links in the storefront to test analytics!
                </div>
              ) : (
                <div className="border border-gray-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50 text-[9px] uppercase tracking-wider text-gray-500 border-b border-gray-200">
                      <tr>
                        <th className="p-3">Rank</th>
                        <th className="p-3">Link Title</th>
                        <th className="p-3 text-right">Click Count</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {analyticsData.topLinks.map((item, idx) => (
                        <tr key={idx} className="hover:bg-gray-50/50">
                          <td className="p-3 font-mono text-[10px] text-gray-400">#{idx + 1}</td>
                          <td className="p-3 font-semibold text-luxury-black">{item.label}</td>
                          <td className="p-3 font-bold text-right text-luxury-gold">{item.count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 13. DRAG & DROP SECTION ORDERING */}
        {activeSection === "ordering" && (
          <div className="flex flex-col gap-6">
            <div className="pb-4 border-b border-gray-100">
              <h4 className="text-sm font-serif font-bold text-luxury-black uppercase tracking-widest flex items-center gap-2">
                <MoveUp size={16} className="text-luxury-gold" />
                <span>13. Drag & Drop Section Reordering</span>
              </h4>
              <p className="text-[11px] text-gray-500 mt-1">Re-order or toggle visibility for each footer block section on the storefront.</p>
            </div>

            <div className="flex flex-col gap-3">
              {(formData.sectionOrders || []).map((sec, idx) => (
                <div key={sec.id} className="p-4 border border-gray-200 bg-gray-50 rounded-xl flex items-center justify-between shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="flex flex-col gap-1">
                      <button
                        type="button"
                        onClick={() => moveSectionOrder(idx, "up")}
                        disabled={idx === 0}
                        className="p-1 hover:text-luxury-gold disabled:opacity-30 cursor-pointer"
                      >
                        <MoveUp size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSectionOrder(idx, "down")}
                        disabled={idx === (formData.sectionOrders?.length || 0) - 1}
                        className="p-1 hover:text-luxury-gold disabled:opacity-30 cursor-pointer"
                      >
                        <MoveDown size={14} />
                      </button>
                    </div>

                    <div>
                      <span className="text-[9px] font-mono tracking-widest text-luxury-gold font-bold block uppercase">POSITION #{idx + 1}</span>
                      <span className="text-xs font-bold uppercase tracking-wider text-luxury-black">{sec.name}</span>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sec.enabled !== false}
                      onChange={e => {
                        const orders = [...(formData.sectionOrders || [])];
                        orders[idx] = { ...orders[idx], enabled: e.target.checked };
                        setFormData({ ...formData, sectionOrders: orders });
                      }}
                      className="w-4 h-4 rounded text-luxury-gold focus:ring-luxury-gold cursor-pointer"
                    />
                    <span>Show Block</span>
                  </label>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Action Bar */}
      <CMSActionBar
        status={cmsFooter?.status || "published"}
        saving={saving}
        error={error}
        autoSaveStatus={autoSaveStatus}
        onSaveDraft={() => handleAction("draft")}
        onPublish={() => handleAction("published")}
        onUnpublish={() => handleAction("draft")}
        onDuplicate={() => {}}
        onRestore={() => {}}
        onDelete={() => {}}
      />
    </div>
  );
};
