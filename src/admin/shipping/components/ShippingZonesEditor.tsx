import React, { useState } from "react";
import { Plus, Edit2, Trash2, Check, X, Loader2, Save } from "lucide-react";
import { useShipping } from "../hooks/useShipping";
import { ShippingZone } from "../../../types";

export const ShippingZonesEditor: React.FC = () => {
  const { zones, loading, error, saveZone, deleteZone } = useShipping();
  const [editingZone, setEditingZone] = useState<ShippingZone | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  
  const [countryInput, setCountryInput] = useState("");

  const handleCreate = () => {
    setEditingZone({
      id: "sz_" + Date.now().toString(),
      name: "",
      countries: [],
      states: [],
      cities: [],
      enabled: true
    });
    setCountryInput("");
  };

  const handleEdit = (z: ShippingZone) => {
    setEditingZone({ ...z });
    setCountryInput(z.countries.join(", "));
  };

  const handleSave = async () => {
    if (!editingZone) return;
    if (!editingZone.name.trim()) {
      setActionError("Zone name is required.");
      return;
    }
    try {
      setIsSaving(true);
      setActionError("");
      
      const countries = countryInput.split(",").map(c => c.trim()).filter(Boolean);
      
      await saveZone({
        ...editingZone,
        countries
      });
      setEditingZone(null);
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this shipping zone?")) return;
    try {
      setIsSaving(true);
      await deleteZone(id);
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500"><Loader2 className="animate-spin inline-block mr-2" /> Loading Zones...</div>;

  return (
    <div className="bg-white p-6 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-luxury-black font-serif">Shipping Zones</h2>
          <p className="text-sm text-gray-500">Define geographical regions for customized shipping rates.</p>
        </div>
        <button
          onClick={handleCreate}
          className="flex items-center gap-2 bg-luxury-black text-white px-4 py-2 hover:bg-opacity-90 transition-all text-sm font-bold tracking-wider uppercase"
        >
          <Plus size={16} /> Add Zone
        </button>
      </div>

      {(error || actionError) && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm border border-red-200">
          {error || actionError}
        </div>
      )}

      {editingZone ? (
        <div className="border border-gray-200 p-6 bg-gray-50">
          <h3 className="font-bold text-lg mb-4">{editingZone.id.startsWith("sz_") ? "Edit Zone" : "Add Zone"}</h3>
          
          <div className="grid grid-cols-1 gap-4 mb-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Zone Name</label>
              <input
                type="text"
                value={editingZone.name}
                onChange={e => setEditingZone({ ...editingZone, name: e.target.value })}
                className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
                placeholder="e.g. Domestic, Europe, Rest of World"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Countries (Comma Separated)</label>
              <input
                type="text"
                value={countryInput}
                onChange={e => setCountryInput(e.target.value)}
                className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
                placeholder="e.g. India, United States, United Kingdom"
              />
            </div>
            <div className="flex items-center gap-4">
               <label className="flex items-center gap-2 cursor-pointer mt-2">
                <input
                  type="checkbox"
                  checked={editingZone.enabled}
                  onChange={e => setEditingZone({ ...editingZone, enabled: e.target.checked })}
                  className="accent-luxury-gold"
                />
                <span className="text-sm font-bold text-luxury-black">Enable this Zone</span>
              </label>
            </div>
          </div>

          <div className="flex gap-4 mt-6">
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center justify-center gap-2 bg-luxury-black text-white px-6 py-2 hover:bg-opacity-90 transition-all font-bold tracking-widest uppercase disabled:opacity-50"
            >
              {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              Save Zone
            </button>
            <button
              onClick={() => setEditingZone(null)}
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
                <th className="px-4 py-3">Zone Name</th>
                <th className="px-4 py-3">Countries Included</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {zones.length === 0 ? (
                <tr><td colSpan={4} className="p-8 text-center text-gray-400">No shipping zones defined.</td></tr>
              ) : (
                zones.map(z => (
                  <tr key={z.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-bold text-luxury-black">{z.name}</td>
                    <td className="px-4 py-3 text-gray-500">
                      {z.countries.length > 3 ? `${z.countries.slice(0, 3).join(', ')} + ${z.countries.length - 3} more` : z.countries.join(', ')}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2 py-1 text-[10px] uppercase tracking-wider font-bold rounded ${z.enabled ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        {z.enabled ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button onClick={() => handleEdit(z)} className="p-1.5 text-gray-400 hover:text-luxury-gold transition-colors" title="Edit">
                        <Edit2 size={16} />
                      </button>
                      <button onClick={() => handleDelete(z.id)} className="p-1.5 text-gray-400 hover:text-red-500 transition-colors" title="Delete">
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
