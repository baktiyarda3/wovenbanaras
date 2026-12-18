import React, { useState } from "react";
import { useApp } from "../../core/providers/AppContext";
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Mail, 
  Smartphone, 
  MessageSquare, 
  Bell, 
  XCircle,
  Copy,
  Info,
  ChevronRight,
  Sparkles,
  Layout,
  Type,
  Code,
  AlertTriangle,
  Loader2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { NotificationTemplate } from "../../types";

export const NotificationTemplateManager: React.FC = () => {
  const { 
    notificationTemplates, 
    saveNotificationTemplate, 
    deleteNotificationTemplate, 
    duplicateNotificationTemplate 
  } = useApp();
  
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<NotificationTemplate | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeChannel, setActiveChannel] = useState<'all' | 'email' | 'sms' | 'whatsapp' | 'push'>('all');

  // Delete States
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleDelete = async () => {
    if (!confirmDeleteId) return;
    setIsDeleting(true);
    try {
      await deleteNotificationTemplate(confirmDeleteId);
      setConfirmDeleteId(null);
    } catch (err) {
      console.error("Delete error:", err);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCreate = () => {
    const newTemplate: NotificationTemplate = {
      id: `TMP-${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
      name: "",
      channel: activeChannel === 'all' ? 'email' : activeChannel,
      event: "manual_dispatch",
      content: "",
      enabled: true,
      variables: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    setEditingTemplate(newTemplate);
    setIsEditorOpen(true);
  };

  const handleEdit = (template: NotificationTemplate) => {
    setEditingTemplate({ ...template });
    setIsEditorOpen(true);
  };

  const filteredTemplates = notificationTemplates.filter(t => {
    const matchesSearch = t.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         t.event.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesChannel = activeChannel === 'all' || t.channel === activeChannel;
    return matchesSearch && matchesChannel;
  });

  const getChannelIcon = (channel: string, size = 16) => {
    switch (channel) {
      case 'email': return <Mail size={size} />;
      case 'sms': return <Smartphone size={size} />;
      case 'whatsapp': return <MessageSquare size={size} />;
      case 'push': return <Bell size={size} />;
      default: return <Layout size={size} />;
    }
  };

  const getChannelColor = (channel: string) => {
    switch (channel) {
      case 'email': return 'text-blue-500 bg-blue-50';
      case 'sms': return 'text-purple-500 bg-purple-50';
      case 'whatsapp': return 'text-green-500 bg-green-50';
      case 'push': return 'text-luxury-gold bg-luxury-gold/10';
      default: return 'text-gray-500 bg-gray-50';
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-serif tracking-widest text-luxury-black uppercase">Message Templates</h1>
          <p className="text-xs text-gray-500 tracking-wider mt-1">Design and manage multi-channel communication templates</p>
        </div>
        <button
          onClick={handleCreate}
          className="flex items-center gap-2 bg-luxury-black text-white px-5 py-2.5 text-[11px] font-bold tracking-[0.2em] uppercase hover:bg-luxury-gold hover:text-luxury-black transition-all shadow-lg"
        >
          <Plus size={14} />
          Create New Template
        </button>
      </div>

      {/* Channel Filters */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-white p-4 border border-luxury-border">
        <div className="flex items-center gap-2">
          {['all', 'email', 'sms', 'whatsapp', 'push'].map((channel) => (
            <button
              key={channel}
              onClick={() => setActiveChannel(channel as any)}
              className={`flex items-center gap-2 px-4 py-1.5 text-[10px] font-bold tracking-widest uppercase transition-all ${
                activeChannel === channel 
                  ? 'bg-luxury-black text-white' 
                  : 'text-gray-400 hover:text-luxury-black hover:bg-gray-50'
              }`}
            >
              {getChannelIcon(channel, 12)}
              {channel}
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
          <input
            type="text"
            placeholder="SEARCH TEMPLATES..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-luxury-gray-light border-none text-[11px] focus:ring-1 focus:ring-luxury-gold outline-none tracking-widest font-medium"
          />
        </div>
      </div>

      {/* Grid List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTemplates.length === 0 ? (
          <div className="md:col-span-2 lg:col-span-3 bg-white border border-luxury-border p-12 text-center">
            <Layout size={40} className="text-gray-200 mx-auto mb-4" />
            <p className="text-xs tracking-widest uppercase text-gray-400">No message templates found</p>
          </div>
        ) : (
          filteredTemplates.map((template) => (
            <motion.div 
              layout
              key={template.id} 
              className="bg-white border border-luxury-border p-5 hover:border-luxury-gold/50 transition-all shadow-sm hover:shadow-md flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className={`flex items-center gap-2 px-2.5 py-1 rounded-sm ${getChannelColor(template.channel)}`}>
                    {getChannelIcon(template.channel, 12)}
                    <span className="text-[9px] font-bold uppercase tracking-widest">{template.channel}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button 
                      onClick={() => handleEdit(template)}
                      className="p-1.5 text-gray-400 hover:text-luxury-black hover:bg-gray-100 rounded transition-all"
                    >
                      <Edit2 size={13} />
                    </button>
                    <button 
                      onClick={() => duplicateNotificationTemplate(template.id)}
                      className="p-1.5 text-gray-400 hover:text-luxury-black hover:bg-gray-100 rounded transition-all"
                    >
                      <Copy size={13} />
                    </button>
                    <button 
                      onClick={() => setConfirmDeleteId(template.id)}
                      className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-all"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                <h3 className="text-xs font-bold tracking-widest uppercase text-luxury-black mb-1">{template.name}</h3>
                <div className="flex items-center gap-1 text-[9px] font-medium text-gray-400 uppercase tracking-widest mb-3">
                  <ChevronRight size={10} className="text-luxury-gold" />
                  Trigger: {template.event.replace(/_/g, ' ')}
                </div>
                
                <div className="bg-luxury-gray-light p-3 rounded-sm border border-luxury-border/30 h-24 overflow-hidden relative">
                  <p className="text-[10px] text-gray-500 font-mono line-clamp-4 leading-relaxed">
                    {template.content || "No content defined..."}
                  </p>
                  <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-luxury-gray-light to-transparent"></div>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-luxury-gray-light flex items-center justify-between">
                <span className="text-[8px] font-bold text-gray-400 uppercase tracking-widest">
                  ID: {template.id}
                </span>
                <span className="text-[8px] font-bold text-gray-400 uppercase tracking-widest">
                  Updated: {new Date(template.updatedAt).toLocaleDateString()}
                </span>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Editor Overlay */}
      <AnimatePresence>
        {isEditorOpen && editingTemplate && (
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
              className="relative w-full max-w-4xl bg-white shadow-2xl flex flex-col overflow-hidden max-h-[90vh]"
            >
              <div className="p-6 border-b border-luxury-border flex items-center justify-between shrink-0">
                <div>
                  <h2 className="text-lg font-serif tracking-[0.2em] text-luxury-black uppercase">
                    {editingTemplate.name ? "Modify Template" : "New Message Template"}
                  </h2>
                  <p className="text-[10px] text-gray-500 tracking-widest uppercase mt-1">Design message layouts for automated triggers</p>
                </div>
                <button
                  onClick={() => setIsEditorOpen(false)}
                  className="p-2 text-gray-400 hover:text-luxury-black transition-colors"
                >
                  <XCircle size={20} />
                </button>
              </div>

              <div className="flex-grow overflow-y-auto p-6 space-y-8 scrollbar-thin">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-6">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Template Name</label>
                      <input
                        type="text"
                        value={editingTemplate.name}
                        onChange={(e) => setEditingTemplate({ ...editingTemplate, name: e.target.value })}
                        placeholder="E.G. ORDER CONFIRMATION LITE"
                        className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[12px] font-bold focus:ring-1 focus:ring-luxury-gold outline-none tracking-widest uppercase"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Channel</label>
                        <select
                          value={editingTemplate.channel}
                          onChange={(e) => setEditingTemplate({ ...editingTemplate, channel: e.target.value as any })}
                          className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[11px] font-bold focus:ring-1 focus:ring-luxury-gold outline-none uppercase tracking-widest"
                        >
                          <option value="email">Email</option>
                          <option value="sms">SMS</option>
                          <option value="whatsapp">WhatsApp</option>
                          <option value="push">Push Notification</option>
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Trigger Event</label>
                        <select
                          value={editingTemplate.event}
                          onChange={(e) => setEditingTemplate({ ...editingTemplate, event: e.target.value })}
                          className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[11px] font-bold focus:ring-1 focus:ring-luxury-gold outline-none uppercase tracking-widest"
                        >
                          <option value="manual_dispatch">Manual Dispatch</option>
                          <option value="order_placed">Order Placed</option>
                          <option value="order_shipped">Order Shipped</option>
                          <option value="order_delivered">Order Delivered</option>
                          <option value="welcome_series">Welcome Series</option>
                          <option value="abandoned_cart">Abandoned Cart</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="bg-luxury-gold/5 border border-luxury-gold/20 p-5 rounded">
                    <div className="flex items-center gap-2 mb-3">
                      <Code size={14} className="text-luxury-gold" />
                      <h4 className="text-[10px] font-bold tracking-widest uppercase text-luxury-black">Available Variables</h4>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {['{{customer_name}}', '{{order_id}}', '{{order_total}}', '{{shipping_address}}', '{{tracking_link}}', '{{store_name}}'].map(tag => (
                        <button 
                          key={tag}
                          onClick={() => setEditingTemplate({ ...editingTemplate, content: editingTemplate.content + tag })}
                          className="text-left px-2 py-1 bg-white border border-luxury-border text-[9px] font-mono text-gray-500 hover:border-luxury-gold transition-all"
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                    <p className="mt-4 text-[9px] text-gray-400 leading-relaxed italic uppercase tracking-wider">
                      Click a variable to insert it at the end of your content.
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Message Content</label>
                    <span className="text-[10px] font-mono text-luxury-gold uppercase">HTML & Markdown Supported</span>
                  </div>
                  <textarea
                    value={editingTemplate.content}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, content: e.target.value })}
                    placeholder="Enter message body..."
                    rows={12}
                    className="w-full px-4 py-4 bg-luxury-gray-light border-none text-[12px] font-mono focus:ring-1 focus:ring-luxury-gold outline-none tracking-wider resize-none leading-relaxed"
                  />
                </div>
              </div>

              <div className="p-6 border-t border-luxury-border bg-luxury-gray-light/30 flex items-center justify-between shrink-0">
                <button
                  onClick={() => setIsEditorOpen(false)}
                  className="px-6 py-2.5 text-[11px] font-bold tracking-[0.2em] text-gray-400 hover:text-luxury-black uppercase transition-all"
                >
                  Discard
                </button>
                <button
                  onClick={() => {
                    saveNotificationTemplate(editingTemplate);
                    setIsEditorOpen(false);
                  }}
                  className="px-8 py-2.5 bg-luxury-black text-white text-[11px] font-bold tracking-[0.2em] uppercase hover:bg-luxury-gold hover:text-luxury-black transition-all shadow-xl"
                >
                  Save Template
                </button>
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
                Are you sure you want to delete this message template? This action cannot be undone and the template will be permanently removed.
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
