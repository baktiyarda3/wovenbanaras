/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useApp } from "../../core/providers/AppContext";
import { validateCoupon } from "../../core/utils/couponUtils";
import { 
  Trash2, 
  Sparkles, 
  ChevronRight, 
  ShoppingBag, 
  Percent, 
  Heart, 
  Bookmark, 
  Check, 
  Lock, 
  AlertTriangle, 
  Info, 
  RefreshCw,
  Plus,
  Minus
} from "lucide-react";
import { loyaltyService } from "../../core/services/loyaltyService";
import { RewardHistory } from "../../types";
import { WhatsAppCheckoutSupport } from "../../components/WhatsAppSupportWidget";

export const CartView: React.FC = () => {
  const {
    cart,
    saveForLater,
    products,
    coupons,
    user,
    removeFromCart,
    updateCartQty,
    clearCart,
    removeSelectedFromCart,
    moveToSaveForLater,
    moveFromSaveForLaterToCart,
    removeFromSaveForLater,
    toggleWishlist,
    navigateTo
  } = useApp();

  const [promoCode, setPromoCode] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [selectedItems, setSelectedItems] = useState<{ productId: string; colorName: string }[]>([]);
  const [userLoyaltyVouchers, setUserLoyaltyVouchers] = useState<RewardHistory[]>([]);

  // Load user loyalty vouchers
  useEffect(() => {
    if (user) {
      loyaltyService.getRewardHistory(user.uid)
        .then(vouchers => {
          setUserLoyaltyVouchers(vouchers || []);
        })
        .catch(err => {
          console.error("Error loading customer loyalty vouchers in CartView:", err);
        });
    }
  }, [user]);

  // Automatically deselect items that are no longer in the cart
  useEffect(() => {
    setSelectedItems(prev => 
      prev.filter(sel => cart.some(item => item.product.id === sel.productId && item.selectedColor.name === sel.colorName))
    );
  }, [cart]);

  // Calculations
  const subtotal = cart.reduce((acc, item) => {
    const itemPrice = item.product.discountPrice || item.product.price;
    return acc + itemPrice * item.quantity;
  }, 0);

  // Original price subtotal to calculate original item discounts
  const originalSubtotal = cart.reduce((acc, item) => {
    return acc + item.product.price * item.quantity;
  }, 0);

  const productDiscount = originalSubtotal - subtotal;
  const shippingFee = 0; // Calculated dynamically at checkout

  // Future Ready tax calculation (5% GST included)
  const estimatedTax = Math.round(subtotal * 0.05);

  // Promo code validation
  let couponDiscount = 0;
  let promoValidationError: string | null = null;

  if (appliedPromo) {
    const coupon = coupons.find(c => c.code.toUpperCase() === appliedPromo.toUpperCase());
    if (coupon) {
      const validation = validateCoupon(coupon, subtotal, cart);
      if (!validation.isValid) {
        promoValidationError = validation.error;
      } else {
        couponDiscount = validation.discountAmount;
      }
    } else {
      // Check if it is a user's active loyalty voucher
      const voucher = userLoyaltyVouchers.find(v => v.code.toUpperCase() === appliedPromo.toUpperCase());
      if (voucher) {
        if (voucher.status !== "active") {
          promoValidationError = `This loyalty voucher is already ${voucher.status}.`;
        } else {
          if (voucher.rewardType === "discount_percentage") {
            couponDiscount = Math.round(subtotal * (voucher.rewardValue / 100));
          } else if (voucher.rewardType === "discount_amount") {
            couponDiscount = voucher.rewardValue;
          } else if (voucher.rewardType === "free_shipping") {
            couponDiscount = 0; // Free shipping is handled in checkout step
          }
        }
      } else {
        promoValidationError = "Invalid privilege coupon code.";
      }
    }
  }

  const grandTotal = Math.max(0, subtotal + shippingFee - couponDiscount);

  // Handlers
  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    setPromoError(null);
    const code = promoCode.trim().toUpperCase();
    if (!code) return;

    const coupon = coupons.find(c => c.code.toUpperCase() === code);
    const voucher = userLoyaltyVouchers.find(v => v.code.toUpperCase() === code);

    if (!coupon && !voucher) {
      setPromoError("Invalid privilege coupon code.");
      return;
    }

    if (coupon) {
      const validation = validateCoupon(coupon, subtotal, cart);
      if (!validation.isValid) {
        setPromoError(validation.error);
        return;
      }
    } else if (voucher) {
      if (voucher.status !== "active") {
        setPromoError(`This loyalty voucher is already ${voucher.status}.`);
        return;
      }
    }

    setAppliedPromo(code);
    setPromoCode("");
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoError(null);
  };

  const handleToggleSelect = (productId: string, colorName: string) => {
    setSelectedItems(prev => {
      const exists = prev.some(x => x.productId === productId && x.colorName === colorName);
      if (exists) {
        return prev.filter(x => !(x.productId === productId && x.colorName === colorName));
      } else {
        return [...prev, { productId, colorName }];
      }
    });
  };

  const handleToggleSelectAll = () => {
    if (selectedItems.length === cart.length) {
      setSelectedItems([]);
    } else {
      setSelectedItems(cart.map(item => ({ productId: item.product.id, colorName: item.selectedColor.name })));
    }
  };

  const handleRemoveSelected = async () => {
    if (selectedItems.length === 0) return;
    setIsSyncing(true);
    await removeSelectedFromCart(selectedItems);
    setSelectedItems([]);
    setIsSyncing(false);
  };

  const handleMoveSelectedToSaveForLater = async () => {
    if (selectedItems.length === 0) return;
    setIsSyncing(true);
    for (const sel of selectedItems) {
      await moveToSaveForLater(sel.productId, sel.colorName);
    }
    setSelectedItems([]);
    setIsSyncing(false);
  };

  const handleMoveToWishlist = async (product: any, colorName: string) => {
    setIsSyncing(true);
    await toggleWishlist(product);
    await removeFromCart(product.id, colorName);
    setIsSyncing(false);
  };

  // Check if checkout is blocked by any out of stock items
  const hasOutOfStockItems = cart.some(item => item.product.stock <= 0 || item.quantity <= 0);

  // Loading skeleton state if products are still fetching
  if (products.length === 0) {
    return (
      <div className="w-full bg-white pb-24 min-h-screen animate-fade-in font-sans">
        <div className="w-[min(1600px,96vw)] mx-auto px-6 py-12 border-b border-luxury-border/60 text-center">
          <div className="flex items-center justify-center gap-1.5 mb-2">
            <RefreshCw size={12} className="text-luxury-gold animate-spin" />
            <span className="text-[10px] tracking-[0.35em] text-luxury-gold uppercase font-bold">
              LOADING SHOPPING BAG
            </span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-serif text-luxury-black tracking-[0.2em] font-semibold">
            SHOPPING BAG
          </h2>
        </div>
        <div className="w-[min(1600px,96vw)] mx-auto px-6 mt-12 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-8 flex flex-col gap-6">
            {[1, 2].map((n) => (
              <div key={n} className="flex gap-6 py-6 border-b border-luxury-border/30 animate-pulse">
                <div className="w-24 aspect-[3/4] bg-gray-100 rounded-sm"></div>
                <div className="flex-grow flex flex-col gap-3 justify-between py-1">
                  <div>
                    <div className="h-4 bg-gray-100 w-1/3 rounded"></div>
                    <div className="h-3 bg-gray-100 w-1/4 rounded mt-2"></div>
                  </div>
                  <div className="h-8 bg-gray-100 w-24 rounded"></div>
                </div>
              </div>
            ))}
          </div>
          <div className="lg:col-span-4 bg-gray-50/50 p-6 rounded-md h-48 animate-pulse"></div>
        </div>
      </div>
    );
  }

  // Combined Empty State
  if (cart.length === 0 && saveForLater.length === 0) {
    return (
      <div className="w-full bg-white pb-24 px-4 sm:px-8 min-h-screen animate-fade-in flex flex-col justify-center items-center font-sans">
        <div className="text-center py-24 max-w-md flex flex-col items-center">
          <div className="h-16 w-16 bg-luxury-cream/60 border border-luxury-gold/20 flex items-center justify-center rounded-full mb-6">
            <ShoppingBag size={24} className="text-luxury-gold stroke-1" />
          </div>
          <span className="text-[10px] tracking-[0.3em] text-luxury-gold font-bold uppercase mb-2">
            YOUR BAG IS EMPTY
          </span>
          <h2 className="text-2xl font-serif text-luxury-black tracking-widest uppercase mb-4">
            YOUR BASKET IS EMPTY
          </h2>
          <p className="text-xs text-gray-400 font-light leading-relaxed mb-8 uppercase tracking-wider">
            Explore our magnificent collections of handwoven pure mulberry silk sarees designed by legendary weavers.
          </p>
          <button
            onClick={() => navigateTo("categories")}
            className="px-8 py-3.5 bg-luxury-black text-white text-[10px] tracking-[0.25em] font-bold hover:bg-luxury-gold hover:text-luxury-black transition-all cursor-pointer border border-luxury-black"
          >
            DISCOVER UNIQUE DRAPES
          </button>
        </div>
      </div>
    );
  }

  return (
    <div id="cart_module_root" className="w-full bg-white pb-24 min-h-screen animate-fade-in font-sans">
      {/* Page Header */}
      <div className="w-[min(1600px,96vw)] mx-auto px-6 py-12 border-b border-luxury-border/60 text-center">
        <div className="flex items-center justify-center gap-1.5 mb-2">
          <Sparkles size={11} className="text-luxury-gold" />
          <span className="text-[10px] tracking-[0.35em] text-luxury-gold uppercase font-bold">
            {user ? "YOUR SAVED ITEMS" : "GUEST SELECTIONS"}
          </span>
        </div>
        <h2 className="text-2xl sm:text-4xl font-serif text-luxury-black tracking-[0.2em] font-semibold">
          SHOPPING BAG
        </h2>
        {isSyncing && (
          <span className="text-[9px] text-luxury-gold tracking-widest font-bold uppercase mt-2 block animate-pulse">
            SYNCHRONIZING WITH SERVER...
          </span>
        )}
      </div>

      <div className="w-[min(1600px,96vw)] mx-auto px-6 mt-12 grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Left: Cart Items & Save For Later (Col-span-8) */}
        <div className="lg:col-span-8 flex flex-col">
          
          {/* Active Cart Section */}
          {cart.length > 0 && (
            <div className="flex flex-col mb-16">
              
              {/* Multi-Select Action Bar */}
              <div className="flex items-center justify-between py-3 px-4 bg-luxury-cream/30 border border-luxury-border/60 rounded-sm mb-6 text-xs text-luxury-black">
                <div className="flex items-center gap-2.5">
                  <input 
                    type="checkbox"
                    checked={cart.length > 0 && selectedItems.length === cart.length}
                    onChange={handleToggleSelectAll}
                    className="h-4 w-4 border-luxury-border rounded text-luxury-gold focus:ring-luxury-gold cursor-pointer"
                    id="selectAllCheckbox"
                  />
                  <label htmlFor="selectAllCheckbox" className="tracking-wider uppercase text-[10px] font-bold cursor-pointer">
                    SELECT ALL ({cart.length})
                  </label>
                </div>

                {selectedItems.length > 0 && (
                  <div className="flex items-center gap-4 animate-fade-in">
                    <span className="text-[10px] tracking-widest text-gray-400 font-semibold uppercase">
                      {selectedItems.length} SELECTED
                    </span>
                    <button
                      onClick={handleMoveSelectedToSaveForLater}
                      className="text-[10px] tracking-widest font-bold text-luxury-gold hover:text-luxury-black uppercase flex items-center gap-1 cursor-pointer transition-colors"
                      title="Save all selected for later"
                    >
                      <Bookmark size={11} />
                      <span>SAVE SELECTED</span>
                    </button>
                    <button
                      onClick={handleRemoveSelected}
                      className="text-[10px] tracking-widest font-bold text-red-600 hover:text-red-800 uppercase flex items-center gap-1 cursor-pointer transition-colors"
                      title="Remove all selected"
                    >
                      <Trash2 size={11} />
                      <span>REMOVE SELECTED</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Items List */}
              <div className="flex flex-col divide-y divide-luxury-border/60 border-t border-b border-luxury-border/60">
                {cart.map((item, index) => {
                  const itemPrice = item.product.discountPrice || item.product.price;
                  const originalPrice = item.product.price;
                  const hasDiscount = !!item.product.discountPrice;
                  const isSelected = selectedItems.some(x => x.productId === item.product.id && x.colorName === item.selectedColor.name);
                  const isItemOutOfStock = item.product.stock <= 0;
                  const isStockRestricted = item.quantity > item.product.stock;

                  return (
                    <div 
                      key={`${item.product.id}_${item.selectedColor.name}_${index}`} 
                      className={`py-8 flex items-start gap-4 sm:gap-6 transition-all ${isSelected ? "bg-luxury-cream/10" : ""}`}
                    >
                      {/* Checkbox */}
                      <div className="flex items-center justify-center pt-2 sm:pt-0">
                        <input 
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelect(item.product.id, item.selectedColor.name)}
                          className="h-4 w-4 border-luxury-border rounded text-luxury-gold focus:ring-luxury-gold cursor-pointer"
                        />
                      </div>

                      {/* Product Thumbnail */}
                      <div
                        onClick={() => navigateTo("product-details", item.product)}
                        className="w-20 h-28 sm:w-28 sm:h-36 bg-luxury-gray-light border border-luxury-border/40 overflow-hidden cursor-pointer shrink-0 group relative"
                      >
                        {item.product.images[0] ? (
                          <img 
                            src={item.product.images[0]} 
                            alt={item.product.name} 
                            className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500" 
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-full h-full bg-luxury-cream/10 flex items-center justify-center text-[10px] text-gray-400 font-serif">Aura Selection</div>
                        )}
                        {isItemOutOfStock && (
                          <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                            <span className="text-[9px] tracking-widest text-white font-bold uppercase text-center px-1 leading-normal">
                              SOLD OUT
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Content details */}
                      <div className="flex-grow flex flex-col justify-between py-1">
                        <div>
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <span className="text-[9px] tracking-widest text-luxury-gold font-bold uppercase block mb-0.5">
                                WOVEN BANARAS
                              </span>
                              <h3
                                onClick={() => navigateTo("product-details", item.product)}
                                className="text-xs sm:text-sm font-serif font-bold text-luxury-black hover:text-luxury-gold transition-colors tracking-widest cursor-pointer uppercase"
                              >
                                {item.product.name}
                              </h3>
                              <p className="text-[9px] text-gray-400 font-sans tracking-wide uppercase mt-1">
                                Weave: {item.product.weave}
                              </p>
                            </div>
                            
                            <button
                              onClick={() => removeFromCart(item.product.id, item.selectedColor.name)}
                              className="text-gray-400 hover:text-red-500 transition-colors cursor-pointer p-1"
                              title="Remove item"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>

                          {/* Options specifications display */}
                          <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-3 text-[10px] text-gray-400 font-sans uppercase">
                            <span>Fabric: {item.product.fabric}</span>
                            <span className="flex items-center gap-1.5">
                              Colorway: 
                              <span className="h-2.5 w-2.5 rounded-full border border-luxury-border" style={{ backgroundColor: item.selectedColor.hex }}></span>
                              {item.selectedColor.name}
                            </span>
                            <span>Size: {item.product.sareeLength || "5.5 Meters"} (Standard)</span>
                          </div>

                          {/* Stock Status display */}
                          <div className="mt-2.5 flex items-center gap-1.5">
                            {isItemOutOfStock ? (
                              <span className="text-[9px] font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded-sm uppercase tracking-wider flex items-center gap-1">
                                <AlertTriangle size={10} /> SOLD OUT (LOOM TEMPORARILY BUSY)
                              </span>
                            ) : isStockRestricted ? (
                              <span className="text-[9px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-sm uppercase tracking-wider flex items-center gap-1">
                                <AlertTriangle size={10} /> ONLY {item.product.stock} AVAILABLE IN LOOM STOCK
                              </span>
                            ) : item.product.stock < 5 ? (
                              <span className="text-[9px] font-medium text-amber-600 uppercase tracking-wider">
                                Only {item.product.stock} bespoke drapes left in weaving queue
                              </span>
                            ) : (
                              <span className="text-[9px] font-medium text-green-600 uppercase tracking-wider flex items-center gap-1">
                                <Check size={10} /> In Stock (Ready for Dispatch)
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Quantity and Price */}
                        <div className="flex items-center justify-between gap-4 mt-6">
                          {/* Quantity widgets */}
                          <div className="flex items-center border border-luxury-border h-9 bg-white rounded overflow-hidden">
                            <button
                              onClick={() => updateCartQty(item.product.id, item.selectedColor.name, item.quantity - 1)}
                              className="px-3 text-luxury-black hover:text-luxury-gold text-xs font-light transition-colors cursor-pointer h-full border-r border-luxury-border flex items-center justify-center bg-gray-50/50 hover:bg-white"
                              title="Decrease"
                            >
                              <Minus size={10} />
                            </button>
                            
                            <input 
                              type="number"
                              min="1"
                              max={item.product.stock}
                              value={item.quantity === 0 ? "" : item.quantity}
                              onChange={(e) => {
                                const val = parseInt(e.target.value);
                                if (!isNaN(val)) {
                                  updateCartQty(item.product.id, item.selectedColor.name, val);
                                }
                              }}
                              className="w-8 text-center text-[11px] font-semibold focus:outline-none focus:ring-0 border-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            />

                            <button
                              onClick={() => updateCartQty(item.product.id, item.selectedColor.name, item.quantity + 1)}
                              disabled={item.quantity >= item.product.stock}
                              className="px-3 text-luxury-black hover:text-luxury-gold text-xs font-light transition-colors cursor-pointer h-full border-l border-luxury-border flex items-center justify-center bg-gray-50/50 hover:bg-white disabled:opacity-30 disabled:hover:bg-gray-50/50"
                              title="Increase"
                            >
                              <Plus size={10} />
                            </button>
                          </div>

                          {/* Quick Actions (Save for later, Move to Wishlist) */}
                          <div className="hidden sm:flex items-center gap-4 text-[10px] text-gray-400 font-sans tracking-widest">
                            <button
                              onClick={() => moveToSaveForLater(item.product.id, item.selectedColor.name)}
                              className="hover:text-luxury-gold transition-colors flex items-center gap-1 cursor-pointer"
                            >
                              <Bookmark size={11} />
                              <span>SAVE FOR LATER</span>
                            </button>
                            <button
                              onClick={() => handleMoveToWishlist(item.product, item.selectedColor.name)}
                              className="hover:text-luxury-gold transition-colors flex items-center gap-1 cursor-pointer"
                            >
                              <Heart size={11} />
                              <span>MOVE TO WISHLIST</span>
                            </button>
                          </div>

                          {/* Price computation */}
                          <div className="text-right flex flex-col items-end">
                            <div className="text-right font-mono text-xs sm:text-sm text-luxury-black font-semibold">
                              ₹{(itemPrice * item.quantity).toLocaleString()}
                            </div>
                            {hasDiscount && (
                              <div className="flex items-center gap-1 mt-0.5">
                                <span className="font-mono text-[10px] text-gray-400 line-through">
                                  ₹{(originalPrice * item.quantity).toLocaleString()}
                                </span>
                                <span className="text-[9px] font-bold text-green-600">
                                  ({Math.round(((originalPrice - itemPrice) / originalPrice) * 100)}% OFF)
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Mobile action links */}
                        <div className="flex sm:hidden justify-between mt-4 border-t border-luxury-border/30 pt-2 text-[9px] text-gray-400 tracking-widest font-sans">
                          <button
                            onClick={() => moveToSaveForLater(item.product.id, item.selectedColor.name)}
                            className="hover:text-luxury-gold transition-colors flex items-center gap-1 cursor-pointer"
                          >
                            <Bookmark size={10} />
                            <span>SAVE LATER</span>
                          </button>
                          <button
                            onClick={() => handleMoveToWishlist(item.product, item.selectedColor.name)}
                            className="hover:text-luxury-gold transition-colors flex items-center gap-1 cursor-pointer"
                          >
                            <Heart size={10} />
                            <span>WISHLIST</span>
                          </button>
                        </div>

                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Clear Cart Button */}
              <button
                onClick={clearCart}
                className="self-end mt-4 text-[10px] tracking-[0.25em] font-bold text-gray-400 hover:text-red-500 uppercase transition-colors cursor-pointer py-1.5"
              >
                CLEAR ALL SELECTIONS
              </button>
            </div>
          )}

          {/* Save For Later Section */}
          {saveForLater.length > 0 && (
            <div className="flex flex-col border border-luxury-border/60 p-6 sm:p-8 bg-luxury-cream/10 rounded-lg animate-fade-in">
              <div className="flex items-center gap-1.5 mb-2">
                <Bookmark size={13} className="text-luxury-gold" />
                <span className="text-[10px] tracking-[0.35em] text-luxury-gold uppercase font-bold">
                  RESERVED DRAPES ({saveForLater.length})
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-serif text-luxury-black tracking-widest uppercase mb-6 pb-2 border-b border-luxury-border/60">
                SAVED FOR LATER
              </h3>

              <div className="flex flex-col divide-y divide-luxury-border/60">
                {saveForLater.map((item, index) => {
                  const itemPrice = item.product.discountPrice || item.product.price;
                  const isItemOutOfStock = item.product.stock <= 0;

                  return (
                    <div key={`save_${item.product.id}_${index}`} className="py-6 flex items-start gap-4 sm:gap-6">
                      
                      {/* Product Thumbnail */}
                      <div
                        onClick={() => navigateTo("product-details", item.product)}
                        className="w-16 h-24 sm:w-20 sm:h-28 bg-luxury-gray-light border border-luxury-border/30 overflow-hidden cursor-pointer shrink-0"
                      >
                        {item.product.images[0] ? (
                          <img 
                            src={item.product.images[0]} 
                            alt="" 
                            className="w-full h-full object-cover object-center" 
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-full h-full bg-luxury-cream/10 flex items-center justify-center text-[8px] text-gray-400">No Image</div>
                        )}
                      </div>

                      {/* Content details */}
                      <div className="flex-grow flex flex-col justify-between py-1">
                        <div>
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <h4
                                onClick={() => navigateTo("product-details", item.product)}
                                className="text-xs font-serif font-bold text-luxury-black hover:text-luxury-gold transition-colors tracking-widest cursor-pointer uppercase"
                              >
                                {item.product.name}
                              </h4>
                              {/* Selected specifications */}
                              <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1 text-[9px] text-gray-400 font-sans uppercase">
                                <span>Fabric: {item.product.fabric}</span>
                                <span className="flex items-center gap-1">
                                  Color: 
                                  <span className="h-2 w-2 rounded-full border border-luxury-border" style={{ backgroundColor: item.selectedColor.hex }}></span>
                                  {item.selectedColor.name}
                                </span>
                              </div>
                            </div>

                            <button
                              onClick={() => removeFromSaveForLater(item.product.id, item.selectedColor.name)}
                              className="text-gray-400 hover:text-red-500 transition-colors cursor-pointer p-0.5"
                              title="Delete saved drape"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                          
                          <div className="mt-2.5">
                            {isItemOutOfStock ? (
                              <span className="text-[8px] font-bold text-red-600 bg-red-50 px-1.5 py-0.5 rounded-sm uppercase tracking-wider">
                                OUT OF STOCK
                              </span>
                            ) : (
                              <span className="text-[8px] font-medium text-green-600 uppercase tracking-wider">
                                In Stock
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-4 mt-4 pt-2 border-t border-dashed border-luxury-border/30">
                          <div className="flex items-center gap-4 text-[9px] text-gray-400 font-sans tracking-wider">
                            <button
                              onClick={() => moveFromSaveForLaterToCart(item.product.id, item.selectedColor.name)}
                              disabled={isItemOutOfStock}
                              className="text-luxury-gold hover:text-luxury-black font-bold uppercase cursor-pointer disabled:text-gray-300 disabled:cursor-not-allowed"
                            >
                              MOVE TO CART
                            </button>
                            <span>|</span>
                            <button
                              onClick={() => handleMoveToWishlist(item.product, item.selectedColor.name)}
                              className="hover:text-luxury-gold uppercase cursor-pointer"
                            >
                              ADD TO WISHLIST
                            </button>
                          </div>

                          <div className="text-right font-mono text-xs text-luxury-black font-semibold">
                            ₹{itemPrice.toLocaleString()}
                          </div>
                        </div>

                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </div>

        {/* Right: Order Summary Calculations (Col-span-4) */}
        {cart.length > 0 && (
          <div className="lg:col-span-4 bg-luxury-cream/20 p-6 sm:p-8 border border-luxury-border rounded-lg h-fit flex flex-col font-sans relative">
            <h3 className="text-xs font-serif tracking-[0.25em] text-luxury-black font-bold uppercase mb-6 pb-2 border-b border-luxury-border/60">
              ORDER MATRIX
            </h3>

            {/* Calculations Table */}
            <div className="flex flex-col gap-4.5 text-xs text-luxury-black font-light border-b border-luxury-border/60 pb-6 mb-6">
              
              <div className="flex justify-between">
                <span className="text-gray-400">Total Saree Original Price</span>
                <span className="font-mono text-gray-400 line-through">₹{originalSubtotal.toLocaleString()}</span>
              </div>

              {productDiscount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span className="flex items-center gap-1.5">
                    <Percent size={11} />
                    <span>Catalog Selection Discount</span>
                  </span>
                  <span className="font-mono font-medium">-₹{productDiscount.toLocaleString()}</span>
                </div>
              )}

              <div className="flex justify-between font-medium">
                <span className="text-gray-500">Subtotal</span>
                <span className="font-mono">₹{subtotal.toLocaleString()}</span>
              </div>

              {/* Complimentary shipping bar */}
              <div className="flex flex-col gap-1.5 py-1">
                <div className="flex justify-between items-center text-[11px]">
                  <span className="text-gray-400">Delivery Charge</span>
                  <span className="font-mono font-medium text-[11px] text-gray-400">
                    Calculated at checkout
                  </span>
                </div>
              </div>

              {/* Future-ready tax breakdown display */}
              <div className="flex justify-between text-gray-400 text-[11px] border-t border-dashed border-luxury-border/30 pt-3">
                <span className="flex items-center gap-1">
                  <Info size={11} />
                  <span>GST Included (5% CGST + SGST)</span>
                </span>
                <span className="font-mono">₹{estimatedTax.toLocaleString()}</span>
              </div>

              {/* Privilege Code Discount */}
              {appliedPromo && !promoValidationError && (
                <div className="flex justify-between text-green-600 font-medium">
                  <span className="flex items-center gap-1.5">
                    <Check size={11} />
                    <span>Promo Code [{appliedPromo}]</span>
                  </span>
                  <span className="font-mono font-semibold">-₹{couponDiscount.toLocaleString()}</span>
                </div>
              )}
            </div>

            {/* Error notifications for applied promos */}
            {promoValidationError && (
              <div className="bg-red-50 border border-red-200 text-red-800 p-3 flex items-start gap-1.5 rounded text-[10px] font-semibold tracking-wide mb-6 animate-fade-in">
                <AlertTriangle size={13} className="shrink-0 mt-0.5" />
                <span>Promo code error: {promoValidationError}</span>
              </div>
            )}

            {/* Out of Stock Warning Banner */}
            {hasOutOfStockItems && (
              <div className="bg-red-50 border border-red-200 text-red-800 p-3.5 flex items-start gap-2 rounded text-[11px] font-semibold leading-relaxed mb-6 animate-fade-in">
                <AlertTriangle size={14} className="shrink-0 mt-0.5 text-red-600" />
                <span>Warning: Your basket contains items that are currently unavailable or out of stock. Please remove these items or adjust quantities to proceed.</span>
              </div>
            )}

            {/* Grand Total */}
            <div className="pb-6 mb-6 border-b border-luxury-border/60 flex justify-between items-baseline">
              <span className="text-xs tracking-widest text-luxury-black uppercase font-bold">ESTIMATED TOTAL</span>
              <span className="text-xl sm:text-2xl font-mono font-bold text-luxury-black">₹{grandTotal.toLocaleString()}</span>
            </div>

            {/* Promo Codes Input */}
            <div className="mb-8">
              {!appliedPromo ? (
                <form onSubmit={handleApplyPromo} className="flex border border-luxury-border bg-white rounded overflow-hidden">
                  <input
                    type="text"
                    placeholder="ENTER PRIVILEGE CODE"
                    value={promoCode}
                    onChange={e => setPromoCode(e.target.value)}
                    className="px-3 py-2.5 outline-none text-[10px] flex-grow font-semibold tracking-wider placeholder:text-gray-400 uppercase"
                  />
                  <button
                    type="submit"
                    className="bg-luxury-black text-white px-4 text-[9px] tracking-widest font-bold uppercase hover:bg-luxury-gold hover:text-luxury-black transition-colors cursor-pointer border-l border-luxury-border"
                  >
                    APPLY
                  </button>
                </form>
              ) : (
                <div className="bg-green-50 border border-green-200 text-green-800 p-3.5 flex items-center justify-between rounded text-[10px] font-semibold tracking-wide">
                  <span className="flex items-center gap-1.5">
                    <Check size={12} className="text-green-600" />
                    <span>PROMO APPLIED [{appliedPromo}]</span>
                  </span>
                  <button
                    onClick={handleRemovePromo}
                    className="text-green-800 hover:text-red-500 font-bold transition-colors cursor-pointer text-[9px] tracking-widest uppercase border border-green-300 rounded px-2 py-1 bg-white hover:bg-red-50"
                  >
                    REMOVE
                  </button>
                </div>
              )}
              {promoError && (
                <span className="text-[10px] text-red-600 font-medium mt-1.5 block">{promoError}</span>
              )}
              
              {/* Sandbox coupon suggestions from Firestore */}
              <div className="mt-4 bg-luxury-cream border border-luxury-gold/10 p-3.5 rounded text-[10px] leading-relaxed text-gray-500">
                <span className="font-semibold text-luxury-gold block mb-1">AVAILABLE SECURE ATELIER PROMOS:</span>
                • <strong>ZARALUX10</strong> - 10% discount (on orders ₹15k+)<br />
                • <strong>ROYALGOLD</strong> - Flat ₹5,000 off (on orders ₹40k+)
              </div>
            </div>

            {/* Proceed Actions */}
            <button
              onClick={() => navigateTo("checkout", { codeApplied: promoValidationError ? null : appliedPromo })}
              disabled={hasOutOfStockItems || isSyncing}
              className="w-full h-12 bg-luxury-black hover:bg-luxury-gold hover:text-luxury-black text-white text-xs tracking-[0.25em] font-bold uppercase transition-all flex items-center justify-center gap-2 cursor-pointer disabled:bg-gray-300 disabled:text-gray-400 disabled:cursor-not-allowed border border-luxury-black"
            >
              <Lock size={12} />
              <span>PROCEED TO SECURE CHECKOUT</span>
              <ChevronRight size={14} />
            </button>

            <WhatsAppCheckoutSupport />
          </div>
        )}
      </div>
    </div>
  );
};
