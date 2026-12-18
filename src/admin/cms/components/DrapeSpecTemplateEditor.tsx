import React, { useState, useEffect } from "react";
import { useApp } from "../../../core/providers/AppContext";
import { DrapeSpecField, DrapeSpecTemplate } from "../../../types";
import { Save, Plus, Trash2, ArrowUp, ArrowDown } from "lucide-react";

export const DrapeSpecTemplateEditor: React.FC = () => {
  const { drapeSpecTemplate, updateDrapeSpecTemplate } = useApp();
  const [fields, setFields] = useState<DrapeSpecField[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (drapeSpecTemplate && drapeSpecTemplate.fields) {
      setFields([...drapeSpecTemplate.fields]);
    }
  }, [drapeSpecTemplate]);

  const handleUpdateField = (id: string, fieldKey: keyof DrapeSpecField, value: string) => {
    setFields(fields.map(f => f.id === id ? { ...f, [fieldKey]: value } : f));
  };

  const handleAddField = () => {
    const newField: DrapeSpecField = {
      id: `field-${Date.now()}`,
      label: "",
      defaultValue: ""
    };
    setFields([...fields, newField]);
  };

  const moveField = (index: number, direction: 'up' | 'down') => {
    const newFields = [...fields];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex >= 0 && targetIndex < newFields.length) {
      [newFields[index], newFields[targetIndex]] = [newFields[targetIndex], newFields[index]];
      setFields(newFields);
    }
  };

  const handleRemoveField = (id: string) => {
    setFields(fields.filter(f => f.id !== id));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateDrapeSpecTemplate({ fields });
    } catch (error) {
      console.error("Save Failed:", error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-lg font-bold text-luxury-black font-serif tracking-wide">Drape Specifications Template</h2>
          <p className="text-xs text-gray-500 mt-1">This template defines the technical specification fields available for every product.</p>
        </div>
        <button 
          onClick={handleSave} 
          disabled={isSaving} 
          className="flex items-center gap-2 bg-luxury-black text-white px-6 py-2.5 rounded-lg text-sm font-bold hover:bg-luxury-gold transition-all shadow-md disabled:opacity-50"
        >
          <Save size={16} /> {isSaving ? "Synchronizing..." : "Update Template"}
        </button>
      </div>
      
      <div className="bg-gray-50/50 rounded-2xl border border-gray-200/60 p-4 sm:p-6 space-y-4">
        {fields.length === 0 ? (
          <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-xl">
            <p className="text-sm text-gray-400">No specification fields defined.</p>
          </div>
        ) : (
          fields.map((field, index) => (
            <div key={field.id} className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 bg-white rounded-xl border border-gray-200 shadow-sm transition-hover hover:shadow-md">
              <div className="flex flex-row sm:flex-col gap-2 sm:gap-1 shrink-0">
                <button onClick={() => moveField(index, 'up')} disabled={index === 0} className="p-1 text-gray-400 hover:text-luxury-gold disabled:opacity-20 transition-colors"><ArrowUp size={16} /></button>
                <button onClick={() => moveField(index, 'down')} disabled={index === fields.length - 1} className="p-1 text-gray-400 hover:text-luxury-gold disabled:opacity-20 transition-colors"><ArrowDown size={16} /></button>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1 w-full">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Field Label</label>
                  <input 
                    type="text" 
                    value={field.label} 
                    onChange={(e) => handleUpdateField(field.id, "label", e.target.value)} 
                    placeholder="e.g., Fabric" 
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-1 focus:ring-luxury-gold outline-none transition-all" 
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Default Value (Optional)</label>
                  <input 
                    type="text" 
                    value={field.defaultValue} 
                    onChange={(e) => handleUpdateField(field.id, "defaultValue", e.target.value)} 
                    placeholder="e.g., Banarasi Silk" 
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-1 focus:ring-luxury-gold outline-none transition-all" 
                  />
                </div>
              </div>

              <div className="flex items-center gap-4 w-full sm:w-auto justify-end border-t sm:border-t-0 pt-3 sm:pt-0">
                <button 
                  onClick={() => handleRemoveField(field.id)} 
                  className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                  title="Remove Field"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))
        )}
        
        <button 
          onClick={handleAddField} 
          className="w-full flex items-center justify-center gap-2 py-4 border-2 border-dashed border-gray-200 rounded-xl text-gray-400 hover:text-luxury-gold hover:border-luxury-gold hover:bg-luxury-gold/5 transition-all font-bold text-sm"
        >
          <Plus size={18} /> Add New Specification Field
        </button>
      </div>
    </div>
  );
};
