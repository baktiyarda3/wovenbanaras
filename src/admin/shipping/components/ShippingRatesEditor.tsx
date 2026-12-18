import React, { useState } from "react";
import { Plus, Edit2, Trash2, Loader2, Save } from "lucide-react";
import { useShipping } from "../hooks/useShipping";
import { ShippingRate } from "../../../types";

export const ShippingRatesEditor: React.FC = () => {
  const { methods, zones, rates, loading, error, saveRate, deleteRate } = useShipping();
  const [editingRate, setEditingRate] = useState<ShippingRate | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [actionError, setActionError] = useState("");

  const handleCreate = () => {
    setEditingRate({
      id: "sr_" + Date.now().toString(),
      methodId: methods[0]?.id || "",
      zoneId: zones[0]?.id || "",
      rateType: "flat",
      baseCharge: 0
    });
  };

  const handleEdit = (r: ShippingRate) => {
    setEditingRate({ ...r });
  };

  const handleSave = async () => {
    if (!editingRate) return;
    if (!editingRate.methodId || !editingRate.zoneId) {
      setActionError("Method and Zone are required.");
      return;
    }
    if (editingRate.baseCharge < 0) {
      setActionError("Base charge cannot be negative.");
      return;
    }
    try {
      setIsSaving(true);
      setActionError("");
      await saveRate(editingRate);
      setEditingRate(null);
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this rate?")) return;
    try {
      setIsSaving(true);
      await deleteRate(id);
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500"><Loader2 className="animate-spin inline-block mr-2" /> Loading Rates...</div>;

  return (
    <div className="bg-white p-6 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-luxury-black font-serif">Shipping Rates</h2>
          <p className="text-sm text-gray-500">Configure rates mapping zones to methods.</p>
        </div>
        <button
          onClick={handleCreate}
          className="flex items-center gap-2 bg-luxury-black text-white px-4 py-2 hover:bg-opacity-90 transition-all text-sm font-bold tracking-wider uppercase"
        >
          <Plus size={16} /> Add Rate
        </button>
      </div>

      {(error || actionError) && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm border border-red-200">
          {error || actionError}
        </div>
      )}

      {editingRate ? (
        <div className="border border-gray-200 p-6 bg-gray-50">
          <h3 className="font-bold text-lg mb-4">{editingRate.id.startsWith("sr_") ? "Edit Rate" : "Add Rate"}</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Shipping Method</label>
              <select
                value={editingRate.methodId || ""}
                onChange={e => setEditingRate({ ...editingRate, methodId: e.target.value })}
                className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
              >
                <option value="" disabled>Select Method</option>
                {methods.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Shipping Zone</label>
              <select
                value={editingRate.zoneId || ""}
                onChange={e => setEditingRate({ ...editingRate, zoneId: e.target.value })}
                className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
              >
                <option value="" disabled>Select Zone</option>
                {zones.map(z => <option key={z.id} value={z.id}>{z.name}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Rate Type</label>
              <select
                value={editingRate.rateType || "flat"}
                onChange={e => setEditingRate({ ...editingRate, rateType: e.target.value as any })}
                className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
              >
                <option value="flat">Flat Rate</option>
                <option value="weight">Weight Based</option>
                <option value="price">Price Based</option>
                <option value="free">Free Shipping</option>
              </select>
            </div>
            
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Base Charge (₹)</label>
              <input
                type="number"
                value={editingRate.baseCharge ?? 0}
                onChange={e => setEditingRate({ ...editingRate, baseCharge: parseFloat(e.target.value) || 0 })}
                className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
                min="0"
              />
            </div>

            {editingRate.rateType === "weight" && (
              <>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Extra Charge Per Kg (₹)</label>
                  <input
                    type="number"
                    value={editingRate.extraCharge || 0}
                    onChange={e => setEditingRate({ ...editingRate, extraCharge: parseFloat(e.target.value) || 0 })}
                    className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Max Weight (Kg)</label>
                  <input
                    type="number"
                    value={editingRate.maxWeight || ""}
                    onChange={e => setEditingRate({ ...editingRate, maxWeight: parseFloat(e.target.value) || undefined })}
                    className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
                  />
                </div>
              </>
            )}

            {editingRate.rateType === "price" && (
              <>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Min Order Value (₹)</label>
                  <input
                    type="number"
                    value={editingRate.minOrderValue || ""}
                    onChange={e => setEditingRate({ ...editingRate, minOrderValue: parseFloat(e.target.value) || undefined })}
                    className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Max Order Value (₹)</label>
                  <input
                    type="number"
                    value={editingRate.maxOrderValue || ""}
                    onChange={e => setEditingRate({ ...editingRate, maxOrderValue: parseFloat(e.target.value) || undefined })}
                    className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
                  />
                </div>
              </>
            )}

          </div>

          <div className="flex gap-4 mt-6">
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center justify-center gap-2 bg-luxury-black text-white px-6 py-2 hover:bg-opacity-90 transition-all font-bold tracking-widest uppercase disabled:opacity-50"
            >
              {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              Save Rate
            </button>
            <button
              onClick={() => setEditingRate(null)}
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
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Zone</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Charge</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rates.length === 0 ? (
                <tr><td colSpan={5} className="p-8 text-center text-gray-400">No rates defined.</td></tr>
              ) : (
                rates.map(r => {
                  const m = methods.find(x => x.id === r.methodId);
                  const z = zones.find(x => x.id === r.zoneId);
                  return (
                    <tr key={r.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 font-bold text-luxury-black">{m?.name || "Unknown"}</td>
                      <td className="px-4 py-3">{z?.name || "Unknown"}</td>
                      <td className="px-4 py-3 capitalize">{r.rateType}</td>
                      <td className="px-4 py-3">₹{r.baseCharge.toFixed(2)}</td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button onClick={() => handleEdit(r)} className="p-1.5 text-gray-400 hover:text-luxury-gold transition-colors" title="Edit">
                          <Edit2 size={16} />
                        </button>
                        <button onClick={() => handleDelete(r.id)} className="p-1.5 text-gray-400 hover:text-red-500 transition-colors" title="Delete">
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
