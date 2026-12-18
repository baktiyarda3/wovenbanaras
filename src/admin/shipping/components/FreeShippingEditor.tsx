import React, { useState } from "react";
import { Edit2, Check, X, Loader2, Save } from "lucide-react";
import { useShipping } from "../hooks/useShipping";
import { ShippingMethod, FreeShippingRule } from "../../../types";

export const FreeShippingEditor: React.FC = () => {
  const { methods, loading, error, saveMethod } = useShipping();
  const [editingMethod, setEditingMethod] = useState<ShippingMethod | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [actionError, setActionError] = useState("");

  const handleEdit = (m: ShippingMethod) => {
    // initialize if not exists
    const rule = m.freeShippingRule || {
      enabled: false,
      minOrderValue: 0,
      requiredCoupon: "",
      selectedCategories: [],
      selectedProducts: []
    };
    setEditingMethod({ ...m, freeShippingRule: rule });
  };

  const handleSave = async () => {
    if (!editingMethod) return;
    try {
      setIsSaving(true);
      setActionError("");
      await saveMethod(editingMethod);
      setEditingMethod(null);
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500"><Loader2 className="animate-spin inline-block mr-2" /> Loading...</div>;

  return (
    <div className="bg-white p-6 shadow-sm border border-gray-100">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-luxury-black font-serif">Free Shipping Rules</h2>
        <p className="text-sm text-gray-500">Configure free shipping thresholds and conditions per method.</p>
      </div>

      {(error || actionError) && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm border border-red-200">
          {error || actionError}
        </div>
      )}

      {editingMethod && editingMethod.freeShippingRule ? (
        <div className="border border-gray-200 p-6 bg-gray-50 mb-6">
          <h3 className="font-bold text-lg mb-4">Edit Rule for {editingMethod.name}</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div className="md:col-span-2">
              <label className="flex items-center gap-2 cursor-pointer mb-2">
                <input
                  type="checkbox"
                  checked={editingMethod.freeShippingRule.enabled}
                  onChange={e => setEditingMethod({ 
                    ...editingMethod, 
                    freeShippingRule: { ...editingMethod.freeShippingRule!, enabled: e.target.checked }
                  })}
                  className="accent-luxury-gold"
                />
                <span className="text-sm font-bold text-luxury-black">Enable Free Shipping Rule</span>
              </label>
            </div>

            {editingMethod.freeShippingRule.enabled && (
              <>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Minimum Order Value (₹)</label>
                  <input
                    type="number"
                    value={editingMethod.freeShippingRule.minOrderValue || ""}
                    onChange={e => setEditingMethod({ 
                      ...editingMethod, 
                      freeShippingRule: { ...editingMethod.freeShippingRule!, minOrderValue: parseFloat(e.target.value) || 0 }
                    })}
                    className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Required Coupon Code (Optional)</label>
                  <input
                    type="text"
                    value={editingMethod.freeShippingRule.requiredCoupon || ""}
                    onChange={e => setEditingMethod({ 
                      ...editingMethod, 
                      freeShippingRule: { ...editingMethod.freeShippingRule!, requiredCoupon: e.target.value }
                    })}
                    className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
                    placeholder="e.g. FREESHIP500"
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
              Save Rule
            </button>
            <button
              onClick={() => setEditingMethod(null)}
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
                <th className="px-4 py-3">Shipping Method</th>
                <th className="px-4 py-3">Rule Enabled</th>
                <th className="px-4 py-3">Min Value</th>
                <th className="px-4 py-3">Coupon</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {methods.length === 0 ? (
                <tr><td colSpan={5} className="p-8 text-center text-gray-400">No shipping methods found. Create one first.</td></tr>
              ) : (
                methods.map(m => {
                  const rule = m.freeShippingRule;
                  return (
                    <tr key={m.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 font-bold text-luxury-black">{m.name}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 text-[10px] uppercase tracking-wider font-bold rounded ${rule?.enabled ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                          {rule?.enabled ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3">{rule?.minOrderValue ? `₹${rule.minOrderValue.toFixed(2)}` : 'None'}</td>
                      <td className="px-4 py-3">{rule?.requiredCoupon || 'None'}</td>
                      <td className="px-4 py-3 text-right">
                        <button onClick={() => handleEdit(m)} className="p-1.5 text-gray-400 hover:text-luxury-gold transition-colors" title="Edit">
                          <Edit2 size={16} />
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
