/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useApp } from "../../../core/providers/AppContext";
import { NavigationItem, ProductCategory } from "../../../types";
import { CmsIcon } from "../../../components/CmsIcon";
import { 
  Plus, Trash2, Check, AlertCircle, RefreshCw, 
  ArrowUp, ArrowDown, Copy, Smartphone, Monitor, 
  CheckCircle, History, Sparkles, Layers, Search, Eye, X,
  ExternalLink, Globe, Link2, Compass, Tag, Layers3
} from "lucide-react";

const POPULAR_ICONS = [
  { name: "Home", key: "lucide:home" },
  { name: "Search", key: "lucide:search" },
  { name: "Shopping Bag", key: "lucide:shopping-bag" },
  { name: "Heart/Wishlist", key: "lucide:heart" },
  { name: "Account/User", key: "lucide:user" },
  { name: "Grid/Categories", key: "lucide:layers" },
  { name: "Gift Card", key: "lucide:gift" },
  { name: "Offer/Discount", key: "lucide:tag" },
  { name: "Award/Rewards", key: "lucide:award" },
  { name: "Settings", key: "lucide:settings" },
  { name: "Bell/Notifications", key: "lucide:bell" },
  { name: "Support/Help", key: "lucide:help-circle" },
  { name: "Logout", key: "lucide:log-out" },
  { name: "Dashboard", key: "lucide:layout-dashboard" },
  { name: "Saree Threads", key: "lucide:activity" },
  { name: "History", key: "lucide:history" },
  { name: "Boutique Store", key: "lucide:store" },
  { name: "Map", key: "lucide:map" },
  { name: "Info", key: "lucide:info" },
  { name: "Mail", key: "lucide:mail" }
];

const STOREFRONT_PAGES = [
  { value: "home", label: "Home Page" },
  { value: "categories", label: "Catalogue / Collections" },
  { value: "search", label: "Search Page" },
  { value: "wishlist", label: "Saved Wishlist" },
  { value: "cart", label: "Shopping Bag" },
  { value: "checkout", label: "Express Checkout" },
  { value: "orders", label: "Order History & Tracking" },
  { value: "profile", label: "User Account Profile" },
  { value: "compare", label: "Compare Collection" },
  { value: "notifications", label: "Notifications Center" },
  { value: "login", label: "Customer Sign In" }
];

const CATEGORY_PRESETS = [
  { value: "banarasi-silk", label: "Banarasi Silk" },
  { value: "kanchipuram-silk", label: "Kanchipuram Silk" },
  { value: "chanderi", label: "Chanderi Cotton Silk" },
  { value: "organza", label: "Premium Organza" },
  { value: "georgette", label: "Pure Georgette" },
  { value: "chiffon", label: "Luxury Chiffon" },
  { value: "linen", label: "Premium Linen" },
  { value: "handloom", label: "Handloom Kadwa Zari" },
  { value: "jacquard", label: "Jacquard Brocade" },
  { value: "chikankari", label: "Handcrafted Chikankari" },
  { value: "new-arrivals", label: "New Arrivals" },
  { value: "best-sellers", label: "Best Sellers" },
  { value: "offers", label: "Special Offers & Discounts" }
];

const FILTER_PRESETS = [
  { value: "", label: "All Products in Category" },
  { value: "new", label: "New Arrivals Only" },
  { value: "bestseller", label: "Best Sellers Only" },
  { value: "sale", label: "On Sale / Discounted" },
  { value: "instock", label: "Ready to Ship / In Stock" }
];

const CUSTOM_ROUTE_PRESETS = [
  "/new-arrivals",
  "/offers",
  "/bridal",
  "/handloom",
  "/sale"
];

// Helper to validate URLs
const isUrlValid = (url: string) => {
  if (!url || typeof url !== "string") return false;
  return /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(url.trim());
};

export const NavigationEditor: React.FC = () => {
  const { 
    desktopHeaderNavigation, 
    mobileDrawerNavigation, 
    mobileBottomNavigation,
    updateDesktopHeaderNavigation,
    updateMobileDrawerNavigation,
    updateMobileBottomNavigation,
    addNotification,
    categories = []
  } = useApp();

  const [activeTab, setActiveTab] = useState<"desktop" | "drawer" | "bottom">("desktop");
  const [draftItems, setDraftItems] = useState<NavigationItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});
  const [editingItemId, setEditingItemId] = useState<string | null>(null);

  // Icon selector modal states
  const [iconSearch, setIconSearch] = useState("");
  const [pickingIconForId, setPickingIconForId] = useState<string | null>(null);

  // Sync draft list with selected tab collection
  useEffect(() => {
    if (activeTab === "desktop") {
      setDraftItems(JSON.parse(JSON.stringify(desktopHeaderNavigation)));
    } else if (activeTab === "drawer") {
      setDraftItems(JSON.parse(JSON.stringify(mobileDrawerNavigation)));
    } else if (activeTab === "bottom") {
      setDraftItems(JSON.parse(JSON.stringify(mobileBottomNavigation)));
    }
    setEditingItemId(null);
  }, [activeTab, desktopHeaderNavigation, mobileDrawerNavigation, mobileBottomNavigation]);

  const generateId = () => "nav-" + Math.random().toString(36).substr(2, 9);

  // Recursively update fields on a single node
  const updateFieldInTree = (nodes: NavigationItem[], id: string, fields: Partial<NavigationItem>): NavigationItem[] => {
    return nodes.map((node) => {
      if (node.id === id) {
        return { ...node, ...fields };
      }
      if (node.children && node.children.length > 0) {
        return { ...node, children: updateFieldInTree(node.children, id, fields) };
      }
      return node;
    });
  };

  // Recursively delete from tree
  const deleteFromTree = (nodes: NavigationItem[], id: string): NavigationItem[] => {
    return nodes
      .filter((node) => node.id !== id)
      .map((node) => {
        if (node.children && node.children.length > 0) {
          return { ...node, children: deleteFromTree(node.children, id) };
        }
        return node;
      });
  };

  // Recursively add nested item
  const addChildToTree = (nodes: NavigationItem[], parentId: string, child: NavigationItem): NavigationItem[] => {
    return nodes.map((node) => {
      if (node.id === parentId) {
        const children = node.children || [];
        return {
          ...node,
          children: [...children, { ...child, order: children.length + 1 }]
        };
      }
      if (node.children && node.children.length > 0) {
        return { ...node, children: addChildToTree(node.children, parentId, child) };
      }
      return node;
    });
  };

  // Recursively move item order
  const moveInTree = (nodes: NavigationItem[], id: string, direction: "up" | "down"): { success: boolean; nodes: NavigationItem[] } => {
    const index = nodes.findIndex((n) => n.id === id);
    if (index !== -1) {
      if (direction === "up" && index === 0) return { success: false, nodes };
      if (direction === "down" && index === nodes.length - 1) return { success: false, nodes };
      
      const targetIndex = direction === "up" ? index - 1 : index + 1;
      const copy = [...nodes];
      const temp = copy[index];
      copy[index] = copy[targetIndex];
      copy[targetIndex] = temp;
      
      const reordered = copy.map((node, i) => ({ ...node, order: i + 1 }));
      return { success: true, nodes: reordered };
    }
    
    let anyChildSuccess = false;
    const updated = nodes.map((node) => {
      if (node.children && node.children.length > 0) {
        const res = moveInTree(node.children, id, direction);
        if (res.success) {
          anyChildSuccess = true;
          return { ...node, children: res.nodes };
        }
      }
      return node;
    });
    
    return { success: anyChildSuccess, nodes: updated };
  };

  // Handler adapters
  const handleUpdateField = (id: string, fields: Partial<NavigationItem>) => {
    setDraftItems(prev => updateFieldInTree(prev, id, fields));
  };

  // Dedicated Link Type change handler to destroy/reset controls and set initial values
  const handleTypeChange = (id: string, newType: string) => {
    let defaultSlug = "home";
    if (newType === "internal") {
      defaultSlug = "home";
    } else if (newType === "category") {
      defaultSlug = categories && categories.length > 0 ? categories[0].slug : CATEGORY_PRESETS[0].value;
    } else if (newType === "external") {
      defaultSlug = "https://example.com";
    } else if (newType === "custom") {
      defaultSlug = "/new-arrivals";
    }

    handleUpdateField(id, {
      type: newType,
      slug: defaultSlug
    });
  };

  const handleRemove = (id: string) => {
    setDraftItems(prev => deleteFromTree(prev, id));
    if (editingItemId === id) setEditingItemId(null);
  };

  const handleMove = (id: string, direction: "up" | "down") => {
    const res = moveInTree(draftItems, id, direction);
    if (res.success) {
      setDraftItems(res.nodes);
    }
  };

  const handleAddTopLevel = () => {
    const nextOrder = draftItems.length > 0 ? Math.max(...draftItems.map(l => l.order || 0)) + 1 : 1;
    const newItem: NavigationItem = {
      id: generateId(),
      title: "New Navigation Link",
      slug: "home",
      icon: "lucide:compass",
      iconLibrary: "lucide",
      type: "internal",
      parentId: null,
      order: nextOrder,
      badge: "",
      visibility: "all",
      enabled: true,
      roles: ["everyone"],
      openInNewTab: false,
      children: []
    };
    setDraftItems(prev => [...prev, newItem]);
    setEditingItemId(newItem.id);
  };

  const handleAddChild = (parentId: string) => {
    const childItem: NavigationItem = {
      id: generateId(),
      title: "New Sub-Link",
      slug: "categories",
      icon: "lucide:layers",
      iconLibrary: "lucide",
      type: "category",
      parentId: parentId,
      order: 1,
      badge: "",
      visibility: "all",
      enabled: true,
      roles: ["everyone"],
      openInNewTab: false,
      children: []
    };
    setDraftItems(prev => addChildToTree(prev, parentId, childItem));
    setExpandedItems(prev => ({ ...prev, [parentId]: true }));
    setEditingItemId(childItem.id);
  };

  const handlePublish = async () => {
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      // Basic validations
      const validateItems = (items: NavigationItem[]) => {
        for (const item of items) {
          if (!item.title.trim()) throw new Error("All navigation items require a title.");
          if (!item.slug.trim()) throw new Error("All navigation items require a route path or target URL.");
          if (item.children && item.children.length > 0) {
            validateItems(item.children);
          }
        }
      };
      validateItems(draftItems);

      if (activeTab === "desktop") {
        await updateDesktopHeaderNavigation(draftItems);
      } else if (activeTab === "drawer") {
        await updateMobileDrawerNavigation(draftItems);
      } else if (activeTab === "bottom") {
        await updateMobileBottomNavigation(draftItems);
      }

      setSuccess("NAVIGATION RECONFIGURATION PUBLISHED LIVE SUCCESSFULLY!");
      setTimeout(() => setSuccess(""), 4000);
    } catch (err: any) {
      setError(err.message || "Failed to publish changes.");
    } finally {
      setSaving(false);
    }
  };

  const toggleExpanded = (id: string) => {
    setExpandedItems(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Render individual item configuration form
  const renderItemConfigForm = (item: NavigationItem) => {
    const normalizedType = item.type === "page" ? "internal" : (item.type || "internal");

    // All category choices (from AppContext + Fallbacks)
    const categoryOptions = [
      ...categories.map(c => ({ value: c.slug || c.id, label: c.name })),
      ...CATEGORY_PRESETS.filter(p => !categories.some(c => (c.slug || c.id) === p.value))
    ];

    return (
      <div className="pt-3 border-t border-gray-100 flex flex-col gap-4 text-left animate-fade-in">
        {/* TOP ROW: Title & Link Type */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-[9px] tracking-widest text-gray-500 uppercase font-bold block mb-1">
              Link Title
            </label>
            <input
              type="text"
              value={item.title}
              onChange={e => handleUpdateField(item.id, { title: e.target.value })}
              placeholder="e.g. Silk Sarees, New Arrivals"
              className="w-full border border-gray-200 px-3 py-1.5 text-xs focus:outline-none focus:border-luxury-gold bg-white uppercase font-bold text-luxury-black rounded-lg shadow-sm"
            />
          </div>

          <div>
            <label className="text-[9px] tracking-widest text-gray-500 uppercase font-bold block mb-1">
              Link Type
            </label>
            <select
              value={normalizedType}
              onChange={e => handleTypeChange(item.id, e.target.value)}
              className="w-full border border-gray-200 px-3 py-1.5 text-xs focus:outline-none focus:border-luxury-gold bg-white text-luxury-black font-semibold rounded-lg shadow-sm cursor-pointer"
            >
              <option value="internal">Storefront Page</option>
              <option value="category">Category Filter Link</option>
              <option value="external">External Redirect URL</option>
              <option value="custom">Custom Redirection</option>
            </select>
          </div>
        </div>

        {/* DYNAMIC CONFIGURATION PANEL (Re-rendered instantly per Link Type with 150ms animation) */}
        <div 
          key={`${item.id}-${normalizedType}`} 
          className="p-4 bg-gray-50/80 border border-luxury-border/40 rounded-xl transition-all duration-150 animate-fade-in"
        >
          {/* 1. STOREFRONT PAGE */}
          {normalizedType === "internal" && (
            <div className="flex flex-col gap-2">
              <label className="text-[9px] tracking-widest text-luxury-gold uppercase font-bold block">
                Storefront Page Selector
              </label>
              <select
                value={STOREFRONT_PAGES.some(p => p.value === item.slug) ? item.slug : "home"}
                onChange={e => handleUpdateField(item.id, { slug: e.target.value })}
                className="w-full border border-gray-300 px-3 py-2 text-xs focus:outline-none focus:border-luxury-gold bg-white font-medium text-luxury-black rounded-lg shadow-sm cursor-pointer"
              >
                {STOREFRONT_PAGES.map(page => (
                  <option key={page.value} value={page.value}>
                    {page.label} ({page.value})
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-gray-500 italic mt-0.5">
                Navigates users directly to standard internal storefront pages without reloading.
              </p>
            </div>
          )}

          {/* 2. CATEGORY FILTER LINK */}
          {normalizedType === "category" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-[9px] tracking-widest text-luxury-gold uppercase font-bold block mb-1">
                  Category Selector
                </label>
                <select
                  value={categoryOptions.some(c => c.value === item.slug) ? item.slug : categoryOptions[0]?.value || "banarasi-silk"}
                  onChange={e => handleUpdateField(item.id, { slug: e.target.value })}
                  className="w-full border border-gray-300 px-3 py-2 text-xs focus:outline-none focus:border-luxury-gold bg-white font-medium text-luxury-black rounded-lg shadow-sm cursor-pointer"
                >
                  {categoryOptions.map(cat => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[9px] tracking-widest text-gray-500 uppercase font-bold block mb-1">
                  Filter Criterion (Optional)
                </label>
                <select
                  value={item.badge?.startsWith("filter:") ? item.badge.replace("filter:", "") : ""}
                  onChange={e => {
                    const filterVal = e.target.value;
                    handleUpdateField(item.id, { 
                      badge: filterVal ? `filter:${filterVal}` : "" 
                    });
                  }}
                  className="w-full border border-gray-300 px-3 py-2 text-xs focus:outline-none focus:border-luxury-gold bg-white text-gray-700 rounded-lg shadow-sm cursor-pointer"
                >
                  {FILTER_PRESETS.map(f => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* 3. EXTERNAL REDIRECT URL */}
          {normalizedType === "external" && (
            <div className="flex flex-col gap-3">
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-[9px] tracking-widest text-luxury-gold uppercase font-bold">
                    External Redirect URL
                  </label>
                  {/* Validate URL status badge */}
                  {isUrlValid(item.slug) ? (
                    <span className="text-[9px] font-bold text-green-700 bg-green-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <CheckCircle size={10} /> Valid External URL
                    </span>
                  ) : (
                    <span className="text-[9px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <AlertCircle size={10} /> Enter valid http:// or https:// URL
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  placeholder="https://example.com"
                  value={item.slug}
                  onChange={e => handleUpdateField(item.id, { slug: e.target.value })}
                  className="w-full border border-gray-300 px-3 py-2 text-xs font-mono focus:outline-none focus:border-luxury-gold bg-white text-gray-800 rounded-lg shadow-sm"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id={`open-new-tab-${item.id}`}
                  checked={!!item.openInNewTab}
                  onChange={e => handleUpdateField(item.id, { openInNewTab: e.target.checked })}
                  className="rounded border-gray-300 text-luxury-gold focus:ring-luxury-gold h-4 w-4 cursor-pointer"
                />
                <label htmlFor={`open-new-tab-${item.id}`} className="text-[10px] font-bold text-gray-700 uppercase tracking-wider cursor-pointer">
                  Open in New Browser Tab
                </label>
              </div>
            </div>
          )}

          {/* 4. CUSTOM REDIRECTION */}
          {normalizedType === "custom" && (
            <div className="flex flex-col gap-3">
              <div>
                <label className="text-[9px] tracking-widest text-luxury-gold uppercase font-bold block mb-1">
                  Custom Route / Path
                </label>
                <input
                  type="text"
                  placeholder="/new-arrivals"
                  value={item.slug}
                  onChange={e => {
                    let val = e.target.value;
                    if (val && !val.startsWith("/") && !val.startsWith("http")) {
                      val = "/" + val;
                    }
                    handleUpdateField(item.id, { slug: val });
                  }}
                  className="w-full border border-gray-300 px-3 py-2 text-xs font-mono focus:outline-none focus:border-luxury-gold bg-white text-gray-800 rounded-lg shadow-sm"
                />
              </div>

              {/* Preset Route Chips */}
              <div>
                <span className="text-[8px] uppercase tracking-wider text-gray-400 font-bold block mb-1">
                  Quick Route Presets:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {CUSTOM_ROUTE_PRESETS.map(route => (
                    <button
                      key={route}
                      type="button"
                      onClick={() => handleUpdateField(item.id, { slug: route })}
                      className={`px-2.5 py-1 text-[9px] font-mono rounded-md border transition-all cursor-pointer ${
                        item.slug === route
                          ? "bg-luxury-black text-white border-luxury-black font-bold"
                          : "bg-white text-gray-600 border-gray-200 hover:border-luxury-gold hover:text-luxury-black"
                      }`}
                    >
                      {route}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* BOTTOM ROW: Secondary Settings (Icon, Visibility, Badges, Enabled) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          <div>
            <label className="text-[8px] tracking-widest text-gray-400 uppercase font-bold block mb-1">
              Icon Library Prefix
            </label>
            <select
              value={item.iconLibrary || "lucide"}
              onChange={e => handleUpdateField(item.id, { iconLibrary: e.target.value as any })}
              className="w-full border border-gray-200 px-2 py-1.5 text-xs focus:outline-none focus:border-luxury-gold bg-white text-luxury-black rounded cursor-pointer"
            >
              <option value="lucide">Lucide Icons</option>
              <option value="iconify">Iconify Web Icons</option>
            </select>
          </div>

          <div>
            <label className="text-[8px] tracking-widest text-gray-400 uppercase font-bold block mb-1">
              Custom Icon Name
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. lucide:home, material-symbols:home"
                value={item.icon || ""}
                onChange={e => handleUpdateField(item.id, { icon: e.target.value })}
                className="flex-1 border border-gray-200 px-2.5 py-1.5 text-xs focus:outline-none focus:border-luxury-gold bg-white text-gray-700 rounded"
              />
              <button
                type="button"
                onClick={() => setPickingIconForId(item.id)}
                className="px-3 py-1 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black text-[9px] font-sans font-bold tracking-wider uppercase transition-colors rounded cursor-pointer"
              >
                Browse Icons
              </button>
            </div>
          </div>

          <div>
            <label className="text-[8px] tracking-widest text-gray-400 uppercase font-bold block mb-1">
              Dynamic Badge Binding
            </label>
            <select
              value={item.badge?.startsWith("filter:") ? "" : (item.badge || "")}
              onChange={e => handleUpdateField(item.id, { badge: e.target.value })}
              className="w-full border border-gray-200 px-2 py-1.5 text-xs focus:outline-none focus:border-luxury-gold bg-white text-luxury-black rounded cursor-pointer"
            >
              <option value="">None (No badge)</option>
              <option value="cart">Cart Count Badge</option>
              <option value="wishlist">Wishlist Count Badge</option>
              <option value="NEW">"NEW" Label</option>
              <option value="HOT">"HOT" Label</option>
              <option value="OFFER">"OFFER" Label</option>
            </select>
          </div>

          <div>
            <label className="text-[8px] tracking-widest text-gray-400 uppercase font-bold block mb-1">
              Device Visibility
            </label>
            <select
              value={item.visibility || "all"}
              onChange={e => handleUpdateField(item.id, { visibility: e.target.value })}
              className="w-full border border-gray-200 px-2 py-1.5 text-xs focus:outline-none focus:border-luxury-gold bg-white text-luxury-black rounded cursor-pointer"
            >
              <option value="all">All Devices</option>
              <option value="desktop">Desktop Only</option>
              <option value="mobile">Mobile Only</option>
            </select>
          </div>

          <div className="flex items-center gap-6 md:col-span-2 pt-3">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={item.enabled !== false}
                onChange={e => handleUpdateField(item.id, { enabled: e.target.checked })}
                className="rounded border-gray-300 text-luxury-gold focus:ring-luxury-gold h-4 w-4"
              />
              <span className="text-[10px] tracking-wider text-gray-700 font-bold uppercase">
                Link Enabled
              </span>
            </label>
          </div>
        </div>
      </div>
    );
  };

  // Recursive menu item tree rendering
  const renderItemTree = (item: NavigationItem, level: number = 0) => {
    const isEditing = editingItemId === item.id;
    const hasChildren = item.children && item.children.length > 0;
    const isExpanded = !!expandedItems[item.id];

    return (
      <div 
        key={item.id} 
        className="flex flex-col gap-2 p-1"
        style={{ paddingLeft: level > 0 ? `${Math.min(level * 20, 60)}px` : "0px" }}
      >
        <div className={`p-4 bg-white border ${isEditing ? "border-luxury-gold ring-1 ring-luxury-gold/30" : "border-gray-150"} rounded-xl shadow-sm transition-all flex flex-col gap-3`}>
          {/* Node Summary Row */}
          <div className="flex flex-wrap justify-between items-center gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-luxury-gold shrink-0">
                <CmsIcon name={item.icon || "lucide:compass"} size={16} />
              </span>
              <span className="font-serif font-bold text-xs tracking-wider text-luxury-black truncate uppercase">
                {item.title || "UNTITLED LINK"}
              </span>
              <span className="text-[9px] font-mono bg-gray-100 text-gray-600 px-2 py-0.5 rounded uppercase font-bold shrink-0 border border-gray-200">
                {item.type || "internal"}
              </span>
              {!item.enabled && (
                <span className="text-[8px] bg-red-50 text-red-600 px-1.5 py-0.5 rounded uppercase font-extrabold tracking-wider border border-red-200 shrink-0">
                  DISABLED
                </span>
              )}
              {item.badge && !item.badge.startsWith("filter:") && (
                <span className="text-[8px] bg-luxury-gold/15 text-luxury-gold px-1.5 py-0.5 rounded font-bold uppercase shrink-0">
                  {item.badge}
                </span>
              )}
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-1.5 ml-auto shrink-0">
              <button
                type="button"
                onClick={() => toggleExpanded(item.id)}
                className="p-1 px-2 text-[9px] font-bold text-gray-500 hover:text-luxury-gold uppercase tracking-wider hover:bg-gray-50 rounded cursor-pointer"
              >
                {hasChildren ? `Sub-Links (${item.children.length})` : "Add Sub-Link"}
              </button>

              <button
                type="button"
                onClick={() => setEditingItemId(isEditing ? null : item.id)}
                className={`p-1 px-2.5 text-[9px] font-bold uppercase tracking-wider rounded-md cursor-pointer transition-colors ${
                  isEditing 
                    ? "bg-luxury-cream text-luxury-gold border border-luxury-gold/30" 
                    : "text-gray-600 hover:text-luxury-black hover:bg-gray-100"
                }`}
              >
                {isEditing ? "Close" : "Configure"}
              </button>

              <div className="flex items-center border-l border-gray-100 pl-1.5 gap-0.5">
                <button
                  type="button"
                  onClick={() => handleMove(item.id, "up")}
                  className="p-1 text-gray-400 hover:text-luxury-gold hover:bg-gray-50 rounded cursor-pointer"
                  title="Move Up"
                >
                  <ArrowUp size={12} />
                </button>
                <button
                  type="button"
                  onClick={() => handleMove(item.id, "down")}
                  className="p-1 text-gray-400 hover:text-luxury-gold hover:bg-gray-50 rounded cursor-pointer"
                  title="Move Down"
                >
                  <ArrowDown size={12} />
                </button>
              </div>

              <div className="flex items-center border-l border-gray-100 pl-1.5 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    const clone: NavigationItem = JSON.parse(JSON.stringify(item));
                    clone.id = generateId();
                    clone.title += " (COPY)";
                    setDraftItems(prev => [...prev, clone]);
                    addNotification("Link Duplicated", `Duplicated ${item.title}`, "system");
                  }}
                  className="p-1 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded cursor-pointer"
                  title="Duplicate link"
                >
                  <Copy size={12} />
                </button>
                <button
                  type="button"
                  onClick={() => handleRemove(item.id)}
                  className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded cursor-pointer"
                  title="Delete item"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          </div>

          {/* Dynamic Configuration Form */}
          {isEditing && renderItemConfigForm(item)}
        </div>

        {/* Nested item recursion list */}
        {(hasChildren || isExpanded) && (
          <div className="flex flex-col gap-2 mt-1.5 border-l-2 border-luxury-gold/20 ml-3">
            {item.children && item.children.map((sub) => renderItemTree(sub, level + 1))}
            <div className="p-1">
              <button
                type="button"
                onClick={() => handleAddChild(item.id)}
                className="py-1.5 px-3 border border-dashed border-gray-300 hover:border-luxury-gold text-gray-500 hover:text-luxury-black rounded-lg text-[9px] tracking-wider font-bold uppercase transition-colors flex items-center gap-1.5 bg-gray-50/50 cursor-pointer"
              >
                <Plus size={11} />
                <span>Add nested item under "{item.title}"</span>
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-full flex flex-col gap-6 animate-fade-in text-left font-sans">
      {/* Messages */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center gap-3 text-xs font-semibold shadow-sm">
          <AlertCircle size={16} className="text-red-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 bg-green-50 border border-green-200 text-green-800 rounded-xl flex items-center gap-3 text-xs font-semibold shadow-sm">
          <Check size={16} className="text-green-600 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Title block */}
      <div className="bg-gray-900 text-white p-5 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border border-luxury-black shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[9px] tracking-widest text-luxury-gold font-bold uppercase bg-luxury-gold/10 px-2.5 py-1 rounded">
              Unified CMS DB
            </span>
            <span className="text-gray-400 font-mono text-[10px]">Real-time Storefront Synchronization</span>
          </div>
          <h3 className="text-base font-serif font-bold text-white tracking-widest mt-1">
            CMS NAVIGATION SYSTEM CONTROL
          </h3>
        </div>

        <div className="flex gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={handlePublish}
            className="w-full sm:w-auto px-6 py-2.5 bg-luxury-gold text-luxury-black font-serif tracking-widest font-bold uppercase transition-transform hover:scale-[1.02] shadow-md rounded-lg text-xs cursor-pointer"
            disabled={saving}
          >
            {saving ? "Publishing..." : "Publish Live Menu"}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 flex flex-wrap gap-1 bg-white p-2.5 rounded-2xl shadow-sm border border-luxury-border/30">
        <button
          type="button"
          onClick={() => setActiveTab("desktop")}
          className={`px-4 py-2 text-[10px] tracking-widest font-bold uppercase rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === "desktop" ? "bg-luxury-black text-white shadow" : "text-gray-500 hover:text-luxury-black hover:bg-gray-50"
          }`}
        >
          <Monitor size={12} />
          <span>Desktop Header</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("drawer")}
          className={`px-4 py-2 text-[10px] tracking-widest font-bold uppercase rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === "drawer" ? "bg-luxury-black text-white shadow" : "text-gray-500 hover:text-luxury-black hover:bg-gray-50"
          }`}
        >
          <Layers size={12} />
          <span>Mobile Drawer</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("bottom")}
          className={`px-4 py-2 text-[10px] tracking-widest font-bold uppercase rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === "bottom" ? "bg-luxury-black text-white shadow" : "text-gray-500 hover:text-luxury-black hover:bg-gray-50"
          }`}
        >
          <Smartphone size={12} />
          <span>Mobile Bottom Navigation</span>
        </button>
      </div>

      {/* Editing Area */}
      <div className="bg-gray-50/50 p-4 sm:p-6 border border-luxury-border/40 rounded-2xl shadow-sm flex flex-col gap-4">
        <div className="flex justify-between items-center pb-2 border-b border-gray-200">
          <h4 className="text-xs font-serif font-bold text-luxury-black uppercase tracking-widest">
            {activeTab === "desktop" && "Desktop Header Links Tree"}
            {activeTab === "drawer" && "Mobile Drawer Link Tree"}
            {activeTab === "bottom" && "Mobile Bottom Buttons Tree"}
          </h4>
          <button
            type="button"
            onClick={handleAddTopLevel}
            className="py-1.5 px-3 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black font-sans text-[10px] font-bold tracking-widest uppercase transition-all rounded-lg flex items-center gap-1.5 cursor-pointer"
          >
            <Plus size={12} />
            <span>Add Top Link</span>
          </button>
        </div>

        {draftItems.length === 0 ? (
          <div className="py-16 text-center text-xs text-gray-400 font-sans">
            No links configured yet. Click "Add Top Link" to build your menu!
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {draftItems
              .sort((a, b) => (a.order || 0) - (b.order || 0))
              .map(item => renderItemTree(item))}
          </div>
        )}
      </div>

      {/* POPUP: SEARCHABLE ICON PICKER */}
      {pickingIconForId && (
        <div className="fixed inset-0 z-55 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] text-left">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="font-serif font-bold text-sm tracking-wider text-luxury-black uppercase flex items-center gap-2">
                <Sparkles size={16} className="text-luxury-gold" />
                <span>Select Professional Icon</span>
              </h3>
              <button 
                onClick={() => setPickingIconForId(null)}
                className="p-1.5 text-gray-400 hover:text-luxury-black hover:bg-gray-50 rounded-lg transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-4 border-b border-gray-100 flex gap-2">
              <div className="relative flex-1">
                <Search size={14} className="absolute left-3 top-3 text-gray-400" />
                <input
                  type="text"
                  placeholder="Type to search icons (e.g., home, bag, gift, layers)..."
                  value={iconSearch}
                  onChange={e => setIconSearch(e.target.value)}
                  className="w-full border border-gray-200 pl-9 pr-4 py-2 text-xs focus:outline-none focus:border-luxury-gold rounded-lg"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 grid grid-cols-4 gap-3 bg-gray-50">
              {/* Dynamic Search Preview */}
              {iconSearch.trim() && (
                <div className="col-span-4 bg-white p-4 rounded-xl border border-luxury-gold/30 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-luxury-gold bg-luxury-cream p-2.5 rounded-lg">
                      <CmsIcon name={iconSearch} size={20} />
                    </span>
                    <div className="flex flex-col">
                      <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Dynamic Preview</span>
                      <span className="text-xs font-mono font-bold text-luxury-black">{iconSearch}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (pickingIconForId) {
                        handleUpdateField(pickingIconForId, { icon: iconSearch });
                      }
                      setPickingIconForId(null);
                      setIconSearch("");
                    }}
                    className="px-3.5 py-1.5 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black text-[10px] font-sans font-bold tracking-wider uppercase transition-colors rounded-lg cursor-pointer"
                  >
                    Select Icon
                  </button>
                </div>
              )}

              {/* Popular list */}
              <div className="col-span-4 text-[9px] font-sans font-bold tracking-wider text-gray-400 uppercase mt-2">
                Popular Handpicked Presets:
              </div>

              {POPULAR_ICONS.filter(ico => 
                ico.name.toLowerCase().includes(iconSearch.toLowerCase()) ||
                ico.key.toLowerCase().includes(iconSearch.toLowerCase())
              ).map((ico) => (
                <button
                  key={ico.key}
                  type="button"
                  onClick={() => {
                    if (pickingIconForId) {
                      handleUpdateField(pickingIconForId, { icon: ico.key });
                    }
                    setPickingIconForId(null);
                    setIconSearch("");
                  }}
                  className="bg-white hover:bg-luxury-cream border border-gray-150 hover:border-luxury-gold p-3 rounded-xl flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer group"
                >
                  <span className="text-gray-500 group-hover:text-luxury-gold transition-colors">
                    <CmsIcon name={ico.key} size={20} />
                  </span>
                  <span className="text-[9px] font-medium text-gray-600 group-hover:text-luxury-black truncate max-w-full">
                    {ico.name}
                  </span>
                </button>
              ))}
            </div>

            <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 text-center text-[10px] text-gray-400 font-mono">
              Pro tip: You can enter any valid Lucide or Material Symbols ID as a prefix (e.g., lucide:heart).
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

