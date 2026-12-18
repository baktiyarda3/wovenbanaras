import React, { useState, useEffect } from "react";
import { Loader2, Save } from "lucide-react";
import { useShipping } from "../hooks/useShipping";
import { ShippingSettings } from "../../../types";

export const DeliverySettingsEditor: React.FC = () => {
  const { settings, loading, error, saveSettings } = useShipping();
  const [formData, setFormData] = useState<ShippingSettings | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [holidayInput, setHolidayInput] = useState("");

  useEffect(() => {
    if (settings) {
      setFormData(settings);
      setHolidayInput(settings.holidayCalendar?.join(", ") || "");
    }
  }, [settings]);

  const handleSave = async () => {
    if (!formData) return;
    try {
      setIsSaving(true);
      setActionError("");
      setSuccessMsg("");
      
      const dates = holidayInput.split(",").map(d => d.trim()).filter(Boolean);
      await saveSettings({ ...formData, holidayCalendar: dates });
      setSuccessMsg("Delivery settings saved successfully.");
      setTimeout(() => setSuccessMsg(""), 3000);
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleWorkingDayChange = (day: number) => {
    if (!formData) return;
    const current = [...formData.workingDays];
    if (current.includes(day)) {
      setFormData({ ...formData, workingDays: current.filter(d => d !== day) });
    } else {
      setFormData({ ...formData, workingDays: [...current, day] });
    }
  };

  if (loading || !formData) return <div className="p-8 text-center text-gray-500"><Loader2 className="animate-spin inline-block mr-2" /> Loading Settings...</div>;

  const daysOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  return (
    <div className="bg-white p-6 shadow-sm border border-gray-100">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-luxury-black font-serif">Delivery Settings</h2>
        <p className="text-sm text-gray-500">Configure global delivery times, holidays, and working days.</p>
      </div>

      {(error || actionError) && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm border border-red-200">
          {error || actionError}
        </div>
      )}
      {successMsg && (
        <div className="mb-4 p-3 bg-green-50 text-green-700 text-sm border border-green-200">
          {successMsg}
        </div>
      )}

      <div className="space-y-6">
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Standard Processing Time (Days)</label>
          <input
            type="number"
            value={formData.processingTimeDays}
            onChange={e => setFormData({ ...formData, processingTimeDays: parseInt(e.target.value) || 0 })}
            className="w-full md:w-1/3 border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
            min="0"
          />
          <p className="text-xs text-gray-400 mt-1">Number of days to process an order before it ships.</p>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Working Days</label>
          <div className="flex flex-wrap gap-4">
            {daysOfWeek.map((day, index) => (
              <label key={index} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.workingDays.includes(index)}
                  onChange={() => handleWorkingDayChange(index)}
                  className="accent-luxury-gold"
                />
                <span className="text-sm text-luxury-black">{day}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.weekendDelivery}
              onChange={e => setFormData({ ...formData, weekendDelivery: e.target.checked })}
              className="accent-luxury-gold"
            />
            <span className="text-sm font-bold text-luxury-black">Allow Weekend Delivery</span>
          </label>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Holiday Calendar (Dates)</label>
          <input
            type="text"
            value={holidayInput}
            onChange={e => setHolidayInput(e.target.value)}
            className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
            placeholder="e.g. 2024-12-25, 2024-01-01"
          />
          <p className="text-xs text-gray-400 mt-1">Comma-separated list of dates (YYYY-MM-DD) when processing/shipping is paused.</p>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Delivery Notes (Checkout Display)</label>
          <textarea
            value={formData.deliveryNotes}
            onChange={e => setFormData({ ...formData, deliveryNotes: e.target.value })}
            className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
            rows={3}
            placeholder="Important notes shown to customer at checkout"
          />
        </div>

        <div className="pt-4 border-t border-gray-100">
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center justify-center gap-2 bg-luxury-black text-white px-6 py-3 hover:bg-opacity-90 transition-all font-bold tracking-widest uppercase disabled:opacity-50"
          >
            {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
};
