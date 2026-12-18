import React, { useState } from "react";
import { Loader2, Save, Plus, Edit2, Trash2 } from "lucide-react";
import { useSeo } from "../hooks/useSeo";
import { PageSeo } from "../../../types";

const AVAILABLE_PAGES = [
  { id: "home", name: "Home" },
  { id: "collections", name: "Collections" },
  { id: "categories", name: "Categories" },
  { id: "products", name: "Products" },
  { id: "about", name: "About" },
  { id: "contact", name: "Contact" },
  { id: "privacy-policy", name: "Privacy Policy" },
  { id: "terms", name: "Terms & Conditions" },
  { id: "shipping", name: "Shipping Policy" },
  { id: "returns", name: "Return Policy" },
  { id: "faq", name: "FAQ" }
];

export const PageSeoEditor: React.FC = () => {
  const { pageSeo, loading, error, savePageSeo, deletePageSeo } = useSeo();
  const [editingPage, setEditingPage] = useState<PageSeo | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [actionError, setActionError] = useState("");

  const handleEdit = (pageId: string, pageName: string) => {
    const existing = pageSeo.find(p => p.id === pageId);
    if (existing) {
      setEditingPage(existing);
    } else {
      setEditingPage({
        id: pageId,
        pageName,
        metaTitle: "",
        metaDescription: "",
        keywords: "",
        canonicalUrl: "",
        ogTitle: "",
        ogDescription: "",
        ogImage: "",
        twitterTitle: "",
        twitterDescription: "",
        twitterImage: ""
      });
    }
  };

  const handleCreateCustom = () => {
    setEditingPage({
      id: "custom_" + Date.now(),
      pageName: "Custom Page",
      metaTitle: "",
      metaDescription: "",
      keywords: "",
      canonicalUrl: "",
      ogTitle: "",
      ogDescription: "",
      ogImage: "",
      twitterTitle: "",
      twitterDescription: "",
      twitterImage: ""
    });
  };

  const handleSave = async () => {
    if (!editingPage) return;
    try {
      setIsSaving(true);
      setActionError("");
      await savePageSeo(editingPage);
      setEditingPage(null);
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if(!id.startsWith('custom_')) return;
    if(window.confirm("Delete this custom page SEO?")) {
      await deletePageSeo(id);
    }
  }

  if (loading) return <div className="p-8 text-center text-gray-500"><Loader2 className="animate-spin inline-block mr-2" /> Loading...</div>;

  return (
    <div className="bg-white p-6 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-luxury-black font-serif">Page SEO</h2>
          <p className="text-sm text-gray-500">Configure independent SEO for static pages.</p>
        </div>
        <button
          onClick={handleCreateCustom}
          className="flex items-center gap-2 bg-luxury-black text-white px-4 py-2 hover:bg-opacity-90 transition-all text-sm font-bold tracking-wider uppercase"
        >
          <Plus size={16} /> Custom Page
        </button>
      </div>

      {(error || actionError) && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm border border-red-200">
          {error || actionError}
        </div>
      )}

      {editingPage ? (
        <div className="border border-gray-200 p-6 bg-gray-50">
          <h3 className="font-bold text-lg mb-4">Edit SEO: {editingPage.pageName}</h3>
          <div className="grid grid-cols-1 gap-4">
            {editingPage.id.startsWith("custom_") && (
               <div>
                 <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Page Name / ID</label>
                 <input
                   type="text"
                   value={editingPage.pageName}
                   onChange={e => setEditingPage({ ...editingPage, pageName: e.target.value })}
                   className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
                 />
               </div>
            )}
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Meta Title</label>
              <input
                type="text"
                value={editingPage.metaTitle}
                onChange={e => setEditingPage({ ...editingPage, metaTitle: e.target.value })}
                className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Meta Description</label>
              <textarea
                value={editingPage.metaDescription}
                onChange={e => setEditingPage({ ...editingPage, metaDescription: e.target.value })}
                className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
                rows={3}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Keywords</label>
              <input
                type="text"
                value={editingPage.keywords}
                onChange={e => setEditingPage({ ...editingPage, keywords: e.target.value })}
                className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Canonical URL Override</label>
              <input
                type="text"
                value={editingPage.canonicalUrl}
                onChange={e => setEditingPage({ ...editingPage, canonicalUrl: e.target.value })}
                className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
              />
            </div>
            
            <h4 className="font-bold text-sm uppercase mt-4 mb-2 text-gray-500">Open Graph</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">OG Title</label>
                <input
                  type="text"
                  value={editingPage.ogTitle}
                  onChange={e => setEditingPage({ ...editingPage, ogTitle: e.target.value })}
                  className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">OG Image</label>
                <input
                  type="text"
                  value={editingPage.ogImage}
                  onChange={e => setEditingPage({ ...editingPage, ogImage: e.target.value })}
                  className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">OG Description</label>
                <textarea
                  value={editingPage.ogDescription}
                  onChange={e => setEditingPage({ ...editingPage, ogDescription: e.target.value })}
                  className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
                  rows={2}
                />
              </div>
            </div>

            <h4 className="font-bold text-sm uppercase mt-4 mb-2 text-gray-500">Twitter Card</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Twitter Title</label>
                <input
                  type="text"
                  value={editingPage.twitterTitle}
                  onChange={e => setEditingPage({ ...editingPage, twitterTitle: e.target.value })}
                  className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Twitter Image</label>
                <input
                  type="text"
                  value={editingPage.twitterImage}
                  onChange={e => setEditingPage({ ...editingPage, twitterImage: e.target.value })}
                  className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Twitter Description</label>
                <textarea
                  value={editingPage.twitterDescription}
                  onChange={e => setEditingPage({ ...editingPage, twitterDescription: e.target.value })}
                  className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
                  rows={2}
                />
              </div>
            </div>

          </div>
          <div className="flex gap-4 mt-6">
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center justify-center gap-2 bg-luxury-black text-white px-6 py-2 hover:bg-opacity-90 transition-all font-bold tracking-widest uppercase disabled:opacity-50"
            >
              {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              Save Page SEO
            </button>
            <button
              onClick={() => setEditingPage(null)}
              className="px-6 py-2 font-bold text-gray-500 hover:text-luxury-black transition-all uppercase tracking-widest"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {[...AVAILABLE_PAGES, ...pageSeo.filter(p => p.id.startsWith("custom_"))].map(page => {
            const data = pageSeo.find(p => p.id === page.id);
            const isCustom = page.id.startsWith("custom_");
            const name = isCustom ? (page as any).pageName : (page as any).name;
            return (
              <div key={page.id} className="border border-gray-200 p-4 rounded bg-gray-50 flex flex-col justify-between">
                <div>
                  <h3 className="font-bold text-luxury-black">{name}</h3>
                  <p className="text-xs text-gray-500 mt-1">
                    {data?.metaTitle ? "Configured" : "Using defaults"}
                  </p>
                </div>
                <div className="flex justify-end gap-2 mt-4">
                  <button onClick={() => handleEdit(page.id, name)} className="text-luxury-gold hover:underline text-xs font-bold uppercase tracking-wider">
                    Edit SEO
                  </button>
                  {isCustom && (
                    <button onClick={() => handleDelete(page.id)} className="text-red-500 hover:underline text-xs font-bold uppercase tracking-wider">
                      Delete
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
