import React, { useState, useEffect } from "react";
import { SearchSettings, TrendingSearch, PopularSearch, Synonym } from "../../types";
import { searchService } from "../../core/services/searchService";
import { useApp } from "../../core/providers/AppContext";
import { Save, Plus, Trash2, Search, TrendingUp, Settings, BarChart2 } from "lucide-react";
import { searchAPI } from "../../core/services/apiClient";

export const AdminSearchSettingsView: React.FC = () => {
  const { addNotification } = useApp();
  
  const [settings, setSettings] = useState<SearchSettings>({
    isEnabled: true,
    autocompleteEnabled: true,
    maxResults: 100,
    analyticsEnabled: true
  });
  
  const [trending, setTrending] = useState<TrendingSearch[]>([]);
  const [popular, setPopular] = useState<PopularSearch[]>([]);
  const [synonyms, setSynonyms] = useState<Synonym[]>([]);
  const [analyticsStats, setAnalyticsStats] = useState<any[]>([]);
  
  const [isLoading, setIsLoading] = useState(true);
  
  // Forms
  const [newTrending, setNewTrending] = useState("");
  const [newSynonymWord, setNewSynonymWord] = useState("");
  const [newSynonymsList, setNewSynonymsList] = useState("");

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [sets, trend, pop, syns, analyticsRes] = await Promise.all([
        searchService.getSettings(),
        searchService.getTrendingSearches(),
        searchService.getPopularSearches(),
        searchService.getSynonyms(),
        searchAPI.getAnalytics().catch(() => ({ recent: [], popular: [], trending: [] }))
      ]);
      setSettings(sets);
      setTrending(trend);
      setPopular(pop);
      setSynonyms(syns);
      
      const statsMap = new Map<string, number>();
      const recentList = Array.isArray(analyticsRes?.recent) ? analyticsRes.recent : [];
      recentList.forEach((item: any) => {
        const kw = item.query || item.keyword;
        if (!kw) return;
        statsMap.set(kw, (statsMap.get(kw) || 0) + 1);
      });
      const statsArr = Array.from(statsMap.entries())
        .map(([keyword, count]) => ({ keyword, count }))
        .sort((a, b) => b.count - a.count);
      setAnalyticsStats(statsArr);
    } catch (err) {
      console.error(err);
      addNotification("Error", "Failed to load search settings.", "system");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveSettings = async () => {
    try {
      await searchService.updateSettings(settings);
      addNotification("Settings Saved", "Search engine settings updated globally.", "system");
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddTrending = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTrending.trim()) return;
    
    // Prevent duplicate
    if (trending.some(t => t.keyword.toLowerCase() === newTrending.trim().toLowerCase())) {
      addNotification("Duplicate", "This keyword is already trending.", "system");
      return;
    }
    
    try {
      await searchService.saveTrendingSearch({
        id: "",
        keyword: newTrending.trim().toLowerCase(),
        score: 100
      });
      setNewTrending("");
      loadData();
    } catch (e) {
      console.error(e);
    }
  };
  
  const handleDeleteTrending = async (id: string) => {
    try {
      await searchService.deleteTrendingSearch(id);
      loadData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddSynonym = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSynonymWord.trim() || !newSynonymsList.trim()) return;
    
    try {
      const syns = newSynonymsList.split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
      await searchService.saveSynonym({
        id: "",
        word: newSynonymWord.trim().toLowerCase(),
        synonyms: syns
      });
      setNewSynonymWord("");
      setNewSynonymsList("");
      loadData();
    } catch (e) {
      console.error(e);
    }
  };
  
  const handleDeleteSynonym = async (id: string) => {
    try {
      await searchService.deleteSynonym(id);
      loadData();
    } catch (e) {
      console.error(e);
    }
  };

  if (isLoading) return <div className="p-8 text-center text-xs tracking-widest text-gray-500 uppercase">Loading Engine Configurations...</div>;

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-8 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-serif text-luxury-black mb-1">AI Search & Filters</h1>
          <p className="text-xs tracking-widest text-gray-500 uppercase">Manage global search engine parameters</p>
        </div>
        <button 
          onClick={handleSaveSettings}
          className="bg-luxury-black text-white px-6 py-3 text-[10px] tracking-widest uppercase font-bold hover:bg-luxury-gold transition-colors flex items-center justify-center gap-2 w-full sm:w-auto"
        >
          <Save size={14} /> Save Global Engine Settings
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Core Settings */}
        <div className="bg-white p-6 border border-gray-100 shadow-sm space-y-6">
          <h2 className="text-[10px] font-bold tracking-widest uppercase text-luxury-black flex items-center gap-2 border-b border-gray-100 pb-3">
            <Settings size={14} /> Engine Settings
          </h2>
          
          <div className="space-y-4">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-xs font-semibold text-gray-700 uppercase tracking-wider">Enable Global Search</span>
              <input 
                type="checkbox" 
                checked={settings.isEnabled}
                onChange={e => setSettings({...settings, isEnabled: e.target.checked})}
                className="w-4 h-4 accent-luxury-gold"
              />
            </label>
            
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-xs font-semibold text-gray-700 uppercase tracking-wider">Enable Autocomplete</span>
              <input 
                type="checkbox" 
                checked={settings.autocompleteEnabled}
                onChange={e => setSettings({...settings, autocompleteEnabled: e.target.checked})}
                className="w-4 h-4 accent-luxury-gold"
              />
            </label>
            
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-xs font-semibold text-gray-700 uppercase tracking-wider">Enable Search Analytics</span>
              <input 
                type="checkbox" 
                checked={settings.analyticsEnabled}
                onChange={e => setSettings({...settings, analyticsEnabled: e.target.checked})}
                className="w-4 h-4 accent-luxury-gold"
              />
            </label>
            
            <div>
              <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2 block">Maximum Search Results</label>
              <input 
                type="number" 
                value={settings.maxResults}
                onChange={e => setSettings({...settings, maxResults: parseInt(e.target.value) || 100})}
                className="w-full border border-gray-200 p-2 text-xs focus:border-luxury-gold outline-none"
              />
            </div>
          </div>
        </div>

        {/* Analytics Snapshot */}
        <div className="bg-white p-6 border border-gray-100 shadow-sm space-y-6">
          <h2 className="text-[10px] font-bold tracking-widest uppercase text-luxury-black flex items-center gap-2 border-b border-gray-100 pb-3">
            <BarChart2 size={14} /> Analytics Snapshot
          </h2>
          <div className="max-h-48 overflow-y-auto scrollbar-thin space-y-2">
            {analyticsStats.length === 0 ? (
              <p className="text-xs text-gray-400">No data available.</p>
            ) : (
              analyticsStats.slice(0, 10).map((a, i) => (
                <div key={i} className="flex justify-between items-center text-xs">
                  <span className="font-semibold">{a.keyword}</span>
                  <span className="bg-gray-100 px-2 py-1 rounded text-[10px]">{a.count} searches</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Trending Searches */}
        <div className="bg-white p-6 border border-gray-100 shadow-sm space-y-6">
          <h2 className="text-[10px] font-bold tracking-widest uppercase text-luxury-black flex items-center gap-2 border-b border-gray-100 pb-3">
            <TrendingUp size={14} /> Manage Trending Searches
          </h2>
          
          <form onSubmit={handleAddTrending} className="flex gap-2">
            <input 
              type="text" 
              value={newTrending}
              onChange={e => setNewTrending(e.target.value)}
              placeholder="E.g. Banarasi Silk"
              className="flex-1 border border-gray-200 p-2 text-xs focus:border-luxury-gold outline-none"
            />
            <button type="submit" className="bg-luxury-black text-white px-4 text-xs hover:bg-luxury-gold transition-colors">Add</button>
          </form>

          <div className="space-y-2 max-h-48 overflow-y-auto scrollbar-thin">
            {trending.map(t => (
              <div key={t.id} className="flex justify-between items-center border border-gray-100 p-2 group">
                <span className="text-xs font-semibold capitalize">{t.keyword}</span>
                <button onClick={() => handleDeleteTrending(t.id)} className="text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Synonyms Engine */}
        <div className="bg-white p-6 border border-gray-100 shadow-sm space-y-6">
          <h2 className="text-[10px] font-bold tracking-widest uppercase text-luxury-black flex items-center gap-2 border-b border-gray-100 pb-3">
            <Search size={14} /> Synonym Engine
          </h2>
          
          <form onSubmit={handleAddSynonym} className="flex flex-col gap-2">
            <input 
              type="text" 
              value={newSynonymWord}
              onChange={e => setNewSynonymWord(e.target.value)}
              placeholder="Base Word (e.g. saree)"
              className="border border-gray-200 p-2 text-xs focus:border-luxury-gold outline-none"
            />
            <input 
              type="text" 
              value={newSynonymsList}
              onChange={e => setNewSynonymsList(e.target.value)}
              placeholder="Synonyms (comma separated: sari, drape)"
              className="border border-gray-200 p-2 text-xs focus:border-luxury-gold outline-none"
            />
            <button type="submit" className="bg-luxury-black text-white py-2 text-xs hover:bg-luxury-gold transition-colors self-start px-4">Add Rule</button>
          </form>

          <div className="space-y-2 max-h-48 overflow-y-auto scrollbar-thin mt-4">
            {synonyms.map(s => (
              <div key={s.id} className="flex flex-col border border-gray-100 p-2 group relative">
                <span className="text-xs font-bold text-luxury-black">{s.word}</span>
                <span className="text-[10px] text-gray-500">{s.synonyms.join(", ")}</span>
                <button onClick={() => handleDeleteSynonym(s.id)} className="absolute right-2 top-2 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
