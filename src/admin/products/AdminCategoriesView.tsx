/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useApp } from "../../core/providers/AppContext";
import { ProductCategory } from "../../types";
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Sparkles, 
  X, 
  Check, 
  Layers,
  Image as ImageIcon,
  ArrowUp,
  ArrowDown
} from "lucide-react";

export const AdminCategoriesView: React.FC = () => {
  const { categories, saveCategory, deleteCategory, addNotification } = useApp();
  const [searchTerm, setSearchTerm] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Form State
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [displayOrder, setDisplayOrder] = useState("0");
  const [enabled, setEnabled] = useState(true);
  
  const [isSaving, setIsSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string, name: string } | null>(null);

  const resetForm = () => {
    setName("");
    setSlug("");
    setDescription("");
    setImageUrl("");
    setDisplayOrder("0");
    setEnabled(true);
    setEditingId(null);
  };

  const generateSlug = (val: string) => {
    return val
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (!editingId) {
      setSlug(generateSlug(val));
    }
  };

  const handleAddClick = () => {
    resetForm();
    setIsFormOpen(true);
  };

  const handleEditClick = (cat: ProductCategory) => {
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description || "");
    setImageUrl(cat.imageUrl || "");
    setDisplayOrder(cat.displayOrder.toString());
    setEnabled(cat.enabled);
    setEditingId(cat.id);
    setIsFormOpen(true);
  };

  const handleDeleteClick = (id: string, name: string) => {
    setDeleteConfirm({ id, name });
  };

  const confirmDelete = async () => {
    if (!deleteConfirm) return;
    try {
      await deleteCategory(deleteConfirm.id);
    } catch (err) {
      console.error("Delete error:", err);
    } finally {
      setDeleteConfirm(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !slug.trim()) return;

    // Check for duplicate slug
    const isDup = categories.some(c => c.slug.toLowerCase() === slug.trim().toLowerCase() && c.id !== editingId);
    if (isDup) {
      addNotification("Validation Error", "A category with this slug already exists. Please choose a unique slug.", "system");
      return;
    }

    setIsSaving(true);
    try {
      const category: ProductCategory = {
        id: editingId || `cat-${Date.now()}`,
        name: name.trim(),
        slug: slug.trim(),
        description: description.trim(),
        imageUrl: imageUrl.trim(),
        displayOrder: parseInt(displayOrder) || 0,
        enabled,
        createdAt: editingId ? (categories.find(c => c.id === editingId)?.createdAt || new Date().toISOString()) : new Date().toISOString()
      };
      
      await saveCategory(category);
      setIsFormOpen(false);
      resetForm();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const { isMobile } = useApp() as any; // Assuming isMobile is available in context or I'll just use a local hook if not. Actually I'll use a local hook to be safe.
  
  // Local responsive hook if not in context
  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);
  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  const isMobileLocal = windowWidth < 768;

  const filteredCategories = categories.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.slug.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="w-full bg-[#FAF9F6] pb-24 px-4 sm:px-8 min-h-screen animate-fade-in font-sans">
      <div className="max-w-7xl mx-auto pt-10 pb-6 border-b border-neutral-200 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-1.5 mb-1">
            <Sparkles size={14} className="text-[#C8A96A]" />
            <span className="text-[10px] tracking-[0.3em] text-[#C8A96A] font-bold uppercase">PRODUCT MANAGEMENT</span>
          </div>
          <h2 className="text-xl sm:text-3xl font-serif text-[#111111] tracking-[0.1em] font-bold">Product Categories</h2>
          <p className="text-xs text-neutral-500 mt-1">Organize your saree collection into logical groupings for easier customer navigation.</p>
        </div>

        <button
          onClick={handleAddClick}
          className="py-2.5 px-6 bg-[#111111] hover:bg-[#C8A96A] text-white text-[10px] tracking-widest font-bold uppercase hover:text-[#111111] transition-all flex items-center justify-center gap-2 cursor-pointer rounded shadow-sm w-full md:w-auto"
        >
          <Plus size={15} />
          <span>ADD CATEGORY</span>
        </button>
      </div>

      <div className="max-w-7xl mx-auto mt-8 bg-white border border-neutral-200 rounded-xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-neutral-100 bg-neutral-50/50 flex items-center gap-4">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-2.5 text-neutral-400" size={16} />
            <input
              type="text"
              placeholder="Search categories..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full bg-white border border-neutral-200 rounded-lg pl-9 pr-4 py-2 text-xs focus:outline-none focus:border-[#C8A96A] transition-colors"
            />
          </div>
        </div>

        {isMobileLocal ? (
          <div className="flex flex-col divide-y divide-neutral-100">
            {filteredCategories.length > 0 ? (
              filteredCategories.map(cat => (
                <div key={cat.id} className="p-4 flex items-center gap-4">
                  <div className="h-16 w-16 bg-neutral-100 rounded-lg overflow-hidden border border-neutral-200 flex items-center justify-center shrink-0">
                    {cat.imageUrl ? (
                      <img src={cat.imageUrl} alt={cat.name} className="h-full w-full object-cover" />
                    ) : (
                      <Layers size={24} className="text-neutral-300" />
                    )}
                  </div>
                  <div className="flex-grow min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-serif font-bold text-neutral-900 truncate">{cat.name}</span>
                      <span className={`text-[8px] font-bold tracking-wider px-1.5 py-0.5 rounded uppercase ${
                        cat.enabled ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
                      }`}>
                        {cat.enabled ? "ACTIVE" : "OFF"}
                      </span>
                    </div>
                    <div className="text-[10px] text-neutral-400 font-mono mt-0.5 truncate">/{cat.slug}</div>
                    <div className="flex items-center gap-3 mt-3">
                      <button
                        onClick={() => handleEditClick(cat)}
                        className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#C8A96A]"
                      >
                        <Edit2 size={12} />
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeleteClick(cat.id, cat.name)}
                        className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-red-600"
                      >
                        <Trash2 size={12} />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-12 text-center text-neutral-400 text-xs">
                No categories found.
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-neutral-50 text-[10px] tracking-widest text-neutral-500 font-bold uppercase border-b border-neutral-200">
                  <th className="px-6 py-4">Image</th>
                  <th className="px-6 py-4">Category Name</th>
                  <th className="px-6 py-4">Slug</th>
                  <th className="px-6 py-4">Order</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filteredCategories.length > 0 ? (
                  filteredCategories.map(cat => (
                    <tr key={cat.id} className="hover:bg-neutral-50/50 transition-colors group">
                      <td className="px-6 py-4">
                        <div className="h-12 w-12 bg-neutral-100 rounded-lg overflow-hidden border border-neutral-200 flex items-center justify-center">
                          {cat.imageUrl ? (
                            <img src={cat.imageUrl} alt={cat.name} className="h-full w-full object-cover" />
                          ) : (
                            <Layers size={20} className="text-neutral-300" />
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="text-sm font-serif font-bold text-neutral-900">{cat.name}</span>
                          {cat.description && <span className="text-[10px] text-neutral-400 line-clamp-1">{cat.description}</span>}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs font-mono text-neutral-500">{cat.slug}</td>
                      <td className="px-6 py-4 text-xs font-bold text-neutral-700">{cat.displayOrder}</td>
                      <td className="px-6 py-4">
                        <span className={`text-[9px] font-bold tracking-wider px-2 py-1 rounded uppercase ${
                          cat.enabled ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
                        }`}>
                          {cat.enabled ? "ENABLED" : "DISABLED"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleEditClick(cat)}
                            className="p-2 text-neutral-400 hover:text-[#C8A96A] hover:bg-[#C8A96A]/10 rounded-lg transition-all"
                            title="Edit Category"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            onClick={() => handleDeleteClick(cat.id, cat.name)}
                            className="p-2 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                            title="Delete Category"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-neutral-400 text-xs font-sans">
                      No categories found matching your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-neutral-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden animate-slide-up p-8 text-center">
            <div className="h-16 w-16 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 size={32} />
            </div>
            <h3 className="text-lg font-serif font-bold text-neutral-900 mb-2">Delete Category?</h3>
            <p className="text-xs text-neutral-500 mb-8 px-4">
              Are you sure you want to delete <span className="font-bold text-neutral-900">"{deleteConfirm.name}"</span>? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 py-3 border border-neutral-200 rounded-lg text-[10px] tracking-widest font-bold uppercase text-neutral-600 hover:bg-neutral-50 transition-all"
              >
                Cancel
              </button>
              <button 
                onClick={confirmDelete}
                className="flex-1 py-3 bg-red-600 text-white rounded-lg text-[10px] tracking-widest font-bold uppercase hover:bg-red-700 shadow-md shadow-red-200 transition-all"
              >
                Delete Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Category Form Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/40 backdrop-blur-sm animate-fade-in">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden animate-slide-up">
            <div className="p-6 border-b border-neutral-100 flex items-center justify-between">
              <h3 className="text-lg font-serif font-bold text-neutral-900">
                {editingId ? "Edit Category" : "Add New Category"}
              </h3>
              <button onClick={() => setIsFormOpen(false)} className="text-neutral-400 hover:text-neutral-600">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-5">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold tracking-widest text-neutral-500 uppercase">Category Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={e => handleNameChange(e.target.value)}
                  placeholder="e.g. Banarasi Silk"
                  className="w-full border border-neutral-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[#C8A96A] transition-colors"
                  required
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold tracking-widest text-neutral-500 uppercase">URL Slug</label>
                <input
                  type="text"
                  value={slug}
                  onChange={e => setSlug(e.target.value)}
                  placeholder="banarasi-silk"
                  className="w-full border border-neutral-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[#C8A96A] transition-colors font-mono"
                  required
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold tracking-widest text-neutral-500 uppercase">Description</label>
                <textarea
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Brief description of this collection..."
                  className="w-full border border-neutral-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[#C8A96A] transition-colors h-24 resize-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold tracking-widest text-neutral-500 uppercase">Image URL</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={imageUrl}
                    onChange={e => setImageUrl(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="flex-grow border border-neutral-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[#C8A96A] transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold tracking-widest text-neutral-500 uppercase">Display Order</label>
                  <input
                    type="number"
                    value={displayOrder}
                    onChange={e => setDisplayOrder(e.target.value)}
                    className="w-full border border-neutral-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[#C8A96A] transition-colors"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold tracking-widest text-neutral-500 uppercase">Status</label>
                  <div className="flex items-center h-[42px]">
                    <label className="flex items-center gap-2 cursor-pointer group">
                      <div className={`h-5 w-10 rounded-full transition-colors relative flex items-center px-1 ${
                        enabled ? "bg-[#C8A96A]" : "bg-neutral-200"
                      }`}>
                        <div className={`h-3 w-3 bg-white rounded-full shadow-sm transition-transform ${
                          enabled ? "translate-x-5" : "translate-x-0"
                        }`} />
                        <input type="checkbox" checked={enabled} onChange={e => setEnabled(e.target.checked)} className="hidden" />
                      </div>
                      <span className="text-xs text-neutral-700 font-medium">{enabled ? "Active" : "Disabled"}</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-5 py-2.5 text-[10px] font-bold tracking-widest text-neutral-500 hover:text-neutral-700 uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-8 py-2.5 bg-[#111111] text-white text-[10px] font-bold tracking-widest uppercase rounded hover:bg-[#C8A96A] transition-all disabled:opacity-50 flex items-center gap-2"
                >
                  {isSaving ? <span className="animate-spin h-3 w-3 border-2 border-white/30 border-t-white rounded-full" /> : <Check size={14} />}
                  <span>{editingId ? "Update Category" : "Save Category"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
