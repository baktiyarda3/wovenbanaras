import React, { useState } from "react";
import { Plus, Edit2, Trash2, GripVertical, Check, X, Loader2, Save, Copy } from "lucide-react";
import { useShipping } from "../hooks/useShipping";
import { ShippingMethod } from "../../../types";

export const ShippingMethodsEditor: React.FC = () => {
  const { methods, loading, error, saveMethod, deleteMethod } = useShipping();
  const [editingMethod, setEditingMethod] = useState<ShippingMethod | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [actionError, setActionError] = useState("");

  const handleCreate = () => {
    setEditingMethod({
      id: "sm_" + Date.now().toString(),
      name: "",
      description: "",
      enabled: false,
      displayOrder: methods.length + 1,
      deliveryTimeEstimation: ""
    });
  };

  const handleEdit = (m: ShippingMethod) => {
    setEditingMethod({ ...m });
  };

  const handleDuplicate = async (m: ShippingMethod) => {
    try {
      setIsSaving(true);
      await saveMethod({
        ...m,
        id: "sm_" + Date.now().toString(),
        name: m.name + " (Copy)",
        enabled: false,
        displayOrder: methods.length + 1
      });
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSave = async () => {
    if (!editingMethod) return;
    if (!editingMethod.name.trim()) {
      setActionError("Method name is required.");
      return;
    }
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

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this shipping method?")) return;
    try {
      setIsSaving(true);
      await deleteMethod(id);
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleEnabled = async (m: ShippingMethod) => {
    try {
      await saveMethod({ ...m, enabled: !m.enabled });
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500"><Loader2 className="animate-spin inline-block mr-2" /> Loading Methods...</div>;

  return (
    <div className="bg-white p-6 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-luxury-black font-serif">Shipping Methods</h2>
          <p className="text-sm text-gray-500">Define the delivery options available to customers.</p>
        </div>
        <button
          onClick={handleCreate}
          className="flex items-center gap-2 bg-luxury-black text-white px-4 py-2 hover:bg-opacity-90 transition-all text-sm font-bold tracking-wider uppercase"
        >
          <Plus size={16} /> Add Method
        </button>
      </div>

      {(error || actionError) && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm border border-red-200">
          {error || actionError}
        </div>
      )}

      {editingMethod ? (
        <div className="border border-gray-200 p-6 bg-gray-50">
          <h3 className="font-bold text-lg mb-4">{editingMethod.id.startsWith("sm_") ? "Edit Method" : "Add Method"}</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Method Name</label>
              <input
                type="text"
                value={editingMethod.name || ""}
                onChange={e => setEditingMethod({ ...editingMethod, name: e.target.value })}
                className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
                placeholder="e.g. Standard Shipping"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Estimated Delivery Time</label>
              <input
                type="text"
                value={editingMethod.deliveryTimeEstimation || ""}
                onChange={e => setEditingMethod({ ...editingMethod, deliveryTimeEstimation: e.target.value })}
                className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
                placeholder="e.g. 3-5 business days"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Description (Optional)</label>
              <input
                type="text"
                value={editingMethod.description || ""}
                onChange={e => setEditingMethod({ ...editingMethod, description: e.target.value })}
                className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Display Order</label>
              <input
                type="number"
                value={editingMethod.displayOrder ?? 0}
                onChange={e => setEditingMethod({ ...editingMethod, displayOrder: parseInt(e.target.value) || 0 })}
                className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
              />
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 cursor-pointer mb-2">
                <input
                  type="checkbox"
                  checked={editingMethod.enabled}
                  onChange={e => setEditingMethod({ ...editingMethod, enabled: e.target.checked })}
                  className="accent-luxury-gold"
                />
                <span className="text-sm font-bold text-luxury-black">Enable Method at Checkout</span>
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
              Save Method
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
                <th className="px-4 py-3 w-16">Order</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Est. Delivery</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {methods.length === 0 ? (
                <tr><td colSpan={5} className="p-8 text-center text-gray-400">No shipping methods found.</td></tr>
              ) : (
                methods.map(m => (
                  <tr key={m.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-mono">{m.displayOrder}</td>
                    <td className="px-4 py-3 font-bold text-luxury-black">
                      {m.name}
                      {m.description && <span className="block text-xs text-gray-400 font-normal">{m.description}</span>}
                    </td>
                    <td className="px-4 py-3 text-gray-500">{m.deliveryTimeEstimation}</td>
                    <td className="px-4 py-3 text-center">
                      <button onClick={() => handleToggleEnabled(m)} className={`px-2 py-1 text-[10px] uppercase tracking-wider font-bold rounded ${m.enabled ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        {m.enabled ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button onClick={() => handleEdit(m)} className="p-1.5 text-gray-400 hover:text-luxury-gold transition-colors" title="Edit">
                        <Edit2 size={16} />
                      </button>
                      <button onClick={() => handleDuplicate(m)} className="p-1.5 text-gray-400 hover:text-luxury-black transition-colors" title="Duplicate">
                        <Copy size={16} />
                      </button>
                      <button onClick={() => handleDelete(m.id)} className="p-1.5 text-gray-400 hover:text-red-500 transition-colors" title="Delete">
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
