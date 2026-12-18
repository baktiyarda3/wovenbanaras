import React, { useState, useEffect } from "react";
import { Loader2, Save } from "lucide-react";
import { useSeo } from "../hooks/useSeo";

export const RobotsEditor: React.FC = () => {
  const { globalSeo, saveGlobalSeo } = useSeo();
  const [robotsTxt, setRobotsTxt] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (globalSeo) {
      setRobotsTxt(globalSeo.robotsTxt || "User-agent: *\nAllow: /");
    }
  }, [globalSeo]);

  const handleSave = async () => {
    if (!globalSeo) return;
    setIsSaving(true);
    setMsg("");
    try {
      await saveGlobalSeo({ ...globalSeo, robotsTxt });
      setMsg("robots.txt saved successfully.");
      setTimeout(() => setMsg(""), 3000);
    } catch (err: any) {
      setMsg("Error: " + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white p-6 shadow-sm border border-gray-100">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-luxury-black font-serif">Robots.txt</h2>
        <p className="text-sm text-gray-500">Edit your site's robots.txt file to guide search engine crawlers.</p>
      </div>

      {msg && (
        <div className={`mb-4 p-3 text-sm border ${msg.includes("Error") ? "bg-red-50 text-red-700 border-red-200" : "bg-green-50 text-green-700 border-green-200"}`}>
          {msg}
        </div>
      )}

      <div className="mb-4">
        <textarea
          value={robotsTxt}
          onChange={e => setRobotsTxt(e.target.value)}
          rows={12}
          className="w-full font-mono text-sm border border-gray-300 p-4 focus:outline-none focus:border-luxury-gold bg-gray-50"
          placeholder="User-agent: *\nAllow: /"
        />
      </div>

      <button
        onClick={handleSave}
        disabled={isSaving}
        className="flex items-center justify-center gap-2 bg-luxury-black text-white px-6 py-2 hover:bg-opacity-90 transition-all font-bold tracking-widest uppercase disabled:opacity-50 text-xs"
      >
        {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
        Save Robots.txt
      </button>
    </div>
  );
};
