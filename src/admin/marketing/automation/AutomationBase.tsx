import React from "react";
import { Copy, Trash2, Edit3, Eye, Play, Plus, Search, Filter, CheckCircle2, XCircle, Clock, Send, MessageSquare, Mail, Smartphone } from "lucide-react";
import { motion } from "motion/react";
import { NotificationTemplate, NotificationChannel } from "../../../types";

interface AutomationHeaderProps {
  title: string;
  subtitle: string;
  channel: NotificationChannel;
  onAdd: () => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
}

export const AutomationHeader: React.FC<AutomationHeaderProps> = ({ title, subtitle, channel, onAdd, searchQuery, setSearchQuery }) => {
  const getIcon = () => {
    switch (channel) {
      case "email": return <Mail className="text-luxury-gold" size={24} />;
      case "sms": return <Smartphone className="text-luxury-gold" size={24} />;
      case "whatsapp": return <MessageSquare className="text-luxury-gold" size={24} />;
    }
  };

  return (
    <div className="p-8 border-b border-gray-100 bg-white">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-luxury-gray-light flex items-center justify-center rounded-sm">
            {getIcon()}
          </div>
          <div>
            <h1 className="text-xl font-serif tracking-[0.2em] uppercase text-luxury-black">{title}</h1>
            <p className="text-[11px] text-gray-500 tracking-widest uppercase mt-1 font-medium">{subtitle}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
            <input
              type="text"
              placeholder="SEARCH TEMPLATES..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2.5 bg-luxury-gray-light border-none text-[10px] tracking-widest focus:ring-1 focus:ring-luxury-gold w-64 uppercase font-bold"
            />
          </div>
          <button
            onClick={onAdd}
            className="flex items-center gap-2 bg-luxury-black text-white px-6 py-2.5 text-[10px] font-bold tracking-[0.2em] uppercase hover:bg-luxury-gold hover:text-luxury-black transition-all"
          >
            <Plus size={14} />
            <span>New Template</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const VariableBadge: React.FC<{ name: string; onSelect: (name: string) => void }> = ({ name, onSelect }) => (
  <button
    onClick={() => onSelect(name)}
    className="px-2 py-1 bg-luxury-gray-light hover:bg-luxury-gold/20 text-[9px] font-mono font-bold text-gray-600 rounded transition-colors"
  >
    {"{{"}{name}{"}}"}
  </button>
);

export const TEMPLATE_VARIABLES = [
  "customer_name",
  "order_id",
  "tracking_number",
  "payment_status",
  "delivery_date",
  "coupon_code",
  "gift_card",
  "store_name",
  "amount",
  "otp"
];

export const EMAIL_EVENTS = [
  "Customer Registration",
  "Welcome Email",
  "Email Verification",
  "Forgot Password",
  "Password Reset",
  "Order Placed",
  "Payment Successful",
  "Payment Failed",
  "Order Confirmed",
  "Order Shipped",
  "Out For Delivery",
  "Order Delivered",
  "Order Cancelled",
  "Refund Initiated",
  "Refund Completed",
  "Newsletter",
  "Coupon Received",
  "Gift Card Received",
  "Referral Reward",
  "Loyalty Points Earned"
];

export const SMS_WHATSAPP_EVENTS = [
  "Order Confirmation",
  "Shipping Update",
  "Delivery Update",
  "Payment Success",
  "Payment Failed",
  "Customer Support Reply",
  "Promotional Campaign",
  "Coupon Notification",
  "Festival Offers",
  "OTP Verification"
];
