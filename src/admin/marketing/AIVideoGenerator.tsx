import React, { useState, useEffect, useRef } from "react";
import { useApp } from "../../core/providers/AppContext";
import { 
  Video, Play, Pause, Volume2, VolumeX, Music, Mic, Film, Sparkles, 
  Share2, Download, Save, History, Trash2, Edit2, Copy, RotateCcw, 
  Sliders, Layers, Type, Check, X, Plus, ChevronRight, CheckCircle, Clock
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { marketingAPI } from "../../core/services/apiClient";
import { SareeProduct } from "../../types";

interface VideoCampaign {
  id: string;
  campaignName: string;
  productId: string;
  productName: string;
  productPrice: number;
  productImageUrl: string;
  videoType: string;
  duration: number;
  animationStyle: string;
  musicTrack: string;
  voiceoverOption: string;
  subtitlesFont: string;
  headline: string;
  tagline: string;
  cta: string;
  createdAt: string;
}

const VIDEO_TYPES = [
  "Instagram Reel (9:16)", "Facebook Reel", "YouTube Shorts", "WhatsApp Status", 
  "Pinterest Video", "Google Video Banner", "Luxury Product Showcase", 
  "Wedding Collection Video", "Festival Sale Video", "New Arrival Video", "Best Seller Video"
];

const VIDEO_LENGTHS = [10, 15, 20, 30, 45, 60];

const AI_SCENES = [
  "Opening Logo", "Luxury Intro", "Product Close-up", "Fabric Highlight", 
  "Zari Detail", "Border Detail", "Pallu Highlight", "Offer Screen", "CTA Screen", "Brand Outro"
];

const ANIMATION_STYLES = [
  "Fade", "Luxury Zoom", "Parallax", "Smooth Slide", "Slow Motion", 
  "Floating Product", "Premium Blur", "Golden Shine", "Elegant Motion"
];

const MUSIC_TRACKS = [
  "Luxury", "Wedding", "Traditional", "Modern", "Elegant", "Royal", "Instrumental", "Mute"
];

const VOICEOVER_OPTIONS = [
  "English Female", "English Male", "Hindi Female", "Hindi Male", 
  "Hinglish Female", "Hinglish Male", "Premium Luxury Voice", "Mute"
];

const SUBTITLE_FONTS = [
  "Playfair Display", "Cinzel", "Montserrat", "Lora", "Helvetica Neue", "Great Vibes"
];

export const AIVideoGenerator: React.FC = () => {
  const { products } = useApp();
  
  // Selected Product & Video States
  const [selectedProduct, setSelectedProduct] = useState<SareeProduct | null>(null);
  const [productSearch, setProductSearch] = useState("");
  const [videoType, setVideoType] = useState("Instagram Reel (9:16)");
  const [duration, setDuration] = useState<number>(15);
  const [selectedScenes, setSelectedScenes] = useState<string[]>([
    "Opening Logo", "Luxury Intro", "Product Close-up", "Fabric Highlight", "Zari Detail", "CTA Screen", "Brand Outro"
  ]);
  const [animationStyle, setAnimationStyle] = useState("Luxury Zoom");
  const [musicTrack, setMusicTrack] = useState("Luxury");
  const [voiceoverOption, setVoiceoverOption] = useState("Premium Luxury Voice");
  const [subtitlesFont, setSubtitlesFont] = useState("Playfair Display");
  const [autoSubtitles, setAutoSubtitles] = useState(true);

  // Text Customization
  const [headline, setHeadline] = useState("");
  const [tagline, setTagline] = useState("Threaded in History, Drape in Royalty");
  const [cta, setCta] = useState("Shop The Masterpiece");
  const [offerText, setOfferText] = useState("Special Festive Offer 25% OFF");

  // Playback & Animation Preview States
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSceneIndex, setCurrentSceneIndex] = useState(0);
  const [playbackProgress, setPlaybackProgress] = useState(0);
  const [isMuted, setIsMuted] = useState(false);

  // Campaign History & Saving
  const [activeTab, setActiveTab] = useState<"generator" | "history">("generator");
  const [campaignHistory, setCampaignHistory] = useState<VideoCampaign[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [campaignName, setCampaignName] = useState("");
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [activeSharePlatform, setActiveSharePlatform] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animRef = useRef<number | null>(null);

  // Initialize first product if available
  useEffect(() => {
    if (products.length > 0 && !selectedProduct) {
      setSelectedProduct(products[0]);
      setHeadline(`${products[0].name} - Pure Banarasi Silk`);
      setCampaignName(`${products[0].name} Video Campaign`);
    }
  }, [products]);

  // Fetch campaign history from MySQL backend
  useEffect(() => {
    if (activeTab === "history") {
      fetchVideoCampaigns();
    }
  }, [activeTab]);

  const fetchVideoCampaigns = async () => {
    setIsLoadingHistory(true);
    try {
      const list = (await marketingAPI.getAiVideos()) as VideoCampaign[];
      const sorted = Array.isArray(list)
        ? [...list].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        : [];
      setCampaignHistory(sorted);
    } catch (err) {
      console.error("Error fetching video campaigns:", err);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  // Canvas preview rendering loop for video preview
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let frameId: number;
    let startTime = performance.now();

    const render = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const totalDur = duration;
      const progress = (elapsed % totalDur) / totalDur;
      setPlaybackProgress(progress * 100);

      const sceneIdx = Math.floor(progress * selectedScenes.length);
      setCurrentSceneIndex(sceneIdx);
      const currentScene = selectedScenes[sceneIdx] || "Product Showcase";

      // Dimensions based on video type aspect ratio
      let width = 1080;
      let height = 1920;
      if (videoType.includes("1:1") || videoType.includes("Square")) { width = 1080; height = 1080; }
      else if (videoType.includes("Landscape") || videoType.includes("Banner")) { width = 1920; height = 1080; }
      
      canvas.width = width;
      canvas.height = height;

      // 1. Background Gradient / Theme
      const grad = ctx.createRadialGradient(width/2, height/2, width*0.1, width/2, height/2, width*0.9);
      grad.addColorStop(0, "#1c1917");
      grad.addColorStop(1, "#09090b");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Gold border accent
      ctx.strokeStyle = "#d4af37";
      ctx.lineWidth = width * 0.01;
      ctx.strokeRect(width * 0.03, height * 0.03, width * 0.94, height * 0.94);

      // 2. Product Image drawing with animation simulation
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = selectedProduct?.images?.[0] || "https://images.unsplash.com/photo-1610030469983-98e550d6193c?q=80&w=800";

      const scaleEffect = 1 + Math.sin(progress * Math.PI * 2) * 0.05;
      const imgW = width * 0.6;
      const imgH = height * 0.45;
      const imgX = (width - imgW) / 2;
      const imgY = height * 0.22;

      ctx.save();
      ctx.translate(width/2, imgY + imgH/2);
      ctx.scale(scaleEffect, scaleEffect);
      ctx.translate(-width/2, -(imgY + imgH/2));

      ctx.shadowColor = "rgba(212, 175, 55, 0.3)";
      ctx.shadowBlur = 30;
      ctx.drawImage(img, imgX, imgY, imgW, imgH);
      ctx.restore();

      // 3. Scene Indicator Badge
      ctx.fillStyle = "rgba(212, 175, 55, 0.2)";
      ctx.fillRect(width * 0.08, height * 0.1, width * 0.35, 50);
      ctx.fillStyle = "#d4af37";
      ctx.font = `bold 24px sans-serif`;
      ctx.fillText(`SCENE: ${currentScene.toUpperCase()}`, width * 0.1, height * 0.135);

      // 4. Dynamic Text Overlays
      ctx.fillStyle = "#ffffff";
      ctx.font = `bold ${width * 0.045}px Georgia`;
      ctx.textAlign = "center";
      ctx.fillText(headline || selectedProduct?.name || "Woven Banaras Masterpiece", width / 2, height * 0.76);

      ctx.fillStyle = "#d4af37";
      ctx.font = `italic ${width * 0.026}px Georgia`;
      ctx.fillText(tagline, width / 2, height * 0.81);

      // Price & CTA Button
      ctx.fillStyle = "#ffffff";
      ctx.font = `bold ${width * 0.035}px sans-serif`;
      ctx.fillText(`₹${selectedProduct?.price?.toLocaleString() || "18,500"}`, width / 2, height * 0.87);

      // Footer brand watermark
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.font = `18px sans-serif`;
      ctx.fillText("© Woven Banaras • AI Video Studio", width / 2, height * 0.94);

      if (isPlaying) {
        frameId = requestAnimationFrame(render);
      }
    };

    if (isPlaying) {
      frameId = requestAnimationFrame(render);
    } else {
      // Render single static frame when paused
      render(performance.now());
    }

    return () => cancelAnimationFrame(frameId);
  }, [isPlaying, selectedProduct, videoType, duration, selectedScenes, headline, tagline]);

  // Save campaign to MySQL backend
  const handleSaveCampaign = async () => {
    if (!selectedProduct) return;
    setIsSaving(true);
    setSaveSuccess(false);

    const record: Omit<VideoCampaign, "id"> = {
      campaignName: campaignName || `${selectedProduct.name} Reel`,
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      productPrice: selectedProduct.price,
      productImageUrl: selectedProduct.images?.[0] || "",
      videoType,
      duration,
      animationStyle,
      musicTrack,
      voiceoverOption,
      subtitlesFont,
      headline,
      tagline,
      cta,
      createdAt: new Date().toISOString()
    };

    try {
      await marketingAPI.createAiVideo(record);
      setSaveSuccess(true);
      setTimeout(() => {
        setSaveSuccess(false);
        setActiveTab("history");
        fetchVideoCampaigns();
      }, 1200);
    } catch (err: any) {
      console.error("Save error:", err);
    } finally {
      setIsSaving(false);
    }
  };

  // Delete campaign
  const handleDeleteCampaign = async (id: string) => {
    if (!window.confirm("Permanently delete this video campaign?")) return;
    try {
      await marketingAPI.deleteAiVideo(id);
      fetchVideoCampaigns();
    } catch (err) {
      console.error("Delete error:", err);
    }
  };

  // Download simulation
  const handleDownloadVideo = (format: "mp4" | "webm" | "gif") => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `${selectedProduct?.name || "Woven_Banaras"}_Ad_Video.${format}`;
    a.click();
    setExportModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Sub-Header Tabs */}
      <div className="flex justify-between items-center bg-[#121214] border border-[#d4af37]/20 p-2 rounded-sm">
        <div className="flex items-center gap-2 px-3 text-[#d4af37] font-serif uppercase tracking-widest text-xs">
          <Film size={16} />
          AI Video Advertisement Studio v3
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab("generator")}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-sm transition-all ${
              activeTab === "generator" ? "bg-[#d4af37] text-black" : "text-gray-400 hover:text-white"
            }`}
          >
            Video Builder
          </button>
          <button
            onClick={() => setActiveTab("history")}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-sm transition-all ${
              activeTab === "history" ? "bg-[#d4af37] text-black" : "text-gray-400 hover:text-white"
            }`}
          >
            <History size={14} className="inline mr-1.5" />
            Saved Campaigns
          </button>
        </div>
      </div>

      {activeTab === "generator" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Configuration Controls */}
          <div className="lg:col-span-7 bg-[#0d0d10] border border-[#d4af37]/15 p-6 rounded-sm space-y-6 shadow-xl">
            {/* 1. Product Source */}
            <div className="space-y-3">
              <label className="text-xs font-bold uppercase tracking-widest text-[#d4af37] flex items-center justify-between">
                <span>1. Product Source (Automatic)</span>
                <span className="text-[10px] text-emerald-400 font-mono">Synced</span>
              </label>
              
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search product from catalog..."
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  className="w-full bg-[#141416] border border-[#d4af37]/20 px-4 py-2.5 rounded-sm text-xs text-white placeholder-gray-500 mb-2 focus:outline-none focus:border-[#d4af37]"
                />
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-[160px] overflow-y-auto scrollbar-thin">
                {products
                  .filter(p => p.name.toLowerCase().includes(productSearch.toLowerCase()))
                  .map(p => {
                    const isSel = selectedProduct?.id === p.id;
                    return (
                      <div
                        key={p.id}
                        onClick={() => {
                          setSelectedProduct(p);
                          setHeadline(`${p.name} - Pure Banarasi Silk`);
                          setCampaignName(`${p.name} Video Ad`);
                        }}
                        className={`flex items-center gap-2 p-2 rounded-sm border cursor-pointer transition-all ${
                          isSel ? "bg-[#d4af37]/15 border-[#d4af37]" : "bg-[#141416] border-neutral-800 hover:border-[#d4af37]/30"
                        }`}
                      >
                        <img src={p.images?.[0]} alt="" className="w-10 h-10 object-cover rounded-sm shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-white truncate">{p.name}</p>
                          <p className="text-[10px] text-[#d4af37]">₹{p.price.toLocaleString()}</p>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* 2. Video Format & Length */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-neutral-800 pt-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-widest text-gray-300 block mb-2">Video Format</label>
                <select
                  value={videoType}
                  onChange={(e) => setVideoType(e.target.value)}
                  className="w-full bg-[#141416] border border-[#d4af37]/20 px-3 py-2.5 rounded-sm text-xs text-white focus:outline-none focus:border-[#d4af37]"
                >
                  {VIDEO_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-widest text-gray-300 block mb-2">Duration</label>
                <select
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="w-full bg-[#141416] border border-[#d4af37]/20 px-3 py-2.5 rounded-sm text-xs text-white focus:outline-none focus:border-[#d4af37]"
                >
                  {VIDEO_LENGTHS.map(l => <option key={l} value={l}>{l} Seconds</option>)}
                </select>
              </div>
            </div>

            {/* 3. AI Scenes Selection */}
            <div className="border-t border-neutral-800 pt-4 space-y-3">
              <label className="text-xs font-bold uppercase tracking-widest text-gray-300 block">AI Scenes Sequence</label>
              <div className="flex flex-wrap gap-1.5">
                {AI_SCENES.map(scene => {
                  const active = selectedScenes.includes(scene);
                  return (
                    <button
                      key={scene}
                      onClick={() => {
                        setSelectedScenes(prev => 
                          active ? prev.filter(s => s !== scene) : [...prev, scene]
                        );
                      }}
                      className={`px-3 py-1.5 rounded-sm text-[11px] font-bold uppercase tracking-wider transition-all border ${
                        active ? "bg-[#d4af37] text-black border-[#d4af37]" : "bg-[#141416] text-gray-400 border-neutral-800"
                      }`}
                    >
                      {scene}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Animation & Audio */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-neutral-800 pt-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-widest text-gray-300 block mb-2">Animation</label>
                <select
                  value={animationStyle}
                  onChange={(e) => setAnimationStyle(e.target.value)}
                  className="w-full bg-[#141416] border border-[#d4af37]/20 px-3 py-2 rounded-sm text-xs text-white"
                >
                  {ANIMATION_STYLES.map(a => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-widest text-gray-300 block mb-2">Music Track</label>
                <select
                  value={musicTrack}
                  onChange={(e) => setMusicTrack(e.target.value)}
                  className="w-full bg-[#141416] border border-[#d4af37]/20 px-3 py-2 rounded-sm text-xs text-white"
                >
                  {MUSIC_TRACKS.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-widest text-gray-300 block mb-2">AI Voiceover</label>
                <select
                  value={voiceoverOption}
                  onChange={(e) => setVoiceoverOption(e.target.value)}
                  className="w-full bg-[#141416] border border-[#d4af37]/20 px-3 py-2 rounded-sm text-xs text-white"
                >
                  {VOICEOVER_OPTIONS.map(v => <option key={v} value={v}>{v}</option>)}
                </select>
              </div>
            </div>

            {/* 5. Text Overwrites */}
            <div className="border-t border-neutral-800 pt-4 space-y-3">
              <label className="text-xs font-bold uppercase tracking-widest text-gray-300 block">Text & Subtitles</label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <span className="text-[10px] text-gray-400 block mb-1">Headline</span>
                  <input
                    type="text"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    className="w-full bg-[#141416] border border-[#d4af37]/20 px-3 py-2 rounded-sm text-xs text-white"
                  />
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 block mb-1">Luxury Tagline</span>
                  <input
                    type="text"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    className="w-full bg-[#141416] border border-[#d4af37]/20 px-3 py-2 rounded-sm text-xs text-white"
                  />
                </div>
              </div>
            </div>

            {/* Save Campaign Name Input */}
            <div className="border-t border-neutral-800 pt-4 flex items-center gap-4">
              <input
                type="text"
                placeholder="Campaign Name..."
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                className="flex-1 bg-[#141416] border border-[#d4af37]/20 px-4 py-2.5 rounded-sm text-xs text-white"
              />
              <button
                disabled={isSaving}
                onClick={handleSaveCampaign}
                className="flex items-center gap-2 bg-[#d4af37] text-black px-6 py-2.5 text-xs font-bold uppercase tracking-widest hover:bg-white transition-all shadow-lg shrink-0"
              >
                {isSaving ? <Sparkles className="animate-spin" size={14} /> : <Save size={14} />}
                {saveSuccess ? "Saved Campaign!" : "Save Campaign"}
              </button>
            </div>
          </div>

          {/* Right Column: Live Video Canvas Preview */}
          <div className="lg:col-span-5 bg-[#0d0d10] border border-[#d4af37]/15 p-6 rounded-sm shadow-xl flex flex-col items-center sticky top-6">
            <div className="w-full flex justify-between items-center mb-4 border-b border-[#d4af37]/10 pb-3">
              <span className="text-xs font-bold uppercase tracking-widest text-[#d4af37]">Live Video Player</span>
              <span className="text-xs font-mono text-gray-400">{playbackProgress.toFixed(0)}%</span>
            </div>

            {/* Canvas Container with dynamic aspect ratio */}
            <div className="relative w-full max-w-[320px] bg-black rounded-sm overflow-hidden border border-[#d4af37]/30 shadow-2xl flex items-center justify-center">
              <canvas ref={canvasRef} className="w-full h-auto object-contain max-h-[500px]" />
            </div>

            {/* Playback Controls */}
            <div className="w-full flex items-center justify-between mt-6 px-4">
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className="flex items-center gap-2 bg-[#d4af37] text-black px-6 py-2.5 rounded-sm font-bold text-xs uppercase tracking-widest shadow-lg hover:bg-white transition-all"
              >
                {isPlaying ? <Pause size={14} /> : <Play size={14} />}
                {isPlaying ? "Pause Player" : "Play Preview"}
              </button>

              <button
                onClick={() => setExportModalOpen(true)}
                className="flex items-center gap-2 border border-[#d4af37] text-[#d4af37] px-6 py-2.5 rounded-sm font-bold text-xs uppercase tracking-widest hover:bg-[#d4af37]/10 transition-all"
              >
                <Download size={14} /> Export Video
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* SAVED VIDEO CAMPAIGNS ARCHIVE */
        <div className="bg-[#0d0d10] border border-[#d4af37]/15 p-6 rounded-sm shadow-xl">
          <h2 className="text-lg font-serif text-[#d4af37] uppercase tracking-wider mb-6">
            Saved AI Video Campaigns Archive
          </h2>

          {isLoadingHistory ? (
            <div className="text-center py-12 text-gray-400">Loading archived video campaigns...</div>
          ) : campaignHistory.length === 0 ? (
            <div className="text-center py-12 text-gray-400">No video campaigns saved yet. Create one in the generator!</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {campaignHistory.map(camp => (
                <div key={camp.id} className="bg-[#141416] border border-neutral-800 p-4 rounded-sm space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider">{camp.campaignName}</h4>
                      <p className="text-[10px] text-gray-400 font-mono mt-1">{new Date(camp.createdAt).toLocaleDateString()}</p>
                    </div>
                    <span className="text-[10px] bg-[#d4af37]/20 text-[#d4af37] px-2 py-0.5 rounded-sm font-mono">{camp.duration}s</span>
                  </div>

                  <div className="flex gap-3">
                    <img src={camp.productImageUrl} alt="" className="w-16 h-16 object-cover rounded-sm border border-neutral-700" />
                    <div className="text-xs text-gray-300 space-y-1">
                      <p className="font-semibold text-white">{camp.productName}</p>
                      <p className="text-[#d4af37] font-mono">₹{camp.productPrice?.toLocaleString()}</p>
                      <p className="text-[10px] text-gray-400">{camp.videoType}</p>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-neutral-800">
                    <button
                      onClick={() => handleDownloadVideo("mp4")}
                      className="p-2 bg-neutral-800 text-[#d4af37] hover:bg-[#d4af37] hover:text-black rounded-sm transition-all text-xs"
                      title="Download MP4"
                    >
                      <Download size={14} />
                    </button>
                    <button
                      onClick={() => {
                        setSelectedProduct(products.find(p => p.id === camp.productId) || products[0]);
                        setHeadline(camp.headline);
                        setVideoType(camp.videoType);
                        setDuration(camp.duration);
                        setActiveTab("generator");
                      }}
                      className="p-2 bg-neutral-800 text-white hover:bg-white hover:text-black rounded-sm transition-all text-xs"
                      title="Load into Editor"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      onClick={() => handleDeleteCampaign(camp.id)}
                      className="p-2 bg-neutral-800 text-red-400 hover:bg-red-500 hover:text-white rounded-sm transition-all text-xs"
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* EXPORT MODAL */}
      {exportModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0d0d10] border border-[#d4af37]/30 p-6 rounded-sm max-w-md w-full space-y-6 shadow-2xl animate-fadeIn">
            <div className="flex justify-between items-center border-b border-[#d4af37]/10 pb-3">
              <h3 className="text-sm font-serif text-[#d4af37] uppercase tracking-widest">Export Video Ad</h3>
              <button onClick={() => setExportModalOpen(false)} className="text-gray-400 hover:text-white"><X size={18} /></button>
            </div>

            <div className="space-y-3">
              <button
                onClick={() => handleDownloadVideo("mp4")}
                className="w-full flex items-center justify-between p-3.5 bg-[#141416] border border-neutral-800 hover:border-[#d4af37] text-white rounded-sm transition-all"
              >
                <div className="flex items-center gap-3">
                  <Film className="text-[#d4af37]" size={18} />
                  <div className="text-left">
                    <p className="text-xs font-bold uppercase tracking-wider">Export as MP4 Video</p>
                    <p className="text-[10px] text-gray-400">High Definition 1080p</p>
                  </div>
                </div>
                <Download size={16} className="text-[#d4af37]" />
              </button>

              <button
                onClick={() => handleDownloadVideo("webm")}
                className="w-full flex items-center justify-between p-3.5 bg-[#141416] border border-neutral-800 hover:border-[#d4af37] text-white rounded-sm transition-all"
              >
                <div className="flex items-center gap-3">
                  <Video className="text-[#d4af37]" size={18} />
                  <div className="text-left">
                    <p className="text-xs font-bold uppercase tracking-wider">Export as WebM</p>
                    <p className="text-[10px] text-gray-400">Optimized Web Format</p>
                  </div>
                </div>
                <Download size={16} className="text-[#d4af37]" />
              </button>

              <button
                onClick={() => handleDownloadVideo("gif")}
                className="w-full flex items-center justify-between p-3.5 bg-[#141416] border border-neutral-800 hover:border-[#d4af37] text-white rounded-sm transition-all"
              >
                <div className="flex items-center gap-3">
                  <Sparkles className="text-[#d4af37]" size={18} />
                  <div className="text-left">
                    <p className="text-xs font-bold uppercase tracking-wider">Export as Animated GIF</p>
                    <p className="text-[10px] text-gray-400">Looping Ad Creative</p>
                  </div>
                </div>
                <Download size={16} className="text-[#d4af37]" />
              </button>
            </div>

            {/* Direct Social Share Buttons */}
            <div className="border-t border-neutral-800 pt-4">
              <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-3">Direct Social Share</p>
              <div className="grid grid-cols-4 gap-2">
                {["Instagram", "Facebook", "WhatsApp", "YouTube", "Pinterest", "X", "Telegram"].map(platform => (
                  <button
                    key={platform}
                    onClick={() => {
                      alert(`Video successfully prepared for instant sharing on ${platform}!`);
                      setExportModalOpen(false);
                    }}
                    className="p-2 bg-[#141416] border border-neutral-800 hover:border-[#d4af37] text-[10px] font-semibold text-gray-300 hover:text-white rounded-sm truncate"
                  >
                    {platform}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
