import React, { useState, useMemo } from "react";
import { Copy, Trash2, Edit3, Eye, Play, Plus, Search, Filter, CheckCircle2, XCircle, Clock, Send, MessageSquare, AlertCircle, ChevronRight, MoreVertical, RefreshCw } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useApp } from "../../../core/providers/AppContext";
import { NotificationTemplate } from "../../../types";
import { AutomationHeader, VariableBadge, TEMPLATE_VARIABLES, SMS_WHATSAPP_EVENTS } from "./AutomationBase";

export const WhatsAppAutomationManager: React.FC = () => {
  const { whatsappTemplates, saveTemplate, deleteTemplate, duplicateTemplate } = useApp();
  const [searchQuery, setSearchQuery] = useState("");
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<Partial<NotificationTemplate> | null>(null);
  const [isTestModalOpen, setIsTestModalOpen] = useState(false);
  const [testPhone, setTestPhone] = useState("");
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [previewData, setPreviewData] = useState<NotificationTemplate | null>(null);

  const filteredTemplates = useMemo(() => {
    return whatsappTemplates.filter(t => 
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      t.event.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [whatsappTemplates, searchQuery]);

  const handleSave = async () => {
    if (!editingTemplate?.name || !editingTemplate?.content || !editingTemplate?.event) {
      alert("Please fill in all required fields (Name, Event, Content).");
      return;
    }

    // Duplicate name check
    const isDuplicateName = whatsappTemplates.some(t => t.name.toLowerCase() === editingTemplate.name?.toLowerCase() && t.id !== editingTemplate.id);
    if (isDuplicateName) {
      alert("A template with this name already exists. Please use a unique name.");
      return;
    }

    const template: NotificationTemplate = {
      id: editingTemplate.id || `WTM-${Date.now()}`,
      name: editingTemplate.name,
      event: editingTemplate.event,
      content: editingTemplate.content,
      channel: "whatsapp",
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
    if (!testPhone || testPhone.length < 10) {
      alert("Please enter a valid phone number.");
      return;
    }
    setIsSendingTest(true);
    setTimeout(() => {
      setIsSendingTest(false);
      setIsTestModalOpen(false);
      setTestPhone("");
      alert(`Test WhatsApp message successfully queued for ${testPhone}`);
    }, 1500);
  };

  const insertVariable = (variable: string) => {
    if (!editingTemplate) return;
    const content = (editingTemplate.content || "") + ` {{${variable}}} `;
    setEditingTemplate({ ...editingTemplate, content });
  };

  return (
    <div className="min-h-full bg-luxury-gray-light/30">
      <AutomationHeader
        title="WhatsApp Automation"
        subtitle="Conversational Customer Engagement"
        channel="whatsapp"
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onAdd={() => {
          setEditingTemplate({
            name: "",
            event: SMS_WHATSAPP_EVENTS[0],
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
                        setEditingTemplate(template);
                        setIsEditorOpen(true);
                      }}
                      className="p-1.5 hover:bg-luxury-gray-light text-gray-400 hover:text-luxury-black transition-colors"
                    >
                      <Edit3 size={14} />
                    </button>
                    <button 
                      onClick={() => duplicateTemplate(template.id, "whatsapp")}
                      className="p-1.5 hover:bg-luxury-gray-light text-gray-400 hover:text-luxury-black transition-colors"
                    >
                      <Copy size={14} />
                    </button>
                    <button 
                      onClick={() => deleteTemplate(template.id, "whatsapp")}
                      className="p-1.5 hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <h3 className="text-sm font-serif tracking-widest text-luxury-black mb-1 uppercase line-clamp-1">{template.name}</h3>
                <p className="text-[10px] text-luxury-gold font-bold tracking-widest uppercase mb-4">{template.event}</p>
                
                <div className="p-4 bg-[#E7FCE3] border border-[#25D366]/20 rounded-lg text-[12px] font-sans text-gray-700 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-1 opacity-10">
                    <MessageSquare size={40} className="text-[#25D366]" />
                  </div>
                  <p className="relative z-10 whitespace-pre-wrap leading-relaxed">{template.content}</p>
                </div>

                <div className="mt-4 flex items-center justify-between text-[10px] tracking-widest uppercase text-gray-400">
                  <span>Formatting Support</span>
                  <span className="font-bold text-[#25D366]">Rich Text</span>
                </div>
              </div>
              
              <button
                onClick={() => {
                  setEditingTemplate(template);
                  setIsEditorOpen(true);
                }}
                className="w-full py-3 bg-luxury-gray-light/50 hover:bg-luxury-black hover:text-white transition-all text-[9px] font-bold tracking-[0.3em] uppercase border-t border-gray-50"
              >
                Modify WhatsApp Message
              </button>
            </motion.div>
          ))}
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
              className="relative w-full max-w-lg h-full bg-white shadow-2xl flex flex-col"
            >
              <div className="p-8 border-b border-gray-100 flex items-center justify-between bg-[#25D366] text-white">
                <div>
                  <h2 className="text-lg font-serif tracking-[0.2em] uppercase">
                    {editingTemplate.id ? "Refine WhatsApp Template" : "New WhatsApp Template"}
                  </h2>
                  <p className="text-[9px] text-white/80 tracking-widest uppercase mt-1">Official WhatsApp Business API Format</p>
                </div>
                <button onClick={() => setIsEditorOpen(false)} className="p-2 hover:bg-black/10 transition-colors">
                  <XCircle size={20} />
                </button>
              </div>

              <div className="flex-grow overflow-y-auto p-8 space-y-8">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Template Label*</label>
                  <input
                    type="text"
                    value={editingTemplate.name || ""}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, name: e.target.value })}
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
                    {SMS_WHATSAPP_EVENTS.map(ev => (
                      <option key={ev} value={ev}>{ev}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Message Content*</label>
                    <span className="text-[9px] font-bold text-[#25D366] uppercase">WhatsApp Business Standard</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {TEMPLATE_VARIABLES.map(v => (
                      <VariableBadge key={v} name={v} onSelect={insertVariable} />
                    ))}
                  </div>
                  <textarea
                    value={editingTemplate.content || ""}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, content: e.target.value })}
                    rows={10}
                    className="w-full px-4 py-4 bg-luxury-gray-light border-none text-[13px] leading-relaxed focus:ring-1 focus:ring-luxury-gold outline-none"
                  />
                  <p className="text-[9px] text-gray-400 tracking-wider uppercase leading-relaxed">
                    Note: For official WhatsApp templates, use *text* for bold and _text_ for italics.
                  </p>
                </div>
              </div>

              <div className="p-8 border-t border-gray-100 bg-gray-50 flex items-center justify-between">
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    className="sr-only peer" 
                    checked={editingTemplate.enabled}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, enabled: e.target.checked })}
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#25D366]"></div>
                  <span className="ml-3 text-[10px] font-bold tracking-widest uppercase text-gray-500">Status Active</span>
                </label>
                <div className="flex items-center gap-3">
                  <button
                    onClick={handleSave}
                    className="bg-luxury-black text-white px-10 py-3 text-[10px] font-bold tracking-[0.2em] uppercase hover:bg-luxury-gold hover:text-luxury-black transition-all"
                  >
                    Authorize Template
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Test WhatsApp Modal */}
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
                <h3 className="text-lg font-serif tracking-widest uppercase">Send Test WhatsApp</h3>
                <p className="text-[10px] text-gray-500 tracking-widest uppercase mt-1">Verify template dispatch for {previewData.name}</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Recipient WhatsApp Phone</label>
                <input
                  type="tel"
                  value={testPhone}
                  onChange={(e) => setTestPhone(e.target.value)}
                  placeholder="+91 98765 43210"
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
                  className="flex-grow bg-[#25D366] text-white py-3 text-[10px] font-bold tracking-widest uppercase hover:bg-black transition-all flex items-center justify-center gap-2 border-none"
                >
                  {isSendingTest ? (
                    <>
                      <RefreshCw size={14} className="animate-spin" />
                      <span>Dispatching...</span>
                    </>
                  ) : (
                    <>
                      <Send size={14} />
                      <span>Send via WhatsApp</span>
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
