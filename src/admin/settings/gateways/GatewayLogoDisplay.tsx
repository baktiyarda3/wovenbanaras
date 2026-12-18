/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { 
  CreditCard, 
  Banknote, 
  QrCode, 
  Building2, 
  Wallet, 
  FileText, 
  Store, 
  Smartphone,
  ShieldCheck,
  DollarSign
} from "lucide-react";
import { PaymentGatewaySettings } from "../../../types";

interface GatewayLogoDisplayProps {
  gateway?: Partial<PaymentGatewaySettings> | null;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

export const GatewayLogoDisplay: React.FC<GatewayLogoDisplayProps> = ({ 
  gateway, 
  size = "md",
  className = "" 
}) => {
  const [imgError, setImgError] = useState(false);

  const sizeClasses = {
    sm: "w-8 h-8 text-xs",
    md: "w-11 h-7 text-xs",
    lg: "w-14 h-9 text-sm",
    xl: "w-16 h-12 text-base"
  };

  if (!gateway) {
    return (
      <div className={`shrink-0 rounded bg-luxury-black border border-luxury-gold/50 flex items-center justify-center text-luxury-gold shadow-sm select-none ${sizeClasses[size]} ${className}`} title="Payment Gateway">
        <CreditCard size={14} className="text-luxury-gold shrink-0" />
      </div>
    );
  }

  const id = (gateway.id || "").toLowerCase();
  const type = (gateway.gatewayType || "").toLowerCase();
  const name = (gateway.name || "").toLowerCase();
  const displayName = gateway.name || gateway.id || "Gateway";

  const isRazorpay = id === "razorpay" || type === "razorpay" || name.includes("razorpay");
  const isStripe = id === "stripe" || type === "stripe" || name.includes("stripe");
  const isPayPal = id === "paypal" || type === "paypal" || name.includes("paypal");
  const isCod = id === "cod" || type === "cod" || name.includes("cash on delivery") || name.includes("cod");
  const isPhonePe = id === "phonepe" || type === "phonepe" || name.includes("phonepe");
  const isGpay = id === "gpay" || type === "gpay" || name.includes("google pay") || name.includes("gpay");
  const isPaytm = id === "paytm" || type === "paytm" || name.includes("paytm");
  const isUpi = id === "upi" || type === "upi" || name.includes("upi");
  const isBank = id === "bank_transfer" || type === "bank_transfer" || name.includes("bank transfer") || name.includes("wire");
  const isPickup = id === "cash_pickup" || type === "cash_pickup" || name.includes("pickup") || name.includes("store");
  const isManual = id === "manual_payment" || type === "manual_payment" || name.includes("manual") || name.includes("offline");

  // Check if custom image URL exists and is not a default placeholder
  const hasCustomUrl = gateway.logo && 
                       !gateway.logo.includes("unsplash.com") && 
                       gateway.logo.startsWith("http") && 
                       !imgError;

  if (hasCustomUrl) {
    return (
      <div className={`shrink-0 overflow-hidden rounded bg-white border border-luxury-border/60 flex items-center justify-center p-0.5 shadow-xs ${sizeClasses[size]} ${className}`}>
        <img 
          src={gateway.logo} 
          alt={displayName} 
          onError={() => setImgError(true)}
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  // Official Vector Logo SVG Badges
  if (isRazorpay) {
    return (
      <div className={`shrink-0 rounded bg-[#02042B] border border-[#0C2340] flex items-center justify-center font-sans font-black text-white tracking-tighter shadow-sm select-none ${sizeClasses[size]} ${className}`}>
        <div className="flex items-center gap-0.5 px-1">
          <span className="text-[#3395FF] text-base font-extrabold italic leading-none">R</span>
          {size !== "sm" && <span className="text-[10px] tracking-tight text-white font-bold leading-none">azorpay</span>}
        </div>
      </div>
    );
  }

  if (isStripe) {
    return (
      <div className={`shrink-0 rounded bg-[#635BFF] border border-[#4F46E5] flex items-center justify-center font-sans font-black text-white tracking-tight shadow-sm select-none ${sizeClasses[size]} ${className}`}>
        <span className="italic text-white font-bold text-xs tracking-wide">stripe</span>
      </div>
    );
  }

  if (isPayPal) {
    return (
      <div className={`shrink-0 rounded bg-[#003087] border border-[#001C64] flex items-center justify-center font-sans font-extrabold text-white shadow-sm select-none ${sizeClasses[size]} ${className}`}>
        <div className="flex items-center">
          <span className="text-[#0079C1] italic font-black text-sm">P</span>
          <span className="text-[#00457C] italic font-black text-sm -ml-1">P</span>
          {size !== "sm" && <span className="text-[9px] text-white tracking-tighter ml-0.5">PayPal</span>}
        </div>
      </div>
    );
  }

  if (isCod) {
    return (
      <div className={`shrink-0 rounded bg-emerald-900 border border-emerald-700 flex items-center justify-center text-emerald-300 shadow-sm select-none ${sizeClasses[size]} ${className}`} title="Cash on Delivery">
        <div className="flex items-center gap-1">
          <Banknote size={15} className="text-emerald-400 shrink-0" />
          {size !== "sm" && <span className="text-[9px] font-mono font-bold uppercase tracking-widest text-emerald-200">COD</span>}
        </div>
      </div>
    );
  }

  if (isPhonePe) {
    return (
      <div className={`shrink-0 rounded bg-[#5F259F] border border-[#4D1B82] flex items-center justify-center text-white font-sans font-bold shadow-sm select-none ${sizeClasses[size]} ${className}`}>
        <span className="text-white text-xs font-black tracking-tighter">PhonePe</span>
      </div>
    );
  }

  if (isGpay) {
    return (
      <div className={`shrink-0 rounded bg-white border border-gray-300 flex items-center justify-center font-sans font-bold shadow-sm select-none ${sizeClasses[size]} ${className}`}>
        <div className="flex items-center tracking-tighter">
          <span className="text-[#4285F4] font-black text-xs">G</span>
          <span className="text-gray-700 font-bold text-[11px] ml-0.5">Pay</span>
        </div>
      </div>
    );
  }

  if (isPaytm) {
    return (
      <div className={`shrink-0 rounded bg-[#00B9F1] border border-[#009DD8] flex items-center justify-center font-sans font-extrabold text-white shadow-sm select-none ${sizeClasses[size]} ${className}`}>
        <span className="text-white text-[10px] tracking-tight font-black">Paytm</span>
      </div>
    );
  }

  if (isUpi) {
    return (
      <div className={`shrink-0 rounded bg-gradient-to-r from-orange-600 via-amber-600 to-emerald-700 border border-amber-800 flex items-center justify-center text-white shadow-sm select-none ${sizeClasses[size]} ${className}`}>
        <div className="flex items-center gap-1">
          <QrCode size={13} className="text-white shrink-0" />
          {size !== "sm" && <span className="text-[10px] font-black font-sans tracking-wider">UPI</span>}
        </div>
      </div>
    );
  }

  if (isBank) {
    return (
      <div className={`shrink-0 rounded bg-[#1E293B] border border-[#0F172A] flex items-center justify-center text-blue-300 shadow-sm select-none ${sizeClasses[size]} ${className}`} title="Bank Wire Transfer">
        <div className="flex items-center gap-1">
          <Building2 size={14} className="text-blue-400 shrink-0" />
          {size !== "sm" && <span className="text-[9px] font-bold uppercase tracking-wider text-blue-200">WIRE</span>}
        </div>
      </div>
    );
  }

  if (isPickup) {
    return (
      <div className={`shrink-0 rounded bg-amber-950 border border-amber-800 flex items-center justify-center text-amber-300 shadow-sm select-none ${sizeClasses[size]} ${className}`} title="Store Cash Pickup">
        <div className="flex items-center gap-1">
          <Store size={14} className="text-amber-400 shrink-0" />
          {size !== "sm" && <span className="text-[9px] font-bold uppercase tracking-widest">PICKUP</span>}
        </div>
      </div>
    );
  }

  if (isManual) {
    return (
      <div className={`shrink-0 rounded bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 shadow-sm select-none ${sizeClasses[size]} ${className}`} title="Manual Payment">
        <div className="flex items-center gap-1">
          <FileText size={14} className="text-slate-400 shrink-0" />
          {size !== "sm" && <span className="text-[9px] font-bold uppercase tracking-widest">MANUAL</span>}
        </div>
      </div>
    );
  }

  // Premium Fallback Icon Badge for Custom or unknown gateways
  return (
    <div className={`shrink-0 rounded bg-luxury-black border border-luxury-gold/50 flex items-center justify-center text-luxury-gold shadow-sm select-none ${sizeClasses[size]} ${className}`} title={displayName}>
      <div className="flex items-center gap-1">
        <CreditCard size={14} className="text-luxury-gold shrink-0" />
        {size !== "sm" && <span className="text-[8px] font-mono font-bold uppercase tracking-widest text-luxury-cream truncate max-w-[40px]">{displayName.slice(0, 4)}</span>}
      </div>
    </div>
  );
};
