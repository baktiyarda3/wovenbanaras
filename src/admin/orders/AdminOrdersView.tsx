/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { useApp } from "../../core/providers/AppContext";
import { Order, OrderStatus, OrderItem } from "../../types";
import { 
  ShoppingBag, 
  Search, 
  Filter, 
  Download, 
  Eye, 
  Printer, 
  Truck, 
  CheckCircle, 
  Clock, 
  XCircle, 
  RotateCcw, 
  ChevronDown,
  ArrowUpRight,
  User,
  MapPin,
  CreditCard,
  History,
  AlertCircle,
  FileText,
  Package,
  Calendar,
  ExternalLink,
  ChevronRight,
  MoreVertical,
  Mail,
  Phone
} from "lucide-react";
import * as XLSX from 'xlsx';
import { motion, AnimatePresence } from "motion/react";

export const AdminOrdersView: React.FC = () => {
  const { orders, updateOrder, addNotification, loadMoreOrders, hasMoreOrders } = useApp();
  
  // States
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isPackingSlipOpen, setIsPackingSlipOpen] = useState(false);
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Stats computation
  const stats = useMemo(() => {
    return {
      total: orders.length,
      pending: orders.filter(o => o.status === OrderStatus.PENDING).length,
      confirmed: orders.filter(o => o.status === OrderStatus.CONFIRMED).length,
      processing: orders.filter(o => o.status === OrderStatus.PROCESSING).length,
      packed: orders.filter(o => o.status === OrderStatus.PACKED).length,
      shipped: orders.filter(o => o.status === OrderStatus.SHIPPED).length,
      delivered: orders.filter(o => o.status === OrderStatus.DELIVERED).length,
      cancelled: orders.filter(o => o.status === OrderStatus.CANCELLED).length,
      returned: orders.filter(o => o.status === OrderStatus.RETURNED || o.status === OrderStatus.RETURN_REQUESTED).length,
      revenue: orders.filter(o => o.status !== OrderStatus.CANCELLED).reduce((acc, o) => acc + o.total, 0)
    };
  }, [orders]);

  // Filtering & Sorting
  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      const matchesSearch = 
        order.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.customerEmail.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesStatus = statusFilter === "All" || order.status === statusFilter;
      
      return matchesSearch && matchesStatus;
    }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [orders, searchQuery, statusFilter]);

  const paginatedOrders = filteredOrders.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);

  // Actions
  const handleExportCSV = () => {
    const headers = ["Order ID", "Date", "Customer", "Email", "Items", "Total", "Status", "Payment Status"];
    const rows = filteredOrders.map(o => [
      o.id,
      new Date(o.createdAt).toLocaleDateString(),
      o.customerName,
      o.customerEmail,
      o.items.length,
      o.total,
      o.status,
      o.paymentStatus || "N/A"
    ]);
    
    const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].map(e => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Woven Banaras_Orders_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addNotification("Export Complete", "Order report downloaded as CSV.", "system");
  };

  const handleExportExcel = () => {
    const data = filteredOrders.map(o => ({
      "Order ID": o.id,
      "Date": new Date(o.createdAt).toLocaleString(),
      "Customer": o.customerName,
      "Email": o.customerEmail,
      "Items Count": o.items.length,
      "Subtotal": o.subtotal,
      "Shipping": o.shippingFee,
      "Discount": o.discount,
      "Total": o.total,
      "Status": o.status,
      "Payment Status": o.paymentStatus || "N/A",
      "Payment Method": o.paymentMethod.toUpperCase()
    }));
    
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Orders");
    XLSX.writeFile(wb, `Woven Banaras_Orders_Master_${new Date().toISOString().slice(0, 10)}.xlsx`);
    addNotification("Export Complete", "Master order report downloaded as XLSX.", "system");
  };

  const updateStatus = async (orderId: string, newStatus: OrderStatus) => {
    setIsUpdating(true);
    try {
      const order = orders.find(o => o.id === orderId);
      if (!order) return;

      const timelineEntry = {
        status: newStatus,
        description: `Order status moved to ${newStatus} by Admin.`,
        timestamp: new Date().toISOString()
      };

      const updates: Partial<Order> = {
        status: newStatus,
        timeline: [...(order.timeline || []), timelineEntry]
      };

      // Auto-update payment status for COD on delivery
      if (newStatus === OrderStatus.DELIVERED && order.paymentMethod === "cod") {
        updates.paymentStatus = "Paid";
      }

      await updateOrder(orderId, updates);
      if (selectedOrder?.id === orderId) {
        setSelectedOrder({ ...selectedOrder, ...updates });
      }
    } catch (e: any) {
      addNotification("Update Failed", e.message, "system");
    } finally {
      setIsUpdating(false);
    }
  };

  const handlePrint = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const printContent = `
      <html>
        <head>
          <title>Invoice - ${selectedOrder?.id || "Invoice"}</title>
          <style>
            body { font-family: sans-serif; padding: 40px; color: #1e293b; }
            .header { display: flex; justify-content: space-between; border-bottom: 2px solid #0f172a; padding-bottom: 32px; margin-bottom: 32px; }
            .title { font-size: 24px; font-weight: bold; text-transform: uppercase; }
            .text-sm { font-size: 14px; }
            .text-xl { font-size: 20px; }
            .font-bold { font-weight: bold; }
            .mt-1 { margin-top: 4px; }
            .text-right { text-align: right; }
            .text-slate-500 { color: #64748b; }
            .italic { font-style: italic; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="title">WOVEN BANARAS ATELIER</div>
              <div class="text-sm text-slate-500 mt-1 italic">The Curated Luxury Saree House</div>
            </div>
            <div class="text-right">
              <div class="title">Tax Invoice</div>
              <div class="font-bold mt-1">Order ID: ${selectedOrder?.id}</div>
              <div class="text-sm text-slate-500">Date: ${new Date().toLocaleDateString()}</div>
            </div>
          </div>
          <div>
            ${document.querySelector('.print-invoice-content')?.innerHTML || "Invoice details not available."}
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
    
    setTimeout(() => {
        printWindow.focus();
        printWindow.print();
        printWindow.close();
    }, 500);
  };

  const handleUpdateTracking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setIsUpdating(true);
    try {
      const formData = new FormData(e.target as HTMLFormElement);
      const tracking = {
        courier: formData.get("courier") as string,
        trackingNumber: formData.get("trackingNumber") as string,
        trackingUrl: formData.get("trackingUrl") as string,
        estimatedDeliveryDate: formData.get("estimatedDeliveryDate") as string,
      };

      await updateOrder(selectedOrder.id, { tracking });
      setSelectedOrder({ ...selectedOrder, tracking });
      addNotification("Tracking Updated", "Logistics coordinates synchronized.", "system");
    } catch (e: any) {
      addNotification("Update Failed", e.message, "system");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleUpdateNotes = async (notes: string) => {
    if (!selectedOrder) return;
    setIsUpdating(true);
    try {
      await updateOrder(selectedOrder.id, { internalNotes: notes });
      setSelectedOrder({ ...selectedOrder, internalNotes: notes });
      addNotification("Notes Saved", "Internal archive updated.", "system");
    } catch (e: any) {
      addNotification("Save Failed", e.message, "system");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleResolveReturn = async (status: "Approved" | "Rejected" | "Completed") => {
    if (!selectedOrder || !selectedOrder.returnDetails) return;
    setIsUpdating(true);
    try {
      const returnDetails = { ...selectedOrder.returnDetails, status, resolvedAt: new Date().toISOString() };
      const updates: Partial<Order> = { returnDetails };
      
      if (status === "Approved") {
        updates.status = OrderStatus.RETURNED;
      } else if (status === "Completed") {
        updates.status = OrderStatus.REFUNDED;
        updates.paymentStatus = "Refunded";
      }

      await updateOrder(selectedOrder.id, updates);
      setSelectedOrder({ ...selectedOrder, ...updates });
      addNotification("Return Processed", `Request marked as ${status}.`, "system");
    } catch (e: any) {
      addNotification("Process Failed", e.message, "system");
    } finally {
      setIsUpdating(false);
    }
  };

  const getStatusColor = (status: OrderStatus) => {
    switch (status) {
      case OrderStatus.PENDING: return "bg-orange-100 text-orange-700 border-orange-200";
      case OrderStatus.CONFIRMED: return "bg-blue-100 text-blue-700 border-blue-200";
      case OrderStatus.PROCESSING: return "bg-indigo-100 text-indigo-700 border-indigo-200";
      case OrderStatus.PACKED: return "bg-teal-100 text-teal-700 border-teal-200";
      case OrderStatus.SHIPPED: return "bg-purple-100 text-purple-700 border-purple-200";
      case OrderStatus.DELIVERED: return "bg-green-100 text-green-700 border-green-200";
      case OrderStatus.CANCELLED: return "bg-red-100 text-red-700 border-red-200";
      case OrderStatus.RETURNED:
      case OrderStatus.REFUNDED: return "bg-gray-100 text-gray-700 border-gray-200";
      default: return "bg-gray-50 text-gray-600 border-gray-100";
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 pb-20 font-sans">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-30 px-4 sm:px-8 py-4 print:hidden">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-serif font-bold text-slate-900 tracking-tight">Order Management</h1>
            <p className="text-xs text-slate-500 font-medium uppercase tracking-widest mt-0.5">Control Center • {orders.length} Total Orders</p>
          </div>
          
          <div className="flex items-center gap-2">
            <button 
              onClick={handleExportCSV}
              className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-all shadow-sm"
            >
              <Download size={14} />
              <span>CSV</span>
            </button>
            <button 
              onClick={handleExportExcel}
              className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-all shadow-sm"
            >
              <FileText size={14} />
              <span>Excel</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 print:hidden">
        {/* Dashboard Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          <StatCard label="Pending" value={stats.pending} color="text-orange-600" icon={<Clock size={16} />} />
          <StatCard label="Confirmed" value={stats.confirmed} color="text-blue-600" icon={<CheckCircle size={16} />} />
          <StatCard label="Processing" value={stats.processing} color="text-indigo-600" icon={<Package size={16} />} />
          <StatCard label="Shipped" value={stats.shipped} color="text-purple-600" icon={<Truck size={16} />} />
          <StatCard label="Delivered" value={stats.delivered} color="text-green-600" icon={<ShoppingBag size={16} />} />
          <StatCard label="Revenue" value={`₹${(stats.revenue / 100000).toFixed(1)}L`} color="text-slate-900" icon={<ArrowUpRight size={16} />} />
        </div>

        {/* Filters and List */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/30">
            <div className="relative flex-grow max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                type="text" 
                placeholder="Search order ID, customer name, email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-luxury-gold/20 focus:border-luxury-gold transition-all"
              />
            </div>
            
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Filter size={14} className="text-slate-500" />
                <select 
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 focus:outline-none"
                >
                  <option value="All">All Statuses</option>
                  {Array.from(new Set(Object.values(OrderStatus))).map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50">
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-slate-200">Order</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-slate-200">Customer</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-slate-200">Products</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-slate-200">Amount</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-slate-200">Status</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-slate-200">Action</th>
                </tr>
              </thead>
              <tbody>
                {paginatedOrders.length > 0 ? paginatedOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/80 transition-colors group">
                    <td className="px-6 py-4 border-b border-slate-100">
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-slate-900 font-mono tracking-tight">{order.id.slice(0, 8)}...</span>
                        <span className="text-[10px] text-slate-400 font-medium">{new Date(order.createdAt).toLocaleDateString()} at {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 border-b border-slate-100">
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold text-slate-800">{order.customerName}</span>
                        <span className="text-[10px] text-slate-400">{order.customerEmail}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 border-b border-slate-100">
                      <div className="flex -space-x-2">
                        {order.items.slice(0, 3).map((item, i) => (
                          <div key={i} className="w-8 h-8 rounded-full border-2 border-white overflow-hidden bg-slate-100 shadow-sm" title={item.productName}>
                            {item.productImage ? (
                              <img src={item.productImage} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full bg-slate-100 flex items-center justify-center text-[8px] text-slate-400">No Img</div>
                            )}
                          </div>
                        ))}
                        {order.items.length > 3 && (
                          <div className="w-8 h-8 rounded-full border-2 border-white bg-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-600 shadow-sm">
                            +{order.items.length - 3}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 border-b border-slate-100">
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-slate-900">₹{order.total.toLocaleString()}</span>
                        <span className="text-[10px] text-slate-400 uppercase tracking-tighter font-bold">{order.paymentMethod}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 border-b border-slate-100">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest border ${getStatusColor(order.status)}`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 border-b border-slate-100">
                      <button 
                        onClick={() => {
                          setSelectedOrder(order);
                          setIsDetailsOpen(true);
                        }}
                        className="p-2 text-slate-400 hover:text-luxury-gold hover:bg-luxury-gold/5 rounded-lg transition-all"
                      >
                        <Eye size={18} />
                      </button>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={6} className="px-6 py-20 text-center text-slate-400 italic">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <ShoppingBag size={32} className="opacity-20" />
                        <p className="text-sm font-medium">No orders matching your criteria</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {(totalPages > 1 || hasMoreOrders) && (
            <div className="p-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between bg-slate-50/20 gap-4">
              <span className="text-xs text-slate-500 font-medium">Showing {(currentPage-1)*itemsPerPage + 1} to {Math.min(currentPage*itemsPerPage, filteredOrders.length)} of {filteredOrders.length} orders</span>
              <div className="flex items-center gap-4">
                {hasMoreOrders && (
                  <button 
                    onClick={loadMoreOrders}
                    className="text-xs font-bold text-luxury-gold uppercase tracking-widest hover:text-luxury-black transition-colors"
                  >
                    Load More Database Orders
                  </button>
                )}
                {totalPages > 1 && (
                  <div className="flex items-center gap-1">
                    <button 
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage(prev => prev - 1)}
                      className="p-2 border border-slate-200 rounded-lg hover:bg-white disabled:opacity-50 transition-all"
                    >
                      <ChevronRight size={16} className="rotate-180" />
                    </button>
                    {[...Array(totalPages)].map((_, i) => (
                      <button 
                        key={i}
                        onClick={() => setCurrentPage(i + 1)}
                        className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${currentPage === i + 1 ? "bg-luxury-gold text-white shadow-md shadow-luxury-gold/20" : "border border-slate-200 text-slate-600 hover:bg-white"}`}
                      >
                        {i + 1}
                      </button>
                    ))}
                    <button 
                      disabled={currentPage === totalPages}
                      onClick={() => setCurrentPage(prev => prev + 1)}
                      className="p-2 border border-slate-200 rounded-lg hover:bg-white disabled:opacity-50 transition-all"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Order Details Modal */}
      <AnimatePresence>
        {isDetailsOpen && selectedOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-sm print:relative print:p-0 print:bg-white print:block">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white w-full max-w-5xl max-h-[90vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col print:max-h-none print:shadow-none print:rounded-none print:overflow-visible"
            >
              {/* Modal Header */}
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 print:hidden">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-luxury-gold/10 rounded-lg text-luxury-gold">
                    <ShoppingBag size={20} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                      Order #{selectedOrder.id.slice(0, 12)}
                    </h2>
                    <p className="text-xs text-slate-500 font-medium uppercase tracking-widest">Received on {new Date(selectedOrder.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => setIsPackingSlipOpen(true)}
                    className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-lg text-sm font-bold text-slate-700 hover:bg-white transition-all shadow-sm"
                  >
                    <Package size={16} />
                    <span>Packing Slip</span>
                  </button>
                  <button 
                    onClick={handlePrint}
                    className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-lg text-sm font-bold text-slate-700 hover:bg-white transition-all shadow-sm"
                  >
                    <Printer size={16} />
                    <span>Print Invoice</span>
                  </button>
                  <button 
                    onClick={() => setIsDetailsOpen(false)}
                    className="p-2 hover:bg-slate-200 rounded-lg transition-all"
                  >
                    <XCircle size={20} className="text-slate-400" />
                  </button>
                </div>
              </div>

              {/* Modal Content */}
              <div className="flex-grow overflow-y-auto p-6 sm:p-8 print:p-0 print:overflow-visible">
                {/* Status Progress Bar */}
                <div className="mb-10 print:hidden">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">Order Lifecycle</h3>
                    <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border ${getStatusColor(selectedOrder.status)}`}>
                      Current State: {selectedOrder.status}
                    </span>
                  </div>
                  <div className="relative flex items-center justify-between">
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-0.5 bg-slate-100"></div>
                    <div 
                      className="absolute left-0 top-1/2 -translate-y-1/2 h-0.5 bg-luxury-gold transition-all duration-700" 
                      style={{ width: `${getStatusProgress(selectedOrder.status)}%` }}
                    ></div>
                    
                    <StatusStep label="Pending" active={isPastStatus(selectedOrder.status, OrderStatus.PENDING)} />
                    <StatusStep label="Confirmed" active={isPastStatus(selectedOrder.status, OrderStatus.CONFIRMED)} />
                    <StatusStep label="Processing" active={isPastStatus(selectedOrder.status, OrderStatus.PROCESSING)} />
                    <StatusStep label="Packed" active={isPastStatus(selectedOrder.status, OrderStatus.PACKED)} />
                    <StatusStep label="Shipped" active={isPastStatus(selectedOrder.status, OrderStatus.SHIPPED)} />
                    <StatusStep label="Delivered" active={isPastStatus(selectedOrder.status, OrderStatus.DELIVERED)} />
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Left Column: Items and Totals */}
                  <div className="lg:col-span-2 flex flex-col gap-8">
                    <section>
                      <h4 className="text-xs font-bold text-slate-900 uppercase tracking-widest mb-4 flex items-center gap-2">
                        <Package size={14} className="text-luxury-gold" />
                        <span>Order Items ({selectedOrder.items.length})</span>
                      </h4>
                      <div className="border border-slate-100 rounded-xl overflow-hidden bg-slate-50/30">
                        {selectedOrder.items.map((item, idx) => (
                          <div key={idx} className="p-4 flex items-center gap-4 border-b border-slate-100 last:border-0 bg-white hover:bg-slate-50/50 transition-all">
                            <div className="w-16 h-20 rounded-lg overflow-hidden flex-shrink-0 shadow-sm">
                              {item.productImage ? (
                                <img src={item.productImage} alt={item.productName} className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full bg-slate-100 flex items-center justify-center text-[10px] text-slate-400">No Image</div>
                              )}
                            </div>
                            <div className="flex-grow">
                              <h5 className="text-sm font-bold text-slate-900 line-clamp-1">{item.productName}</h5>
                              <div className="flex items-center gap-3 mt-1">
                                <span className="text-[10px] text-slate-500 font-medium">SKU: <span className="text-slate-800 font-mono">{item.sku}</span></span>
                                <span className="text-[10px] text-slate-500 font-medium">Color: <span className="text-slate-800">{item.selectedColor}</span></span>
                              </div>
                              <div className="flex items-center justify-between mt-2">
                                <span className="text-xs font-semibold text-slate-600">₹{item.price.toLocaleString()} × {item.quantity}</span>
                                <span className="text-sm font-bold text-slate-900">₹{(item.price * item.quantity).toLocaleString()}</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <section className="bg-slate-50/50 p-5 rounded-xl border border-slate-100">
                        <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Payment Summary</h4>
                        <div className="space-y-3">
                          <div className="flex justify-between text-sm text-slate-600">
                            <span>Subtotal</span>
                            <span className="font-semibold text-slate-900">₹{selectedOrder.subtotal.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between text-sm text-slate-600">
                            <span>Shipping</span>
                            <span className="font-semibold text-slate-900">₹{selectedOrder.shippingFee.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between text-sm text-red-600">
                            <span>Discount</span>
                            <span className="font-semibold">-₹{selectedOrder.discount.toLocaleString()}</span>
                          </div>
                          <div className="pt-3 border-t border-slate-200 flex justify-between">
                            <span className="text-sm font-bold text-slate-900 uppercase tracking-widest">Total</span>
                            <span className="text-lg font-bold text-luxury-gold">₹{selectedOrder.total.toLocaleString()}</span>
                          </div>
                          <div className="mt-4 p-3 bg-white border border-slate-200 rounded-lg flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <CreditCard size={14} className="text-slate-400" />
                              <span className="text-[10px] font-bold text-slate-500 uppercase">{selectedOrder.paymentMethod}</span>
                            </div>
                            <span className={`text-[10px] font-bold uppercase ${selectedOrder.paymentStatus === "Paid" ? "text-green-600" : "text-orange-600"}`}>
                              {selectedOrder.paymentStatus || "Pending"}
                            </span>
                          </div>
                        </div>
                      </section>

                      <section className="bg-slate-50/50 p-5 rounded-xl border border-slate-100 flex flex-col">
                        <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Admin Actions</h4>
                        <div className="grid grid-cols-2 gap-3 flex-grow">
                          {selectedOrder.status === OrderStatus.PENDING && (
                            <ActionButton onClick={() => updateStatus(selectedOrder.id, OrderStatus.CONFIRMED)} label="Confirm" color="bg-blue-600" icon={<CheckCircle size={14} />} disabled={isUpdating} />
                          )}
                          {selectedOrder.status === OrderStatus.CONFIRMED && (
                            <ActionButton onClick={() => updateStatus(selectedOrder.id, OrderStatus.PROCESSING)} label="Process" color="bg-indigo-600" icon={<RotateCcw size={14} />} disabled={isUpdating} />
                          )}
                          {selectedOrder.status === OrderStatus.PROCESSING && (
                            <ActionButton onClick={() => updateStatus(selectedOrder.id, OrderStatus.PACKED)} label="Pack" color="bg-teal-600" icon={<Package size={14} />} disabled={isUpdating} />
                          )}
                          {selectedOrder.status === OrderStatus.PACKED && (
                            <ActionButton onClick={() => updateStatus(selectedOrder.id, OrderStatus.SHIPPED)} label="Ship" color="bg-purple-600" icon={<Truck size={14} />} disabled={isUpdating} />
                          )}
                          {selectedOrder.status === OrderStatus.SHIPPED && (
                            <ActionButton onClick={() => updateStatus(selectedOrder.id, OrderStatus.DELIVERED)} label="Deliver" color="bg-green-600" icon={<ShoppingBag size={14} />} disabled={isUpdating} />
                          )}
                          
                          {selectedOrder.status !== OrderStatus.DELIVERED && selectedOrder.status !== OrderStatus.CANCELLED && (
                            <ActionButton onClick={() => updateStatus(selectedOrder.id, OrderStatus.CANCELLED)} label="Cancel" color="bg-red-600" icon={<XCircle size={14} />} disabled={isUpdating} />
                          )}
                          
                          {selectedOrder.status === OrderStatus.DELIVERED && (
                            <ActionButton onClick={() => updateStatus(selectedOrder.id, OrderStatus.RETURN_REQUESTED)} label="Initiate Return" color="bg-slate-800" icon={<RotateCcw size={14} />} disabled={isUpdating} />
                          )}

                          {selectedOrder.returnDetails && selectedOrder.returnDetails.status === "Pending" && (
                            <>
                              <ActionButton onClick={() => handleResolveReturn("Approved")} label="Approve Return" color="bg-blue-600" icon={<CheckCircle size={14} />} disabled={isUpdating} />
                              <ActionButton onClick={() => handleResolveReturn("Rejected")} label="Reject Return" color="bg-red-600" icon={<XCircle size={14} />} disabled={isUpdating} />
                            </>
                          )}

                          {selectedOrder.status === OrderStatus.RETURNED && (
                            <ActionButton onClick={() => handleResolveReturn("Completed")} label="Issue Refund" color="bg-green-600" icon={<CreditCard size={14} />} disabled={isUpdating} />
                          )}
                        </div>
                      </section>

                      <section className="bg-slate-50/50 p-5 rounded-xl border border-slate-100 md:col-span-2">
                        <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Internal Notes</h4>
                        <textarea 
                          className="w-full p-3 bg-white border border-slate-200 rounded-lg text-xs font-medium focus:outline-none focus:ring-1 focus:ring-luxury-gold/30 min-h-[100px]"
                          placeholder="Admin notes (not visible to customer)..."
                          defaultValue={selectedOrder.internalNotes || ""}
                          onBlur={(e) => handleUpdateNotes(e.target.value)}
                        />
                      </section>
                    </div>
                  </div>

                  {/* Right Column: Customer and Tracking */}
                  <div className="flex flex-col gap-6">
                    <section className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
                      <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                        <User size={14} className="text-luxury-gold" />
                        <span>Customer Profile</span>
                      </h4>
                      <div className="flex items-center gap-4 mb-5 pb-5 border-b border-slate-50">
                        <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-luxury-gold font-serif text-xl font-bold">
                          {selectedOrder.customerName.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900">{selectedOrder.customerName}</p>
                          <p className="text-[11px] text-slate-400 font-medium">Customer ID: {selectedOrder.userId.slice(0, 10)}</p>
                        </div>
                      </div>
                      <div className="space-y-4">
                        <div className="flex items-start gap-3">
                          <Mail size={16} className="text-slate-300 mt-0.5" />
                          <div className="flex flex-col">
                            <span className="text-[9px] font-bold text-slate-400 uppercase">Email Address</span>
                            <span className="text-xs font-semibold text-slate-700">{selectedOrder.customerEmail}</span>
                          </div>
                        </div>
                        <div className="flex items-start gap-3">
                          <Phone size={16} className="text-slate-300 mt-0.5" />
                          <div className="flex flex-col">
                            <span className="text-[9px] font-bold text-slate-400 uppercase">Phone Number</span>
                            <span className="text-xs font-semibold text-slate-700">{selectedOrder.customerPhone || "Not provided"}</span>
                          </div>
                        </div>
                      </div>
                    </section>

                    <section className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
                      <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                        <MapPin size={14} className="text-luxury-gold" />
                        <span>Delivery Info</span>
                      </h4>
                      <div className="space-y-4">
                        <div className="flex flex-col">
                          <span className="text-[9px] font-bold text-slate-400 uppercase mb-1">Shipping Address</span>
                          <p className="text-xs font-medium text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-100">
                            {selectedOrder.shippingAddress.street},<br />
                            {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state},<br />
                            {selectedOrder.shippingAddress.zipCode}, {selectedOrder.shippingAddress.country}
                          </p>
                        </div>

                        <div className="bg-white p-4 rounded-xl border border-slate-100">
                          <h5 className="text-[10px] font-bold text-slate-400 uppercase mb-3">Update Logistics</h5>
                          <form onSubmit={handleUpdateTracking} className="space-y-3">
                            <div>
                              <label className="text-[9px] font-bold text-slate-400 uppercase">Courier Service</label>
                              <input 
                                name="courier" 
                                defaultValue={selectedOrder.tracking?.courier || "BlueDart"} 
                                className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-100 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-luxury-gold/30"
                              />
                            </div>
                            <div>
                              <label className="text-[9px] font-bold text-slate-400 uppercase">Tracking Number</label>
                              <input 
                                name="trackingNumber" 
                                defaultValue={selectedOrder.tracking?.trackingNumber || ""} 
                                className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-100 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-luxury-gold/30"
                                placeholder="AWB-XXXXXXXXX"
                              />
                            </div>
                            <div>
                              <label className="text-[9px] font-bold text-slate-400 uppercase">Tracking URL</label>
                              <input 
                                name="trackingUrl" 
                                defaultValue={selectedOrder.tracking?.trackingUrl || ""} 
                                className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-100 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-luxury-gold/30"
                                placeholder="https://..."
                              />
                            </div>
                            <button 
                              type="submit" 
                              disabled={isUpdating}
                              className="w-full py-2 bg-luxury-black text-white text-[9px] font-bold uppercase tracking-widest rounded-lg hover:bg-luxury-gold transition-all"
                            >
                              Sync Tracking Info
                            </button>
                          </form>
                        </div>
                        
                        {selectedOrder.tracking && (
                          <div className="bg-luxury-gold/5 p-4 rounded-xl border border-luxury-gold/20">
                            <div className="flex items-center justify-between mb-3">
                              <span className="text-[9px] font-bold text-luxury-gold uppercase">Live Tracking</span>
                              <Truck size={14} className="text-luxury-gold" />
                            </div>
                            <div className="space-y-2">
                              <div className="flex justify-between">
                                <span className="text-[10px] text-slate-500">Courier</span>
                                <span className="text-[10px] font-bold text-slate-900">{selectedOrder.tracking.courier}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-[10px] text-slate-500">Number</span>
                                <span className="text-[10px] font-bold text-slate-900 font-mono">{selectedOrder.tracking.trackingNumber}</span>
                              </div>
                              <a 
                                href={selectedOrder.tracking.trackingUrl} 
                                target="_blank" 
                                rel="noreferrer"
                                className="flex items-center justify-center gap-2 w-full mt-3 py-2 bg-luxury-gold text-white text-[10px] font-bold uppercase rounded-lg shadow-sm"
                              >
                                <span>Track Order</span>
                                <ExternalLink size={12} />
                              </a>
                            </div>
                          </div>
                        )}
                      </div>
                    </section>

                    <section className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
                      <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                        <History size={14} className="text-luxury-gold" />
                        <span>Order Timeline</span>
                      </h4>
                      <div className="space-y-4 relative before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px before:bg-slate-100">
                        {selectedOrder.timeline?.map((event, i) => (
                          <div key={i} className="pl-6 relative">
                            <div className="absolute left-1 top-2 w-2 h-2 rounded-full bg-luxury-gold border-2 border-white shadow-sm ring-2 ring-luxury-gold/10"></div>
                            <p className="text-[11px] font-bold text-slate-900">{event.status}</p>
                            <p className="text-[10px] text-slate-500 mt-0.5">{event.description}</p>
                            <p className="text-[9px] text-slate-400 mt-1 font-medium">{new Date(event.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</p>
                          </div>
                        )) || (
                          <p className="text-[10px] text-slate-400 italic pl-6">No timeline events recorded</p>
                        )}
                      </div>
                    </section>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Packing Slip Modal */}
      <AnimatePresence>
        {isPackingSlipOpen && selectedOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm print:hidden">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col"
            >
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-widest">Generate Packing Slip</h3>
                <div className="flex items-center gap-2">
                  <button onClick={handlePrint} className="p-2 text-slate-600 hover:text-luxury-gold transition-colors"><Printer size={18} /></button>
                  <button onClick={() => setIsPackingSlipOpen(false)} className="p-2 text-slate-400 hover:text-red-500 transition-colors"><XCircle size={18} /></button>
                </div>
              </div>
              <div className="p-10 font-sans text-slate-900 overflow-y-auto max-h-[70vh]">
                <div className="text-center mb-8 pb-8 border-b-2 border-slate-900">
                  <h1 className="text-2xl font-serif font-bold tracking-tight">PACKING SLIP</h1>
                  <p className="text-xs text-slate-500 uppercase tracking-widest mt-1">Woven Banaras Atelier • Order #{selectedOrder.id.slice(0, 12)}</p>
                </div>
                <div className="grid grid-cols-2 gap-10 mb-10">
                  <div>
                    <h4 className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">Ship To:</h4>
                    <div className="text-sm font-bold">
                      <p>{selectedOrder.customerName}</p>
                      <p className="font-medium text-slate-600">{selectedOrder.shippingAddress.street}</p>
                      <p className="font-medium text-slate-600">{selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state}</p>
                      <p className="font-medium text-slate-600">{selectedOrder.shippingAddress.zipCode}</p>
                      <p className="mt-2 font-bold text-slate-900">{selectedOrder.customerPhone}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <h4 className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">Order Details:</h4>
                    <div className="text-sm font-bold">
                      <p>Date: {new Date(selectedOrder.createdAt).toLocaleDateString()}</p>
                      <p>Method: {selectedOrder.paymentMethod.toUpperCase()}</p>
                      <p className="mt-2 uppercase tracking-tighter text-luxury-gold">{selectedOrder.shippingMethod || "Standard Delivery"}</p>
                    </div>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full mb-10 border-collapse min-w-[500px]">
                    <thead>
                      <tr className="border-b-2 border-slate-900">
                        <th className="py-3 text-left text-[10px] font-black uppercase tracking-widest">Qty</th>
                        <th className="py-3 text-left text-[10px] font-black uppercase tracking-widest">Product Description</th>
                        <th className="py-3 text-right text-[10px] font-black uppercase tracking-widest">SKU</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedOrder.items.map((item, i) => (
                        <tr key={i} className="border-b border-slate-100">
                          <td className="py-4 text-sm font-bold">[{item.quantity}]</td>
                          <td className="py-4">
                            <p className="text-sm font-bold">{item.productName}</p>
                            <p className="text-[10px] text-slate-500 font-medium">{item.selectedColor}</p>
                          </td>
                          <td className="py-4 text-right text-xs font-mono">{item.sku}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {selectedOrder.internalNotes && (
                  <div className="mt-6 p-4 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                    <h5 className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1">Handling Notes:</h5>
                    <p className="text-xs font-medium text-slate-600">{selectedOrder.internalNotes}</p>
                  </div>
                )}
                <div className="mt-12 pt-10 border-t border-slate-100 text-center">
                  <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-300">Checked by Woven Banaras Quality Control</p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Hidden Print Content */}
      <div className="hidden print:block print-invoice-content p-10 font-sans text-slate-900">
        <div className="flex justify-between items-start border-b-2 border-slate-900 pb-8 mb-8">
          <div>
            <h1 className="text-3xl font-serif font-bold tracking-tighter">WOVEN BANARAS ATELIER</h1>
            <p className="text-sm font-medium text-slate-500 mt-1 italic">The Curated Luxury Saree House</p>
          </div>
          <div className="text-right">
            <h2 className="text-xl font-bold uppercase tracking-widest">Tax Invoice</h2>
            <p className="text-sm font-bold mt-1">Order ID: {selectedOrder?.id}</p>
            <p className="text-sm text-slate-500">Date: {new Date().toLocaleDateString()}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-20 mb-12">
          <div>
            <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3">Billing From</h3>
            <div className="text-xs space-y-1 font-medium">
              <p className="text-sm font-bold">Woven Banaras Atelier Pvt Ltd.</p>
              <p>Plot 42, Handloom Silk Estate</p>
              <p>Varanasi, Uttar Pradesh, 221001</p>
              <p>GSTIN: 09AAFCL9221L1Z0</p>
              <p>support@wovenbanaras.atelier</p>
            </div>
          </div>
          <div>
            <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3">Shipping To</h3>
            <div className="text-xs space-y-1 font-medium">
              <p className="text-sm font-bold">{selectedOrder?.customerName}</p>
              <p>{selectedOrder?.shippingAddress.street}</p>
              <p>{selectedOrder?.shippingAddress.city}, {selectedOrder?.shippingAddress.state}</p>
              <p>{selectedOrder?.shippingAddress.zipCode}, {selectedOrder?.shippingAddress.country}</p>
              <p>Phone: {selectedOrder?.customerPhone}</p>
            </div>
          </div>
        </div>

        <table className="w-full mb-12 border-collapse">
          <thead>
            <tr className="border-b-2 border-slate-200">
              <th className="py-4 text-left text-[10px] font-black uppercase tracking-widest">Product Details</th>
              <th className="py-4 text-center text-[10px] font-black uppercase tracking-widest">SKU</th>
              <th className="py-4 text-center text-[10px] font-black uppercase tracking-widest">Price</th>
              <th className="py-4 text-center text-[10px] font-black uppercase tracking-widest">Qty</th>
              <th className="py-4 text-right text-[10px] font-black uppercase tracking-widest">Total</th>
            </tr>
          </thead>
          <tbody>
            {selectedOrder?.items.map((item, i) => (
              <tr key={i} className="border-b border-slate-100">
                <td className="py-4">
                  <p className="text-sm font-bold">{item.productName}</p>
                  <p className="text-[10px] text-slate-500 italic">Color: {item.selectedColor}</p>
                </td>
                <td className="py-4 text-center text-xs font-mono">{item.sku}</td>
                <td className="py-4 text-center text-xs">₹{item.price.toLocaleString()}</td>
                <td className="py-4 text-center text-xs">{item.quantity}</td>
                <td className="py-4 text-right text-sm font-bold">₹{(item.price * item.quantity).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex justify-end">
          <div className="w-1/3 space-y-3">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Subtotal</span>
              <span className="font-bold">₹{selectedOrder?.subtotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Shipping ({selectedOrder?.shippingMethod || "Standard"})</span>
              <span className="font-bold">₹{selectedOrder?.shippingFee.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-xs text-red-600">
              <span className="font-bold uppercase tracking-tighter">Discount Applied</span>
              <span className="font-bold">-₹{selectedOrder?.discount.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-lg font-black border-t-2 border-slate-900 pt-4">
              <span className="uppercase tracking-tight">Grand Total</span>
              <span>₹{selectedOrder?.total.toLocaleString()}</span>
            </div>
            <div className="mt-8 pt-8 border-t border-slate-200">
              <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Payment Details</p>
              <div className="flex justify-between text-xs font-bold">
                <span>Method: {selectedOrder?.paymentMethod.toUpperCase()}</span>
                <span className="text-green-700">{selectedOrder?.paymentStatus === "Paid" ? "PAID IN FULL" : "PAYMENT PENDING"}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-20 text-center border-t border-slate-100 pt-10">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-[0.3em]">Thank you for choosing Woven Banaras Atelier</p>
          <p className="text-[9px] text-slate-300 mt-2 italic">This is a computer-generated document and requires no signature.</p>
        </div>
      </div>
    </div>
  );
};

// Subcomponents
const StatCard = ({ label, value, color, icon }: { label: string, value: string | number, color: string, icon: React.ReactNode }) => (
  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-luxury-gold/30 transition-all group">
    <div className="flex items-center justify-between mb-3">
      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</span>
      <div className={`p-1.5 bg-slate-50 rounded-lg text-slate-400 group-hover:text-luxury-gold transition-colors`}>
        {icon}
      </div>
    </div>
    <p className={`text-2xl font-serif font-bold ${color} tracking-tight`}>{value}</p>
  </div>
);

const ActionButton = ({ onClick, label, color, icon, disabled }: { onClick: () => void, label: string, color: string, icon: React.ReactNode, disabled?: boolean }) => (
  <button 
    onClick={onClick}
    disabled={disabled}
    className={`flex items-center justify-center gap-2 py-3 px-4 ${color} text-white text-[10px] font-bold uppercase tracking-widest rounded-lg shadow-sm hover:opacity-90 disabled:opacity-50 transition-all`}
  >
    {icon}
    <span>{label}</span>
  </button>
);

const StatusStep = ({ label, active }: { label: string, active: boolean }) => (
  <div className="relative z-10 flex flex-col items-center">
    <div className={`w-3 h-3 rounded-full border-2 transition-all duration-500 ${active ? "bg-luxury-gold border-luxury-gold scale-125 shadow-lg shadow-luxury-gold/30" : "bg-white border-slate-200"}`}></div>
    <span className={`text-[8px] font-bold uppercase tracking-widest mt-2 ${active ? "text-slate-900" : "text-slate-400"}`}>{label}</span>
  </div>
);

// Helpers
const getStatusProgress = (status: OrderStatus) => {
  const map: Record<string, number> = {
    "Pending Payment": 0,
    "Pending Confirmation": 10,
    "Paid": 25,
    "Processing": 50,
    "Shipped": 75,
    "Delivered": 100,
    "Cancelled": 0,
    "Refunded": 0,
  };
  return map[status] ?? 0;
};

const isPastStatus = (current: OrderStatus, step: OrderStatus) => {
  const steps = [
    OrderStatus.PENDING,
    OrderStatus.CONFIRMED,
    OrderStatus.PROCESSING,
    OrderStatus.PACKED,
    OrderStatus.SHIPPED,
    OrderStatus.DELIVERED
  ];
  const currentIndex = steps.indexOf(current);
  const stepIndex = steps.indexOf(step);
  return stepIndex <= currentIndex && currentIndex !== -1;
};
