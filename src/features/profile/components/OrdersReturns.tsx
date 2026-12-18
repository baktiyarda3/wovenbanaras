import React, { useState } from "react";
import { useApp } from "../../../core/providers/AppContext";
import { OrderStatus } from "../../../types";
import { ShoppingBag, ChevronRight, Truck, AlertTriangle, RefreshCw, XCircle, FileSpreadsheet } from "lucide-react";

export const OrdersReturns: React.FC = () => {
  const { user, orders, cancelOrder, requestReturn, addNotification } = useApp();

  // Filter orders to only show those belonging to the logged-in user
  const userOrders = orders.filter(o => o.customerEmail === user?.email);

  // Modal States
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState("");

  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returnReason, setReturnReason] = useState("Fabric Quality Mismatch");
  const [returnNotes, setReturnNotes] = useState("");
  const [returnType, setReturnType] = useState<"refund" | "exchange">("refund");
  const [refundMethod, setRefundMethod] = useState<any>("Original Payment Mode");

  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!user) return null;

  const handleCancelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrderId) return;
    setIsSubmitting(true);
    try {
      await cancelOrder(selectedOrderId, cancelReason);
      addNotification("Order Cancelled", "Your bespoke booking request has been successfully retracted.", "system");
      setShowCancelModal(false);
      setCancelReason("");
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReturnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrderId) return;
    setIsSubmitting(true);
    try {
      await requestReturn(selectedOrderId, {
        reason: returnReason,
        notes: returnNotes || null,
        type: returnType,
        refundMethod
      });
      addNotification("Return Dispatched", "Your custom handloom return or exchange pickup request has been logged.", "system");
      setShowReturnModal(false);
      setReturnNotes("");
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadgeClass = (status: OrderStatus) => {
    switch (status) {
      case OrderStatus.PENDING:
        return "bg-amber-50 text-amber-700 border-amber-200";
      case OrderStatus.PROCESSING:
      case OrderStatus.CONFIRMED:
      case OrderStatus.PACKED:
        return "bg-blue-50 text-blue-700 border-blue-200";
      case OrderStatus.SHIPPED:
      case OrderStatus.OUT_FOR_DELIVERY:
        return "bg-indigo-50 text-indigo-700 border-indigo-200";
      case OrderStatus.DELIVERED:
        return "bg-green-50 text-green-700 border-green-200";
      case OrderStatus.CANCELLED:
        return "bg-red-50 text-red-600 border-red-200";
      case OrderStatus.RETURN_REQUESTED:
      case OrderStatus.RETURNED:
      case OrderStatus.EXCHANGED:
        return "bg-purple-50 text-purple-700 border-purple-200";
      default:
        return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  return (
    <div className="space-y-6 animate-fade-in font-sans">
      <div className="pb-4 border-b border-luxury-border/60">
        <h3 className="text-xs font-serif tracking-[0.25em] text-luxury-black font-bold uppercase flex items-center gap-2">
          <span>MY ATELIER DISPATCH LOGS</span>
        </h3>
        <p className="text-[10px] text-gray-400 mt-1">Review live handloom weaving state, shipping manifests, and custom returns.</p>
      </div>

      {userOrders.length === 0 ? (
        <div className="py-16 text-center border-2 border-dashed border-luxury-border/60 rounded-2xl bg-luxury-cream/5">
          <ShoppingBag size={24} className="text-gray-300 mx-auto mb-3 animate-bounce" />
          <span className="text-[10px] tracking-[0.25em] font-bold text-gray-400 uppercase">NO BOOKINGS RECORDED</span>
          <p className="text-xs text-gray-400 mt-1 max-w-xs mx-auto">You have not registered any handloom saree commissions under this profile.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {userOrders.map(order => {
            const canCancel = [OrderStatus.PENDING, OrderStatus.PROCESSING, OrderStatus.CONFIRMED].includes(order.status);
            const canReturn = order.status === OrderStatus.DELIVERED;

            return (
              <div key={order.id} className="border border-luxury-border rounded-2xl bg-white p-5 space-y-4 shadow-xs hover:shadow-md transition-all">
                {/* Order Top Summary */}
                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 pb-3 border-b border-luxury-border/30">
                  <div>
                    <span className="text-[8px] tracking-widest text-gray-400 font-bold block">ID: {order.id.slice(0, 12).toUpperCase()}</span>
                    <span className="text-xs text-gray-500 font-semibold block mt-0.5">Commissioned on: {new Date(order.createdAt).toLocaleDateString()}</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className={`px-2.5 py-1 text-[8px] font-bold tracking-widest uppercase border rounded-full ${getStatusBadgeClass(order.status)}`}>
                      {order.status}
                    </span>
                    <span className="font-mono text-xs font-bold text-luxury-black">₹{order.total.toLocaleString()}</span>
                  </div>
                </div>

                {/* Products Grid */}
                <div className="divide-y divide-luxury-border/20">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="py-3 flex gap-4 items-center">
                      <div className="w-12 h-16 bg-gray-50 border border-luxury-border/40 rounded overflow-hidden shrink-0">
                        {item.productImage ? (
                          <img src={item.productImage} alt={item.productName} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-luxury-cream/10 flex items-center justify-center text-[10px] text-gray-400">No Img</div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-serif text-xs font-bold text-luxury-black tracking-wide truncate">{item.productName}</h4>
                        <span className="text-[9px] text-gray-400 block mt-0.5 uppercase tracking-wider">
                          Colorway: {typeof item.selectedColor === 'object' && item.selectedColor !== null ? (item.selectedColor as any)?.name : (item.selectedColor || "Bespoke")} | Qty: {item.quantity}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Cancel / Return Actions */}
                {(canCancel || canReturn) && (
                  <div className="pt-3 border-t border-luxury-border/30 flex justify-end gap-3">
                    {canCancel && (
                      <button
                        onClick={() => {
                          setSelectedOrderId(order.id);
                          setShowCancelModal(true);
                        }}
                        className="py-1.5 px-4 border border-red-200 hover:bg-red-50 hover:border-red-400 text-red-600 font-bold text-[9px] tracking-widest uppercase transition-colors"
                      >
                        Retract Commission
                      </button>
                    )}
                    {canReturn && (
                      <button
                        onClick={() => {
                          setSelectedOrderId(order.id);
                          setShowReturnModal(true);
                        }}
                        className="py-1.5 px-4 border border-luxury-black bg-luxury-black hover:bg-luxury-gold hover:border-luxury-gold text-white hover:text-luxury-black font-bold text-[9px] tracking-widest uppercase transition-colors"
                      >
                        Bespoke Return / Exchange
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Cancel Order Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in font-sans">
          <form onSubmit={handleCancelSubmit} className="bg-white max-w-sm w-full p-6 border border-luxury-border shadow-2xl rounded-xl space-y-4">
            <div className="pb-2 border-b border-luxury-border/40">
              <h4 className="text-xs font-serif font-bold tracking-widest text-red-600 uppercase">RETRACT WEAVING COMMISSION</h4>
            </div>

            <p className="text-xs text-gray-500 leading-relaxed font-light">
              Are you certain you wish to cancel this saree's dispatch? Once retracted, your assigned artisan weaving loom slot will be unassigned.
            </p>

            <div>
              <label className="text-[8px] tracking-widest text-gray-400 uppercase font-bold block mb-1.5">REASON FOR RETRACTION</label>
              <textarea
                required
                rows={3}
                value={cancelReason}
                onChange={e => setCancelReason(e.target.value)}
                placeholder="Please share why you've selected to retract this loom assignment..."
                className="w-full border border-luxury-border p-2 text-xs text-luxury-black bg-white focus:outline-none focus:border-red-500 rounded"
              />
            </div>

            <div className="flex gap-4">
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white text-[9px] font-bold uppercase tracking-widest transition-colors flex items-center justify-center gap-1.5"
              >
                <XCircle size={12} />
                <span>CONFIRM RETRACTION</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCancelModal(false);
                  setCancelReason("");
                }}
                className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-600 text-[9px] tracking-widest font-bold uppercase transition-colors"
              >
                KEEP ALIVE
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Request Return Modal */}
      {showReturnModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in font-sans">
          <form onSubmit={handleReturnSubmit} className="bg-white max-w-md w-full p-6 border border-luxury-border shadow-2xl rounded-xl space-y-4">
            <div className="pb-2 border-b border-luxury-border/40">
              <h4 className="text-xs font-serif font-bold tracking-widest text-luxury-black uppercase">BESPOKE RETURN OR EXCHANGE FORM</h4>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* Type selector */}
              <div>
                <label className="text-[8px] tracking-widest text-gray-400 uppercase font-bold block mb-1">OPERATION TYPE</label>
                <select
                  value={returnType}
                  onChange={e => setReturnType(e.target.value as any)}
                  className="w-full border border-luxury-border px-2.5 py-2 text-xs text-luxury-black focus:outline-none focus:border-luxury-gold bg-white"
                >
                  <option value="refund">Refund Return</option>
                  <option value="exchange">Exchange Allocation</option>
                </select>
              </div>

              {/* Refund Method */}
              {returnType === "refund" && (
                <div>
                  <label className="text-[8px] tracking-widest text-gray-400 uppercase font-bold block mb-1">REFUND CREDIT TARGET</label>
                  <select
                    value={refundMethod}
                    onChange={e => setRefundMethod(e.target.value as any)}
                    className="w-full border border-luxury-border px-2.5 py-2 text-xs text-luxury-black focus:outline-none focus:border-luxury-gold bg-white"
                  >
                    <option value="Original Payment Mode">Original Mode</option>
                    <option value="Atelier Credit Wallet">Atelier Wallet (+500 Bonus)</option>
                  </select>
                </div>
              )}
            </div>

            <div>
              <label className="text-[8px] tracking-widest text-gray-400 uppercase font-bold block mb-1">REASON SELECTION</label>
              <select
                value={returnReason}
                onChange={e => setReturnReason(e.target.value)}
                className="w-full border border-luxury-border px-2.5 py-2 text-xs text-luxury-black focus:outline-none focus:border-luxury-gold bg-white"
              >
                <option value="Fabric Quality Mismatch">Fabric Quality Mismatch</option>
                <option value="Color Shading Variation">Color Shading Variation</option>
                <option value="Loom Weave Defect">Loom Weave Defect</option>
                <option value="Delivery Box Damage">Delivery Box Damage</option>
                <option value="Other">Other Reason (Detail Below)</option>
              </select>
            </div>

            <div>
              <label className="text-[8px] tracking-widest text-gray-400 uppercase font-bold block mb-1.5">DETAILED PATRON FEEDBACK</label>
              <textarea
                rows={3}
                value={returnNotes}
                onChange={e => setReturnNotes(e.target.value)}
                placeholder="Please describe the weave or fit concern in detail..."
                className="w-full border border-luxury-border p-2 text-xs text-luxury-black bg-white focus:outline-none focus:border-luxury-gold rounded"
              />
            </div>

            <div className="flex gap-4 pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-grow py-3 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black text-[9px] tracking-widest font-bold uppercase transition-colors flex items-center justify-center gap-1.5"
              >
                <RefreshCw size={12} className={isSubmitting ? "animate-spin" : ""} />
                <span>INITIATE Bespoke RETURN</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowReturnModal(false);
                  setReturnNotes("");
                }}
                className="px-5 py-3 bg-gray-100 hover:bg-gray-200 text-gray-600 text-[9px] tracking-widest font-bold uppercase transition-colors"
              >
                CANCEL
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
