import React, { useState, useEffect, useRef } from "react";
import { useApp } from "../../../core/providers/AppContext";
import { storageService } from "../../../core/services/storageService";
import { 
  Sparkles, 
  Upload, 
  RotateCcw, 
  Save, 
  Eye, 
  X, 
  Check, 
  Palette, 
  Type, 
  Film, 
  Image as ImageIcon 
} from "lucide-react";
import { SplashView } from "../../../components/SplashView";

export const SplashManager: React.FC = () => {
  const { 
    splashSettings, 
    updateSplashSettings, 
    resetSplashSettings,
    storeSettingsGeneral
  } = useApp();

  const [enabled, setEnabled] = useState(false);
  const [backgroundColor, setBackgroundColor] = useState("#111111");
  const [loadingText, setLoadingText] = useState("Synchronizing Cloud Vault");
  const [loadingAnimation, setLoadingAnimation] = useState<"slide" | "spin" | "pulse" | "none">("slide");
  const [logoUrl, setLogoUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  // Upload states
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [bgImageFile, setBgImageFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [bgImagePreview, setBgImagePreview] = useState("");

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [showPreview, setShowPreview] = useState(false);

  const logoInputRef = useRef<HTMLInputElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);

  // Sync state with Context Settings when they are loaded or change
  useEffect(() => {
    if (splashSettings) {
      setEnabled(splashSettings.enabled || false);
      setBackgroundColor(splashSettings.backgroundColor || "#111111");
      setLoadingText(splashSettings.loadingText || "Synchronizing Cloud Vault");
      setLoadingAnimation(splashSettings.loadingAnimation || "slide");
      setLogoUrl(splashSettings.logoUrl || "");
      setImageUrl(splashSettings.imageUrl || "");
      
      // Clear local file inputs/previews on external updates/saves
      setLogoFile(null);
      setBgImageFile(null);
      setLogoPreview("");
      setBgImagePreview("");
    }
  }, [splashSettings]);

  const validateFile = (file: File): string | null => {
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type.toLowerCase())) {
      return "Only JPG, PNG, and WebP images are supported.";
    }
    const maxBytes = 5 * 1024 * 1024; // 5MB
    if (file.size > maxBytes) {
      return "File is too large. Maximum allowed size is 5MB.";
    }
    return null;
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg("");
    setSuccessMsg("");
    const file = e.target.files?.[0];
    if (!file) return;

    const error = validateFile(file);
    if (error) {
      setErrorMsg(error);
      return;
    }

    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const handleBgImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg("");
    setSuccessMsg("");
    const file = e.target.files?.[0];
    if (!file) return;

    const error = validateFile(file);
    if (error) {
      setErrorMsg(error);
      return;
    }

    setBgImageFile(file);
    setBgImagePreview(URL.createObjectURL(file));
  };

  const handleSave = async () => {
    setSaving(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      let finalLogoUrl = logoUrl;
      let finalImageUrl = imageUrl;

      // 1. Upload Logo if selected
      if (logoFile) {
        const logoPath = `splash/logo_${Date.now()}_${logoFile.name}`;
        finalLogoUrl = await storageService.uploadFile(logoFile, logoPath);
      }

      // 2. Upload Custom BG if selected
      if (bgImageFile) {
        const bgPath = `splash/bg_${Date.now()}_${bgImageFile.name}`;
        finalImageUrl = await storageService.uploadFile(bgImageFile, bgPath);
      }

      // 3. Update Firestore
      await updateSplashSettings({
        enabled,
        backgroundColor,
        loadingText,
        loadingAnimation,
        logoUrl: finalLogoUrl,
        imageUrl: finalImageUrl,
        isDefault: false
      });

      setSuccessMsg("Splash screen configuration saved successfully!");
      
      // Clear previews as they are now saved
      setLogoFile(null);
      setBgImageFile(null);
      setLogoPreview("");
      setBgImagePreview("");
    } catch (err: any) {
      console.error("Error saving splash configuration:", err);
      setErrorMsg(err.message || "Failed to save splash configuration.");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (window.confirm("Are you sure you want to restore the original built-in splash screen? This will remove all custom colors, logos, and background image overrides.")) {
      setSaving(true);
      setErrorMsg("");
      setSuccessMsg("");
      try {
        await resetSplashSettings();
        setSuccessMsg("Successfully reset to the original built-in default splash!");
      } catch (err: any) {
        setErrorMsg(err.message || "Failed to reset to default splash.");
      } finally {
        setSaving(false);
      }
    }
  };

  const removeCustomLogo = () => {
    setLogoFile(null);
    setLogoPreview("");
    setLogoUrl("");
    if (logoInputRef.current) logoInputRef.current.value = "";
  };

  const removeCustomBg = () => {
    setBgImageFile(null);
    setBgImagePreview("");
    setImageUrl("");
    if (bgInputRef.current) bgInputRef.current.value = "";
  };

  return (
    <div id="splash-manager" className="p-6 max-w-4xl mx-auto space-y-8 select-none text-gray-800">
      
      {/* Header */}
      <div className="border-b border-gray-100 pb-5">
        <h1 className="text-2xl font-serif tracking-wide text-gray-900 font-bold uppercase">
          Splash Screen Manager
        </h1>
        <p className="text-xs text-gray-500 mt-1">
          Manage and configure the loading experience that welcomes users as they open {storeSettingsGeneral?.storeName || "Woven Banaras"}.
        </p>
      </div>

      {/* Alert Messages */}
      {errorMsg && (
        <div className="p-4 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm flex items-start gap-2 rounded-r animate-fade-in">
          <X className="w-5 h-5 flex-shrink-0 text-red-500" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 bg-green-50 border-l-4 border-green-500 text-green-700 text-sm flex items-start gap-2 rounded-r animate-fade-in">
          <Check className="w-5 h-5 flex-shrink-0 text-green-500" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Left Column: Default & Global Status */}
        <div className="space-y-6">
          
          {/* Section: Default Splash (Reference Only) */}
          <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold tracking-wide uppercase text-gray-900">
                DEFAULT SPLASH
              </h2>
              <span className="px-2.5 py-0.5 text-[10px] uppercase tracking-wider font-semibold rounded bg-amber-50 text-amber-700 border border-amber-100 flex items-center gap-1">
                <Sparkles size={10} /> Default
              </span>
            </div>
            
            <p className="text-xs text-gray-500 leading-relaxed">
              The built-in permanent default loading screen features a rich solid background, the sacred luxury brand title, and an elegant sliding glow progress animation. It remains fully cached on-device for the fastest initial startup.
            </p>

            <div className="bg-gray-950 rounded-lg p-4 text-center border border-gray-900 relative group overflow-hidden h-40 flex flex-col items-center justify-center select-none">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 rounded-full bg-yellow-500/5 blur-2xl"></div>
              
              <div className="relative z-10 space-y-2">
                <div className="h-8 w-8 border border-yellow-500/20 flex items-center justify-center rounded-full bg-gray-900 mx-auto">
                  <Sparkles size={14} className="text-yellow-600" />
                </div>
                <div className="text-[10px] font-serif tracking-[0.25em] text-white uppercase font-bold">
                  {storeSettingsGeneral?.storeName?.toUpperCase() || "WOVEN BANARAS"}
                </div>
                <div className="w-20 h-[1px] bg-gray-800 relative mx-auto overflow-hidden">
                  <div className="absolute top-0 left-0 h-full bg-yellow-600 w-1/3 animate-pulse"></div>
                </div>
                <div className="text-[6px] tracking-[0.2em] text-yellow-600/60 uppercase">
                  Synchronizing Cloud Vault
                </div>
              </div>
            </div>
            
            <div className="text-[10px] text-gray-400 italic">
              * This fallback option can never be modified or deleted.
            </div>
          </div>

        </div>

        {/* Right Column: Custom Config options */}
        <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-gray-100">
            <h2 className="text-sm font-bold tracking-wide uppercase text-gray-900 flex items-center gap-2">
              CUSTOM SPLASH
            </h2>
            <label className="relative inline-flex items-center cursor-pointer select-none">
              <span className="mr-3 text-xs font-semibold text-gray-700 uppercase tracking-wider">
                {enabled ? "Enabled" : "Disabled"}
              </span>
              <input 
                type="checkbox" 
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600"></div>
            </label>
          </div>

          {/* 1. Background Color */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 uppercase tracking-wider">
              <Palette size={14} className="text-gray-400" /> Background Color
            </label>
            <div className="flex gap-2 items-center">
              <input 
                type="color" 
                value={backgroundColor}
                onChange={(e) => setBackgroundColor(e.target.value)}
                disabled={!enabled}
                className="w-10 h-10 border border-gray-200 rounded cursor-pointer disabled:opacity-50"
              />
              <input 
                type="text" 
                value={backgroundColor}
                onChange={(e) => setBackgroundColor(e.target.value)}
                disabled={!enabled}
                className="flex-1 text-xs border border-gray-200 rounded px-3 py-2.5 font-mono uppercase focus:ring-1 focus:ring-amber-500 outline-none disabled:bg-gray-50 disabled:text-gray-400"
                placeholder="#111111"
              />
            </div>
          </div>

          {/* 2. Brand Logo Override */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 uppercase tracking-wider">
              <Sparkles size={14} className="text-gray-400" /> Custom Brand Logo
            </label>
            <input 
              type="file" 
              ref={logoInputRef}
              onChange={handleLogoChange}
              accept=".jpg,.jpeg,.png,.webp"
              disabled={!enabled}
              className="hidden" 
            />
            
            {logoPreview || logoUrl ? (
              <div className="border border-gray-100 rounded p-3 flex items-center justify-between bg-gray-50">
                <div className="flex items-center gap-3">
                  <img 
                    src={logoPreview || logoUrl} 
                    alt="Logo Preview" 
                    className="h-10 w-10 object-contain bg-black rounded p-1 border" 
                    referrerPolicy="no-referrer"
                  />
                  <div className="text-[10px] text-gray-500">
                    {logoPreview ? "Selected Local File" : "Current Uploaded Logo"}
                  </div>
                </div>
                <button 
                  type="button"
                  onClick={removeCustomLogo}
                  disabled={!enabled}
                  className="text-xs font-semibold text-red-600 hover:text-red-700 disabled:opacity-50"
                >
                  Remove
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                disabled={!enabled}
                className="w-full flex flex-col items-center justify-center border border-dashed border-gray-200 rounded p-4 bg-gray-50 hover:bg-gray-100 transition duration-150 disabled:opacity-50"
              >
                <Upload size={16} className="text-gray-400 mb-1" />
                <span className="text-[11px] text-gray-600 font-semibold">Upload Brand Logo</span>
                <span className="text-[9px] text-gray-400 mt-0.5">JPG, PNG, WebP up to 5MB</span>
              </button>
            )}
          </div>

          {/* 3. Custom Splash Background Image */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 uppercase tracking-wider">
              <ImageIcon size={14} className="text-gray-400" /> Background Overlay Image
            </label>
            <input 
              type="file" 
              ref={bgInputRef}
              onChange={handleBgImageChange}
              accept=".jpg,.jpeg,.png,.webp"
              disabled={!enabled}
              className="hidden" 
            />
            
            {bgImagePreview || imageUrl ? (
              <div className="border border-gray-100 rounded p-3 flex items-center justify-between bg-gray-50">
                <div className="flex items-center gap-3">
                  <img 
                    src={bgImagePreview || imageUrl} 
                    alt="Background Preview" 
                    className="h-10 w-16 object-cover bg-black rounded border" 
                    referrerPolicy="no-referrer"
                  />
                  <div className="text-[10px] text-gray-500">
                    {bgImagePreview ? "Selected Local File" : "Current Background Override"}
                  </div>
                </div>
                <button 
                  type="button"
                  onClick={removeCustomBg}
                  disabled={!enabled}
                  className="text-xs font-semibold text-red-600 hover:text-red-700 disabled:opacity-50"
                >
                  Remove
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => bgInputRef.current?.click()}
                disabled={!enabled}
                className="w-full flex flex-col items-center justify-center border border-dashed border-gray-200 rounded p-4 bg-gray-50 hover:bg-gray-100 transition duration-150 disabled:opacity-50"
              >
                <Upload size={16} className="text-gray-400 mb-1" />
                <span className="text-[11px] text-gray-600 font-semibold">Upload Background Image</span>
                <span className="text-[9px] text-gray-400 mt-0.5">JPG, PNG, WebP up to 5MB</span>
              </button>
            )}
          </div>

          {/* 4. Loading Text */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 uppercase tracking-wider">
              <Type size={14} className="text-gray-400" /> Loading Status Text
            </label>
            <input 
              type="text" 
              value={loadingText}
              onChange={(e) => setLoadingText(e.target.value)}
              disabled={!enabled}
              className="w-full text-xs border border-gray-200 rounded px-3 py-2.5 focus:ring-1 focus:ring-amber-500 outline-none disabled:bg-gray-50 disabled:text-gray-400"
              placeholder="Synchronizing Cloud Vault"
              maxLength={45}
            />
          </div>

          {/* 5. Loading Animation Style */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 uppercase tracking-wider">
              <Film size={14} className="text-gray-400" /> Progress Animation
            </label>
            <select
              value={loadingAnimation}
              onChange={(e) => setLoadingAnimation(e.target.value as any)}
              disabled={!enabled}
              className="w-full text-xs border border-gray-200 rounded px-3 py-2.5 focus:ring-1 focus:ring-amber-500 outline-none disabled:bg-gray-50 disabled:text-gray-400 bg-white"
            >
              <option value="slide">Sliding Horizontal Line</option>
              <option value="spin">Circular Spinner</option>
              <option value="pulse">Full-width Pulsing Bar</option>
              <option value="none">None (Static Layout)</option>
            </select>
          </div>

        </div>

      </div>

      {/* Footer Action Buttons */}
      <div className="border-t border-gray-100 pt-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        
        {/* Reset */}
        <button
          type="button"
          onClick={handleReset}
          disabled={saving}
          className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-red-600 hover:bg-red-50 px-4 py-2.5 rounded transition duration-150 disabled:opacity-50"
        >
          <RotateCcw size={14} /> Reset to Default
        </button>

        {/* Action Pair */}
        <div className="flex gap-3 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setShowPreview(true)}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-700 border border-gray-200 hover:bg-gray-50 px-5 py-2.5 rounded transition duration-150"
          >
            <Eye size={14} /> Preview
          </button>
          
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider text-white bg-amber-600 hover:bg-amber-700 px-6 py-2.5 rounded shadow transition duration-150 disabled:opacity-50"
          >
            <Save size={14} /> {saving ? "Saving..." : "Save"}
          </button>
        </div>

      </div>

      {/* FULLSCREEN PREVIEW OVERLAY */}
      {showPreview && (
        <div className="fixed inset-0 z-[100] animate-fade-in">
          {/* Temporary injection of temporary props or standard layout */}
          {/* We instantiate the real design by providing temporary states through AppContext override if we want or we can just mock SplashView content right here */}
          {/* Actually, let's render a custom styled SplashView overlay but built with our currently set UI states, which is exactly the real preview! */}
          <div 
            className="fixed inset-0 flex flex-col items-center justify-center text-white px-4 overflow-hidden"
            style={{ backgroundColor: enabled ? backgroundColor : "#111111" }}
          >
            {/* Background Image if custom */}
            {enabled && (bgImagePreview || imageUrl) && (
              <img
                src={bgImagePreview || imageUrl}
                alt="Splash Background Preview"
                className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
                referrerPolicy="no-referrer"
              />
            )}

            {/* Ambient glow */}
            {!(enabled && (bgImagePreview || imageUrl)) && (
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] sm:w-[500px] h-[350px] sm:h-[500px] rounded-full bg-yellow-500/5 blur-[80px] pointer-events-none"></div>
            )}

            <div className="flex flex-col items-center max-w-md w-full relative z-10 text-center select-none">
              {/* Logo / Sparkles */}
              <div className="relative mb-8">
                {enabled && (logoPreview || logoUrl) ? (
                  <div className="relative h-20 flex items-center justify-center">
                    <img
                      src={logoPreview || logoUrl}
                      alt="Store Logo Preview"
                      className="max-h-20 w-auto object-contain relative z-10"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                ) : (
                  <>
                    <div className="absolute inset-0 bg-yellow-500/20 rounded-full blur-md animate-ping"></div>
                    <div className="h-16 w-16 border border-yellow-500/40 flex items-center justify-center rounded-full bg-gray-950 relative">
                      <Sparkles size={24} className="text-yellow-500 animate-spin-slow" />
                    </div>
                  </>
                )}
              </div>

              {/* Title / Description */}
              {!(enabled && (logoPreview || logoUrl)) ? (
                <>
                  <h1 className="text-4xl sm:text-5xl font-serif tracking-[0.4em] font-bold text-white mb-2 leading-none">
                    {(storeSettingsGeneral?.storeName || "WOVEN BANARAS").toUpperCase()}
                  </h1>

                  <div className="flex items-center gap-3 w-full justify-center mb-6">
                    <span className="h-[1px] w-8 bg-yellow-500/30"></span>
                    <span className="text-xs sm:text-sm tracking-[0.4em] text-yellow-500 uppercase font-light">
                      {storeSettingsGeneral?.storeTagline || "Saree House"}
                    </span>
                    <span className="h-[1px] w-8 bg-yellow-500/30"></span>
                  </div>

                  <p className="text-[11px] text-gray-500 font-sans tracking-[0.15em] leading-relaxed max-w-[280px]">
                    {(storeSettingsGeneral?.storeDescription || "THE CONFLUENCE OF HERITAGE HANDLOOMS AND MINIMALIST HIGH-FASHION").toUpperCase()}
                  </p>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-3 w-full justify-center mb-4">
                    <span className="h-[1px] w-8 bg-yellow-500/30"></span>
                    <span className="text-xs sm:text-sm tracking-[0.4em] text-yellow-500 uppercase font-light">
                      {storeSettingsGeneral?.storeTagline || "Saree House"}
                    </span>
                    <span className="h-[1px] w-8 bg-yellow-500/30"></span>
                  </div>

                  <p className="text-[11px] text-gray-500 font-sans tracking-[0.15em] leading-relaxed max-w-[280px]">
                    {(storeSettingsGeneral?.storeDescription || "THE CONFLUENCE OF HERITAGE HANDLOOMS AND MINIMALIST HIGH-FASHION").toUpperCase()}
                  </p>
                </>
              )}

              {/* Progress Bar */}
              {(enabled ? loadingAnimation : "slide") === "slide" && (
                <div className="w-48 h-[1px] bg-gray-800 relative mt-12 overflow-hidden">
                  <div className="absolute top-0 left-0 h-full bg-yellow-500 w-1/3 animate-loading-slide"></div>
                </div>
              )}

              {(enabled ? loadingAnimation : "slide") === "spin" && (
                <div className="mt-12 flex justify-center">
                  <div className="h-6 w-6 border-2 border-yellow-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
              )}

              {(enabled ? loadingAnimation : "slide") === "pulse" && (
                <div className="w-48 h-[2px] bg-yellow-500/20 relative mt-12 overflow-hidden">
                  <div className="w-full h-full bg-yellow-500 animate-pulse"></div>
                </div>
              )}

              {(enabled ? loadingAnimation : "slide") === "none" && <div className="mt-12"></div>}
              
              {(enabled ? loadingText : "Synchronizing Cloud Vault") && (
                <span className="text-[8px] tracking-[0.3em] text-yellow-500/60 uppercase font-sans font-medium mt-3">
                  {enabled ? loadingText : "Synchronizing Cloud Vault"}
                </span>
              )}
            </div>

            <div className="absolute bottom-8 text-[8px] text-gray-600 tracking-[0.25em] uppercase">
              © 2026 {(storeSettingsGeneral?.storeName || "WOVEN BANARAS").toUpperCase()} INC.
            </div>

            {/* Close Overlay Controller */}
            <button
              type="button"
              onClick={() => setShowPreview(false)}
              className="absolute top-6 right-6 bg-white/10 hover:bg-white/20 text-white rounded-full p-2 flex items-center justify-center transition-all z-20 shadow cursor-pointer border border-white/10"
              title="Close Preview"
            >
              <X size={20} />
            </button>
            <div className="absolute top-6 left-6 text-[10px] bg-yellow-500 text-gray-950 uppercase tracking-widest font-bold px-3 py-1.5 rounded z-20 pointer-events-none shadow-md">
              LIVE PREVIEW MODE
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
