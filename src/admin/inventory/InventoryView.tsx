/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { 
  Package, 
  Search, 
  Filter, 
  ArrowUpDown, 
  Download, 
  RefreshCcw, 
  History, 
  AlertTriangle,
  CheckCircle2,
  XCircle,
  MoreVertical,
  Plus,
  Minus,
  Edit2,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  TrendingDown,
  TrendingUp,
  Box
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useApp } from "../../core/providers/AppContext";
import { InventoryItem, InventoryStatus, InventoryHistory } from "../../types";

const AdminInventoryView: React.FC = () => {
  const { 
    inventory, 
    inventoryHistory, 
    updateInventoryStock, 
    bulkUpdateStock,
    navigateTo,
    isLoading: isAppLoading
  } = useApp();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [sortField, setSortField] = useState<keyof InventoryItem>("productName");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [updateQuantity, setUpdateQuantity] = useState(0);
  const [updateNote, setUpdateNote] = useState("");
  const [isBulkUpdating, setIsBulkUpdating] = useState(false);
  const [updatingProductId, setUpdatingProductId] = useState<string | null>(null);

  // Stats
  const stats = useMemo(() => {
    return {
      total: inventory.length,
      lowStock: inventory.filter(i => i.status === InventoryStatus.LOW_STOCK).length,
      outOfStock: inventory.filter(i => i.status === InventoryStatus.OUT_OF_STOCK).length,
      totalStock: inventory.reduce((acc, i) => acc + i.currentStock, 0)
    };
  }, [inventory]);

  // Filters & Sorting
  const filteredInventory = useMemo(() => {
    return inventory
      .filter(item => {
        const matchesSearch = item.productName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                             item.sku.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesStatus = statusFilter === "All" || item.status === statusFilter;
        const matchesCategory = categoryFilter === "All" || item.category === categoryFilter;
        return matchesSearch && matchesStatus && matchesCategory;
      })
      .sort((a, b) => {
        const valA = a[sortField] || "";
        const valB = b[sortField] || "";
        if (typeof valA === "number" && typeof valB === "number") {
          return sortOrder === "asc" ? valA - valB : valB - valA;
        }
        return sortOrder === "asc" 
          ? String(valA).localeCompare(String(valB)) 
          : String(valB).localeCompare(String(valA));
      });
  }, [inventory, searchQuery, statusFilter, categoryFilter, sortField, sortOrder]);

  const categories = useMemo(() => {
    const cats = new Set(inventory.map(i => i.category).filter(Boolean));
    return ["All", ...Array.from(cats)];
  }, [inventory]);

  const handleExportCSV = () => {
    const headers = ["Product Name", "SKU", "Category", "Current Stock", "Reserved", "Available", "Limit", "Status", "Last Updated", "Warehouse"];
    const rows = filteredInventory.map(i => [
      i.productName,
      i.sku,
      i.category || "",
      i.currentStock,
      i.reservedStock,
      i.availableStock,
      i.lowStockLimit,
      i.status,
      new Date(i.lastUpdated).toLocaleString(),
      i.warehouse || ""
    ]);

    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `wovenbanaras_inventory_${new Date().toISOString().split("T")[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleUpdateStock = async () => {
    if (!selectedProductId || updateQuantity === 0) return;
    setUpdatingProductId(selectedProductId);
    try {
      await updateInventoryStock(selectedProductId, updateQuantity, "Manual Adjustment", updateNote);
      setIsUpdateModalOpen(false);
      setUpdateQuantity(0);
      setUpdateNote("");
    } catch (err) {
      alert("Failed to update stock. Please try again.");
    } finally {
      setUpdatingProductId(null);
    }
  };

  const toggleSort = (field: keyof InventoryItem) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
  };

  const getStatusColor = (status: InventoryStatus) => {
    switch (status) {
      case InventoryStatus.IN_STOCK: return "bg-emerald-50 text-emerald-700 border-emerald-100";
      case InventoryStatus.LOW_STOCK: return "bg-amber-50 text-amber-700 border-amber-100";
      case InventoryStatus.OUT_OF_STOCK: return "bg-rose-50 text-rose-700 border-rose-100";
      case InventoryStatus.DISCONTINUED: return "bg-slate-50 text-slate-700 border-slate-100";
      default: return "bg-slate-50 text-slate-700 border-slate-100";
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 pb-20">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-2.5 bg-luxury-gold/10 rounded-xl text-luxury-gold">
              <Package size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">Inventory Management</h1>
              <p className="text-xs text-slate-500 font-medium uppercase tracking-widest">Real-time Stock Control</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={handleExportCSV}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-700 hover:border-slate-300 transition-all shadow-sm"
            >
              <Download size={16} />
              <span className="hidden sm:inline">Export CSV</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[
            { label: "Total Products", value: stats.total, icon: Box, color: "text-blue-600", bg: "bg-blue-50" },
            { label: "Low Stock Alert", value: stats.lowStock, icon: AlertTriangle, color: "text-amber-600", bg: "bg-amber-50" },
            { label: "Out of Stock", value: stats.outOfStock, icon: XCircle, color: "text-rose-600", bg: "bg-rose-50" },
            { label: "Total Inventory Units", value: stats.totalStock, icon: RefreshCcw, color: "text-emerald-600", bg: "bg-emerald-50" }
          ].map((stat, idx) => (
            <motion.div 
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">{stat.label}</p>
                  <h3 className="text-3xl font-black text-slate-900 tabular-nums">{stat.value}</h3>
                </div>
                <div className={`p-3 ${stat.bg} ${stat.color} rounded-xl`}>
                  <stat.icon size={20} />
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Toolbar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm mb-6 flex flex-col lg:flex-row gap-4 items-center justify-between">
          <div className="relative w-full lg:w-96">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text"
              placeholder="Search by product name or SKU..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-luxury-gold/20 focus:border-luxury-gold transition-all"
            />
          </div>
          
          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl">
              <Filter size={16} className="text-slate-400" />
              <select 
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-transparent text-sm font-bold text-slate-700 focus:outline-none min-w-[120px]"
              >
                <option value="All">All Status</option>
                <option value={InventoryStatus.IN_STOCK}>In Stock</option>
                <option value={InventoryStatus.LOW_STOCK}>Low Stock</option>
                <option value={InventoryStatus.OUT_OF_STOCK}>Out of Stock</option>
                <option value={InventoryStatus.DISCONTINUED}>Discontinued</option>
              </select>
            </div>

            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl">
              <Box size={16} className="text-slate-400" />
              <select 
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="bg-transparent text-sm font-bold text-slate-700 focus:outline-none min-w-[120px]"
              >
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <button 
              onClick={() => {
                setSelectedProductId(null);
                setIsHistoryModalOpen(true);
              }}
              className="flex items-center gap-2 px-4 py-2 bg-slate-900 rounded-xl text-sm font-bold text-white hover:bg-slate-800 transition-all shadow-lg shadow-slate-200"
            >
              <History size={16} />
              <span>Full History</span>
            </button>
          </div>
        </div>

        {/* Inventory Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200">
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest min-w-[300px]">Product Info</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest cursor-pointer group" onClick={() => toggleSort("sku")}>
                    <div className="flex items-center gap-2">
                      SKU
                      <ArrowUpDown size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest cursor-pointer group text-center" onClick={() => toggleSort("currentStock")}>
                    <div className="flex items-center justify-center gap-2">
                      Stock
                      <ArrowUpDown size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">Available</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">Alert Limit</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Status</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInventory.map((item) => (
                  <tr key={item.productId} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-16 bg-slate-100 rounded-lg overflow-hidden flex-shrink-0 border border-slate-200 flex items-center justify-center">
                          {item.productImage ? (
                            <img src={item.productImage} alt={item.productName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            <Box size={20} className="text-slate-300" />
                          )}
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-slate-900 line-clamp-1">{item.productName}</h4>
                          <p className="text-xs text-slate-500 font-medium">{item.category}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <code className="text-xs font-mono bg-slate-100 px-2 py-1 rounded text-slate-600">{item.sku}</code>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="text-sm font-bold text-slate-900 tabular-nums">{item.currentStock}</span>
                      <p className="text-[10px] text-slate-400 font-bold uppercase">{item.reservedStock} Reserved</p>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`text-sm font-bold tabular-nums ${item.availableStock <= item.lowStockLimit ? 'text-rose-600' : 'text-slate-900'}`}>
                        {item.availableStock}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="text-sm font-medium text-slate-500 tabular-nums">{item.lowStockLimit}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${getStatusColor(item.status)}`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => {
                            setSelectedProductId(item.productId);
                            setIsUpdateModalOpen(true);
                          }}
                          className="p-2 text-slate-400 hover:text-luxury-gold hover:bg-luxury-gold/10 rounded-lg transition-all"
                          title="Quick Stock Update"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button 
                          onClick={() => {
                            setSelectedProductId(item.productId);
                            setIsHistoryModalOpen(true);
                          }}
                          className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-all"
                          title="View History"
                        >
                          <History size={16} />
                        </button>
                        <button 
                          onClick={() => navigateTo("product-details", { id: item.productId })}
                          className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-all"
                          title="View Product"
                        >
                          <ExternalLink size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filteredInventory.length === 0 && (
            <div className="py-20 text-center">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
                <Search size={32} />
              </div>
              <h3 className="text-slate-900 font-bold">No inventory items found</h3>
              <p className="text-slate-500 text-sm">Try adjusting your filters or search query.</p>
            </div>
          )}
        </div>
      </main>

      {/* Quick Update Modal */}
      <AnimatePresence>
        {isUpdateModalOpen && selectedProductId && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center px-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsUpdateModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-900">Update Stock</h2>
                <button onClick={() => setIsUpdateModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                  <XCircle size={20} className="text-slate-400" />
                </button>
              </div>
              
              <div className="p-8">
                {(() => {
                  const item = inventory.find(i => i.productId === selectedProductId);
                  if (!item) return null;
                  return (
                    <div className="mb-8 p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center gap-4">
                      <div className="w-12 h-16 bg-white rounded-lg overflow-hidden flex-shrink-0 border border-slate-200 flex items-center justify-center">
                        {item.productImage ? (
                          <img src={item.productImage} className="w-full h-full object-cover" alt="" referrerPolicy="no-referrer" />
                        ) : (
                          <Box size={20} className="text-slate-300" />
                        )}
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{item.sku}</p>
                        <h4 className="text-sm font-bold text-slate-900 line-clamp-1">{item.productName}</h4>
                        <p className="text-xs text-slate-600">Current Stock: <span className="font-bold">{item.currentStock}</span></p>
                      </div>
                    </div>
                  );
                })()}

                <div className="space-y-6">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Adjustment Quantity</label>
                    <div className="flex items-center gap-4">
                      <button 
                        onClick={() => setUpdateQuantity(prev => prev - 1)}
                        className="w-12 h-12 flex items-center justify-center bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors"
                      >
                        <Minus size={20} className="text-slate-600" />
                      </button>
                      <input 
                        type="number"
                        value={updateQuantity}
                        onChange={(e) => setUpdateQuantity(parseInt(e.target.value) || 0)}
                        className="flex-1 h-12 text-center text-xl font-black text-slate-900 bg-white border-2 border-slate-100 rounded-xl focus:border-luxury-gold focus:outline-none"
                      />
                      <button 
                        onClick={() => setUpdateQuantity(prev => prev + 1)}
                        className="w-12 h-12 flex items-center justify-center bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors"
                      >
                        <Plus size={20} className="text-slate-600" />
                      </button>
                    </div>
                    <p className="mt-2 text-center text-xs text-slate-500 font-medium italic">Use negative values for stock reduction</p>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Internal Note (Optional)</label>
                    <textarea 
                      value={updateNote}
                      onChange={(e) => setUpdateNote(e.target.value)}
                      placeholder="e.g. Received new shipment, Manual correction..."
                      className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-luxury-gold/20 focus:border-luxury-gold min-h-[100px] resize-none"
                    />
                  </div>
                </div>
              </div>

              <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-3">
                <button 
                  onClick={() => setIsUpdateModalOpen(false)}
                  className="flex-1 px-6 py-3 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 hover:bg-white transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleUpdateStock}
                  disabled={updateQuantity === 0 || updatingProductId !== null}
                  className="flex-1 px-6 py-3 bg-luxury-gold text-white rounded-xl text-sm font-bold hover:bg-luxury-gold/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-luxury-gold/20 flex items-center justify-center gap-2"
                >
                  {updatingProductId ? (
                    <RefreshCcw size={18} className="animate-spin" />
                  ) : (
                    <>
                      <RefreshCcw size={18} />
                      <span>Confirm Update</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* History Modal */}
      <AnimatePresence>
        {isHistoryModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center px-4 sm:p-6 lg:p-12">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsHistoryModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-4xl max-h-full bg-white rounded-[32px] shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="p-6 sm:p-8 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">Inventory History</h2>
                  <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-1">
                    {selectedProductId 
                      ? `Stock changes for ${inventory.find(i => i.productId === selectedProductId)?.productName}`
                      : "Audit trail for all inventory movements"}
                  </p>
                </div>
                <button onClick={() => setIsHistoryModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                  <XCircle size={24} className="text-slate-400" />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-6 sm:p-8">
                {(() => {
                  const filteredHistory = selectedProductId 
                    ? inventoryHistory.filter(h => h.productId === selectedProductId)
                    : inventoryHistory;

                  if (filteredHistory.length === 0) {
                    return (
                      <div className="py-20 text-center">
                        <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6 text-slate-200">
                          <History size={40} />
                        </div>
                        <h3 className="text-xl font-bold text-slate-900">No history records yet</h3>
                        <p className="text-slate-500 max-w-xs mx-auto">Whenever stock is adjusted manually or via orders, the audit logs will appear here.</p>
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-4">
                      {filteredHistory.map((log, idx) => (
                        <div key={log.id || idx} className="p-5 bg-white border border-slate-100 rounded-2xl hover:border-slate-200 transition-all group flex items-center gap-6">
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${log.quantity >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                            {log.quantity >= 0 ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <h4 className="text-sm font-bold text-slate-900 truncate">
                                {!selectedProductId && (
                                  <span className="text-luxury-gold mr-2">[{inventory.find(i => i.productId === log.productId)?.sku || "N/A"}]</span>
                                )}
                                {log.action}
                              </h4>
                              <span className="text-[10px] font-bold text-slate-400 tabular-nums">{new Date(log.timestamp).toLocaleString()}</span>
                            </div>
                            <div className="flex items-center gap-4">
                              <p className="text-xs text-slate-500 font-medium">
                                Quantity: <span className={`font-bold ${log.quantity >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{log.quantity > 0 ? `+${log.quantity}` : log.quantity}</span>
                              </p>
                              <div className="h-3 w-px bg-slate-200" />
                              <p className="text-xs text-slate-500 font-medium">
                                Stock: <span className="text-slate-400">{log.previousStock}</span> → <span className="text-slate-900 font-bold">{log.newStock}</span>
                              </p>
                              <div className="h-3 w-px bg-slate-200" />
                              <p className="text-xs text-slate-500 font-medium truncate">
                                By: <span className="text-slate-700">{log.updatedBy}</span>
                              </p>
                            </div>
                            {log.note && (
                              <div className="mt-2 text-xs bg-slate-50 px-3 py-2 rounded-lg border border-slate-100 text-slate-600 italic">
                                "{log.note}"
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>

              <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end sticky bottom-0">
                <button 
                  onClick={() => setIsHistoryModalOpen(false)}
                  className="px-8 py-3 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-all shadow-lg"
                >
                  Close History
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminInventoryView;
