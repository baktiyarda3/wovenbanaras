import React, { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { useSeo } from "../hooks/useSeo";
import { productAPI } from "../../../core/services/apiClient";

interface EntitySlug {
  id: string;
  name: string;
  type: "Product" | "Category";
  slug: string;
}

export const UrlSlugManager: React.FC = () => {
  const { productSeo, categorySeo } = useSeo();
  const [items, setItems] = useState<EntitySlug[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEntities = async () => {
      try {
        const [pRes, cRes] = await Promise.all([
          productAPI.list({ limit: 500 }),
          productAPI.getCategories(),
        ]);
        const productList = Array.isArray(pRes?.products) ? pRes.products : Array.isArray(pRes) ? pRes : [];
        const categoryList = Array.isArray(cRes) ? cRes : [];

        const products = productList.map((d: any) => {
          const seo = productSeo.find(s => s.id === d.id);
          return { id: d.id, name: d.name, type: "Product" as const, slug: seo?.customSlug || d.slug || "" };
        });

        const categories = categoryList.map((d: any) => {
          const seo = categorySeo.find(s => s.id === d.id);
          return { id: d.id, name: d.name, type: "Category" as const, slug: seo?.slug || d.slug || "" };
        });

        setItems([...products, ...categories]);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchEntities();
  }, [productSeo, categorySeo]);

  if (loading) return <div className="p-8 text-center text-gray-500"><Loader2 className="animate-spin inline-block mr-2" /> Loading Slugs...</div>;

  return (
    <div className="bg-white p-6 shadow-sm border border-gray-100">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-luxury-black font-serif">URL Slugs</h2>
        <p className="text-sm text-gray-500">Overview of custom URL slugs defined across the store.</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-gray-600">
          <thead className="text-xs text-gray-500 uppercase tracking-wider bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Custom Slug</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {items.length === 0 ? (
              <tr><td colSpan={3} className="p-8 text-center text-gray-400">No data found.</td></tr>
            ) : (
              items.map((item, i) => (
                <tr key={i} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <span className="px-2 py-1 text-[10px] font-bold rounded uppercase tracking-wider bg-gray-100 text-gray-600">
                      {item.type}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-bold text-luxury-black">{item.name}</td>
                  <td className="px-4 py-3 font-mono text-xs">
                    {item.slug ? <span className="text-luxury-gold">{item.slug}</span> : <span className="text-gray-300">Auto-generated</span>}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
