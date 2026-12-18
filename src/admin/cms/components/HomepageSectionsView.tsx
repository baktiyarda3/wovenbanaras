import React, { useState, useEffect } from "react";
import { 
  GripVertical, 
  Eye, 
  EyeOff, 
  Edit2, 
  Save, 
  RotateCcw, 
  CheckCircle2, 
  AlertCircle,
  Loader2,
  Plus,
  Trash2,
  Layout
} from "lucide-react";
import { 
  DndContext, 
  closestCenter, 
  KeyboardSensor, 
  PointerSensor, 
  useSensor, 
  useSensors,
  DragEndEvent 
} from "@dnd-kit/core";
import { 
  arrayMove, 
  SortableContext, 
  sortableKeyboardCoordinates, 
  verticalListSortingStrategy,
  useSortable
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { cmsService } from "../../../core/services/cmsService";
import { useApp } from "../../../core/providers/AppContext";
import { CMSHomepageSection } from "../../../types";
import { motion, AnimatePresence } from "motion/react";

const SortableSectionItem: React.FC<{ 
  section: CMSHomepageSection; 
  onToggle: (id: string) => void;
  onEdit: (section: CMSHomepageSection) => void;
}> = ({ section, onToggle, onEdit }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: section.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 1,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div 
      ref={setNodeRef} 
      style={style}
      className={`group bg-white border ${section.enabled ? 'border-luxury-border/30' : 'border-gray-200 opacity-60'} mb-3 shadow-sm hover:shadow-md transition-all flex items-center p-4`}
    >
      <div {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing p-2 text-gray-300 hover:text-luxury-gold mr-4">
        <GripVertical size={20} />
      </div>

      <div className="flex-grow">
        <div className="flex items-center gap-3">
          <h3 className="text-sm font-bold text-luxury-black uppercase tracking-wider">{section.title || section.type.replace('_', ' ')}</h3>
          <span className="text-[10px] font-mono text-gray-400 uppercase bg-gray-50 px-2 py-0.5 rounded">{section.type}</span>
        </div>
        <p className="text-xs text-gray-400 mt-1 line-clamp-1">{section.subtitle || "No subtitle defined"}</p>
      </div>

      <div className="flex items-center gap-2">
        <button 
          onClick={() => onToggle(section.id)}
          className={`p-2 rounded-full transition-colors ${section.enabled ? 'text-luxury-gold hover:bg-luxury-gold/10' : 'text-gray-300 hover:bg-gray-100'}`}
          title={section.enabled ? "Disable Section" : "Enable Section"}
        >
          {section.enabled ? <Eye size={18} /> : <EyeOff size={18} />}
        </button>
        <button 
          onClick={() => onEdit(section)}
          className="p-2 text-gray-400 hover:text-luxury-black hover:bg-gray-100 rounded-full transition-colors"
          title="Edit Content"
        >
          <Edit2 size={18} />
        </button>
      </div>
    </div>
  );
};

export const HomepageSectionsView: React.FC = () => {
  const { addNotification } = useApp();
  const [sections, setSections] = useState<CMSHomepageSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [editingSection, setEditingSection] = useState<CMSHomepageSection | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    loadSections();
  }, []);

  async function loadSections() {
    setLoading(true);
    try {
      const data = await cmsService.getHomepageSections();
      if (data.length === 0) {
        // Initialize default sections if none exist
        const defaults: CMSHomepageSection[] = [
          { id: "hero", type: "hero", enabled: true, sortOrder: 1, title: "EXQUISITE ARTISTRY", subtitle: "Handloomed Masterpieces" },
          { id: "announcement", type: "announcement", enabled: true, sortOrder: 2, title: "ATELIER PROMISE", subtitle: "Heritage Seed Certified" },
          { id: "categories", type: "categories", enabled: true, sortOrder: 3, title: "CURATED CATEGORIES", subtitle: "Browse by Heritage" },
          { id: "featured", type: "featured_collections", enabled: true, sortOrder: 4, title: "SIGNATURE EDITS", subtitle: "Heirloom Collections" },
          { id: "new_arrivals", type: "new_arrivals", enabled: true, sortOrder: 5, title: "NEW UNVEILINGS", subtitle: "Fresh from the Looms" },
          { id: "trending", type: "trending_sarees", enabled: true, sortOrder: 6, title: "MOST COVETED", subtitle: "Atelier Favorites" },
          { id: "promotional", type: "promotional_banner", enabled: true, sortOrder: 7, title: "EXCLUSIVE OFFERS", subtitle: "Limited Curations" },
        ];
        
        await cmsService.bulkSaveHomepageSections(defaults);
        setSections(defaults);
      } else {
        const normalized: CMSHomepageSection[] = data.map((s: any, idx: number) => ({
          ...s,
          enabled: s.enabled !== undefined ? Boolean(s.enabled) : Boolean(s.isActive ?? true),
          sortOrder: Number(s.sortOrder ?? idx + 1),
          title: s.title || "",
          subtitle: s.subtitle || "",
        }));
        setSections(normalized.sort((a, b) => a.sortOrder - b.sortOrder));
      }
    } catch (error) {
      console.error("Error loading sections:", error);
      addNotification("Error", (error as Error).message || "Failed to load sections", "system");
    } finally {
      setLoading(false);
    }
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setSections((items) => {
        const oldIndex = items.findIndex((i) => i.id === active.id);
        const newIndex = items.findIndex((i) => i.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleToggleSection = (id: string) => {
    setSections(prev => prev.map(s => s.id === id ? { ...s, enabled: !s.enabled } : s));
  };

  const handleSaveAll = async () => {
    setIsSaving(true);
    try {
      // Update sortOrder based on current array position
      const updatedSections = sections.map((s, index) => ({
        ...s,
        sortOrder: index + 1
      }));

      await cmsService.bulkSaveHomepageSections(updatedSections);
      
      addNotification("Saved", "Homepage sections updated successfully", "system");
      setSections(updatedSections);
    } catch (error) {
      console.error("Error saving sections:", error);
      addNotification("Error", (error as Error).message || "Failed to save changes", "system");
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = async () => {
    if (!window.confirm("Reset all sections to default? This will overwrite your current titles and order.")) return;
    setLoading(true);
    try {
      // Delete existing
      for (const s of sections) {
        await cmsService.deleteHomepageSection(s.id);
      }
      // Reload will trigger initialization
      loadSections();
      addNotification("Reset", "Sections restored to default", "system");
    } catch (error) {
      addNotification("Error", (error as Error).message || "Reset failed", "system");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h2 className="text-2xl font-serif font-bold text-luxury-black">Homepage Structure</h2>
          <p className="text-xs text-gray-400 mt-1 tracking-widest uppercase">Arrange and configure your storefront blocks</p>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={handleReset}
            className="flex items-center gap-2 px-4 py-2 text-xs font-bold tracking-widest uppercase text-gray-400 hover:text-luxury-black transition-colors"
          >
            <RotateCcw size={14} />
            Reset to Default
          </button>
          <button 
            onClick={handleSaveAll}
            disabled={isSaving || loading}
            className="flex items-center gap-2 bg-luxury-black text-white px-6 py-2.5 text-xs font-bold tracking-widest uppercase hover:bg-luxury-gold hover:text-luxury-black transition-all disabled:opacity-50 shadow-lg"
          >
            {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            {isSaving ? "Syncing..." : "Publish Changes"}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
          <Loader2 size={32} className="animate-spin mb-4 text-luxury-gold" />
          <span className="text-xs tracking-widest uppercase">Aligning Master Sections...</span>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-luxury-gold/5 border border-luxury-gold/20 p-4 mb-6 rounded flex items-start gap-3">
            <AlertCircle size={18} className="text-luxury-gold shrink-0 mt-0.5" />
            <p className="text-xs text-luxury-black/70 leading-relaxed">
              Drag sections to reorder how they appear on the homepage. Use the eye icon to hide sections temporarily without deleting them.
            </p>
          </div>

          <DndContext 
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext 
              items={sections.map(s => s.id)}
              strategy={verticalListSortingStrategy}
            >
              {sections.map((section) => (
                <SortableSectionItem 
                  key={section.id} 
                  section={section} 
                  onToggle={handleToggleSection}
                  onEdit={setEditingSection}
                />
              ))}
            </SortableContext>
          </DndContext>
        </div>
      )}

      {/* Edit Modal */}
      <AnimatePresence>
        {editingSection && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-luxury-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-lg shadow-2xl p-6 rounded-none"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <Layout size={20} className="text-luxury-gold" />
                  <h3 className="text-lg font-serif font-bold text-luxury-black">Configure Section</h3>
                </div>
                <button onClick={() => setEditingSection(null)} className="text-gray-400 hover:text-luxury-black">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="text-[10px] font-bold text-gray-400 tracking-widest uppercase block mb-1.5">Section Title</label>
                  <input 
                    type="text" 
                    value={editingSection.title}
                    onChange={(e) => setEditingSection({ ...editingSection, title: e.target.value })}
                    className="w-full px-4 py-3 bg-luxury-gray-light/20 border border-luxury-border/30 text-sm focus:ring-1 focus:ring-luxury-gold outline-none transition-all"
                    placeholder="Enter prominent heading..."
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-gray-400 tracking-widest uppercase block mb-1.5">Section Subtitle</label>
                  <textarea 
                    value={editingSection.subtitle}
                    onChange={(e) => setEditingSection({ ...editingSection, subtitle: e.target.value })}
                    className="w-full px-4 py-3 bg-luxury-gray-light/20 border border-luxury-border/30 text-sm focus:ring-1 focus:ring-luxury-gold outline-none transition-all h-24 resize-none"
                    placeholder="Enter descriptive text..."
                  />
                </div>

                <div className="flex items-center gap-3 bg-luxury-gray-light/10 p-3 border border-luxury-border/20">
                  <div className="w-10 h-10 rounded-full bg-luxury-gold/10 flex items-center justify-center text-luxury-gold">
                    <CheckCircle2 size={20} />
                  </div>
                  <div className="flex-grow">
                    <span className="text-[10px] font-bold text-luxury-black tracking-widest uppercase block">Visibility Status</span>
                    <span className="text-xs text-gray-400">This section is currently {editingSection.enabled ? 'visible' : 'hidden'} on the storefront.</span>
                  </div>
                  <button 
                    onClick={() => setEditingSection({ ...editingSection, enabled: !editingSection.enabled })}
                    className={`px-4 py-1.5 text-[10px] font-bold tracking-widest uppercase border transition-all ${
                      editingSection.enabled ? 'border-luxury-gold text-luxury-gold' : 'border-gray-200 text-gray-400'
                    }`}
                  >
                    {editingSection.enabled ? 'DISABLE' : 'ENABLE'}
                  </button>
                </div>

                <div className="flex gap-3 pt-4">
                  <button 
                    onClick={() => setEditingSection(null)}
                    className="flex-1 py-3 text-xs font-bold tracking-widest uppercase text-gray-400 hover:text-luxury-black transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={() => {
                      setSections(prev => prev.map(s => s.id === editingSection.id ? editingSection : s));
                      setEditingSection(null);
                    }}
                    className="flex-1 bg-luxury-black text-white py-3 text-xs font-bold tracking-widest uppercase hover:bg-luxury-gold hover:text-luxury-black transition-all shadow-lg"
                  >
                    Apply Settings
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const X = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
  </svg>
);
