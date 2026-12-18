import React, { useState, useEffect } from "react";
import { WishlistSettings, CompareSettings, RecentlyViewedSettings } from "../../types";
import { interactionService } from "../../core/services/interactionService";
import { useApp } from "../../core/providers/AppContext";
import { Save, Settings, Heart, BarChart2, History } from "lucide-react";

export const AdminInteractionSettingsView: React.FC = () => {
  const { addNotification } = useApp();
  
  const [wishlist, setWishlist] = useState<WishlistSettings>({ isEnabled: true, maxItems: 100 });
  const [compare, setCompare] = useState<CompareSettings>({ isEnabled: true, maxItems: 4 });
  const [recentlyViewed, setRecentlyViewed] = useState<RecentlyViewedSettings>({ isEnabled: true, maxItems: 20 });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    interactionService.getSettings().then(s => {
      setWishlist(s.wishlist);
      setCompare(s.compare);
      setRecentlyViewed(s.recentlyViewed);
      setIsLoading(false);
    });
  }, []);

  const handleSaveSettings = async () => {
    try {
      await interactionService.updateSettings({ wishlist, compare, recentlyViewed });
      addNotification("Settings Saved", "Interaction settings updated globally.", "system");
    } catch (e) {
      console.error(e);
      addNotification("Error", "Failed to save settings.", "system");
    }
  };

  if (isLoading) return <div className="p-8 text-center text-xs tracking-widest text-gray-500 uppercase">Loading Settings...</div>;

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 space-y-8 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-serif text-luxury-black mb-1">Customer Interactions</h1>
          <p className="text-xs tracking-widest text-gray-500 uppercase">Manage Wishlist, Compare & History settings</p>
        </div>
        <button 
          onClick={handleSaveSettings}
          className="bg-luxury-black text-white px-6 py-3 text-[10px] tracking-widest uppercase font-bold hover:bg-luxury-gold transition-colors flex items-center justify-center gap-2 w-full sm:w-auto"
        >
          <Save size={14} /> Save Configuration
        </button>
      </div>

      <div className="space-y-6">
        {/* Wishlist Settings */}
        <div className="bg-white p-6 border border-gray-100 shadow-sm space-y-6">
          <h2 className="text-[10px] font-bold tracking-widest uppercase text-luxury-black flex items-center gap-2 border-b border-gray-100 pb-3">
            <Heart size={14} /> Wishlist Settings
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-xs font-semibold text-gray-700 uppercase tracking-wider">Enable Wishlist Feature</span>
              <input 
                type="checkbox" 
                checked={wishlist.isEnabled}
                onChange={e => setWishlist({...wishlist, isEnabled: e.target.checked})}
                className="w-4 h-4 accent-luxury-gold"
              />
            </label>
            
            <div>
              <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2 block">Maximum Items</label>
              <input 
                type="number" 
                value={wishlist.maxItems}
                onChange={e => setWishlist({...wishlist, maxItems: parseInt(e.target.value) || 100})}
                className="w-full border border-gray-200 p-2 text-xs focus:border-luxury-gold outline-none"
              />
            </div>
          </div>
        </div>

        {/* Compare Settings */}
        <div className="bg-white p-6 border border-gray-100 shadow-sm space-y-6">
          <h2 className="text-[10px] font-bold tracking-widest uppercase text-luxury-black flex items-center gap-2 border-b border-gray-100 pb-3">
            <BarChart2 size={14} /> Compare Settings
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-xs font-semibold text-gray-700 uppercase tracking-wider">Enable Compare Feature</span>
              <input 
                type="checkbox" 
                checked={compare.isEnabled}
                onChange={e => setCompare({...compare, isEnabled: e.target.checked})}
                className="w-4 h-4 accent-luxury-gold"
              />
            </label>
            
            <div>
              <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2 block">Maximum Compare Items (Max 4)</label>
              <input 
                type="number" 
                max={4}
                min={2}
                value={compare.maxItems}
                onChange={e => setCompare({...compare, maxItems: Math.min(4, parseInt(e.target.value) || 4)})}
                className="w-full border border-gray-200 p-2 text-xs focus:border-luxury-gold outline-none"
              />
            </div>
          </div>
        </div>

        {/* Recently Viewed Settings */}
        <div className="bg-white p-6 border border-gray-100 shadow-sm space-y-6">
          <h2 className="text-[10px] font-bold tracking-widest uppercase text-luxury-black flex items-center gap-2 border-b border-gray-100 pb-3">
            <History size={14} /> Recently Viewed Settings
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-xs font-semibold text-gray-700 uppercase tracking-wider">Enable History</span>
              <input 
                type="checkbox" 
                checked={recentlyViewed.isEnabled}
                onChange={e => setRecentlyViewed({...recentlyViewed, isEnabled: e.target.checked})}
                className="w-4 h-4 accent-luxury-gold"
              />
            </label>
            
            <div>
              <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2 block">Maximum Items Kept</label>
              <input 
                type="number" 
                value={recentlyViewed.maxItems}
                onChange={e => setRecentlyViewed({...recentlyViewed, maxItems: parseInt(e.target.value) || 20})}
                className="w-full border border-gray-200 p-2 text-xs focus:border-luxury-gold outline-none"
              />
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
