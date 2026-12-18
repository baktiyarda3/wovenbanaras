import React, { useState, useRef } from "react";
import { useApp } from "../../core/providers/AppContext";
import { Theme, DEFAULT_THEMES, ThemeColors, ThemeFonts } from "../../core/services/themeService";
import { 
  Paintbrush, 
  Check, 
  Eye, 
  Copy, 
  Trash2, 
  Edit, 
  Download, 
  Upload, 
  Plus, 
  RotateCcw, 
  Sliders, 
  Palette, 
  Type, 
  Square, 
  Save, 
  X, 
  FileJson,
  Info
} from "lucide-react";

export default function ThemeManager() {
  const {
    activeThemeName,
    previewThemeName,
    customThemes,
    currentThemeConfig,
    previewTheme,
    clearThemePreview,
    applyTheme,
    saveCustomTheme,
    deleteCustomTheme,
    addNotification
  } = useApp();

  const [activeTab, setActiveTab] = useState<"collection" | "editor" | "import-export">("collection");
  
  // Theme Editor State
  const [editingTheme, setEditingTheme] = useState<Theme | null>(null);
  const [isNewTheme, setIsNewTheme] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Available luxurious fonts for selection
  const SANS_FONTS = [
    { name: "System Sans-Serif", value: '"Helvetica Neue", Arial, "Inter", system-ui, sans-serif' },
    { name: "Plus Jakarta Sans", value: '"Plus Jakarta Sans", "Inter", sans-serif' },
    { name: "Outfit Sans", value: '"Outfit", "Inter", sans-serif' },
    { name: "Space Grotesk", value: '"Space Grotesk", "Inter", sans-serif' },
    { name: "Inter", value: '"Inter", sans-serif' }
  ];

  const SERIF_FONTS = [
    { name: "Georgia", value: '"Georgia", "Cormorant Garamond", serif' },
    { name: "Cormorant Garamond", value: '"Cormorant Garamond", "Georgia", serif' },
    { name: "Playfair Display", value: '"Playfair Display", "Georgia", serif' },
    { name: "Cinzel Decorative", value: '"Cinzel", "Georgia", serif' },
    { name: "Cormorant Infant", value: '"Cormorant Infant", "Georgia", serif' }
  ];

  // Helper: Create an empty theme template
  const createEmptyThemeTemplate = (): Theme => {
    const id = `custom-theme-${Date.now()}`;
    return {
      id,
      name: "My Custom Theme",
      description: "A customized premium aesthetic for Woven Banaras storefront.",
      isCustom: true,
      colors: {
        luxuryBlack: "#111111",
        luxuryGold: "#C8A96A",
        luxuryGoldLight: "#DFCDA6",
        luxuryCream: "#FAF9F6",
        luxuryGrayDark: "#222222",
        luxuryGrayLight: "#F9F9F9",
        luxuryBorder: "#E5E5E5"
      },
      fonts: {
        sans: '"Plus Jakarta Sans", "Inter", sans-serif',
        serif: '"Cormorant Garamond", "Georgia", serif'
      },
      buttonStyle: "modern",
      cardStyle: "bordered-shadow",
      borderRadius: 8,
      iconStyle: "medium",
      headerStyle: "classic",
      footerStyle: "classic"
    };
  };

  // Handlers
  const handleResetToDefault = async () => {
    const confirmReset = window.confirm("Restore the original Woven Banaras storefront design?");
    if (confirmReset) {
      await applyTheme("Woven Banaras Default");
      addNotification("Storefront Reset", "Successfully restored the original Woven Banaras storefront design.", "system");
    }
  };

  const handlePreview = (theme: Theme) => {
    previewTheme(theme.name);
    addNotification("Theme Preview Active", `The storefront is now temporarily styled as '${theme.name}' for your admin session.`, "system", true);
  };

  const handleApply = async (theme: Theme) => {
    const confirmApply = window.confirm(`Apply theme '${theme.name}'? This will immediately style the live storefront for all customers.`);
    if (confirmApply) {
      await applyTheme(theme.name);
      addNotification("Theme Applied", `Storefront successfully styled with '${theme.name}'.`, "system");
    }
  };

  const handleDuplicate = async (theme: Theme) => {
    const id = `custom-theme-${Date.now()}`;
    const duplicate: Theme = {
      ...theme,
      id,
      name: `Copy of ${theme.name}`,
      description: `A customized copy of ${theme.name}.`,
      isCustom: true
    };
    await saveCustomTheme(duplicate);
    addNotification("Theme Duplicated", `'${theme.name}' copied into custom themes as '${duplicate.name}'.`, "system");
    // Switch to editing this duplicate directly
    setEditingTheme(duplicate);
    setIsNewTheme(false);
    setActiveTab("editor");
  };

  const handleDelete = async (theme: Theme) => {
    const confirmDelete = window.confirm(`Are you sure you want to permanently delete '${theme.name}'? This action cannot be undone.`);
    if (confirmDelete) {
      await deleteCustomTheme(theme.id);
      addNotification("Theme Deleted", `'${theme.name}' removed from your collection.`, "system");
    }
  };

  const handleEditInit = (theme: Theme) => {
    setEditingTheme(JSON.parse(JSON.stringify(theme))); // Deep clone
    setIsNewTheme(false);
    setActiveTab("editor");
  };

  const handleCreateInit = () => {
    setEditingTheme(createEmptyThemeTemplate());
    setIsNewTheme(true);
    setActiveTab("editor");
  };

  const handleSaveTheme = async () => {
    if (!editingTheme) return;
    if (!editingTheme.name.trim()) {
      alert("Please provide a name for your custom theme.");
      return;
    }
    await saveCustomTheme(editingTheme);
    addNotification("Theme Saved", `Custom theme '${editingTheme.name}' saved successfully.`, "system");
    setActiveTab("collection");
    setEditingTheme(null);
  };

  // Color & design fields updater
  const updateColor = (colorKey: keyof ThemeColors, value: string) => {
    if (!editingTheme) return;
    setEditingTheme({
      ...editingTheme,
      colors: {
        ...editingTheme.colors,
        [colorKey]: value
      }
    });
  };

  const updateFont = (fontKey: keyof ThemeFonts, value: string) => {
    if (!editingTheme) return;
    setEditingTheme({
      ...editingTheme,
      fonts: {
        ...editingTheme.fonts,
        [fontKey]: value
      }
    });
  };

  // Export Theme as JSON file
  const handleExportTheme = (theme: Theme) => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(theme, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `${theme.name.toLowerCase().replace(/\s+/g, '-')}-theme.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    addNotification("Theme Exported", `Theme configuration file for '${theme.name}' downloaded.`, "system", true);
  };

  // Import Theme from JSON file
  const handleImportTheme = (event: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    const file = event.target.files?.[0];
    if (!file) return;

    fileReader.onload = async (e) => {
      try {
        const parsedTheme = JSON.parse(e.target?.result as string);
        
        // Simple validation
        if (!parsedTheme.name || !parsedTheme.colors || !parsedTheme.fonts) {
          alert("Invalid theme JSON file. Make sure the file contains theme name, colors and fonts.");
          return;
        }

        const id = `custom-theme-${Date.now()}`;
        const newTheme: Theme = {
          ...parsedTheme,
          id,
          name: `${parsedTheme.name} (Imported)`,
          isCustom: true
        };

        await saveCustomTheme(newTheme);
        addNotification("Theme Imported", `'${newTheme.name}' successfully imported.`, "system");
        setActiveTab("collection");
        if (fileInputRef.current) fileInputRef.current.value = "";
      } catch (err) {
        alert("Error parsing theme JSON. Please check file formatting.");
      }
    };
    fileReader.readAsText(file);
  };

  const allThemes = [...DEFAULT_THEMES, ...customThemes];

  return (
    <div className="p-6 max-w-7xl mx-auto font-sans text-luxury-black bg-luxury-gray-light/10" id="theme-manager-panel">
      {/* Dynamic Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8 border-b border-luxury-border/60 pb-6">
        <div>
          <h1 className="text-2xl font-serif tracking-widest font-bold uppercase mb-1">
            Theme Studio
          </h1>
          <p className="text-[11px] uppercase tracking-widest text-neutral-400">
            Design, preview and publish luxury styles across the entire digital boutique.
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <button
            onClick={handleResetToDefault}
            className="flex items-center gap-2 px-4 py-2 border border-luxury-gold text-luxury-black bg-luxury-cream hover:bg-luxury-gold hover:text-luxury-black transition-all text-[10px] tracking-widest font-bold uppercase cursor-pointer"
          >
            <RotateCcw size={12} className="text-luxury-gold hover:text-inherit" />
            Reset to Default Theme
          </button>

          {previewThemeName && (
            <button
              onClick={clearThemePreview}
              className="flex items-center gap-2 px-4 py-2 border border-red-200 bg-red-50 text-red-700 text-[10px] tracking-widest font-bold uppercase hover:bg-red-100 transition-colors cursor-pointer"
            >
              <RotateCcw size={12} />
              Reset Preview Mode
            </button>
          )}

          {activeTab !== "editor" && (
            <button
              onClick={handleCreateInit}
              className="flex items-center gap-2 px-4 py-2 bg-luxury-black text-white hover:bg-luxury-gold hover:text-luxury-black transition-all text-[10px] tracking-widest font-bold uppercase cursor-pointer"
            >
              <Plus size={14} />
              Create Custom Theme
            </button>
          )}
        </div>
      </div>

      {/* Tabs Menu */}
      <div className="flex gap-1 border-b border-luxury-border/40 mb-8 overflow-x-auto">
        <button
          onClick={() => setActiveTab("collection")}
          className={`px-6 py-3 text-[10px] tracking-[0.2em] font-bold uppercase border-b-2 transition-all ${
            activeTab === "collection"
              ? "border-luxury-gold text-luxury-black bg-luxury-gray-light/30"
              : "border-transparent text-neutral-400 hover:text-luxury-black"
          }`}
        >
          🎨 Theme Collection ({allThemes.length})
        </button>
        {editingTheme && (
          <button
            onClick={() => setActiveTab("editor")}
            className={`px-6 py-3 text-[10px] tracking-[0.2em] font-bold uppercase border-b-2 transition-all ${
              activeTab === "editor"
                ? "border-luxury-gold text-luxury-black bg-luxury-gray-light/30"
                : "border-transparent text-neutral-400 hover:text-luxury-black"
            }`}
          >
            ⚙️ {isNewTheme ? "New Theme Designer" : `Designer: ${editingTheme.name}`}
          </button>
        )}
        <button
          onClick={() => setActiveTab("import-export")}
          className={`px-6 py-3 text-[10px] tracking-[0.2em] font-bold uppercase border-b-2 transition-all ${
            activeTab === "import-export"
              ? "border-luxury-gold text-luxury-black bg-luxury-gray-light/30"
              : "border-transparent text-neutral-400 hover:text-luxury-black"
          }`}
        >
          🔄 Import / Export
        </button>
      </div>

      {/* Tab Content: Themes Collection */}
      {activeTab === "collection" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {allThemes.map((theme) => {
            const isActive = activeThemeName.toLowerCase() === theme.name.toLowerCase();
            const isPreviewing = previewThemeName?.toLowerCase() === theme.name.toLowerCase();

            return (
              <div 
                key={theme.id}
                className={`relative flex flex-col bg-white border p-6 transition-all duration-300 ${
                  isActive 
                    ? "border-luxury-gold ring-1 ring-luxury-gold shadow-lg" 
                    : isPreviewing 
                    ? "border-amber-400 ring-1 ring-amber-400/40 shadow-md border-dashed" 
                    : "border-luxury-border/60 hover:shadow-md hover:border-neutral-400"
                }`}
              >
                {/* Active/Preview Tags */}
                <div className="absolute top-4 right-4 flex gap-1.5 z-10">
                  {isActive && (
                    <span className="bg-luxury-gold text-luxury-black text-[8px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-sm shadow-sm">
                      CURRENT THEME
                    </span>
                  )}
                  {isPreviewing && (
                    <span className="bg-amber-400 text-neutral-900 text-[8px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full animate-pulse">
                      Session Previewing
                    </span>
                  )}
                  {theme.isCustom ? (
                    <span className="bg-purple-100 text-purple-800 border border-purple-200 text-[8px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full">
                      Custom Theme
                    </span>
                  ) : (
                    <span className="bg-neutral-100 text-neutral-600 border border-neutral-200 text-[8px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full">
                      Built-in
                    </span>
                  )}
                </div>

                {/* Body details */}
                <div className="mt-2 mb-4">
                  <h3 className="text-sm tracking-widest font-serif font-bold uppercase mb-1.5 text-luxury-black pr-16">
                    {theme.name}
                  </h3>
                  <p className="text-[10px] text-neutral-400 uppercase tracking-wider font-mono mb-3">
                    ID: {theme.id}
                  </p>
                  <p className="text-[11px] text-neutral-500 leading-relaxed min-h-[48px]">
                    {theme.description}
                  </p>
                </div>

                {/* Color swatches */}
                <div className="border-t border-luxury-border/40 pt-4 mb-4">
                  <h4 className="text-[8px] uppercase tracking-[0.2em] font-bold text-neutral-400 mb-2">
                    Palette Swatches
                  </h4>
                  <div className="flex gap-2">
                    <div 
                      title={`Primary (Luxury Black): ${theme.colors.luxuryBlack}`}
                      className="w-5 h-5 rounded-full border border-neutral-200" 
                      style={{ backgroundColor: theme.colors.luxuryBlack }}
                    />
                    <div 
                      title={`Secondary (Luxury Gold): ${theme.colors.luxuryGold}`}
                      className="w-5 h-5 rounded-full border border-neutral-200" 
                      style={{ backgroundColor: theme.colors.luxuryGold }}
                    />
                    <div 
                      title={`Accent (Luxury Gold Light): ${theme.colors.luxuryGoldLight}`}
                      className="w-5 h-5 rounded-full border border-neutral-200" 
                      style={{ backgroundColor: theme.colors.luxuryGoldLight }}
                    />
                    <div 
                      title={`Cream Background: ${theme.colors.luxuryCream}`}
                      className="w-5 h-5 rounded-full border border-neutral-200" 
                      style={{ backgroundColor: theme.colors.luxuryCream }}
                    />
                    <div 
                      title={`Dark Gray Surface: ${theme.colors.luxuryGrayDark}`}
                      className="w-5 h-5 rounded-full border border-neutral-200" 
                      style={{ backgroundColor: theme.colors.luxuryGrayDark }}
                    />
                    <div 
                      title={`Light Gray Surface: ${theme.colors.luxuryGrayLight}`}
                      className="w-5 h-5 rounded-full border border-neutral-200" 
                      style={{ backgroundColor: theme.colors.luxuryGrayLight }}
                    />
                  </div>
                </div>

                {/* Style attributes */}
                <div className="grid grid-cols-2 gap-2 text-[10px] bg-luxury-gray-light/30 p-2.5 rounded mb-5 border border-luxury-border/30">
                  <div>
                    <span className="text-neutral-400 font-mono">Radius:</span>{" "}
                    <span className="font-bold">{theme.borderRadius}px</span>
                  </div>
                  <div>
                    <span className="text-neutral-400 font-mono">Button:</span>{" "}
                    <span className="font-bold uppercase tracking-wider text-[8px]">{theme.buttonStyle}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-neutral-400 font-mono">Fonts:</span>{" "}
                    <span className="font-serif italic text-[9px]">
                      {theme.fonts.serif.split(",")[0].replace(/"/g, '')}
                    </span>
                  </div>
                </div>

                {/* Operations buttons */}
                <div className="mt-auto flex flex-col gap-2 border-t border-luxury-border/40 pt-4">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handlePreview(theme)}
                      className={`flex items-center justify-center gap-1.5 py-1.5 border text-[9px] font-bold tracking-widest uppercase transition-all hover:bg-neutral-50 cursor-pointer ${
                        isPreviewing ? "bg-amber-50 border-amber-300 text-amber-800" : "border-neutral-200 text-luxury-black"
                      }`}
                    >
                      <Eye size={11} />
                      Preview
                    </button>
                    <button
                      onClick={() => handleApply(theme)}
                      disabled={isActive}
                      className={`flex items-center justify-center gap-1.5 py-1.5 text-[9px] font-bold tracking-widest uppercase transition-all cursor-pointer ${
                        isActive 
                          ? "bg-neutral-100 text-neutral-400 border border-transparent cursor-not-allowed" 
                          : "bg-luxury-black text-white hover:bg-luxury-gold hover:text-luxury-black"
                      }`}
                    >
                      <Check size={11} />
                      Apply
                    </button>
                  </div>

                  {theme.isCustom && (
                    <div className="flex justify-between items-center gap-2 mt-1 border-t border-neutral-100 pt-2">
                      <button
                        onClick={() => handleDuplicate(theme)}
                        className="flex items-center gap-1 text-[9px] tracking-widest uppercase text-neutral-500 hover:text-luxury-black transition-colors"
                      >
                        <Copy size={11} />
                        Duplicate
                      </button>

                      <div className="flex gap-3">
                        <button
                          onClick={() => handleExportTheme(theme)}
                          className="flex items-center gap-1 text-[9px] tracking-widest uppercase text-neutral-500 hover:text-luxury-black transition-colors"
                          title="Export JSON Configuration File"
                        >
                          <Download size={11} />
                          Export
                        </button>

                        <button
                          onClick={() => handleEditInit(theme)}
                          className="flex items-center gap-1 text-[9px] tracking-widest uppercase text-blue-600 hover:text-blue-800 transition-colors"
                        >
                          <Edit size={11} />
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(theme)}
                          className="flex items-center gap-1 text-[9px] tracking-widest uppercase text-red-600 hover:text-red-800 transition-colors"
                        >
                          <Trash2 size={11} />
                          Delete
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab Content: Advanced Custom Theme Designer / Editor */}
      {activeTab === "editor" && editingTheme && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Designer Form Panel (Left) */}
          <div className="lg:col-span-7 bg-white border border-luxury-border/60 p-6 md:p-8 flex flex-col gap-6">
            <div className="flex justify-between items-center border-b border-luxury-border/40 pb-4">
              <div>
                <h2 className="font-serif text-lg tracking-widest font-bold uppercase">
                  {isNewTheme ? "Create Custom Theme" : `Editing: ${editingTheme.name}`}
                </h2>
                <p className="text-[10px] uppercase text-neutral-400 tracking-wider">
                  Tailor the palette, typography metrics, and structural assets.
                </p>
              </div>
              <button 
                onClick={() => { setActiveTab("collection"); setEditingTheme(null); }}
                className="p-1 text-neutral-400 hover:text-luxury-black"
              >
                <X size={18} />
              </button>
            </div>

            {/* Base Settings */}
            <div className="flex flex-col gap-4">
              <h3 className="text-[10px] tracking-widest uppercase font-bold text-neutral-400 flex items-center gap-1">
                <Sliders size={12} />
                Theme Identity & Information
              </h3>
              
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-[10px] uppercase tracking-widest font-bold text-neutral-500 mb-1.5">
                    Theme Display Name *
                  </label>
                  <input
                    type="text"
                    value={editingTheme.name}
                    onChange={(e) => setEditingTheme({ ...editingTheme, name: e.target.value })}
                    placeholder="E.g. Festive Silk Crimson"
                    className="w-full px-4 py-2 border border-luxury-border/60 text-xs focus:border-luxury-gold focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-widest font-bold text-neutral-500 mb-1.5">
                    Theme Description
                  </label>
                  <textarea
                    rows={2}
                    value={editingTheme.description}
                    onChange={(e) => setEditingTheme({ ...editingTheme, description: e.target.value })}
                    placeholder="Short description of this theme's style context..."
                    className="w-full px-4 py-2 border border-luxury-border/60 text-xs focus:border-luxury-gold focus:outline-none resize-none"
                  />
                </div>
              </div>
            </div>

            {/* Color Palette Controls */}
            <div className="flex flex-col gap-4 border-t border-luxury-border/40 pt-6">
              <h3 className="text-[10px] tracking-widest uppercase font-bold text-neutral-400 flex items-center gap-1.5">
                <Palette size={13} />
                Palettes & Brand Colors
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[9px] uppercase tracking-widest font-mono text-neutral-500 mb-1">
                    Luxury Black (Core Accent)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={editingTheme.colors.luxuryBlack}
                      onChange={(e) => updateColor("luxuryBlack", e.target.value)}
                      className="w-8 h-8 p-0.5 border border-luxury-border/60 bg-white cursor-pointer"
                    />
                    <input
                      type="text"
                      value={editingTheme.colors.luxuryBlack}
                      onChange={(e) => updateColor("luxuryBlack", e.target.value)}
                      className="flex-grow px-3 py-1.5 border border-luxury-border/60 text-xs uppercase"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[9px] uppercase tracking-widest font-mono text-neutral-500 mb-1">
                    Luxury Gold (Brand Accent)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={editingTheme.colors.luxuryGold}
                      onChange={(e) => updateColor("luxuryGold", e.target.value)}
                      className="w-8 h-8 p-0.5 border border-luxury-border/60 bg-white cursor-pointer"
                    />
                    <input
                      type="text"
                      value={editingTheme.colors.luxuryGold}
                      onChange={(e) => updateColor("luxuryGold", e.target.value)}
                      className="flex-grow px-3 py-1.5 border border-luxury-border/60 text-xs uppercase"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[9px] uppercase tracking-widest font-mono text-neutral-500 mb-1">
                    Luxury Gold Light (Soft gold/Borders)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={editingTheme.colors.luxuryGoldLight}
                      onChange={(e) => updateColor("luxuryGoldLight", e.target.value)}
                      className="w-8 h-8 p-0.5 border border-luxury-border/60 bg-white cursor-pointer"
                    />
                    <input
                      type="text"
                      value={editingTheme.colors.luxuryGoldLight}
                      onChange={(e) => updateColor("luxuryGoldLight", e.target.value)}
                      className="flex-grow px-3 py-1.5 border border-luxury-border/60 text-xs uppercase"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[9px] uppercase tracking-widest font-mono text-neutral-500 mb-1">
                    Cream Background (Default Base)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={editingTheme.colors.luxuryCream}
                      onChange={(e) => updateColor("luxuryCream", e.target.value)}
                      className="w-8 h-8 p-0.5 border border-luxury-border/60 bg-white cursor-pointer"
                    />
                    <input
                      type="text"
                      value={editingTheme.colors.luxuryCream}
                      onChange={(e) => updateColor("luxuryCream", e.target.value)}
                      className="flex-grow px-3 py-1.5 border border-luxury-border/60 text-xs uppercase"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[9px] uppercase tracking-widest font-mono text-neutral-500 mb-1">
                    Gray Dark (Surfaces / Dark footers)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={editingTheme.colors.luxuryGrayDark}
                      onChange={(e) => updateColor("luxuryGrayDark", e.target.value)}
                      className="w-8 h-8 p-0.5 border border-luxury-border/60 bg-white cursor-pointer"
                    />
                    <input
                      type="text"
                      value={editingTheme.colors.luxuryGrayDark}
                      onChange={(e) => updateColor("luxuryGrayDark", e.target.value)}
                      className="flex-grow px-3 py-1.5 border border-luxury-border/60 text-xs uppercase"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[9px] uppercase tracking-widest font-mono text-neutral-500 mb-1">
                    Gray Light (Surfaces / Table bg)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={editingTheme.colors.luxuryGrayLight}
                      onChange={(e) => updateColor("luxuryGrayLight", e.target.value)}
                      className="w-8 h-8 p-0.5 border border-luxury-border/60 bg-white cursor-pointer"
                    />
                    <input
                      type="text"
                      value={editingTheme.colors.luxuryGrayLight}
                      onChange={(e) => updateColor("luxuryGrayLight", e.target.value)}
                      className="flex-grow px-3 py-1.5 border border-luxury-border/60 text-xs uppercase"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[9px] uppercase tracking-widest font-mono text-neutral-500 mb-1">
                    Border (Subtle separators)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={editingTheme.colors.luxuryBorder}
                      onChange={(e) => updateColor("luxuryBorder", e.target.value)}
                      className="w-8 h-8 p-0.5 border border-luxury-border/60 bg-white cursor-pointer"
                    />
                    <input
                      type="text"
                      value={editingTheme.colors.luxuryBorder}
                      onChange={(e) => updateColor("luxuryBorder", e.target.value)}
                      className="flex-grow px-3 py-1.5 border border-luxury-border/60 text-xs uppercase"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Typography Controls */}
            <div className="flex flex-col gap-4 border-t border-luxury-border/40 pt-6">
              <h3 className="text-[10px] tracking-widest uppercase font-bold text-neutral-400 flex items-center gap-1.5">
                <Type size={13} />
                Typographic Selection
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase tracking-widest font-bold text-neutral-500 mb-1.5">
                    Primary Sans Font (Body text)
                  </label>
                  <select
                    value={editingTheme.fonts.sans}
                    onChange={(e) => updateFont("sans", e.target.value)}
                    className="w-full px-4 py-2 border border-luxury-border/60 text-xs bg-white focus:outline-none"
                  >
                    {SANS_FONTS.map(f => (
                      <option key={f.value} value={f.value}>{f.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-widest font-bold text-neutral-500 mb-1.5">
                    Display Serif Font (Headings)
                  </label>
                  <select
                    value={editingTheme.fonts.serif}
                    onChange={(e) => updateFont("serif", e.target.value)}
                    className="w-full px-4 py-2 border border-luxury-border/60 text-xs bg-white focus:outline-none"
                  >
                    {SERIF_FONTS.map(f => (
                      <option key={f.value} value={f.value}>{f.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Layout and Component Styles */}
            <div className="flex flex-col gap-4 border-t border-luxury-border/40 pt-6">
              <h3 className="text-[10px] tracking-widest uppercase font-bold text-neutral-400 flex items-center gap-1.5">
                <Square size={13} />
                Structural Details & Component Styles
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase tracking-widest font-bold text-neutral-500 mb-1.5">
                    Button Style Architecture
                  </label>
                  <select
                    value={editingTheme.buttonStyle}
                    onChange={(e) => setEditingTheme({ ...editingTheme, buttonStyle: e.target.value as any })}
                    className="w-full px-4 py-2 border border-luxury-border/60 text-xs bg-white focus:outline-none"
                  >
                    <option value="classic-serif">Classic Serif (Border + Caps)</option>
                    <option value="modern">Modern Sans-Serif</option>
                    <option value="sharp">Sharp Rectangular</option>
                    <option value="rounded">Rounded Corners</option>
                    <option value="pill">Pill Shape</option>
                    <option value="outline">Thin Gold Outline</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-widest font-bold text-neutral-500 mb-1.5">
                    Card Component Style
                  </label>
                  <select
                    value={editingTheme.cardStyle}
                    onChange={(e) => setEditingTheme({ ...editingTheme, cardStyle: e.target.value as any })}
                    className="w-full px-4 py-2 border border-luxury-border/60 text-xs bg-white focus:outline-none"
                  >
                    <option value="classic-shadow">Classic Luxury (Soft Bottom Shadow)</option>
                    <option value="sharp-border">Sharp Bordered (No Shadow)</option>
                    <option value="soft-shadow">Pure Shadow (Floating Card)</option>
                    <option value="bordered-shadow">Hybrid Border & Soft Shadow</option>
                    <option value="flat-minimal">Flat Minimal (Thin Light Border)</option>
                    <option value="royal">Royal Palace (Double Gold Borders)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-widest font-bold text-neutral-500 mb-1.5">
                    Border Radius (Corner Roundness)
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min="0"
                      max="24"
                      step="2"
                      value={editingTheme.borderRadius}
                      onChange={(e) => setEditingTheme({ ...editingTheme, borderRadius: parseInt(e.target.value) })}
                      className="flex-grow accent-luxury-gold"
                    />
                    <span className="text-xs font-mono font-bold w-12 text-right">{editingTheme.borderRadius}px</span>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-widest font-bold text-neutral-500 mb-1.5">
                    Social / Utility Icon Style
                  </label>
                  <select
                    value={editingTheme.iconStyle}
                    onChange={(e) => setEditingTheme({ ...editingTheme, iconStyle: e.target.value as any })}
                    className="w-full px-4 py-2 border border-luxury-border/60 text-xs bg-white focus:outline-none"
                  >
                    <option value="medium">Standard Medium (1.5px Stroke)</option>
                    <option value="thin">Elegant Thin (1px Stroke)</option>
                    <option value="bold">High Visibility Bold (2px Stroke)</option>
                    <option value="muted">Warm Sand / Muted Contrast</option>
                    <option value="gold">Pure Gold Shimmer</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-widest font-bold text-neutral-500 mb-1.5">
                    Store Header Layout
                  </label>
                  <select
                    value={editingTheme.headerStyle}
                    onChange={(e) => setEditingTheme({ ...editingTheme, headerStyle: e.target.value as any })}
                    className="w-full px-4 py-2 border border-luxury-border/60 text-xs bg-white focus:outline-none"
                  >
                    <option value="classic">Classic Side-by-side Navigation</option>
                    <option value="minimal">Minimal Compact Border</option>
                    <option value="centered">Centered Branding & Symmetric Links</option>
                    <option value="overlay">Transparent Overlay Banner</option>
                    <option value="glassmorphism">Glassmorphism Blur Backdrop</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-widest font-bold text-neutral-500 mb-1.5">
                    Store Footer Structure
                  </label>
                  <select
                    value={editingTheme.footerStyle}
                    onChange={(e) => setEditingTheme({ ...editingTheme, footerStyle: e.target.value as any })}
                    className="w-full px-4 py-2 border border-luxury-border/60 text-xs bg-white focus:outline-none"
                  >
                    <option value="classic">Classic Multi-Column Directory</option>
                    <option value="minimal">Minimal Inline Footnotes</option>
                    <option value="detailed">Rich Detail (With Brand Philosophy Block)</option>
                    <option value="centered">Centered Brand Logo & Simple Grid</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Custom Logo Override */}
            <div className="flex flex-col gap-4 border-t border-luxury-border/40 pt-6">
              <h3 className="text-[10px] tracking-widest uppercase font-bold text-neutral-400">
                Brand Assets
              </h3>
              <div>
                <label className="block text-[10px] uppercase tracking-widest font-bold text-neutral-500 mb-1.5">
                  Theme-Specific Logo Override URL (Optional)
                </label>
                <input
                  type="text"
                  value={editingTheme.logoUrl || ""}
                  onChange={(e) => setEditingTheme({ ...editingTheme, logoUrl: e.target.value })}
                  placeholder="Paste URL (or leave empty to use global store logo)"
                  className="w-full px-4 py-2 border border-luxury-border/60 text-xs focus:border-luxury-gold focus:outline-none"
                />
              </div>
            </div>

            {/* Designer Save / Preview Actions */}
            <div className="flex justify-end gap-3 border-t border-luxury-border/40 pt-6 mt-4">
              <button
                onClick={() => { setActiveTab("collection"); setEditingTheme(null); }}
                className="px-5 py-2 border border-neutral-300 text-[10px] tracking-widest font-bold uppercase hover:bg-neutral-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              
              <button
                onClick={() => handlePreview(editingTheme)}
                className="px-5 py-2 border border-luxury-gold bg-amber-50 text-luxury-black text-[10px] tracking-widest font-bold uppercase hover:bg-amber-100/50 transition-colors cursor-pointer"
              >
                Live Preview
              </button>

              <button
                onClick={handleSaveTheme}
                className="flex items-center gap-1.5 px-5 py-2 bg-luxury-black text-white hover:bg-luxury-gold hover:text-luxury-black text-[10px] tracking-widest font-bold uppercase transition-all cursor-pointer"
              >
                <Save size={13} />
                Save Design
              </button>
            </div>
          </div>

          {/* Designer Preview Panel (Right) */}
          <div className="lg:col-span-5 sticky top-6 bg-luxury-cream border border-luxury-border p-6 rounded shadow-sm overflow-hidden flex flex-col gap-6" style={{
            fontFamily: editingTheme.fonts.sans,
            backgroundColor: editingTheme.colors.luxuryCream,
            borderColor: editingTheme.colors.luxuryBorder
          }}>
            <div>
              <h3 className="text-xs tracking-[0.2em] font-bold text-neutral-400 uppercase mb-4">
                Interactive Components Preview
              </h3>
            </div>

            {/* Product Card visualizer */}
            <div className="flex flex-col gap-2">
              <span className="text-[9px] uppercase tracking-widest font-mono text-neutral-400">
                Theme Saree Product Card
              </span>
              
              {/* Product Card box */}
              <div 
                className="p-3 bg-white" 
                style={{
                  borderRadius: `${editingTheme.borderRadius}px`,
                  border: editingTheme.cardStyle === "sharp-border" ? `2.5px solid ${editingTheme.colors.luxuryBlack}` : editingTheme.cardStyle === "royal" ? `3px double ${editingTheme.colors.luxuryGold}` : editingTheme.cardStyle === "flat-minimal" ? `1px solid ${editingTheme.colors.luxuryBorder}` : editingTheme.cardStyle === "soft-shadow" ? "none" : `1px solid ${editingTheme.colors.luxuryBorder}`,
                  boxShadow: editingTheme.cardStyle === "soft-shadow" ? "0 4px 20px rgba(0, 0, 0, 0.05)" : editingTheme.cardStyle === "bordered-shadow" ? "0 2px 8px rgba(0, 0, 0, 0.03)" : "none"
                }}
              >
                {/* Image placeholder */}
                <div className="aspect-[3/4] bg-neutral-100 flex items-center justify-center text-[10px] tracking-widest text-neutral-400 font-mono mb-3">
                  SAREE ASSET PREVIEW
                </div>

                <span 
                  className="text-[9px] uppercase tracking-widest"
                  style={{ color: editingTheme.colors.luxuryGold, fontFamily: editingTheme.fonts.serif }}
                >
                  Katan Silk Handloom
                </span>

                <h4 
                  className="text-xs font-bold uppercase mt-1 mb-2"
                  style={{ color: editingTheme.colors.luxuryBlack, fontFamily: editingTheme.fonts.serif }}
                >
                  Banarasi Katan Silk Saree
                </h4>

                <div className="flex justify-between items-center mt-2 pt-2 border-t border-luxury-border/20">
                  <span className="text-xs font-bold" style={{ color: editingTheme.colors.luxuryBlack }}>
                    ₹ 24,500
                  </span>
                  <span className="text-[9px] uppercase tracking-widest text-neutral-400">
                    Handloom
                  </span>
                </div>
              </div>
            </div>

            {/* Buttons visualizer */}
            <div className="flex flex-col gap-2">
              <span className="text-[9px] uppercase tracking-widest font-mono text-neutral-400">
                Action Buttons
              </span>
              <div className="flex flex-col sm:flex-row gap-3">
                <button 
                  className="flex-grow py-2 text-[10px] tracking-widest font-bold uppercase cursor-pointer"
                  style={{
                    backgroundColor: editingTheme.colors.luxuryBlack,
                    color: editingTheme.colors.luxuryCream,
                    borderRadius: editingTheme.buttonStyle === "pill" ? "9999px" : editingTheme.buttonStyle === "sharp" || editingTheme.buttonStyle === "classic-serif" ? "0px" : `${editingTheme.borderRadius}px`,
                    border: editingTheme.buttonStyle === "outline" ? `1.5px solid ${editingTheme.colors.luxuryGold}` : "none",
                    fontFamily: editingTheme.buttonStyle === "classic-serif" ? editingTheme.fonts.serif : editingTheme.fonts.sans
                  }}
                >
                  Add To Basket
                </button>
                <button 
                  className="flex-grow py-2 text-[10px] tracking-widest font-bold uppercase cursor-pointer"
                  style={{
                    backgroundColor: "transparent",
                    color: editingTheme.colors.luxuryGold,
                    border: `1px solid ${editingTheme.colors.luxuryGold}`,
                    borderRadius: editingTheme.buttonStyle === "pill" ? "9999px" : editingTheme.buttonStyle === "sharp" || editingTheme.buttonStyle === "classic-serif" ? "0px" : `${editingTheme.borderRadius}px`,
                    fontFamily: editingTheme.buttonStyle === "classic-serif" ? editingTheme.fonts.serif : editingTheme.fonts.sans
                  }}
                >
                  Saree Specs
                </button>
              </div>
            </div>

            {/* Theme Info Notice */}
            <div className="bg-neutral-100 p-4 border-l-2 border-luxury-gold text-[11px] text-neutral-500 leading-relaxed flex gap-2.5 items-start mt-4">
              <Info size={14} className="shrink-0 text-luxury-gold mt-0.5" />
              <div>
                <span className="font-bold text-luxury-black block mb-0.5">Live Style Synchronization</span>
                Any modifications made in this editor are instantly previewable globally on your viewport. Simply click the &quot;Live Preview&quot; button to try.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab Content: JSON Import / Export */}
      {activeTab === "import-export" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Import */}
          <div className="bg-white border border-luxury-border/60 p-6 md:p-8 flex flex-col gap-4">
            <h2 className="font-serif text-lg tracking-widest font-bold uppercase">
              Import Theme configuration
            </h2>
            <p className="text-[11px] text-neutral-500 leading-relaxed">
              Upload a valid Woven Banaras theme JSON configuration file. Imported themes will be saved to your collection, ready to preview and publish.
            </p>

            <div className="border-2 border-dashed border-luxury-border/80 rounded p-8 mt-4 flex flex-col items-center justify-center text-center">
              <Upload size={32} className="text-neutral-300 mb-3" />
              <p className="text-[11px] uppercase tracking-widest font-bold mb-2">
                Upload Theme JSON file
              </p>
              <input
                type="file"
                ref={fileInputRef}
                accept=".json"
                onChange={handleImportTheme}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 bg-luxury-black text-white hover:bg-luxury-gold hover:text-luxury-black text-[9px] tracking-widest font-bold uppercase transition-colors cursor-pointer"
              >
                Browse File
              </button>
            </div>
          </div>

          {/* Export */}
          <div className="bg-white border border-luxury-border/60 p-6 md:p-8 flex flex-col gap-4">
            <h2 className="font-serif text-lg tracking-widest font-bold uppercase">
              Export Theme Configs
            </h2>
            <p className="text-[11px] text-neutral-500 leading-relaxed">
              Choose from any of your default or custom themes to download its complete design parameters as an archival backup or to transfer between storefront instances.
            </p>

            <div className="flex flex-col gap-3 mt-4 overflow-y-auto max-h-[220px] pr-2">
              {customThemes.length === 0 ? (
                <div className="text-center py-6 text-neutral-400 text-xs uppercase tracking-wider">
                  No custom themes available to export.
                </div>
              ) : (
                customThemes.map((theme) => (
                  <div key={theme.id} className="flex justify-between items-center p-3 bg-luxury-gray-light/30 border border-luxury-border/40 hover:border-neutral-400 transition-colors">
                    <div>
                      <h4 className="text-xs font-bold tracking-widest uppercase">{theme.name}</h4>
                      <span className="text-[8px] tracking-wider uppercase text-neutral-400 font-mono">
                        Custom Theme
                      </span>
                    </div>
                    <button
                      onClick={() => handleExportTheme(theme)}
                      className="flex items-center gap-1.5 px-3 py-1.5 border border-neutral-200 text-[8px] tracking-widest font-bold uppercase hover:bg-neutral-50 transition-colors cursor-pointer"
                    >
                      <Download size={11} />
                      Download JSON
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
