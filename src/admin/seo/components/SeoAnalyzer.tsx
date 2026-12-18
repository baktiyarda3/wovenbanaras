import React, { useState } from "react";
import { Loader2, PlayCircle, CheckCircle, XCircle } from "lucide-react";
import { useSeo } from "../hooks/useSeo";

export const SeoAnalyzer: React.FC = () => {
  const { globalSeo, pageSeo, productSeo } = useSeo();
  const [analyzing, setAnalyzing] = useState(false);
  const [results, setResults] = useState<{ type: string, message: string, pass: boolean }[] | null>(null);

  const handleAnalyze = () => {
    setAnalyzing(true);
    setResults(null);
    
    setTimeout(() => {
      const res = [];
      
      // Global
      if(globalSeo?.siteTitle) {
        res.push({ type: "Global", message: "Site Title is set.", pass: true });
      } else {
        res.push({ type: "Global", message: "Site Title is missing.", pass: false });
      }

      if(globalSeo?.metaDescription) {
        res.push({ type: "Global", message: "Global Meta Description is set.", pass: true });
      } else {
        res.push({ type: "Global", message: "Global Meta Description is missing.", pass: false });
      }

      // Pages
      const homePage = pageSeo.find(p => p.id === "home");
      if(homePage?.metaTitle && homePage?.metaDescription) {
        res.push({ type: "Page: Home", message: "Home page SEO is configured.", pass: true });
      } else {
        res.push({ type: "Page: Home", message: "Home page missing Meta Title or Description.", pass: false });
      }

      const passCount = res.filter(r => r.pass).length;
      res.push({ type: "Summary", message: `SEO Score: ${Math.round((passCount / res.length) * 100)}/100`, pass: passCount === res.length });

      setResults(res);
      setAnalyzing(false);
    }, 1500);
  };

  return (
    <div className="bg-white p-6 shadow-sm border border-gray-100">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-luxury-black font-serif">SEO Analyzer</h2>
        <p className="text-sm text-gray-500">Run a quick check for missing SEO configuration.</p>
      </div>

      <div className="mb-6">
        <button
          onClick={handleAnalyze}
          disabled={analyzing}
          className="flex items-center justify-center gap-2 bg-luxury-black text-white px-6 py-2 hover:bg-opacity-90 transition-all font-bold tracking-widest uppercase disabled:opacity-50 text-xs"
        >
          {analyzing ? <Loader2 size={14} className="animate-spin" /> : <PlayCircle size={14} />}
          Run Analysis
        </button>
      </div>

      {results && (
        <div className="space-y-3 border-t border-gray-100 pt-6">
          {results.map((r, i) => (
            <div key={i} className={`p-4 border flex items-start gap-3 rounded ${r.pass ? "bg-green-50 border-green-100" : "bg-red-50 border-red-100"}`}>
              {r.pass ? <CheckCircle size={18} className="text-green-600 mt-0.5 shrink-0" /> : <XCircle size={18} className="text-red-600 mt-0.5 shrink-0" />}
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 block mb-1">{r.type}</span>
                <p className={`text-sm ${r.pass ? "text-green-800" : "text-red-800"}`}>{r.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
