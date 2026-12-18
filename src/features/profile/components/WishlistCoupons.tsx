import React from "react";
import { useApp } from "../../../core/providers/AppContext";
import { Sparkles, Trash2, ShoppingCart, Percent, Clipboard, Check } from "lucide-react";

export const WishlistCoupons: React.FC = () => {
  const { wishlist, toggleWishlist, addToCart, addNotification, offers } = useApp();

  const activeCoupons = (offers || []).filter((o: any) => {
    const isExpired = o.validUntil && new Date(o.validUntil).getTime() < Date.now();
    return o.enabled && o.status === "active" && !isExpired;
  });

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    addNotification("Coupon Copied", `Voucher code '${code}' copied. Apply at checkout.`, "system");
  };

  const handleMoveToCart = (item: any) => {
    addToCart(item, item.selectedColor || item.colors?.[0] || { name: "Default", hex: "#000" }, 1);
    toggleWishlist(item); // Remove from wishlist
  };

  return (
    <div className="space-y-8 animate-fade-in font-sans">
      {/* Coupons Section */}
      <div className="space-y-4">
        <div className="pb-3 border-b border-luxury-border/60">
          <h3 className="text-xs font-serif tracking-[0.25em] text-luxury-black font-bold uppercase flex items-center gap-2">
            <span>MY PRIVATE ATELIER COUPONS</span>
          </h3>
          <p className="text-[10px] text-gray-400 mt-1">Exclusive trunk voucher tokens assigned to your Gold patron status.</p>
        </div>

        {activeCoupons.length === 0 ? (
          <div className="p-6 bg-luxury-cream/5 border border-dashed border-luxury-border text-center rounded-xl">
            <p className="text-[11px] text-gray-400 font-sans uppercase tracking-wider">No coupons available.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeCoupons.map(cp => (
              <div
                key={cp.code}
                className="p-4 bg-luxury-cream/10 border border-luxury-border hover:border-luxury-gold/50 rounded-xl flex items-center justify-between gap-4 transition-all"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-luxury-black font-mono tracking-wider bg-white border border-luxury-border px-2 py-0.5 rounded">
                      {cp.code}
                    </span>
                    <span className="text-[7px] font-bold tracking-widest text-luxury-gold uppercase">
                      {cp.discountType === "percentage" ? `${cp.discountValue}% Off` : `₹${cp.discountValue} Off`}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500 font-light leading-snug">{cp.description}</p>
                  <span className="text-[8px] text-gray-400 block uppercase tracking-wider font-mono">
                    Expires: {cp.expiresAt ? new Date(cp.expiresAt).toLocaleDateString() : "Never"}
                  </span>
                </div>

                <button
                  onClick={() => handleCopy(cp.code)}
                  className="p-2 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black rounded transition-colors cursor-pointer shrink-0"
                  title="Copy Coupon"
                >
                  <Percent size={12} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Wishlist Vault Section */}
      <div className="space-y-4">
        <div className="pb-3 border-b border-luxury-border/60">
          <h3 className="text-xs font-serif tracking-[0.25em] text-luxury-black font-bold uppercase flex items-center gap-2">
            <span>MY CURATED WISHLIST VAULT</span>
          </h3>
          <p className="text-[10px] text-gray-400 mt-1">Designs and custom colorways currently reserved under your private selection pool.</p>
        </div>

        {wishlist.length === 0 ? (
          <div className="py-12 text-center border-2 border-dashed border-luxury-border/60 rounded-2xl bg-luxury-cream/5">
            <Sparkles size={20} className="text-gray-300 mx-auto mb-2 animate-pulse" />
            <span className="text-[10px] tracking-[0.25em] font-bold text-gray-400 uppercase">VAULT IS CURRENTLY VACANT</span>
            <p className="text-xs text-gray-400 mt-1">Browse our handloom catalog to save bespoke pieces to your permanent vault.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {wishlist.map(item => (
              <div
                key={item.id}
                className="p-4 border border-luxury-border/60 hover:border-luxury-gold/30 bg-white rounded-xl flex gap-4 transition-all"
              >
                <div className="w-20 h-24 bg-gray-50 border border-luxury-border/40 rounded overflow-hidden shrink-0">
                  <img
                    src={item.images?.[0] || "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=400&q=80"}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-[7px] tracking-widest text-luxury-gold uppercase font-bold">{item.fabric}</span>
                    <h4 className="font-serif text-xs font-bold text-luxury-black tracking-wide truncate mt-0.5">{item.name}</h4>
                    <span className="text-[11px] font-mono text-luxury-black font-semibold block mt-1">
                      ₹{(item.discountPrice || item.price).toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-luxury-border/30 mt-2">
                    <button
                      onClick={() => handleMoveToCart(item)}
                      className="flex items-center gap-1.5 py-1.5 px-3 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black text-[8px] tracking-widest font-bold uppercase transition-colors rounded"
                    >
                      <ShoppingCart size={10} />
                      <span>MOVE TO BASKET</span>
                    </button>

                    <button
                      onClick={() => toggleWishlist(item)}
                      className="p-1.5 hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors rounded"
                      title="Remove from Curated Pool"
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
