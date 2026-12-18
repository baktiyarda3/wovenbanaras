import React, { useState, useEffect } from "react";
import { useApp } from "../../../core/providers/AppContext";
import { ProductSpecTemplateItem, ProductSpecTemplate } from "../../../types";
import { cmsService } from "../../../core/services/cmsService";
import { Save, Plus, Trash2, ArrowUp, ArrowDown, RotateCcw } from "lucide-react";

export const ProductSpecTemplateEditor: React.FC = () => {
  const { cmsProductSpecTemplate, addNotification } = useApp() as any;
  const [items, setItems] = useState<ProductSpecTemplateItem[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (cmsProductSpecTemplate) {
      setItems([...cmsProductSpecTemplate.items].sort((a, b) => a.sortOrder - b.sortOrder));
    }
  }, [cmsProductSpecTemplate]);

  const handleUpdateItem = (id: string, field: keyof ProductSpecTemplateItem, value: any) => {
    setItems(items.map(item => item.id === id ? { ...item, [field]: value } : item));
  };

  const handleAddItem = () => {
    const newItem: ProductSpecTemplateItem = {
      id: `spec-${Date.now()}`,
      label: "",
      defaultValue: "",
      enabled: true,
      required: false,
      sortOrder: items.length + 1
    };
    setItems([...items, newItem]);
  };

  const moveItem = (index: number, direction: 'up' | 'down') => {
    const newItems = [...items];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex >= 0 && targetIndex < newItems.length) {
      [newItems[index], newItems[targetIndex]] = [newItems[targetIndex], newItems[index]];
      setItems(newItems);
    }
  };

  const handleRemoveItem = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const templateToSave: ProductSpecTemplate = {
        ...cmsProductSpecTemplate,
        items: items.map((item, index) => ({ ...item, sortOrder: index + 1 })),
        updatedAt: new Date().toISOString()
      };
      await cmsService.setCMSDoc("cms_product_spec_template", "active", templateToSave);
      addNotification("Template Saved", "Product specification template updated.", "system");
    } catch (error) {
      console.error("Save Failed:", error);
      addNotification("Save Failed", (error as Error).message || "Failed to save template.", "system");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-6 bg-white rounded-xl shadow-sm border border-neutral-200">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-lg font-bold text-neutral-800">Product Specification Template</h2>
        <div className="flex gap-2">
          <button onClick={handleSave} disabled={isSaving} className="flex items-center gap-2 bg-[#111111] text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-[#C8A96A] transition-colors">
            <Save size={16} /> {isSaving ? "Saving..." : "Save Template"}
          </button>
        </div>
      </div>
      
      <div className="space-y-4">
        {items.map((item, index) => (
          <div key={item.id} className="flex flex-col sm:flex-row items-center gap-4 p-4 bg-neutral-50 rounded-lg border border-neutral-200">
            <div className="flex flex-row sm:flex-col gap-2 sm:gap-1">
              <button onClick={() => moveItem(index, 'up')} disabled={index === 0} className="text-neutral-400 hover:text-neutral-800 disabled:opacity-30"><ArrowUp size={14} /></button>
              <button onClick={() => moveItem(index, 'down')} disabled={index === items.length - 1} className="text-neutral-400 hover:text-neutral-800 disabled:opacity-30"><ArrowDown size={14} /></button>
            </div>
            <input type="text" value={item.label} onChange={(e) => handleUpdateItem(item.id, "label", e.target.value)} placeholder="Label (e.g., Fabric)" className="w-full sm:flex-1 p-2 border rounded text-sm" />
            <input type="text" value={item.defaultValue} onChange={(e) => handleUpdateItem(item.id, "defaultValue", e.target.value)} placeholder="Default Value" className="w-full sm:flex-1 p-2 border rounded text-sm" />
            <div className="flex flex-row sm:flex-col gap-4 sm:gap-1 text-xs w-full sm:w-auto justify-between sm:justify-start">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={item.enabled} onChange={(e) => handleUpdateItem(item.id, "enabled", e.target.checked)} className="w-4 h-4" />
                Enabled
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={item.required} onChange={(e) => handleUpdateItem(item.id, "required", e.target.checked)} className="w-4 h-4" />
                Required
              </label>
            </div>
            <button onClick={() => handleRemoveItem(item.id)} className="text-red-500 hover:text-red-700 w-full sm:w-auto text-center sm:text-left"><Trash2 size={18} /></button>
          </div>
        ))}
        <button onClick={handleAddItem} className="flex items-center gap-2 text-sm font-semibold text-[#C8A96A] hover:text-[#111111]"><Plus size={16} /> Add Specification</button>
      </div>
    </div>
  );
};
