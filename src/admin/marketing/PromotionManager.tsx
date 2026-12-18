import React, { useState } from "react";
import { useApp } from "../../core/providers/AppContext";
import { 
  Sparkles, 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Copy,
  CheckCircle, 
  XCircle, 
  Calendar,
  Image as ImageIcon,
  Tag,
  Layers,
  ArrowUp,
  ArrowDown,
  LayoutGrid,
  Info,
  AlertTriangle,
  Loader2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Promotion } from "../../types";

export const PromotionManager: React.FC = () => {
  const { promotions, savePromotion, deletePromotion, duplicatePromotion, products, categories } = useApp();
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingPromotion, setEditingPromotion] = useState<Promotion | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  
  // Delete States
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleEdit = (promo: Promotion) => {
    setEditingPromotion(promo);
    setIsEditorOpen(true);
  };

  const handleDelete = async () => {
    if (!confirmDeleteId) return;
    setIsDeleting(true);
    try {
      await deletePromotion(confirmDeleteId);
      setConfirmDeleteId(null);
    } catch (err) {
      console.error("Delete error:", err);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCreate = () => {
    const newPromotion: Promotion = {
      id: `PRM-${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
      campaignName: "",
      bannerImage: "https://images.unsplash.com/photo-1601924994987-69e26d50dc26?auto=format&fit=crop&q=80&w=1200",
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      discountRules: {
        type: "flat_discount",
        value: 0
      },
      priority: 1,
      enabled: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    setEditingPromotion(newPromotion);
    setIsEditorOpen(true);
  };

  const filteredPromotions = promotions.filter(p => 
    p.campaignName.toLowerCase().includes(searchQuery.toLowerCase())
  ).sort((a, b) => b.priority - a.priority);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-serif tracking-widest text-luxury-black uppercase">Visual Promotions</h1>
          <p className="text-xs text-gray-500 tracking-wider mt-1">Campaign banners and storefront promotional logic</p>
        </div>
        <button
          onClick={handleCreate}
          className="flex items-center gap-2 bg-luxury-black text-white px-5 py-2.5 text-[11px] font-bold tracking-[0.2em] uppercase hover:bg-luxury-gold hover:text-luxury-black transition-all shadow-lg"
        >
          <Plus size={14} />
          Create Promotion Campaign
        </button>
      </div>

      {/* Info Alert */}
      <div className="bg-luxury-gold/10 border border-luxury-gold/30 p-4 flex gap-3 items-start">
        <Info className="text-luxury-gold shrink-0 mt-0.5" size={16} />
        <p className="text-[11px] text-luxury-black font-medium leading-relaxed uppercase tracking-wider">
          Promotions automatically display as Hero Banners or Grid Overlays on the storefront based on their active dates and priority. Higher priority (10+) campaigns override lower ones.
        </p>
      </div>

      {/* List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredPromotions.length === 0 ? (
          <div className="lg:col-span-2 bg-white border border-luxury-border p-12 text-center">
            <Sparkles size={40} className="text-gray-200 mx-auto mb-4" />
            <p className="text-xs tracking-widest uppercase text-gray-400">No active promotional campaigns</p>
          </div>
        ) : (
          filteredPromotions.map((promo) => (
            <motion.div 
              layout
              key={promo.id} 
              className="bg-white border border-luxury-border flex flex-col overflow-hidden group hover:border-luxury-gold/50 transition-all shadow-sm hover:shadow-md"
            >
              <div className="aspect-[21/9] relative overflow-hidden bg-gray-100">
                <img 
                  src={promo.bannerImage} 
                  alt={promo.campaignName} 
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                <div className="absolute bottom-0 left-0 p-4">
                  <h3 className="text-white font-serif tracking-widest uppercase text-sm">{promo.campaignName}</h3>
                  <div className="flex items-center gap-3 mt-1.5">
                    <span className={`text-[8px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full ${promo.enabled ? 'bg-luxury-gold text-luxury-black' : 'bg-gray-500 text-white'}`}>
                      {promo.enabled ? 'ACTIVE' : 'PAUSED'}
                    </span>
                    <span className="text-white/60 text-[9px] font-medium uppercase tracking-widest">Priority: {promo.priority}</span>
                  </div>
                </div>
              </div>

              <div className="p-4 flex items-center justify-between">
                <div className="flex gap-4">
                  <div className="flex flex-col">
                    <span className="text-[9px] text-gray-400 uppercase tracking-widest font-bold">Schedule</span>
                    <span className="text-[11px] font-medium text-gray-700">
                      {new Date(promo.startDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} - {new Date(promo.endDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                    </span>
                  </div>
                  <div className="flex flex-col border-l border-luxury-border pl-4">
                    <span className="text-[9px] text-gray-400 uppercase tracking-widest font-bold">Benefit</span>
                    <span className="text-[11px] font-bold text-luxury-gold uppercase tracking-tighter">
                      {promo.discountRules.type.replace(/_/g, ' ')} {promo.discountRules.value ? `: ${promo.discountRules.value}${promo.discountRules.type.includes('flat') ? ' ₹' : '%'}` : ''}
                    </span>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button 
                    onClick={() => handleEdit(promo)}
                    className="p-2 text-gray-400 hover:text-luxury-black hover:bg-luxury-gray-light rounded transition-all"
                    title="Edit"
                  >
                    <Edit2 size={14} />
                  </button>
                  <button 
                    onClick={() => duplicatePromotion(promo.id)}
                    className="p-2 text-gray-400 hover:text-luxury-black hover:bg-luxury-gray-light rounded transition-all"
                    title="Duplicate"
                  >
                    <Copy size={14} />
                  </button>
                  <button 
                    onClick={() => setConfirmDeleteId(promo.id)}
                    className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-all"
                    title="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Editor Overlay */}
      <AnimatePresence>
        {isEditorOpen && editingPromotion && (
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
              className="relative w-full max-w-4xl bg-white shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="p-6 border-b border-luxury-border flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-serif tracking-[0.2em] text-luxury-black uppercase">
                    {editingPromotion.campaignName ? "Modify Campaign" : "New Visual Campaign"}
                  </h2>
                  <p className="text-[10px] text-gray-500 tracking-widest uppercase mt-1">Design storefront promotional visuals</p>
                </div>
                <button
                  onClick={() => setIsEditorOpen(false)}
                  className="p-2 text-gray-400 hover:text-luxury-black transition-colors"
                >
                  <XCircle size={20} />
                </button>
              </div>

              <div className="flex-grow overflow-y-auto p-6 space-y-8 scrollbar-thin">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Left Column: Form */}
                  <div className="space-y-6">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Campaign Label</label>
                      <input
                        type="text"
                        value={editingPromotion.campaignName || ""}
                        onChange={(e) => setEditingPromotion({ ...editingPromotion, campaignName: e.target.value })}
                        placeholder="E.G. Summer Edit 2024"
                        className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none font-bold"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Start Date</label>
                        <input
                          type="date"
                          value={editingPromotion.startDate || ""}
                          onChange={(e) => setEditingPromotion({ ...editingPromotion, startDate: e.target.value })}
                          className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">End Date</label>
                        <input
                          type="date"
                          value={editingPromotion.endDate || ""}
                          onChange={(e) => setEditingPromotion({ ...editingPromotion, endDate: e.target.value })}
                          className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Banner Image URL</label>
                      <div className="relative">
                        <ImageIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
                        <input
                          type="text"
                          value={editingPromotion.bannerImage || ""}
                          onChange={(e) => setEditingPromotion({ ...editingPromotion, bannerImage: e.target.value })}
                          className="w-full pl-10 pr-4 py-2.5 bg-luxury-gray-light border-none text-[11px] focus:ring-1 focus:ring-luxury-gold outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Campaign Priority</label>
                        <input
                          type="number"
                          value={editingPromotion.priority ?? 1}
                          onChange={(e) => setEditingPromotion({ ...editingPromotion, priority: Number(e.target.value) })}
                          min="1"
                          max="100"
                          className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none font-bold"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Campaign Status</label>
                        <div className="flex items-center h-[42px] px-4 bg-luxury-gray-light rounded">
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input 
                              type="checkbox" 
                              checked={editingPromotion.enabled}
                              onChange={(e) => setEditingPromotion({ ...editingPromotion, enabled: e.target.checked })}
                              className="sr-only peer"
                            />
                            <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-luxury-gold"></div>
                            <span className="ms-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest">Active</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Rules & Targets */}
                  <div className="space-y-6">
                    <div className="space-y-4 p-5 border border-luxury-border bg-luxury-gray-light/20">
                      <h4 className="text-[10px] font-bold tracking-widest text-luxury-gold uppercase border-b border-luxury-border pb-2">Incentive Logic</h4>
                      <div className="space-y-3">
                        <div className="space-y-1.5">
                          <label className="text-[9px] font-bold tracking-widest text-gray-400 uppercase">Promotion Type</label>
                          <select
                            value={editingPromotion.discountRules.type || "flat_discount"}
                            onChange={(e) => setEditingPromotion({ 
                              ...editingPromotion, 
                              discountRules: { ...editingPromotion.discountRules, type: e.target.value as any } 
                            })}
                            className="w-full px-3 py-2 bg-white border border-luxury-border text-[11px] focus:ring-1 focus:ring-luxury-gold outline-none uppercase font-bold"
                          >
                            <option value="flat_discount">Flat Discount (Off Price)</option>
                            <option value="category_discount">Category Wide Discount</option>
                            <option value="buy_x_get_y">BOGOs / Buy X Get Y</option>
                            <option value="free_shipping">Tiered Free Shipping</option>
                          </select>
                        </div>
                        
                        {(editingPromotion.discountRules.type === "flat_discount" || editingPromotion.discountRules.type === "category_discount") && (
                          <div className="space-y-1.5">
                            <label className="text-[9px] font-bold tracking-widest text-gray-400 uppercase">Discount Value</label>
                            <input
                              type="number"
                              value={editingPromotion.discountRules.value || ""}
                              onChange={(e) => setEditingPromotion({ 
                                ...editingPromotion, 
                                discountRules: { ...editingPromotion.discountRules, value: Number(e.target.value) } 
                              })}
                              placeholder="E.G. 20"
                              className="w-full px-3 py-2 bg-white border border-luxury-border text-[11px] focus:ring-1 focus:ring-luxury-gold outline-none"
                            />
                          </div>
                        )}

                        {editingPromotion.discountRules.type === "buy_x_get_y" && (
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                              <label className="text-[9px] font-bold tracking-widest text-gray-400 uppercase">Buy Quantity</label>
                              <input
                                type="number"
                                value={editingPromotion.discountRules.buyQty || ""}
                                onChange={(e) => setEditingPromotion({ 
                                  ...editingPromotion, 
                                  discountRules: { ...editingPromotion.discountRules, buyQty: Number(e.target.value) } 
                                })}
                                className="w-full px-3 py-2 bg-white border border-luxury-border text-[11px] focus:ring-1 focus:ring-luxury-gold outline-none"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="text-[9px] font-bold tracking-widest text-gray-400 uppercase">Get Quantity</label>
                              <input
                                type="number"
                                value={editingPromotion.discountRules.getQty || ""}
                                onChange={(e) => setEditingPromotion({ 
                                  ...editingPromotion, 
                                  discountRules: { ...editingPromotion.discountRules, getQty: Number(e.target.value) } 
                                })}
                                className="w-full px-3 py-2 bg-white border border-luxury-border text-[11px] focus:ring-1 focus:ring-luxury-gold outline-none"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Target Collections</label>
                        <span className="text-[9px] text-gray-400 italic">Leave empty for site-wide</span>
                      </div>
                      <div className="grid grid-cols-2 gap-3 max-h-[160px] overflow-y-auto pr-2 scrollbar-thin">
                        {categories.map(cat => (
                          <label key={cat.id} className="flex items-center gap-2 p-2 bg-luxury-gray-light cursor-pointer hover:bg-luxury-gold/10 transition-colors">
                            <input
                              type="checkbox"
                              checked={editingPromotion.targetCategories?.includes(cat.id)}
                              onChange={(e) => {
                                const current = editingPromotion.targetCategories || [];
                                const next = e.target.checked ? [...current, cat.id] : current.filter(id => id !== cat.id);
                                setEditingPromotion({ ...editingPromotion, targetCategories: next });
                              }}
                              className="accent-luxury-gold"
                            />
                            <span className="text-[10px] text-gray-600 font-bold uppercase truncate">{cat.name}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Preview Card */}
                <div className="space-y-3">
                  <h4 className="text-[10px] font-bold tracking-widest text-gray-400 uppercase">Storefront Live Preview</h4>
                  <div className="w-full h-48 relative overflow-hidden rounded border border-luxury-border bg-luxury-black">
                    <img src={editingPromotion.bannerImage} className="w-full h-full object-cover opacity-60" alt="Preview" />
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 space-y-3">
                      <h5 className="text-white font-serif text-2xl tracking-[0.2em] uppercase italic drop-shadow-lg">{editingPromotion.campaignName || "CAMPAIGN TITLE"}</h5>
                      <div className="h-[1px] w-12 bg-luxury-gold"></div>
                      <p className="text-luxury-gold text-[10px] tracking-[0.3em] font-bold uppercase shadow-sm">
                        {editingPromotion.discountRules.type.replace(/_/g, ' ')} {editingPromotion.discountRules.value ? `: ${editingPromotion.discountRules.value}${editingPromotion.discountRules.type.includes('flat') ? ' ₹' : '%'}` : ''}
                      </p>
                      <button className="px-6 py-1.5 border border-white text-white text-[9px] font-bold tracking-widest uppercase hover:bg-white hover:text-black transition-all">
                        DISCOVER EDIT
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-6 border-t border-luxury-border bg-luxury-gray-light/50 flex items-center justify-end gap-4">
                <button
                  onClick={() => setIsEditorOpen(false)}
                  className="px-6 py-2.5 text-[11px] font-bold tracking-[0.2em] uppercase text-gray-500 hover:text-luxury-black transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    await savePromotion(editingPromotion);
                    setIsEditorOpen(false);
                  }}
                  className="bg-luxury-black text-white px-8 py-2.5 text-[11px] font-bold tracking-[0.2em] uppercase hover:bg-luxury-gold hover:text-luxury-black transition-all shadow-xl"
                >
                  Publish Campaign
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
                Are you sure you want to delete this item? This action cannot be undone and the promotional campaign will be permanently removed.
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
