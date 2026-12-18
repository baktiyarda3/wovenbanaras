import React, { useState, useMemo } from "react";
import { Copy, Trash2, Edit3, Eye, Play, Plus, Search, Filter, CheckCircle2, XCircle, Clock, Send, Mail, AlertCircle, ChevronRight, MoreVertical, RefreshCw } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useApp } from "../../../core/providers/AppContext";
import { NotificationTemplate } from "../../../types";
import { AutomationHeader, VariableBadge, TEMPLATE_VARIABLES, EMAIL_EVENTS } from "./AutomationBase";

export const EmailAutomationManager: React.FC = () => {
  const { emailTemplates, saveTemplate, deleteTemplate, duplicateTemplate } = useApp();
  const [searchQuery, setSearchQuery] = useState("");
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<Partial<NotificationTemplate> | null>(null);
  const [isTestModalOpen, setIsTestModalOpen] = useState(false);
  const [testEmail, setTestEmail] = useState("");
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewData, setPreviewData] = useState<NotificationTemplate | null>(null);

  const filteredTemplates = useMemo(() => {
    return emailTemplates.filter(t => 
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      t.event.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [emailTemplates, searchQuery]);

  const handleSave = async () => {
    if (!editingTemplate?.name || !editingTemplate?.content || !editingTemplate?.event) {
      alert("Please fill in all required fields (Name, Event, Content).");
      return;
    }

    // Duplicate name check
    const isDuplicateName = emailTemplates.some(t => t.name.toLowerCase() === editingTemplate.name?.toLowerCase() && t.id !== editingTemplate.id);
    if (isDuplicateName) {
      alert("A template with this name already exists. Please use a unique name.");
      return;
    }

    const template: NotificationTemplate = {
      id: editingTemplate.id || `ETM-${Date.now()}`,
      name: editingTemplate.name,
      event: editingTemplate.event,
      subject: editingTemplate.subject || "",
      content: editingTemplate.content,
      channel: "email",
      enabled: editingTemplate.enabled ?? true,
      variables: editingTemplate.variables || [],
      createdAt: editingTemplate.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await saveTemplate(template);
    setIsEditorOpen(false);
    setEditingTemplate(null);
  };

  const handleSendTest = async () => {
    if (!testEmail || !testEmail.includes("@")) {
      alert("Please enter a valid email address.");
      return;
    }
    setIsSendingTest(true);
    // Simulate sending progress
    setTimeout(() => {
      setIsSendingTest(false);
      setIsTestModalOpen(false);
      setTestEmail("");
      alert(`Test email successfully queued for ${testEmail}`);
    }, 1500);
  };

  const handleDuplicate = async (id: string) => {
    if (window.confirm("Duplicate this template?")) {
      await duplicateTemplate(id, "email");
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this template? This cannot be undone.")) {
      await deleteTemplate(id, "email");
    }
  };

  const insertVariable = (variable: string) => {
    if (!editingTemplate) return;
    const content = (editingTemplate.content || "") + ` {{${variable}}} `;
    setEditingTemplate({ ...editingTemplate, content });
  };

  return (
    <div className="min-h-full bg-luxury-gray-light/30">
      <AutomationHeader
        title="Email Automation"
        subtitle="Transactional & Marketing Email Orchestration"
        channel="email"
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onAdd={() => {
          setEditingTemplate({
            name: "",
            event: EMAIL_EVENTS[0],
            subject: "",
            content: "",
            enabled: true,
            variables: []
          });
          setIsEditorOpen(true);
        }}
      />

      <div className="p-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTemplates.map((template) => (
            <motion.div
              key={template.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white border border-gray-100 group hover:border-luxury-gold/30 transition-all duration-300"
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className={`px-2 py-0.5 rounded-full text-[8px] font-bold tracking-[0.2em] uppercase ${
                    template.enabled ? "bg-green-50 text-green-600" : "bg-gray-100 text-gray-500"
                  }`}>
                    {template.enabled ? "Active" : "Disabled"}
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => {
                        setPreviewData(template);
                        setIsTestModalOpen(true);
                      }}
                      className="p-1.5 hover:bg-luxury-gray-light text-gray-400 hover:text-luxury-black transition-colors"
                      title="Send Test"
                    >
                      <Send size={14} />
                    </button>
                    <button 
                      onClick={() => {
                        setPreviewData(template);
                        setIsPreviewOpen(true);
                      }}
                      className="p-1.5 hover:bg-luxury-gray-light text-gray-400 hover:text-luxury-black transition-colors"
                    >
                      <Eye size={14} />
                    </button>
                    <button 
                      onClick={() => {
                        setEditingTemplate(template);
                        setIsEditorOpen(true);
                      }}
                      className="p-1.5 hover:bg-luxury-gray-light text-gray-400 hover:text-luxury-black transition-colors"
                    >
                      <Edit3 size={14} />
                    </button>
                    <button 
                      onClick={() => handleDuplicate(template.id)}
                      className="p-1.5 hover:bg-luxury-gray-light text-gray-400 hover:text-luxury-black transition-colors"
                    >
                      <Copy size={14} />
                    </button>
                    <button 
                      onClick={() => handleDelete(template.id)}
                      className="p-1.5 hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <h3 className="text-sm font-serif tracking-widest text-luxury-black mb-1 uppercase line-clamp-1">{template.name}</h3>
                <p className="text-[10px] text-luxury-gold font-bold tracking-widest uppercase mb-4">{template.event}</p>
                
                <div className="space-y-3 pt-4 border-t border-gray-50">
                  <div className="flex items-center justify-between text-[10px] tracking-widest uppercase text-gray-400">
                    <span>Variables Used</span>
                    <span className="font-bold text-luxury-black">{template.variables?.length || 0}</span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] tracking-widest uppercase text-gray-400">
                    <span>Last Updated</span>
                    <span className="font-bold text-luxury-black">{new Date(template.updatedAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
              
              <button
                onClick={() => {
                  setEditingTemplate(template);
                  setIsEditorOpen(true);
                }}
                className="w-full py-3 bg-luxury-gray-light/50 hover:bg-luxury-black hover:text-white transition-all text-[9px] font-bold tracking-[0.3em] uppercase border-t border-gray-50"
              >
                Refine Template
              </button>
            </motion.div>
          ))}

          {filteredTemplates.length === 0 && (
            <div className="col-span-full py-20 flex flex-col items-center justify-center text-center">
              <Mail className="text-gray-200 mb-4" size={48} />
              <p className="text-[11px] text-gray-400 tracking-[0.3em] uppercase">No email templates established</p>
              <button 
                onClick={() => setIsEditorOpen(true)}
                className="mt-4 text-[10px] text-luxury-gold font-bold tracking-widest uppercase hover:underline"
              >
                Configure First Template
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Editor Modal */}
      <AnimatePresence>
        {isEditorOpen && editingTemplate && (
          <div className="fixed inset-0 z-50 flex items-center justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsEditorOpen(false)}
              className="absolute inset-0 bg-luxury-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="relative w-full max-w-2xl h-full bg-white shadow-2xl flex flex-col"
            >
              <div className="p-8 border-b border-gray-100 flex items-center justify-between bg-luxury-black text-white">
                <div>
                  <h2 className="text-lg font-serif tracking-[0.2em] uppercase">
                    {editingTemplate.id ? "Refine Email Template" : "New Email Template"}
                  </h2>
                  <p className="text-[9px] text-luxury-gold tracking-widest uppercase mt-1">Configure Transactional Trigger</p>
                </div>
                <button onClick={() => setIsEditorOpen(false)} className="p-2 hover:bg-white/10 transition-colors">
                  <XCircle size={20} />
                </button>
              </div>

              <div className="flex-grow overflow-y-auto p-8 space-y-8 scrollbar-thin scrollbar-thumb-luxury-gold">
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Template Name*</label>
                    <input
                      type="text"
                      value={editingTemplate.name || ""}
                      onChange={(e) => setEditingTemplate({ ...editingTemplate, name: e.target.value })}
                      placeholder="E.G. WELCOME JOURNEY"
                      className="w-full px-4 py-3 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none font-bold"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Trigger Event*</label>
                    <select
                      value={editingTemplate.event || ""}
                      onChange={(e) => setEditingTemplate({ ...editingTemplate, event: e.target.value })}
                      className="w-full px-4 py-3 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none font-bold uppercase"
                    >
                      {EMAIL_EVENTS.map(ev => (
                        <option key={ev} value={ev}>{ev}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Email Subject Line*</label>
                  <input
                    type="text"
                    value={editingTemplate.subject || ""}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, subject: e.target.value })}
                    placeholder="E.G. WELCOME TO THE ATELIER"
                    className="w-full px-4 py-3 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none"
                  />
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Email Body (Markdown/HTML Supported)</label>
                    <div className="flex flex-wrap gap-2">
                      {TEMPLATE_VARIABLES.map(v => (
                        <VariableBadge key={v} name={v} onSelect={insertVariable} />
                      ))}
                    </div>
                  </div>
                  <textarea
                    value={editingTemplate.content || ""}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, content: e.target.value })}
                    rows={12}
                    placeholder="Craft your message here... Use badges above to insert dynamic data."
                    className="w-full px-6 py-6 bg-luxury-gray-light border-none text-[13px] leading-relaxed focus:ring-1 focus:ring-luxury-gold outline-none min-h-[300px]"
                  />
                </div>

                <div className="flex items-center gap-3 p-4 bg-blue-50/50 border border-blue-100 text-blue-800">
                  <AlertCircle size={16} className="shrink-0" />
                  <p className="text-[10px] font-medium leading-relaxed uppercase tracking-wider">
                    All templates are automatically wrapped in the global Woven Banaras luxury brand header and footer.
                  </p>
                </div>
              </div>

              <div className="p-8 border-t border-gray-100 bg-gray-50 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="sr-only peer" 
                      checked={editingTemplate.enabled}
                      onChange={(e) => setEditingTemplate({ ...editingTemplate, enabled: e.target.checked })}
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-luxury-gold"></div>
                    <span className="ml-3 text-[10px] font-bold tracking-widest uppercase text-gray-500">Enable Template</span>
                  </label>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setIsEditorOpen(false)}
                    className="px-6 py-3 text-[10px] font-bold tracking-widest uppercase text-gray-500 hover:text-luxury-black transition-colors"
                  >
                    Discard Changes
                  </button>
                  <button
                    onClick={handleSave}
                    className="bg-luxury-black text-white px-10 py-3 text-[10px] font-bold tracking-[0.2em] uppercase hover:bg-luxury-gold hover:text-luxury-black transition-all"
                  >
                    Finalize & Deploy
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Preview Modal */}
      <AnimatePresence>
        {isPreviewOpen && previewData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsPreviewOpen(false)}
              className="absolute inset-0 bg-luxury-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-4xl max-h-[90vh] bg-white shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <h2 className="text-sm font-serif tracking-[0.2em] uppercase text-luxury-black">Email Preview: {previewData.name}</h2>
                <button onClick={() => setIsPreviewOpen(false)} className="text-gray-400 hover:text-luxury-black">
                  <XCircle size={20} />
                </button>
              </div>
              <div className="flex-grow overflow-y-auto p-12 bg-gray-50">
                <div className="max-w-2xl mx-auto bg-white shadow-sm border border-gray-100 overflow-hidden">
                  <div className="p-8 bg-luxury-black text-center">
                    <h1 className="text-xl font-serif tracking-[0.4em] text-white uppercase italic">WOVEN BANARAS</h1>
                  </div>
                  <div className="p-12 space-y-6 text-gray-800 font-sans leading-relaxed">
                    <p className="font-bold text-sm">Subject: {previewData.subject}</p>
                    <div className="h-[1px] bg-gray-100 my-4"></div>
                    <div className="whitespace-pre-wrap text-sm">
                      {previewData.content.replace(/\{\{(.*?)\}\}/g, (match, p1) => `[${p1.toUpperCase()}]`)}
                    </div>
                  </div>
                  <div className="p-8 bg-luxury-gray-light/30 text-center border-t border-gray-100">
                    <p className="text-[10px] tracking-[0.3em] text-gray-400 uppercase">THE FINEST BANARASI ATELIER</p>
                    <p className="text-[8px] tracking-[0.2em] text-gray-400 uppercase mt-2">© 2026 WOVEN BANARAS. ALL RIGHTS RESERVED.</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Test Email Modal */}
      <AnimatePresence>
        {isTestModalOpen && previewData && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsTestModalOpen(false)}
              className="absolute inset-0 bg-luxury-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-md bg-white p-8 shadow-2xl space-y-6"
            >
              <div>
                <h3 className="text-lg font-serif tracking-widest uppercase">Send Test Email</h3>
                <p className="text-[10px] text-gray-500 tracking-widest uppercase mt-1">Verify template dispatch for {previewData.name}</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Recipient Email</label>
                <input
                  type="email"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="admin@wovenbanaras.com"
                  className="w-full px-4 py-3 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none"
                />
              </div>

              <div className="flex items-center gap-3 pt-4">
                <button
                  onClick={() => setIsTestModalOpen(false)}
                  className="flex-grow py-3 text-[10px] font-bold tracking-widest uppercase text-gray-500 hover:text-luxury-black transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSendTest}
                  disabled={isSendingTest}
                  className="flex-grow bg-luxury-black text-white py-3 text-[10px] font-bold tracking-widest uppercase hover:bg-luxury-gold hover:text-luxury-black transition-all flex items-center justify-center gap-2"
                >
                  {isSendingTest ? (
                    <>
                      <RefreshCw size={14} className="animate-spin" />
                      <span>Dispatching...</span>
                    </>
                  ) : (
                    <>
                      <Send size={14} />
                      <span>Send Now</span>
                    </>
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
