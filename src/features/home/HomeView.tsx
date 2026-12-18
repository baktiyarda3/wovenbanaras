/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, useRef } from "react";
import { useApp } from "../../core/providers/AppContext";
import { cmsAPI } from "../../core/services/apiClient";
import { cmsService } from "../../core/services/cmsService";
import { fetchWithCache, TTL_HOMEPAGE } from "../../core/services/cache";
import {
  SectionTitle,
  BannerWidget,
  CategoryCard,
  SkeletonLoader,
  Divider,
  SearchField,
  PrimaryButton,
  OutlinedButton
} from "../../components/design-system";
import { Sparkles, ShieldCheck, Package, Truck, ArrowRight, Compass, Eye, Heart, AlertCircle, BarChart2, ChevronLeft, ChevronRight } from "lucide-react";
import { SareeProduct, CMSHomepageSection } from "../../types";
import { SEOMeta } from "../../components/SEOMeta";

const BannerSlider: React.FC<{
  banners: any[];
  wrapperClassName?: string;
  className?: string;
  navigateTo: any;
  intervalMs?: number;
}> = ({ banners, wrapperClassName = "", className = "h-[450px] sm:h-[600px]", navigateTo, intervalMs = 3000 }) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (banners.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % banners.length);
    }, intervalMs);
    return () => clearInterval(interval);
  }, [banners.length, intervalMs]);

  if (banners.length === 0) return null;

  return (
    <div className={`relative w-full overflow-hidden ${wrapperClassName} ${className}`}>
      {banners.map((banner, index) => (
        <div
          key={banner.id}
          className={`absolute inset-0 transition-opacity duration-1000 ${
            index === currentIndex ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
          }`}
        >
          <BannerWidget
            imageUrl={banner.desktopImage}
            mobileImageUrl={banner.mobileImage}
            title={banner.title}
            subtitle={banner.subtitle ? `${banner.subtitle}\n${banner.description || ''}` : (banner.description || "")}
            linkText={banner.buttonText}
            onClick={banner.buttonUrl ? () => navigateTo(banner.buttonUrl as any) : undefined}
            overlayColor={banner.overlayColor}
            overlayOpacity={banner.overlayOpacity}
            textAlignment={banner.textAlignment}
            buttonStyle={banner.buttonStyle}
            className="w-full h-full"
          />
        </div>
      ))}
      
      {/* Dots Indicator */}
      {banners.length > 1 && (
        <div className="absolute bottom-6 left-0 right-0 z-20 flex justify-center gap-2">
          {banners.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentIndex(index)}
              className={`w-2.5 h-2.5 rounded-full transition-all ${
                index === currentIndex ? "bg-white scale-125" : "bg-white/50 hover:bg-white/80"
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const HomeView: React.FC = () => {
  const { navigateTo, products, banners, promotions, isLoading, globalError, cmsHomepage, toggleWishlist, isInWishlist, toggleCompare, isInCompare, clearRecentlyViewed, recentlyViewed } = useApp();
  const [sections, setSections] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchVal, setSearchVal] = useState("");
  const rvScrollRef = useRef<HTMLDivElement>(null);

  const scrollRecentlyViewed = (direction: "left" | "right") => {
    if (rvScrollRef.current) {
      const { scrollLeft, clientWidth } = rvScrollRef.current;
      const scrollAmount = clientWidth * 0.75;
      rvScrollRef.current.scrollTo({
        left: direction === "left" ? scrollLeft - scrollAmount : scrollLeft + scrollAmount,
        behavior: "smooth"
      });
    }
  };

  useEffect(() => {
    setLoading(true);
    fetchWithCache("homepage_sections", async () => {
      const list = await cmsAPI.getHomepageSections();
      return Array.isArray(list) ? list : [];
    }, [], TTL_HOMEPAGE).then((data: any[]) => {
      setSections(data.filter((s: any) => s.enabled !== false && s.isActive !== false));
      setLoading(false);
    }).catch(() => {
      setLoading(false);
    });
  }, []);

  const activeBanners = useMemo(() => {
    const now = new Date();
    
    // Process standard banners
    const standardBanners = banners
      .filter(banner => {
        if (!banner.enabled) return false;
        if (banner.startDate && new Date(banner.startDate) > now) return false;
        if (banner.endDate && new Date(banner.endDate) < now) return false;
        return true;
      });

    // Process promotions and map them to banner format
    const promoBanners = (promotions || [])
      .filter(promo => {
        if (!promo.enabled) return false;
        if (promo.startDate && new Date(promo.startDate) > now) return false;
        if (promo.endDate && new Date(promo.endDate) < now) return false;
        return true;
      })
      .map(promo => ({
        id: promo.id,
        title: promo.campaignName,
        subtitle: "Special Promotion",
        description: "",
        desktopImage: promo.bannerImage,
        mobileImage: promo.bannerImage,
        buttonText: "SHOP PROMOTION",
        buttonUrl: "categories",
        buttonStyle: "primary" as const,
        textAlignment: "center" as const,
        overlayColor: "#000000",
        overlayOpacity: 0.3,
        position: "middle" as const,
        displayOrder: promo.priority || 10,
        enabled: true,
        createdAt: promo.createdAt,
        updatedAt: promo.updatedAt
      }));

    return [...standardBanners, ...promoBanners]
      .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
  }, [banners, promotions]);

  const heroBanners = activeBanners.filter(b => b.position === 'hero');
  const middleBanners = activeBanners.filter(b => b.position === 'middle');
  const bottomBanners = activeBanners.filter(b => b.position === 'bottom');

  const handleSearchFocus = () => {
    navigateTo("search");
  };

  // Derive specialized product lists
  const featuredProducts = useMemo(() => products.slice(0, 3), [products]);
  const newArrivals = useMemo(() => products.filter(p => p.isNewArrival).slice(0, 3), [products]);
  const trending = useMemo(() => [...products].sort((a, b) => b.rating - a.rating).slice(0, 3), [products]);
  const bestSellers = useMemo(() => products.filter(p => p.isBestSeller).slice(0, 3), [products]);
  const flashSale = useMemo(() => products.filter(p => (p.discountPrice || 0) > 0).slice(0, 3), [products]);

  const categorySummary = useMemo(() => {
    const summary: Record<string, { name: string, count: number, imageUrl: string }> = {};
    products.forEach(p => {
      if (!p.category) return;
      if (!summary[p.category]) {
        summary[p.category] = { 
          name: p.category.toUpperCase(), 
          count: 0, 
          imageUrl: p.images?.[0] || "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80" 
        };
      }
      summary[p.category].count++;
    });
    // Fallback if no products
    if (Object.keys(summary).length === 0) {
      return [
        { name: "BANARASI KADWA SILK", count: 0, imageUrl: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=800&q=80" },
        { name: "KANCHIPURAM HEAVY", count: 0, imageUrl: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80" },
        { name: "TRANSLUCENT ORGANZA", count: 0, imageUrl: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80" }
      ];
    }
    return Object.values(summary).slice(0, 3);
  }, [products]);

  // Handle errors
  const [error, setError] = useState<string | null>(null);

  if (error || globalError) {
    return (
      <div className="w-full h-screen flex flex-col items-center justify-center bg-white p-4">
        <AlertCircle size={48} className="text-red-500 mb-4" />
        <h2 className="text-xl font-bold font-serif mb-2">Connection Interrupted</h2>
        <p className="text-sm text-gray-500 max-w-md text-center">
          We encountered an issue connecting to the Woven Banaras database. Please refresh or try again later.
        </p>
      </div>
    );
  }

  // Fallback layout if no CMS sections defined
  const displaySections = sections.length > 0
    ? [...sections].sort((a, b) => a.sortOrder - b.sortOrder)
    : [
        { id: "hero", type: "hero", enabled: true, sortOrder: 1, title: "", subtitle: "" },
        { id: "announcement", type: "announcement", enabled: true, sortOrder: 2, title: "", subtitle: "" },
        { id: "promotional_banner", type: "promotional_banner", enabled: true, sortOrder: 3, title: "EXCLUSIVE OFFERS", subtitle: "LIMITED TIME CURATIONS" },
        { id: "featured", type: "featured_collections", enabled: true, sortOrder: 4, title: "FEATURED COLLECTIONS", subtitle: "HEIRLOOM SPECS" }
      ];

  // Append recently viewed if not present in CMS layout but we have history
  if (recentlyViewed.length > 0 && !displaySections.some(s => s.type === "recently_viewed")) {
    displaySections.push({
      id: "recently_viewed",
      type: "recently_viewed",
      enabled: true,
      sortOrder: 99,
      title: "RECENTLY VIEWED",
      subtitle: "YOUR RECENT SELECTIONS"
    });
  }

  const renderSection = (section: any) => {
    if (!section.enabled) return null;

    switch (section.type) {
      case "hero":
        if (heroBanners.length === 0) return null;
        return (
          <section key={section.id} className="relative w-full flex flex-col">
            {isLoading ? (
              <SkeletonLoader variant="rectangular" className="w-full h-[450px] sm:h-[600px]" />
            ) : (
              <BannerSlider banners={heroBanners} navigateTo={navigateTo} className="h-[450px] sm:h-[600px]" intervalMs={cmsHomepage?.bannerSliderInterval} />
            )}
          </section>
        );

      case "announcement":
        return (
          <section key={section.id} className="w-full border-b border-luxury-border/50 py-12 bg-luxury-cream/10">
            <div className="w-[min(1600px,96vw)] mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
              <div className="flex flex-col items-center p-4">
                <div className="h-10 w-10 text-luxury-gold mb-3 flex items-center justify-center">
                  <ShieldCheck size={28} strokeWidth={1} />
                </div>
                <h4 className="text-[11px] font-serif tracking-[0.2em] text-luxury-black font-bold uppercase mb-1">
                  {section.title || "HERITAGE SEED CERTIFIED"}
                </h4>
                <p className="text-[11px] text-gray-400 font-light max-w-[260px] leading-relaxed">
                  {section.subtitle || "Every saree is signed by the Rural Weaver's Union, confirming strict hand-weaving guidelines."}
                </p>
              </div>
              <div className="flex flex-col items-center p-4">
                <div className="h-10 w-10 text-luxury-gold mb-3 flex items-center justify-center">
                  <Package size={28} strokeWidth={1} />
                </div>
                <h4 className="text-[11px] font-serif tracking-[0.2em] text-luxury-black font-bold uppercase mb-1">
                  PREMIUM DISPATCH
                </h4>
                <p className="text-[11px] text-gray-400 font-light max-w-[260px] leading-relaxed">
                  Drapes arrive enveloped in pure, breathable hand-spun cotton muslin shields.
                </p>
              </div>
              <div className="flex flex-col items-center p-4">
                <div className="h-10 w-10 text-luxury-gold mb-3 flex items-center justify-center">
                  <Truck size={28} strokeWidth={1} />
                </div>
                <h4 className="text-[11px] font-serif tracking-[0.2em] text-luxury-black font-bold uppercase mb-1">
                  CLIMATE DIRECT EXPRESS
                </h4>
                <p className="text-[11px] text-gray-400 font-light max-w-[260px] leading-relaxed">
                  Bespoke, temperature-controlled delivery ensures that delicate mulberry fibers preserve moisture.
                </p>
              </div>
            </div>
          </section>
        );

      case "categories":
        return (
          <section key={section.id} className="bg-luxury-gray-light/30 border-y border-luxury-border/50 py-16 sm:py-24">
            <div className="w-[min(1600px,96vw)] mx-auto px-6">
              <SectionTitle title={section.title} subtitle={section.subtitle} alignment="center" />
              {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-12">
                  {[1, 2, 3].map(i => <SkeletonLoader key={i} variant="rectangular" className="w-full aspect-square" />)}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-12">
                  {categorySummary.map((cat, idx) => (
                    <CategoryCard
                      key={idx}
                      imageUrl={cat.imageUrl}
                      title={cat.name}
                      count={cat.count}
                      onClick={() => navigateTo("categories")}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>
        );

      case "promotional_banner":
        if (middleBanners.length === 0) {
          // Fallback to legacy teaser if no dynamic middle banners
          return (
            <section key={section.id} className="w-[min(1600px,96vw)] mx-auto px-6 py-16 sm:py-24">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                {isLoading ? (
                  <>
                    <div className="lg:col-span-7"><SkeletonLoader variant="rectangular" className="w-full aspect-[4/3]" /></div>
                    <div className="lg:col-span-5"><SkeletonLoader variant="rectangular" className="w-full h-40" /></div>
                  </>
                ) : (
                  <>
                    <div className="lg:col-span-7 relative group overflow-hidden bg-luxury-black">
                      {(cmsHomepage?.aboutTeaser?.imageUrl) ? (
                        <img
                          src={cmsHomepage.aboutTeaser.imageUrl}
                          alt="Artisans loom"
                          className="w-full aspect-[4/3] object-cover opacity-80 group-hover:scale-102 transition-transform duration-700 ease-out"
                        />
                      ) : (
                        <img
                          src="https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=1200&q=80"
                          alt="Artisans loom fallback"
                          className="w-full aspect-[4/3] object-cover opacity-80 group-hover:scale-102 transition-transform duration-700 ease-out"
                        />
                      )}
                      <div className="absolute inset-0 bg-luxury-black/10"></div>
                    </div>
                    <div className="lg:col-span-5 flex flex-col gap-5">
                      <span className="text-luxury-gold text-[10px] tracking-[0.4em] font-sans font-bold uppercase">
                        {section.subtitle}
                      </span>
                      <h2 className="text-xl sm:text-2xl font-serif text-luxury-black tracking-[0.2em] font-bold leading-tight uppercase">
                        {section.title}
                      </h2>
                      <p className="text-xs text-gray-400 font-sans font-light leading-relaxed">
                        {cmsHomepage?.aboutTeaser?.content || "We return exactly 15% of all Woven Banaras membership revenue to our rural weaver collectives..."}
                      </p>
                      <Divider text="ZARA ALLIANCE" />
                      <PrimaryButton onClick={() => navigateTo("categories")} className="self-start">
                        EXPLORE COOPERATIVES
                      </PrimaryButton>
                    </div>
                  </>
                )}
              </div>
            </section>
          );
        }
        
        return (
          <section key={section.id} className="w-full py-12">
            <BannerSlider 
              banners={middleBanners} 
              navigateTo={navigateTo} 
              wrapperClassName="w-[min(1600px,96vw)] mx-auto px-6" 
              className="h-[350px] sm:h-[450px]" 
              intervalMs={cmsHomepage?.bannerSliderInterval}
            />
          </section>
        );

      case "bottom_banners":
        if (bottomBanners.length === 0) return null;
        return (
          <section key={section.id} className="w-full py-12 bg-luxury-cream/5">
            <BannerSlider 
              banners={bottomBanners} 
              navigateTo={navigateTo} 
              wrapperClassName="w-[min(1600px,96vw)] mx-auto px-6" 
              className="h-[300px] sm:h-[400px]" 
              intervalMs={cmsHomepage?.bannerSliderInterval}
            />
          </section>
        );

      case "footer":
        return null; // The app layout already renders a global footer, we just allow the section to be sorted/toggled here if they want an inline one, but let's skip rendering it here to prevent double footer.

      default: {
        // Handle all product list types (featured_collections, new_arrivals, etc.)
        let list: SareeProduct[] = [];
        if (section.type === "featured_collections") list = featuredProducts;
        else if (section.type === "new_arrivals") list = newArrivals;
        else if (section.type === "trending_sarees") list = trending;
        else if (section.type === "best_sellers") list = bestSellers;
        else if (section.type === "flash_sale") list = flashSale;
        else if (section.type === "recently_viewed") list = recentlyViewed;

        return (
          <section key={section.id} className="w-[min(1600px,96vw)] mx-auto px-6 py-16">
            <SectionTitle title={section.title} subtitle={section.subtitle} alignment="center" />
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 mt-12">
              {isLoading ? (
                [1, 2, 3].map((index) => (
                  <div key={index} className="flex flex-col border border-luxury-border/40 p-4 bg-white">
                    <div className="relative w-full aspect-[3/4]">
                      <SkeletonLoader variant="rectangular" height="100%" className="w-full" />
                    </div>
                    <div className="mt-4 flex flex-col gap-2">
                      <SkeletonLoader variant="text" width="40%" height={12} />
                      <SkeletonLoader variant="text" width="80%" height={14} className="mt-1" />
                    </div>
                  </div>
                ))
              ) : list.length > 0 ? (
                list.map((product) => (
                  <div key={product.id} onClick={() => navigateTo("product-details", product)} className="cursor-pointer flex flex-col border border-luxury-border/40 p-4 bg-white hover:shadow-lg transition-all duration-300">
                    <div className="relative w-full aspect-[3/4] bg-neutral-100 overflow-hidden group">
                      {product.images && product.images.length > 0 ? (
                        <img src={product.images[0]} alt={product.name} loading="lazy" className="w-full h-full object-cover hover:scale-105 transition-transform duration-500" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-neutral-400 text-xs">NO IMAGE</div>
                      )}
                      
                      <div className="absolute top-4 right-4 flex flex-col gap-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => { e.stopPropagation(); toggleWishlist(product); }}
                          className={`h-8 w-8 rounded-full bg-white shadow-md flex items-center justify-center transition-colors hover:text-red-500 ${isInWishlist(product.id) ? "text-red-500" : "text-luxury-black"}`}
                        >
                          <Heart size={14} className={isInWishlist(product.id) ? "fill-current" : ""} />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); toggleCompare(product); }}
                          className={`h-8 w-8 rounded-full bg-white shadow-md flex items-center justify-center transition-colors hover:text-luxury-gold ${isInCompare(product.id) ? "text-luxury-gold" : "text-luxury-black"}`}
                        >
                          <BarChart2 size={14} />
                        </button>
                      </div>

                      <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4 pointer-events-none">
                        <span className="text-[9px] font-mono font-bold text-white tracking-widest bg-luxury-black/80 px-3 py-1.5 uppercase pointer-events-auto">
                          VIEW DETAILS
                        </span>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-col gap-2">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-mono tracking-widest text-neutral-500 uppercase">{product.collection || "HOUSE"}</span>
                        <span className="text-[10px] font-sans font-bold text-luxury-black">₹{product.price.toLocaleString("en-IN")}</span>
                      </div>
                      <h3 className="text-sm font-serif font-bold text-luxury-black leading-snug">{product.name}</h3>
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-full py-12 flex flex-col items-center justify-center text-center bg-luxury-gray-light/20 border border-dashed border-luxury-border">
                  <Package size={32} className="text-luxury-border mb-3" />
                  <p className="text-xs text-neutral-400 font-sans tracking-widest uppercase">No products currently available in {section.title}</p>
                </div>
              )}
            </div>
            {list.length > 0 && (
              <div className="flex justify-center mt-12">
                <OutlinedButton onClick={() => navigateTo("categories")} className="flex items-center gap-2 group">
                  <span>CURATE COLLECTIONS</span>
                  <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                </OutlinedButton>
              </div>
            )}
          </section>
        );
      }
    }
  };

  return (
    <div className="w-full bg-white pb-20 animate-fade-in font-sans selection:bg-luxury-gold/20 select-none">
      <section className="w-full border-b border-luxury-border/50 py-4 bg-luxury-gray-light/30">
        <div className="max-w-3xl mx-auto px-4">
          <SearchField
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            onFocus={handleSearchFocus}
            onClear={() => setSearchVal("")}
            placeholder="Curate by weave, fabric, or motif (e.g. Kanchipuram, Zari)..."
          />
        </div>
      </section>

      {displaySections.map(section => renderSection(section))}

      {/* Recently Viewed Section */}
      {recentlyViewed && recentlyViewed.length > 0 && (
        <section id="recently-viewed-section" className="w-[min(1600px,96vw)] mx-auto px-6 py-16 mt-16 border-t border-luxury-border/30 relative">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
            <div className="md:text-left text-center flex-grow">
              <h2 className="text-xl sm:text-2xl font-serif text-luxury-black tracking-[0.2em] font-semibold uppercase">
                Recently Viewed
              </h2>
              <p className="text-[10px] tracking-widest text-gray-400 uppercase mt-2">
                Your recent selections
              </p>
            </div>
            <div className="flex items-center justify-center gap-4">
              <button 
                id="clear-history-btn"
                onClick={clearRecentlyViewed}
                className="text-[10px] tracking-[0.2em] text-neutral-400 hover:text-red-600 font-bold uppercase transition-colors border-b border-neutral-300 hover:border-red-600 pb-0.5 cursor-pointer"
              >
                Clear History
              </button>
              {recentlyViewed.length > 4 && (
                <div className="hidden md:flex gap-1.5">
                  <button 
                    id="rv-prev-btn"
                    onClick={() => scrollRecentlyViewed("left")}
                    className="h-8 w-8 border border-luxury-border/60 flex items-center justify-center text-luxury-black hover:border-luxury-black transition-colors cursor-pointer"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button 
                    id="rv-next-btn"
                    onClick={() => scrollRecentlyViewed("right")}
                    className="h-8 w-8 border border-luxury-border/60 flex items-center justify-center text-luxury-black hover:border-luxury-black transition-colors cursor-pointer"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </div>
          </div>
          
          <div 
            id="rv-carousel-container"
            ref={rvScrollRef}
            className="flex gap-4 md:gap-8 overflow-x-auto scrollbar-none snap-x snap-mandatory pb-4"
          >
            {recentlyViewed.map(rel => (
              <div 
                key={rel.id} 
                className="w-[140px] sm:w-[170px] md:w-[190px] lg:w-[210px] group cursor-pointer snap-start flex-shrink-0" 
                onClick={() => navigateTo("product-details", rel)}
              >
                <div className="aspect-[3/4] bg-luxury-gray-light overflow-hidden relative mb-4">
                  {rel.images[0] ? (
                    <img src={rel.images[0]} alt={rel.name} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  ) : (
                    <div className="w-full h-full bg-luxury-gray-light flex items-center justify-center text-[10px] text-gray-400 font-serif">Atelier Drape</div>
                  )}
                </div>
                <div className="text-center">
                  <span className="text-[9px] tracking-widest uppercase text-luxury-gold font-bold block mb-1">{rel.fabric}</span>
                  <h4 className="text-xs font-serif text-luxury-black font-semibold truncate px-2 mb-1">{rel.name}</h4>
                  <span className="text-xs font-mono font-bold text-luxury-black">₹{rel.price.toLocaleString("en-IN")}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
