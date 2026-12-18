/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from "react";
import { useApp } from "../../core/providers/AppContext";
import { SareeProduct } from "../../types";
import { 
  Heart, ShoppingBag, Sparkles, ChevronLeft, ChevronRight, 
  ShieldCheck, Award, Scissors, Check, X, Maximize2, Share2, Info, Star, BarChart2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { SEOMeta } from "../../components/SEOMeta";
import { ProductReviewsWidget } from "./ProductReviewsWidget";
import { PincodeCheckerWidget } from "../../components/PincodeCheckerWidget";
import { WhatsAppProductButton } from "../../components/WhatsAppSupportWidget";

export const ProductDetailsView: React.FC = () => {
  const { 
    selectedProduct: initialProduct, 
    products,
    isLoading: isAppLoading,
    addToCart, 
    toggleWishlist, 
    isInWishlist, 
    toggleCompare,
    isInCompare,
    trackRecentlyViewed,
    recentlyViewed,
    navigateTo,
    addNotification,
    addToRecentlyViewed,
    clearRecentlyViewed,
    drapeSpecTemplate,
    isReviewsEnabled
  } = useApp();

  // Realtime product state
  const product = useMemo(() => 
    products.find(p => p.id === initialProduct?.id) || initialProduct, 
  [products, initialProduct]);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return products
      .filter(p => p.fabric === product.fabric && p.id !== product.id)
      .slice(0, 4);
  }, [products, product]);
  
  // UI State
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [isFullScreenImage, setIsFullScreenImage] = useState(false);
  const [selectedColor, setSelectedColor] = useState<{ name: string; hex: string }>(product?.colors?.[0] || { name: 'Default', hex: '#000000' });
  const [quantity, setQuantity] = useState(1);
  const [isZooming, setIsZooming] = useState(false);
  const [zoomPos, setZoomPos] = useState({ x: 0, y: 0 });
  const imageRef = useRef<HTMLImageElement>(null);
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

  // Fallback if accessed directly without selectedProduct
  useEffect(() => {
    if (!initialProduct) {
      navigateTo("categories");
    } else if (product && product.id) {
      addToRecentlyViewed(product.id);
    }
  }, [initialProduct, product, navigateTo, addToRecentlyViewed]);

  const isLoading = isAppLoading && !product;

  if (!product) return null;

  // Handlers
  const handleAddToCart = () => {
    if (product.stock === 0) return;
    addToCart(product, selectedColor, quantity);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!imageRef.current) return;
    const { left, top, width, height } = imageRef.current.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setZoomPos({ x, y });
  };

  const isFav = isInWishlist(product.id);
  const hasDiscount = !!product.discountPrice;
  const activePrice = product.discountPrice || product.price;
  const isOutOfStock = product.stock === 0;

  return (
    <div className="w-full bg-white min-h-screen pt-3 sm:pt-4 pb-20 max-w-full overflow-x-hidden">
      <SEOMeta productId={product.id} fallbackTitle={product.name} fallbackDescription={product.shortDescription || product.description} fallbackImage={product.images[0]} />
      {/* Breadcrumb Navigation */}
      <div className="w-[min(1600px,96vw)] mx-auto px-4 sm:px-6 py-2 text-[9px] font-sans uppercase tracking-[0.2em] text-gray-400 border-b border-luxury-border/30">
        <span className="cursor-pointer hover:text-luxury-black transition-colors" onClick={() => navigateTo("home")}>Home</span>
        <span className="mx-2">/</span>
        <span className="cursor-pointer hover:text-luxury-black transition-colors" onClick={() => navigateTo("categories")}>Catalogue</span>
        <span className="mx-2">/</span>
        <span className="text-luxury-black font-semibold">{product.name}</span>
      </div>

      <div className="w-[min(1600px,96vw)] mx-auto px-4 sm:px-6 pt-4 pb-8 md:pb-12">
        {/* Loading Overlay */}
        {isLoading && (
          <div className="fixed inset-0 z-50 bg-white/80 flex items-center justify-center backdrop-blur-sm">
            <div className="text-[10px] tracking-[0.3em] font-bold text-luxury-black animate-pulse">SYNCING...</div>
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-12 lg:gap-16">
          
          {/* LEFT: Gallery Section */}
          <div className="w-full lg:w-[55%] flex flex-col md:flex-row gap-4 h-auto md:h-[80vh]">
            
            {/* Thumbnails (Desktop side, Mobile bottom via CSS order) */}
            <div className="order-2 md:order-1 flex md:flex-col gap-3 overflow-x-auto md:overflow-y-auto scrollbar-none md:w-24 shrink-0">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImageIdx(idx)}
                  className={`relative w-20 h-28 md:w-full md:h-32 shrink-0 border transition-all overflow-hidden ${
                    activeImageIdx === idx ? "border-luxury-black" : "border-transparent hover:border-luxury-border"
                  }`}
                >
                  {img ? (
                    <img src={img} alt={`Thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-luxury-gray-light flex items-center justify-center text-[8px] text-gray-400">No Img</div>
                  )}
                </button>
              ))}
            </div>

            {/* Main Image */}
            <div 
              className="order-1 md:order-2 flex-grow relative bg-luxury-gray-light overflow-hidden group border border-luxury-border/30"
              onMouseEnter={() => setIsZooming(true)}
              onMouseLeave={() => setIsZooming(false)}
              onMouseMove={handleMouseMove}
            >
              {product.images[activeImageIdx] ? (
                <img
                  ref={imageRef}
                  src={product.images[activeImageIdx]}
                  alt={product.name}
                  className={`w-full h-auto max-h-[500px] md:max-h-[70vh] lg:max-h-[80vh] object-contain object-center transition-transform duration-300 ${isZooming ? 'opacity-0' : 'opacity-100'}`}
                />
              ) : (
                <div className="w-full h-full bg-luxury-gray-light flex items-center justify-center text-xs text-gray-400 font-serif tracking-[0.2em]">WEAVE IN PROGRESS</div>
              )}
              
              {/* Zoom Lens Effect */}
              {isZooming && (
                <div 
                  className="absolute inset-0 z-10 pointer-events-none"
                  style={{
                    backgroundImage: `url(${product.images[activeImageIdx]})`,
                    backgroundPosition: `${zoomPos.x}% ${zoomPos.y}%`,
                    backgroundSize: '250%',
                    backgroundRepeat: 'no-repeat'
                  }}
                />
              )}

              {/* Fullscreen Trigger */}
              <button 
                onClick={() => setIsFullScreenImage(true)}
                className="absolute top-4 right-4 h-10 w-10 bg-white/80 hover:bg-white flex items-center justify-center rounded-full shadow-sm text-luxury-black transition-colors z-20"
              >
                <Maximize2 size={16} />
              </button>

              {/* Badges */}
              <div className="absolute top-4 left-4 flex flex-col gap-2 z-20">
                {product.isNewArrival && (
                  <span className="bg-luxury-black text-white text-[9px] tracking-[0.2em] font-bold px-3 py-1 uppercase shadow-sm">
                    NEW ARRIVAL
                  </span>
                )}
                {product.isBestSeller && !product.isNewArrival && (
                  <span className="bg-luxury-gold text-luxury-black text-[9px] tracking-[0.2em] font-bold px-3 py-1 uppercase shadow-sm">
                    BEST SELLER
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT: Product Info */}
          <div className="w-full lg:w-[45%] flex flex-col">
            
            {/* Header / Titles */}
            <div className="flex items-start justify-between gap-4 mb-2">
              <div>
                <span className="text-[10px] tracking-[0.2em] font-bold uppercase text-luxury-gold mb-1 block">
                  {product.collection || 'Woven Banaras Exclusive'}
                </span>
                <h1 className="text-3xl lg:text-4xl font-serif text-luxury-black tracking-wider leading-tight">
                  {product.name}
                </h1>
              </div>
              <button onClick={() => {
                if (navigator.share) {
                  navigator.share({ title: product.name, url: window.location.href });
                }
              }} className="h-10 w-10 shrink-0 border border-luxury-border rounded-full flex items-center justify-center text-luxury-black hover:border-luxury-black transition-colors">
                <Share2 size={16} />
              </button>
            </div>

            {/* Ratings & SKU */}
            <div className="flex items-center justify-between text-xs font-mono text-gray-500 mb-6 pb-6 border-b border-luxury-border/30">
              <span>SKU: {product.sku}</span>
              {isReviewsEnabled && (
                <div className="flex items-center gap-2">
                  <div className="flex text-luxury-gold">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} size={12} className={i < Math.floor(product.rating || 5) ? "fill-current" : "text-gray-300"} />
                    ))}
                  </div>
                  <span>({product.reviewCount || 0} Reviews)</span>
                </div>
              )}
            </div>

            {/* Pricing */}
            <div className="mb-6 flex flex-col">
              <span className="text-[10px] uppercase tracking-[0.2em] text-gray-400 font-bold mb-1">Price</span>
              <div className="flex items-end gap-3">
                {hasDiscount ? (
                  <>
                    <span className="text-2xl font-mono font-bold text-red-600">₹{product.discountPrice?.toLocaleString()}</span>
                    <span className="text-lg font-mono text-gray-400 line-through mb-0.5">₹{product.price.toLocaleString()}</span>
                    <span className="text-xs font-bold text-red-600 bg-red-50 px-2 py-1 uppercase tracking-wider mb-1">
                      {Math.round(((product.price - product.discountPrice!) / product.price) * 100)}% OFF
                    </span>
                  </>
                ) : (
                  <span className="text-2xl font-mono font-bold text-luxury-black">₹{product.price.toLocaleString()}</span>
                )}
              </div>
              <span className="text-[10px] text-gray-400 mt-1">Inclusive of all taxes. Free express shipping.</span>
            </div>

            {/* Colors */}
            <div className="mb-8">
              <div className="flex justify-between items-center mb-3">
                <span className="text-[10px] tracking-[0.2em] font-bold uppercase text-luxury-black">
                  Color: <span className="text-gray-500 font-normal">{selectedColor.name}</span>
                </span>
              </div>
              <div className="flex flex-wrap gap-3">
                {product.colors.map((color, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedColor(color)}
                    className={`h-10 w-10 rounded-full border-2 transition-all flex items-center justify-center ${
                      selectedColor.name === color.name ? "border-luxury-black scale-110" : "border-transparent shadow-sm hover:scale-105"
                    }`}
                    style={{ backgroundColor: color.hex }}
                    title={color.name}
                  >
                    {selectedColor.name === color.name && (
                      <Check size={14} className={color.hex.toLowerCase() === "#ffffff" || color.hex.toLowerCase() === "#faf9f6" ? "text-black" : "text-white"} />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-4 mb-8">
              {/* Quantity */}
              <div className="flex items-center gap-4 mb-1">
                <span className="text-[10px] tracking-[0.2em] font-bold uppercase text-luxury-black">Quantity</span>
                <div className="flex items-center border border-luxury-border h-11 bg-white w-32">
                  <button 
                    onClick={() => setQuantity(q => Math.max(1, q - 1))}
                    className="flex-1 h-full flex items-center justify-center text-luxury-black hover:text-luxury-gold transition-colors"
                    disabled={isOutOfStock}
                  >-</button>
                  <span className="flex-1 text-center font-mono font-semibold text-sm">{quantity}</span>
                  <button 
                    onClick={() => setQuantity(q => Math.min(product.stock, q + 1))}
                    className="flex-1 h-full flex items-center justify-center text-luxury-black hover:text-luxury-gold transition-colors"
                    disabled={isOutOfStock}
                  >+</button>
                </div>
              </div>
              
              <div className="flex flex-col gap-3">
                {/* Add to Cart */}
                <button
                  onClick={handleAddToCart}
                  disabled={isOutOfStock}
                  className={`w-full h-14 text-xs tracking-[0.2em] font-bold uppercase flex items-center justify-center gap-2 transition-all ${
                    isOutOfStock 
                      ? "bg-gray-200 text-gray-500 cursor-not-allowed" 
                      : "border border-luxury-black text-luxury-black bg-white hover:bg-luxury-gray-light"
                  }`}
                >
                  {isOutOfStock ? "OUT OF STOCK" : (
                    <><ShoppingBag size={16} /> ADD TO BASKET</>
                  )}
                </button>

                {!isOutOfStock && (
                  <button
                    onClick={() => {
                      handleAddToCart();
                      navigateTo("cart");
                    }}
                    className="w-full h-14 bg-luxury-black text-white text-xs tracking-[0.2em] font-bold uppercase flex items-center justify-center hover:bg-luxury-gold hover:text-luxury-black transition-all"
                  >
                    BUY NOW
                  </button>
                )}

                {/* Wishlist and Compare */}
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => toggleWishlist(product)}
                    className={`h-14 border text-[10px] tracking-widest font-bold uppercase flex items-center justify-center gap-2 transition-all ${
                      isFav 
                        ? "border-red-500 text-red-500 bg-red-50" 
                        : "border-luxury-border text-luxury-black hover:border-luxury-black"
                    }`}
                  >
                    <Heart size={14} className={isFav ? "fill-current" : ""} />
                    {isFav ? "Saved" : "Save"}
                  </button>
                  <button
                    onClick={() => toggleCompare(product)}
                    className={`h-14 border text-[10px] tracking-widest font-bold uppercase flex items-center justify-center gap-2 transition-all ${
                      isInCompare(product.id)
                        ? "border-luxury-gold text-luxury-gold bg-luxury-cream/10"
                        : "border-luxury-border text-luxury-black hover:border-luxury-black"
                    }`}
                  >
                    <BarChart2 size={14} />
                    Compare
                  </button>
                </div>

                {product && (
                  <WhatsAppProductButton productName={product.name} sku={product.sku} price={product.price} />
                )}
              </div>
            </div>

            {/* Inventory Status */}
            <div className="mb-8 flex items-center gap-2">
              {product.stock > 0 && product.stock <= 5 ? (
                <div className="flex items-center gap-2 text-red-600 bg-red-50 px-3 py-2 rounded-sm text-xs font-bold uppercase tracking-wider w-full">
                  <Info size={14} /> Low Inventory: Only {product.stock} remaining
                </div>
              ) : product.stock > 5 ? (
                <div className="flex items-center gap-2 text-green-700 bg-green-50 px-3 py-2 rounded-sm text-xs font-bold uppercase tracking-wider w-full">
                  <Check size={14} /> In Stock & Ready to Ship
                </div>
              ) : null}
            </div>

            {/* Product Details Accordion-style layout */}
            <div className="border-t border-luxury-border/30">
              <div className="py-6 border-b border-luxury-border/30">
                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-luxury-black mb-4 flex items-center gap-2">
                  <Sparkles size={14} className="text-luxury-gold" /> Editor's Note
                </h3>
                <p className="text-xs text-gray-500 leading-relaxed font-light">
                  {product.description}
                </p>
              </div>

              <div className="py-6 border-b border-luxury-border/30">
                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-luxury-black mb-4 flex items-center gap-2">
                  <Scissors size={14} className="text-luxury-gold" /> Drape Specifications
                </h3>
                <div className="grid grid-cols-2 gap-y-4 gap-x-2 text-xs font-light">
                  {drapeSpecTemplate?.fields?.map((field) => {
                    const value = product.drapeSpecifications?.[field.id];
                    if (!value) return null;
                    return (
                      <div key={field.id}>
                        <span className="block text-[9px] tracking-widest text-gray-400 uppercase mb-1">{field.label}</span>
                        <span className="font-semibold text-luxury-black">{value}</span>
                      </div>
                    );
                  })}
                  {/* Fallback for basic info if no drapeSpecifications object exists yet */}
                  {(!product.drapeSpecifications || Object.keys(product.drapeSpecifications).length === 0) && (
                    <>
                      <div>
                        <span className="block text-[9px] tracking-widest text-gray-400 uppercase mb-1">Fabric</span>
                        <span className="font-semibold text-luxury-black">{product.fabric}</span>
                      </div>
                      <div>
                        <span className="block text-[9px] tracking-widest text-gray-400 uppercase mb-1">Weave</span>
                        <span className="font-semibold text-luxury-black">{product.weave}</span>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Pincode Delivery Checker Widget */}
              <PincodeCheckerWidget productId={product.id} productName={product.name} />

              <div className="py-6 border-b border-luxury-border/30">
                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-luxury-black mb-4 flex items-center gap-2">
                  <ShieldCheck size={14} className="text-luxury-gold" /> Care & Preservation
                </h3>
                <p className="text-xs text-gray-500 leading-relaxed font-light">
                  {product.careInstructions} Every handloom order is individually wrapped in fine cotton muslin fabric before boxing to retain fabric ventilation and prevent zari dullness over decades.
                </p>
              </div>

              <div className="py-6">
                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-luxury-black mb-4 flex items-center gap-2">
                  <span className="text-luxury-gold">✈</span> Delivery & Returns
                </h3>
                <div className="text-xs text-gray-500 leading-relaxed font-light flex flex-col gap-2">
                  <p><strong>Estimated Delivery:</strong> 3-5 business days (Express Shipping)</p>
                  <p><strong>Return Policy:</strong> 7-day hassle-free returns on unworn items. Bespoke or customized pieces are non-refundable.</p>
                  <p><strong>Shipping:</strong> Complimentary worldwide dispatch via Express Dispatch.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Product Reviews Section */}
      {isReviewsEnabled && <ProductReviewsWidget productId={product.id} product={product} />}

      {/* Related Products Section */}
      {relatedProducts.length > 0 && (
        <div className="w-[min(1600px,96vw)] mx-auto px-6 py-16 border-t border-luxury-border/30">
          <div className="text-center mb-10">
            <h2 className="text-xl sm:text-2xl font-serif text-luxury-black tracking-[0.2em] font-semibold">
              CURATED PAIRINGS
            </h2>
            <p className="text-[10px] tracking-widest text-gray-400 uppercase mt-2">
              Explore similar masterpieces in {product.fabric}
            </p>
          </div>
          
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-8">
            {relatedProducts.map(rel => (
              <div key={rel.id} className="group cursor-pointer" onClick={() => navigateTo("product-details", rel)}>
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
                  <span className="text-xs font-mono font-bold text-luxury-black">₹{rel.price.toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recently Viewed Section */}
      {recentlyViewed && recentlyViewed.length > 0 && (
        <div id="recently-viewed-section" className="w-[min(1600px,96vw)] mx-auto px-6 py-16 border-t border-luxury-border/30 bg-luxury-cream/10 relative group/section">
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
                  <span className="text-xs font-mono font-bold text-luxury-black">₹{rel.price.toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Fullscreen Image Viewer Modal */}
      <AnimatePresence>
        {isFullScreenImage && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-white flex flex-col"
          >
            <div className="p-4 flex justify-between items-center border-b border-luxury-border/30">
              <span className="text-[10px] tracking-[0.3em] font-bold uppercase">{product.name}</span>
              <button 
                onClick={() => setIsFullScreenImage(false)}
                className="h-10 w-10 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <div className="flex-grow flex items-center justify-center p-4 relative bg-luxury-gray-light">
              {product.images[activeImageIdx] ? (
                <img 
                  src={product.images[activeImageIdx]} 
                  alt="Fullscreen view" 
                  className="max-h-full max-w-full object-contain" 
                />
              ) : (
                <div className="text-xs text-gray-400 font-serif tracking-widest">AESTHETIC PENDING</div>
              )}
              {/* Controls */}
              <button 
                onClick={() => setActiveImageIdx(prev => Math.max(0, prev - 1))}
                disabled={activeImageIdx === 0}
                className="absolute left-4 top-1/2 -translate-y-1/2 h-12 w-12 bg-white/80 hover:bg-white disabled:opacity-50 flex items-center justify-center rounded-full shadow-md"
              >
                <ChevronLeft size={24} />
              </button>
              <button 
                onClick={() => setActiveImageIdx(prev => Math.min(product.images.length - 1, prev + 1))}
                disabled={activeImageIdx === product.images.length - 1}
                className="absolute right-4 top-1/2 -translate-y-1/2 h-12 w-12 bg-white/80 hover:bg-white disabled:opacity-50 flex items-center justify-center rounded-full shadow-md"
              >
                <ChevronRight size={24} />
              </button>
            </div>
            {/* Thumbnails row in fullscreen */}
            <div className="p-4 flex justify-center gap-2 overflow-x-auto">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImageIdx(idx)}
                  className={`h-16 w-12 border-2 transition-all ${activeImageIdx === idx ? "border-luxury-black" : "border-transparent opacity-50 hover:opacity-100"}`}
                >
                  {img ? (
                    <img src={img} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-gray-100 flex items-center justify-center text-[8px] text-gray-400">Empty</div>
                  )}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
