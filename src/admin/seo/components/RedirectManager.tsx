import React, { useState } from "react";
import { Loader2, Save, Plus, Trash2 } from "lucide-react";
import { useSeo } from "../hooks/useSeo";
import { RedirectRule } from "../../../types";

export const RedirectManager: React.FC = () => {
  const { redirects, loading, error, saveRedirect, deleteRedirect } = useSeo();
  const [editingRule, setEditingRule] = useState<RedirectRule | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [actionError, setActionError] = useState("");

  const handleCreate = () => {
    setEditingRule({
      id: "redirect_" + Date.now(),
      sourceUrl: "",
      targetUrl: "",
      type: 301,
      isActive: true,
      createdAt: new Date().toISOString()
    });
  };

  const handleEdit = (rule: RedirectRule) => {
    setEditingRule(rule);
  };

  const handleSave = async () => {
    if (!editingRule) return;
    try {
      setIsSaving(true);
      setActionError("");
      await saveRedirect(editingRule);
      setEditingRule(null);
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if(window.confirm("Delete this redirect rule?")) {
      await deleteRedirect(id);
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500"><Loader2 className="animate-spin inline-block mr-2" /> Loading Redirects...</div>;

  return (
    <div className="bg-white p-6 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-luxury-black font-serif">Redirect Manager</h2>
          <p className="text-sm text-gray-500">Manage 301/302 redirects for moved or deleted pages.</p>
        </div>
        <button
          onClick={handleCreate}
          className="flex items-center gap-2 bg-luxury-black text-white px-4 py-2 hover:bg-opacity-90 transition-all text-sm font-bold tracking-wider uppercase"
        >
          <Plus size={16} /> Add Redirect
        </button>
      </div>

      {(error || actionError) && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm border border-red-200">
          {error || actionError}
        </div>
      )}

      {editingRule ? (
        <div className="border border-gray-200 p-6 bg-gray-50 mb-6">
          <h3 className="font-bold text-lg mb-4">Edit Redirect Rule</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Source URL (Path)</label>
              <input
                type="text"
                value={editingRule.sourceUrl}
                onChange={e => setEditingRule({ ...editingRule, sourceUrl: e.target.value })}
                className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
                placeholder="/old-path"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Target URL</label>
              <input
                type="text"
                value={editingRule.targetUrl}
                onChange={e => setEditingRule({ ...editingRule, targetUrl: e.target.value })}
                className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
                placeholder="/new-path or https://..."
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Redirect Type</label>
              <select
                value={editingRule.type}
                onChange={e => setEditingRule({ ...editingRule, type: parseInt(e.target.value) as 301|302 })}
                className="w-full border border-gray-300 p-2 text-sm focus:outline-none focus:border-luxury-gold"
              >
                <option value={301}>301 Permanent</option>
                <option value={302}>302 Temporary</option>
              </select>
            </div>
            <div className="flex items-center mt-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingRule.isActive}
                  onChange={e => setEditingRule({ ...editingRule, isActive: e.target.checked })}
                  className="accent-luxury-gold"
                />
                <span className="text-sm font-bold text-luxury-black">Active</span>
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
              Save Rule
            </button>
            <button
              onClick={() => setEditingRule(null)}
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
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {redirects.length === 0 ? (
                <tr><td colSpan={5} className="p-8 text-center text-gray-400">No redirects configured.</td></tr>
              ) : (
                redirects.map(r => (
                  <tr key={r.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs">{r.sourceUrl}</td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-400">{r.targetUrl}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 text-[10px] font-bold rounded uppercase tracking-wider ${r.type === 301 ? "bg-blue-100 text-blue-700" : "bg-orange-100 text-orange-700"}`}>
                        {r.type}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 text-[10px] font-bold rounded uppercase tracking-wider ${r.isActive ? "bg-green-100 text-green-700" : "bg-gray-200 text-gray-600"}`}>
                        {r.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right flex justify-end gap-2">
                      <button onClick={() => handleEdit(r)} className="text-luxury-gold hover:underline text-xs font-bold uppercase tracking-wider">
                        Edit
                      </button>
                      <button onClick={() => handleDelete(r.id)} className="text-red-500 hover:underline text-xs font-bold uppercase tracking-wider">
                        Delete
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
