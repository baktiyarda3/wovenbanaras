import React, { useState, useEffect } from "react";
import { useApp } from "../../../core/providers/AppContext";
import { Save, Search, AlertCircle, Check } from "lucide-react";
import { CMSActionBar } from "./CMSActionBar";

export const SearchEditor: React.FC = () => {
  const { cmsSearch, updateCMSSearch } = useApp();
  const [formData, setFormData] = useState(cmsSearch);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setFormData(cmsSearch);
  }, [cmsSearch]);

  const handleChange = (field: keyof typeof formData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleArrayChange = (field: keyof typeof formData, value: string) => {
    const arr = value.split(",").map((s) => s.trim());
    setFormData((prev) => ({ ...prev, [field]: arr }));
  };

  const handleAction = async (statusOverride?: "draft" | "published" | "archived") => {
    setError("");
    setSuccess(false);
    setSaving(true);
    try {
      const dataToSave = { ...formData };
      if (statusOverride) {
        dataToSave.status = statusOverride;
      }
      await updateCMSSearch(dataToSave);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err?.message || "Failed to save search configurations.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 sm:gap-6 animate-fade-in" id="cms-search-config-editor">
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center gap-3 text-xs font-semibold">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3 bg-green-50 border border-green-200 text-green-800 rounded-xl flex items-center gap-3 text-xs font-semibold">
          <Check size={16} />
          <span>SEARCH SETTINGS SAVED!</span>
        </div>
      )}

      <div className="bg-white p-4 sm:p-6 border border-luxury-border/60 rounded-xl shadow-sm flex flex-col gap-5">
        <h4 className="text-xs font-serif tracking-[0.2em] text-luxury-black font-bold uppercase flex items-center gap-2 pb-3 border-b border-gray-100">
          <Search size={14} className="text-luxury-gold" />
          <span>I. SEARCH PAGE VISUALS</span>
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <div>
            <label className="text-[10px] tracking-widest text-gray-400 uppercase font-bold block mb-1.5">Banner Title</label>
            <input
              type="text"
              value={formData.bannerTitle}
              onChange={(e) => handleChange("bannerTitle", e.target.value)}
              className="w-full border border-gray-200 px-3 py-2.5 text-xs focus:outline-none focus:border-luxury-gold bg-gray-50/50 rounded-xl sm:rounded-none font-semibold"
            />
          </div>
          <div>
            <label className="text-[10px] tracking-widest text-gray-400 uppercase font-bold block mb-1.5">Banner Subtitle</label>
            <input
              type="text"
              value={formData.bannerSubtitle}
              onChange={(e) => handleChange("bannerSubtitle", e.target.value)}
              className="w-full border border-gray-200 px-3 py-2.5 text-xs focus:outline-none focus:border-luxury-gold bg-gray-50/50 rounded-xl sm:rounded-none"
            />
          </div>
        </div>
      </div>

      <div className="bg-white p-4 sm:p-6 border border-luxury-border/60 rounded-xl shadow-sm flex flex-col gap-5">
        <h4 className="text-xs font-serif tracking-[0.2em] text-luxury-black font-bold uppercase flex items-center gap-2 pb-3 border-b border-gray-100">
          <Search size={14} className="text-luxury-gold" />
          <span>II. DISCOVERY KEYWORDS</span>
        </h4>

        <div className="flex flex-col gap-5">
          <div>
            <label className="text-[10px] tracking-widest text-gray-400 uppercase font-bold block mb-1.5">Trending Searches (Comma separated)</label>
            <textarea
              value={formData.trendingSearches?.join(", ")}
              onChange={(e) => handleArrayChange("trendingSearches", e.target.value)}
              className="w-full border border-gray-200 px-3 py-2.5 text-xs focus:outline-none focus:border-luxury-gold bg-gray-50/50 rounded-xl sm:rounded-none h-24 resize-none"
            />
          </div>
          <div>
            <label className="text-[10px] tracking-widest text-gray-400 uppercase font-bold block mb-1.5">Popular Keywords (Comma separated)</label>
            <textarea
              value={formData.popularKeywords?.join(", ")}
              onChange={(e) => handleArrayChange("popularKeywords", e.target.value)}
              className="w-full border border-gray-200 px-3 py-2.5 text-xs focus:outline-none focus:border-luxury-gold bg-gray-50/50 rounded-xl sm:rounded-none h-24 resize-none"
            />
          </div>
          <div>
            <label className="text-[10px] tracking-widest text-gray-400 uppercase font-bold block mb-1.5">Search Suggestions (Comma separated)</label>
            <textarea
              value={formData.searchSuggestions?.join(", ")}
              onChange={(e) => handleArrayChange("searchSuggestions", e.target.value)}
              className="w-full border border-gray-200 px-3 py-2.5 text-xs focus:outline-none focus:border-luxury-gold bg-gray-50/50 rounded-xl sm:rounded-none h-24 resize-none"
            />
          </div>
        </div>
      </div>

      <CMSActionBar
        status={formData?.status || "published"}
        saving={saving}
        error={error}
        onSaveDraft={() => handleAction("draft")}
        onPublish={() => handleAction("published")}
        onUnpublish={() => handleAction("draft")}
        onDuplicate={() => {}}
        onRestore={() => {}}
        onDelete={() => {}}
      />
    </div>
  );
};
