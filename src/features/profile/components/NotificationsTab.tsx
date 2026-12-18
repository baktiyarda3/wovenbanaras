import React, { useState, useEffect } from "react";
import { useApp } from "../../../core/providers/AppContext";
import { userService } from "../../../core/services/userService";
import { Bell, ShieldCheck, Mail, Smartphone, RefreshCw } from "lucide-react";

export const NotificationsTab: React.FC = () => {
  const { user, addNotification } = useApp();

  const [orderUpdates, setOrderUpdates] = useState(true);
  const [offersPromotions, setOffersPromotions] = useState(true);
  const [wishlistAlerts, setWishlistAlerts] = useState(true);
  const [backInStockAlerts, setBackInStockAlerts] = useState(false);
  const [priceDropAlerts, setPriceDropAlerts] = useState(true);

  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Sync state from user object
  useEffect(() => {
    if (user?.notificationPreferences) {
      const prefs = user.notificationPreferences;
      setOrderUpdates(prefs.orderUpdates !== false);
      setOffersPromotions(prefs.offersPromotions !== false);
      setWishlistAlerts(prefs.wishlistAlerts !== false);
      setBackInStockAlerts(prefs.backInStockAlerts === true);
      setPriceDropAlerts(prefs.priceDropAlerts !== false);
    }
  }, [user]);

  const handleToggle = async (key: string, value: boolean) => {
    if (!user) return;
    
    // Optimistic UI state update
    switch (key) {
      case "orderUpdates": setOrderUpdates(value); break;
      case "offersPromotions": setOffersPromotions(value); break;
      case "wishlistAlerts": setWishlistAlerts(value); break;
      case "backInStockAlerts": setBackInStockAlerts(value); break;
      case "priceDropAlerts": setPriceDropAlerts(value); break;
    }

    setIsSaving(true);
    setSaveSuccess(false);

    try {
      const currentPrefs = user.notificationPreferences || {
        orderUpdates: true,
        offersPromotions: true,
        wishlistAlerts: true,
        backInStockAlerts: false,
        priceDropAlerts: true
      };

      const updatedPrefs = {
        ...currentPrefs,
        [key]: value
      };

      await userService.updateUserFields(user.uid, {
        notificationPreferences: updatedPrefs
      });

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2000);
    } catch (e) {
      console.error("Failed to update notification preferences:", e);
    } finally {
      setIsSaving(false);
    }
  };

  if (!user) return null;

  const prefList = [
    {
      id: "orderUpdates",
      title: "ORDER PRODUCTION & DISPATCH UPDATES",
      description: "Receive instant transactional notifications regarding handloom status, embroidery validation, and luxury courier dispatches.",
      value: orderUpdates,
      channel: "Email & SMS"
    },
    {
      id: "offersPromotions",
      title: "EXCLUSIVE OFFERS & ATELIER PROMOTIONS",
      description: "Be notified of private seasonal previews, handloom artisan launches, and bespoke weaving discount opportunities.",
      value: offersPromotions,
      channel: "Email Only"
    },
    {
      id: "wishlistAlerts",
      title: "WISHLIST & SELECTION REPLENISHMENTS",
      description: "Alerts when items saved in your Atelier basket or wishlist are reaching critically low inventory counts.",
      value: wishlistAlerts,
      channel: "Email Only"
    },
    {
      id: "backInStockAlerts",
      title: "BACK IN STOCK artisan RESTOCURATION",
      description: "Immediate notification the moment one of your highly anticipated hand-spun luxury weaves is restored to our stocks.",
      value: backInStockAlerts,
      channel: "Email & Push"
    },
    {
      id: "priceDropAlerts",
      title: "BESPOKE PRICE DROP notifications",
      description: "Alerts when a saree from your curated vault drops in price during private trunk show allocations.",
      value: priceDropAlerts,
      channel: "Push Only"
    }
  ];

  return (
    <div className="space-y-6 animate-fade-in font-sans">
      <div className="pb-4 border-b border-luxury-border/60 flex justify-between items-center">
        <div>
          <h3 className="text-xs font-serif tracking-[0.25em] text-luxury-black font-bold uppercase flex items-center gap-2">
            <span>NOTIFICATION MATRIX DISPATCH PREFERENCES</span>
          </h3>
          <p className="text-[10px] text-gray-400 mt-1">Fine-tune the frequency and delivery nodes for your luxury updates.</p>
        </div>
        <div className="flex items-center gap-2">
          {isSaving ? (
            <span className="flex items-center gap-1.5 text-[8px] font-bold text-luxury-gold uppercase tracking-widest">
              <RefreshCw size={10} className="animate-spin" />
              <span>SAVING IN REALTIME...</span>
            </span>
          ) : saveSuccess ? (
            <span className="text-[8px] font-bold text-green-600 uppercase tracking-widest">
              ✓ SECURELY SYNCED
            </span>
          ) : null}
        </div>
      </div>

      <div className="space-y-4">
        {prefList.map(pref => (
          <div
            key={pref.id}
            className="p-5 border border-luxury-border/50 hover:border-luxury-gold/30 rounded-xl bg-white flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 transition-all"
          >
            <div className="flex-1 space-y-1">
              <div className="flex items-center gap-2.5">
                <span className="text-[10px] font-bold tracking-widest text-luxury-black">{pref.title}</span>
                <span className="text-[7px] tracking-widest font-bold text-luxury-gold bg-luxury-cream/60 px-1.5 py-0.5 uppercase border border-luxury-gold/20 rounded">
                  {pref.channel}
                </span>
              </div>
              <p className="text-xs text-gray-400 leading-relaxed font-light">{pref.description}</p>
            </div>

            {/* Custom Modern Premium Toggle Switch */}
            <button
              type="button"
              onClick={() => handleToggle(pref.id, !pref.value)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                pref.value ? "bg-luxury-black" : "bg-gray-200"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                  pref.value ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        ))}
      </div>

      <div className="bg-luxury-cream/20 p-4 border border-luxury-border/60 rounded-xl flex items-start gap-3">
        <ShieldCheck size={16} className="text-luxury-gold shrink-0 mt-0.5" />
        <div className="text-[11px] text-gray-500 font-light leading-relaxed">
          <span className="font-bold text-luxury-black block uppercase text-[8px] tracking-widest mb-1">PRIVACY & COMMUNICATIONS COMPLIANCE</span>
          All promotional distributions strictly adhere to the Atelier Privacy Mandate. Transactional coordinates (such as weaving status or receipt deliveries) will be issued regardless of promotional subscription presets.
        </div>
      </div>
    </div>
  );
};
