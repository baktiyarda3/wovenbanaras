/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { useApp } from "../core/providers/AppContext";
import { motion, AnimatePresence } from "motion/react";
import { 
  Search, 
  X, 
  TrendingUp, 
  Clock, 
  ChevronRight, 
  Star,
  Tag,
  ArrowRight,
  History,
  Trash2,
  Sparkles
} from "lucide-react";

export const SearchOverlay: React.FC = () => {
  const { 
    isSearchOverlayOpen, 
    setIsSearchOverlayOpen,
    searchQuery,
    setSearchQuery,
    products,
    categories,
    navigateTo,
    searchHistory,
    clearSearchHistory,
    addToSearchHistory,
    cmsNavigation,
    isReviewsEnabled
  } = useApp();

  const [localQuery, setLocalQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isSearchOverlayOpen) {
      setLocalQuery(searchQuery || "");
      setTimeout(() => inputRef.current?.focus(), 100);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isSearchOverlayOpen]);

  // Instant results
  const filteredProducts = products
    .filter(p => 
      p.name.toLowerCase().includes(localQuery.toLowerCase()) || 
      p.category.toLowerCase().includes(localQuery.toLowerCase())
    )
    .slice(0, 6);

  const filteredCategories = categories
    .filter(c => c.name.toLowerCase().includes(localQuery.toLowerCase()))
    .slice(0, 4);

  const handleSearch = (q: string) => {
    setSearchQuery(q);
    addToSearchHistory(q);
    setIsSearchOverlayOpen(false);
    navigateTo("search");
  };

  const trendingSearches = ["Banarasi Silk", "Bridal Saree", "Katan Silk", "Red Saree", "Luxury Collection"];

  if (!isSearchOverlayOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] bg-white flex flex-col"
        id="global-search-overlay"
      >
        {/* Header */}
        <div className="h-20 border-b border-gray-100 px-6 flex items-center justify-between">
          <div className="flex items-center gap-4 flex-1 max-w-4xl mx-auto">
            <Search className="text-luxury-gold shrink-0" size={24} />
            <input
              ref={inputRef}
              type="text"
              placeholder="Search products, collections, categories..."
              value={localQuery}
              onChange={(e) => setLocalQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch(localQuery)}
              className="w-full bg-transparent border-none text-2xl font-serif focus:ring-0 placeholder:text-gray-300"
            />
          </div>
          <button 
            onClick={() => setIsSearchOverlayOpen(false)}
            className="p-3 hover:bg-gray-50 rounded-full transition-colors shrink-0"
          >
            <X size={24} className="text-gray-400" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-12">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12">
            
            {/* Left Column: Suggestions & History */}
            <div className="lg:col-span-4 space-y-12">
              {/* Popular Searches */}
              <section>
                <h3 className="text-xs font-bold uppercase tracking-widest text-luxury-black mb-6 flex items-center gap-2">
                  <TrendingUp size={14} className="text-luxury-gold" />
                  Trending Searches
                </h3>
                <div className="flex flex-wrap gap-2">
                  {trendingSearches.map(term => (
                    <button
                      key={term}
                      onClick={() => handleSearch(term)}
                      className="px-4 py-2 bg-gray-50 hover:bg-luxury-cream/20 text-xs font-medium rounded-full border border-gray-100 transition-colors"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </section>

              {/* Recent History */}
              {searchHistory.length > 0 && (
                <section>
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-luxury-black flex items-center gap-2">
                      <Clock size={14} className="text-luxury-gold" />
                      Recent Searches
                    </h3>
                    <button 
                      onClick={clearSearchHistory}
                      className="text-[10px] uppercase font-bold text-gray-400 hover:text-red-500 transition-colors"
                    >
                      Clear All
                    </button>
                  </div>
                  <div className="space-y-3">
                    {searchHistory.map((term, i) => (
                      <button
                        key={i}
                        onClick={() => handleSearch(term)}
                        className="w-full flex items-center justify-between group py-2"
                      >
                        <div className="flex items-center gap-3">
                          <History size={14} className="text-gray-300" />
                          <span className="text-sm text-gray-600 group-hover:text-luxury-gold transition-colors">{term}</span>
                        </div>
                        <ChevronRight size={14} className="text-gray-200 opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0" />
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </div>

            {/* Right Column: Instant Results */}
            <div className="lg:col-span-8 space-y-12">
              {localQuery.length > 0 ? (
                <>
                  {/* Category Suggestions */}
                  {filteredCategories.length > 0 && (
                    <section>
                      <h3 className="text-xs font-bold uppercase tracking-widest text-luxury-black mb-6">Found Categories</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {filteredCategories.map(cat => (
                          <button
                            key={cat.id}
                            onClick={() => {
                              navigateTo("categories");
                              setIsSearchOverlayOpen(false);
                            }}
                            className="flex items-center gap-4 p-3 border border-gray-100 rounded-xl hover:border-luxury-gold/30 hover:shadow-sm transition-all text-left"
                          >
                            <div className="w-12 h-12 rounded-lg bg-luxury-cream/10 flex items-center justify-center shrink-0">
                              <Tag size={20} className="text-luxury-gold" />
                            </div>
                            <div>
                              <p className="text-sm font-bold text-luxury-black">{cat.name}</p>
                              <p className="text-[10px] text-gray-400 uppercase tracking-tighter">Category • Shop Collection</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Product Results */}
                  <section>
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-xs font-bold uppercase tracking-widest text-luxury-black">Top Matches</h3>
                      {filteredProducts.length > 0 && (
                        <button 
                          onClick={() => handleSearch(localQuery)}
                          className="text-[10px] uppercase font-bold text-luxury-gold hover:underline"
                        >
                          View All Results
                        </button>
                      )}
                    </div>
                    
                    {filteredProducts.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        {filteredProducts.map(product => (
                          <button
                            key={product.id}
                            onClick={() => {
                              navigateTo("product-details", product);
                              setIsSearchOverlayOpen(false);
                            }}
                            className="flex gap-4 group p-2 rounded-xl hover:bg-gray-50 transition-colors text-left"
                          >
                            <div className="w-24 h-32 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                              <img 
                                src={product.images[0]} 
                                alt={product.name}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                referrerPolicy="no-referrer"
                              />
                            </div>
                            <div className="flex flex-col justify-between py-1">
                              <div>
                                <p className="text-[10px] text-gray-400 uppercase tracking-widest mb-1">{product.category}</p>
                                <h4 className="text-sm font-serif font-bold text-luxury-black leading-snug">{product.name}</h4>
                                <div className="flex items-center gap-2 mt-2">
                                  <span className="text-sm font-bold text-luxury-gold">₹{product.price.toLocaleString()}</span>
                                  {product.originalPrice && (
                                    <span className="text-[10px] text-gray-400 line-through">₹{product.originalPrice.toLocaleString()}</span>
                                  )}
                                </div>
                              </div>
                              {isReviewsEnabled && (
                                <div className="flex items-center gap-1">
                                  <Star size={10} className="fill-luxury-gold text-luxury-gold" />
                                  <span className="text-[10px] font-bold text-luxury-black">{product.rating || 5}</span>
                                  <span className="text-[10px] text-gray-400 font-medium ml-1">({product.reviewCount || 0} Reviews)</span>
                                </div>
                              )}
                            </div>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="py-20 text-center bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                        <Search size={40} className="text-gray-200 mx-auto mb-4" />
                        <p className="text-luxury-black font-serif italic">No exact matches for "{localQuery}"</p>
                        <p className="text-xs text-gray-400 mt-2 uppercase tracking-widest font-medium">Try searching for broader terms like "Silk" or "Banarasi"</p>
                      </div>
                    )}
                  </section>
                </>
              ) : (
                <div className="h-full flex flex-col justify-center items-center text-center opacity-40">
                  <Sparkles size={64} className="text-luxury-gold mb-6 animate-pulse" />
                  <h2 className="text-2xl font-serif text-luxury-black">Start Your Royal Discovery</h2>
                  <p className="text-sm text-gray-400 mt-2 uppercase tracking-widest font-medium max-w-xs">Enter a search term to find the finest handloom Banaras creations.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
