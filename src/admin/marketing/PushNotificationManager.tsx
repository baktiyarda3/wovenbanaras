import React, { useState } from "react";
import { useApp } from "../../core/providers/AppContext";
import { 
  Zap, 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Send, 
  Calendar, 
  Users, 
  Tag, 
  Layers, 
  Info,
  Clock,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  ExternalLink,
  Smartphone,
  Bell,
  XCircle,
  Copy,
  AlertTriangle,
  Loader2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { PushNotification, NotificationSegment, NotificationStats } from "../../types";

export const PushNotificationManager: React.FC = () => {
  const { 
    pushNotifications, 
    savePushNotification, 
    deletePushNotification, 
    duplicatePushNotification,
    sendPushNotification,
    navigateTo,
    products, 
    categories 
  } = useApp();
  
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingPush, setEditingPush] = useState<PushNotification | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<'all' | 'draft' | 'scheduled' | 'sent'>('all');

  // Delete States
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleCreate = () => {
    const newPush: PushNotification = {
      id: `PUSH-${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
      title: "",
      message: "",
      segment: { type: "all" },
      status: "draft",
      stats: { sent: 0, delivered: 0, opened: 0, clicked: 0, failed: 0 },
      priority: "normal",
      sound: "default",
      schedule: { type: "immediate" },
      sentBy: "Admin",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    setEditingPush(newPush);
    setIsEditorOpen(true);
  };

  const handleEdit = (push: PushNotification) => {
    setEditingPush({ ...push });
    setIsEditorOpen(true);
  };

  const handleDelete = async () => {
    if (!confirmDeleteId) return;
    setIsDeleting(true);
    try {
      await deletePushNotification(confirmDeleteId);
      setConfirmDeleteId(null);
    } catch (err) {
      console.error("Delete error:", err);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSendNow = async (id: string) => {
    if (window.confirm("Are you sure you want to dispatch this push notification immediately to the selected segment?")) {
      try {
        await sendPushNotification(id);
      } catch (err) {
        // Error handled in AppContext
      }
    }
  };

  const filteredPush = pushNotifications.filter(p => {
    const matchesSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         p.message.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTab = activeTab === 'all' || p.status === activeTab;
    return matchesSearch && matchesTab;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft': return 'bg-gray-100 text-gray-600';
      case 'scheduled': return 'bg-blue-50 text-blue-600 border border-blue-100';
      case 'sending': return 'bg-yellow-50 text-yellow-600 animate-pulse';
      case 'sent': return 'bg-green-50 text-green-600 border border-green-100';
      case 'failed': return 'bg-red-50 text-red-600';
      default: return 'bg-gray-50 text-gray-400';
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-serif tracking-widest text-luxury-black uppercase">Push Notification Center</h1>
          <p className="text-xs text-gray-500 tracking-wider mt-1">Manage mobile app and web push marketing campaigns</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleCreate}
            className="flex items-center gap-2 bg-luxury-black text-white px-5 py-2.5 text-[11px] font-bold tracking-[0.2em] uppercase hover:bg-luxury-gold hover:text-luxury-black transition-all shadow-lg"
          >
            <Plus size={14} />
            Create Campaign
          </button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Drafts", value: pushNotifications.filter(p => p.status === 'draft').length, icon: <Bell className="text-gray-400" size={16} /> },
          { label: "Scheduled", value: pushNotifications.filter(p => p.status === 'scheduled').length, icon: <Calendar className="text-blue-500" size={16} /> },
          { label: "Dispatched", value: pushNotifications.filter(p => p.status === 'sent').length, icon: <Send className="text-green-500" size={16} /> },
          { label: "Total Engagement", value: pushNotifications.reduce((acc, p) => acc + (p.stats?.opened || 0), 0), icon: <BarChart3 className="text-luxury-gold" size={16} /> },
        ].map((stat, i) => (
          <div key={i} className="bg-white border border-luxury-border p-4 shadow-sm">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[9px] font-bold tracking-[0.2em] text-gray-400 uppercase">{stat.label}</span>
              {stat.icon}
            </div>
            <p className="text-xl font-serif text-luxury-black">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-white p-4 border border-luxury-border">
        <div className="flex items-center gap-2">
          {['all', 'draft', 'scheduled', 'sent'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as any)}
              className={`px-4 py-1.5 text-[10px] font-bold tracking-widest uppercase transition-all ${
                activeTab === tab 
                  ? 'bg-luxury-black text-white' 
                  : 'text-gray-400 hover:text-luxury-black hover:bg-gray-50'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
          <input
            type="text"
            placeholder="SEARCH CAMPAIGNS..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-luxury-gray-light border-none text-[11px] focus:ring-1 focus:ring-luxury-gold outline-none tracking-widest font-medium"
          />
        </div>
      </div>

      {/* Campaigns List */}
      <div className="space-y-4">
        {filteredPush.length === 0 ? (
          <div className="bg-white border border-luxury-border p-12 text-center">
            <Smartphone size={40} className="text-gray-200 mx-auto mb-4" />
            <p className="text-xs tracking-widest uppercase text-gray-400">No push notification campaigns found</p>
          </div>
        ) : (
          filteredPush.map((push) => (
            <motion.div 
              layout
              key={push.id} 
              className="bg-white border border-luxury-border overflow-hidden hover:border-luxury-gold/50 transition-all shadow-sm hover:shadow-md flex flex-col md:flex-row"
            >
              {/* Preview Box */}
              <div className="w-full md:w-72 bg-luxury-gray-light/50 p-4 border-b md:border-b-0 md:border-r border-luxury-border flex items-center justify-center">
                <div className="w-full max-w-[240px] bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
                  <div className="bg-gray-50 px-3 py-2 border-b border-gray-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 bg-luxury-black rounded flex items-center justify-center">
                        <span className="text-[6px] text-white font-serif font-bold">WB</span>
                      </div>
                      <span className="text-[8px] font-bold text-gray-400 tracking-wider">WOVEN BANARAS</span>
                    </div>
                    <span className="text-[8px] text-gray-400">now</span>
                  </div>
                  <div className="p-3">
                    <p className="text-[11px] font-bold text-luxury-black leading-tight line-clamp-1">{push.title || "Campaign Title"}</p>
                    <p className="text-[10px] text-gray-500 mt-0.5 leading-snug line-clamp-2">{push.message || "Your notification content will appear here..."}</p>
                  </div>
                </div>
              </div>

              {/* Details & Actions */}
              <div className="flex-grow p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <span className={`text-[8px] font-bold uppercase tracking-[0.2em] px-2.5 py-1 rounded-sm ${getStatusColor(push.status)}`}>
                        {push.status}
                      </span>
                      <span className="text-[9px] font-bold text-gray-400 tracking-widest uppercase">{push.id}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button 
                        onClick={() => handleEdit(push)}
                        className="p-1.5 text-gray-400 hover:text-luxury-black hover:bg-gray-100 rounded transition-all"
                        title="Edit"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button 
                        onClick={() => duplicatePushNotification(push.id)}
                        className="p-1.5 text-gray-400 hover:text-luxury-black hover:bg-gray-100 rounded transition-all"
                        title="Duplicate"
                      >
                        <Copy size={14} />
                      </button>
                      <button 
                        onClick={() => setConfirmDeleteId(push.id)}
                        className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-all"
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <h3 className="text-sm font-serif tracking-widest uppercase text-luxury-black mb-1">{push.title}</h3>
                  <p className="text-[11px] text-gray-500 line-clamp-1 italic tracking-wider">"{push.message}"</p>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-luxury-gray-light pt-4">
                  <div className="flex items-center gap-6">
                    <div className="flex flex-col">
                      <span className="text-[8px] font-bold text-gray-400 uppercase tracking-widest mb-0.5">Target</span>
                      <div className="flex items-center gap-1.5 text-luxury-black">
                        <Users size={12} className="text-luxury-gold" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">{push.segment.type}</span>
                      </div>
                    </div>
                    <div className="flex flex-col border-l border-luxury-border pl-6">
                      <span className="text-[8px] font-bold text-gray-400 uppercase tracking-widest mb-0.5">Stats (S / O / C)</span>
                      <div className="flex items-center gap-2 text-luxury-black">
                        <span className="text-[10px] font-bold">{push.stats?.sent || 0}</span>
                        <span className="text-gray-300">/</span>
                        <span className="text-[10px] font-bold text-blue-600">{push.stats?.opened || 0}</span>
                        <span className="text-gray-300">/</span>
                        <span className="text-[10px] font-bold text-green-600">{push.stats?.clicked || 0}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {push.status === 'draft' && (
                      <button
                        onClick={() => handleSendNow(push.id)}
                        className="flex items-center gap-2 bg-luxury-black text-white px-4 py-2 text-[10px] font-bold tracking-widest uppercase hover:bg-luxury-gold hover:text-luxury-black transition-all"
                      >
                        <Send size={12} />
                        Dispatch Now
                      </button>
                    )}
                    {push.status === 'sent' && (
                      <button
                        onClick={() => navigateTo('admin-notification-history')}
                        className="flex items-center gap-2 border border-luxury-border text-luxury-black px-4 py-2 text-[10px] font-bold tracking-widest uppercase hover:bg-luxury-gray-light transition-all"
                      >
                        <BarChart3 size={12} />
                        Analytics
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Editor Overlay */}
      <AnimatePresence>
        {isEditorOpen && editingPush && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsEditorOpen(false)}
              className="absolute inset-0 bg-luxury-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-5xl bg-white shadow-2xl flex flex-col overflow-hidden max-h-[90vh]"
            >
              <div className="p-6 border-b border-luxury-border flex items-center justify-between shrink-0">
                <div>
                  <h2 className="text-lg font-serif tracking-[0.2em] text-luxury-black uppercase">
                    {editingPush.title ? "Modify Campaign" : "New Push Campaign"}
                  </h2>
                  <p className="text-[10px] text-gray-500 tracking-widest uppercase mt-1">Compose your notification and define target segments</p>
                </div>
                <button
                  onClick={() => setIsEditorOpen(false)}
                  className="p-2 text-gray-400 hover:text-luxury-black transition-colors"
                >
                  <XCircle size={20} />
                </button>
              </div>

              <div className="flex-grow overflow-y-auto p-6 scrollbar-thin">
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-10">
                  {/* Left: Compose Form */}
                  <div className="lg:col-span-3 space-y-8">
                    <section className="space-y-6">
                      <div className="flex items-center gap-2 border-b border-luxury-border pb-2">
                        <Edit2 size={14} className="text-luxury-gold" />
                        <h3 className="text-xs font-bold tracking-[0.2em] uppercase text-luxury-black">Message Composition</h3>
                      </div>

                      <div className="space-y-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Notification Title</label>
                            <span className={`text-[10px] ${editingPush.title.length > 50 ? 'text-red-500' : 'text-gray-400'}`}>
                              {editingPush.title.length}/50
                            </span>
                          </div>
                          <input
                            type="text"
                            value={editingPush.title}
                            onChange={(e) => setEditingPush({ ...editingPush, title: e.target.value })}
                            placeholder="E.G. NEW ARRIVALS: THE BANARAS EDIT"
                            className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none font-bold placeholder:font-normal placeholder:tracking-wider tracking-widest"
                            maxLength={50}
                          />
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Notification Body</label>
                            <span className={`text-[10px] ${editingPush.message.length > 150 ? 'text-red-500' : 'text-gray-400'}`}>
                              {editingPush.message.length}/150
                            </span>
                          </div>
                          <textarea
                            value={editingPush.message}
                            onChange={(e) => setEditingPush({ ...editingPush, message: e.target.value })}
                            placeholder="Describe your offer or update briefly..."
                            rows={3}
                            className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none font-medium placeholder:font-normal tracking-wider resize-none"
                            maxLength={150}
                          />
                        </div>
                      </div>
                    </section>

                    <section className="space-y-6">
                      <div className="flex items-center gap-2 border-b border-luxury-border pb-2">
                        <Users size={14} className="text-luxury-gold" />
                        <h3 className="text-xs font-bold tracking-[0.2em] uppercase text-luxury-black">Audience Targeting</h3>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Customer Segment</label>
                          <select
                            value={editingPush.segment.type}
                            onChange={(e) => setEditingPush({ ...editingPush, segment: { ...editingPush.segment, type: e.target.value as any } })}
                            className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[11px] font-bold focus:ring-1 focus:ring-luxury-gold outline-none uppercase tracking-widest"
                          >
                            <option value="all">All Customers</option>
                            <option value="vip">VIP Patrons</option>
                            <option value="new">New Registered</option>
                            <option value="city">Specific City</option>
                            <option value="loyalty">Loyalty Tier</option>
                            <option value="interest">Product Interest</option>
                          </select>
                        </div>
                        
                        {editingPush.segment.type === 'city' && (
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Target City</label>
                            <input
                              type="text"
                              value={editingPush.segment.value || ""}
                              onChange={(e) => setEditingPush({ ...editingPush, segment: { ...editingPush.segment, value: e.target.value } })}
                              placeholder="E.G. MUMBAI"
                              className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[11px] font-bold focus:ring-1 focus:ring-luxury-gold outline-none tracking-widest uppercase"
                            />
                          </div>
                        )}
                        {editingPush.segment.type === 'loyalty' && (
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Tier Level</label>
                            <select
                              value={editingPush.segment.value || ""}
                              onChange={(e) => setEditingPush({ ...editingPush, segment: { ...editingPush.segment, value: e.target.value } })}
                              className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[11px] font-bold focus:ring-1 focus:ring-luxury-gold outline-none uppercase tracking-widest"
                            >
                              <option value="Gold">Gold</option>
                              <option value="Silver">Silver</option>
                              <option value="Platinum">Platinum</option>
                            </select>
                          </div>
                        )}
                      </div>
                    </section>

                    <section className="space-y-6">
                      <div className="flex items-center gap-2 border-b border-luxury-border pb-2">
                        <ExternalLink size={14} className="text-luxury-gold" />
                        <h3 className="text-xs font-bold tracking-[0.2em] uppercase text-luxury-black">Action & Deep Linking</h3>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Link Type</label>
                          <select
                            value={editingPush.actionUrl?.startsWith('/product') ? 'product' : editingPush.actionUrl?.startsWith('/categories') ? 'category' : 'custom'}
                            onChange={(e) => {
                              const type = e.target.value;
                              if (type === 'custom') setEditingPush({ ...editingPush, actionUrl: "" });
                            }}
                            className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[11px] font-bold focus:ring-1 focus:ring-luxury-gold outline-none uppercase tracking-widest"
                          >
                            <option value="custom">Custom URL</option>
                            <option value="product">Specific Product</option>
                            <option value="category">Category Page</option>
                          </select>
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Destination</label>
                          <input
                            type="text"
                            value={editingPush.actionUrl || ""}
                            onChange={(e) => setEditingPush({ ...editingPush, actionUrl: e.target.value })}
                            placeholder="/home"
                            className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[11px] font-medium focus:ring-1 focus:ring-luxury-gold outline-none tracking-wider"
                          />
                        </div>
                      </div>
                    </section>
                  </div>

                  {/* Right: Real-time Visual Simulation */}
                  <div className="lg:col-span-2 space-y-6">
                    <div className="sticky top-0">
                      <div className="flex items-center gap-2 border-b border-luxury-border pb-2 mb-6">
                        <Smartphone size={14} className="text-luxury-gold" />
                        <h3 className="text-xs font-bold tracking-[0.2em] uppercase text-luxury-black">Device Rendering</h3>
                      </div>

                      {/* Phone Simulator */}
                      <div className="relative mx-auto w-[280px] h-[580px] bg-luxury-black rounded-[3rem] border-[8px] border-luxury-gray-dark shadow-2xl overflow-hidden">
                        {/* Notch */}
                        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-luxury-black rounded-b-2xl z-20"></div>
                        
                        {/* Content */}
                        <div className="h-full w-full bg-luxury-gray-light relative">
                          <img 
                            src="https://images.unsplash.com/photo-1583337130417-3346a1be7dee?auto=format&fit=crop&q=80&w=600" 
                            className="absolute inset-0 w-full h-full object-cover blur-[2px] opacity-40"
                            alt="Lockscreen Wallpaper"
                          />
                          <div className="absolute inset-0 bg-black/20"></div>
                          
                          {/* Time */}
                          <div className="absolute top-16 left-0 w-full text-center text-white">
                            <p className="text-5xl font-light font-sans tracking-tight">12:45</p>
                            <p className="text-[10px] font-medium tracking-widest uppercase mt-1 opacity-80">Wednesday, 15 July</p>
                          </div>

                          {/* Notification Bubble */}
                          <motion.div 
                            initial={{ y: 20, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            className="absolute top-48 left-3 right-3"
                          >
                            <div className="bg-white/90 backdrop-blur-xl rounded-2xl shadow-xl overflow-hidden border border-white/50">
                              <div className="px-3 py-2 border-b border-gray-100 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <div className="w-5 h-5 bg-luxury-black rounded flex items-center justify-center">
                                    <span className="text-[8px] text-white font-serif font-bold">WB</span>
                                  </div>
                                  <span className="text-[9px] font-bold text-gray-500 tracking-wider">WOVEN BANARAS</span>
                                </div>
                                <span className="text-[9px] text-gray-400">now</span>
                              </div>
                              <div className="p-4">
                                <h4 className="text-xs font-bold text-luxury-black leading-tight mb-1">{editingPush.title || "Notification Title"}</h4>
                                <p className="text-[11px] text-gray-600 leading-relaxed leading-snug">{editingPush.message || "Enter a message to see the real-time simulation on this mobile device."}</p>
                              </div>
                            </div>
                          </motion.div>
                          
                          {/* Bottom Swipe Bar */}
                          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-28 h-1 bg-white/60 rounded-full"></div>
                        </div>
                      </div>

                      <div className="mt-8 bg-luxury-gray-light/30 border border-luxury-border p-4 rounded text-center">
                        <AlertCircle className="mx-auto text-gray-400 mb-2" size={16} />
                        <p className="text-[9px] font-bold tracking-widest text-gray-500 uppercase leading-relaxed">
                          This preview uses system font rendering.<br />Actual appearance may vary by OS version.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Bar */}
              <div className="p-6 border-t border-luxury-border bg-luxury-gray-light/30 flex items-center justify-between shrink-0">
                <button
                  onClick={() => {
                    if(window.confirm("Discard changes?")) setIsEditorOpen(false);
                  }}
                  className="px-6 py-2.5 text-[11px] font-bold tracking-[0.2em] text-red-500 hover:bg-red-50 uppercase transition-all"
                >
                  Discard Changes
                </button>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      savePushNotification({ ...editingPush, status: 'draft' });
                      setIsEditorOpen(false);
                    }}
                    className="px-6 py-2.5 border border-luxury-black text-luxury-black text-[11px] font-bold tracking-[0.2em] uppercase hover:bg-luxury-gray-light transition-all"
                  >
                    Save as Draft
                  </button>
                  <button
                    onClick={async () => {
                      if (editingPush) {
                        try {
                          await savePushNotification({ ...editingPush, status: 'draft' });
                          await sendPushNotification(editingPush.id);
                          setIsEditorOpen(false);
                        } catch (err) {
                          // Error handled in AppContext
                        }
                      }
                    }}
                    className="px-6 py-2.5 bg-luxury-gold text-luxury-black text-[11px] font-bold tracking-[0.2em] uppercase hover:bg-white transition-all shadow-lg flex items-center gap-2"
                  >
                    <Send size={14} />
                    Dispatch Now
                  </button>
                  <button
                    onClick={() => {
                      if (editingPush) {
                        savePushNotification({ ...editingPush });
                        setIsEditorOpen(false);
                      }
                    }}
                    className="px-8 py-2.5 bg-luxury-black text-white text-[11px] font-bold tracking-[0.2em] uppercase hover:bg-luxury-gold hover:text-luxury-black transition-all shadow-xl"
                  >
                    Confirm campaign
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {confirmDeleteId && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !isDeleting && setConfirmDeleteId(null)}
              className="absolute inset-0 bg-luxury-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-white p-8 shadow-2xl text-center"
            >
              <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
                <AlertTriangle size={32} />
              </div>
              <h3 className="text-lg font-serif tracking-widest text-luxury-black uppercase mb-3">Confirm Deletion</h3>
              <p className="text-xs text-gray-500 tracking-wider leading-relaxed mb-8">
                Are you sure you want to delete this notification? This action cannot be undone and the campaign will be permanently removed.
              </p>
              <div className="flex gap-4">
                <button
                  disabled={isDeleting}
                  onClick={() => setConfirmDeleteId(null)}
                  className="flex-1 px-6 py-3 border border-luxury-border text-[11px] font-bold tracking-[0.2em] uppercase hover:bg-luxury-gray-light transition-all disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  disabled={isDeleting}
                  onClick={handleDelete}
                  className="flex-1 px-6 py-3 bg-red-600 text-white text-[11px] font-bold tracking-[0.2em] uppercase hover:bg-red-700 transition-all shadow-lg flex items-center justify-center gap-2 disabled:bg-red-400"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    "Delete"
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
