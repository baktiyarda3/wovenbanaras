import React, { useState } from "react";
import { useApp } from "../../core/providers/AppContext";
import { 
  Ticket, 
  Plus, 
  Search, 
  Filter, 
  MoreVertical, 
  Edit2, 
  Trash2, 
  Copy, 
  CheckCircle, 
  XCircle, 
  Calendar,
  Tag,
  Users,
  ChevronDown,
  Percent,
  CircleDollarSign,
  Truck,
  AlertTriangle,
  Loader2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Coupon } from "../../types";

export const CouponManager: React.FC = () => {
  const { coupons, saveCoupon, deleteCoupon, duplicateCoupon, products, categories } = useApp();
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Delete States
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleEdit = (coupon: Coupon) => {
    setEditingCoupon(coupon);
    setIsEditorOpen(true);
  };

  const handleDelete = async () => {
    if (!confirmDeleteId) return;
    setIsDeleting(true);
    try {
      await deleteCoupon(confirmDeleteId);
      setConfirmDeleteId(null);
    } catch (err) {
      console.error("Delete error:", err);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCreate = () => {
    const newCoupon: Coupon = {
      id: `CPN-${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
      code: "",
      name: "",
      discountType: "percentage",
      discountValue: 0,
      freeShipping: false,
      validFrom: new Date().toISOString().split('T')[0],
      validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      customerEligibility: "all",
      autoApply: false,
      enabled: true,
      status: "active",
      usageCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    setEditingCoupon(newCoupon);
    setIsEditorOpen(true);
  };

  const filteredCoupons = coupons.filter(c => {
    const matchesSearch = c.code.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          c.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-serif tracking-widest text-luxury-black uppercase">Coupon Management</h1>
          <p className="text-xs text-gray-500 tracking-wider mt-1">Design and manage promotional privilege codes</p>
        </div>
        <button
          onClick={handleCreate}
          className="flex items-center gap-2 bg-luxury-black text-white px-5 py-2.5 text-[11px] font-bold tracking-[0.2em] uppercase hover:bg-luxury-gold hover:text-luxury-black transition-all shadow-lg"
        >
          <Plus size={14} />
          Create New Coupon
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Active Coupons", value: coupons.filter(c => c.status === "active").length, icon: <CheckCircle className="text-green-500" size={18} /> },
          { label: "Total Usage", value: coupons.reduce((acc, curr) => acc + curr.usageCount, 0), icon: <Ticket className="text-luxury-gold" size={18} /> },
          { label: "Scheduled", value: coupons.filter(c => c.status === "scheduled").length, icon: <Calendar className="text-blue-500" size={18} /> },
          { label: "Expired", value: coupons.filter(c => c.status === "expired").length, icon: <XCircle className="text-red-500" size={18} /> },
        ].map((stat, i) => (
          <div key={i} className="bg-white p-4 border border-luxury-border flex items-center justify-between">
            <div>
              <p className="text-[10px] text-gray-400 tracking-widest uppercase font-bold">{stat.label}</p>
              <p className="text-xl font-serif text-luxury-black mt-1">{stat.value}</p>
            </div>
            {stat.icon}
          </div>
        ))}
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-4 border border-luxury-border flex flex-col md:flex-row gap-4 items-center">
        <div className="relative flex-grow w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="Search by code or campaign name..."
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
            <option value="scheduled">Scheduled</option>
            <option value="expired">Expired</option>
            <option value="disabled">Disabled</option>
          </select>
        </div>
      </div>

      {/* Coupons List */}
      <div className="bg-white border border-luxury-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-luxury-gray-light border-b border-luxury-border">
                <th className="px-6 py-4 text-[10px] font-bold tracking-[0.2em] text-gray-500 uppercase">Coupon Details</th>
                <th className="px-6 py-4 text-[10px] font-bold tracking-[0.2em] text-gray-500 uppercase">Discount</th>
                <th className="px-6 py-4 text-[10px] font-bold tracking-[0.2em] text-gray-500 uppercase">Validity</th>
                <th className="px-6 py-4 text-[10px] font-bold tracking-[0.2em] text-gray-500 uppercase">Usage</th>
                <th className="px-6 py-4 text-[10px] font-bold tracking-[0.2em] text-gray-500 uppercase">Status</th>
                <th className="px-6 py-4 text-[10px] font-bold tracking-[0.2em] text-gray-500 uppercase text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-luxury-border">
              {filteredCoupons.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-3 text-gray-400">
                      <Ticket size={40} className="opacity-20" />
                      <p className="text-xs tracking-widest uppercase">No coupons found in your collection</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredCoupons.map((coupon) => (
                  <tr key={coupon.id} className="hover:bg-luxury-gray-light/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-[13px] font-bold font-serif text-luxury-black tracking-widest uppercase">{coupon.code}</span>
                        <span className="text-[11px] text-gray-500 mt-0.5">{coupon.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        {coupon.discountType === "percentage" ? (
                          <Percent size={14} className="text-luxury-gold" />
                        ) : (
                          <CircleDollarSign size={14} className="text-luxury-gold" />
                        )}
                        <span className="text-[12px] font-bold">
                          {coupon.discountType === "percentage" ? `${coupon.discountValue}%` : `₹${coupon.discountValue}`}
                        </span>
                        {coupon.freeShipping && (
                          <span className="bg-green-100 text-green-700 text-[8px] font-bold px-1.5 py-0.5 rounded uppercase tracking-tighter">
                            + Free Shipping
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col text-[11px] text-gray-600 gap-1">
                        <div className="flex items-center gap-1.5">
                          <Calendar size={12} className="text-gray-400" />
                          <span>{new Date(coupon.validFrom).toLocaleDateString()} - {new Date(coupon.validUntil).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col text-[11px] text-gray-600">
                        <span className="font-bold">{coupon.usageCount} {coupon.usageLimit ? `/ ${coupon.usageLimit}` : "Used"}</span>
                        <span className="text-[9px] text-gray-400 uppercase mt-0.5">Total Redemptions</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider rounded-full ${
                        coupon.status === "active" ? "bg-green-100 text-green-700" :
                        coupon.status === "expired" ? "bg-red-100 text-red-700" :
                        coupon.status === "scheduled" ? "bg-blue-100 text-blue-700" :
                        "bg-gray-100 text-gray-700"
                      }`}>
                        {coupon.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button 
                          onClick={() => handleEdit(coupon)}
                          className="p-2 text-gray-500 hover:text-luxury-black hover:bg-gray-100 rounded transition-all"
                          title="Edit"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button 
                          onClick={() => duplicateCoupon(coupon.id)}
                          className="p-2 text-gray-500 hover:text-luxury-gold hover:bg-gray-100 rounded transition-all"
                          title="Duplicate"
                        >
                          <Copy size={14} />
                        </button>
                        <button 
                          onClick={() => setConfirmDeleteId(coupon.id)}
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

      {/* Editor Overlay */}
      <AnimatePresence>
        {isEditorOpen && editingCoupon && (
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
              className="relative w-full max-w-4xl max-h-[90vh] bg-white shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="p-6 border-b border-luxury-border flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-serif tracking-[0.2em] text-luxury-black uppercase">
                    {editingCoupon.code ? `Edit Coupon: ${editingCoupon.code}` : "Create Promotional Privilege"}
                  </h2>
                  <p className="text-[10px] text-gray-500 tracking-widest uppercase mt-1">Configure advanced discounting logic</p>
                </div>
                <button
                  onClick={() => setIsEditorOpen(false)}
                  className="p-2 text-gray-400 hover:text-luxury-black transition-colors"
                >
                  <XCircle size={20} />
                </button>
              </div>

              <div className="flex-grow overflow-y-auto p-6 space-y-8 scrollbar-thin">
                {/* Basic Info */}
                <section className="space-y-4">
                  <h3 className="text-[10px] font-bold tracking-[0.3em] text-luxury-gold uppercase border-b border-luxury-border pb-2">Identification</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Coupon Code</label>
                      <input
                        type="text"
                        value={editingCoupon.code || ""}
                        onChange={(e) => setEditingCoupon({ ...editingCoupon, code: e.target.value.toUpperCase() })}
                        placeholder="E.G. FESTIVE20"
                        className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none font-bold tracking-widest"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Campaign Name</label>
                      <input
                        type="text"
                        value={editingCoupon.name || ""}
                        onChange={(e) => setEditingCoupon({ ...editingCoupon, name: e.target.value })}
                        placeholder="E.G. Diwali Handloom Sale"
                        className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Internal Description</label>
                    <textarea
                      value={editingCoupon.description || ""}
                      onChange={(e) => setEditingCoupon({ ...editingCoupon, description: e.target.value })}
                      placeholder="Admin notes about this promotional campaign..."
                      rows={2}
                      className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none resize-none"
                    />
                  </div>
                </section>

                {/* Discount Logic */}
                <section className="space-y-4">
                  <h3 className="text-[10px] font-bold tracking-[0.3em] text-luxury-gold uppercase border-b border-luxury-border pb-2">Value Configuration</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Discount Type</label>
                      <select
                        value={editingCoupon.discountType || "percentage"}
                        onChange={(e) => setEditingCoupon({ ...editingCoupon, discountType: e.target.value as any })}
                        className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none uppercase font-bold"
                      >
                        <option value="percentage">Percentage (%)</option>
                        <option value="fixed_amount">Fixed Amount (₹)</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Discount Value</label>
                      <input
                        type="number"
                        value={editingCoupon.discountValue ?? 0}
                        onChange={(e) => setEditingCoupon({ ...editingCoupon, discountValue: Number(e.target.value) })}
                        className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none font-bold"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Free Shipping</label>
                      <div className="flex items-center h-[42px]">
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input 
                            type="checkbox" 
                            checked={editingCoupon.freeShipping}
                            onChange={(e) => setEditingCoupon({ ...editingCoupon, freeShipping: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-luxury-gold"></div>
                          <span className="ms-3 text-[11px] font-bold text-gray-500 uppercase tracking-widest">Enable</span>
                        </label>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Restrictions */}
                <section className="space-y-4">
                  <h3 className="text-[10px] font-bold tracking-[0.3em] text-luxury-gold uppercase border-b border-luxury-border pb-2">Usage Restrictions</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Min Order Value (₹)</label>
                      <input
                        type="number"
                        value={editingCoupon.minOrderValue || ""}
                        onChange={(e) => setEditingCoupon({ ...editingCoupon, minOrderValue: Number(e.target.value) })}
                        placeholder="0 for no minimum"
                        className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Max Discount Limit (₹)</label>
                      <input
                        type="number"
                        value={editingCoupon.maxDiscount || ""}
                        onChange={(e) => setEditingCoupon({ ...editingCoupon, maxDiscount: Number(e.target.value) })}
                        placeholder="0 for no cap"
                        className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Total Usage Limit</label>
                      <input
                        type="number"
                        value={editingCoupon.usageLimit || ""}
                        onChange={(e) => setEditingCoupon({ ...editingCoupon, usageLimit: Number(e.target.value) })}
                        placeholder="0 for unlimited"
                        className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Usage Per Customer</label>
                      <input
                        type="number"
                        value={editingCoupon.usagePerCustomer || ""}
                        onChange={(e) => setEditingCoupon({ ...editingCoupon, usagePerCustomer: Number(e.target.value) })}
                        placeholder="1 recommended"
                        className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none"
                      />
                    </div>
                  </div>
                </section>

                {/* Validity */}
                <section className="space-y-4">
                  <h3 className="text-[10px] font-bold tracking-[0.3em] text-luxury-gold uppercase border-b border-luxury-border pb-2">Scheduling</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Start Date</label>
                      <input
                        type="date"
                        value={editingCoupon.validFrom || ""}
                        onChange={(e) => setEditingCoupon({ ...editingCoupon, validFrom: e.target.value })}
                        className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">End Date</label>
                      <input
                        type="date"
                        value={editingCoupon.validUntil || ""}
                        onChange={(e) => setEditingCoupon({ ...editingCoupon, validUntil: e.target.value })}
                        className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none"
                      />
                    </div>
                  </div>
                </section>

                {/* Scope */}
                <section className="space-y-4">
                  <h3 className="text-[10px] font-bold tracking-[0.3em] text-luxury-gold uppercase border-b border-luxury-border pb-2">Inclusion & Exclusions</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Applicable Categories</label>
                      <div className="p-3 bg-luxury-gray-light space-y-2 max-h-[150px] overflow-y-auto">
                        {categories.map(cat => (
                          <label key={cat.id} className="flex items-center gap-2 cursor-pointer group">
                            <input
                              type="checkbox"
                              checked={editingCoupon.applicableCategories?.includes(cat.id) || false}
                              onChange={(e) => {
                                const current = editingCoupon.applicableCategories || [];
                                const next = e.target.checked ? [...current, cat.id] : current.filter(id => id !== cat.id);
                                setEditingCoupon({ ...editingCoupon, applicableCategories: next });
                              }}
                              className="accent-luxury-gold"
                            />
                            <span className="text-[11px] text-gray-600 group-hover:text-luxury-black transition-colors">{cat.name}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                    
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Excluded Categories</label>
                      <div className="p-3 bg-luxury-gray-light space-y-2 max-h-[150px] overflow-y-auto">
                        {categories.map(cat => (
                          <label key={cat.id} className="flex items-center gap-2 cursor-pointer group">
                            <input
                              type="checkbox"
                              checked={editingCoupon.excludedCategories?.includes(cat.id) || false}
                              onChange={(e) => {
                                const current = editingCoupon.excludedCategories || [];
                                const next = e.target.checked ? [...current, cat.id] : current.filter(id => id !== cat.id);
                                setEditingCoupon({ ...editingCoupon, excludedCategories: next });
                              }}
                              className="accent-luxury-gold"
                            />
                            <span className="text-[11px] text-gray-600 group-hover:text-luxury-black transition-colors">{cat.name}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Applicable Products</label>
                      <div className="p-3 bg-luxury-gray-light space-y-2 max-h-[150px] overflow-y-auto">
                        {products.map(p => (
                          <label key={p.id} className="flex items-center gap-2 cursor-pointer group">
                            <input
                              type="checkbox"
                              checked={editingCoupon.applicableProducts?.includes(p.id) || false}
                              onChange={(e) => {
                                const current = editingCoupon.applicableProducts || [];
                                const next = e.target.checked ? [...current, p.id] : current.filter(id => id !== p.id);
                                setEditingCoupon({ ...editingCoupon, applicableProducts: next });
                              }}
                              className="accent-luxury-gold"
                            />
                            <span className="text-[11px] text-gray-600 group-hover:text-luxury-black transition-colors">{p.name}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Excluded Products</label>
                      <div className="p-3 bg-luxury-gray-light space-y-2 max-h-[150px] overflow-y-auto">
                        {products.map(p => (
                          <label key={p.id} className="flex items-center gap-2 cursor-pointer group">
                            <input
                              type="checkbox"
                              checked={editingCoupon.excludedProducts?.includes(p.id) || false}
                              onChange={(e) => {
                                const current = editingCoupon.excludedProducts || [];
                                const next = e.target.checked ? [...current, p.id] : current.filter(id => id !== p.id);
                                setEditingCoupon({ ...editingCoupon, excludedProducts: next });
                              }}
                              className="accent-luxury-gold"
                            />
                            <span className="text-[11px] text-gray-600 group-hover:text-luxury-black transition-colors">{p.name}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Customer Eligibility</label>
                      <select
                        value={editingCoupon.customerEligibility || "all"}
                        onChange={(e) => setEditingCoupon({ ...editingCoupon, customerEligibility: e.target.value as any })}
                        className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[12px] focus:ring-1 focus:ring-luxury-gold outline-none uppercase font-bold"
                      >
                        <option value="all">All Customers</option>
                        <option value="first_time">First Time Buyers Only</option>
                        <option value="vip">VIP Patrons (Loyalty 4+)</option>
                      </select>
                    </div>
                  </div>
                </section>

                {/* Status */}
                <section className="space-y-4">
                  <h3 className="text-[10px] font-bold tracking-[0.3em] text-luxury-gold uppercase border-b border-luxury-border pb-2">Status & Logic</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="flex items-center gap-6 p-4 bg-luxury-gray-light">
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input 
                          type="checkbox" 
                          checked={editingCoupon.enabled}
                          onChange={(e) => setEditingCoupon({ ...editingCoupon, enabled: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-luxury-gold"></div>
                        <span className="ms-3 text-[11px] font-bold text-gray-500 uppercase tracking-widest">Active Status</span>
                      </label>
                    </div>
                    <div className="flex items-center gap-6 p-4 bg-luxury-gray-light">
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input 
                          type="checkbox" 
                          checked={editingCoupon.autoApply}
                          onChange={(e) => setEditingCoupon({ ...editingCoupon, autoApply: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-luxury-gold"></div>
                        <span className="ms-3 text-[11px] font-bold text-gray-500 uppercase tracking-widest">Auto Apply at Checkout</span>
                      </label>
                    </div>
                  </div>
                </section>
              </div>

              <div className="p-6 border-t border-luxury-border bg-luxury-gray-light/50 flex items-center justify-end gap-4">
                <button
                  onClick={() => setIsEditorOpen(false)}
                  className="px-6 py-2.5 text-[11px] font-bold tracking-[0.2em] uppercase text-gray-500 hover:text-luxury-black transition-colors"
                >
                  Discard Changes
                </button>
                <button
                  onClick={async () => {
                    // Calculate status before saving
                    let computedStatus = editingCoupon.status;
                    if (!editingCoupon.enabled) {
                      computedStatus = "disabled";
                    } else if (editingCoupon.validUntil && new Date(editingCoupon.validUntil).getTime() < Date.now()) {
                      computedStatus = "expired";
                    } else if (editingCoupon.validFrom && new Date(editingCoupon.validFrom).getTime() > Date.now()) {
                      computedStatus = "scheduled";
                    } else {
                      computedStatus = "active";
                    }
                    
                    await saveCoupon({ ...editingCoupon, status: computedStatus });
                    setIsEditorOpen(false);
                  }}
                  className="bg-luxury-black text-white px-8 py-2.5 text-[11px] font-bold tracking-[0.2em] uppercase hover:bg-luxury-gold hover:text-luxury-black transition-all shadow-xl"
                >
                  Finalize & Save Coupon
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
                Are you sure you want to delete this coupon? This action cannot be undone and the promotional privilege will be permanently removed.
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
