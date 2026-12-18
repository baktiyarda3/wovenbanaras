import React, { useState, useEffect } from "react";
import { Loader2, Save, Edit2 } from "lucide-react";
import { useSeo } from "../hooks/useSeo";
import { ProductSeo, SareeProduct as Product } from "../../../types";
import { productAPI } from "../../../core/services/apiClient";

export const ProductSeoEditor: React.FC = () => {
  const { productSeo, loading, error, saveProductSeo } = useSeo();
  const [products, setProducts] = useState<Product[]>([]);
  const [fetchingProducts, setFetchingProducts] = useState(true);
  
  const [editingItem, setEditingItem] = useState<ProductSeo | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await productAPI.list({ limit: 500 });
        const list = Array.isArray(res?.products) ? res.products : Array.isArray(res) ? res : [];
        setProducts(list as Product[]);
      } catch (err) {
        console.error(err);
      } finally {
        setFetchingProducts(false);
      }
    };
    fetchProducts();
  }, []);

  const handleEdit = (product: Product) => {
    const existing = productSeo.find(p => p.id === product.id);
    if (existing) {
      setEditingItem(existing);
    } else {
      setEditingItem({
        id: product.id,
        seoTitle: "",
        seoDescription: "",
        keywords: "",
        canonicalUrl: "",
        ogImage: "",
        twitterImage: "",
        customSlug: ""
      });
    }
  };

  const handleSave = async () => {
    if (!editingItem) return;
    try {
      setIsSaving(true);
      setActionError("");
      await saveProductSeo(editingItem);
      setEditingItem(null);
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  if (loading || fetchingProducts) return <div className="p-8 text-center text-gray-500"><Loader2 className="animate-spin inline-block mr-2" /> Loading Products...</div>;

  return (
    <div className="bg-white p-6 shadow-sm border border-gray-100">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-luxury-black font-serif">Product SEO</h2>
        <p className="text-sm text-gray-500">Configure SEO overrides and custom slugs for products.</p>
      </div>

      {(error || actionError) && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm border border-red-200">
          {error || actionError}
        </div>
      )}

      {editingItem ? (
        <div className="border border-gray-200 p-6 bg-gray-50">
          <h3 className="font-bold text-lg mb-4">Edit Product SEO</h3>
          <p className="text-sm text-gray-500 mb-4">Product: {products.find(p => p.id === editingItem.id)?.name}</p>
          
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Custom Slug</label>
              <input
                type="text"
                value={editingItem.customSlug || ""}
                onChange={e => setEditingItem({ ...editingItem, customSlug: e.target.value })}
                className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
                placeholder="e.g. elegant-silk-saree"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">SEO Title</label>
              <input
                type="text"
                value={editingItem.seoTitle || ""}
                onChange={e => setEditingItem({ ...editingItem, seoTitle: e.target.value })}
                className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">SEO Description</label>
              <textarea
                value={editingItem.seoDescription || ""}
                onChange={e => setEditingItem({ ...editingItem, seoDescription: e.target.value })}
                className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
                rows={3}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Keywords</label>
              <input
                type="text"
                value={editingItem.keywords || ""}
                onChange={e => setEditingItem({ ...editingItem, keywords: e.target.value })}
                className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Canonical URL Override</label>
              <input
                type="text"
                value={editingItem.canonicalUrl || ""}
                onChange={e => setEditingItem({ ...editingItem, canonicalUrl: e.target.value })}
                className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">OG Image</label>
                <input
                  type="text"
                  value={editingItem.ogImage || ""}
                  onChange={e => setEditingItem({ ...editingItem, ogImage: e.target.value })}
                  className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Twitter Image</label>
                <input
                  type="text"
                  value={editingItem.twitterImage || ""}
                  onChange={e => setEditingItem({ ...editingItem, twitterImage: e.target.value })}
                  className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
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
              Save Product SEO
            </button>
            <button
              onClick={() => setEditingItem(null)}
              className="px-6 py-2 font-bold text-gray-500 hover:text-luxury-black transition-all uppercase tracking-widest"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-600">
            <thead className="text-xs text-gray-500 uppercase tracking-wider bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3">Product Name</th>
                <th className="px-4 py-3">Custom Slug</th>
                <th className="px-4 py-3">SEO Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {products.length === 0 ? (
                <tr><td colSpan={4} className="p-8 text-center text-gray-400">No products found.</td></tr>
              ) : (
                products.map(p => {
                  const seo = productSeo.find(s => s.id === p.id);
                  return (
                    <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 font-bold text-luxury-black">{p.name}</td>
                      <td className="px-4 py-3 font-mono text-xs">{seo?.customSlug || "Auto"}</td>
                      <td className="px-4 py-3">
                        {seo?.seoTitle || seo?.seoDescription ? (
                          <span className="text-green-600 text-xs font-bold">Configured</span>
                        ) : (
                          <span className="text-gray-400 text-xs">Default</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button onClick={() => handleEdit(p)} className="p-1.5 text-gray-400 hover:text-luxury-gold transition-colors" title="Edit SEO">
                          <Edit2 size={16} />
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
