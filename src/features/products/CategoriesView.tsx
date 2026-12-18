/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useApp } from "../../core/providers/AppContext";
import { SareeFabric, SareeProduct } from "../../types";
import { Heart, Eye, SlidersHorizontal, Sparkles, Search, Filter, X, ShoppingBag, BarChart2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { SEOMeta } from "../../components/SEOMeta";

export const CategoriesView: React.FC = () => {
  const { toggleWishlist, isInWishlist, toggleCompare, isInCompare, navigateTo, cart, addToCart, products, isLoading, isReviewsEnabled } = useApp();
  
  const [limitCount, setLimitCount] = useState(15);
  
  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedFabric, setSelectedFabric] = useState<string>("All");
  const [sortBy, setSortBy] = useState<string>("default");
  
  // More Filters
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 100000]);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [onSaleOnly, setOnSaleOnly] = useState(false);
  const [minRating, setMinRating] = useState(0);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Synchronize fabric with window location hash
  useEffect(() => {
    const handleHashChange = () => {
      const hash = decodeURIComponent(window.location.hash.replace("#", ""));
      if (hash) {
        // Handle direct fabric matching or kebab-case matching
        const matchingFabric = Object.values(SareeFabric).find(
          val => val.toLowerCase() === hash.toLowerCase() || 
                 val.replace(/\s+/g, "-").toLowerCase() === hash.toLowerCase() ||
                 val.replace(/\s+/g, "_").toLowerCase() === hash.toLowerCase()
        );
        if (matchingFabric) {
          setSelectedFabric(matchingFabric);
        } else if (hash.toLowerCase() === "all" || hash.toLowerCase() === "categories") {
          setSelectedFabric("All");
        }
      }
    };
    handleHashChange();
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  // Client-side filtering for fields that require complex indexing or text search
  const filteredProducts = useMemo(() => {
    return products.filter(product => {
      // Fabric Filter
      if (selectedFabric !== "All" && product.fabric !== selectedFabric) return false;

      // Search
      if (debouncedSearch) {
        const searchLower = debouncedSearch.toLowerCase();
        const matchesName = product.name.toLowerCase().includes(searchLower);
        const matchesBrand = product.collection?.toLowerCase().includes(searchLower);
        const matchesFabric = product.fabric.toLowerCase().includes(searchLower);
        if (!matchesName && !matchesBrand && !matchesFabric) return false;
      }
      
      // Price Range
      const activePrice = product.discountPrice || product.price;
      if (activePrice < priceRange[0] || activePrice > priceRange[1]) return false;
      
      // Sale Only
      if (onSaleOnly && !product.discountPrice) return false;
      
      // Rating
      if (minRating > 0 && product.rating < minRating) return false;
      
      return true;
    });
  }, [products, debouncedSearch, priceRange, onSaleOnly, minRating, selectedFabric]);

  const handleLoadMore = () => {
    setLimitCount(prev => prev + 15);
  };

  const handleAddToCart = (e: React.MouseEvent, product: SareeProduct) => {
    e.stopPropagation();
    if (product.stock === 0) return;
    
    addToCart(product, product.colors?.[0] || { name: 'Default', hex: '#000000' }, 1);
  };

  return (
    <div className="w-full bg-white min-h-screen pt-3 sm:pt-4 pb-20 max-w-full overflow-x-hidden">
      {/* 1. Header Area */}
      <div className="w-[min(1600px,96vw)] mx-auto px-4 sm:px-6 pt-0 pb-4 border-b border-luxury-border/60 text-center">
        <div className="flex items-center justify-center gap-1.5 mb-1.5">
          <Sparkles size={11} className="text-luxury-gold" />
          <span className="text-[10px] tracking-[0.35em] text-luxury-gold uppercase font-bold font-sans">
            THE PRIVILEGED ARCHIVE
          </span>
        </div>
        <h2 className="text-2xl sm:text-4xl font-serif text-luxury-black tracking-[0.2em] font-semibold">
          WOVEN BANARAS HANDLOOM CATALOGUE
        </h2>
        <p className="text-xs text-gray-400 mt-1.5 font-light max-w-xl mx-auto leading-relaxed">
          Filter our collections by fabric composition, loom origin, or designer weave. All sourced direct from cooperatives.
        </p>
      </div>

      <div className="w-[min(1600px,96vw)] mx-auto px-4 sm:px-6 pt-4 pb-8 flex flex-col gap-0 max-w-full">
        
        {/* Top Controls Rail */}
        <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between w-full max-w-full overflow-hidden">
          
          {/* Fabric Quick Filters */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0 scrollbar-none flex-1 w-full max-w-full min-w-0 shrink-0 md:shrink">
            <button 
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className="flex items-center gap-2 px-3.5 py-1.5 text-[10px] tracking-[0.15em] font-sans font-medium uppercase border border-luxury-border hover:border-luxury-gold transition-all mr-1 shrink-0 cursor-pointer"
            >
              <Filter size={12} /> FILTERS
            </button>
            <div className="h-5 w-px bg-luxury-border mx-1 shrink-0"></div>
            {["All", ...Object.values(SareeFabric)].map(fabric => (
              <button
                key={fabric}
                onClick={() => setSelectedFabric(fabric)}
                className={`px-3.5 py-1.5 text-[10px] tracking-[0.15em] font-sans font-medium uppercase border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedFabric === fabric
                    ? "bg-luxury-black text-white border-luxury-black"
                    : "bg-transparent text-luxury-black border-luxury-border hover:border-luxury-gold hover:text-luxury-gold"
                }`}
              >
                {fabric}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 w-full md:w-auto max-w-full justify-between sm:justify-end">
            {/* Search */}
            <div className="relative flex-1 sm:flex-none min-w-[110px] max-w-[180px] sm:max-w-none">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              <input
                type="text"
                placeholder="SEARCH..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 border border-luxury-border text-[10px] tracking-widest font-sans uppercase focus:outline-none focus:border-luxury-gold sm:w-36 lg:w-56"
              />
            </div>
            
            {/* Sort */}
            <div className="flex-1 sm:flex-none min-w-[130px] max-w-[200px] sm:max-w-none">
              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value)}
                className="w-full border border-luxury-border px-2 sm:px-3 py-1.5 text-[10px] font-sans tracking-widest text-luxury-black focus:outline-none focus:border-luxury-gold uppercase bg-white cursor-pointer truncate"
              >
                <option value="default">EDITORIAL SELECTION</option>
                <option value="newest">NEWEST RELEASES</option>
                <option value="bestselling">BEST SELLING</option>
                <option value="price-asc">PRICE: LOW TO HIGH</option>
                <option value="price-desc">PRICE: HIGH TO LOW</option>
                <option value="rating">HIGHEST RATED</option>
              </select>
            </div>
          </div>
        </div>

        {/* Expanded Filters Panel */}
        <AnimatePresence>
          {isFilterOpen && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="p-6 bg-luxury-gray-light border border-luxury-border grid grid-cols-1 md:grid-cols-4 gap-6">
                <div>
                  <label className="block text-[10px] tracking-widest font-bold mb-3 uppercase">Availability</label>
                  <label className="flex items-center gap-2 text-xs font-sans cursor-pointer">
                    <input type="checkbox" checked={inStockOnly} onChange={e => setInStockOnly(e.target.checked)} className="accent-luxury-gold" />
                    In Stock Only
                  </label>
                  <label className="flex items-center gap-2 text-xs font-sans cursor-pointer mt-2">
                    <input type="checkbox" checked={onSaleOnly} onChange={e => setOnSaleOnly(e.target.checked)} className="accent-luxury-gold" />
                    On Sale / Discounted
                  </label>
                </div>
                <div>
                  <label className="block text-[10px] tracking-widest font-bold mb-3 uppercase">Price Range</label>
                  <input 
                    type="range" min="0" max="100000" step="500" 
                    value={priceRange[1]} 
                    onChange={e => setPriceRange([priceRange[0], parseInt(e.target.value)])}
                    className="w-full accent-luxury-gold"
                  />
                  <div className="flex justify-between text-xs font-mono mt-2 text-gray-500">
                    <span>₹0</span>
                    <span>₹{priceRange[1].toLocaleString()}</span>
                  </div>
                </div>
                {isReviewsEnabled && (
                  <div>
                    <label className="block text-[10px] tracking-widest font-bold mb-3 uppercase">Minimum Rating</label>
                    <select 
                      value={minRating} 
                      onChange={e => setMinRating(Number(e.target.value))}
                      className="w-full border border-luxury-border p-2 text-xs font-sans outline-none focus:border-luxury-gold"
                    >
                      <option value={0}>Any Rating</option>
                      <option value={4}>4 Stars & Above</option>
                      <option value={3}>3 Stars & Above</option>
                    </select>
                  </div>
                )}
                <div className="flex items-end justify-end">
                  <button 
                    onClick={() => {
                      setInStockOnly(false);
                      setOnSaleOnly(false);
                      setPriceRange([0, 100000]);
                      setMinRating(0);
                    }}
                    className="text-[10px] tracking-widest uppercase border-b border-luxury-black font-bold hover:text-luxury-gold hover:border-luxury-gold"
                  >
                    Clear Filters
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Grid */}
        {isLoading && products.length === 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-4 gap-y-10 md:gap-x-8 md:gap-y-16 mt-8">
            {[...Array(10)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="aspect-[3/4] bg-gray-200 w-full"></div>
                <div className="h-3 bg-gray-200 mt-4 w-3/4"></div>
                <div className="h-3 bg-gray-200 mt-2 w-1/2"></div>
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="py-24 text-center border border-dashed border-luxury-border mt-8">
            <p className="text-sm text-gray-400 font-sans">No products available.</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="py-24 text-center border border-dashed border-luxury-border mt-8">
            <p className="text-sm text-gray-400 font-sans">No luxury sarees match your refined criteria.</p>
            <button
              onClick={() => {
                setSelectedFabric("All");
                setSearchQuery("");
                setSortBy("default");
                setInStockOnly(false);
                setOnSaleOnly(false);
              }}
              className="mt-4 px-6 py-2.5 bg-luxury-black text-white text-[10px] tracking-[0.2em] font-bold hover:bg-luxury-gold hover:text-luxury-black transition-all cursor-pointer"
            >
              RESET ALL FILTERS
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-4 gap-y-10 md:gap-x-8 md:gap-y-16 mt-4">
              {filteredProducts.map(product => {
                const isFav = isInWishlist(product.id);
                const displayPrice = product.discountPrice || product.price;
                const hasDiscount = !!product.discountPrice;

                return (
                  <div key={product.id} className="group flex flex-col relative bg-white">
                    {/* Image Container */}
                    <div className="relative aspect-[3/4] w-full overflow-hidden bg-luxury-gray-light luxury-image-zoom cursor-pointer" onClick={() => navigateTo("product-details", product)}>
                      {product.images[0] ? (
                        <img
                          src={product.images[0]}
                          alt={product.name}
                          className={`w-full h-full object-cover object-center transition-opacity duration-500 ${product.images[1] ? 'group-hover:opacity-0' : ''}`}
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-full bg-luxury-cream/10 flex items-center justify-center text-[10px] text-gray-400 font-serif uppercase tracking-widest">Masterpiece</div>
                      )}
                      {product.images[1] && (
                        <img
                          src={product.images[1]}
                          alt={product.name + " alternate"}
                          className="w-full h-full object-cover object-center absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                          loading="lazy"
                        />
                      )}

                      {/* Badges */}
                      {product.stock <= 3 && product.stock > 0 && (
                        <span className="absolute bottom-4 left-4 bg-red-600 text-white text-[8px] tracking-[0.2em] font-sans font-bold px-2 py-0.5 uppercase z-10 animate-pulse">
                          ONLY {product.stock} LEFT
                        </span>
                      )}
                      {product.stock === 0 && (
                        <span className="absolute inset-0 bg-white/70 flex items-center justify-center text-luxury-black text-[10px] tracking-[0.3em] font-serif font-bold z-10">
                          OUT OF RESERVES
                        </span>
                      )}

                      <div className="absolute top-4 left-4 flex flex-col gap-1 z-10">
                        {product.isNewArrival && (
                          <span className="bg-luxury-black text-white text-[8px] tracking-[0.2em] font-sans font-bold px-2.5 py-1 uppercase shadow-md">
                            NEW
                          </span>
                        )}
                        {product.isBestSeller && !product.isNewArrival && (
                          <span className="bg-luxury-gold text-luxury-black text-[8px] tracking-[0.2em] font-sans font-bold px-2.5 py-1 uppercase shadow-md">
                            BEST SELLER
                          </span>
                        )}
                        {hasDiscount && (
                          <span className="bg-red-600 text-white text-[8px] tracking-[0.2em] font-sans font-bold px-2.5 py-1 uppercase shadow-md">
                            SALE {Math.round(((product.price - product.discountPrice!) / product.price) * 100)}%
                          </span>
                        )}
                      </div>

                      {/* Interactive Drawer */}
                      {product.stock > 0 && (
                        <div className="absolute inset-0 bg-luxury-black/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-3 z-10 hidden md:flex">
                          <button
                            onClick={(e) => { e.stopPropagation(); navigateTo("product-details", product); }}
                            className="h-10 w-10 rounded-full bg-white text-luxury-black hover:bg-luxury-black hover:text-white transition-all shadow-md flex items-center justify-center cursor-pointer"
                            title="Quick View"
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            onClick={(e) => handleAddToCart(e, product)}
                            className="h-10 w-10 rounded-full bg-white text-luxury-black hover:bg-luxury-gold hover:text-white transition-all shadow-md flex items-center justify-center cursor-pointer"
                            title="Add to Cart"
                          >
                            <ShoppingBag size={16} />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); toggleWishlist(product); }}
                            className={`h-10 w-10 rounded-full bg-white transition-all shadow-md flex items-center justify-center cursor-pointer ${
                              isFav ? "text-red-500" : "text-luxury-black hover:text-red-500"
                            }`}
                            title={isFav ? "Remove Wishlist" : "Add Wishlist"}
                          >
                            <Heart size={16} className={isFav ? "fill-current" : ""} />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); toggleCompare(product); }}
                            className={`h-10 w-10 rounded-full bg-white transition-all shadow-md flex items-center justify-center cursor-pointer ${
                              isInCompare(product.id) ? "text-luxury-gold" : "text-luxury-black hover:text-luxury-gold"
                            }`}
                            title={isInCompare(product.id) ? "Remove Compare" : "Compare Product"}
                          >
                            <BarChart2 size={16} />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Saree Details */}
                    <div className="mt-4 flex flex-col">
                      <div className="flex items-center justify-between text-[9px] tracking-widest text-gray-400 font-sans uppercase">
                        <span className="font-semibold text-luxury-gold">{product.fabric}</span>
                        <span>{product.collection || 'Bespoke'}</span>
                      </div>
                      
                      <h3
                        onClick={() => navigateTo("product-details", product)}
                        className="text-xs sm:text-sm font-serif text-luxury-black tracking-widest font-semibold mt-1 hover:text-luxury-gold transition-colors cursor-pointer line-clamp-1"
                        title={product.name}
                      >
                        {product.name}
                      </h3>
                      
                      {/* Rating (if any) */}
                      {isReviewsEnabled && product.rating > 0 && (
                        <div className="flex items-center gap-1 mt-1">
                          <div className="flex text-luxury-gold">
                            {[...Array(5)].map((_, i) => (
                              <Sparkles key={i} size={8} className={i < Math.floor(product.rating) ? "fill-current" : "text-gray-300"} />
                            ))}
                          </div>
                          <span className="text-[9px] text-gray-400">({product.reviewCount || 0})</span>
                        </div>
                      )}

                      <div className="flex items-center gap-2 mt-2 font-mono text-xs text-luxury-black">
                        {hasDiscount ? (
                          <>
                            <span className="text-red-600 font-semibold">₹{product.discountPrice?.toLocaleString()}</span>
                            <span className="text-gray-400 line-through">₹{product.price.toLocaleString()}</span>
                          </>
                        ) : (
                          <span className="font-semibold">₹{product.price.toLocaleString()}</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            
            {/* Load More Pagination */}
            {products.length === limitCount && (
              <div className="flex justify-center mt-16">
                <button 
                  onClick={handleLoadMore}
                  className="px-8 py-3 border border-luxury-black text-luxury-black text-[10px] tracking-[0.2em] font-bold uppercase hover:bg-luxury-black hover:text-white transition-all"
                >
                  {isLoading ? "LOADING ARCHIVES..." : "DISCOVER MORE"}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
