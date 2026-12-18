import React, { useState, useEffect } from "react";
import { Loader2, Save } from "lucide-react";
import { useSeo } from "../hooks/useSeo";
import { GlobalSeoSettings } from "../../../types";

export const GlobalSeoEditor: React.FC = () => {
  const { globalSeo, loading, error, saveGlobalSeo } = useSeo();
  const [formData, setFormData] = useState<GlobalSeoSettings | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    if (globalSeo) {
      setFormData(globalSeo);
    }
  }, [globalSeo]);

  const handleSave = async () => {
    if (!formData) return;
    try {
      setIsSaving(true);
      setActionError("");
      setSuccessMsg("");
      await saveGlobalSeo(formData);
      setSuccessMsg("Global SEO settings saved successfully.");
      setTimeout(() => setSuccessMsg(""), 3000);
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  if (loading || !formData) return <div className="p-8 text-center text-gray-500"><Loader2 className="animate-spin inline-block mr-2" /> Loading...</div>;

  return (
    <div className="bg-white p-6 shadow-sm border border-gray-100">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-luxury-black font-serif">Global SEO Settings</h2>
        <p className="text-sm text-gray-500">Site-wide metadata and defaults.</p>
      </div>

      {(error || actionError) && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm border border-red-200">
          {error || actionError}
        </div>
      )}
      {successMsg && (
        <div className="mb-4 p-3 bg-green-50 text-green-700 text-sm border border-green-200">
          {successMsg}
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Website Title</label>
          <input
            type="text"
            value={formData.siteTitle}
            onChange={e => setFormData({ ...formData, siteTitle: e.target.value })}
            className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Meta Description</label>
          <textarea
            value={formData.metaDescription}
            onChange={e => setFormData({ ...formData, metaDescription: e.target.value })}
            className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
            rows={3}
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Meta Keywords</label>
          <input
            type="text"
            value={formData.keywords}
            onChange={e => setFormData({ ...formData, keywords: e.target.value })}
            className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
            placeholder="saree, luxury, silk (comma separated)"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Canonical URL (Base)</label>
          <input
            type="text"
            value={formData.canonicalUrl}
            onChange={e => setFormData({ ...formData, canonicalUrl: e.target.value })}
            className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
            placeholder="https://yourdomain.com"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Author Name</label>
            <input
              type="text"
              value={formData.authorName}
              onChange={e => setFormData({ ...formData, authorName: e.target.value })}
              className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Theme Color</label>
            <input
              type="text"
              value={formData.themeColor}
              onChange={e => setFormData({ ...formData, themeColor: e.target.value })}
              className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
              placeholder="#000000"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex items-center gap-2 cursor-pointer mt-2">
            <input
              type="checkbox"
              checked={formData.robotsIndex}
              onChange={e => setFormData({ ...formData, robotsIndex: e.target.checked })}
              className="accent-luxury-gold"
            />
            <span className="text-sm font-bold text-luxury-black">Index (Allow Search Engines)</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer mt-2">
            <input
              type="checkbox"
              checked={formData.robotsFollow}
              onChange={e => setFormData({ ...formData, robotsFollow: e.target.checked })}
              className="accent-luxury-gold"
            />
            <span className="text-sm font-bold text-luxury-black">Follow Links</span>
          </label>
        </div>

        <div className="pt-4 mt-4 border-t border-gray-100">
          <h3 className="text-lg font-bold font-serif mb-4">Open Graph & Social Images</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">OG Image URL</label>
              <input
                type="text"
                value={formData.ogImage}
                onChange={e => setFormData({ ...formData, ogImage: e.target.value })}
                className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
                placeholder="https://..."
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Twitter Image URL</label>
              <input
                type="text"
                value={formData.twitterImage}
                onChange={e => setFormData({ ...formData, twitterImage: e.target.value })}
                className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
                placeholder="https://..."
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Favicon URL</label>
              <input
                type="text"
                value={formData.favicon}
                onChange={e => setFormData({ ...formData, favicon: e.target.value })}
                className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
                placeholder="https://..."
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Apple Touch Icon URL</label>
              <input
                type="text"
                value={formData.appleTouchIcon}
                onChange={e => setFormData({ ...formData, appleTouchIcon: e.target.value })}
                className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
                placeholder="https://..."
              />
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-gray-100">
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center justify-center gap-2 bg-luxury-black text-white px-6 py-3 hover:bg-opacity-90 transition-all font-bold tracking-widest uppercase disabled:opacity-50"
          >
            {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            Save Global SEO
          </button>
        </div>
      </div>
    </div>
  );
};
