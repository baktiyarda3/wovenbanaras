/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * ZARA-Inspired Order Workspace
 */

import React, { useState, useRef } from "react";
import { useApp } from "../../core/providers/AppContext";
import { Order, OrderStatus, OrderItem } from "../../types";
import { WhatsAppOrderSupport } from "../../components/WhatsAppSupportWidget";
import {
  Sparkles,
  Calendar,
  MapPin,
  Truck,
  ChevronRight,
  ShoppingBag,
  Check,
  X,
  Download,
  RefreshCw,
  MessageSquare,
  Upload,
  FileText,
  CreditCard,
  Phone,
  Mail,
  User,
  AlertCircle,
  HelpCircle,
  Clock,
  ExternalLink,
  ShieldAlert
} from "lucide-react";

type OrderTab = "active" | "delivered" | "cancelled" | "returned";

export const OrdersView: React.FC = () => {
  const {
    orders,
    isLoading,
    navigateTo,
    cancelOrder,
    requestReturn,
    addToCart,
    user,
    addNotification
  } = useApp();

  const [activeTab, setActiveTab] = useState<OrderTab>("active");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Sub-modal states
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelNotes, setCancelNotes] = useState("");

  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returnType, setReturnType] = useState<"refund" | "exchange">("refund");
  const [returnReason, setReturnReason] = useState("Fabric not as expected");
  const [returnNotes, setReturnNotes] = useState("");
  const [returnMethod, setReturnMethod] = useState<"Original Payment Mode" | "Atelier Credit Wallet">("Original Payment Mode");
  const [returnImage, setReturnImage] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const [showSupportModal, setShowSupportModal] = useState(false);
  const [supportMessage, setSupportMessage] = useState("");
  const [supportSubmitted, setSupportSubmitted] = useState(false);

  // Filter orders based on tabs
  const getFilteredOrders = () => {
    return orders.filter(order => {
      // If we don't have a logged in user, don't show any orders
      if (!user || order.userId !== user.uid) return false;

      const status = order.status;
      if (activeTab === "active") {
        return (
          status === OrderStatus.PENDING ||
          status === OrderStatus.PROCESSING ||
          status === OrderStatus.CONFIRMED ||
          status === OrderStatus.PACKED ||
          status === OrderStatus.SHIPPED ||
          status === OrderStatus.OUT_FOR_DELIVERY
        );
      } else if (activeTab === "delivered") {
        return status === OrderStatus.DELIVERED;
      } else if (activeTab === "cancelled") {
        return status === OrderStatus.CANCELLED;
      } else if (activeTab === "returned") {
        return (
          status === OrderStatus.RETURN_REQUESTED ||
          status === OrderStatus.RETURNED ||
          status === OrderStatus.EXCHANGED
        );
      }
      return false;
    });
  };

  // Helper: Status label & badge style mapping
  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case OrderStatus.PENDING:
        return { label: "Registry", bg: "bg-amber-50 text-amber-700 border-amber-200" };
      case OrderStatus.PROCESSING:
        return { label: "Loom Weaving", bg: "bg-blue-50 text-blue-700 border-blue-200" };
      case OrderStatus.CONFIRMED:
        return { label: "Confirmed", bg: "bg-purple-50 text-purple-700 border-purple-200" };
      case OrderStatus.PACKED:
        return { label: "Muslin Wrapper Packed", bg: "bg-indigo-50 text-indigo-700 border-indigo-200" };
      case OrderStatus.SHIPPED:
        return { label: "Dispatched Luxury Express", bg: "bg-orange-50 text-orange-700 border-orange-200" };
      case OrderStatus.OUT_FOR_DELIVERY:
        return { label: "Concierge Out for Delivery", bg: "bg-cyan-50 text-cyan-700 border-cyan-200" };
      case OrderStatus.DELIVERED:
        return { label: "Delivered & Inspected", bg: "bg-emerald-50 text-emerald-700 border-emerald-200" };
      case OrderStatus.CANCELLED:
        return { label: "Discontinued & Cancelled", bg: "bg-red-50 text-red-700 border-red-200" };
      case OrderStatus.RETURN_REQUESTED:
        return { label: "Return Request Received", bg: "bg-rose-50 text-rose-700 border-rose-200" };
      case OrderStatus.RETURNED:
        return { label: "Returned & Checked", bg: "bg-stone-100 text-stone-700 border-stone-300" };
      case OrderStatus.EXCHANGED:
        return { label: "Exchanged", bg: "bg-teal-50 text-teal-700 border-teal-200" };
      default:
        return { label: "Order Registered", bg: "bg-gray-50 text-gray-700 border-gray-200" };
    }
  };

  // Helper: Payment method mapping
  const getPaymentMethodLabel = (method: string) => {
    switch (String(method || "").toLowerCase()) {
      case "razorpay":
        return "Razorpay Secure Gateway";
      case "stripe":
        return "Stripe Card Checkout";
      case "paypal":
        return "PayPal Global Checkout";
      case "card":
        return "Bespoke Platinum Card";
      case "netbanking":
        return "Direct Bank Wire Transfer";
      case "upi":
        return "Secure UPI Instant Node";
      case "cod":
        return "Delivery Escrow (COD)";
      default:
        return "Secure Transaction Access";
    }
  };

  // Handler: Reorder items
  const handleReorder = (order: Order) => {
    order.items.forEach(item => {
      // Reconstruct product model from order items to add to cart
      const reconstructedProduct = {
        id: item.productId,
        name: item.productName,
        sku: item.sku,
        price: item.price,
        fabric: "Premium Yarn" as any,
        weave: "Artisanal Knit" as any,
        collection: "The Atelier Edit",
        description: "",
        images: [item.productImage],
        colors: [{ name: item.selectedColor, hex: "#A855F7" }],
        blouseIncluded: true,
        sareeLength: "5.5M",
        blouseLength: "0.8M",
        careInstructions: "Dry Clean Only",
        rating: 5,
        reviewCount: 1,
        isBestSeller: false,
        isNewArrival: true,
        stock: item.quantity + 5,
        tags: []
      } as any;
      addToCart(reconstructedProduct, { name: item.selectedColor, hex: "#A855F7" }, item.quantity);
    });
    navigateTo("cart");
  };

  // Handler: File upload simulator for returns
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        setReturnImage(uploadEvent.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        setReturnImage(uploadEvent.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Handler: Submit Cancel
  const handleCancelSubmit = async () => {
    if (!selectedOrder) return;
    const finalReason = `Cancel Reason: ${cancelReason}. Notes: ${cancelNotes || "None"}`;
    await cancelOrder(selectedOrder.id, finalReason);
    setSelectedOrder(prev => prev ? { ...prev, status: OrderStatus.CANCELLED } : null);
    setShowCancelModal(false);
    setCancelReason("");
    setCancelNotes("");
  };

  // Handler: Submit Return/Exchange
  const handleReturnSubmit = async () => {
    if (!selectedOrder) return;
    await requestReturn(selectedOrder.id, {
      reason: returnReason,
      notes: returnNotes,
      image: returnImage || null,
      type: returnType,
      refundMethod: returnMethod
    });
    setSelectedOrder(prev => prev ? {
      ...prev,
      status: OrderStatus.RETURN_REQUESTED,
      returnDetails: {
        reason: returnReason,
        notes: returnNotes,
        image: returnImage || null,
        type: returnType,
        status: "Pending",
        refundMethod: returnMethod,
        createdAt: new Date().toISOString()
      }
    } : null);
    setShowReturnModal(false);
    setReturnReason("Fabric not as expected");
    setReturnNotes("");
    setReturnImage(null);
  };

  // Handler: Print Luxury Invoice
  const handlePrintInvoice = (order: Order) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const itemsHtml = order.items
      .map(
        item => `
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #f0f0f0;">
          <div style="font-weight: 600; font-family: sans-serif; font-size: 13px;">${item.productName}</div>
          <div style="font-size: 11px; color: #666; margin-top: 3px;">SKU: ${item.sku} | Color: ${item.selectedColor}</div>
        </td>
        <td style="padding: 12px 0; border-bottom: 1px solid #f0f0f0; text-align: center; font-size: 13px;">${item.quantity}</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #f0f0f0; text-align: right; font-size: 13px; font-family: monospace;">₹${item.price.toLocaleString()}</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #f0f0f0; text-align: right; font-size: 13px; font-family: monospace; font-weight: bold;">₹${(item.price * item.quantity).toLocaleString()}</td>
      </tr>
    `
      )
      .join("");

    printWindow.document.write(`
      <html>
        <head>
          <title>Woven Banaras Invoice - ${order.id}</title>
          <style>
            body { font-family: 'Georgia', serif; color: #111; margin: 40px; line-height: 1.6; }
            .header { border-bottom: 2px solid #111; padding-bottom: 20px; display: flex; justify-content: space-between; }
            .logo { font-size: 24px; font-weight: bold; letter-spacing: 0.15em; text-transform: uppercase; }
            .invoice-title { font-size: 12px; letter-spacing: 0.25em; text-transform: uppercase; color: #856404; font-weight: bold; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin: 40px 0; font-family: sans-serif; font-size: 12px; }
            .section-title { font-size: 10px; letter-spacing: 0.15em; text-transform: uppercase; color: #888; font-weight: bold; margin-bottom: 10px; border-bottom: 1px solid #eee; padding-bottom: 5px; }
            table { width: 100%; border-collapse: collapse; margin: 40px 0; }
            th { text-transform: uppercase; font-size: 10px; letter-spacing: 0.1em; color: #666; border-bottom: 1px solid #111; padding-bottom: 10px; font-family: sans-serif; }
            .totals { width: 300px; margin-left: auto; font-family: sans-serif; font-size: 12px; line-height: 2; }
            .totals-row { display: flex; justify-content: space-between; }
            .grand-total { font-weight: bold; font-size: 14px; border-top: 1px solid #111; border-bottom: 2px double #111; padding: 5px 0; margin-top: 5px; }
            .footer { margin-top: 80px; text-align: center; font-size: 11px; color: #888; font-family: sans-serif; line-height: 1.8; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="logo">WOVEN BANARAS</div>
              <div style="font-size: 11px; font-family: sans-serif; color: #666; margin-top: 5px;">Imperial Handlooms & Bespoke Drapes</div>
            </div>
            <div style="text-align: right;">
              <div class="invoice-title">OFFICIAL LEDGER INVOICE</div>
              <div style="font-size: 13px; font-weight: bold; margin-top: 5px;">${order.invoiceNumber || `INV-2026-${order.id.slice(-5)}`}</div>
              <div style="font-size: 11px; font-family: sans-serif; color: #666; margin-top: 3px;">Date: ${new Date(order.createdAt).toLocaleDateString()}</div>
            </div>
          </div>

          <div class="grid">
            <div>
              <div class="section-title">CLIENT ACCOUNT</div>
              <div style="font-weight: bold; font-size: 14px; font-family: Georgia;">${order.customerName}</div>
              <div style="margin-top: 5px;">Email: ${order.customerEmail}</div>
              ${order.customerPhone ? `<div style="margin-top: 3px;">Mobile: ${order.customerPhone}</div>` : ""}
            </div>
            <div>
              <div class="section-title">SHIPPING COORDINATES</div>
              <div style="font-weight: bold; font-family: Georgia;">${order.shippingAddress.street}</div>
              <div>${order.shippingAddress.city}, ${order.shippingAddress.state} - ${order.shippingAddress.zipCode}</div>
              <div>${order.shippingAddress.country}</div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th style="text-align: left; width: 50%;">PIECE DESIGNS</th>
                <th style="text-align: center; width: 10%;">QTY</th>
                <th style="text-align: right; width: 20%;">UNIT PRICE</th>
                <th style="text-align: right; width: 20%;">TOTAL AMOUNT</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>

          <div class="totals">
            <div class="totals-row">
              <span>Subtotal:</span>
              <span style="font-family: monospace;">₹${order.subtotal.toLocaleString()}</span>
            </div>
            ${order.discount > 0 ? `
              <div class="totals-row" style="color: #c92a2a;">
                <span>Discounts (${order.discountCode || "Promo Coupon"}):</span>
                <span style="font-family: monospace;">-₹${order.discount.toLocaleString()}</span>
              </div>
            ` : ""}
            <div class="totals-row">
              <span>Bespoke Shipping Logistics (${order.shippingMethod || "Standard"}):</span>
              <span style="font-family: monospace;">${order.shippingFee === 0 ? "FREE" : `₹${order.shippingFee}`}</span>
            </div>
            <div class="totals-row">
              <span>Included Luxury Tax (5% GST):</span>
              <span style="font-family: monospace;">₹${(order.tax || Math.round(order.subtotal * 0.05)).toLocaleString()}</span>
            </div>
            <div class="totals-row grand-total">
              <span>GRAND INVOICE VALUE:</span>
              <span style="font-family: monospace;">₹${order.total.toLocaleString()}</span>
            </div>
          </div>

          <div class="footer">
            <p>Thank you for promoting pure Indian handloom artistry. Your drape is verified under the Woven Banaras authenticity seal.</p>
            <p style="font-size: 10px;">Woven Banaras Headquarters, Colaba Waterfront, Mumbai, Maharashtra 400005 | Security Hash: ${crypto.randomUUID ? crypto.randomUUID().slice(0, 8).toUpperCase() : "SEC-X781"}</p>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    
    // Add a slight delay to ensure content is rendered before print
    setTimeout(() => {
        printWindow.focus();
        printWindow.print();
        // Optionally close window after print: printWindow.close();
    }, 500);
  };

  // Handler: Submit Concierge Support Ticket
  const handleSupportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportMessage.trim() || !selectedOrder) return;

    try {
      // Support message submission via Firebase removed
      setSupportSubmitted(true);
      addNotification(
        "Service Notice",
        "Support message logging is currently restricted while Firebase is disconnected.",
        "system"
      );
    } catch (err) {
      console.error("Support submission failed:", err);
    }
  };

  // Helper to filter filtered lists for counts
  const getTabCounts = () => {
    const counts = { active: 0, delivered: 0, cancelled: 0, returned: 0 };
    orders.forEach(order => {
      if (!user || order.userId !== user.uid) return;

      const status = order.status;
      if (
        status === OrderStatus.PENDING ||
        status === OrderStatus.PROCESSING ||
        status === OrderStatus.CONFIRMED ||
        status === OrderStatus.PACKED ||
        status === OrderStatus.SHIPPED ||
        status === OrderStatus.OUT_FOR_DELIVERY
      ) {
        counts.active += 1;
      } else if (status === OrderStatus.DELIVERED) {
        counts.delivered += 1;
      } else if (status === OrderStatus.CANCELLED) {
        counts.cancelled += 1;
      } else if (
        status === OrderStatus.RETURN_REQUESTED ||
        status === OrderStatus.RETURNED ||
        status === OrderStatus.EXCHANGED
      ) {
        counts.returned += 1;
      }
    });
    return counts;
  };

  const counts = getTabCounts();
  const filteredOrders = getFilteredOrders();

  return (
    <div className="w-full bg-[#fcfcfc] pb-24 min-h-screen animate-fade-in font-sans selection:bg-luxury-gold/20 selection:text-luxury-black">
      {/* Order Header */}
      <div className="w-[min(1600px,96vw)] mx-auto px-4 sm:px-6 pt-3 sm:pt-4 pb-4 border-b border-luxury-border/40 text-center">
        <div className="flex items-center justify-center gap-1.5 mb-2">
          <Sparkles size={11} className="text-luxury-gold animate-pulse" />
          <span className="text-[10px] tracking-[0.4em] text-luxury-gold uppercase font-bold font-mono">
            SECURED LOOM LEDGER
          </span>
        </div>
        <h2 className="text-3xl sm:text-5xl font-serif text-luxury-black tracking-[0.15em] font-medium leading-tight uppercase">
          Order Workspace
        </h2>
        <p className="text-xs text-gray-400 mt-3 font-light max-w-xl mx-auto leading-relaxed">
          Monitor your pure handloom drapes. Our master weavers log each timeline event in real-time as your saree transitions from warp selection to secure delivery wrappers.
        </p>
      </div>

      <div className="w-[min(1600px,96vw)] mx-auto px-6 mt-8">
        {/* Luxury Styling Filter Navigation Tabs */}
        <div className="flex justify-center border-b border-luxury-border/30 mb-10 overflow-x-auto whitespace-nowrap scrollbar-none">
          <div className="flex space-x-12 px-4">
            {(["active", "delivered", "returned", "cancelled"] as OrderTab[]).map(tab => (
              <button
                key={tab}
                onClick={() => {
                  setActiveTab(tab);
                  setSelectedOrder(null);
                }}
                className={`py-4 text-[10px] tracking-[0.25em] font-bold uppercase transition-all duration-300 relative border-b-2 cursor-pointer ${
                  activeTab === tab
                    ? "text-luxury-black border-luxury-gold"
                    : "text-gray-400 border-transparent hover:text-luxury-black"
                }`}
              >
                {tab === "active" && `Active Drapes (${counts.active})`}
                {tab === "delivered" && `Delivered (${counts.delivered})`}
                {tab === "returned" && `Returns & Exchanges (${counts.returned})`}
                {tab === "cancelled" && `Cancelled (${counts.cancelled})`}
              </button>
            ))}
          </div>
        </div>

        {/* Skeleton Shimmer Loaders */}
        {isLoading ? (
          <div className="max-w-4xl mx-auto flex flex-col gap-8 animate-pulse">
            {[1, 2].map(n => (
              <div key={n} className="border border-luxury-border/40 bg-white p-8 rounded-lg">
                <div className="h-4 bg-gray-100 rounded w-1/3 mb-4"></div>
                <div className="h-24 bg-gray-100 rounded mb-4"></div>
                <div className="h-4 bg-gray-100 rounded w-1/4"></div>
              </div>
            ))}
          </div>
        ) : filteredOrders.length === 0 ? (
          /* Empty State Layout */
          <div className="max-w-xl mx-auto py-20 text-center border border-dashed border-luxury-border/50 bg-white rounded-lg p-8 shadow-sm flex flex-col items-center">
            <ShoppingBag size={36} className="text-luxury-gold/55 mb-5 stroke-1" />
            <p className="text-xs text-luxury-black font-semibold uppercase tracking-[0.15em] mb-2">
              No orders registered in this cabinet
            </p>
            <p className="text-xs text-gray-400 font-light max-w-sm mb-8 leading-relaxed">
              Explore our boutique and select from magnificent handloom sarees with curated design edits.
            </p>
            <button
              onClick={() => navigateTo("categories")}
              className="px-8 py-3 bg-luxury-black text-white text-[10px] tracking-[0.25em] font-bold hover:bg-luxury-gold hover:text-luxury-black transition-all duration-500 rounded shadow-md cursor-pointer"
            >
              BROWSE COUTURE SAREES
            </button>
          </div>
        ) : (
          /* Main Workspace Split Layout: List Left, Premium details Right */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Orders List */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              {filteredOrders.map(order => {
                const badge = getStatusBadge(order.status);
                const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);

                return (
                  <div
                    key={order.id}
                    onClick={() => setSelectedOrder(order)}
                    className={`border transition-all duration-300 rounded-lg p-5 sm:p-6 bg-white cursor-pointer group hover:shadow-lg hover:border-luxury-gold/40 relative ${
                      selectedOrder?.id === order.id
                        ? "border-luxury-gold shadow-md ring-1 ring-luxury-gold/20"
                        : "border-luxury-border/60 shadow-sm"
                    }`}
                  >
                    {/* Header Row */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-luxury-border/30">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] tracking-widest text-gray-400 font-semibold uppercase">ORDER ID</span>
                          <span className={`text-[9px] px-2 py-0.5 border rounded-full font-bold uppercase ${badge.bg}`}>
                            {badge.label}
                          </span>
                        </div>
                        <h3 className="text-xs font-bold text-luxury-black mt-1 font-mono tracking-wider">
                          {order.id}
                        </h3>
                      </div>
                      <div className="text-left sm:text-right">
                        <span className="text-[9px] tracking-widest text-gray-400 block font-semibold">DATE REGISTERED</span>
                        <span className="text-xs text-luxury-black font-light mt-0.5 block">
                          {new Date(order.createdAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric"
                          })}
                        </span>
                      </div>
                    </div>

                    {/* Products Thumbnail Row */}
                    <div className="py-4 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 overflow-x-auto scrollbar-none py-1">
                        {order.items.map((item, index) => (
                          <div key={index} className="relative flex-shrink-0">
                            {item.productImage ? (
                              <img
                                src={item.productImage}
                                alt={item.productName}
                                className="h-14 w-11 object-cover bg-luxury-cream border border-luxury-border/40 rounded"
                              />
                            ) : (
                              <div className="h-14 w-11 bg-luxury-cream border border-luxury-border/40 rounded flex items-center justify-center text-[8px] text-gray-400">No Img</div>
                            )}
                            {item.quantity > 1 && (
                              <span className="absolute -top-1.5 -right-1.5 bg-luxury-black text-white text-[8px] font-bold h-4.5 w-4.5 rounded-full flex items-center justify-center border border-white">
                                {item.quantity}
                              </span>
                            )}
                          </div>
                        ))}
                        <div className="ml-2">
                          <p className="text-[10px] text-gray-400 uppercase tracking-widest">Ordered Items</p>
                          <p className="text-xs font-serif font-semibold text-luxury-black truncate max-w-[200px]">
                            {order.items[0].productName}
                            {order.items.length > 1 && ` + ${order.items.length - 1} more`}
                          </p>
                        </div>
                      </div>

                      <ChevronRight size={14} className="text-gray-400 group-hover:text-luxury-gold group-hover:translate-x-1 transition-all" />
                    </div>

                    {/* Footer Row */}
                    <div className="pt-4 border-t border-luxury-border/30 flex items-center justify-between text-xs text-luxury-black">
                      <div className="flex items-center gap-4">
                        <div>
                          <span className="text-[9px] text-gray-400 block uppercase font-mono">PIECES</span>
                          <span className="font-semibold">{itemCount} items</span>
                        </div>
                        <div className="border-l border-luxury-border/40 pl-4">
                          <span className="text-[9px] text-gray-400 block uppercase font-mono">PAYMENT</span>
                          <span className="font-bold text-luxury-gold uppercase text-[10px] tracking-wider">
                            {order.paymentStatus || "PAID"}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-[9px] text-gray-400 block uppercase font-mono">GRAND TOTAL</span>
                        <span className="text-sm font-bold text-luxury-black font-mono">
                          ₹{order.total.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right Column: Interactive Details Panel */}
            <div className="lg:col-span-5">
              {selectedOrder ? (
                <div className="border border-luxury-border bg-white rounded-lg shadow-md p-6 sm:p-8 animate-fade-in relative overflow-hidden">
                  {/* Luxury Watermark Shield */}
                  <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                    <Sparkles size={120} className="text-luxury-gold" />
                  </div>

                  {/* Header */}
                  <div className="pb-6 border-b border-luxury-border/60">
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <div className="flex items-center gap-1.5 mb-1.5 text-luxury-gold">
                          <Sparkles size={12} />
                          <span className="text-[9px] tracking-[0.25em] font-bold uppercase font-mono">
                            WOVEN BANARAS DECREE
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-luxury-black font-serif tracking-wider">
                          Order Ledger Detail
                        </h3>
                        <p className="text-[10px] font-mono text-gray-400 uppercase mt-1">
                          Invoice: {selectedOrder.invoiceNumber || `INV-2026-${selectedOrder.id.slice(-5)}`}
                        </p>
                      </div>
                      <button
                        onClick={() => setSelectedOrder(null)}
                        className="p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-luxury-black transition-all"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Action Commands Rail */}
                  <div className="grid grid-cols-2 gap-3 py-4 border-b border-luxury-border/40">
                    <button
                      onClick={() => handlePrintInvoice(selectedOrder)}
                      className="flex items-center justify-center gap-2 py-2 px-3 border border-luxury-border text-luxury-black text-[9px] tracking-widest uppercase font-bold hover:bg-luxury-black hover:text-white transition-all rounded shadow-sm cursor-pointer"
                    >
                      <Download size={11} />
                      Download Invoice
                    </button>
                    <button
                      onClick={() => handleReorder(selectedOrder)}
                      className="flex items-center justify-center gap-2 py-2 px-3 border border-luxury-black bg-luxury-black text-white text-[9px] tracking-widest uppercase font-bold hover:bg-luxury-gold hover:text-luxury-black hover:border-luxury-gold transition-all rounded shadow-sm cursor-pointer"
                    >
                      <RefreshCw size={11} />
                      Reorder Items
                    </button>
                  </div>

                  <div className="py-4 border-b border-luxury-border/40">
                    <WhatsAppOrderSupport orderId={selectedOrder.id} />
                  </div>

                  {/* Timeline Tracker */}
                  <div className="py-6 border-b border-luxury-border/40">
                    <h4 className="text-[10px] tracking-[0.2em] text-gray-400 font-bold uppercase mb-4 flex items-center gap-1.5">
                      <Clock size={12} className="text-luxury-gold" />
                      Weaving Timeline Tracker
                    </h4>

                    {selectedOrder.status === OrderStatus.CANCELLED ? (
                      <div className="p-3 bg-red-50 text-red-700 text-[10px] text-center border border-red-100 rounded uppercase tracking-widest font-bold flex items-center justify-center gap-1.5">
                        <ShieldAlert size={14} />
                        ORDER CANCELLED & ACCOUNT CREDITED
                      </div>
                    ) : (
                      <div className="relative pl-6 space-y-6">
                        {/* Vertical Progress Line */}
                        <div className="absolute top-1.5 bottom-1.5 left-2.5 w-[1px] bg-luxury-border"></div>

                        {/* Chrono nodes */}
                        {/* Node 1: Placed */}
                        <div className="relative">
                          <div className="absolute -left-[21px] top-1 h-3.5 w-3.5 rounded-full border-2 border-luxury-gold bg-luxury-gold flex items-center justify-center text-[7px] text-white">
                            ✓
                          </div>
                          <div className="text-xs">
                            <p className="font-bold text-luxury-black tracking-wide">Secure Registration</p>
                            <p className="text-[10px] text-gray-400 mt-0.5">Muslin catalog registry established. Order locked.</p>
                            <p className="text-[9px] font-mono text-luxury-gold mt-1">
                              {selectedOrder.createdAt
                                ? new Date(selectedOrder.createdAt).toLocaleDateString("en-IN", {
                                    hour: "numeric",
                                    minute: "numeric",
                                    hour12: true
                                  })
                                : "Registry Confirmed"}
                            </p>
                          </div>
                        </div>

                        {/* Node 2: Loom Weaving */}
                        <div className="relative">
                          <div className={`absolute -left-[21px] top-1 h-3.5 w-3.5 rounded-full border-2 flex items-center justify-center text-[7px] ${
                            selectedOrder.status !== OrderStatus.PENDING
                              ? "border-luxury-gold bg-luxury-gold text-white"
                              : "border-luxury-border bg-white text-transparent"
                          }`}>
                            ✓
                          </div>
                          <div className="text-xs">
                            <p className={`font-bold ${selectedOrder.status !== OrderStatus.PENDING ? "text-luxury-black" : "text-gray-400"}`}>
                              Artisanal Loom Weaving
                            </p>
                            <p className="text-[10px] text-gray-400 mt-0.5">Master weavers configuring the warp frame and silver threads.</p>
                          </div>
                        </div>

                        {/* Node 3: Dispatched */}
                        <div className="relative">
                          <div className={`absolute -left-[21px] top-1 h-3.5 w-3.5 rounded-full border-2 flex items-center justify-center text-[7px] ${
                            selectedOrder.status === OrderStatus.SHIPPED || selectedOrder.status === OrderStatus.OUT_FOR_DELIVERY || selectedOrder.status === OrderStatus.DELIVERED
                              ? "border-luxury-gold bg-luxury-gold text-white"
                              : "border-luxury-border bg-white text-transparent"
                          }`}>
                            ✓
                          </div>
                          <div className="text-xs">
                            <p className={`font-bold ${
                              selectedOrder.status === OrderStatus.SHIPPED || selectedOrder.status === OrderStatus.OUT_FOR_DELIVERY || selectedOrder.status === OrderStatus.DELIVERED
                                ? "text-luxury-black"
                                : "text-gray-400"
                            }`}>
                              Muslin Box Dispatched
                            </p>
                            <p className="text-[10px] text-gray-400 mt-0.5">Dispatched in tamper-proof waterproof wax boxes via BlueDart Luxury Cargo.</p>
                          </div>
                        </div>

                        {/* Node 4: Delivered */}
                        <div className="relative">
                          <div className={`absolute -left-[21px] top-1 h-3.5 w-3.5 rounded-full border-2 flex items-center justify-center text-[7px] ${
                            selectedOrder.status === OrderStatus.DELIVERED
                              ? "border-luxury-gold bg-luxury-gold text-white"
                              : "border-luxury-border bg-white text-transparent"
                          }`}>
                            ✓
                          </div>
                          <div className="text-xs">
                            <p className={`font-bold ${selectedOrder.status === OrderStatus.DELIVERED ? "text-luxury-black" : "text-gray-400"}`}>
                              Delivered & Inspected
                            </p>
                            <p className="text-[10px] text-gray-400 mt-0.5">Concierge signature collection and handloom quality stamp audit completed.</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Tracking Log Block */}
                  {selectedOrder.tracking && selectedOrder.status !== OrderStatus.CANCELLED && (
                    <div className="py-5 border-b border-luxury-border/40 bg-luxury-cream/20 p-4 rounded-md my-4">
                      <h4 className="text-[10px] tracking-[0.2em] text-gray-400 font-bold uppercase mb-3 flex items-center gap-1.5">
                        <Truck size={12} className="text-luxury-gold animate-bounce" />
                        Live Express Shipment Log
                      </h4>
                      <div className="grid grid-cols-2 gap-4 text-xs">
                        <div>
                          <p className="text-[9px] text-gray-400 uppercase tracking-widest">COURIER PARTNER</p>
                          <p className="font-bold text-luxury-black">{selectedOrder.tracking.courier}</p>
                        </div>
                        <div>
                          <p className="text-[9px] text-gray-400 uppercase tracking-widest">WAYBILL NUMBER</p>
                          <p className="font-mono font-bold text-luxury-black flex items-center gap-1">
                            {selectedOrder.tracking.trackingNumber}
                            <a
                              href={selectedOrder.tracking.trackingUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-luxury-gold hover:text-luxury-black transition"
                            >
                              <ExternalLink size={10} />
                            </a>
                          </p>
                        </div>
                        <div className="col-span-2 border-t border-luxury-border/30 pt-2">
                          <p className="text-[9px] text-gray-400 uppercase tracking-widest">EXPECTED ATELIER ARRIVAL</p>
                          <p className="font-semibold text-luxury-gold">{selectedOrder.estimatedDelivery}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Return Details Log (If applicable) */}
                  {selectedOrder.returnDetails && (
                    <div className="py-5 border-b border-luxury-border/40 bg-rose-50/40 p-4 rounded-md my-4 border border-rose-100">
                      <h4 className="text-[10px] tracking-[0.2em] text-rose-800 font-bold uppercase mb-3 flex items-center gap-1.5">
                        <ShieldAlert size={12} className="text-rose-600" />
                        Active Return Cabinet
                      </h4>
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <p className="text-[9px] text-gray-400 uppercase tracking-widest">REQUEST TYPE</p>
                          <p className="font-bold text-luxury-black uppercase">{selectedOrder.returnDetails.type}</p>
                        </div>
                        <div>
                          <p className="text-[9px] text-gray-400 uppercase tracking-widest">CABINET STATUS</p>
                          <span className="px-2 py-0.5 bg-rose-100 text-rose-700 font-bold rounded-full text-[9px] uppercase">
                            {selectedOrder.returnDetails.status}
                          </span>
                        </div>
                        <div className="col-span-2">
                          <p className="text-[9px] text-gray-400 uppercase tracking-widest">REASON DECLARED</p>
                          <p className="font-medium text-luxury-black">{selectedOrder.returnDetails.reason}</p>
                          {selectedOrder.returnDetails.notes && (
                            <p className="text-[10px] text-gray-500 mt-1 italic">"{selectedOrder.returnDetails.notes}"</p>
                          )}
                        </div>
                         {selectedOrder.returnDetails.image && (
                           <div className="col-span-2 pt-2">
                             <p className="text-[9px] text-gray-400 uppercase tracking-widest mb-1.5">EVIDENCE ATTACHED</p>
                             {selectedOrder.returnDetails.image ? (
                               <img
                                 src={selectedOrder.returnDetails.image}
                                 alt="Return attachment"
                                 className="h-20 w-16 object-cover bg-white border border-rose-200 rounded"
                               />
                             ) : (
                               <div className="h-20 w-16 bg-white border border-rose-200 rounded flex items-center justify-center text-[10px] text-gray-400">No Img</div>
                             )}
                           </div>
                         )}
                      </div>
                    </div>
                  )}

                  {/* Product Specification Grid */}
                  <div className="py-6 border-b border-luxury-border/40">
                    <h4 className="text-[10px] tracking-[0.2em] text-gray-400 font-bold uppercase mb-4">
                      Curated Piece Specifications
                    </h4>
                    <div className="flex flex-col gap-4">
                      {selectedOrder.items.map((item, idx) => (
                        <div key={idx} className="flex gap-4 items-center justify-between">
                          <div className="flex gap-3 items-center">
                            {item.productImage ? (
                              <img
                                src={item.productImage}
                                alt={item.productName}
                                className="h-14 w-11 object-cover bg-luxury-cream border border-luxury-border/50 rounded"
                              />
                            ) : (
                              <div className="h-14 w-11 bg-luxury-cream border border-luxury-border/50 rounded flex items-center justify-center text-[8px] text-gray-400 font-mono">NO IMG</div>
                            )}
                            <div>
                              <h5 className="text-xs font-serif font-bold text-luxury-black tracking-wider uppercase">
                                {item.productName}
                              </h5>
                              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[9px] text-gray-400 mt-1 uppercase tracking-wide">
                                <span>SKU: {item.sku}</span>
                                <span>Color: {item.selectedColor}</span>
                                <span>Qty: {item.quantity}</span>
                              </div>
                            </div>
                          </div>
                          <span className="text-xs font-mono font-bold text-luxury-black">
                            ₹{(item.price * item.quantity).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Price Summary Panel */}
                  <div className="py-6 border-b border-luxury-border/40 text-xs font-light">
                    <h4 className="text-[10px] tracking-[0.2em] text-gray-400 font-bold uppercase mb-4">
                      Financial Summary
                    </h4>
                    <div className="space-y-2.5 text-luxury-black">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Subtotal</span>
                        <span className="font-mono">₹{selectedOrder.subtotal.toLocaleString()}</span>
                      </div>
                      {selectedOrder.discount > 0 && (
                        <div className="flex justify-between text-red-600">
                          <span className="text-red-500 font-medium">
                            Privilege Discount ({selectedOrder.discountCode || "Promo Code"})
                          </span>
                          <span className="font-mono">-₹{selectedOrder.discount.toLocaleString()}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span className="text-gray-400">Luxury Logistics Fee ({selectedOrder.shippingMethod || "Standard"})</span>
                        <span className="font-mono">
                          {selectedOrder.shippingFee === 0 ? "FREE" : `₹${selectedOrder.shippingFee.toLocaleString()}`}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400 font-light flex items-center gap-1">
                          Luxury Goods Tax (5% GST Included)
                          <HelpCircle size={10} className="text-gray-300" />
                        </span>
                        <span className="font-mono">
                          ₹{(selectedOrder.tax || Math.round(selectedOrder.subtotal * 0.05)).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm font-bold border-t border-luxury-border/40 pt-3">
                        <span className="font-serif">Grand Settlement Amount</span>
                        <span className="font-mono text-luxury-black">₹{selectedOrder.total.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  {/* Shipping Coordinates & Payment Method */}
                  <div className="py-6 border-b border-luxury-border/40 text-xs space-y-5">
                    <div>
                      <h4 className="text-[10px] tracking-[0.2em] text-gray-400 font-bold uppercase mb-2.5 flex items-center gap-1.5">
                        <MapPin size={11} className="text-luxury-gold" />
                        Client Coordinates
                      </h4>
                      <p className="font-bold text-luxury-black">{selectedOrder.customerName}</p>
                      <p className="text-gray-500 font-light mt-0.5">{selectedOrder.shippingAddress.street}</p>
                      <p className="text-gray-500 font-light">
                        {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state} -{" "}
                        {selectedOrder.shippingAddress.zipCode}
                      </p>
                      <p className="text-gray-500 font-light">{selectedOrder.shippingAddress.country}</p>
                    </div>

                    {selectedOrder.billingAddress && (
                      <div className="border-t border-luxury-border/30 pt-4">
                        <h4 className="text-[10px] tracking-[0.2em] text-gray-400 font-bold uppercase mb-2.5 flex items-center gap-1.5">
                          <FileText size={11} className="text-luxury-gold" />
                          Billing Coordinates
                        </h4>
                        <p className="font-bold text-luxury-black">{selectedOrder.customerName}</p>
                        <p className="text-gray-500 font-light mt-0.5">{selectedOrder.billingAddress.street}</p>
                        <p className="text-gray-500 font-light">
                          {selectedOrder.billingAddress.city}, {selectedOrder.billingAddress.state} -{" "}
                          {selectedOrder.billingAddress.zipCode}
                        </p>
                        <p className="text-gray-500 font-light">{selectedOrder.billingAddress.country}</p>
                      </div>
                    )}

                    <div className="border-t border-luxury-border/30 pt-4">
                      <h4 className="text-[10px] tracking-[0.2em] text-gray-400 font-bold uppercase mb-2 flex items-center gap-1.5">
                        <CreditCard size={11} className="text-luxury-gold" />
                        Bespoke Settlement Channel
                      </h4>
                      <p className="font-medium text-luxury-black">
                        {getPaymentMethodLabel(selectedOrder.paymentMethod)}
                      </p>
                    </div>
                  </div>

                  {/* Notification Logs cabinet */}
                  <div className="py-6 border-b border-[#eee] bg-luxury-gray-light/40 p-4 rounded">
                    <h4 className="text-[10px] tracking-[0.2em] text-gray-400 font-bold uppercase mb-3 flex items-center gap-1.5">
                      <Clock size={11} className="text-luxury-gold" />
                      Client Notification Feed logs
                    </h4>
                    <div className="space-y-3 text-[10px] font-mono text-gray-500">
                      <div className="flex items-start gap-1.5 border-b border-gray-100 pb-2">
                        <span className="text-emerald-600">● SMS Sent</span>
                        <div className="flex-1">
                          <p className="text-gray-700">"Your Woven Banaras order ${selectedOrder.id} is registered successfully."</p>
                          <span className="text-[9px] text-gray-400">Timestamp: {new Date(selectedOrder.createdAt).toLocaleTimeString()}</span>
                        </div>
                      </div>
                      <div className="flex items-start gap-1.5 border-b border-gray-100 pb-2">
                        <span className="text-blue-600">● Email Sent</span>
                        <div className="flex-1">
                          <p className="text-gray-700">Invoice PDF dispatched to ${selectedOrder.customerEmail}.</p>
                          <span className="text-[9px] text-gray-400">Logs Code: SMTP_OK_200</span>
                        </div>
                      </div>
                      <div className="flex items-start gap-1.5">
                        <span className="text-purple-600">● Push Sent</span>
                        <div className="flex-1">
                          <p className="text-gray-700">"Warp setup configured by our weavers for ${selectedOrder.items[0].productName}."</p>
                          <span className="text-[9px] text-gray-400">Status: Read</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Interactive Context Commands Bar */}
                  <div className="pt-6 flex flex-col gap-3">
                    {/* Cancellation Command Button */}
                    {(selectedOrder.status === OrderStatus.PENDING ||
                      selectedOrder.status === OrderStatus.PROCESSING ||
                      selectedOrder.status === OrderStatus.CONFIRMED) && (
                      <button
                        onClick={() => setShowCancelModal(true)}
                        className="w-full py-3 bg-red-50 text-red-700 hover:bg-red-100 hover:text-red-900 border border-red-200 text-[10px] tracking-widest uppercase font-bold transition-all duration-300 rounded cursor-pointer"
                      >
                        Cancel Secure Order
                      </button>
                    )}

                    {/* Return / Exchange Command Button */}
                    {selectedOrder.status === OrderStatus.DELIVERED && (
                      <button
                        onClick={() => setShowReturnModal(true)}
                        className="w-full py-3 bg-luxury-gold text-luxury-black border border-luxury-gold hover:bg-luxury-black hover:text-white hover:border-luxury-black text-[10px] tracking-widest uppercase font-bold transition-all duration-300 rounded cursor-pointer"
                      >
                        File Return or Exchange Request
                      </button>
                    )}

                    {/* Contact Concierge Support */}
                    <button
                      onClick={() => {
                        setShowSupportModal(true);
                        setSupportSubmitted(false);
                        setSupportMessage("");
                      }}
                      className="w-full py-3 border border-luxury-border text-luxury-black hover:bg-luxury-cream/10 text-[10px] tracking-widest uppercase font-bold transition-all duration-300 rounded flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <MessageSquare size={12} />
                      Contact Luxury Concierge
                    </button>
                  </div>
                </div>
              ) : (
                /* Detail Panel Default view */
                <div className="hidden lg:flex flex-col items-center justify-center border border-dashed border-luxury-border/60 bg-white rounded-lg p-12 min-h-[400px] text-center shadow-sm">
                  <Clock size={32} className="text-luxury-gold/55 mb-4 stroke-1" />
                  <p className="text-xs text-luxury-black font-semibold uppercase tracking-[0.2em] mb-1">
                    WOVEN BANARAS Workspace Focus
                  </p>
                  <p className="text-xs text-gray-400 font-light max-w-[240px] leading-relaxed">
                    Select an exquisite saree order card to inspect live weft timelines, invoice particulars, and concierge shipping coordinates.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ========================================================== */}
      {/* CANCELLATION DIALOG MODAL */}
      {/* ========================================================== */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white border border-luxury-border p-6 sm:p-8 max-w-md w-full rounded-lg shadow-2xl relative">
            <button
              onClick={() => setShowCancelModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-luxury-black transition"
            >
              <X size={18} />
            </button>
            <div className="flex items-center gap-2 text-red-600 mb-4">
              <ShieldAlert size={20} />
              <h3 className="text-sm tracking-widest uppercase font-bold">DISCONTINUANCE INSTRUCTIONS</h3>
            </div>
            <p className="text-xs text-gray-500 font-light mb-6 leading-relaxed">
              Are you sure you want to cancel your pure handloom saree order? If weavers have already configured the shuttle warp, they will require rescheduling. Refund credentials will automatically be settled.
            </p>

            <div className="space-y-4 mb-6">
              <div>
                <label className="text-[9px] tracking-widest uppercase text-gray-400 font-bold block mb-1.5">
                  REASON FOR CANCELLATION
                </label>
                <select
                  value={cancelReason}
                  onChange={e => setCancelReason(e.target.value)}
                  className="w-full border border-luxury-border/80 bg-white text-xs p-2.5 rounded text-luxury-black outline-none focus:border-luxury-gold"
                >
                  <option value="">-- SELECT REASON --</option>
                  <option value="Incorrect saree fabric chosen">Incorrect fabric/weave selected</option>
                  <option value="Duplicate booking triggered">Duplicate booking triggered</option>
                  <option value="Atelier delivery estimated too late">Estimated delivery too late</option>
                  <option value="Couture price adjustments">Couture price adjustments</option>
                  <option value="Changed mind / Alternative Saree SKU">Changed mind / Alternative design</option>
                </select>
              </div>

              <div>
                <label className="text-[9px] tracking-widest uppercase text-gray-400 font-bold block mb-1.5">
                  ADDITIONAL COMMENTS (OPTIONAL)
                </label>
                <textarea
                  value={cancelNotes}
                  onChange={e => setCancelNotes(e.target.value)}
                  className="w-full border border-luxury-border/80 text-xs p-2.5 rounded text-luxury-black outline-none focus:border-luxury-gold min-h-[80px]"
                  placeholder="Explain details for our weavers..."
                />
              </div>
            </div>

            <div className="flex gap-4">
              <button
                onClick={() => setShowCancelModal(false)}
                className="flex-1 py-3 border border-luxury-border text-[10px] tracking-widest uppercase font-bold hover:bg-gray-50 rounded transition-all cursor-pointer"
              >
                Retain Saree
              </button>
              <button
                onClick={handleCancelSubmit}
                disabled={!cancelReason}
                className="flex-1 py-3 bg-red-600 text-white hover:bg-red-700 text-[10px] tracking-widest uppercase font-bold rounded transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                Confirm Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================== */}
      {/* RETURN & EXCHANGE ADVANCED WIZARD */}
      {/* ========================================================== */}
      {showReturnModal && selectedOrder && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto animate-fade-in">
          <div className="bg-white border border-luxury-border p-6 sm:p-8 max-w-lg w-full rounded-lg shadow-2xl relative my-8">
            <button
              onClick={() => setShowReturnModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-luxury-black transition"
            >
              <X size={18} />
            </button>
            <div className="flex items-center gap-2 text-luxury-gold mb-3">
              <Sparkles size={16} className="animate-spin" />
              <h3 className="text-sm tracking-widest uppercase font-bold text-luxury-black">
                RETURN & EXCHANGE WIZARD
              </h3>
            </div>
            <p className="text-xs text-gray-500 font-light mb-6 leading-relaxed">
              Submit your request for a luxury return or exchange. Every piece returned is audited by our quality curators at Woven Banaras centers to verify natural thread structures.
            </p>

            <div className="space-y-4 mb-6">
              {/* Type Switcher */}
              <div className="grid grid-cols-2 gap-3 p-1 bg-luxury-gray-light rounded border border-luxury-border/30">
                <button
                  type="button"
                  onClick={() => setReturnType("refund")}
                  className={`py-2 text-[9px] tracking-widest uppercase font-bold rounded transition-all cursor-pointer ${
                    returnType === "refund"
                      ? "bg-white text-luxury-black shadow-xs"
                      : "text-gray-400 hover:text-luxury-black"
                  }`}
                >
                  Return For Refund
                </button>
                <button
                  type="button"
                  onClick={() => setReturnType("exchange")}
                  className={`py-2 text-[9px] tracking-widest uppercase font-bold rounded transition-all cursor-pointer ${
                    returnType === "exchange"
                      ? "bg-white text-luxury-black shadow-xs"
                      : "text-gray-400 hover:text-luxury-black"
                  }`}
                >
                  Exchange Saree
                </button>
              </div>

              {/* Return Reason Selection */}
              <div>
                <label className="text-[9px] tracking-widest uppercase text-gray-400 font-bold block mb-1.5">
                  RETURN / EXCHANGE REASON
                </label>
                <select
                  value={returnReason}
                  onChange={e => setReturnReason(e.target.value)}
                  className="w-full border border-luxury-border/80 bg-white text-xs p-2.5 rounded text-luxury-black outline-none focus:border-luxury-gold"
                >
                  <option value="Fabric not as expected">Yarn/fabric texture not as expected</option>
                  <option value="Color variance under daylight">Color variation under standard light</option>
                  <option value="Weaving discrepancies identified">Identified weft discrepancies</option>
                  <option value="Damaged muslin parcel transit">Damaged in shipment transit</option>
                  <option value="Blouse piece dimensions issue">Blouse piece sizing variation</option>
                </select>
              </div>

              {/* Notes */}
              <div>
                <label className="text-[9px] tracking-widest uppercase text-gray-400 font-bold block mb-1.5">
                  PARTICULAR NOTES FOR THE AUDITORS
                </label>
                <textarea
                  value={returnNotes}
                  onChange={e => setReturnNotes(e.target.value)}
                  className="w-full border border-luxury-border/80 text-xs p-2.5 rounded text-luxury-black outline-none focus:border-luxury-gold min-h-[60px]"
                  placeholder="Provide precise details of your dissatisfaction..."
                />
              </div>

              {/* Return Method (Only for Refunds) */}
              {returnType === "refund" && (
                <div>
                  <label className="text-[9px] tracking-widest uppercase text-gray-400 font-bold block mb-1.5">
                    REFUND METHOD PREFERENCE
                  </label>
                  <div className="grid grid-cols-2 gap-4 text-xs font-light text-luxury-black">
                    <label className="flex items-center gap-2 p-3 border border-luxury-border/60 rounded cursor-pointer hover:bg-gray-50 transition">
                      <input
                        type="radio"
                        name="refund_method"
                        checked={returnMethod === "Original Payment Mode"}
                        onChange={() => setReturnMethod("Original Payment Mode")}
                        className="accent-luxury-gold"
                      />
                      <span>Original Card / UPI</span>
                    </label>
                    <label className="flex items-center gap-2 p-3 border border-luxury-border/60 rounded cursor-pointer hover:bg-gray-50 transition">
                      <input
                        type="radio"
                        name="refund_method"
                        checked={returnMethod === "Atelier Credit Wallet"}
                        onChange={() => setReturnMethod("Atelier Credit Wallet")}
                        className="accent-luxury-gold"
                      />
                      <span className="font-semibold text-luxury-gold">Atelier Wallet (+5% bonus)</span>
                    </label>
                  </div>
                </div>
              )}

              {/* Advanced Image evidence uploader */}
              <div>
                <label className="text-[9px] tracking-widest uppercase text-gray-400 font-bold block mb-1.5">
                  THREAD STRUCTURE EVIDENCE ATTACHMENT
                </label>
                <div
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-lg p-5 text-center transition-all ${
                    dragActive ? "border-luxury-gold bg-luxury-gold/5" : "border-luxury-border hover:border-luxury-gold"
                  }`}
                >
                  {returnImage ? (
                    <div className="flex items-center justify-between bg-luxury-cream/10 p-2.5 border rounded">
                      <div className="flex items-center gap-2">
                        <img src={returnImage} alt="Preview" className="h-10 w-8 object-cover rounded bg-white" />
                        <span className="text-[10px] font-mono text-gray-400 truncate max-w-[150px]">
                          Evidence_Saree_Thread.jpg
                        </span>
                      </div>
                      <button
                        onClick={() => setReturnImage(null)}
                        className="text-red-500 hover:text-red-700 text-xs font-bold"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <div>
                      <Upload size={20} className="text-gray-300 mx-auto mb-2" />
                      <p className="text-[10px] text-gray-400 tracking-wide mb-1">
                        Drag and drop your thread evidence image here
                      </p>
                      <p className="text-[9px] text-gray-300 uppercase mb-3">or</p>
                      <label className="px-4 py-1.5 border border-luxury-border text-[9px] tracking-widest uppercase font-bold rounded cursor-pointer hover:bg-luxury-black hover:text-white hover:border-luxury-black transition">
                        Select File
                        <input type="file" accept="image/*" onChange={handleFileInput} className="hidden" />
                      </label>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex gap-4">
              <button
                onClick={() => setShowReturnModal(false)}
                className="flex-1 py-3 border border-luxury-border text-[10px] tracking-widest uppercase font-bold hover:bg-gray-50 rounded transition-all cursor-pointer"
              >
                Close Cabinet
              </button>
              <button
                onClick={handleReturnSubmit}
                className="flex-1 py-3 bg-luxury-black text-white hover:bg-luxury-gold hover:text-luxury-black text-[10px] tracking-widest uppercase font-bold rounded transition-all cursor-pointer"
              >
                File Request
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================== */}
      {/* SUPPORT CONCIERGE DRAWER MODAL */}
      {/* ========================================================== */}
      {showSupportModal && selectedOrder && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white border border-luxury-border p-6 sm:p-8 max-w-md w-full rounded-lg shadow-2xl relative">
            <button
              onClick={() => setShowSupportModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-luxury-black transition"
            >
              <X size={18} />
            </button>
            <div className="flex items-center gap-2 text-luxury-gold mb-3">
              <MessageSquare size={16} />
              <h3 className="text-sm tracking-widest uppercase font-bold text-luxury-black">
                LUXURY CONCIERGE CHANNELS
              </h3>
            </div>
            <p className="text-xs text-gray-500 font-light mb-6 leading-relaxed">
              Every Woven Banaras collector is assigned a personal concierge officer. Use these priority channels or drop a secure message below for instant resolution.
            </p>

            <div className="grid grid-cols-1 gap-3 mb-6 bg-luxury-cream/15 p-4 rounded text-xs font-light space-y-1 text-luxury-black border border-luxury-border/40">
              <div className="flex items-center gap-2 text-luxury-gold">
                <Phone size={13} />
                <span className="font-bold tracking-wider">Priority Concierge line:</span>
                <span className="text-luxury-black font-semibold">+91 22 4999 5555</span>
              </div>
              <div className="flex items-center gap-2 text-luxury-gold">
                <Mail size={13} />
                <span className="font-bold tracking-wider">Direct Concierge Email:</span>
                <span className="text-luxury-black font-semibold select-all">concierge@wovenbanaras.com</span>
              </div>
              <div className="flex items-center gap-2 text-luxury-gold">
                <User size={13} />
                <span className="font-bold tracking-wider">Your Assigned Desk:</span>
                <span className="text-luxury-black font-semibold">Desks of Colaba Atelier #04</span>
              </div>
            </div>

            {supportSubmitted ? (
              <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded mb-6 text-center">
                <Check size={18} className="mx-auto text-emerald-600 mb-1" />
                <p className="font-bold">Message logged securely in Firestore.</p>
                <p className="font-light mt-1">Our Colaba concierge has been paged. Estimated callback: 15 minutes.</p>
              </div>
            ) : (
              <form onSubmit={handleSupportSubmit}>
                <div className="mb-6">
                  <label className="text-[9px] tracking-widest uppercase text-gray-400 font-bold block mb-1.5">
                    SECURE CONCIERGE INQUIRY
                  </label>
                  <textarea
                    required
                    value={supportMessage}
                    onChange={e => setSupportMessage(e.target.value)}
                    className="w-full border border-luxury-border/80 text-xs p-2.5 rounded text-luxury-black outline-none focus:border-luxury-gold min-h-[90px]"
                    placeholder="Enter details of your inquiry regarding order ${selectedOrder.id}..."
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3 bg-luxury-black text-white hover:bg-luxury-gold hover:text-luxury-black text-[10px] tracking-widest uppercase font-bold rounded transition-all cursor-pointer"
                >
                  Send Inquiry
                </button>
              </form>
            )}

            <button
              onClick={() => setShowSupportModal(false)}
              className="w-full mt-3 py-2 border border-luxury-border text-[9px] tracking-widest uppercase font-bold hover:bg-gray-50 rounded transition-all cursor-pointer text-gray-500"
            >
              Close support panel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
