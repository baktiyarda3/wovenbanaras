import React, { useState } from "react";
import { useApp } from "../../core/providers/AppContext";
import { 
  CreditCard, 
  Plus, 
  Search, 
  Filter, 
  MoreVertical, 
  Edit2, 
  Trash2, 
  CheckCircle, 
  XCircle, 
  Calendar,
  CircleDollarSign,
  Gift,
  Mail,
  User,
  History,
  Copy,
  ChevronDown,
  AlertTriangle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { GiftCard } from "../../types";

export const GiftCardManager: React.FC = () => {
  const { giftCards, customerGiftCards, saveGiftCard, deleteGiftCard, addNotification, storeSettingsFeatures } = useApp();
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<GiftCard | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [activeTab, setActiveTab] = useState<"inventory" | "transactions">("inventory");
  const [isSaving, setIsSaving] = useState(false);

  const handleEdit = (card: GiftCard) => {
    setEditingCard({ ...card });
    setIsEditorOpen(true);
  };

  const generateUniqueCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = 'WB-';
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  const handleCreate = () => {
    const newCard: GiftCard = {
      id: `GFT-${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
      title: "",
      code: generateUniqueCode(),
      description: "",
      amount: 0,
      currency: "INR",
      status: "active",
      expiryDate: "",
      usageLimit: 1,
      usedCount: 0,
      createdAt: "",
      updatedAt: ""
    };
    setEditingCard(newCard);
    setIsEditorOpen(true);
  };

  const handleSave = async () => {
    if (!editingCard) return;

    // Validation
    if (!editingCard.title.trim() || !editingCard.code.trim() || editingCard.amount <= 0 || !editingCard.status) {
      addNotification("Validation Error", "Title, Code, Amount (>0), and Status are required.", "system");
      return;
    }

    try {
      setIsSaving(true);
      await saveGiftCard(editingCard);
      setIsEditorOpen(false);
    } catch (err) {
      // Notification handled in AppContext
    } finally {
      setIsSaving(false);
    }
  };

  const filteredCards = giftCards.filter(c => {
    const matchesSearch = c.code.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          c.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="p-6 space-y-6">
      {!storeSettingsFeatures.isGiftCardsEnabled && (
        <div className="bg-amber-50 border border-amber-200 p-4 rounded flex items-center gap-3 text-amber-800 shadow-sm">
          <AlertTriangle size={18} className="shrink-0" />
          <div className="text-[10px] lg:text-xs tracking-wider uppercase font-bold">
            Gift Card feature is currently disabled. 
            <span className="font-normal normal-case ml-2 opacity-80 italic">(Customers cannot view or redeem gift cards at this time.)</span>
          </div>
        </div>
      )}
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-serif tracking-widest text-luxury-black uppercase">Gift Card Vault</h1>
          <p className="text-xs text-gray-500 tracking-wider mt-1">Issue and manage digital gift assets</p>
        </div>
        <button
          onClick={handleCreate}
          className="flex items-center gap-2 bg-luxury-black text-white px-5 py-2.5 text-[11px] font-bold tracking-[0.2em] uppercase hover:bg-luxury-gold hover:text-luxury-black transition-all shadow-lg"
        >
          <Plus size={14} />
          Create Gift Card
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Active Cards", value: giftCards.filter(c => c.status === "active").length, icon: <CheckCircle className="text-green-500" size={18} /> },
          { label: "Total Liability", value: `₹${giftCards.reduce((acc, curr) => acc + (curr.amount - (curr.usedCount > 0 ? curr.amount : 0)), 0).toLocaleString()}`, icon: <CircleDollarSign className="text-luxury-gold" size={18} /> },
          { label: "Redeemed", value: giftCards.filter(c => c.status === "redeemed").length, icon: <Gift className="text-blue-500" size={18} /> },
          { label: "Expired", value: giftCards.filter(c => c.status === "expired").length, icon: <XCircle className="text-red-500" size={18} /> },
        ].map((stat, i) => (
          <div key={i} className="bg-white p-4 border border-luxury-border flex items-center justify-between shadow-sm">
            <div>
              <p className="text-[10px] text-gray-400 tracking-widest uppercase font-bold">{stat.label}</p>
              <p className="text-xl font-serif text-luxury-black mt-1">{stat.value}</p>
            </div>
            {stat.icon}
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-luxury-border gap-8">
        <button
          onClick={() => setActiveTab("inventory")}
          className={`pb-4 text-[10px] font-bold tracking-[0.3em] uppercase transition-all relative ${
            activeTab === "inventory" ? "text-luxury-black" : "text-gray-400 hover:text-gray-600"
          }`}
        >
          Cards Inventory
          {activeTab === "inventory" && (
            <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-[2px] bg-luxury-gold" />
          )}
        </button>
        <button
          onClick={() => setActiveTab("transactions")}
          className={`pb-4 text-[10px] font-bold tracking-[0.3em] uppercase transition-all relative ${
            activeTab === "transactions" ? "text-luxury-black" : "text-gray-400 hover:text-gray-600"
          }`}
        >
          Transaction History
          {activeTab === "transactions" && (
            <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-[2px] bg-luxury-gold" />
          )}
        </button>
      </div>

      {activeTab === "inventory" ? (
        <>
          {/* Filters & Search */}
          <div className="bg-white p-4 border border-luxury-border flex flex-col md:flex-row gap-4 items-center">
            <div className="relative flex-grow w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text"
                placeholder="Search by card code or title..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none"
              />
            </div>
            <div className="flex gap-2 w-full md:w-auto">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-luxury-gray-light border-none text-[12px] py-2 px-4 focus:ring-1 focus:ring-luxury-gold outline-none cursor-pointer uppercase tracking-wider font-bold text-gray-600"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="redeemed">Redeemed</option>
                <option value="expired">Expired</option>
                <option value="disabled">Disabled</option>
              </select>
            </div>
          </div>

          {/* Cards List */}
          <div className="bg-white border border-luxury-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-luxury-gray-light border-b border-luxury-border">
                    <th className="px-6 py-4 text-[10px] font-bold tracking-[0.2em] text-gray-500 uppercase">Card Identity</th>
                    <th className="px-6 py-4 text-[10px] font-bold tracking-[0.2em] text-gray-500 uppercase">Amount (₹)</th>
                    <th className="px-6 py-4 text-[10px] font-bold tracking-[0.2em] text-gray-500 uppercase">Usage</th>
                    <th className="px-6 py-4 text-[10px] font-bold tracking-[0.2em] text-gray-500 uppercase">Expiry</th>
                    <th className="px-6 py-4 text-[10px] font-bold tracking-[0.2em] text-gray-500 uppercase">Status</th>
                    <th className="px-6 py-4 text-[10px] font-bold tracking-[0.2em] text-gray-500 uppercase text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-luxury-border">
                  {filteredCards.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center">
                        <div className="flex flex-col items-center gap-3 text-gray-400">
                          <CreditCard size={40} className="opacity-20" />
                          <p className="text-xs tracking-widest uppercase">No gift cards matching your criteria</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredCards.map((card) => (
                      <tr key={card.id} className="hover:bg-luxury-gray-light/30 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="text-[12px] font-bold font-mono text-luxury-black tracking-widest">{card.code}</span>
                            <span className="text-[9px] text-gray-400 uppercase mt-0.5 tracking-tighter">{card.title}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="text-[13px] font-bold">₹{card.amount.toLocaleString()}</span>
                            <span className="text-[9px] text-gray-400 uppercase tracking-tighter">{card.currency}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col text-[11px] text-gray-600 gap-0.5">
                            <span className="font-medium">{card.usedCount} / {card.usageLimit} Used</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5 text-[11px] text-gray-600">
                            <Calendar size={12} className="text-gray-400" />
                            <span>{card.expiryDate ? new Date(card.expiryDate).toLocaleDateString() : "Never"}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider rounded-full ${
                            card.status === "active" ? "bg-green-100 text-green-700" :
                            card.status === "redeemed" ? "bg-blue-100 text-blue-700" :
                            card.status === "expired" ? "bg-red-100 text-red-700" :
                            "bg-gray-100 text-gray-700"
                          }`}>
                            {card.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button 
                              onClick={() => handleEdit(card)}
                              className="p-2 text-gray-500 hover:text-luxury-black hover:bg-gray-100 rounded transition-all"
                              title="Edit / View Details"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button 
                              onClick={() => {
                                if(window.confirm("Permanently delete this gift card?")) deleteGiftCard(card.id);
                              }}
                              className="p-2 text-gray-500 hover:text-red-500 hover:bg-red-50 rounded transition-all"
                              title="Delete"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <div className="bg-white border border-luxury-border">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-luxury-gray-light border-b border-luxury-border">
                  <th className="px-6 py-4 text-[10px] font-bold tracking-[0.2em] text-gray-500 uppercase">Redemption Date</th>
                  <th className="px-6 py-4 text-[10px] font-bold tracking-[0.2em] text-gray-500 uppercase">Customer ID</th>
                  <th className="px-6 py-4 text-[10px] font-bold tracking-[0.2em] text-gray-500 uppercase">Gift Card Code</th>
                  <th className="px-6 py-4 text-[10px] font-bold tracking-[0.2em] text-gray-500 uppercase">Original Amount</th>
                  <th className="px-6 py-4 text-[10px] font-bold tracking-[0.2em] text-gray-500 uppercase">Remaining</th>
                  <th className="px-6 py-4 text-[10px] font-bold tracking-[0.2em] text-gray-500 uppercase">Usage Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-luxury-border">
                {customerGiftCards.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center gap-3 text-gray-400">
                        <History size={40} className="opacity-20" />
                        <p className="text-xs tracking-widest uppercase">No redemption activity recorded yet</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  [...customerGiftCards].sort((a, b) => new Date(b.redeemedAt).getTime() - new Date(a.redeemedAt).getTime()).map((redeemed) => (
                    <tr key={redeemed.id} className="hover:bg-luxury-gray-light/30 transition-colors">
                      <td className="px-6 py-4 text-[11px] font-mono text-gray-600">
                        {new Date(redeemed.redeemedAt).toLocaleString()}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <User size={12} className="text-gray-400" />
                          <span className="text-[11px] font-mono truncate max-w-[120px]">{redeemed.userId}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-[11px] font-bold font-mono text-luxury-black tracking-widest">
                        {redeemed.code}
                      </td>
                      <td className="px-6 py-4 text-[11px] font-bold">
                        ₹{redeemed.originalAmount.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 text-[11px] font-bold text-luxury-gold">
                        ₹{redeemed.remainingBalance.toLocaleString()}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider rounded-full ${
                          redeemed.status === "active" ? "bg-green-100 text-green-700" :
                          redeemed.status === "used" ? "bg-gray-100 text-gray-700" :
                          "bg-red-100 text-red-700"
                        }`}>
                          {redeemed.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Editor Overlay */}
      <AnimatePresence>
        {isEditorOpen && editingCard && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !isSaving && setIsEditorOpen(false)}
              className="absolute inset-0 bg-luxury-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-white shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="p-6 border-b border-luxury-border flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-serif tracking-[0.2em] text-luxury-black uppercase">
                    {giftCards.find(g => g.id === editingCard.id) ? "Edit Gift Card" : "Issue New Gift Card"}
                  </h2>
                  <p className="text-[10px] text-gray-500 tracking-widest uppercase mt-1">Configure digital gift card parameters</p>
                </div>
                <button
                  onClick={() => setIsEditorOpen(false)}
                  disabled={isSaving}
                  className="p-2 text-gray-400 hover:text-luxury-black transition-colors disabled:opacity-50"
                >
                  <XCircle size={20} />
                </button>
              </div>

              <div className="p-6 space-y-8 max-h-[70vh] overflow-y-auto scrollbar-thin">
                {/* Visual Preview */}
                <div className="bg-luxury-black p-8 rounded-xl relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-6">
                    <Gift className="text-luxury-gold/20" size={60} />
                  </div>
                  <div className="relative z-10 space-y-8">
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <span className="text-[10px] text-luxury-gold tracking-[0.3em] font-bold uppercase">Woven Banaras</span>
                        <h4 className="text-white text-xs tracking-widest uppercase font-serif">{editingCard.title || "Gift Card"}</h4>
                      </div>
                      <span className="text-luxury-gold font-serif text-2xl">₹{editingCard.amount.toLocaleString()}</span>
                    </div>
                    <div className="space-y-2">
                      <p className="text-gray-500 text-[9px] tracking-[0.3em] uppercase">Private Security Code</p>
                      <p className="text-white font-mono text-sm tracking-[0.2em]">{editingCard.code}</p>
                    </div>
                  </div>
                  <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-luxury-gold/5 rounded-full blur-3xl group-hover:bg-luxury-gold/10 transition-colors"></div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Card Title</label>
                    <input
                      type="text"
                      value={editingCard.title || ""}
                      onChange={(e) => setEditingCard({ ...editingCard, title: e.target.value })}
                      placeholder="e.g. Anniversary Special"
                      className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Card Code</label>
                    <div className="relative">
                      <input
                        type="text"
                        value={editingCard.code || ""}
                        onChange={(e) => setEditingCard({ ...editingCard, code: e.target.value.toUpperCase() })}
                        className="w-full pl-4 pr-10 py-2.5 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none font-mono tracking-widest"
                      />
                      <button 
                        onClick={() => setEditingCard({ ...editingCard, code: generateUniqueCode() })}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-luxury-gold transition-colors"
                        title="Regenerate Code"
                      >
                        <History size={14} />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Description</label>
                  <textarea
                    value={editingCard.description || ""}
                    onChange={(e) => setEditingCard({ ...editingCard, description: e.target.value })}
                    placeholder="Describe the card's purpose..."
                    rows={2}
                    className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Amount (₹)</label>
                    <input
                      type="number"
                      value={editingCard.amount ?? 0}
                      onChange={(e) => setEditingCard({ ...editingCard, amount: Number(e.target.value) })}
                      className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none font-bold"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Status</label>
                    <select
                      value={editingCard.status || "active"}
                      onChange={(e) => setEditingCard({ ...editingCard, status: e.target.value as any })}
                      className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none uppercase font-bold"
                    >
                      <option value="active">Active</option>
                      <option value="redeemed">Redeemed</option>
                      <option value="expired">Expired</option>
                      <option value="disabled">Disabled</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Usage Limit</label>
                    <input
                      type="number"
                      value={editingCard.usageLimit || 1}
                      onChange={(e) => setEditingCard({ ...editingCard, usageLimit: Number(e.target.value) })}
                      className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Expiry Date</label>
                    <input
                      type="date"
                      value={editingCard.expiryDate || ""}
                      onChange={(e) => setEditingCard({ ...editingCard, expiryDate: e.target.value })}
                      className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="p-6 border-t border-luxury-border bg-luxury-gray-light/50 flex items-center justify-end gap-4">
                <button
                  onClick={() => setIsEditorOpen(false)}
                  disabled={isSaving}
                  className="px-6 py-2.5 text-[11px] font-bold tracking-[0.2em] uppercase text-gray-500 hover:text-luxury-black transition-colors disabled:opacity-50"
                >
                  Discard
                </button>
                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="bg-luxury-black text-white px-8 py-2.5 text-[11px] font-bold tracking-[0.2em] uppercase hover:bg-luxury-gold hover:text-luxury-black transition-all shadow-xl flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {isSaving ? (
                    <>
                      <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save Gift Card"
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
