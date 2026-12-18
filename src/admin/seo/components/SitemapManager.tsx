import React, { useState } from "react";
import { Loader2, RefreshCw, Download, FileCode } from "lucide-react";
import { useSeo } from "../hooks/useSeo";
import { useApp } from "../../../core/providers/AppContext";

export const SitemapManager: React.FC = () => {
  const { globalSeo, saveGlobalSeo } = useSeo();
  const { products } = useApp();
  const [isGenerating, setIsGenerating] = useState(false);
  const [msg, setMsg] = useState("");

  const handleRegenerate = async () => {
    if (!globalSeo) return;
    setIsGenerating(true);
    setMsg("");
    
    try {
      const baseUrl = globalSeo.canonicalUrl || window.location.origin;
      const today = new Date().toISOString().split('T')[0];
      
      let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
      xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;
      
      // 1. Home
      xml += `  <url>\n    <loc>${baseUrl}/</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>\n`;
      
      // 2. Static Pages
      const staticPages = ['/categories', '/login', '/register', '/search'];
      staticPages.forEach(path => {
        xml += `  <url>\n    <loc>${baseUrl}${path}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.5</priority>\n  </url>\n`;
      });
      
      // 3. Categories (extracted from products)
      const categories = Array.from(new Set(products.map(p => p.category))).filter((cat): cat is string => !!cat);
      categories.forEach(cat => {
        const slug = (cat as string).toLowerCase().replace(/\s+/g, '-');
        xml += `  <url>\n    <loc>${baseUrl}/categories?filter=${encodeURIComponent(cat as string)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>\n`;
      });
      
      // 4. Products
      products.forEach(product => {
        if (!product.isDisabled) {
          xml += `  <url>\n    <loc>${baseUrl}/product-details?id=${product.id}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.9</priority>\n  </url>\n`;
        }
      });
      
      xml += `</urlset>`;
      
      await saveGlobalSeo({ ...globalSeo, sitemapXml: xml });
      setMsg("Sitemap regenerated successfully with live catalog data.");
    } catch (err: any) {
      setMsg("Error: " + err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const sitemapData = globalSeo?.sitemapXml || "<!-- No sitemap generated yet -->";

  return (
    <div className="bg-white p-6 shadow-sm border border-gray-100">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-luxury-black font-serif">Sitemap.xml</h2>
        <p className="text-sm text-gray-500">Manage and regenerate your XML sitemap for search engines.</p>
      </div>

      {msg && (
        <div className={`mb-4 p-3 text-sm border ${msg.includes("Error") ? "bg-red-50 text-red-700 border-red-200" : "bg-green-50 text-green-700 border-green-200"}`}>
          {msg}
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <button
          onClick={handleRegenerate}
          disabled={isGenerating}
          className="flex items-center justify-center gap-2 bg-luxury-black text-white px-6 py-2 hover:bg-opacity-90 transition-all font-bold tracking-widest uppercase disabled:opacity-50 text-xs"
        >
          {isGenerating ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
          Regenerate Sitemap
        </button>
        <button
          onClick={() => {
            const blob = new Blob([sitemapData], { type: "text/xml" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "sitemap.xml";
            a.click();
          }}
          className="flex items-center justify-center gap-2 border border-gray-300 text-luxury-black px-6 py-2 hover:bg-gray-50 transition-all font-bold tracking-widest uppercase text-xs"
        >
          <Download size={14} /> Download XML
        </button>
      </div>

      <div className="border border-gray-200 rounded-lg overflow-hidden bg-gray-50">
        <div className="bg-gray-100 p-2 border-b border-gray-200 flex items-center gap-2 text-xs font-mono text-gray-500">
          <FileCode size={14} /> sitemap.xml
        </div>
        <pre className="p-4 text-xs font-mono text-gray-700 overflow-x-auto whitespace-pre-wrap max-h-96">
          {sitemapData}
        </pre>
      </div>
    </div>
  );
};
