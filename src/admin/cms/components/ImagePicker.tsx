/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from "react";
import { Image, Check, Globe, HelpCircle, Upload, Loader2, X } from "lucide-react";
import { storageService } from "../../../core/services/storageService";

interface ImagePickerProps {
  id: string;
  label: string;
  value: string;
  onChange: (url: string) => void;
  description?: string;
  folder?: string;
}

const CURATED_IMAGES = [
  {
    name: "Banarasi Crimson Regal",
    url: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1000&q=80"
  },
  {
    name: "Kanchipuram Silk Close-up",
    url: "https://images.unsplash.com/photo-1610030469668-93535c17b6b3?auto=format&fit=crop&w=1000&q=80"
  },
  {
    name: "Artisanal Handloom Loom",
    url: "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=1000&q=80"
  },
  {
    name: "Zari Threading Noir",
    url: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=1000&q=80"
  },
  {
    name: "Abstract Aesthetic",
    url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1000&q=80"
  },
  {
    name: "Royal Heritage Backdrop",
    url: "https://images.unsplash.com/photo-1610030470224-11cf0cb8c227?auto=format&fit=crop&w=1000&q=80"
  }
];

export const ImagePicker: React.FC<ImagePickerProps> = ({
  id,
  label,
  value,
  onChange,
  description,
  folder = "cms"
}) => {
  const [inputValue, setInputValue] = useState(value);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateAndTriggerChange = (url: string) => {
    setInputValue(url);
    if (!url) {
      setError("Image source URL cannot be empty.");
      onChange("");
      return;
    }

    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        setError("Only HTTP and HTTPS protocols are supported.");
        return;
      }
      setError("");
      onChange(url);
    } catch (_) {
      setError("Please input a valid absolute HTTP/HTTPS URL.");
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size exceeds 5MB limit.");
      return;
    }

    try {
      setUploading(true);
      setError("");
      const fileName = `${Date.now()}_${file.name.replace(/\s+/g, '_')}`;
      const path = `${folder}/${fileName}`;
      const url = await storageService.uploadFile(file, path);
      validateAndTriggerChange(url);
    } catch (err: any) {
      setError(err.message || "Failed to upload image.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="w-full flex flex-col gap-2 p-4 border border-luxury-border/60 bg-white rounded-lg shadow-sm" id={id}>
      <div className="flex justify-between items-start">
        <div>
          <label className="text-[10px] tracking-widest text-gray-500 uppercase font-semibold block mb-0.5">
            {label}
          </label>
          {description && (
            <p className="text-[10px] text-gray-400 font-normal normal-case">
              {description}
            </p>
          )}
        </div>
        <Image size={14} className="text-luxury-gold/70" />
      </div>

      {/* Input row */}
      <div className="flex flex-col sm:flex-row gap-2 mt-1">
        <div className="relative flex-grow">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => validateAndTriggerChange(e.target.value)}
            placeholder="Paste absolute image URL (e.g., https://images.unsplash.com/...)"
            className={`w-full border px-3 py-2 text-xs focus:outline-none rounded-sm bg-gray-50 font-mono transition-colors ${
              error ? "border-red-400 focus:border-red-500" : "border-luxury-border focus:border-luxury-gold"
            }`}
          />
          {inputValue && !error && (
            <Check size={12} className="absolute right-3 top-3 text-green-600" />
          )}
        </div>

        <div className="flex gap-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            className="hidden"
            accept="image/*"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="px-3 py-2 bg-luxury-black text-white rounded-sm text-[10px] font-bold uppercase tracking-widest flex items-center gap-2 hover:bg-luxury-gold hover:text-luxury-black transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-w-[120px]"
          >
            {uploading ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Upload size={14} />
            )}
            <span>{uploading ? "Uploading..." : "Upload File"}</span>
          </button>
          
          {inputValue && (
            <button
              type="button"
              onClick={() => validateAndTriggerChange("")}
              className="p-2 border border-gray-200 text-gray-400 hover:text-red-500 hover:border-red-200 rounded-sm transition-colors"
              title="Clear Image"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {error && <span className="text-[10px] text-red-500 font-medium">{error}</span>}

      {/* Preview and quick picker */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
        {/* Live Preview */}
        <div className="flex flex-col gap-1">
          <span className="text-[9px] tracking-wider text-gray-400 uppercase font-bold">
            Live Preview
          </span>
          <div className="w-full h-28 bg-gray-100 rounded border border-dashed border-luxury-border flex items-center justify-center overflow-hidden">
            {value && !error ? (
              <img
                src={value}
                alt="Live Preview"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
                onError={() => setError("Image failed to load. Check the URL and server accessibility.")}
              />
            ) : (
              <div className="flex flex-col items-center gap-1 text-gray-400">
                <Globe size={18} />
                <span className="text-[9px]">Awaiting active image URL...</span>
              </div>
            )}
          </div>
        </div>

        {/* Curated Gallery */}
        <div className="flex flex-col gap-1">
          <span className="text-[9px] tracking-wider text-gray-400 uppercase font-bold flex items-center gap-1">
            <HelpCircle size={10} className="text-luxury-gold" />
            Curated Gallery (Quick Select)
          </span>
          <div className="grid grid-cols-3 gap-2 max-h-28 overflow-y-auto pr-1">
            {CURATED_IMAGES.map((img) => (
              <button
                key={img.name}
                type="button"
                onClick={() => validateAndTriggerChange(img.url)}
                className={`group relative h-12 rounded border overflow-hidden cursor-pointer transition-all ${
                  value === img.url
                    ? "border-luxury-gold ring-1 ring-luxury-gold"
                    : "border-gray-200 hover:border-luxury-gold"
                }`}
                title={img.name}
              >
                <img
                  src={img.url}
                  alt={img.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  referrerPolicy="no-referrer"
                />
                {value === img.url && (
                  <div className="absolute inset-0 bg-luxury-black/30 flex items-center justify-center">
                    <Check size={12} className="text-white" />
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
