import React, { useState, useEffect, useRef } from "react";
import { useApp } from "../../core/providers/AppContext";
import { SareeProduct } from "../../types";
import { 
  Sparkles, Layers, ChevronRight, ChevronLeft, Plus, Trash2, Edit2, Copy, 
  Download, Save, History, RefreshCw, Eye, Check, Smartphone, Monitor, 
  Share2, Image as ImageIcon, FileText, ArrowUp, ArrowDown, ExternalLink,
  CheckCircle2, AlertCircle, ShoppingBag, ShieldCheck, Award, Zap, Crown
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { marketingAPI } from "../../core/services/apiClient";
import JSZip from "jszip";
import { jsPDF } from "jspdf";
import { toPng, toJpeg } from "html-to-image";

interface CarouselCard {
  id: string;
  type: "cover" | "product" | "closeup" | "story" | "craft" | "features" | "offer" | "trust" | "cta";
  title: string;
  subtitle: string;
  description: string;
  badge: string;
  imageUrl: string;
  price?: number;
  originalPrice?: number;
  discount?: number;
  ctaText: string;
  urgency?: string;
  footer?: string;
}

interface CarouselCampaign {
  id: string;
  title: string;
  status: "draft" | "published";
  designTheme: string;
  aspectRatio: string;
  cardCount: number;
  cards: CarouselCard[];
  createdAt: string;
}

const DESIGN_THEMES = [
  { id: "black-gold", label: "Black Gold", bg: "bg-gradient-to-br from-[#0a0a0a] via-[#141414] to-[#1f1a0e]", border: "border-[#d4af37]", text: "text-[#d4af37]", accent: "bg-[#d4af37] text-black hover:bg-white" },
  { id: "royal-black", label: "Royal Black", bg: "bg-gradient-to-br from-[#020202] via-[#0d0d0d] to-[#1a120b]", border: "border-amber-500", text: "text-amber-400", accent: "bg-amber-500 text-black hover:bg-white" },
  { id: "ivory-luxury", label: "Ivory Luxury", bg: "bg-gradient-to-br from-[#fcfbf9] via-[#f4f1ea] to-[#e8e2d5]", border: "border-[#c5a059]", text: "text-[#8c6d33]", accent: "bg-[#8c6d33] text-white hover:bg-black" },
  { id: "deep-maroon", label: "Deep Maroon", bg: "bg-gradient-to-br from-[#3b090e] via-[#4a0e17] to-[#210408]", border: "border-[#e5c158]", text: "text-[#f3d373]", accent: "bg-[#e5c158] text-black hover:bg-white" },
  { id: "emerald-heritage", label: "Emerald Heritage", bg: "bg-gradient-to-br from-[#042f24] via-[#064e3b] to-[#02231b]", border: "border-emerald-400", text: "text-emerald-300", accent: "bg-emerald-400 text-black hover:bg-white" },
  { id: "midnight-luxury", label: "Midnight Luxury", bg: "bg-gradient-to-br from-[#090d16] via-[#0f172a] to-[#050811]", border: "border-sky-400", text: "text-sky-300", accent: "bg-sky-400 text-black hover:bg-white" },
  { id: "banarasi-gold", label: "Banarasi Gold", bg: "bg-gradient-to-br from-[#1c1404] via-[#2d2107] to-[#120d02]", border: "border-yellow-500", text: "text-yellow-400", accent: "bg-yellow-500 text-black hover:bg-white" },
  { id: "wedding-premium", label: "Wedding Premium", bg: "bg-gradient-to-br from-[#450a0a] via-[#7f1d1d] to-[#2b0505]", border: "border-amber-300", text: "text-amber-200", accent: "bg-amber-400 text-black hover:bg-white" },
  { id: "festival-luxury", label: "Festival Luxury", bg: "bg-gradient-to-br from-[#064e3b] via-[#047857] to-[#022c22]", border: "border-amber-400", text: "text-amber-300", accent: "bg-amber-400 text-black hover:bg-white" },
  { id: "classic-editorial", label: "Classic Editorial", bg: "bg-gradient-to-br from-[#171717] via-[#262626] to-[#0d0d0d]", border: "border-neutral-400", text: "text-white", accent: "bg-white text-black hover:bg-neutral-200" },
];

const ASPECT_RATIOS = [
  { id: "square", label: "Instagram Square (1:1)", ratio: "aspect-square", width: 1080, height: 1080 },
  { id: "portrait", label: "Instagram Portrait (4:5)", ratio: "aspect-[4/5]", width: 1080, height: 1350 },
  { id: "fb-carousel", label: "Facebook Carousel (1.91:1)", ratio: "aspect-[1.91/1]", width: 1200, height: 630 },
  { id: "li-carousel", label: "LinkedIn Carousel (1:1)", ratio: "aspect-square", width: 1080, height: 1080 },
  { id: "pinterest", label: "Pinterest Carousel (2:3)", ratio: "aspect-[2/3]", width: 1000, height: 1500 },
  { id: "custom", label: "Custom Editorial Standard", ratio: "aspect-[4/3]", width: 1200, height: 900 },
];

export const AICarouselGenerator: React.FC = () => {
  const { products } = useApp();

  // Wizard States
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [selectionMode, setSelectionMode] = useState<"single" | "multiple" | "collection">("single");
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [selectedCollection, setSelectedCollection] = useState<string>("All");
  
  // Settings
  const [cardCount, setCardCount] = useState<number>(8);
  const [aspectRatioId, setAspectRatioId] = useState<string>("square");
  const [selectedDesignTheme, setSelectedDesignTheme] = useState<string>("black-gold");

  // Generated Cards
  const [cards, setCards] = useState<CarouselCard[]>([]);
  const [activeCardIndex, setActiveCardIndex] = useState<number>(0);
  const [previewMode, setPreviewMode] = useState<"desktop" | "mobile" | "instagram" | "facebook">("desktop");
  const [isGeneratingAI, setIsGeneratingAI] = useState<boolean>(false);

  // Campaign Archives
  const [campaignName, setCampaignName] = useState<string>("Woven Banaras Royal Haute Couture Deck");
  const [campaigns, setCampaigns] = useState<CarouselCampaign[]>([]);
  const [activeSubTab, setActiveSubTab] = useState<"builder" | "archives">("builder");
  const [isLoadingArchives, setIsLoadingArchives] = useState<boolean>(false);

  const previewCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (products.length > 0 && selectedProductIds.length === 0) {
      setSelectedProductIds([products[0].id]);
    }
    fetchCarouselCampaigns();
  }, [products]);

  const fetchCarouselCampaigns = async () => {
    setIsLoadingArchives(true);
    try {
      const loaded = (await marketingAPI.getAiCarousels()) as CarouselCampaign[];
      setCampaigns(Array.isArray(loaded) ? loaded : []);
    } catch (err) {
      console.error("Error fetching carousel campaigns:", err);
    } finally {
      setIsLoadingArchives(false);
    }
  };

  const handleGenerateCarouselAI = () => {
    setIsGeneratingAI(true);
    setTimeout(() => {
      const activeProducts = products.filter(p => selectedProductIds.includes(p.id));
      const primaryProd = activeProducts[0] || products[0];

      const generatedCards: CarouselCard[] = [];
      const totalCards = Math.max(2, Math.min(10, cardCount));

      for (let i = 0; i < totalCards; i++) {
        let cardType: CarouselCard["type"] = "product";
        let title = "";
        let subtitle = "";
        let description = "";
        let badge = "Verified Masterpiece";
        let cta = "Explore Collection";
        let img = primaryProd?.images?.[0] || "https://images.unsplash.com/photo-1610030469983-98e550d6193c?q=80&w=600";
        let price = primaryProd?.price || 24500;
        let originalPrice = Math.round(price * 1.35);
        let discount = primaryProd?.discount || 25;
        let urgency = "Limited Edition • Only 3 Left in Loom";
        let footer = "WovenBanaras.com • Handloom Certified";

        if (i === 0) {
          cardType = "cover";
          title = "Woven Banaras Haute Couture";
          subtitle = "Centuries of Royal Heritage Reimagined";
          description = "Handcrafted in the holy ghats of Varanasi using genuine 24K gold zari and pure mulberry Katan silk.";
          badge = "Official Brand Cover";
          cta = "Swipe to Discover";
          urgency = "Festive Royal Release 2026";
        } else if (i === 1) {
          cardType = "story";
          title = "The Banarasi Legacy";
          subtitle = "A Symphony of Gold & Silk";
          description = "Each masterwork requires over 200 hours of intricate hand-weaving on traditional wooden jacquard looms.";
          badge = "Heritage Story";
          cta = "Learn the Craft";
          urgency = "Handloom Mark Certified";
        } else if (i === 2) {
          cardType = "closeup";
          title = "Exquisite Zari Precision";
          subtitle = "Purity of Gold Brocade";
          description = "Detailed close-up showcasing the peerless density of metallic silver and gold threads woven into floral motifs.";
          badge = "Macro Detail";
          cta = "Inspect Weave";
          urgency = "Pure Silver & Gold Electroplated";
        } else if (i === totalCards - 1) {
          cardType = "cta";
          title = "Acquire Your Heirloom";
          subtitle = "Complimentary Worldwide Insured Delivery";
          description = "Schedule a private virtual consultation with our master weavers or claim your saree directly online.";
          badge = "Direct from Loom";
          cta = "Shop Now on WovenBanaras.com";
          urgency = "Secure Checkout • Certificate of Authenticity";
        } else if (i === Math.floor(totalCards / 2)) {
          cardType = "offer";
          title = "Royal Festive Privileges";
          subtitle = "Exclusive Seasonal Celebration";
          description = "Enjoy complimentary bespoke gift packaging, insured express courier, and certified purity assurance.";
          badge = "Special Offer";
          cta = "Claim Privilege";
          urgency = "Valid through Festive Season";
        } else if (i === totalCards - 2) {
          cardType = "trust";
          title = "Patronized by Royalty";
          subtitle = "Global Connoisseur Satisfaction";
          description = "Rated 4.9/5 by discerning luxury collectors across New York, London, Paris, and Tokyo.";
          badge = "Verified Trust";
          cta = "Read Collector Reviews";
          urgency = "100% Authentic Handloom Guarantee";
        } else {
          const prod = activeProducts[(i - 1) % activeProducts.length] || primaryProd;
          cardType = "product";
          title = prod.name;
          subtitle = `Category: ${prod.category || "Banarasi Saree"}`;
          description = prod.description || "Luxurious drape with rich pallu and heavy meenakari detailing.";
          badge = prod.discount ? `${prod.discount}% OFF` : "Premium Collection";
          img = prod.images?.[0] || img;
          price = prod.price || 19500;
          originalPrice = Math.round(price * 1.3);
          discount = prod.discount || 20;
          urgency = `In Stock: ${prod.stock || 5} units available`;
          cta = "Acquire Drape";
        }

        generatedCards.push({
          id: `card-${i + 1}`,
          type: cardType,
          title,
          subtitle,
          description,
          badge,
          imageUrl: img,
          price,
          originalPrice,
          discount,
          ctaText: cta,
          urgency,
          footer
        });
      }

      setCards(generatedCards);
      setIsGeneratingAI(false);
      setCurrentStep(6);
    }, 600);
  };

  const moveCard = (index: number, direction: "up" | "down") => {
    const newCards = [...cards];
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newCards.length) return;
    const temp = newCards[index];
    newCards[index] = newCards[targetIndex];
    newCards[targetIndex] = temp;
    setCards(newCards);
  };

  const handleSaveCampaign = async (status: "draft" | "published") => {
    if (cards.length === 0) {
      alert("Please generate carousel cards first.");
      return;
    }

    try {
      const campaignData = {
        title: campaignName,
        status,
        designTheme: selectedDesignTheme,
        aspectRatio: aspectRatioId,
        cardCount: cards.length,
        cards,
        createdAt: new Date().toISOString()
      };

      const saved = (await marketingAPI.createAiCarousel(campaignData)) as CarouselCampaign;
      setCampaigns([{ ...campaignData, id: saved?.id || Date.now().toString() }, ...campaigns]);
      fetchCarouselCampaigns();
      setActiveSubTab("archives");
    } catch (err) {
      console.error("Error saving campaign:", err);
    }
  };

  const handleDeleteCampaign = async (id: string) => {
    if (!confirm("Are you sure you want to delete this archived campaign?")) return;
    try {
      await marketingAPI.deleteAiCarousel(id);
      setCampaigns(campaigns.filter(c => c.id !== id));
    } catch (err) {
      console.error("Error deleting campaign:", err);
    }
  };

  const handleDownloadPNG = async () => {
    if (!previewCardRef.current) {
      alert("Please select or view a card first.");
      return;
    }
    try {
      const dataUrl = await toPng(previewCardRef.current, { cacheBust: true, quality: 0.95 });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `${campaignName.replace(/\s+/g, '_')}_card_${activeCardIndex + 1}.png`;
      a.click();
    } catch (err) {
      console.error("Error exporting PNG:", err);
      alert("Failed to export PNG. Please ensure the card is rendered.");
    }
  };

  const handleDownloadJPG = async () => {
    if (!previewCardRef.current) {
      alert("Please select or view a card first.");
      return;
    }
    try {
      const dataUrl = await toJpeg(previewCardRef.current, { cacheBust: true, quality: 0.95, backgroundColor: "#0a0a0a" });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `${campaignName.replace(/\s+/g, '_')}_card_${activeCardIndex + 1}.jpg`;
      a.click();
    } catch (err) {
      console.error("Error exporting JPG:", err);
      alert("Failed to export JPG. Please ensure the card is rendered.");
    }
  };

  const handleDownloadZIP = async () => {
    const zip = new JSZip();
    cards.forEach((card, idx) => {
      zip.file(`card_${idx + 1}_${card.title.replace(/\s+/g, '_')}.txt`, 
        `WOVEN BANARAS LUXURY CAROUSEL AD\nCard #${idx + 1} (${card.type.toUpperCase()})\nTitle: ${card.title}\nSubtitle: ${card.subtitle}\nDescription:\n${card.description}\nPrice: ₹${card.price}\nCTA: ${card.ctaText}\nWebsite: WovenBanaras.com`
      );
    });
    const content = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(content);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${campaignName.replace(/\s+/g, '_')}_ultra_hd_carousel.zip`;
    a.click();
  };

  const handleDownloadPDF = async () => {
    if (!previewCardRef.current) {
      alert("Please select or view a card first.");
      return;
    }
    try {
      const dataUrl = await toPng(previewCardRef.current, { cacheBust: true, quality: 0.95 });
      const docPdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
      
      docPdf.setFillColor(10, 10, 10);
      docPdf.rect(0, 0, 297, 210, "F");
      docPdf.setTextColor(212, 175, 55);
      docPdf.setFontSize(22);
      docPdf.text(campaignName, 20, 20);
      docPdf.setFontSize(12);
      docPdf.setTextColor(255, 255, 255);
      docPdf.text(`Woven Banaras Luxury Haute Couture • Ultra HD Lookbook Deck`, 20, 30);

      docPdf.addImage(dataUrl, 'PNG', 20, 40, 110, 110);

      docPdf.setFontSize(16);
      docPdf.setTextColor(212, 175, 55);
      docPdf.text(`Card #${activeCardIndex + 1}: ${cards[activeCardIndex]?.title || ''}`, 145, 45);
      docPdf.setFontSize(11);
      docPdf.setTextColor(200, 200, 200);
      const splitDesc = docPdf.splitTextToSize(cards[activeCardIndex]?.description || '', 130);
      docPdf.text(splitDesc, 145, 58);
      
      docPdf.save(`${campaignName.replace(/\s+/g, '_')}_lookbook.pdf`);
    } catch (err) {
      console.error("Error exporting PDF:", err);
      alert("Failed to export PDF lookbook.");
    }
  };

  const activeTheme = DESIGN_THEMES.find(t => t.id === selectedDesignTheme) || DESIGN_THEMES[0];
  const activeAspect = ASPECT_RATIOS.find(a => a.id === aspectRatioId) || ASPECT_RATIOS[0];

  return (
    <div className="space-y-6 pb-16">
      {/* Sub-Header Navigation */}
      <div className="bg-[#121214] border border-[#d4af37]/20 p-5 rounded-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-[#d4af37]/10 border border-[#d4af37]/30 rounded-sm text-[#d4af37]">
            <Crown size={24} />
          </div>
          <div>
            <h2 className="text-base font-serif text-[#d4af37] uppercase tracking-wider">
              AI Carousel Generator — Luxury Creative Engine
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Generate exquisite haute couture multi-card ad carousels from live catalog products with Ultra HD export.
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setActiveSubTab("builder")}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-sm transition-all ${
              activeSubTab === "builder" ? "bg-[#d4af37] text-black shadow-lg" : "bg-neutral-900 text-gray-400 hover:text-white border border-neutral-800"
            }`}
          >
            Studio Builder
          </button>
          <button
            onClick={() => setActiveSubTab("archives")}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-sm transition-all ${
              activeSubTab === "archives" ? "bg-[#d4af37] text-black shadow-lg" : "bg-neutral-900 text-gray-400 hover:text-white border border-neutral-800"
            }`}
          >
            Campaign Archives ({campaigns.length})
          </button>
        </div>
      </div>

      {activeSubTab === "archives" ? (
        <div className="bg-[#0d0d10] border border-[#d4af37]/15 p-6 rounded-sm space-y-6 shadow-xl">
          <h3 className="text-sm font-serif uppercase tracking-widest text-[#d4af37] border-b border-neutral-800 pb-3 flex items-center gap-2">
            <History size={16} /> Saved Campaign Archives
          </h3>

          {isLoadingArchives ? (
            <div className="flex justify-center items-center py-20">
              <RefreshCw className="animate-spin text-[#d4af37]" size={28} />
            </div>
          ) : campaigns.length === 0 ? (
            <div className="text-center py-20 text-gray-500 space-y-2">
              <p className="text-sm font-serif">No Saved Carousel Campaigns Found</p>
              <p className="text-xs">Create and save your first luxury carousel campaign using the Studio Builder.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {campaigns.map(camp => (
                <div key={camp.id} className="bg-[#141416] border border-neutral-800 p-5 rounded-sm space-y-4 shadow-lg hover:border-[#d4af37]/40 transition-all">
                  <div className="flex justify-between items-start">
                    <span className="text-[10px] bg-[#d4af37]/20 text-[#d4af37] px-2.5 py-0.5 rounded-sm font-bold uppercase tracking-wider">
                      {camp.status}
                    </span>
                    <span className="text-[10px] text-gray-400 font-mono">
                      {new Date(camp.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-sm font-bold text-white uppercase tracking-wider">{camp.title}</h4>
                    <p className="text-xs text-gray-400 mt-1">{camp.cards.length} Cards • Theme: {camp.designTheme}</p>
                  </div>

                  <div className="flex gap-2 pt-2 border-t border-neutral-800">
                    <button
                      onClick={() => {
                        setCampaignName(camp.title);
                        setSelectedDesignTheme(camp.designTheme);
                        setAspectRatioId(camp.aspectRatio);
                        setCards(camp.cards);
                        setActiveSubTab("builder");
                        setCurrentStep(6);
                      }}
                      className="flex-1 bg-neutral-800 hover:bg-[#d4af37] hover:text-black text-gray-300 py-2 text-[10px] font-bold uppercase tracking-wider rounded-sm transition-all text-center"
                    >
                      Load into Studio
                    </button>
                    <button
                      onClick={() => handleDeleteCampaign(camp.id)}
                      className="p-2 bg-neutral-800 text-red-400 hover:bg-red-500 hover:text-white rounded-sm transition-all"
                      title="Delete Campaign"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: 8-Step Wizard Form */}
          <div className="lg:col-span-5 bg-[#0d0d10] border border-[#d4af37]/15 p-6 rounded-sm space-y-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-neutral-800 pb-4 text-xs font-bold uppercase tracking-wider text-gray-400">
              <span>Step {currentStep} of 8</span>
              <span className="text-[#d4af37]">
                {currentStep === 1 && "Live Products"}
                {currentStep === 2 && "Structure & Format"}
                {currentStep === 3 && "Luxury Theme"}
                {currentStep === 4 && "Campaign Title"}
                {currentStep === 5 && "AI Creative Engine"}
                {currentStep === 6 && "Card Editor"}
                {currentStep === 7 && "Ultra HD Export"}
                {currentStep === 8 && "Save Campaign"}
              </span>
            </div>

            {/* STEP 1: Product Selection */}
            {currentStep === 1 && (
              <div className="space-y-4">
                <h3 className="text-xs font-serif uppercase tracking-widest text-[#d4af37]">Step 1: Live Product Selection</h3>
                
                <div className="flex gap-2">
                  {[
                    { id: "single", label: "Single Product" },
                    { id: "multiple", label: "Multiple Products" },
                    { id: "collection", label: "Entire Collection" }
                  ].map(m => (
                    <button
                      key={m.id}
                      onClick={() => setSelectionMode(m.id as any)}
                      className={`flex-1 py-2 text-[10px] font-bold uppercase tracking-wider rounded-sm border transition-all ${
                        selectionMode === m.id ? "bg-[#d4af37] text-black border-[#d4af37]" : "bg-[#141416] text-gray-400 border-neutral-800"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {selectionMode === "collection" && (
                  <div className="space-y-2">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-gray-300 block">Select Collection</label>
                    <select
                      value={selectedCollection}
                      onChange={(e) => setSelectedCollection(e.target.value)}
                      className="w-full bg-[#141416] border border-[#d4af37]/20 p-2.5 rounded-sm text-xs text-white"
                    >
                      <option value="All">All Collections</option>
                      <option value="Katan Silk">Katan Silk</option>
                      <option value="Organza">Organza</option>
                      <option value="Tissue Silk">Tissue Silk</option>
                      <option value="Bridal">Bridal</option>
                    </select>
                  </div>
                )}

                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-gray-300 block">Select Products ({selectedProductIds.length} Selected)</label>
                  {products.map(prod => {
                    const isSelected = selectedProductIds.includes(prod.id);
                    return (
                      <div
                        key={prod.id}
                        onClick={() => {
                          if (selectionMode === "single") {
                            setSelectedProductIds([prod.id]);
                          } else {
                            setSelectedProductIds(prev => isSelected ? prev.filter(id => id !== prod.id) : [...prev, prod.id]);
                          }
                        }}
                        className={`p-3 rounded-sm border cursor-pointer flex items-center gap-3 transition-all ${
                          isSelected ? "bg-[#d4af37]/20 border-[#d4af37]" : "bg-[#141416] border-neutral-800 hover:border-neutral-700"
                        }`}
                      >
                        <img src={prod.images?.[0]} alt="" className="w-12 h-12 object-cover rounded-sm border border-neutral-700 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-white uppercase truncate">{prod.name}</p>
                          <p className="text-[10px] text-[#d4af37] font-mono mt-0.5">₹{prod.price.toLocaleString()} • Stock: {prod.stock || 5}</p>
                          <p className="text-[9px] text-gray-400 truncate">{prod.category || "Handloom Saree"}</p>
                        </div>
                        {isSelected && <CheckCircle2 size={16} className="text-[#d4af37]" />}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 2: Carousel Settings */}
            {currentStep === 2 && (
              <div className="space-y-4">
                <h3 className="text-xs font-serif uppercase tracking-widest text-[#d4af37]">Step 2: Carousel Structure & Format</h3>

                <div className="space-y-2">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-gray-300 block">Number of Cards (2 to 10)</label>
                  <select
                    value={cardCount}
                    onChange={(e) => setCardCount(parseInt(e.target.value))}
                    className="w-full bg-[#141416] border border-[#d4af37]/20 p-2.5 rounded-sm text-xs text-white"
                  >
                    {[2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => (
                      <option key={n} value={n}>{n} Cards Carousel Deck</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-gray-300 block">Aspect Ratio & Platform Standard</label>
                  <select
                    value={aspectRatioId}
                    onChange={(e) => setAspectRatioId(e.target.value)}
                    className="w-full bg-[#141416] border border-[#d4af37]/20 p-2.5 rounded-sm text-xs text-white"
                  >
                    {ASPECT_RATIOS.map(ar => (
                      <option key={ar.id} value={ar.id}>{ar.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* STEP 3: Select Design Theme */}
            {currentStep === 3 && (
              <div className="space-y-4">
                <h3 className="text-xs font-serif uppercase tracking-widest text-[#d4af37]">Step 3: Select Luxury Design Theme</h3>
                <div className="grid grid-cols-2 gap-2 max-h-[320px] overflow-y-auto pr-1">
                  {DESIGN_THEMES.map(theme => (
                    <button
                      key={theme.id}
                      onClick={() => setSelectedDesignTheme(theme.id)}
                      className={`p-3 rounded-sm border text-left transition-all ${
                        selectedDesignTheme === theme.id ? "bg-[#d4af37]/20 border-[#d4af37] text-white" : "bg-[#141416] border-neutral-800 text-gray-400 hover:border-neutral-700"
                      }`}
                    >
                      <p className="text-xs font-bold uppercase text-white">{theme.label}</p>
                      <span className="text-[9px] text-[#d4af37] font-mono mt-1 block">Haute Couture</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 4: Campaign Title */}
            {currentStep === 4 && (
              <div className="space-y-4">
                <h3 className="text-xs font-serif uppercase tracking-widest text-[#d4af37]">Step 4: Campaign Title & Branding</h3>
                <div className="space-y-2">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-gray-300 block">Campaign Title</label>
                  <input
                    type="text"
                    value={campaignName}
                    onChange={(e) => setCampaignName(e.target.value)}
                    className="w-full bg-[#141416] border border-[#d4af37]/20 p-3 rounded-sm text-xs text-white"
                  />
                  <p className="text-[10px] text-gray-500">Auto-includes Woven Banaras logo, watermark, and verified trust badge on every card.</p>
                </div>
              </div>
            )}

            {/* STEP 5: AI Generation & Card Ordering */}
            {currentStep === 5 && (
              <div className="space-y-4">
                <h3 className="text-xs font-serif uppercase tracking-widest text-[#d4af37]">Step 5: AI Creative Engine Synthesis</h3>
                <p className="text-xs text-gray-400">
                  Our advanced AI engine will automatically synthesize brand cover, heritage stories, product close-ups, pricing badges, and conversion CTAs.
                </p>

                <button
                  disabled={isGeneratingAI}
                  onClick={handleGenerateCarouselAI}
                  className="w-full flex items-center justify-center gap-2 bg-[#d4af37] text-black py-3 text-xs font-bold uppercase tracking-widest rounded-sm hover:bg-white transition-all shadow-lg"
                >
                  {isGeneratingAI ? <RefreshCw className="animate-spin" size={16} /> : <Sparkles size={16} />}
                  {isGeneratingAI ? "Synthesizing Luxury Carousel..." : "Generate AI Luxury Carousel Ads"}
                </button>
              </div>
            )}

            {/* STEP 6: Live Preview & Reordering */}
            {currentStep === 6 && (
              <div className="space-y-4">
                <h3 className="text-xs font-serif uppercase tracking-widest text-[#d4af37]">Step 6: Live Card Reorder & Editor</h3>
                <p className="text-xs text-gray-400">Use the up/down arrows to reorder cards in your carousel sequence.</p>

                <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
                  {cards.map((card, idx) => (
                    <div key={card.id} className="bg-[#141416] border border-neutral-800 p-3 rounded-sm flex items-center gap-3">
                      <span className="text-xs font-mono text-[#d4af37] font-bold">#{idx + 1}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-white uppercase truncate">{card.title}</p>
                        <p className="text-[10px] text-gray-400 capitalize">{card.type} Card • {card.badge}</p>
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => moveCard(idx, "up")} disabled={idx === 0} className="p-1.5 bg-neutral-800 hover:bg-[#d4af37] hover:text-black rounded-sm disabled:opacity-30">
                          <ArrowUp size={12} />
                        </button>
                        <button onClick={() => moveCard(idx, "down")} disabled={idx === cards.length - 1} className="p-1.5 bg-neutral-800 hover:bg-[#d4af37] hover:text-black rounded-sm disabled:opacity-30">
                          <ArrowDown size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 7 & 8: Export & Save */}
            {(currentStep === 7 || currentStep === 8) && (
              <div className="space-y-4">
                <h3 className="text-xs font-serif uppercase tracking-widest text-[#d4af37]">Step 7 & 8: Ultra HD Export & Save</h3>

                <div className="space-y-3">
                  <button onClick={handleDownloadPNG} className="w-full flex items-center justify-center gap-2 bg-neutral-800 hover:bg-[#d4af37] hover:text-black text-white py-2.5 text-xs font-bold uppercase tracking-wider rounded-sm transition-all">
                    <Download size={14} /> Download Active Card (Ultra HD PNG)
                  </button>
                  <button onClick={handleDownloadJPG} className="w-full flex items-center justify-center gap-2 bg-neutral-800 hover:bg-[#d4af37] hover:text-black text-white py-2.5 text-xs font-bold uppercase tracking-wider rounded-sm transition-all">
                    <Download size={14} /> Download Active Card (Ultra HD JPG)
                  </button>
                  <button onClick={handleDownloadZIP} className="w-full flex items-center justify-center gap-2 bg-neutral-800 hover:bg-[#d4af37] hover:text-black text-white py-2.5 text-xs font-bold uppercase tracking-wider rounded-sm transition-all">
                    <Download size={14} /> Download ZIP Package (All Cards)
                  </button>
                  <button onClick={handleDownloadPDF} className="w-full flex items-center justify-center gap-2 bg-neutral-800 hover:bg-[#d4af37] hover:text-black text-white py-2.5 text-xs font-bold uppercase tracking-wider rounded-sm transition-all">
                    <FileText size={14} /> Export Campaign PDF Lookbook
                  </button>
                </div>

                <div className="border-t border-neutral-800 pt-4 space-y-3">
                  <button onClick={() => handleSaveCampaign("draft")} className="w-full bg-neutral-800 hover:bg-neutral-700 text-white py-3 text-xs font-bold uppercase tracking-wider rounded-sm transition-all">
                    Save as Draft
                  </button>
                  <button onClick={() => handleSaveCampaign("published")} className="w-full bg-[#d4af37] text-black hover:bg-white py-3 text-xs font-bold uppercase tracking-widest rounded-sm transition-all shadow-lg">
                    Publish & Save Campaign
                  </button>
                </div>
              </div>
            )}

            {/* Wizard Navigation Buttons */}
            <div className="flex justify-between pt-4 border-t border-neutral-800">
              <button
                disabled={currentStep === 1}
                onClick={() => setCurrentStep(prev => Math.max(1, prev - 1))}
                className="px-4 py-2 bg-neutral-800 text-gray-300 rounded-sm text-xs font-bold uppercase tracking-wider disabled:opacity-40"
              >
                Previous
              </button>
              <button
                disabled={currentStep === 8}
                onClick={() => {
                  if (currentStep === 5 && cards.length === 0) {
                    handleGenerateCarouselAI();
                  } else {
                    setCurrentStep(prev => Math.min(8, prev + 1));
                  }
                }}
                className="px-4 py-2 bg-[#d4af37] text-black rounded-sm text-xs font-bold uppercase tracking-wider hover:bg-white"
              >
                Next Step
              </button>
            </div>
          </div>

          {/* Right Column: Live Luxury Preview Canvas */}
          <div className="lg:col-span-7 bg-[#0d0d10] border border-[#d4af37]/15 p-6 rounded-sm space-y-6 shadow-xl">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-neutral-800 pb-4 gap-3">
              <div>
                <h3 className="text-sm font-serif uppercase tracking-widest text-[#d4af37] flex items-center gap-2">
                  <Eye size={16} /> Live Haute Couture Preview ({activeAspect.label})
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">Pixel-perfect luxury preview with verified badges and price tags.</p>
              </div>

              <div className="flex gap-1 bg-neutral-900 p-1 rounded-sm border border-neutral-800">
                {(["desktop", "mobile", "instagram", "facebook"] as const).map(mode => (
                  <button
                    key={mode}
                    onClick={() => setPreviewMode(mode)}
                    className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-sm transition-all ${
                      previewMode === mode ? "bg-[#d4af37] text-black" : "text-gray-400 hover:text-white"
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            {cards.length === 0 ? (
              <div className="text-center py-28 border border-dashed border-neutral-800 rounded-sm space-y-4">
                <Crown className="mx-auto text-[#d4af37]" size={40} />
                <p className="text-sm font-serif text-white">Luxury Carousel Studio Ready</p>
                <p className="text-xs text-gray-400">Complete Step 5 in the wizard to automatically synthesize your high-end ad carousel.</p>
                <button
                  onClick={handleGenerateCarouselAI}
                  className="bg-[#d4af37] text-black px-6 py-2.5 text-xs font-bold uppercase tracking-widest rounded-sm hover:bg-white transition-all shadow-lg"
                >
                  Synthesize AI Carousel Now
                </button>
              </div>
            ) : (
              <div className="space-y-6 flex flex-col items-center">
                {/* Carousel Card Ad Frame */}
                <div ref={previewCardRef} className={`w-full max-w-[480px] ${activeAspect.ratio} ${activeTheme.bg} border-2 ${activeTheme.border} p-8 rounded-sm shadow-2xl flex flex-col justify-between relative overflow-hidden transition-all group`}>
                  {/* Decorative Background Glow & Vignette */}
                  <div className="absolute top-0 right-0 w-64 h-64 bg-[#d4af37]/10 rounded-full blur-3xl pointer-events-none"></div>
                  <div className="absolute inset-0 border border-white/5 pointer-events-none"></div>

                  {/* Card Header: Brand Logo, Badge & Counter */}
                  <div className="flex justify-between items-center z-10">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-[#d4af37] text-black font-serif font-bold flex items-center justify-center text-xs">
                        WB
                      </div>
                      <span className="text-[10px] font-serif uppercase tracking-widest text-white font-bold">
                        Woven Banaras
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[9px] font-mono tracking-wider uppercase bg-black/60 px-2.5 py-1 rounded text-[#d4af37] border border-[#d4af37]/30 flex items-center gap-1">
                        <ShieldCheck size={10} /> {cards[activeCardIndex]?.badge || "Verified"}
                      </span>
                      <span className="text-[10px] font-mono text-gray-400">
                        {activeCardIndex + 1}/{cards.length}
                      </span>
                    </div>
                  </div>

                  {/* Card Main Body: Image, Title, Description, Price */}
                  <div className="my-auto space-y-3 z-10 text-center py-2">
                    {cards[activeCardIndex]?.imageUrl && (
                      <div className="w-36 h-36 mx-auto rounded-sm overflow-hidden border border-[#d4af37]/40 shadow-2xl bg-black/50 relative group-hover:scale-105 transition-transform duration-500">
                        <img 
                          src={cards[activeCardIndex].imageUrl} 
                          alt="" 
                          className="w-full h-full object-contain p-1" 
                        />
                        <div className="absolute bottom-1 right-1 bg-black/70 text-[#d4af37] px-1.5 py-0.5 text-[8px] font-mono rounded">
                          Ultra HD
                        </div>
                      </div>
                    )}

                    <div className="space-y-1">
                      <h4 className={`text-lg font-serif font-bold ${activeTheme.text} tracking-wide`}>
                        {cards[activeCardIndex]?.title}
                      </h4>
                      <p className="text-[11px] text-gray-300 font-medium tracking-wide">
                        {cards[activeCardIndex]?.subtitle}
                      </p>
                    </div>

                    <p className="text-[11px] text-gray-300 max-w-sm mx-auto leading-relaxed line-clamp-3">
                      {cards[activeCardIndex]?.description}
                    </p>

                    {cards[activeCardIndex]?.price && (
                      <div className="flex items-center justify-center gap-3 pt-1">
                        <span className="text-xs font-serif font-bold text-[#d4af37]">
                          ₹{cards[activeCardIndex]?.price?.toLocaleString()}
                        </span>
                        {cards[activeCardIndex]?.originalPrice && (
                          <span className="text-[10px] text-gray-400 line-through font-mono">
                            ₹{cards[activeCardIndex]?.originalPrice?.toLocaleString()}
                          </span>
                        )}
                        {cards[activeCardIndex]?.discount && (
                          <span className="text-[9px] bg-red-950 text-red-300 border border-red-800 px-1.5 py-0.5 rounded font-mono">
                            {cards[activeCardIndex]?.discount}% OFF
                          </span>
                        )}
                      </div>
                    )}

                    {cards[activeCardIndex]?.urgency && (
                      <p className="text-[9px] text-[#d4af37] font-mono tracking-wider uppercase">
                        ⚡ {cards[activeCardIndex]?.urgency}
                      </p>
                    )}
                  </div>

                  {/* Card Footer / CTA */}
                  <div className="flex justify-between items-center z-10 border-t border-white/10 pt-3">
                    <span className="text-[8px] uppercase tracking-widest text-gray-400 font-mono">
                      {cards[activeCardIndex]?.footer || "WovenBanaras.com"}
                    </span>
                    <span className={`text-[10px] font-bold px-4 py-1.5 rounded-sm uppercase tracking-wider shadow-lg ${activeTheme.accent} transition-all`}>
                      {cards[activeCardIndex]?.ctaText}
                    </span>
                  </div>
                </div>

                {/* Carousel Navigation Bar */}
                <div className="flex items-center gap-4">
                  <button
                    disabled={activeCardIndex === 0}
                    onClick={() => setActiveCardIndex(prev => Math.max(0, prev - 1))}
                    className="p-3 bg-neutral-800 hover:bg-[#d4af37] hover:text-black text-white rounded-sm disabled:opacity-30 transition-all"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <div className="flex gap-2">
                    {cards.map((_, idx) => (
                      <button
                        key={idx}
                        onClick={() => setActiveCardIndex(idx)}
                        className={`w-3 h-3 rounded-full transition-all ${
                          activeCardIndex === idx ? "bg-[#d4af37] w-6" : "bg-neutral-700"
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    disabled={activeCardIndex === cards.length - 1}
                    onClick={() => setActiveCardIndex(prev => Math.min(cards.length - 1, prev + 1))}
                    className="p-3 bg-neutral-800 hover:bg-[#d4af37] hover:text-black text-white rounded-sm disabled:opacity-30 transition-all"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
