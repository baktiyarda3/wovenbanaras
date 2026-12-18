/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { useApp } from "../../core/providers/AppContext";
import { Search, Heart, Eye, Sparkles, X, Mic, History, TrendingUp, Filter, ChevronDown, SlidersHorizontal, Loader2 } from "lucide-react";
import { SareeProduct, SearchSettings, TrendingSearch, PopularSearch, Synonym } from "../../types";
import { searchService } from "../../core/services/searchService";

type SortOption = "relevance" | "latest" | "best_selling" | "highest_rated" | "price_asc" | "price_desc" | "discount_desc";

export const SearchView: React.FC = () => {
  const {
    products,
    searchQuery,
    setSearchQuery,
    toggleWishlist,
    isInWishlist,
    navigateTo,
    cmsSearch,
    user
  } = useApp();

  const [localQuery, setLocalQuery] = useState(searchQuery);
  const [history, setHistory] = useState<string[]>([]);
  const [trending, setTrending] = useState<TrendingSearch[]>([]);
  const [popular, setPopular] = useState<PopularSearch[]>([]);
  const [synonyms, setSynonyms] = useState<Synonym[]>([]);
  const [settings, setSettings] = useState<SearchSettings>({ isEnabled: true, autocompleteEnabled: true, maxResults: 100, analyticsEnabled: true });
  
  const [isFocused, setIsFocused] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("relevance");
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  
  // Filters State
  const [filterCategory, setFilterCategory] = useState<string[]>([]);
  const [filterBrand, setFilterBrand] = useState<string[]>([]);
  const [filterFabric, setFilterFabric] = useState<string[]>([]);
  const [filterColor, setFilterColor] = useState<string[]>([]);
  const [filterPrice, setFilterPrice] = useState<[number, number]>([0, 500000]);
  const [filterAvailability, setFilterAvailability] = useState<boolean | null>(null);
  const [filterDiscount, setFilterDiscount] = useState<boolean>(false);
  const [filterRating, setFilterRating] = useState<number>(0);
  
  const searchInputRef = useRef<HTMLInputElement>(null);
  
  const PAGE_SIZE = 12;

  // Load Search Context Data
  useEffect(() => {
    const initSearch = async () => {
      try {
        const [sets, hist, trend, pop, syns] = await Promise.all([
          searchService.getSettings(),
          searchService.getRecentSearches(user?.uid),
          searchService.getTrendingSearches(),
          searchService.getPopularSearches(),
          searchService.getSynonyms()
        ]);
        setSettings(sets);
        setHistory(hist);
        setTrending(trend);
        setPopular(pop);
        setSynonyms(syns);
      } catch (err) {
        console.error("Failed to init search", err);
      }
    };
    initSearch();
  }, [user]);

  const saveHistory = async (q: string) => {
    if (!q.trim() || !settings.isEnabled) return;
    try {
      await searchService.addSearchHistory(q, user?.uid);
      const newHistory = await searchService.getRecentSearches(user?.uid);
      setHistory(newHistory);
    } catch (e) {
      console.error(e);
    }
  };

  const clearHistory = async () => {
    try {
      await searchService.clearRecentSearches(user?.uid);
      setHistory([]);
    } catch (e) {
      console.error(e);
    }
  };

  // Debounce effect
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(localQuery);
      setPage(1);
      if (localQuery.trim() !== "") {
         setIsLoading(true);
         // Simulate network latency for skeleton
         setTimeout(() => setIsLoading(false), 600);
      } else {
         setIsLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [localQuery, setSearchQuery]);

  // Extract dynamic filters from products
  const categories = useMemo(() => Array.from(new Set(products.map(p => p.category).filter(Boolean))), [products]);
  const brands = useMemo(() => Array.from(new Set(products.map(p => p.brand).filter(Boolean))), [products]);
  const fabrics = useMemo(() => Array.from(new Set(products.map(p => p.fabric))), [products]);
  const colors = useMemo(() => {
    const allColors = new Set<string>();
    products.forEach(p => p.colors?.forEach(c => allColors.add(c.name)));
    return Array.from(allColors);
  }, [products]);

  // Search logic
  const searchedProducts = useMemo(() => {
    if (!settings.isEnabled) return [];
    
    let result = products.filter(p => !p.isDisabled && !p.isDeleted);
    
    // Text search
    const q = searchQuery.toLowerCase().trim();
    if (q) {
      // Find matching synonyms
      const matchingSynonyms = synonyms.find(s => 
        s.word.toLowerCase() === q || s.synonyms.some(syn => syn.toLowerCase() === q)
      );
      
      const searchTerms = [q];
      if (matchingSynonyms) {
        searchTerms.push(matchingSynonyms.word.toLowerCase());
        matchingSynonyms.synonyms.forEach(syn => searchTerms.push(syn.toLowerCase()));
      }
      
      result = result.filter(p => {
        const textToSearch = [
          p.name,
          p.sku,
          p.fabric,
          p.weave,
          p.collection,
          p.brand,
          p.category,
          p.subcategory,
          ...(p.tags || []),
          ...(p.colors?.map(c => c.name) || [])
        ].filter(Boolean).join(" ").toLowerCase();
        
        return searchTerms.some(term => textToSearch.includes(term));
      });
    }
    
    // Filters
    if (filterCategory.length > 0) {
      result = result.filter(p => p.category && filterCategory.includes(p.category));
    }
    if (filterBrand.length > 0) {
      result = result.filter(p => p.brand && filterBrand.includes(p.brand));
    }
    if (filterFabric.length > 0) {
      result = result.filter(p => filterFabric.includes(p.fabric));
    }
    if (filterColor.length > 0) {
      result = result.filter(p => p.colors?.some(c => filterColor.includes(c.name)));
    }
    if (filterAvailability !== null) {
      if (filterAvailability) result = result.filter(p => p.stock > 0);
      else result = result.filter(p => p.stock === 0);
    }
    if (filterDiscount) {
      result = result.filter(p => p.discountPrice && p.discountPrice > 0);
    }
    if (filterRating > 0) {
      result = result.filter(p => p.rating >= filterRating);
    }
    
    result = result.filter(p => {
      const pPrice = p.discountPrice || p.price;
      return pPrice >= filterPrice[0] && pPrice <= filterPrice[1];
    });

    // Sorting
    result = [...result].sort((a, b) => {
      const aPrice = a.discountPrice || a.price;
      const bPrice = b.discountPrice || b.price;
      
      switch (sortBy) {
        case "price_asc": return aPrice - bPrice;
        case "price_desc": return bPrice - aPrice;
        case "highest_rated": return (b.rating || 0) - (a.rating || 0);
        case "best_selling": return (b.isBestSeller ? 1 : 0) - (a.isBestSeller ? 1 : 0);
        case "latest": return (b.isNewArrival ? 1 : 0) - (a.isNewArrival ? 1 : 0);
        case "discount_desc": 
          const aDisc = a.discountPrice ? (a.price - a.discountPrice)/a.price : 0;
          const bDisc = b.discountPrice ? (b.price - b.discountPrice)/b.price : 0;
          return bDisc - aDisc;
        case "relevance":
        default:
          return 0;
      }
    });

    // Apply max results setting
    if (settings.maxResults > 0) {
      result = result.slice(0, settings.maxResults);
    }

    return result;
  }, [products, searchQuery, filterCategory, filterBrand, filterFabric, filterColor, filterAvailability, filterPrice, filterDiscount, filterRating, sortBy, synonyms, settings]);

  const displayedProducts = useMemo(() => {
    return searchedProducts.slice(0, page * PAGE_SIZE);
  }, [searchedProducts, page]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (localQuery.trim()) {
      saveHistory(localQuery);
      searchInputRef.current?.blur();
      setIsFocused(false);
    }
  };
  
  const handleSuggestionClick = (sugg: string) => {
    setLocalQuery(sugg);
    saveHistory(sugg);
    setIsFocused(false);
  };

  const toggleFilter = (setter: any, val: string) => {
    setter((prev: string[]) => prev.includes(val) ? prev.filter(x => x !== val) : [...prev, val]);
  };

  return (
    <div className="w-full bg-white pb-24 min-h-screen font-sans">
      {/* Search Header Banner */}
      <div className="w-[min(1600px,96vw)] mx-auto px-6 py-12 border-b border-luxury-border/60 text-center flex flex-col items-center">
        <div className="flex items-center justify-center gap-1.5 mb-2">
          <Sparkles size={11} className="text-luxury-gold" />
          <span className="text-[10px] tracking-[0.35em] text-luxury-gold uppercase font-bold font-sans">
            CURATED COLLECTIONS
          </span>
        </div>
        <h2 className="text-2xl sm:text-4xl font-serif text-luxury-black tracking-[0.2em] font-semibold mb-6">
          {cmsSearch?.bannerTitle || "CURATED SEARCH"}
        </h2>
        
        {/* Search Input block */}
        <div className="max-w-3xl w-full relative z-30">
          <form onSubmit={handleSearchSubmit} className="relative">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
              <Search size={18} />
            </div>
            <input
              ref={searchInputRef}
              type="text"
              value={localQuery}
              onChange={e => setLocalQuery(e.target.value)}
              onFocus={() => setIsFocused(true)}
              placeholder="SEARCH BY WEAVE, FABRIC, OR SKU SPECIFICS..."
              className="w-full pl-12 pr-16 py-4 border border-luxury-border focus:border-luxury-gold outline-none text-xs tracking-widest font-semibold placeholder:text-gray-400 uppercase bg-luxury-cream/20 shadow-sm"
            />
            {localQuery && (
              <button 
                type="button" 
                onClick={() => { setLocalQuery(""); searchInputRef.current?.focus(); }}
                className="absolute right-12 top-1/2 -translate-y-1/2 text-gray-400 hover:text-luxury-black transition-colors"
              >
                <X size={16} />
              </button>
            )}
            <button 
              type="button"
              className="absolute right-4 top-1/2 -translate-y-1/2 text-luxury-gold hover:text-luxury-black transition-colors"
              title="Voice Search"
            >
              <Mic size={18} />
            </button>
          </form>

          {/* Auto Suggestions & History Panel */}
          {isFocused && !localQuery && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-luxury-border/60 shadow-xl z-40 p-6 text-left flex flex-col md:flex-row gap-8">
              {/* History */}
              {history.length > 0 && (
                <div className="flex-1">
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-[10px] tracking-widest font-bold text-gray-400 uppercase flex items-center gap-1.5">
                      <History size={12} /> Recent Searches
                    </span>
                    <button onClick={clearHistory} className="text-[9px] text-red-400 hover:text-red-600 uppercase tracking-wider">Clear</button>
                  </div>
                  <ul className="flex flex-col gap-2 text-xs font-semibold tracking-wider text-luxury-black">
                    {history.map((h, i) => (
                      <li key={i} onClick={() => handleSuggestionClick(h)} className="cursor-pointer hover:text-luxury-gold transition-colors">{h}</li>
                    ))}
                  </ul>
                </div>
              )}
              
              {/* Trending */}
              <div className="flex-1">
                <span className="text-[10px] tracking-widest font-bold text-gray-400 uppercase flex items-center gap-1.5 mb-3">
                  <TrendingUp size={12} /> Trending & Popular
                </span>
                <div className="flex flex-wrap gap-2">
                  {trending.map((t) => (
                    <button 
                      key={t.id} 
                      onClick={() => handleSuggestionClick(t.keyword)}
                      className="text-[10px] font-semibold tracking-widest uppercase border border-gray-200 bg-gray-50 px-3 py-1.5 hover:border-luxury-gold hover:text-luxury-gold transition-all"
                    >
                      {t.keyword} <span className="text-red-500 opacity-60">↑</span>
                    </button>
                  ))}
                  {popular.map((p) => (
                    <button 
                      key={p.id} 
                      onClick={() => handleSuggestionClick(p.keyword)}
                      className="text-[10px] font-semibold tracking-widest uppercase border border-gray-200 bg-gray-50 px-3 py-1.5 hover:border-luxury-gold hover:text-luxury-gold transition-all"
                    >
                      {p.keyword}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Search Suggestions */}
          {isFocused && localQuery && settings.autocompleteEnabled && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-luxury-border/60 shadow-xl z-40 p-4 text-left">
              <span className="text-[10px] tracking-widest font-bold text-gray-400 uppercase mb-3 block">Suggestions</span>
              <ul className="flex flex-col gap-3 text-xs font-semibold tracking-wider text-luxury-black">
                {Array.from(new Set(
                  products
                    .filter(p => p.name.toLowerCase().includes(localQuery.toLowerCase()) || p.tags?.some(t => t.toLowerCase().includes(localQuery.toLowerCase())))
                    .map(p => p.name)
                )).slice(0, 5).map((s: string, i: number) => (
                  <li key={i} onClick={() => handleSuggestionClick(s)} className="cursor-pointer hover:text-luxury-gold transition-colors flex items-center gap-2">
                    <Search size={12} className="text-gray-400" /> {s}
                  </li>
                ))}
                <li 
                  onClick={() => handleSearchSubmit({ preventDefault: ()=>{} } as any)}
                  className="cursor-pointer text-luxury-gold flex items-center gap-2 mt-2 pt-2 border-t border-gray-100"
                >
                  <Search size={12} /> View all results for "{localQuery}"
                </li>
              </ul>
            </div>
          )}
        </div>
      </div>
      
      {/* Background click handler to close suggestions */}
      {isFocused && (
        <div className="fixed inset-0 z-20" onClick={() => setIsFocused(false)} />
      )}

      {/* Main Results Layout */}
      <div className="w-[min(1600px,96vw)] mx-auto px-6 mt-8 flex flex-col md:flex-row gap-8 relative z-10">
        
        {/* Left: Filters Sidebar */}
        <div className={`md:w-64 shrink-0 flex flex-col gap-8 ${showFilters ? 'block' : 'hidden md:flex'}`}>
          <div className="flex items-center justify-between md:hidden">
            <span className="text-xs font-bold tracking-widest uppercase">Filters</span>
            <button onClick={() => setShowFilters(false)}><X size={16} /></button>
          </div>
          
          {/* Category Filter */}
          {categories.length > 0 && (
            <div>
              <h4 className="text-[10px] font-bold tracking-widest uppercase text-luxury-black mb-3 border-b border-gray-200 pb-2 flex justify-between">
                Category <ChevronDown size={12} />
              </h4>
              <div className="flex flex-col gap-2 max-h-48 overflow-y-auto scrollbar-thin">
                {categories.map((c, i) => (
                  <label key={i} className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer">
                    <input type="checkbox" checked={filterCategory.includes(c)} onChange={() => toggleFilter(setFilterCategory, c)} className="accent-luxury-gold" />
                    <span>{c}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Brand Filter */}
          {brands.length > 0 && (
            <div>
              <h4 className="text-[10px] font-bold tracking-widest uppercase text-luxury-black mb-3 border-b border-gray-200 pb-2 flex justify-between">
                Brand <ChevronDown size={12} />
              </h4>
              <div className="flex flex-col gap-2 max-h-48 overflow-y-auto scrollbar-thin">
                {brands.map((b, i) => (
                  <label key={i} className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer">
                    <input type="checkbox" checked={filterBrand.includes(b)} onChange={() => toggleFilter(setFilterBrand, b)} className="accent-luxury-gold" />
                    <span>{b}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          
          {/* Fabric Filter */}
          <div>
            <h4 className="text-[10px] font-bold tracking-widest uppercase text-luxury-black mb-3 border-b border-gray-200 pb-2 flex justify-between">
              Fabric <ChevronDown size={12} />
            </h4>
            <div className="flex flex-col gap-2 max-h-48 overflow-y-auto scrollbar-thin">
              {fabrics.map((f, i) => (
                <label key={i} className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer">
                  <input type="checkbox" checked={filterFabric.includes(f)} onChange={() => toggleFilter(setFilterFabric, f)} className="accent-luxury-gold" />
                  <span>{f}</span>
                </label>
              ))}
            </div>
          </div>
          
          {/* Color Filter */}
          <div>
            <h4 className="text-[10px] font-bold tracking-widest uppercase text-luxury-black mb-3 border-b border-gray-200 pb-2 flex justify-between">
              Colors <ChevronDown size={12} />
            </h4>
            <div className="flex flex-col gap-2 max-h-48 overflow-y-auto scrollbar-thin">
              {colors.map((c, i) => (
                <label key={i} className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer">
                  <input type="checkbox" checked={filterColor.includes(c)} onChange={() => toggleFilter(setFilterColor, c)} className="accent-luxury-gold" />
                  <span>{c}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Availability Filter */}
          <div>
            <h4 className="text-[10px] font-bold tracking-widest uppercase text-luxury-black mb-3 border-b border-gray-200 pb-2 flex justify-between">
              Availability <ChevronDown size={12} />
            </h4>
            <div className="flex flex-col gap-2">
              <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer">
                <input type="radio" name="avail" checked={filterAvailability === null} onChange={() => setFilterAvailability(null)} className="accent-luxury-gold" />
                <span>All</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer">
                <input type="radio" name="avail" checked={filterAvailability === true} onChange={() => setFilterAvailability(true)} className="accent-luxury-gold" />
                <span>In Stock</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer">
                <input type="radio" name="avail" checked={filterAvailability === false} onChange={() => setFilterAvailability(false)} className="accent-luxury-gold" />
                <span>Out of Stock</span>
              </label>
            </div>
          </div>
          
          {/* Discount & Rating */}
          <div>
            <h4 className="text-[10px] font-bold tracking-widest uppercase text-luxury-black mb-3 border-b border-gray-200 pb-2 flex justify-between">
              Other Options <ChevronDown size={12} />
            </h4>
            <div className="flex flex-col gap-2">
              <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer">
                <input type="checkbox" checked={filterDiscount} onChange={() => setFilterDiscount(!filterDiscount)} className="accent-luxury-gold" />
                <span>On Sale / Discounted</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer">
                <input type="checkbox" checked={filterRating === 4} onChange={() => setFilterRating(filterRating === 4 ? 0 : 4)} className="accent-luxury-gold" />
                <span>4★ & Above</span>
              </label>
            </div>
          </div>
          
          {/* Clear Filters */}
          <button 
            onClick={() => { setFilterCategory([]); setFilterBrand([]); setFilterFabric([]); setFilterColor([]); setFilterAvailability(null); setFilterPrice([0,500000]); setFilterDiscount(false); setFilterRating(0); }}
            className="text-[10px] font-bold tracking-widest uppercase text-luxury-gold hover:text-luxury-black transition-colors text-left"
          >
            Clear All Filters
          </button>
        </div>

        {/* Right: Results Grid */}
        <div className="flex-1">
          {/* Top Bar */}
          <div className="flex flex-wrap justify-between items-center text-xs font-sans tracking-widest uppercase mb-8 pb-4 border-b border-luxury-border/40 gap-4">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => setShowFilters(!showFilters)} 
                className="md:hidden flex items-center gap-1.5 font-bold text-luxury-black"
              >
                <SlidersHorizontal size={14} /> Filters
              </button>
              <span className="font-mono text-luxury-black font-semibold">{searchedProducts.length} DESIGNS FOUND</span>
            </div>
            
            <div className="flex items-center gap-2">
              <span className="text-gray-400 font-bold">Sort By:</span>
              <select 
                value={sortBy} 
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="bg-transparent border-none outline-none font-semibold text-luxury-black cursor-pointer uppercase text-[10px] tracking-widest"
              >
                <option value="relevance">Relevance</option>
                <option value="latest">Latest</option>
                <option value="best_selling">Best Selling</option>
                <option value="highest_rated">Highest Rated</option>
                <option value="price_asc">Price (Low to High)</option>
                <option value="price_desc">Price (High to Low)</option>
                <option value="discount_desc">Biggest Discount</option>
              </select>
            </div>
          </div>

          {/* Grid */}
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-12">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="animate-pulse flex flex-col">
                  <div className="aspect-[3/4] bg-gray-200 mb-4" />
                  <div className="h-3 w-1/3 bg-gray-200 mb-2" />
                  <div className="h-4 w-3/4 bg-gray-200 mb-2" />
                  <div className="h-4 w-1/4 bg-gray-200" />
                </div>
              ))}
            </div>
          ) : searchedProducts.length === 0 ? (
            <div className="py-24 text-center border border-dashed border-luxury-border flex flex-col items-center">
              <Search size={32} className="text-gray-300 mb-4" />
              <p className="text-sm text-gray-500 font-sans font-semibold mb-2">No luxury drapes match your criteria.</p>
              <p className="text-[10px] text-gray-400 font-sans uppercase tracking-widest max-w-sm leading-relaxed">
                Try removing filters or searching for "{popular[0]?.keyword || 'Banarasi'}", "{popular[1]?.keyword || 'Zari Weave'}".
              </p>
              <button 
                onClick={() => { setLocalQuery(""); setSearchQuery(""); setFilterCategory([]); setFilterBrand([]); setFilterFabric([]); setFilterColor([]); setFilterAvailability(null); setFilterDiscount(false); setFilterRating(0); }}
                className="mt-6 border border-luxury-black text-luxury-black px-6 py-2 text-[10px] font-bold uppercase tracking-widest hover:bg-luxury-black hover:text-white transition-colors"
              >
                Clear Search
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-12">
                {displayedProducts.map(product => {
                  const isFav = isInWishlist(product.id);
                  const displayPrice = product.discountPrice || product.price;
                  const hasDiscount = !!product.discountPrice;
                  const isOutOfStock = product.stock === 0;

                  return (
                    <div key={product.id} className={`group flex flex-col relative bg-white ${isOutOfStock ? 'opacity-70' : ''}`}>
                      <div className="relative aspect-[3/4] w-full overflow-hidden bg-luxury-gray-light luxury-image-zoom border border-luxury-border/60">
                        {product.images[0] ? (
                          <img
                            src={product.images[0]}
                            alt={product.name}
                            className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full bg-luxury-cream/10 flex items-center justify-center text-[10px] text-gray-400 font-serif">Aura of Loom</div>
                        )}
                        {isOutOfStock && (
                          <div className="absolute top-3 left-3 bg-white px-2 py-1 text-[9px] font-bold tracking-widest uppercase shadow-sm z-10 text-gray-500">
                            Out of Stock
                          </div>
                        )}
                        {!isOutOfStock && product.isNewArrival && (
                          <div className="absolute top-3 left-3 bg-luxury-black text-white px-2 py-1 text-[9px] font-bold tracking-widest uppercase shadow-sm z-10">
                            New Arrival
                          </div>
                        )}
                        
                        <div className="absolute inset-0 bg-luxury-black/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-3 z-10">
                          <button
                            onClick={() => navigateTo("product-details", product)}
                            className="h-10 w-10 rounded-full bg-white text-luxury-black hover:bg-luxury-black hover:text-white transition-all shadow-md flex items-center justify-center cursor-pointer"
                            title="View Details"
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            onClick={() => toggleWishlist(product)}
                            className={`h-10 w-10 rounded-full bg-white transition-all shadow-md flex items-center justify-center cursor-pointer ${
                              isFav ? "text-red-500" : "text-luxury-black hover:text-red-500"
                            }`}
                            title={isFav ? "Remove Wishlist" : "Add Wishlist"}
                          >
                            <Heart size={16} className={isFav ? "fill-current" : ""} />
                          </button>
                        </div>
                      </div>
                      
                      <div className="mt-4 flex flex-col">
                        <div className="flex items-center justify-between text-[9px] tracking-widest text-gray-400 font-sans mb-1">
                          <span className="uppercase font-semibold text-luxury-gold">{product.fabric}</span>
                          <span className="font-mono">{product.sku}</span>
                        </div>
                        <h3
                          onClick={() => navigateTo("product-details", product)}
                          className="text-xs font-serif text-luxury-black tracking-widest font-semibold hover:text-luxury-gold transition-colors cursor-pointer truncate"
                          title={product.name}
                        >
                          {product.name}
                        </h3>
                        <div className="flex items-center gap-2 mt-1.5 font-mono text-xs text-luxury-black">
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

              {/* Infinite Scroll / Load More trigger */}
              {page * PAGE_SIZE < searchedProducts.length && (
                <div className="mt-16 flex justify-center">
                  <button 
                    onClick={() => {
                      setIsLoading(true);
                      setTimeout(() => {
                        setPage(p => p + 1);
                        setIsLoading(false);
                      }, 500);
                    }}
                    className="border border-luxury-black text-luxury-black px-8 py-3 text-xs font-bold tracking-[0.2em] uppercase hover:bg-luxury-black hover:text-white transition-all flex items-center gap-2"
                  >
                    {isLoading ? <Loader2 size={16} className="animate-spin" /> : null}
                    Load More Designs
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
