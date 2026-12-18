import React, { useState, useEffect } from "react";
import { Save, AlertCircle, Clock, Zap, RefreshCw, Power, ShieldCheck, Smartphone } from "lucide-react";
import { motion } from "motion/react";
import { useApp } from "../../../core/providers/AppContext";
import { AutomationSettings } from "../../../types";

export const AutomationSettingsView: React.FC = () => {
  const { notificationSettings, saveNotificationSettings } = useApp();
  const [localSettings, setLocalSettings] = useState<any | null>(null);

  useEffect(() => {
    if (notificationSettings) {
      setLocalSettings(notificationSettings);
    }
  }, [notificationSettings]);

  const handleSave = async () => {
    if (localSettings) {
      await saveNotificationSettings(localSettings);
    }
  };

  if (!localSettings) return null;

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-xl font-serif tracking-[0.2em] uppercase text-luxury-black">Automation & Push Settings</h1>
          <p className="text-[10px] text-gray-500 tracking-widest uppercase mt-1">Configure Global Notification Workflows and FCM</p>
        </div>
        <button
          onClick={handleSave}
          className="flex items-center gap-2 bg-luxury-black text-white px-8 py-3 text-[10px] font-bold tracking-[0.2em] uppercase hover:bg-luxury-gold hover:text-luxury-black transition-all shadow-xl"
        >
          <Save size={14} />
          <span>Save Configuration</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Global Control */}
        <section className="bg-white p-8 border border-gray-100 space-y-6 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <Power className="text-luxury-gold" size={18} />
            <h2 className="text-xs font-bold tracking-widest uppercase text-luxury-black">Master Channel Controls</h2>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-luxury-gray-light rounded border border-gray-100">
              <span className="text-[10px] font-bold tracking-widest uppercase">Global Master Switch</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  className="sr-only peer" 
                  checked={localSettings.globalEnabled}
                  onChange={(e) => setLocalSettings({ ...localSettings, globalEnabled: e.target.checked })}
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-luxury-gold"></div>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { key: 'emailEnabled', label: 'Email' },
                { key: 'smsEnabled', label: 'SMS' },
                { key: 'whatsappEnabled', label: 'WhatsApp' },
                { key: 'pushEnabled', label: 'Push (FCM)' }
              ].map(ch => (
                <div key={ch.key} className="flex items-center justify-between p-3 bg-white border border-gray-100 rounded">
                  <span className="text-[9px] font-bold tracking-widest uppercase text-gray-500">{ch.label}</span>
                  <input 
                    type="checkbox" 
                    className="accent-luxury-gold" 
                    checked={(localSettings as any)[ch.key]}
                    onChange={(e) => setLocalSettings({ ...localSettings, [ch.key]: e.target.checked })}
                  />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Firebase Cloud Messaging */}
        <section className="bg-white p-8 border border-gray-100 space-y-6 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <Smartphone className="text-luxury-gold" size={18} />
            <h2 className="text-xs font-bold tracking-widest uppercase text-luxury-black">Cloud Messaging (FCM)</h2>
          </div>
          <p className="text-[11px] text-gray-500 leading-relaxed uppercase tracking-wider">
            Enable production-ready Firebase Cloud Messaging for Android and Web clients.
          </p>
          <div className="flex items-center justify-between p-4 bg-luxury-gray-light rounded border border-gray-100">
            <span className="text-[10px] font-bold tracking-widest uppercase">FCM Infrastructure</span>
            <label className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                className="sr-only peer" 
                checked={localSettings.fcmEnabled}
                onChange={(e) => setLocalSettings({ ...localSettings, fcmEnabled: e.target.checked })}
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-luxury-gold"></div>
            </label>
          </div>
        </section>

        {/* Sending Mode */}
        <section className="bg-white p-8 border border-gray-100 space-y-6 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <Zap className="text-luxury-gold" size={18} />
            <h2 className="text-xs font-bold tracking-widest uppercase text-luxury-black">Dispatch Priority</h2>
          </div>
          <div className="space-y-3">
            <button
              onClick={() => setLocalSettings({ ...localSettings, instantSending: true })}
              className={`w-full p-4 flex items-center justify-between border ${localSettings.instantSending ? "border-luxury-gold bg-luxury-gold/5" : "border-gray-100 hover:border-gray-300"} transition-all`}
            >
              <div className="text-left">
                <p className="text-[10px] font-bold tracking-widest uppercase mb-0.5">Instant Dispatch</p>
                <p className="text-[9px] text-gray-400 uppercase">Dispatched immediately upon trigger</p>
              </div>
              {localSettings.instantSending && <ShieldCheck size={16} className="text-luxury-gold" />}
            </button>
            <button
              onClick={() => setLocalSettings({ ...localSettings, instantSending: false })}
              className={`w-full p-4 flex items-center justify-between border ${!localSettings.instantSending ? "border-luxury-gold bg-luxury-gold/5" : "border-gray-100 hover:border-gray-300"} transition-all`}
            >
              <div className="text-left">
                <p className="text-[10px] font-bold tracking-widest uppercase mb-0.5">Queued Priority</p>
                <p className="text-[9px] text-gray-400 uppercase">Managed via execution cron queue</p>
              </div>
              {!localSettings.instantSending && <ShieldCheck size={16} className="text-luxury-gold" />}
            </button>
          </div>
        </section>

        {/* Retry Logic */}
        <section className="bg-white p-8 border border-gray-100 space-y-6 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <RefreshCw className="text-luxury-gold" size={18} />
            <h2 className="text-xs font-bold tracking-widest uppercase text-luxury-black">Retry & Queue Logic</h2>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold tracking-widest uppercase text-gray-500">Auto-Retry Failures</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  className="sr-only peer" 
                  checked={localSettings.retryFailed}
                  onChange={(e) => setLocalSettings({ ...localSettings, retryFailed: e.target.checked })}
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-luxury-gold"></div>
              </label>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[9px] font-bold tracking-widest text-gray-400 uppercase">Max Retries</label>
                <input
                  type="number"
                  value={localSettings.maxRetries}
                  onChange={(e) => setLocalSettings({ ...localSettings, maxRetries: parseInt(e.target.value) })}
                  className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[11px] focus:ring-1 focus:ring-luxury-gold outline-none font-bold"
                  min="0"
                  max="10"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[9px] font-bold tracking-widest text-gray-400 uppercase">Delay (Mins)</label>
                <input
                  type="number"
                  value={localSettings.delayMinutes}
                  onChange={(e) => setLocalSettings({ ...localSettings, delayMinutes: parseInt(e.target.value) })}
                  className="w-full px-4 py-2.5 bg-luxury-gray-light border-none text-[11px] focus:ring-1 focus:ring-luxury-gold outline-none font-bold"
                  min="0"
                  max="1440"
                />
              </div>
            </div>
          </div>
        </section>
      </div>

      <div className="flex items-center gap-3 p-4 bg-luxury-gold/5 border border-luxury-gold/20 text-luxury-gold">
        <AlertCircle size={16} className="shrink-0" />
        <p className="text-[10px] font-bold leading-relaxed uppercase tracking-widest">
          Changes to automation settings are propagated in real-time across the Woven Banaras ecosystem.
        </p>
      </div>
    </div>
  );
};
