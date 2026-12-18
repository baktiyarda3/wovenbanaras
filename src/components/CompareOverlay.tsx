import React, { useState, useMemo } from "react";
import { useApp } from "../core/providers/AppContext";
import { 
  X, 
  ShoppingBag, 
  ArrowRight, 
  Plus, 
  Search, 
  Trash2, 
  Sparkles, 
  Scale, 
  Check, 
  Info 
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { SareeProduct } from "../types";

export const CompareOverlay: React.FC = () => {
  const { 
    compareList, 
    toggleCompare, 
    clearCompare, 
    moveToCart, 
    buyNow, 
    navigateTo, 
    products, 
    isCompareModalOpen, 
    setIsCompareModalOpen 
  } = useApp();

  const [searchQuery, setSearchQuery] = useState("");
  const [showAddSelectorForSlot, setShowAddSelectorForSlot] = useState<number | null>(null);

  // Close modal helper
  const handleClose = () => {
    setIsCompareModalOpen(false);
    setShowAddSelectorForSlot(null);
    setSearchQuery("");
  };

  // Get products that are NOT already in the comparison list
  const availableToCompare = useMemo(() => {
    const comparedIds = compareList.map(item => item.id);
    return products.filter(product => !comparedIds.includes(product.id) && !product.isDisabled);
  }, [products, compareList]);

  // Filter available products by search query
  const filteredAvailable = useMemo(() => {
    if (!searchQuery.trim()) return availableToCompare;
    const q = searchQuery.toLowerCase();
    return availableToCompare.filter(p => 
      p.name.toLowerCase().includes(q) || 
      p.fabric.toLowerCase().includes(q) || 
      (p.collection && p.collection.toLowerCase().includes(q))
    );
  }, [availableToCompare, searchQuery]);

  if (!isCompareModalOpen) return null;

  const maxSlots = 3; // Compare up to 3 luxury products side-by-side for perfect responsive layouts

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-hidden flex items-center justify-center font-sans">
        {/* Backdrop */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          className="absolute inset-0 bg-luxury-black/75 backdrop-blur-sm"
          id="compare-backdrop"
        />

        {/* Modal Container */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="relative bg-white w-full max-w-6xl h-full md:h-[90vh] md:max-h-[850px] shadow-2xl md:rounded-lg overflow-hidden flex flex-col z-10"
          id="compare-modal-box"
        >
          {/* Header section with brand accent */}
          <div className="px-6 py-5 border-b border-luxury-border/40 flex items-center justify-between bg-luxury-gray-light/30">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 bg-luxury-gold/10 text-luxury-gold rounded-full flex items-center justify-center">
                <Scale size={18} />
              </div>
              <div>
                <h2 className="text-lg md:text-xl font-serif text-luxury-black tracking-wider flex items-center gap-2">
                  WOVEN BANARAS <span className="font-sans text-xs tracking-[0.2em] uppercase font-semibold text-luxury-gold">Drape Comparison</span>
                </h2>
                <p className="text-[10px] text-gray-400 uppercase tracking-widest mt-0.5">
                  Evaluate luxury handloom weaves side-by-side
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              {compareList.length > 0 && (
                <button 
                  onClick={clearCompare}
                  className="text-[10px] tracking-widest font-bold text-gray-400 hover:text-red-600 uppercase transition-colors"
                >
                  Clear All
                </button>
              )}
              <button 
                onClick={handleClose}
                className="h-9 w-9 hover:bg-gray-100 flex items-center justify-center rounded-full text-gray-500 hover:text-luxury-black transition-colors"
                id="close-compare-modal"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Comparison Body */}
          <div className="flex-1 overflow-y-auto p-6 scrollbar-thin">
            {compareList.length === 0 ? (
              // Empty State
              <div className="h-full flex flex-col items-center justify-center py-20 text-center px-4">
                <div className="h-16 w-16 bg-luxury-cream/30 text-luxury-gold rounded-full flex items-center justify-center mb-6">
                  <Scale size={32} />
                </div>
                <h3 className="text-2xl font-serif text-luxury-black mb-3">Compare Exquisite Masterpieces</h3>
                <p className="text-xs text-gray-400 max-w-md mx-auto leading-relaxed mb-8">
                  Add premium banarasi sarees side-by-side to compare intricate weaves, materials, patterns, and zari details to find your perfect heirloom.
                </p>
                
                {/* Search/Select Trigger inside Empty State */}
                <div className="w-full max-w-md relative">
                  <button
                    onClick={() => setShowAddSelectorForSlot(0)}
                    className="w-full py-3.5 bg-luxury-black text-white hover:bg-luxury-gold hover:text-luxury-black font-bold text-xs tracking-[0.25em] uppercase transition-all flex items-center justify-center gap-2.5 shadow-md"
                  >
                    <Plus size={16} /> SELECT FIRST PRODUCT
                  </button>
                </div>
              </div>
            ) : (
              // Comparison Table/Grid
              <div className="h-full flex flex-col gap-6">
                
                {/* Main Product Card Columns */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
                  {Array.from({ length: maxSlots }).map((_, idx) => {
                    const item = compareList[idx];

                    if (item) {
                      return (
                        <div key={item.id} className="border border-luxury-border/50 rounded p-4 bg-white relative flex flex-col justify-between shadow-sm hover:shadow-md transition-all group">
                          {/* Remove button */}
                          <button
                            onClick={() => toggleCompare(item)}
                            className="absolute top-3 right-3 p-1.5 bg-white/90 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded-full shadow-sm border border-gray-100 transition-colors z-10"
                            title="Remove from comparison"
                          >
                            <Trash2 size={13} />
                          </button>

                          <div>
                            {/* Saree Image */}
                            <div 
                              onClick={() => { handleClose(); navigateTo("product-details", item); }}
                              className="aspect-[4/5] overflow-hidden bg-gray-50 mb-4 rounded-sm cursor-pointer relative"
                            >
                              <img 
                                src={item.images[0]} 
                                alt={item.name} 
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                              />
                            </div>

                            {/* Saree Metadata */}
                            <div className="flex items-center gap-1.5 text-[9px] font-sans uppercase font-semibold text-luxury-gold tracking-widest mb-1">
                              <span>{item.fabric}</span>
                              <span className="text-gray-300">•</span>
                              <span className="text-gray-400">{item.collection || "Bespoke Collection"}</span>
                            </div>

                            <h3 
                              onClick={() => { handleClose(); navigateTo("product-details", item); }}
                              className="font-serif text-sm text-luxury-black font-bold tracking-wide hover:text-luxury-gold transition-colors cursor-pointer line-clamp-1 mb-1"
                            >
                              {item.name}
                            </h3>

                            {/* Rating */}
                            <div className="flex items-center gap-1 mb-3">
                              <div className="flex text-luxury-gold">
                                {[...Array(5)].map((_, i) => (
                                  <Sparkles key={i} size={8} className={i < Math.floor(item.rating) ? "fill-current" : "text-gray-200"} />
                                ))}
                              </div>
                              <span className="text-[9px] text-gray-400 font-mono">({item.reviewCount})</span>
                            </div>
                          </div>

                          {/* Quick Purchase actions */}
                          <div className="mt-4 space-y-2">
                            <div className="flex items-center justify-between font-mono mb-2">
                              <span className="text-[10px] text-gray-400 uppercase tracking-widest">Investment</span>
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-sm text-luxury-black">
                                  ₹{(item.discountPrice || item.price).toLocaleString()}
                                </span>
                                {item.discountPrice && (
                                  <span className="text-[10px] text-red-500 line-through">
                                    ₹{item.price.toLocaleString()}
                                  </span>
                                )}
                              </div>
                            </div>

                            <button 
                              onClick={() => moveToCart(item)}
                              disabled={item.stock === 0}
                              className="w-full py-2 bg-luxury-black text-white text-[9px] uppercase tracking-widest font-bold hover:bg-luxury-gold hover:text-luxury-black transition-colors flex items-center justify-center gap-2"
                            >
                              <ShoppingBag size={12} /> Add to Bag
                            </button>
                            <button 
                              onClick={() => buyNow(item)}
                              disabled={item.stock === 0}
                              className="w-full py-2 border border-luxury-black text-luxury-black text-[9px] uppercase tracking-widest font-bold hover:bg-gray-100 transition-colors flex items-center justify-center gap-1"
                            >
                              Instant Checkout <ArrowRight size={10} />
                            </button>
                          </div>
                        </div>
                      );
                    }

                    // Empty Slot with Selector
                    return (
                      <div 
                        key={`empty-slot-${idx}`} 
                        className="border border-dashed border-luxury-border rounded-lg bg-luxury-gray-light/10 p-6 flex flex-col items-center justify-center text-center relative h-full min-h-[300px]"
                      >
                        {showAddSelectorForSlot === idx ? (
                          // Active Selector State
                          <div className="absolute inset-0 bg-white p-4 flex flex-col z-20">
                            <div className="flex items-center justify-between border-b border-gray-100 pb-2 mb-3">
                              <span className="text-[10px] tracking-widest font-sans font-bold text-luxury-gold uppercase">Add Drape</span>
                              <button 
                                onClick={() => setShowAddSelectorForSlot(null)}
                                className="text-gray-400 hover:text-luxury-black"
                              >
                                <X size={14} />
                              </button>
                            </div>

                            {/* Search Input */}
                            <div className="relative mb-3 shrink-0">
                              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                              <input 
                                type="text"
                                placeholder="Search by name, fabric..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-8 pr-3 py-1.5 border border-luxury-border text-xs focus:outline-none focus:border-luxury-gold font-sans placeholder-gray-300"
                              />
                            </div>

                            {/* Search results */}
                            <div className="flex-1 overflow-y-auto space-y-2 text-left pr-1">
                              {filteredAvailable.length === 0 ? (
                                <p className="text-[10px] text-gray-400 text-center py-4">No available sarees found.</p>
                              ) : (
                                filteredAvailable.map(p => (
                                  <div 
                                    key={p.id}
                                    onClick={() => {
                                      toggleCompare(p);
                                      setShowAddSelectorForSlot(null);
                                      setSearchQuery("");
                                    }}
                                    className="flex items-center gap-2.5 p-1.5 hover:bg-luxury-gray-light/30 rounded cursor-pointer transition-colors border border-transparent hover:border-luxury-border/30"
                                  >
                                    <div className="h-11 w-8 rounded overflow-hidden shrink-0 bg-gray-100">
                                      <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <h4 className="text-[11px] font-medium text-luxury-black truncate">{p.name}</h4>
                                      <p className="text-[9px] text-luxury-gold uppercase tracking-widest mt-0.5">{p.fabric}</p>
                                    </div>
                                    <span className="text-[10px] font-mono font-semibold text-gray-600">
                                      ₹{(p.discountPrice || p.price).toLocaleString()}
                                    </span>
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        ) : (
                          // Inactive Selector State
                          <div className="flex flex-col items-center justify-center">
                            <button 
                              onClick={() => setShowAddSelectorForSlot(idx)}
                              className="h-12 w-12 rounded-full border border-dashed border-luxury-gold/50 flex items-center justify-center text-luxury-gold hover:bg-luxury-gold hover:text-white transition-all cursor-pointer mb-4 hover:scale-105"
                            >
                              <Plus size={18} />
                            </button>
                            <span className="text-[11px] font-serif text-luxury-black font-semibold uppercase tracking-wider mb-1">Add Product</span>
                            <p className="text-[9px] text-gray-400 tracking-wider">Select a saree to compare details</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Side-by-Side Specifications comparison table */}
                <div className="border border-luxury-border/40 rounded overflow-hidden mt-2">
                  <div className="p-3 bg-luxury-gray-light/40 border-b border-luxury-border/30">
                    <h4 className="text-[10px] tracking-[0.25em] font-sans font-bold text-luxury-black uppercase">
                      Detailed Specifications
                    </h4>
                  </div>
                  
                  {/* Spec Rows */}
                  <div className="divide-y divide-luxury-border/20">
                    
                    {/* Weaver & Origin */}
                    <div className="grid grid-cols-4 text-xs font-sans items-center py-3 px-4">
                      <div className="font-semibold text-luxury-black text-[10px] tracking-wider uppercase col-span-1">Origin / Brand</div>
                      {Array.from({ length: maxSlots }).map((_, idx) => {
                        const item = compareList[idx];
                        return (
                          <div key={idx} className="col-span-1 px-2 text-gray-600 text-[11px] truncate">
                            {item ? (item.brand || "Woven Banaras Handloom") : <span className="text-gray-300">—</span>}
                          </div>
                        );
                      })}
                    </div>

                    {/* Loom Fabric */}
                    <div className="grid grid-cols-4 text-xs font-sans items-center py-3 px-4">
                      <div className="font-semibold text-luxury-black text-[10px] tracking-wider uppercase col-span-1">Fabric Saree</div>
                      {Array.from({ length: maxSlots }).map((_, idx) => {
                        const item = compareList[idx];
                        return (
                          <div key={idx} className="col-span-1 px-2 text-gray-600 font-medium text-[11px] truncate">
                            {item ? item.fabric : <span className="text-gray-300">—</span>}
                          </div>
                        );
                      })}
                    </div>

                    {/* Weave Pattern */}
                    <div className="grid grid-cols-4 text-xs font-sans items-center py-3 px-4">
                      <div className="font-semibold text-luxury-black text-[10px] tracking-wider uppercase col-span-1">Weave Pattern</div>
                      {Array.from({ length: maxSlots }).map((_, idx) => {
                        const item = compareList[idx];
                        return (
                          <div key={idx} className="col-span-1 px-2 text-gray-600 text-[11px] truncate">
                            {item ? (item.weave || "Traditional Handloom") : <span className="text-gray-300">—</span>}
                          </div>
                        );
                      })}
                    </div>

                    {/* Saree Length */}
                    <div className="grid grid-cols-4 text-xs font-sans items-center py-3 px-4">
                      <div className="font-semibold text-luxury-black text-[10px] tracking-wider uppercase col-span-1">Drape Length</div>
                      {Array.from({ length: maxSlots }).map((_, idx) => {
                        const item = compareList[idx];
                        return (
                          <div key={idx} className="col-span-1 px-2 text-gray-600 text-[11px] truncate">
                            {item ? (item.sareeLength || "5.5 Meters") : <span className="text-gray-300">—</span>}
                          </div>
                        );
                      })}
                    </div>

                    {/* Blouse Piece */}
                    <div className="grid grid-cols-4 text-xs font-sans items-center py-3 px-4">
                      <div className="font-semibold text-luxury-black text-[10px] tracking-wider uppercase col-span-1">Blouse Piece</div>
                      {Array.from({ length: maxSlots }).map((_, idx) => {
                        const item = compareList[idx];
                        return (
                          <div key={idx} className="col-span-1 px-2 text-gray-600 text-[11px] truncate">
                            {item ? (item.blouseIncluded ? `Yes (${item.blouseLength || "80 cm"})` : "No") : <span className="text-gray-300">—</span>}
                          </div>
                        );
                      })}
                    </div>

                    {/* Colors */}
                    <div className="grid grid-cols-4 text-xs font-sans items-center py-3 px-4">
                      <div className="font-semibold text-luxury-black text-[10px] tracking-wider uppercase col-span-1">Aura Colors</div>
                      {Array.from({ length: maxSlots }).map((_, idx) => {
                        const item = compareList[idx];
                        return (
                          <div key={idx} className="col-span-1 px-2">
                            {item ? (
                              <div className="flex gap-1.5 flex-wrap">
                                {item.colors.map(col => (
                                  <span key={col.name} className="inline-flex items-center gap-1 text-[9px] bg-gray-50 border border-gray-100 px-1.5 py-0.5 rounded" title={col.name}>
                                    <span className="w-1.5 h-1.5 rounded-full border border-gray-200" style={{ backgroundColor: col.hex }}></span>
                                    <span className="text-[8px] text-gray-500 max-w-[40px] truncate">{col.name}</span>
                                  </span>
                                ))}
                              </div>
                            ) : <span className="text-gray-300">—</span>}
                          </div>
                        );
                      })}
                    </div>

                    {/* Stock Status */}
                    <div className="grid grid-cols-4 text-xs font-sans items-center py-3 px-4">
                      <div className="font-semibold text-luxury-black text-[10px] tracking-wider uppercase col-span-1">Reserve Status</div>
                      {Array.from({ length: maxSlots }).map((_, idx) => {
                        const item = compareList[idx];
                        return (
                          <div key={idx} className="col-span-1 px-2">
                            {item ? (
                              item.stock > 0 ? (
                                <span className="text-green-600 text-[10px] font-bold tracking-wider uppercase">In Stock ({item.stock})</span>
                              ) : (
                                <span className="text-red-500 text-[10px] font-bold tracking-wider uppercase">Out of Stock</span>
                              )
                            ) : <span className="text-gray-300">—</span>}
                          </div>
                        );
                      })}
                    </div>

                    {/* Short Description */}
                    <div className="grid grid-cols-4 text-xs font-sans items-start py-4 px-4">
                      <div className="font-semibold text-luxury-black text-[10px] tracking-wider uppercase col-span-1">Zari & Design Detail</div>
                      {Array.from({ length: maxSlots }).map((_, idx) => {
                        const item = compareList[idx];
                        return (
                          <div key={idx} className="col-span-1 px-2 text-gray-500 text-[10px] leading-relaxed line-clamp-4">
                            {item ? item.description : <span className="text-gray-300">—</span>}
                          </div>
                        );
                      })}
                    </div>

                  </div>
                </div>

              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
