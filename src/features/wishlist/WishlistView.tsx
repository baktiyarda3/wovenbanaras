/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { useApp } from "../../core/providers/AppContext";
import { 
  Heart, 
  Trash2, 
  Eye, 
  Sparkles, 
  ShoppingBag, 
  Share2, 
  Check, 
  CheckSquare, 
  Square, 
  Loader2, 
  ArrowRight,
  Info
} from "lucide-react";
import { SareeProduct } from "../../types";

export const WishlistView: React.FC = () => {
  const { 
    wishlist, 
    toggleWishlist, 
    moveToCart, 
    buyNow, 
    clearWishlist, 
    removeSelectedFromWishlist,
    navigateTo,
    isLoading 
  } = useApp();

  // Local state for multi-selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [shareSuccess, setShareSuccess] = useState(false);
  const [movingSelectedId, setMovingSelectedId] = useState<string | null>(null);

  // Toggle single item selection
  const handleSelectToggle = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  // Toggle select all items
  const handleSelectAll = () => {
    if (selectedIds.length === wishlist.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(wishlist.map(item => item.id));
    }
  };

  // Remove all selected items
  const handleRemoveSelected = async () => {
    if (selectedIds.length === 0) return;
    if (window.confirm(`Are you sure you want to remove ${selectedIds.length} selected items from your wishlist?`)) {
      await removeSelectedFromWishlist(selectedIds);
      setSelectedIds([]);
    }
  };

  // Move all selected items to cart
  const handleMoveSelectedToCart = () => {
    if (selectedIds.length === 0) return;
    let movedCount = 0;
    
    selectedIds.forEach(id => {
      const item = wishlist.find(p => p.id === id);
      if (item && item.stock > 0 && !item.isDisabled) {
        moveToCart(item);
        movedCount++;
      }
    });

    if (movedCount > 0) {
      setSelectedIds([]);
    } else {
      alert("All selected drapes are currently out of stock or discontinued.");
    }
  };

  // Share Wishlist
  const handleShareWishlist = () => {
    if (wishlist.length === 0) return;
    
    // Create sharing text
    const shopUrl = window.location.origin;
    let shareText = `✦ WOVEN BANARAS - CURATED WISHLIST ✦\n\n`;
    wishlist.forEach((item, index) => {
      const currentPrice = item.discountPrice || item.price;
      const colorText = item.selectedColor ? ` [Color: ${item.selectedColor.name}]` : "";
      shareText += `${index + 1}. ${item.name} - ₹${currentPrice.toLocaleString()}${colorText}\n`;
    });
    shareText += `\nExplore these magnificent designs: ${shopUrl}`;

    navigator.clipboard.writeText(shareText).then(() => {
      setShareSuccess(true);
      setTimeout(() => setShareSuccess(false), 3000);
    }).catch(err => {
      console.error("Failed to copy share text to clipboard", err);
    });
  };

  // Format date added
  const formatAddedDate = (dateStr?: string) => {
    if (!dateStr) return "Added Recently";
    try {
      const date = new Date(dateStr);
      return `Added: ${date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
    } catch {
      return "Added Recently";
    }
  };

  // Check if all are selected
  const allSelected = useMemo(() => {
    return wishlist.length > 0 && selectedIds.length === wishlist.length;
  }, [selectedIds, wishlist]);

  return (
    <div className="w-full bg-white pb-32 min-h-screen animate-fade-in font-sans">
      {/* Header section */}
      <div className="w-[min(1600px,96vw)] mx-auto px-6 py-12 border-b border-luxury-border/60 text-center">
        <div className="flex items-center justify-center gap-1.5 mb-2">
          <Sparkles size={11} className="text-luxury-gold animate-pulse" />
          <span className="text-[10px] tracking-[0.35em] text-luxury-gold uppercase font-bold font-sans">
            MY PERSONAL COLLECTION
          </span>
        </div>
        <h2 className="text-2xl sm:text-4xl font-serif text-luxury-black tracking-[0.2em] font-semibold">
          CURATED WISHLIST
        </h2>
        <p className="text-xs text-gray-400 mt-2 font-light max-w-xl mx-auto leading-relaxed">
          Your personal vault of magnificent handlooms, certified silk yarn designs, and bridal selections waiting for checkout.
        </p>
      </div>

      <div className="w-[min(1600px,96vw)] mx-auto px-6 mt-8">
        
        {/* Loading state */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12 py-12">
            {[1, 2, 3].map(n => (
              <div key={n} className="flex flex-col animate-pulse">
                <div className="relative aspect-[3/4] w-full bg-neutral-100 border border-neutral-200"></div>
                <div className="mt-4 space-y-2">
                  <div className="h-3 w-1/4 bg-neutral-100"></div>
                  <div className="h-4 w-3/4 bg-neutral-100"></div>
                  <div className="h-4 w-1/3 bg-neutral-100"></div>
                </div>
              </div>
            ))}
          </div>
        ) : wishlist.length === 0 ? (
          /* Empty state */
          <div className="py-24 text-center border border-dashed border-luxury-border flex flex-col items-center max-w-3xl mx-auto mt-12 rounded-lg bg-neutral-50/50">
            <Heart size={36} className="text-gray-300 mb-4 stroke-1 animate-bounce" />
            <p className="text-sm text-gray-400 font-sans uppercase tracking-[0.25em] font-bold">
              Your curated wishlist is empty
            </p>
            <p className="text-xs text-gray-400 mt-1.5 font-light">
              Add sarees from our bespoke collections to save them to your account.
            </p>
            <button
              onClick={() => navigateTo("categories")}
              className="mt-8 px-8 py-3.5 bg-luxury-black text-white text-[10px] tracking-[0.25em] font-bold hover:bg-luxury-gold hover:text-luxury-black transition-all duration-300 cursor-pointer shadow-md"
            >
              BROWSE EXQUISITE SAREES
            </button>
          </div>
        ) : (
          /* Wishlist Items Content */
          <>
            {/* Top Advanced Action Bar */}
            <div className="bg-neutral-50 border border-luxury-border/60 p-4 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
              {/* Left Select Actions */}
              <div className="flex flex-wrap items-center gap-4 text-[10px] tracking-widest font-bold">
                <button
                  onClick={handleSelectAll}
                  className="flex items-center gap-2 text-luxury-black hover:text-luxury-gold transition-colors"
                >
                  {allSelected ? (
                    <CheckSquare size={15} className="text-luxury-gold" />
                  ) : (
                    <Square size={15} className="text-gray-400" />
                  )}
                  <span>{allSelected ? "DESELECT ALL" : `SELECT ALL (${wishlist.length})`}</span>
                </button>

                {selectedIds.length > 0 && (
                  <>
                    <span className="text-gray-300 font-normal">|</span>
                    <button
                      onClick={handleRemoveSelected}
                      className="flex items-center gap-1 text-red-600 hover:text-red-700 transition-colors"
                    >
                      <Trash2 size={13} />
                      <span>REMOVE SELECTED ({selectedIds.length})</span>
                    </button>

                    <span className="text-gray-300 font-normal">|</span>
                    <button
                      onClick={handleMoveSelectedToCart}
                      className="flex items-center gap-1.5 text-luxury-black hover:text-luxury-gold transition-colors"
                    >
                      <ShoppingBag size={13} />
                      <span>MOVE SELECTED TO CART</span>
                    </button>
                  </>
                )}
              </div>

              {/* Right Shared Actions */}
              <div className="flex items-center justify-between md:justify-end gap-4 text-[10px] tracking-widest font-bold">
                <button
                  onClick={handleShareWishlist}
                  className={`flex items-center gap-1.5 px-4 py-2 border transition-all duration-300 rounded ${
                    shareSuccess 
                      ? "bg-green-50 border-green-200 text-green-700" 
                      : "bg-white border-luxury-border/80 hover:border-luxury-gold hover:text-luxury-gold text-luxury-black"
                  }`}
                >
                  {shareSuccess ? (
                    <>
                      <Check size={13} />
                      <span>WISHLIST COPIED!</span>
                    </>
                  ) : (
                    <>
                      <Share2 size={13} />
                      <span>SHARE WISHLIST</span>
                    </>
                  )}
                </button>

                <button
                  onClick={() => {
                    if (window.confirm("Are you sure you want to completely empty your curated wishlist?")) {
                      clearWishlist();
                    }
                  }}
                  className="text-gray-400 hover:text-red-600 transition-colors font-medium"
                >
                  CLEAR WISHLIST
                </button>
              </div>
            </div>

            {/* Product card grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
              {wishlist.map(product => {
                const isSelected = selectedIds.includes(product.id);
                const displayPrice = product.discountPrice || product.price;
                const originalPrice = product.price;
                const hasDiscount = !!product.discountPrice;
                const discountPercent = hasDiscount 
                  ? Math.round(((originalPrice - displayPrice) / originalPrice) * 100)
                  : 0;

                // Stock Calculations
                const isOutOfStock = product.stock <= 0;
                const isLowStock = product.stock > 0 && product.stock <= 3;

                return (
                  <div key={product.id} className={`group flex flex-col relative bg-white border p-3 rounded-md transition-all duration-300 ${
                    isSelected ? "border-luxury-gold shadow-md bg-luxury-cream/10" : "border-transparent"
                  }`}>
                    {/* Image and check box container */}
                    <div className="relative aspect-[3/4] w-full overflow-hidden bg-luxury-gray-light border border-luxury-border/60">
                      {/* Selection Checkbox Overlay */}
                      <button
                        onClick={() => handleSelectToggle(product.id)}
                        className="absolute top-4 left-4 bg-white/95 border border-luxury-border hover:bg-white text-luxury-black p-2 rounded-full shadow-md transition-all cursor-pointer z-20"
                        title={isSelected ? "Deselect drape" : "Select drape"}
                      >
                        {isSelected ? (
                          <CheckSquare size={13} className="text-luxury-gold" />
                        ) : (
                          <Square size={13} className="text-gray-400" />
                        )}
                      </button>

                      {product.images[0] ? (
                        <img
                          src={product.images[0]}
                          alt={product.name}
                          className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full bg-luxury-cream/10 flex items-center justify-center text-[10px] text-gray-400 font-serif">Bespoke Drape</div>
                      )}

                      {/* Stock Status Badge Overlay */}
                      <div className="absolute bottom-4 left-4 z-20">
                        {isOutOfStock ? (
                          <span className="px-2.5 py-1 bg-red-600 text-white text-[8px] font-sans tracking-[0.2em] font-bold uppercase shadow-md rounded">
                            SOLD OUT
                          </span>
                        ) : isLowStock ? (
                          <span className="px-2.5 py-1 bg-amber-500 text-white text-[8px] font-sans tracking-[0.2em] font-bold uppercase shadow-md rounded">
                            LIMITED WEAVE ({product.stock} LEFT)
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 bg-green-600 text-white text-[8px] font-sans tracking-[0.2em] font-bold uppercase shadow-md rounded">
                            IN STOCK
                          </span>
                        )}
                      </div>

                      {/* Quick remove button */}
                      <button
                        onClick={() => toggleWishlist(product)}
                        className="absolute top-4 right-4 bg-white/95 border border-luxury-border hover:bg-red-50 text-red-500 p-2.5 rounded-full shadow-md transition-all cursor-pointer z-20"
                        title="Remove from wishlist"
                      >
                        <Trash2 size={13} />
                      </button>

                      {/* Hover action bar */}
                      <div className="absolute inset-0 bg-luxury-black/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center z-10 gap-3">
                        <button
                          onClick={() => navigateTo("product-details", product)}
                          className="h-10 w-10 rounded-full bg-white text-luxury-black hover:bg-luxury-black hover:text-white transition-all shadow-md flex items-center justify-center cursor-pointer"
                          title="Inspect Saree Details"
                        >
                          <Eye size={16} />
                        </button>
                      </div>
                    </div>

                    {/* Product Metadata Info */}
                    <div className="mt-4 flex flex-col flex-grow">
                      <div className="flex items-center justify-between text-[9px] tracking-widest text-gray-400 font-sans">
                        <span className="uppercase font-bold text-luxury-gold">{product.fabric}</span>
                        <span className="font-mono">{product.sku}</span>
                      </div>

                      <h3
                        onClick={() => navigateTo("product-details", product)}
                        className="text-xs sm:text-sm font-serif text-luxury-black tracking-widest font-semibold mt-1.5 hover:text-luxury-gold transition-colors cursor-pointer line-clamp-1"
                      >
                        {product.name}
                      </h3>

                      {/* Custom variant show */}
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[9px] tracking-wider text-gray-400 font-sans">Variant:</span>
                        {product.selectedColor ? (
                          <div className="flex items-center gap-1">
                            <span 
                              className="h-2 w-2 rounded-full border border-gray-300"
                              style={{ backgroundColor: product.selectedColor.hex }}
                            ></span>
                            <span className="text-[9px] font-mono font-medium text-luxury-black lowercase">
                              {product.selectedColor.name}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[9px] font-mono font-medium text-luxury-black">Standard weave</span>
                        )}
                      </div>

                      {/* Display Prices & discount tag */}
                      <div className="flex items-baseline gap-2 mt-2 font-mono">
                        <span className="text-xs font-semibold text-luxury-black">
                          ₹{displayPrice.toLocaleString()}
                        </span>
                        {hasDiscount && (
                          <>
                            <span className="text-[10px] text-gray-400 line-through">
                              ₹{originalPrice.toLocaleString()}
                            </span>
                            <span className="text-[10px] text-red-600 font-sans font-bold">
                              ({discountPercent}% OFF)
                            </span>
                          </>
                        )}
                      </div>

                      {/* Product added date */}
                      <div className="mt-3 pt-3 border-t border-luxury-border/40 flex items-center justify-between text-[9px] text-gray-400 font-sans">
                        <span>{formatAddedDate(product.addedAt || product.createdAt)}</span>
                        <span className="text-[8px] font-bold tracking-widest text-luxury-gold uppercase bg-luxury-cream/30 px-1.5 py-0.5 border border-luxury-gold/20">
                          WOVEN BANARAS EXCLUSIVE
                        </span>
                      </div>

                      {/* Operational button triggers */}
                      <div className="mt-4 pt-1 space-y-2">
                        <button
                          onClick={() => moveToCart(product, product.selectedColor)}
                          disabled={isOutOfStock}
                          className={`w-full py-2.5 text-[9px] tracking-[0.2em] font-bold uppercase transition-all duration-300 flex items-center justify-center gap-1.5 rounded cursor-pointer ${
                            isOutOfStock 
                              ? "bg-neutral-100 border border-neutral-200 text-neutral-400 cursor-not-allowed"
                              : "bg-luxury-black border border-luxury-black text-white hover:bg-luxury-gold hover:text-luxury-black hover:border-luxury-gold"
                          }`}
                        >
                          <ShoppingBag size={11} />
                          <span>{isOutOfStock ? "SOLD OUT" : "MOVE TO BASKET"}</span>
                        </button>

                        <button
                          onClick={() => buyNow(product, product.selectedColor)}
                          disabled={isOutOfStock}
                          className={`w-full py-2.5 text-[9px] tracking-[0.2em] font-bold uppercase transition-all duration-300 flex items-center justify-center gap-1 border rounded cursor-pointer ${
                            isOutOfStock 
                              ? "border-neutral-100 text-neutral-300 cursor-not-allowed"
                              : "bg-transparent border-luxury-border hover:border-luxury-black text-luxury-black hover:bg-neutral-50"
                          }`}
                        >
                          <span>BUY NOW</span>
                          <ArrowRight size={10} className="group-hover:translate-x-1 transition-transform" />
                        </button>
                      </div>

                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
