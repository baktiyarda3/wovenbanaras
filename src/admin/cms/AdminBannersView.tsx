/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { useApp } from "../../core/providers/AppContext";
import { HomepageBanner } from "../../types";
import { 
  Plus, 
  Search, 
  Filter, 
  MoreVertical, 
  Edit2, 
  Trash2, 
  Copy, 
  Eye, 
  CheckCircle2, 
  XCircle, 
  ArrowUp, 
  ArrowDown,
  Image as ImageIcon,
  Calendar,
  ExternalLink,
  ChevronRight,
  Save,
  X,
  AlertCircle,
  Loader2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export const AdminBannersView: React.FC = () => {
  const { banners, saveBanner, deleteBanner, user, cmsHomepage, updateCMSHomepage } = useApp();
  
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [positionFilter, setPositionFilter] = useState<"all" | "hero" | "middle" | "bottom">("all");
  
  const [sliderInterval, setSliderInterval] = useState((cmsHomepage?.bannerSliderInterval || 3000) / 1000);
  const [isSavingInterval, setIsSavingInterval] = useState(false);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Partial<HomepageBanner> | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const filteredBanners = useMemo(() => {
    return banners
      .filter(banner => {
        const matchesSearch = banner.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                             banner.description?.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesStatus = statusFilter === "all" || 
                             (statusFilter === "active" && banner.enabled) || 
                             (statusFilter === "inactive" && !banner.enabled);
        const matchesPosition = positionFilter === "all" || banner.position === positionFilter;
        return matchesSearch && matchesStatus && matchesPosition;
      })
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }, [banners, searchQuery, statusFilter, positionFilter]);

  const handleAdd = () => {
    const nextOrder = banners.length > 0 ? Math.max(...banners.map(b => b.displayOrder)) + 1 : 1;
    setEditingBanner({
      id: crypto.randomUUID(),
      title: "",
      subtitle: "",
      description: "",
      desktopImage: "",
      mobileImage: "",
      buttonText: "Discover Now",
      buttonUrl: "/categories",
      buttonStyle: "primary",
      textAlignment: "center",
      overlayColor: "#000000",
      overlayOpacity: 0.3,
      position: "hero",
      displayOrder: nextOrder,
      enabled: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      updatedBy: user?.email || "Admin"
    });
    setIsModalOpen(true);
  };

  const handleEdit = (banner: HomepageBanner) => {
    setEditingBanner({ ...banner });
    setIsModalOpen(true);
  };

  const handleDuplicate = async (banner: HomepageBanner) => {
    const nextOrder = Math.max(...banners.map(b => b.displayOrder)) + 1;
    const duplicated: HomepageBanner = {
      ...banner,
      id: crypto.randomUUID(),
      title: `${banner.title} (Copy)`,
      displayOrder: nextOrder,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    await saveBanner(duplicated);
  };

  const handleToggleStatus = async (banner: HomepageBanner) => {
    await saveBanner({ ...banner, enabled: !banner.enabled });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, field: 'desktopImage' | 'mobileImage') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditingBanner({ ...editingBanner, [field]: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleMoveOrder = async (banner: HomepageBanner, direction: "up" | "down") => {
    const currentIndex = banners.sort((a, b) => a.displayOrder - b.displayOrder).findIndex(b => b.id === banner.id);
    if (direction === "up" && currentIndex > 0) {
      const prevBanner = banners.sort((a, b) => a.displayOrder - b.displayOrder)[currentIndex - 1];
      const tempOrder = banner.displayOrder;
      await saveBanner({ ...banner, displayOrder: prevBanner.displayOrder });
      await saveBanner({ ...prevBanner, displayOrder: tempOrder });
    } else if (direction === "down" && currentIndex < banners.length - 1) {
      const nextBanner = banners.sort((a, b) => a.displayOrder - b.displayOrder)[currentIndex + 1];
      const tempOrder = banner.displayOrder;
      await saveBanner({ ...banner, displayOrder: nextBanner.displayOrder });
      await saveBanner({ ...nextBanner, displayOrder: tempOrder });
    }
  };

  const handleSave = async () => {
    if (!editingBanner?.title || !editingBanner?.desktopImage) {
      alert("Title and Desktop Image are required.");
      return;
    }
    
    setIsSaving(true);
    try {
      await saveBanner(editingBanner as HomepageBanner);
      setIsModalOpen(false);
      setEditingBanner(null);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveSliderInterval = async () => {
    setIsSavingInterval(true);
    try {
      await updateCMSHomepage({
        ...cmsHomepage,
        bannerSliderInterval: sliderInterval * 1000
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsSavingInterval(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto min-h-screen bg-gray-50/30">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-luxury-black">Homepage Banner Manager</h1>
          <p className="text-sm text-gray-500 mt-1">Curate your digital atelier's first impression.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-4 items-center">
          <div className="flex items-center gap-3 bg-white p-2 px-4 shadow-sm border border-gray-100 rounded-none w-full sm:w-auto">
            <span className="text-xs font-bold text-gray-600 whitespace-nowrap tracking-wider">SLIDE INTERVAL</span>
            <div className="flex items-center gap-2">
              <input 
                type="number" 
                min={1} 
                max={60} 
                value={sliderInterval}
                onChange={(e) => setSliderInterval(Number(e.target.value))}
                className="w-16 border border-luxury-border/50 text-center text-sm py-1 outline-none focus:border-luxury-gold"
              />
              <span className="text-xs text-gray-500">sec</span>
            </div>
            <button 
              onClick={handleSaveSliderInterval}
              disabled={isSavingInterval}
              className="ml-2 bg-luxury-gold text-white px-3 py-1 text-[10px] font-bold tracking-widest uppercase hover:bg-luxury-gold/90 transition-colors disabled:opacity-50"
            >
              {isSavingInterval ? <Loader2 size={12} className="animate-spin" /> : "Save"}
            </button>
          </div>
          
          <button
            onClick={handleAdd}
            className="flex items-center justify-center gap-2 bg-luxury-black text-white px-6 py-3 sm:py-3.5 rounded-none hover:bg-opacity-90 transition-all font-bold tracking-[0.15em] text-xs shadow-lg w-full sm:w-auto h-[46px] sm:h-[50px]"
          >
            <Plus size={16} />
            ADD NEW BANNER
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-3 sm:p-4 shadow-sm border border-gray-100 mb-6 flex flex-col lg:flex-row gap-3 sm:gap-4 items-center rounded-xl sm:rounded-none">
        <div className="relative w-full lg:flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="Search banners..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 sm:py-2.5 bg-gray-50 border-none focus:ring-1 focus:ring-luxury-gold outline-none text-xs sm:text-sm rounded-lg sm:rounded-none"
          />
        </div>
        
        <div className="flex gap-2 sm:gap-4 w-full lg:w-auto">
          <select 
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="flex-1 lg:w-40 bg-gray-50 border-none text-[11px] sm:text-sm px-3 sm:px-4 py-2 sm:py-2.5 focus:ring-1 focus:ring-luxury-gold outline-none rounded-lg sm:rounded-none"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          
          <select 
            value={positionFilter}
            onChange={(e) => setPositionFilter(e.target.value as any)}
            className="flex-1 lg:w-40 bg-gray-50 border-none text-[11px] sm:text-sm px-3 sm:px-4 py-2 sm:py-2.5 focus:ring-1 focus:ring-luxury-gold outline-none rounded-lg sm:rounded-none"
          >
            <option value="all">All Positions</option>
            <option value="hero">Top Hero</option>
            <option value="middle">Middle</option>
            <option value="bottom">Bottom</option>
          </select>
        </div>
      </div>

      {/* Banner List */}
      <div className="space-y-4">
        {filteredBanners.map((banner, index) => (
          <motion.div
            layout
            key={banner.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white border border-gray-100 overflow-hidden shadow-sm hover:shadow-md transition-shadow group rounded-xl sm:rounded-none"
          >
            <div className="flex flex-col p-4 sm:p-5 gap-4">
              <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                {/* Order & Preview Container */}
                <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                  {/* Order Controls */}
                  <div className="flex flex-col gap-0.5 items-center justify-center shrink-0 border-r border-gray-100 pr-3 sm:pr-4">
                    <button 
                      onClick={() => handleMoveOrder(banner, "up")}
                      disabled={index === 0}
                      className={`p-1.5 hover:bg-gray-100 rounded transition-colors ${index === 0 ? "text-gray-200 cursor-not-allowed" : "text-gray-400 hover:text-luxury-black"}`}
                    >
                      <ArrowUp size={14} />
                    </button>
                    <div className="text-center font-mono text-[10px] sm:text-xs font-bold text-luxury-gold">
                      {banner.displayOrder.toString().padStart(2, '0')}
                    </div>
                    <button 
                      onClick={() => handleMoveOrder(banner, "down")}
                      disabled={index === filteredBanners.length - 1}
                      className={`p-1.5 hover:bg-gray-100 rounded transition-colors ${index === filteredBanners.length - 1 ? "text-gray-200 cursor-not-allowed" : "text-gray-400 hover:text-luxury-black"}`}
                    >
                      <ArrowDown size={14} />
                    </button>
                  </div>

                  {/* Banner Preview Thumb */}
                  <div className="relative w-24 h-14 sm:w-36 sm:h-20 bg-gray-100 overflow-hidden flex-shrink-0 group-hover:scale-105 transition-transform duration-500 border border-gray-200 rounded sm:rounded-none">
                    {banner.desktopImage ? (
                      <img 
                        src={banner.desktopImage} 
                        alt={banner.title} 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-300">
                        <ImageIcon size={20} />
                      </div>
                    )}
                    <div 
                      className="absolute inset-0" 
                      style={{ backgroundColor: banner.overlayColor, opacity: banner.overlayOpacity }}
                    />
                    <div className="absolute top-1 right-1">
                      <span className={`text-[7px] sm:text-[8px] px-1 sm:px-1.5 py-0.5 font-bold uppercase tracking-tighter rounded ${
                        banner.position === 'hero' ? 'bg-luxury-gold text-white' : 
                        banner.position === 'middle' ? 'bg-blue-600 text-white' : 'bg-luxury-black text-white'
                      }`}>
                        {banner.position}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Content Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-sm sm:text-base text-luxury-black truncate max-w-[200px] sm:max-w-none">{banner.title}</h3>
                    {banner.enabled ? (
                      <span className="flex items-center gap-1 text-[8px] sm:text-[9px] font-bold text-green-600 uppercase tracking-widest shrink-0">
                        <CheckCircle2 size={10} /> Active
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-[8px] sm:text-[9px] font-bold text-gray-400 uppercase tracking-widest shrink-0">
                        <XCircle size={10} /> Inactive
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] sm:text-xs text-gray-500 line-clamp-1 mt-1 font-normal">{banner.subtitle || banner.description || "No description provided."}</p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-3 text-[9px] sm:text-[10px] text-gray-400 font-mono uppercase tracking-[0.15em]">
                    <span className="flex items-center gap-1.5 bg-gray-50 px-2 py-0.5 rounded sm:bg-transparent sm:px-0 sm:py-0">
                      <Calendar size={11} /> 
                      {banner.startDate ? new Date(banner.startDate).toLocaleDateString() : 'NO START'}
                    </span>
                    {banner.buttonText && (
                      <span className="flex items-center gap-1.5 bg-gray-50 px-2 py-0.5 rounded sm:bg-transparent sm:px-0 sm:py-0">
                        <ExternalLink size={11} /> {banner.buttonText}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between sm:justify-end gap-2 pt-3 border-t border-gray-100 shrink-0">
                <div className="flex items-center gap-1 sm:hidden">
                  <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">Operations:</span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleToggleStatus(banner)}
                    title={banner.enabled ? "Disable Banner" : "Enable Banner"}
                    className={`p-2 rounded-lg sm:rounded-full transition-colors ${banner.enabled ? 'text-green-600 hover:bg-green-50' : 'text-gray-400 hover:bg-gray-100'}`}
                  >
                    {banner.enabled ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                  </button>
                  <button
                    onClick={() => handleDuplicate(banner)}
                    title="Duplicate Banner"
                    className="p-2 text-gray-400 hover:text-luxury-black hover:bg-gray-100 rounded-lg sm:rounded-full transition-colors"
                  >
                    <Copy size={18} />
                  </button>
                  <button
                    onClick={() => handleEdit(banner)}
                    title="Edit Banner"
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg sm:rounded-full transition-colors"
                  >
                    <Edit2 size={18} />
                  </button>
                  <button
                    onClick={() => deleteBanner(banner.id)}
                    title="Delete Banner"
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg sm:rounded-full transition-colors"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        ))}

        {filteredBanners.length === 0 && (
          <div className="bg-white border-2 border-dashed border-gray-200 p-20 text-center rounded-none">
            <ImageIcon size={48} className="mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-bold text-luxury-black">No Banners Found</h3>
            <p className="text-gray-500 mt-1 max-w-sm mx-auto">Create your first banner to showcase your exquisite collection on the homepage.</p>
            <button
              onClick={handleAdd}
              className="mt-6 text-luxury-gold hover:text-luxury-black font-bold text-sm tracking-widest uppercase border-b border-luxury-gold pb-1"
            >
              Get Started Now
            </button>
          </div>
        )}
      </div>

      {/* Edit/Add Modal */}
      <AnimatePresence>
        {isModalOpen && editingBanner && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-luxury-black/60 backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white w-full max-w-5xl rounded-none shadow-2xl flex flex-col max-h-[95vh]"
            >
              {/* Modal Header */}
              <div className="p-6 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-10">
                <div>
                  <h2 className="text-xl font-bold text-luxury-black">
                    {editingBanner.id ? "Configure Banner" : "Create New Banner"}
                  </h2>
                  <p className="text-xs text-gray-400 mt-0.5 tracking-wider uppercase">Banner ID: {editingBanner.id}</p>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-full">
                  <X size={20} />
                </button>
              </div>

              {/* Modal Body */}
              <div className="flex-1 overflow-y-auto p-4 md:p-8 bg-gray-50/50">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-10">
                  
                  {/* Left Column: Details */}
                  <div className="space-y-6">
                    <section>
                      <h3 className="text-[10px] font-bold text-luxury-gold tracking-[0.3em] uppercase mb-4">Core Content</h3>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5">Banner Title*</label>
                          <input
                            type="text"
                            value={editingBanner.title || ""}
                            onChange={(e) => setEditingBanner({ ...editingBanner, title: e.target.value })}
                            className="w-full px-4 py-2.5 bg-white border border-gray-200 focus:border-luxury-gold focus:ring-1 focus:ring-luxury-gold outline-none transition-all"
                            placeholder="e.g. The Heritage Collection"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5">Subtitle</label>
                          <input
                            type="text"
                            value={editingBanner.subtitle || ""}
                            onChange={(e) => setEditingBanner({ ...editingBanner, subtitle: e.target.value })}
                            className="w-full px-4 py-2.5 bg-white border border-gray-200 focus:border-luxury-gold focus:ring-1 focus:ring-luxury-gold outline-none transition-all"
                            placeholder="e.g. Timeless elegance redefined"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5">Description</label>
                          <textarea
                            value={editingBanner.description || ""}
                            onChange={(e) => setEditingBanner({ ...editingBanner, description: e.target.value })}
                            className="w-full px-4 py-2.5 bg-white border border-gray-200 focus:border-luxury-gold focus:ring-1 focus:ring-luxury-gold outline-none transition-all h-24 resize-none"
                            placeholder="Short captivating description..."
                          />
                        </div>
                      </div>
                    </section>

                    <section>
                      <h3 className="text-[10px] font-bold text-luxury-gold tracking-[0.3em] uppercase mb-4">Call to Action</h3>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5">Button Text</label>
                          <input
                            type="text"
                            value={editingBanner.buttonText || ""}
                            onChange={(e) => setEditingBanner({ ...editingBanner, buttonText: e.target.value })}
                            className="w-full px-4 py-2.5 bg-white border border-gray-200 focus:border-luxury-gold focus:ring-1 focus:ring-luxury-gold outline-none transition-all"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5">Button URL</label>
                          <input
                            type="text"
                            value={editingBanner.buttonUrl || ""}
                            onChange={(e) => setEditingBanner({ ...editingBanner, buttonUrl: e.target.value })}
                            className="w-full px-4 py-2.5 bg-white border border-gray-200 focus:border-luxury-gold focus:ring-1 focus:ring-luxury-gold outline-none transition-all"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5">Button Style</label>
                          <select
                            value={editingBanner.buttonStyle || "primary"}
                            onChange={(e) => setEditingBanner({ ...editingBanner, buttonStyle: e.target.value as any })}
                            className="w-full px-4 py-2.5 bg-white border border-gray-200 focus:border-luxury-gold focus:ring-1 focus:ring-luxury-gold outline-none transition-all"
                          >
                            <option value="primary">Luxury Black</option>
                            <option value="secondary">Gold Accent</option>
                            <option value="outline">Outline</option>
                            <option value="ghost">Minimal Ghost</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5">Alignment</label>
                          <select
                            value={editingBanner.textAlignment || "center"}
                            onChange={(e) => setEditingBanner({ ...editingBanner, textAlignment: e.target.value as any })}
                            className="w-full px-4 py-2.5 bg-white border border-gray-200 focus:border-luxury-gold focus:ring-1 focus:ring-luxury-gold outline-none transition-all"
                          >
                            <option value="left">Left Aligned</option>
                            <option value="center">Centered</option>
                            <option value="right">Right Aligned</option>
                          </select>
                        </div>
                      </div>
                    </section>
                  </div>

                  {/* Right Column: Images & Scheduling */}
                  <div className="space-y-6">
                    <section>
                      <h3 className="text-[10px] font-bold text-luxury-gold tracking-[0.3em] uppercase mb-4">Visual Assets</h3>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5">Desktop Image URL*</label>
                          <input
                            type="file"
                            onChange={(e) => handleImageUpload(e, 'desktopImage')}
                            className="w-full mb-2 text-xs"
                          />
                          <input
                            type="text"
                            value={editingBanner.desktopImage || ""}
                            onChange={(e) => setEditingBanner({ ...editingBanner, desktopImage: e.target.value })}
                            className="w-full px-4 py-2.5 bg-white border border-gray-200 focus:border-luxury-gold focus:ring-1 focus:ring-luxury-gold outline-none transition-all"
                            placeholder="https://images.unsplash.com/..."
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5">Mobile Image URL (Optional)</label>
                          <input
                            type="file"
                            onChange={(e) => handleImageUpload(e, 'mobileImage')}
                            className="w-full mb-2 text-xs"
                          />
                          <input
                            type="text"
                            value={editingBanner.mobileImage || ""}
                            onChange={(e) => setEditingBanner({ ...editingBanner, mobileImage: e.target.value })}
                            className="w-full px-4 py-2.5 bg-white border border-gray-200 focus:border-luxury-gold focus:ring-1 focus:ring-luxury-gold outline-none transition-all"
                            placeholder="Optimized for vertical screens..."
                          />
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5">Overlay Color</label>
                            <div className="flex gap-2">
                              <input
                                type="color"
                                value={editingBanner.overlayColor || "#000000"}
                                onChange={(e) => setEditingBanner({ ...editingBanner, overlayColor: e.target.value })}
                                className="h-10 w-12 border-none p-0 cursor-pointer"
                              />
                              <input
                                type="text"
                                value={editingBanner.overlayColor || ""}
                                onChange={(e) => setEditingBanner({ ...editingBanner, overlayColor: e.target.value })}
                                className="flex-1 px-4 py-2 bg-white border border-gray-200 text-xs font-mono"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5">Opacity ({Math.round((editingBanner.overlayOpacity || 0) * 100)}%)</label>
                            <input
                              type="range"
                              min="0"
                              max="1"
                              step="0.1"
                              value={editingBanner.overlayOpacity || 0}
                              onChange={(e) => setEditingBanner({ ...editingBanner, overlayOpacity: parseFloat(e.target.value) })}
                              className="w-full h-10 accent-luxury-gold"
                            />
                          </div>
                        </div>
                      </div>
                    </section>

                    <section>
                      <h3 className="text-[10px] font-bold text-luxury-gold tracking-[0.3em] uppercase mb-4">Placement & Scheduling</h3>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5">Position</label>
                          <select
                            value={editingBanner.position || "hero"}
                            onChange={(e) => setEditingBanner({ ...editingBanner, position: e.target.value as any })}
                            className="w-full px-4 py-2.5 bg-white border border-gray-200 focus:border-luxury-gold focus:ring-1 focus:ring-luxury-gold outline-none transition-all"
                          >
                            <option value="hero">Top Hero Section</option>
                            <option value="middle">Middle Promotion</option>
                            <option value="bottom">Bottom Storefront</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5">Display Order</label>
                          <input
                            type="number"
                            value={editingBanner.displayOrder || 1}
                            onChange={(e) => setEditingBanner({ ...editingBanner, displayOrder: parseInt(e.target.value) })}
                            className="w-full px-4 py-2.5 bg-white border border-gray-200 focus:border-luxury-gold focus:ring-1 focus:ring-luxury-gold outline-none transition-all font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5">Start Date</label>
                          <input
                            type="date"
                            value={editingBanner.startDate || ""}
                            onChange={(e) => setEditingBanner({ ...editingBanner, startDate: e.target.value })}
                            className="w-full px-4 py-2.5 bg-white border border-gray-200 focus:border-luxury-gold focus:ring-1 focus:ring-luxury-gold outline-none transition-all"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5">End Date</label>
                          <input
                            type="date"
                            value={editingBanner.endDate || ""}
                            onChange={(e) => setEditingBanner({ ...editingBanner, endDate: e.target.value })}
                            className="w-full px-4 py-2.5 bg-white border border-gray-200 focus:border-luxury-gold focus:ring-1 focus:ring-luxury-gold outline-none transition-all"
                          />
                        </div>
                      </div>
                      
                      <div className="mt-4 flex items-center gap-3">
                        <input
                          type="checkbox"
                          id="enabled-chk"
                          checked={editingBanner.enabled}
                          onChange={(e) => setEditingBanner({ ...editingBanner, enabled: e.target.checked })}
                          className="w-4 h-4 accent-luxury-black"
                        />
                        <label htmlFor="enabled-chk" className="text-sm font-bold text-luxury-black cursor-pointer">Set this banner as Active immediately</label>
                      </div>
                    </section>
                  </div>

                </div>

                {/* Preview Link */}
                <div className="mt-10 p-4 sm:p-6 bg-luxury-black text-white rounded-none flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
                  <div>
                    <h4 className="font-bold flex items-center gap-2">
                      <Eye size={18} className="text-luxury-gold" />
                      Digital Canvas Preview
                    </h4>
                    <p className="text-xs text-gray-400 mt-1">Visualize how this banner will appear on your boutique's homepage.</p>
                  </div>
                  <button 
                    onClick={() => setIsPreviewOpen(true)}
                    className="w-full sm:w-auto px-6 py-2 border border-luxury-gold text-luxury-gold hover:bg-luxury-gold hover:text-luxury-black transition-all text-xs font-bold tracking-widest uppercase text-center"
                  >
                    Launch Preview
                  </button>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="p-4 sm:p-6 border-t border-gray-100 bg-white flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between sticky bottom-0 z-10">
                <p className="text-[10px] text-gray-400 font-mono italic">
                  Last updated by: {editingBanner.updatedBy || "System"} • {editingBanner.updatedAt ? new Date(editingBanner.updatedAt).toLocaleString() : "Just now"}
                </p>
                <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 w-full sm:w-auto">
                  <button
                    onClick={() => setIsModalOpen(false)}
                    className="w-full sm:w-auto px-6 py-2.5 text-sm font-bold text-gray-500 hover:text-luxury-black transition-all uppercase tracking-widest text-center"
                  >
                    Discard Changes
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="w-full sm:w-auto flex items-center justify-center gap-2 bg-luxury-black text-white px-8 py-2.5 rounded-none hover:bg-opacity-90 transition-all font-bold tracking-widest uppercase shadow-xl disabled:opacity-50"
                  >
                    {isSaving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                    {isSaving ? "SYNCING..." : "SAVE BANNER"}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Preview Modal */}
      <AnimatePresence>
        {isPreviewOpen && editingBanner && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-8 bg-luxury-black/95 backdrop-blur-xl">
            <div className="absolute top-6 right-6 flex gap-4">
               <button 
                onClick={() => setIsPreviewOpen(false)}
                className="p-3 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all"
              >
                <X size={24} />
              </button>
            </div>

            <div className="w-full max-w-6xl aspect-[21/9] bg-gray-900 shadow-2xl relative overflow-hidden">
               {/* Live Banner Preview */}
               <div className="absolute inset-0">
                  {editingBanner.desktopImage ? (
                    <img 
                      src={editingBanner.desktopImage} 
                      alt="Banner Preview" 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gray-800 text-gray-600">
                      <ImageIcon size={64} />
                    </div>
                  )}
                  <div 
                    className="absolute inset-0" 
                    style={{ backgroundColor: editingBanner.overlayColor, opacity: editingBanner.overlayOpacity }}
                  />
               </div>

               {/* Banner Content Overlay */}
               <div className={`absolute inset-0 flex flex-col p-20 ${
                 editingBanner.textAlignment === 'center' ? 'items-center justify-center text-center' :
                 editingBanner.textAlignment === 'right' ? 'items-end justify-center text-right' : 'items-start justify-center text-left'
               }`}>
                  <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="max-w-2xl"
                  >
                    {editingBanner.subtitle && (
                      <span className="text-luxury-gold font-sans font-bold tracking-[0.4em] uppercase text-sm mb-4 block">
                        {editingBanner.subtitle}
                      </span>
                    )}
                    <h2 className="text-white font-serif text-5xl md:text-7xl font-bold mb-6 leading-tight">
                      {editingBanner.title || "Elite Loomed Luxury"}
                    </h2>
                    {editingBanner.description && (
                      <p className="text-gray-200 font-sans text-lg mb-10 leading-relaxed opacity-80 line-clamp-2">
                        {editingBanner.description}
                      </p>
                    )}
                    {editingBanner.buttonText && (
                      <button className={`
                        px-10 py-4 font-bold tracking-widest uppercase transition-all
                        ${editingBanner.buttonStyle === 'primary' ? 'bg-white text-luxury-black hover:bg-luxury-gold hover:text-white' : 
                          editingBanner.buttonStyle === 'secondary' ? 'bg-luxury-gold text-white hover:bg-white hover:text-luxury-black' :
                          editingBanner.buttonStyle === 'outline' ? 'border-2 border-white text-white hover:bg-white hover:text-luxury-black' :
                          'text-white hover:text-luxury-gold underline underline-offset-8'}
                      `}>
                        {editingBanner.buttonText}
                      </button>
                    )}
                  </motion.div>
               </div>

               {/* Device Frame Indicators */}
               <div className="absolute bottom-6 left-6 text-[10px] text-white/30 font-mono uppercase tracking-[0.2em] flex items-center gap-4">
                  <span>DESKTOP ATELIER VIEW</span>
                  <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
               </div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
