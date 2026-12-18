/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef } from "react";
import { useApp } from "../../core/providers/AppContext";
import { useResponsive } from "../../core/design-system/tokens";
import { SareeProduct, SareeFabric, SareeWeave, ProductVariant, StockHistoryItem, ProductSpecification } from "../../types";
import { 
  Trash2,
  Edit2,
  Plus,
  Sparkles,
  X,
  Check,
  Database,
  Search,
  Filter,
  RefreshCw,
  Upload,
  ArrowUp,
  ArrowDown,
  Copy,
  Archive,
  RotateCcw,
  FileSpreadsheet,
  Download,
  Info,
  Layers,
  Tag,
  DollarSign,
  Package,
  Eye,
  EyeOff,
  AlertTriangle,
  History,
  Image as ImageIcon,
  Video,
  ListCollapse
} from "lucide-react";

export const AdminProductsView: React.FC = () => {
  const { products, saveProduct, deleteProduct, addNotification, categories, loadMoreProducts, hasMoreProducts, drapeSpecTemplate } = useApp();
  const cmsProductSpecTemplate = (useApp() as any).cmsProductSpecTemplate;
  const { isMobile, isTablet } = useResponsive();

  // Tabbed view state for products list
  const [activeTab, setActiveTab] = useState<"active" | "archived" | "deleted">("active");

  // Filter & Search states
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterCollection, setFilterCollection] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterStock, setFilterStock] = useState("");
  const [filterBrand, setFilterBrand] = useState("");

  // Selection states for bulk actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modal / Form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formTab, setFormTab] = useState<"basic" | "descriptions" | "pricing" | "inventory" | "variants" | "media" | "visibility" | "specifications">("basic");
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form Field States
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [sku, setSku] = useState("");
  const [barcode, setBarcode] = useState("");
  const [brand, setBrand] = useState("Woven Banaras");
  const [category, setCategory] = useState("Banarasi Silk");
  const [subcategory, setSubcategory] = useState("");
  const [collectionName, setCollectionName] = useState("");
  const [fabric, setFabric] = useState<SareeFabric>(SareeFabric.BANARASI_SILK);
  const [weave, setWeave] = useState<SareeWeave>(SareeWeave.HANDLOOM_ZARI);
  const [occasion, setOccasion] = useState("");
  const [countryOfOrigin, setCountryOfOrigin] = useState("India");
  const [tagsInput, setTagsInput] = useState("");

  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [careInstructions, setCareInstructions] = useState("Dry Clean Only. Wrapped in muslin coordinates.");
  const [videoUrl, setVideoUrl] = useState("");

  const [costPrice, setCostPrice] = useState("");
  const [price, setPrice] = useState("");
  const [mrp, setMrp] = useState("");
  const [discountPercent, setDiscountPercent] = useState("");
  const [discountPrice, setDiscountPrice] = useState("");
  const [taxClass, setTaxClass] = useState("GST 5%");

  const [stock, setStock] = useState("10");
  const [reservedStock, setReservedStock] = useState("0");
  const [lowStockAlert, setLowStockAlert] = useState("3");
  const [backorder, setBackorder] = useState(false);
  const [stockHistory, setStockHistory] = useState<StockHistoryItem[]>([]);
  const [newStockChange, setNewStockChange] = useState("");
  const [newStockNote, setNewStockNote] = useState("");

  const [images, setImages] = useState<string[]>([]);
  const [imageInput, setImageInput] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  // State for Product Variants
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [vColorName, setVColorName] = useState("");
  const [vColorHex, setVColorHex] = useState("#000000");
  const [vSize, setVSize] = useState("Standard");
  const [vFabric, setVFabric] = useState("");
  const [vSku, setVSku] = useState("");
  const [vPrice, setVPrice] = useState("");
  const [vStock, setVStock] = useState("");

  // Status & Labels
  const [status, setStatus] = useState<"draft" | "published" | "hidden" | "archived">("published");
  const [isNewArrival, setIsNewArrival] = useState(true);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isTrending, setIsTrending] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isSale, setIsSale] = useState(false);
  const [isLimitedEdition, setIsLimitedEdition] = useState(false);
  const [specifications, setSpecifications] = useState<ProductSpecification[]>([]);
  const [drapeSpecifications, setDrapeSpecifications] = useState<Record<string, string>>({});

  const [isSaving, setIsSaving] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Bulk operation updates
  const [bulkStockVal, setBulkStockVal] = useState("");
  const [bulkPriceVal, setBulkPriceVal] = useState("");
  const [showBulkControls, setShowBulkControls] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Clean form state
  const resetForm = () => {
    setName("");
    setSlug("");
    setSku("");
    setBarcode("");
    setBrand("Woven Banaras");
    setCategory("Banarasi Silk");
    setSubcategory("");
    setCollectionName("The Signature Edit");
    setFabric(SareeFabric.BANARASI_SILK);
    setWeave(SareeWeave.HANDLOOM_ZARI);
    setOccasion("");
    setCountryOfOrigin("India");
    setTagsInput("");
    setShortDescription("");
    setDescription("");
    setCareInstructions("Dry Clean Only. Wrapped in muslin coordinates.");
    setVideoUrl("");
    setCostPrice("");
    setPrice("");
    setMrp("");
    setDiscountPercent("");
    setDiscountPrice("");
    setTaxClass("GST 5%");
    setStock("10");
    setReservedStock("0");
    setLowStockAlert("3");
    setBackorder(false);
    setStockHistory([]);
    setNewStockChange("");
    setNewStockNote("");
    setImages([]);
    setImageInput("");
    setVariants([]);
    setVColorName("");
    setVColorHex("#000000");
    setVSize("Standard");
    setVFabric("");
    setVSku("");
    setVPrice("");
    setVStock("");
    setStatus("published");
    setIsNewArrival(true);
    setIsBestSeller(false);
    setIsTrending(false);
    setIsFeatured(false);
    setIsSale(false);
    setIsLimitedEdition(false);
    
    if (drapeSpecTemplate && drapeSpecTemplate.fields) {
      const initialSpecs: Record<string, string> = {};
      drapeSpecTemplate.fields.forEach(field => {
        initialSpecs[field.id] = field.defaultValue || "";
      });
      setDrapeSpecifications(initialSpecs);
    } else {
      setDrapeSpecifications({});
    }
    
    setSpecifications([]);
    setEditingId(null);
    setValidationError(null);
    setFormTab("basic");
  };

  // Generate unique Slug from Name
  const generateSlugFromName = (val: string) => {
    return val
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (!editingId) {
      setSlug(generateSlugFromName(val));
    }
  };

  // Pricing correlation logic
  const handlePriceChange = (val: string) => {
    setPrice(val);
    recalculateDiscount(val, mrp);
  };

  const handleMrpChange = (val: string) => {
    setMrp(val);
    recalculateDiscount(price, val);
  };

  const recalculateDiscount = (currentPrice: string, maxPrice: string) => {
    const p = parseFloat(currentPrice);
    const m = parseFloat(maxPrice);
    if (p && m && m > p) {
      const diff = m - p;
      const pct = Math.round((diff / m) * 100);
      setDiscountPercent(pct.toString());
      setDiscountPrice(p.toString());
    } else {
      setDiscountPercent("");
      setDiscountPrice("");
    }
  };

  // Trigger form open for new product
  const handleAddClick = () => {
    resetForm();
    setIsFormOpen(true);
  };

  // Edit product
  const handleEditClick = (product: SareeProduct) => {
    resetForm();
    setEditingId(product.id);
    setName(product.name);
    setSlug(product.slug || generateSlugFromName(product.name));
    setSku(product.sku);
    setBarcode(product.barcode || "");
    setBrand(product.brand || "Woven Banaras");
    setCategory(product.category || "Banarasi Silk");
    setSubcategory(product.subcategory || "");
    setCollectionName(product.collection || "");
    setFabric(product.fabric || SareeFabric.BANARASI_SILK);
    setWeave(product.weave || SareeWeave.HANDLOOM_ZARI);
    setOccasion(product.occasion || "");
    setCountryOfOrigin(product.countryOfOrigin || "India");
    setTagsInput(product.tags ? product.tags.join(", ") : "");
    setShortDescription(product.shortDescription || "");
    setDescription(product.description || "");
    setCareInstructions(product.careInstructions || "");
    setVideoUrl(product.videoUrl || "");
    setCostPrice(product.costPrice ? product.costPrice.toString() : "");
    setPrice(product.price ? product.price.toString() : "");
    setMrp(product.mrp ? product.mrp.toString() : "");
    setDiscountPercent(product.discountPercent ? product.discountPercent.toString() : "");
    setDiscountPrice(product.discountPrice ? product.discountPrice.toString() : "");
    setTaxClass(product.taxClass || "GST 5%");
    setStock(product.stock ? product.stock.toString() : "0");
    setReservedStock(product.reservedStock ? product.reservedStock.toString() : "0");
    setLowStockAlert(product.lowStockAlert ? product.lowStockAlert.toString() : "3");
    setBackorder(product.backorder || false);
    setStockHistory(product.stockHistory || []);
    setImages(product.images || []);
    setVariants(product.variants || []);
    setStatus(product.status || (product.isDisabled ? "hidden" : "published"));
    setIsNewArrival(product.isNewArrival || false);
    setIsBestSeller(product.isBestSeller || false);
    setIsTrending(product.isTrending || false);
    setIsFeatured(product.isFeatured || false);
    setIsSale(product.isSale || false);
    setIsLimitedEdition(product.isLimitedEdition || false);
    setSpecifications((product.specifications || []).map(s => ({ ...s, required: s.required ?? false })));
    
    // Load Drape Specs
    if (drapeSpecTemplate && drapeSpecTemplate.fields) {
      const specs: Record<string, string> = {};
      drapeSpecTemplate.fields.forEach(field => {
        specs[field.id] = product.drapeSpecifications?.[field.id] || field.defaultValue || "";
      });
      setDrapeSpecifications(specs);
    } else {
      setDrapeSpecifications(product.drapeSpecifications || {});
    }
    
    setIsFormOpen(true);
  };

  // Duplicate/Clone Product
  const handleDuplicateClick = async (product: SareeProduct) => {
    try {
      const clonedSku = `${product.sku}-COPY-${Math.floor(Math.random() * 1000)}`;
      const clonedSlug = `${product.slug || generateSlugFromName(product.name)}-copy-${Math.floor(Math.random() * 1000)}`;
      const cloned: SareeProduct = {
        ...product,
        id: `prod-${Date.now()}`,
        name: `${product.name} (Copy)`,
        sku: clonedSku,
        slug: clonedSlug,
        status: "draft",
        createdAt: new Date().toISOString(),
      };
      await saveProduct(cloned);
      addNotification("Product Cloned", `${product.name} duplicated into draft successfully.`, "system");
    } catch (err) {
      console.error(err);
      alert("Error duplicating product.");
    }
  };

  // Archive Product
  const handleArchiveClick = async (product: SareeProduct) => {
    try {
      const updated: SareeProduct = {
        ...product,
        status: "archived",
        isArchived: true,
        isDisabled: true
      };
      await saveProduct(updated);
      addNotification("Product Archived", `${product.name} moved to archives.`, "system");
    } catch (err) {
      console.error(err);
    }
  };

  // Restore Product from Archive/Delete state
  const handleRestoreClick = async (product: SareeProduct) => {
    try {
      const updated: SareeProduct = {
        ...product,
        status: "published",
        isArchived: false,
        isDeleted: false,
        isDisabled: false
      };
      await saveProduct(updated);
      addNotification("Product Restored", `${product.name} is now published in catalog.`, "system");
    } catch (err) {
      console.error(err);
    }
  };

  // Soft Delete
  const handleSoftDeleteClick = async (product: SareeProduct) => {
    try {
      const updated: SareeProduct = {
        ...product,
        isDeleted: true,
        status: "archived"
      };
      await saveProduct(updated);
      addNotification("Product Soft-Deleted", `${product.name} moved to trash.`, "system");
    } catch (err) {
      console.error(err);
    }
  };

  // Permanent Delete
  const handlePermanentDeleteClick = async (productId: string) => {
    if (confirm("Are you absolutely sure you want to permanently delete this product? This action cannot be undone!")) {
      try {
        await deleteProduct(productId);
        addNotification("Product Purged", "Design removed permanently from Cloud storage.", "system");
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Add stock adjustment
  const handleAddStockChange = () => {
    const change = parseInt(newStockChange);
    if (!change && change !== 0) return;
    const item: StockHistoryItem = {
      date: new Date().toISOString(),
      change,
      note: newStockNote || "Manual inventory adjustment"
    };
    const updatedHistory = [item, ...stockHistory];
    setStockHistory(updatedHistory);
    
    const newTotal = Math.max(0, parseInt(stock || "0") + change);
    setStock(newTotal.toString());
    
    setNewStockChange("");
    setNewStockNote("");
  };

  // Add a variant
  const handleAddVariant = () => {
    if (!vSku) {
      alert("Variant SKU is required.");
      return;
    }
    const newVariant: ProductVariant = {
      id: `var-${Date.now()}`,
      colorName: vColorName || null,
      colorHex: vColorHex || null,
      size: vSize || null,
      fabricVariant: vFabric || null,
      sku: vSku,
      price: parseFloat(vPrice) || parseFloat(price) || 0,
      stock: parseInt(vStock) || 0,
      images: images.slice(0, 1)
    };
    setVariants([...variants, newVariant]);
    // Clear inputs
    setVColorName("");
    setVColorHex("#000000");
    setVSize("Standard");
    setVFabric("");
    setVSku("");
    setVPrice("");
    setVStock("");
  };

  // Remove variant
  const handleRemoveVariant = (variantId: string) => {
    setVariants(variants.filter(v => v.id !== variantId));
  };

  // Append image URL
  const handleAddImageUrl = () => {
    if (imageInput.trim()) {
      setImages([...images, imageInput.trim()]);
      setImageInput("");
    }
  };

  // Reorder Images (Move Up / Down)
  const handleMoveImage = (index: number, direction: "up" | "down") => {
    const nextIndex = direction === "up" ? index - 1 : index + 1;
    if (nextIndex < 0 || nextIndex >= images.length) return;
    const reordered = [...images];
    const temp = reordered[index];
    reordered[index] = reordered[nextIndex];
    reordered[nextIndex] = temp;
    setImages(reordered);
  };

  // Delete image
  const handleDeleteImage = (index: number) => {
    setImages(images.filter((_, i) => i !== index));
  };

  // client-side Image compression logic
  const handleCompressImageAt = async (index: number) => {
    try {
      const url = images[index];
      if (!url.startsWith("data:image")) {
        alert("Only newly uploaded Base64 images can be re-compressed inside client browser.");
        return;
      }
      // Create image element
      const img = new Image();
      img.src = url;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        const scaleFactor = 0.7; // shrink scale
        canvas.width = img.width * scaleFactor;
        canvas.height = img.height * scaleFactor;
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressedBase64 = canvas.toDataURL("image/jpeg", 0.6); // 60% quality jpeg compression
        const updated = [...images];
        updated[index] = compressedBase64;
        setImages(updated);
        addNotification("Image Compressed", "Image canvas size reduced successfully.", "system");
      };
    } catch (err) {
      console.error(err);
    }
  };

  // Drag and Drop files upload helper
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      await processUploadedFiles(files);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      await processUploadedFiles(files);
    }
  };

  const processUploadedFiles = async (files: FileList) => {
    setIsUploading(true);
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      try {
        // Firebase Storage is currently disconnected.
        // Falling back to local Base64 URL for preview only.
        const reader = new FileReader();
        reader.onload = (event) => {
          const img = new Image();
          img.src = event.target?.result as string;
          img.onload = () => {
            const canvas = document.createElement("canvas");
            const ctx = canvas.getContext("2d");
            // Standard bounding boxes for premium product view (800x1100 px)
            const maxW = 800;
            const maxH = 1100;
            let w = img.width;
            let h = img.height;
            if (w > h) {
              if (w > maxW) {
                h *= maxW / w;
                w = maxW;
              }
            } else {
              if (h > maxH) {
                w *= maxH / h;
                h = maxH;
              }
            }
            canvas.width = w;
            canvas.height = h;
            ctx?.drawImage(img, 0, 0, w, h);
            const compressedUrl = canvas.toDataURL("image/jpeg", 0.7);
            setImages(prev => [...prev, compressedUrl]);
          };
        };
        reader.readAsDataURL(file);
      } catch (err) {
        console.error("Local file processing failed:", err);
      }
    }
    setIsUploading(false);
  };

  // Form Submit CRUD (Create or Update)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    // Required fields check
    if (!name.trim() || !sku.trim() || !slug.trim() || !price.trim() || !stock.trim()) {
      setValidationError("Please fill in all mandatory fields: Saree Name, SKU, Slug, Price, and Stock reserves.");
      setFormTab("basic");
      return;
    }

    // SKU duplication check
    const isDupSku = products.some(p => p.sku.toLowerCase() === sku.trim().toLowerCase() && p.id !== editingId);
    if (isDupSku) {
      setValidationError(`Duplicate SKU alert: The SKU '${sku}' is already assigned to another luxury item inside catalog.`);
      setFormTab("basic");
      return;
    }

    // Slug duplication check
    const finalSlug = slug.trim() || generateSlugFromName(name);
    const isDupSlug = products.some(p => (p.slug || "").toLowerCase() === finalSlug.toLowerCase() && p.id !== editingId);
    if (isDupSlug) {
      setValidationError(`Duplicate Slug alert: The slug url segment '${finalSlug}' is already active for another product.`);
      setFormTab("basic");
      return;
    }

    // Pricing checks
    const parsedPrice = parseFloat(price);
    const parsedCost = parseFloat(costPrice);
    const parsedMrp = parseFloat(mrp);
    if (parsedPrice < 0) {
      setValidationError("Price must be a positive number.");
      setFormTab("pricing");
      return;
    }
    if (parsedCost && parsedCost < 0) {
      setValidationError("Cost price must be a positive number.");
      setFormTab("pricing");
      return;
    }
    if (parsedMrp && parsedMrp < parsedPrice) {
      setValidationError("MRP (Original price) cannot be lower than the Selling Price.");
      setFormTab("pricing");
      return;
    }

    setIsSaving(true);
    try {
      const pId = editingId || `prod-${Date.now()}`;
      
      // Parse tags
      const parsedTags = tagsInput
        .split(",")
        .map(t => t.trim().toLowerCase())
        .filter(t => t.length > 0);

      // Default fallback images
      const finalImages = images.length > 0 ? images : ["https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80"];

      const finalProduct: SareeProduct = {
        id: pId,
        name: name.trim(),
        sku: sku.trim().toUpperCase(),
        slug: finalSlug,
        barcode: barcode.trim(),
        brand: brand.trim(),
        category: category.trim(),
        subcategory: subcategory.trim(),
        collection: collectionName.trim() || "Signature Series",
        fabric,
        weave,
        occasion: occasion.trim(),
        countryOfOrigin: countryOfOrigin.trim(),
        tags: parsedTags.length > 0 ? parsedTags : [fabric.toLowerCase(), "handloom"],
        shortDescription: shortDescription.trim(),
        description: description.trim(),
        careInstructions: careInstructions.trim(),
        videoUrl: videoUrl.trim(),
        price: parsedPrice,
        costPrice: isNaN(parsedCost) ? null : parsedCost,
        mrp: isNaN(parsedMrp) ? null : parsedMrp,
        discountPercent: isNaN(parseFloat(discountPercent)) ? null : parseFloat(discountPercent),
        discountPrice: discountPrice ? parseFloat(discountPrice) : null,
        taxClass,
        stock: Math.max(0, parseInt(stock)),
        reservedStock: parseInt(reservedStock) || 0,
        lowStockAlert: parseInt(lowStockAlert) || 3,
        backorder,
        stockHistory,
        variants,
        images: finalImages,
        colors: variants.length > 0 
          ? variants.map(v => ({ name: v.colorName || "Custom", hex: v.colorHex || "#000000" }))
          : [{ name: "Standard Color", hex: "#C8A96A" }],
        blouseIncluded: true,
        sareeLength: "5.5 Meters",
        blouseLength: "0.8 Meters",
        rating: 4.9,
        reviewCount: 15,
        isNewArrival,
        isBestSeller,
        isTrending,
        isFeatured,
        isSale,
        isLimitedEdition,
        specifications: specifications.filter(s => s.enabled),
        drapeSpecifications,
        createdAt: editingId ? (products.find(p => p.id === editingId)?.createdAt || new Date().toISOString()) : new Date().toISOString(),
        status,
        isDisabled: status === "hidden" || status === "archived",
        isArchived: status === "archived",
        isDeleted: activeTab === "deleted"
      };

      await saveProduct(finalProduct);
      setIsFormOpen(false);
      resetForm();
    } catch (e: any) {
      console.error(e);
      setValidationError(`Firebase Error: ${e.message || "Failed to save product in Firebase Cloud database. Please check connection."}`);
    } finally {
      setIsSaving(false);
    }
  };

  // CSV Export Engine
  const handleExportCSV = () => {
    const headers = ["ID", "Name", "SKU", "Slug", "Barcode", "Price", "Cost Price", "MRP", "Stock", "Category", "Collection", "Fabric", "Weave", "Status"];
    const rows = filteredProducts.map(p => [
      p.id,
      p.name,
      p.sku,
      p.slug || "",
      p.barcode || "",
      p.price,
      p.costPrice || "",
      p.mrp || "",
      p.stock,
      p.category || "",
      p.collection || "",
      p.fabric,
      p.weave || "",
      p.status || (p.isDisabled ? "hidden" : "published")
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), ...rows.map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(","))].join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `wovenbanaras_catalog_export_${activeTab}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addNotification("CSV Export Complete", `Exported catalog records to spreadsheet file successfully.`, "system");
  };

  // CSV Import File trigger
  const handleCSVImportTrigger = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        const lines = text.split("\n");
        if (lines.length < 2) return;
        
        const headers = lines[0].split(",").map(h => h.trim().replace(/"/g, ""));
        let count = 0;
        
        for (let i = 1; i < lines.length; i++) {
          const line = lines[i].trim();
          if (!line) continue;
          
          const matches = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || [];
          const values = matches.map(v => v.replace(/^"|"$/g, "").replace(/""/g, '"'));
          
          const rowData: Record<string, string> = {};
          headers.forEach((h, idx) => {
            rowData[h] = values[idx] || "";
          });

          if (!rowData["Name"] || !rowData["SKU"] || !rowData["Price"]) continue;

          const pId = rowData["ID"] || `prod-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
          const product: SareeProduct = {
            id: pId,
            name: rowData["Name"],
            sku: rowData["SKU"].toUpperCase(),
            slug: rowData["Slug"] || generateSlugFromName(rowData["Name"]),
            barcode: rowData["Barcode"] || "",
            price: parseFloat(rowData["Price"]) || 0,
            costPrice: isNaN(parseFloat(rowData["Cost Price"])) ? null : parseFloat(rowData["Cost Price"]),
            mrp: isNaN(parseFloat(rowData["MRP"])) ? null : parseFloat(rowData["MRP"]),
            stock: parseInt(rowData["Stock"]) || 0,
            category: rowData["Category"] || "Banarasi Silk",
            collection: rowData["Collection"] || "Signature Series",
            fabric: (rowData["Fabric"] as SareeFabric) || SareeFabric.BANARASI_SILK,
            weave: (rowData["Weave"] as SareeWeave) || SareeWeave.HANDLOOM_ZARI,
            description: `${rowData["Name"]} imported from CSV catalog.`,
            images: ["https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80"],
            colors: [{ name: "Standard Color", hex: "#C8A96A" }],
            blouseIncluded: true,
            sareeLength: "5.5 Meters",
            blouseLength: "0.8 Meters",
            careInstructions: "Dry Clean Only",
            rating: 4.9,
            reviewCount: 1,
            isNewArrival: true,
            isBestSeller: false,
            tags: ["imported", "csv"],
            createdAt: new Date().toISOString(),
            status: (rowData["Status"] as any) || "published",
            isDisabled: rowData["Status"] === "hidden" || rowData["Status"] === "archived",
          };
          await saveProduct(product);
          count++;
        }
        addNotification("CSV Catalog Imported", `Successfully injected ${count} products into live Firestore vault.`, "system");
      } catch (err) {
        console.error(err);
        alert("Error parsing CSV catalog file. Check format standards.");
      }
    };
    reader.readAsText(file);
  };

  // Bulk operation executor
  const handleExecuteBulkAction = async (action: "publish" | "hide" | "archive" | "delete" | "restore" | "updateStock" | "updatePrice") => {
    if (selectedIds.length === 0) {
      alert("Please select at least one item from the register.");
      return;
    }
    try {
      let updateCount = 0;
      for (const id of selectedIds) {
        const prod = products.find(p => p.id === id);
        if (!prod) continue;

        let updated: SareeProduct = { ...prod };
        if (action === "publish") {
          updated.status = "published";
          updated.isDisabled = false;
          updated.isArchived = false;
          updated.isDeleted = false;
        } else if (action === "hide") {
          updated.status = "hidden";
          updated.isDisabled = true;
        } else if (action === "archive") {
          updated.status = "archived";
          updated.isArchived = true;
          updated.isDisabled = true;
        } else if (action === "delete") {
          updated.isDeleted = true;
          updated.status = "archived";
        } else if (action === "restore") {
          updated.isDeleted = false;
          updated.isArchived = false;
          updated.status = "published";
          updated.isDisabled = false;
        } else if (action === "updateStock") {
          const sVal = parseInt(bulkStockVal);
          if (isNaN(sVal)) continue;
          updated.stock = Math.max(0, sVal);
        } else if (action === "updatePrice") {
          const pVal = parseFloat(bulkPriceVal);
          if (isNaN(pVal) || pVal < 0) continue;
          updated.price = pVal;
        }

        await saveProduct(updated);
        updateCount++;
      }
      addNotification("Bulk Execution Success", `Successfully updated ${updateCount} records in real-time.`, "system");
      setSelectedIds([]);
      setShowBulkControls(false);
      setBulkStockVal("");
      setBulkPriceVal("");
    } catch (err) {
      console.error(err);
      alert("An error occurred during bulk modification.");
    }
  };

  // Selection toggle helper
  const handleSelectAll = (isChecked: boolean) => {
    if (isChecked) {
      setSelectedIds(filteredProducts.map(p => p.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectItem = (id: string, isChecked: boolean) => {
    if (isChecked) {
      setSelectedIds([...selectedIds, id]);
    } else {
      setSelectedIds(selectedIds.filter(item => item !== id));
    }
  };

  // Master Filter & Search Logic
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      // 1. Tab segregation
      if (activeTab === "deleted") {
        if (!p.isDeleted) return false;
      } else if (activeTab === "archived") {
        if (p.isDeleted || (!p.isArchived && p.status !== "archived")) return false;
      } else {
        // Active tab
        if (p.isDeleted || p.isArchived || p.status === "archived") return false;
      }

      // 2. Search query by: Name, SKU, Barcode, Category, Brand
      const s = searchTerm.toLowerCase();
      if (s) {
        const matchesSearch = 
          p.name.toLowerCase().includes(s) ||
          p.sku.toLowerCase().includes(s) ||
          (p.barcode || "").toLowerCase().includes(s) ||
          (p.category || "").toLowerCase().includes(s) ||
          (p.brand || "").toLowerCase().includes(s);
        if (!matchesSearch) return false;
      }

      // 3. Category Filter
      if (filterCategory && p.category !== filterCategory) return false;

      // 4. Collection Filter
      if (filterCollection && p.collection !== filterCollection) return false;

      // 5. Visibility Status Filter
      if (filterStatus && p.status !== filterStatus) return false;

      // 6. Brand Filter
      if (filterBrand && p.brand !== filterBrand) return false;

      // 7. Stock status Filter
      if (filterStock) {
        if (filterStock === "oos" && p.stock > 0) return false;
        if (filterStock === "low" && (p.stock === 0 || p.stock > (p.lowStockAlert || 3))) return false;
        if (filterStock === "instock" && p.stock === 0) return false;
      }

      return true;
    });
  }, [products, activeTab, searchTerm, filterCategory, filterCollection, filterStatus, filterStock, filterBrand]);

  // Unique categories, brands and collections for filter selector values
  const uniqueCategories = useMemo(() => {
    if (categories && categories.length > 0) {
      return Array.from(new Set(categories.map(c => c.name).filter(Boolean)));
    }
    return Array.from(new Set(products.map(p => p.category || "Banarasi Silk").filter(Boolean)));
  }, [products, categories]);

  const uniqueBrands = useMemo(() => {
    return Array.from(new Set(products.map(p => p.brand || "Woven Banaras").filter(Boolean)));
  }, [products]);

  const uniqueCollections = useMemo(() => {
    return Array.from(new Set(products.map(p => p.collection || "Signature Series").filter(Boolean)));
  }, [products]);

  return (
    <div className="w-full bg-[#FAF9F6] pb-24 px-4 sm:px-8 min-h-screen animate-fade-in font-sans">
      
      {/* 1. Header Banner */}
      <div className="max-w-7xl mx-auto pt-10 pb-6 border-b border-neutral-200 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-1.5 mb-1">
            <Sparkles size={14} className="text-[#C8A96A]" />
            <span className="text-[10px] tracking-[0.3em] text-[#C8A96A] font-bold uppercase">PRODUCT MANAGEMENT</span>
          </div>
          <h2 className="text-xl sm:text-3xl font-serif text-[#111111] tracking-[0.1em] font-bold">Product Catalog</h2>
          <p className="text-xs text-neutral-500 mt-1">Manage luxury designer items, inventories, variants, and real-time storefront synchronization.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* CSV Import */}
          <label className="py-2.5 px-4 border border-neutral-300 bg-white hover:border-[#C8A96A] text-[10px] tracking-wider font-bold uppercase hover:text-[#C8A96A] transition-colors flex items-center justify-center gap-1.5 cursor-pointer rounded">
            <FileSpreadsheet size={14} />
            <span>IMPORT CSV</span>
            <input type="file" accept=".csv" className="hidden" onChange={handleCSVImportTrigger} />
          </label>

          {/* CSV Export */}
          <button
            onClick={handleExportCSV}
            className="py-2.5 px-4 border border-neutral-300 bg-white hover:border-[#C8A96A] text-[10px] tracking-wider font-bold uppercase hover:text-[#C8A96A] transition-colors flex items-center justify-center gap-1.5 cursor-pointer rounded"
          >
            <Download size={14} />
            <span>EXPORT CSV</span>
          </button>

          {/* Inject new Saree button */}
          <button
            onClick={handleAddClick}
            className="py-2.5 px-6 bg-[#111111] hover:bg-[#C8A96A] text-white text-[10px] tracking-widest font-bold uppercase hover:text-[#111111] transition-all flex items-center justify-center gap-2 cursor-pointer rounded shadow-sm hover:shadow"
          >
            <Plus size={15} />
            <span>ADD PRODUCT</span>
          </button>
        </div>
      </div>

      {/* 2. TABBED SEGREGATION */}
      <div className="max-w-7xl mx-auto mt-8 flex border-b border-neutral-200 overflow-x-auto whitespace-nowrap scrollbar-none gap-2">
        <button
          onClick={() => { setActiveTab("active"); setSelectedIds([]); }}
          className={`py-3 px-6 text-xs font-serif tracking-widest uppercase font-bold border-b-2 transition-colors flex items-center gap-2 cursor-pointer shrink-0 ${
            activeTab === "active" ? "border-[#C8A96A] text-[#111111]" : "border-transparent text-neutral-400 hover:text-neutral-600"
          }`}
        >
          <Database size={13} />
          <span>Active Products</span>
          <span className="ml-1.5 py-0.5 px-2 bg-neutral-100 text-neutral-600 rounded-full text-[10px]">
            {products.filter(p => !p.isDeleted && !p.isArchived && p.status !== "archived").length}
          </span>
        </button>

        <button
          onClick={() => { setActiveTab("archived"); setSelectedIds([]); }}
          className={`py-3 px-6 text-xs font-serif tracking-widest uppercase font-bold border-b-2 transition-colors flex items-center gap-2 cursor-pointer shrink-0 ${
            activeTab === "archived" ? "border-[#C8A96A] text-[#111111]" : "border-transparent text-neutral-400 hover:text-neutral-600"
          }`}
        >
          <Archive size={13} />
          <span>Archives / Discontinued</span>
          <span className="ml-1.5 py-0.5 px-2 bg-amber-50 text-amber-700 rounded-full text-[10px]">
            {products.filter(p => !p.isDeleted && (p.isArchived || p.status === "archived")).length}
          </span>
        </button>

        <button
          onClick={() => { setActiveTab("deleted"); setSelectedIds([]); }}
          className={`py-3 px-6 text-xs font-serif tracking-widest uppercase font-bold border-b-2 transition-colors flex items-center gap-2 cursor-pointer shrink-0 ${
            activeTab === "deleted" ? "border-[#C8A96A] text-[#111111]" : "border-transparent text-neutral-400 hover:text-neutral-600"
          }`}
        >
          <Trash2 size={13} />
          <span>Soft Trash Bin</span>
          <span className="ml-1.5 py-0.5 px-2 bg-red-50 text-red-600 rounded-full text-[10px]">
            {products.filter(p => p.isDeleted).length}
          </span>
        </button>
      </div>

      {/* 3. CONTROLS PANEL: SEARCH & MULTI-FILTERS */}
      <div className="max-w-7xl mx-auto mt-6 bg-white p-4 sm:p-6 border border-neutral-200/80 shadow-xs rounded-xl">
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          
          {/* Search bar */}
          <div className="md:col-span-2 relative">
            <Search className="absolute left-3 top-2.5 text-neutral-400" size={16} />
            <input
              type="text"
              placeholder="Search Name, SKU, Barcode, Brand..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full bg-[#FAF9F6] border border-neutral-200 rounded-lg pl-9 pr-4 py-2 text-xs focus:outline-none focus:border-[#C8A96A] transition-colors"
            />
          </div>

          {/* Category filter */}
          <div>
            <select
              value={filterCategory}
              onChange={e => setFilterCategory(e.target.value)}
              className="w-full bg-[#FAF9F6] border border-neutral-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A] transition-colors"
            >
              <option value="">All Categories</option>
              {uniqueCategories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {/* Collection Filter */}
          <div>
            <select
              value={filterCollection}
              onChange={e => setFilterCollection(e.target.value)}
              className="w-full bg-[#FAF9F6] border border-neutral-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A] transition-colors"
            >
              <option value="">All Collections</option>
              {uniqueCollections.map(col => (
                <option key={col} value={col}>{col}</option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
              className="w-full bg-[#FAF9F6] border border-neutral-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A] transition-colors"
            >
              <option value="">All Statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="hidden">Hidden</option>
            </select>
          </div>

          {/* Stock state filter */}
          <div>
            <select
              value={filterStock}
              onChange={e => setFilterStock(e.target.value)}
              className="w-full bg-[#FAF9F6] border border-neutral-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A] transition-colors"
            >
              <option value="">All Stock Levels</option>
              <option value="instock">In Stock</option>
              <option value="low">Low Stock Alert</option>
              <option value="oos">Out of Stock</option>
            </select>
          </div>
        </div>

        {/* Clear filters trigger */}
        {(searchTerm || filterCategory || filterCollection || filterStatus || filterStock || filterBrand) && (
          <div className="flex justify-end mt-4">
            <button
              onClick={() => {
                setSearchTerm("");
                setFilterCategory("");
                setFilterCollection("");
                setFilterStatus("");
                setFilterStock("");
                setFilterBrand("");
              }}
              className="text-[10px] tracking-wider text-[#C8A96A] hover:underline font-bold flex items-center gap-1"
            >
              <RefreshCw size={10} />
              <span>CLEAR ALL FILTERS</span>
            </button>
          </div>
        )}
      </div>

      {/* 4. BULK ACTIONS RAIL */}
      {selectedIds.length > 0 && (
        <div className="max-w-7xl mx-auto mt-6 bg-[#FAF9F6] border border-[#C8A96A] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl shadow-xs animate-fade-in">
          <div className="flex items-center gap-2">
            <span className="text-[10px] tracking-wider font-bold bg-[#111111] text-[#FAF9F6] px-2.5 py-1 rounded">
              {selectedIds.length} SELECTED
            </span>
            <span className="text-xs text-neutral-600 font-serif">Apply mass-updates or state changes:</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {activeTab === "active" && (
              <>
                <button
                  onClick={() => handleExecuteBulkAction("publish")}
                  className="py-1.5 px-3 border border-neutral-300 hover:border-[#C8A96A] text-[9px] tracking-wider font-bold uppercase hover:bg-white rounded transition-colors"
                >
                  Publish
                </button>
                <button
                  onClick={() => handleExecuteBulkAction("hide")}
                  className="py-1.5 px-3 border border-neutral-300 hover:border-[#C8A96A] text-[9px] tracking-wider font-bold uppercase hover:bg-white rounded transition-colors"
                >
                  Hide
                </button>
                <button
                  onClick={() => handleExecuteBulkAction("archive")}
                  className="py-1.5 px-3 border border-neutral-300 hover:border-[#C8A96A] text-[9px] tracking-wider font-bold uppercase hover:bg-white rounded transition-colors"
                >
                  Archive
                </button>
                <button
                  onClick={() => handleExecuteBulkAction("delete")}
                  className="py-1.5 px-3 border border-red-300 text-red-600 hover:bg-red-50 text-[9px] tracking-wider font-bold uppercase rounded transition-colors"
                >
                  Soft Delete
                </button>
              </>
            )}

            {activeTab === "archived" && (
              <>
                <button
                  onClick={() => handleExecuteBulkAction("restore")}
                  className="py-1.5 px-3 border border-green-300 text-green-700 hover:bg-green-50 text-[9px] tracking-wider font-bold uppercase rounded transition-colors"
                >
                  Restore to Catalog
                </button>
                <button
                  onClick={() => handleExecuteBulkAction("delete")}
                  className="py-1.5 px-3 border border-red-300 text-red-600 hover:bg-red-50 text-[9px] tracking-wider font-bold uppercase rounded transition-colors"
                >
                  Trash Bin
                </button>
              </>
            )}

            {activeTab === "deleted" && (
              <>
                <button
                  onClick={() => handleExecuteBulkAction("restore")}
                  className="py-1.5 px-3 border border-green-300 text-green-700 hover:bg-green-50 text-[9px] tracking-wider font-bold uppercase rounded transition-colors"
                >
                  Restore to Catalog
                </button>
                <button
                  onClick={async () => {
                    if (confirm(`Permanently delete all ${selectedIds.length} selected items? This is irreversible!`)) {
                      for (const id of selectedIds) {
                        await deleteProduct(id);
                      }
                      addNotification("Bulk Purged", `Purged ${selectedIds.length} items from database.`, "system");
                      setSelectedIds([]);
                    }
                  }}
                  className="py-1.5 px-3 bg-red-600 text-white hover:bg-red-700 text-[9px] tracking-wider font-bold uppercase rounded transition-colors"
                >
                  PERMANENTLY PURGE ALL
                </button>
              </>
            )}

            {/* Price/Stock inline updating */}
            <div className="flex items-center gap-1.5 border-l border-neutral-300 pl-3">
              <input
                type="number"
                placeholder="Bulk Stock"
                value={bulkStockVal}
                onChange={e => setBulkStockVal(e.target.value)}
                className="w-20 bg-white border border-neutral-200 rounded px-1.5 py-1 text-[10px] focus:outline-none"
              />
              <button
                onClick={() => handleExecuteBulkAction("updateStock")}
                className="py-1 px-2.5 bg-[#111111] text-white rounded text-[8px] tracking-wider font-bold uppercase"
              >
                Set Stock
              </button>
            </div>

            <div className="flex items-center gap-1.5 border-l border-neutral-300 pl-3">
              <input
                type="number"
                placeholder="Bulk Price"
                value={bulkPriceVal}
                onChange={e => setBulkPriceVal(e.target.value)}
                className="w-20 bg-white border border-neutral-200 rounded px-1.5 py-1 text-[10px] focus:outline-none"
              />
              <button
                onClick={() => handleExecuteBulkAction("updatePrice")}
                className="py-1 px-2.5 bg-[#111111] text-white rounded text-[8px] tracking-wider font-bold uppercase"
              >
                Set Price
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. MASTER TABLE OF DRAPES / MOBILE CARDS */}
      <div className="max-w-7xl mx-auto mt-6 bg-white border border-neutral-200 shadow-sm rounded-xl overflow-hidden">
        {isMobile ? (
          <div className="flex flex-col divide-y divide-neutral-100">
            {filteredProducts.length === 0 ? (
              <div className="py-16 text-center text-neutral-400">
                <Info size={32} className="mx-auto mb-3 text-neutral-300" />
                <p className="text-sm font-serif">No luxury items found.</p>
              </div>
            ) : (
              filteredProducts.map(product => {
                const isLow = product.stock <= (product.lowStockAlert || 3);
                const isOos = product.stock === 0;
                return (
                  <div key={product.id} className="p-4 flex flex-col gap-4">
                    <div className="flex gap-4">
                      <div className="relative">
                        <img
                          src={product.images?.[0] || "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80"}
                          alt=""
                          className="h-24 w-16 object-cover bg-neutral-100 border border-neutral-200 rounded shadow-xs shrink-0"
                        />
                        <div className="absolute top-1 left-1">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(product.id)}
                            onChange={e => handleSelectItem(product.id, e.target.checked)}
                            className="rounded text-[#C8A96A] focus:ring-[#C8A96A] bg-white/80"
                          />
                        </div>
                      </div>
                      <div className="flex-grow min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-xs font-serif font-bold tracking-wider text-neutral-900 uppercase truncate">
                            {product.name}
                          </h4>
                        </div>
                        <span className="text-[9px] text-[#C8A96A] tracking-widest block uppercase font-bold mt-0.5">{product.sku}</span>
                        <div className="flex items-center gap-2 mt-2">
                          <span className="font-mono font-bold text-neutral-900 text-sm">₹{product.price.toLocaleString()}</span>
                          <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded border ${
                            isOos ? 'bg-red-50 text-red-600 border-red-100' : 
                            isLow ? 'bg-amber-50 text-amber-600 border-amber-100' : 
                            'bg-green-50 text-green-600 border-green-100'
                          }`}>
                            {product.stock} IN STOCK
                          </span>
                        </div>
                        <div className="mt-2 text-[9px] text-neutral-500 font-medium uppercase tracking-tight truncate">
                          {product.category} • {product.fabric}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-neutral-50 pt-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEditClick(product)}
                          className="p-2.5 bg-neutral-50 text-neutral-700 rounded-lg border border-neutral-200 active:bg-neutral-100"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleDuplicateClick(product)}
                          className="p-2.5 bg-neutral-50 text-neutral-700 rounded-lg border border-neutral-200 active:bg-neutral-100"
                        >
                          <Copy size={14} />
                        </button>
                      </div>
                      <div className="flex gap-2">
                        {activeTab === "active" ? (
                          <>
                            <button
                              onClick={() => handleArchiveClick(product)}
                              className="p-2.5 bg-amber-50 text-amber-600 rounded-lg border border-amber-100 active:bg-amber-100"
                            >
                              <Archive size={14} />
                            </button>
                            <button
                              onClick={() => handleSoftDeleteClick(product)}
                              className="p-2.5 bg-red-50 text-red-600 rounded-lg border border-red-100 active:bg-red-100"
                            >
                              <Trash2 size={14} />
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => handleRestoreClick(product)}
                            className="px-3 py-2 bg-green-50 text-green-600 rounded-lg border border-green-100 text-[9px] font-bold uppercase tracking-widest flex items-center gap-1.5 active:bg-green-100"
                          >
                            <RotateCcw size={12} />
                            <span>Restore</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#FAF9F6] border-b border-neutral-200 text-neutral-400 text-[10px] tracking-widest uppercase font-bold">
                  <th className="py-4 px-4 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={filteredProducts.length > 0 && selectedIds.length === filteredProducts.length}
                      onChange={e => handleSelectAll(e.target.checked)}
                      className="rounded text-[#C8A96A] focus:ring-[#C8A96A]"
                    />
                  </th>
                  <th className="py-4 px-4">DRAPE SUMMARY & STATUS</th>
                  <th className="py-4 px-2">SKU / BARCODE</th>
                  <th className="py-4 px-2">FABRIC COMPOSITION</th>
                  <th className="py-4 px-2">INVESTMENT VALUATION</th>
                  <th className="py-4 px-2">VARIANTS</th>
                  <th className="py-4 px-2 text-center">RESERVES STOCK</th>
                  <th className="py-4 px-4 text-right">OPERATIONAL TRIGGERS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-16 text-center text-neutral-400">
                      <Info size={32} className="mx-auto mb-3 text-neutral-300" />
                      <p className="text-sm font-serif">No luxury items matching criteria inside {activeTab} registry.</p>
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map(product => {
                    const isLow = product.stock <= (product.lowStockAlert || 3);
                    const isOos = product.stock === 0;

                    return (
                      <tr key={product.id} className="hover:bg-[#FAF9F6]/50 transition-colors">
                        {/* Checkbox */}
                        <td className="py-4 px-4 text-center">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(product.id)}
                            onChange={e => handleSelectItem(product.id, e.target.checked)}
                            className="rounded text-[#C8A96A] focus:ring-[#C8A96A]"
                          />
                        </td>

                        {/* Summary */}
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={product.images?.[0] || "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80"}
                              alt=""
                              loading="lazy"
                              className="h-14 w-10 object-cover bg-neutral-100 border border-neutral-200 rounded shadow-xs"
                            />
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="text-xs font-serif font-bold tracking-wider text-neutral-900 uppercase">
                                  {product.name}
                                </h4>
                                {/* Badges for status */}
                                {product.status === "draft" && (
                                  <span className="px-1.5 py-0.5 text-[8px] bg-yellow-50 text-yellow-600 border border-yellow-200 tracking-wider font-semibold uppercase rounded">Draft</span>
                                )}
                                {product.status === "hidden" && (
                                  <span className="px-1.5 py-0.5 text-[8px] bg-neutral-100 text-neutral-600 border border-neutral-200 tracking-wider font-semibold uppercase rounded">Hidden</span>
                                )}
                                {product.isArchived && (
                                  <span className="px-1.5 py-0.5 text-[8px] bg-amber-50 text-amber-600 border border-amber-200 tracking-wider font-semibold uppercase rounded">Archived</span>
                                )}
                              </div>
                              <span className="text-[9px] text-[#C8A96A] tracking-widest block uppercase font-bold mt-0.5">{product.collection}</span>
                              
                              {/* Tags inline */}
                              <div className="flex flex-wrap gap-1 mt-1.5">
                                {product.isNewArrival && <span className="text-[7px] font-bold bg-[#FAF9F6] text-[#C8A96A] px-1 rounded border border-[#C8A96A]/30">NEW</span>}
                                {product.isBestSeller && <span className="text-[7px] font-bold bg-[#FAF9F6] text-[#C8A96A] px-1 rounded border border-[#C8A96A]/30">BEST SELLER</span>}
                                {product.isTrending && <span className="text-[7px] font-bold bg-[#FAF9F6] text-[#C8A96A] px-1 rounded border border-[#C8A96A]/30">TRENDING</span>}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* SKU / Barcode */}
                        <td className="py-4 px-2">
                          <div className="font-mono text-[10px] text-neutral-900 uppercase font-semibold">{product.sku}</div>
                          {product.barcode && (
                            <div className="font-mono text-[9px] text-neutral-400 mt-0.5">Barcode: {product.barcode}</div>
                          )}
                        </td>

                        {/* Fabric / Brand */}
                        <td className="py-4 px-2">
                          <span className="font-semibold text-neutral-800 uppercase tracking-wider text-[10px]">{product.fabric}</span>
                          {product.brand && (
                            <div className="text-[9px] text-neutral-400 lowercase italic">Brand: {product.brand}</div>
                          )}
                        </td>

                        {/* Price / MRP */}
                        <td className="py-4 px-2">
                          <div className="font-mono font-bold text-neutral-900">₹{product.price.toLocaleString()}</div>
                          {product.mrp && product.mrp > product.price && (
                            <div className="font-mono text-[9px] text-neutral-400 line-through">₹{product.mrp.toLocaleString()}</div>
                          )}
                        </td>

                        {/* Variants counter */}
                        <td className="py-4 px-2">
                          {product.variants && product.variants.length > 0 ? (
                            <span className="py-0.5 px-1.5 bg-neutral-100 text-neutral-700 rounded text-[9px] font-medium uppercase font-mono">
                              {product.variants.length} Variants
                            </span>
                          ) : (
                            <span className="text-neutral-300 text-[10px] font-mono">None</span>
                          )}
                        </td>

                        {/* Stock reserves and status */}
                        <td className="py-4 px-2 text-center">
                          <span className={`font-mono font-bold text-xs ${isOos ? 'text-red-600' : isLow ? 'text-amber-600' : 'text-neutral-800'}`}>
                            {product.stock}
                          </span>
                          
                          {isOos ? (
                            <span className="block text-[8px] tracking-wider text-red-600 font-bold uppercase mt-1">OUT OF STOCK</span>
                          ) : isLow ? (
                            <span className="block text-[8px] tracking-wider text-amber-600 font-bold uppercase mt-1">LOW STOCK</span>
                          ) : (
                            <span className="block text-[8px] tracking-wider text-green-600 font-bold uppercase mt-1">IN VAULT</span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="py-4 px-4 text-right">
                          <div className="flex justify-end gap-2.5">
                            {activeTab === "active" && (
                              <>
                                <button
                                  onClick={() => handleEditClick(product)}
                                  className="p-2 bg-white border border-neutral-200 hover:border-[#C8A96A] hover:text-[#C8A96A] transition-all cursor-pointer rounded-lg shadow-2xs"
                                  title="Edit luxury drape details"
                                >
                                  <Edit2 size={13} />
                                </button>
                                <button
                                  onClick={() => handleDuplicateClick(product)}
                                  className="p-2 bg-white border border-neutral-200 hover:border-[#C8A96A] hover:text-[#C8A96A] transition-all cursor-pointer rounded-lg shadow-2xs"
                                  title="Duplicate design"
                                >
                                  <Copy size={13} />
                                </button>
                                <button
                                  onClick={() => handleArchiveClick(product)}
                                  className="p-2 bg-white border border-neutral-200 hover:border-amber-500 hover:text-amber-500 transition-all cursor-pointer rounded-lg shadow-2xs"
                                  title="Archive drape"
                                >
                                  <Archive size={13} />
                                </button>
                                <button
                                  onClick={() => handleSoftDeleteClick(product)}
                                  className="p-2 bg-white border border-neutral-200 hover:border-red-500 hover:text-red-500 transition-all cursor-pointer rounded-lg shadow-2xs"
                                  title="Move to soft trash"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </>
                            )}

                            {activeTab === "archived" && (
                              <>
                                <button
                                  onClick={() => handleRestoreClick(product)}
                                  className="p-2 bg-white border border-neutral-200 hover:border-green-500 hover:text-green-500 transition-all cursor-pointer rounded-lg shadow-2xs flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider"
                                >
                                  <RotateCcw size={12} />
                                  <span>Restore</span>
                                </button>
                                <button
                                  onClick={() => handleSoftDeleteClick(product)}
                                  className="p-2 bg-white border border-neutral-200 hover:border-red-500 hover:text-red-500 transition-all cursor-pointer rounded-lg shadow-2xs"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </>
                            )}

                            {activeTab === "deleted" && (
                              <>
                                <button
                                  onClick={() => handleRestoreClick(product)}
                                  className="p-2 bg-white border border-neutral-200 hover:border-green-500 hover:text-green-500 transition-all cursor-pointer rounded-lg shadow-2xs flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider"
                                >
                                  <RotateCcw size={12} />
                                  <span>Restore</span>
                                </button>
                                <button
                                  onClick={() => handlePermanentDeleteClick(product.id)}
                                  className="p-2 bg-red-50 border border-red-200 text-red-600 hover:bg-red-600 hover:text-white hover:border-red-600 transition-all cursor-pointer rounded-lg shadow-2xs"
                                  title="Permanently delete from Cloud DB"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

        {/* 5. LOAD MORE TRIGGER */}
        {hasMoreProducts && (
          <div className="mt-10 flex justify-center pb-12">
            <button
              onClick={loadMoreProducts}
              className="py-3 px-12 border border-[#C8A96A] text-[#C8A96A] hover:bg-[#C8A96A] hover:text-[#111111] text-[10px] tracking-[0.3em] font-bold uppercase transition-all rounded shadow-xs cursor-pointer flex items-center gap-2"
            >
              <RefreshCw size={14} className="animate-spin-slow" />
              <span>UNVEIL MORE DESIGNS</span>
            </button>
          </div>
        )}

      {/* ==========================================
          6. THE ENTERPRISE CREATE/EDIT MODAL
          ========================================== */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 bg-[#111111]/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white max-w-4xl w-full max-h-[92vh] overflow-y-auto border border-neutral-200 shadow-2xl relative font-sans rounded-2xl animate-fade-in flex flex-col">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 bg-neutral-50 rounded-t-2xl">
              <div className="flex items-center gap-2">
                <Database size={16} className="text-[#C8A96A]" />
                <h3 className="text-sm font-serif tracking-[0.15em] font-bold text-[#111111] uppercase">
                  {editingId ? `Edit: ${name}` : "INJECT NEW SAREE DESIGN"}
                </h3>
              </div>
              <button
                onClick={() => setIsFormOpen(false)}
                className="text-neutral-400 hover:text-[#111111] cursor-pointer bg-white border border-neutral-200 p-1.5 rounded-full"
              >
                <X size={16} />
              </button>
            </div>

            {/* ValidationError warning strip */}
            {validationError && (
              <div className="bg-red-50 border-l-4 border-red-500 p-4 mx-6 mt-4 flex items-start gap-2.5 rounded-lg">
                <AlertTriangle className="text-red-500 shrink-0 mt-0.5" size={16} />
                <div className="text-xs text-red-800 font-medium">{validationError}</div>
              </div>
            )}

            {/* Modal Navigation Tabs */}
            <div className="px-6 py-1 border-b border-neutral-200 flex overflow-x-auto whitespace-nowrap gap-1 mt-2 scrollbar-none shrink-0">
              {[
                { id: "basic", label: "Basic Info", icon: <Info size={12} /> },
                { id: "descriptions", label: "Care & Media Details", icon: <Video size={12} /> },
                { id: "pricing", label: "Pricing & Tax", icon: <DollarSign size={12} /> },
                { id: "inventory", label: "Inventory Ledger", icon: <Package size={12} /> },
                { id: "variants", label: "Unlimited Variants", icon: <Layers size={12} /> },
                { id: "media", label: "Visual Gallery", icon: <ImageIcon size={12} /> },
                { id: "visibility", label: "Visibility", icon: <Eye size={12} /> },
                { id: "specifications", label: "Specifications", icon: <ListCollapse size={12} /> },
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFormTab(tab.id as any)}
                  className={`py-2 px-3 text-[10px] tracking-wider font-bold uppercase flex items-center gap-1.5 border-b-2 cursor-pointer transition-colors shrink-0 ${
                    formTab === tab.id ? "border-[#C8A96A] text-[#111111]" : "border-transparent text-neutral-400 hover:text-neutral-700"
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            {/* Form submission */}
            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto flex-1">
              
              {/* TAB 1: BASIC INFORMATION */}
              {formTab === "basic" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-fade-in">
                  <div>
                    <label className="text-[9px] tracking-widest text-neutral-400 uppercase font-bold block mb-1">SAREE DESIGN TITLE *</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={e => handleNameChange(e.target.value)}
                      placeholder="e.g. Royal Banarasi Brocade"
                      className="w-full border border-neutral-200 bg-[#FAF9F6] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A]"
                    />
                  </div>

                  <div>
                    <label className="text-[9px] tracking-widest text-neutral-400 uppercase font-bold block mb-1">URL SLUG *</label>
                    <input
                      type="text"
                      required
                      value={slug}
                      onChange={e => setSlug(e.target.value)}
                      placeholder="e.g. royal-banarasi-brocade"
                      className="w-full border border-neutral-200 bg-[#FAF9F6] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A]"
                    />
                  </div>

                  <div>
                    <label className="text-[9px] tracking-widest text-neutral-400 uppercase font-bold block mb-1">SKU CODE *</label>
                    <input
                      type="text"
                      required
                      value={sku}
                      onChange={e => setSku(e.target.value)}
                      placeholder="e.g. LLS-BAN-005"
                      className="w-full border border-neutral-200 bg-[#FAF9F6] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A] uppercase font-mono font-semibold"
                    />
                  </div>

                  <div>
                    <label className="text-[9px] tracking-widest text-neutral-400 uppercase font-bold block mb-1">BARCODE NUMBER</label>
                    <input
                      type="text"
                      value={barcode}
                      onChange={e => setBarcode(e.target.value)}
                      placeholder="e.g. 890123456789"
                      className="w-full border border-neutral-200 bg-[#FAF9F6] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A] font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[9px] tracking-widest text-neutral-400 uppercase font-bold block mb-1">BRAND</label>
                    <input
                      type="text"
                      value={brand}
                      onChange={e => setBrand(e.target.value)}
                      placeholder="e.g. Woven Banaras"
                      className="w-full border border-neutral-200 bg-[#FAF9F6] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A]"
                    />
                  </div>

                  <div>
                    <label className="text-[9px] tracking-widest text-neutral-400 uppercase font-bold block mb-1">COLLECTION CODE *</label>
                    <input
                      type="text"
                      required
                      value={collectionName}
                      onChange={e => setCollectionName(e.target.value)}
                      placeholder="e.g. Imperial Heritage Edit"
                      className="w-full border border-neutral-200 bg-[#FAF9F6] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A]"
                    />
                  </div>

                  <div>
                    <label className="text-[9px] tracking-widest text-neutral-400 uppercase font-bold block mb-1">PRIMARY CATEGORY</label>
                    {categories && categories.length > 0 ? (
                      <select
                        value={category}
                        onChange={e => setCategory(e.target.value)}
                        className="w-full border border-neutral-200 bg-[#FAF9F6] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A]"
                      >
                        <option value="">Select Category</option>
                        {categories.map((cat, idx) => (
                          <option key={cat.id || idx} value={cat.name}>{cat.name}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={category}
                        onChange={e => setCategory(e.target.value)}
                        placeholder="e.g. Banarasi Silk"
                        className="w-full border border-neutral-200 bg-[#FAF9F6] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A]"
                      />
                    )}
                  </div>

                  <div>
                    <label className="text-[9px] tracking-widest text-neutral-400 uppercase font-bold block mb-1">SUBCATEGORY</label>
                    <input
                      type="text"
                      value={subcategory}
                      onChange={e => setSubcategory(e.target.value)}
                      placeholder="e.g. Bridal Zari"
                      className="w-full border border-neutral-200 bg-[#FAF9F6] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A]"
                    />
                  </div>

                  <div>
                    <label className="text-[9px] tracking-widest text-neutral-400 uppercase font-bold block mb-1">FABRIC SELECTION *</label>
                    <select
                      value={fabric}
                      onChange={e => setFabric(e.target.value as SareeFabric)}
                      className="w-full border border-neutral-200 bg-[#FAF9F6] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A]"
                    >
                      {Object.values(SareeFabric).map(v => (
                        <option key={v} value={v}>{v.toUpperCase()}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[9px] tracking-widest text-neutral-400 uppercase font-bold block mb-1">WEAVING TECHNIQUE *</label>
                    <select
                      value={weave}
                      onChange={e => setWeave(e.target.value as SareeWeave)}
                      className="w-full border border-neutral-200 bg-[#FAF9F6] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A]"
                    >
                      {Object.values(SareeWeave).map(v => (
                        <option key={v} value={v}>{v.toUpperCase()}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[9px] tracking-widest text-neutral-400 uppercase font-bold block mb-1">OCCASION TAG</label>
                    <input
                      type="text"
                      value={occasion}
                      onChange={e => setOccasion(e.target.value)}
                      placeholder="e.g. Wedding, Festival"
                      className="w-full border border-neutral-200 bg-[#FAF9F6] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A]"
                    />
                  </div>

                  <div>
                    <label className="text-[9px] tracking-widest text-neutral-400 uppercase font-bold block mb-1">COUNTRY OF ORIGIN</label>
                    <input
                      type="text"
                      value={countryOfOrigin}
                      onChange={e => setCountryOfOrigin(e.target.value)}
                      placeholder="e.g. India"
                      className="w-full border border-neutral-200 bg-[#FAF9F6] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="text-[9px] tracking-widest text-neutral-400 uppercase font-bold block mb-1">TAGS (COMMA SEPARATED)</label>
                    <input
                      type="text"
                      value={tagsInput}
                      onChange={e => setTagsInput(e.target.value)}
                      placeholder="e.g. banarasi, wedding, luxury, handwoven"
                      className="w-full border border-neutral-200 bg-[#FAF9F6] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A]"
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: DESCRIPTION & CARE */}
              {formTab === "descriptions" && (
                <div className="space-y-4 animate-fade-in">
                  <div>
                    <label className="text-[9px] tracking-widest text-neutral-400 uppercase font-bold block mb-1">SHORT DESCRIPTION (TAGLINE)</label>
                    <input
                      type="text"
                      value={shortDescription}
                      onChange={e => setShortDescription(e.target.value)}
                      placeholder="e.g. A gorgeous, hand-woven Banarasi masterwork with exquisite Zari coordinates."
                      className="w-full border border-neutral-200 bg-[#FAF9F6] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A]"
                    />
                  </div>

                  <div>
                    <label className="text-[9px] tracking-widest text-neutral-400 uppercase font-bold block mb-1">FULL EDITORIAL DESCRIPTION *</label>
                    <textarea
                      value={description}
                      onChange={e => setDescription(e.target.value)}
                      rows={4}
                      placeholder="Write full product details, silk weave density, motifs information..."
                      className="w-full border border-neutral-200 bg-[#FAF9F6] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A]"
                    ></textarea>
                  </div>

                  <div>
                    <label className="text-[9px] tracking-widest text-neutral-400 uppercase font-bold block mb-1">CARE & DRY CLEAN INSTRUCTIONS</label>
                    <textarea
                      value={careInstructions}
                      onChange={e => setCareInstructions(e.target.value)}
                      rows={2}
                      className="w-full border border-neutral-200 bg-[#FAF9F6] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A]"
                    ></textarea>
                  </div>

                  <div>
                    <label className="text-[9px] tracking-widest text-neutral-400 uppercase font-bold block mb-1">PRODUCT VIDEO SOURCE URL</label>
                    <input
                      type="url"
                      value={videoUrl}
                      onChange={e => setVideoUrl(e.target.value)}
                      placeholder="e.g. https://example.com/videos/banarasi-zari-slowmo.mp4"
                      className="w-full border border-neutral-200 bg-[#FAF9F6] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A]"
                    />
                  </div>
                </div>
              )}

              {/* TAB 3: PRICING & TAXATION */}
              {formTab === "pricing" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-fade-in">
                  <div>
                    <label className="text-[9px] tracking-widest text-neutral-400 uppercase font-bold block mb-1">COST PRICE (INR)</label>
                    <div className="relative">
                      <span className="absolute left-3 top-2 text-neutral-400 text-xs font-mono">₹</span>
                      <input
                        type="number"
                        value={costPrice}
                        onChange={e => setCostPrice(e.target.value)}
                        placeholder="Cost to manufacture or acquire"
                        className="w-full border border-neutral-200 bg-[#FAF9F6] rounded-lg pl-7 pr-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A] font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[9px] tracking-widest text-neutral-400 uppercase font-bold block mb-1">SELLING PRICE * (INR)</label>
                    <div className="relative">
                      <span className="absolute left-3 top-2 text-neutral-400 text-xs font-mono">₹</span>
                      <input
                        type="number"
                        required
                        value={price}
                        onChange={e => handlePriceChange(e.target.value)}
                        placeholder="Active list price"
                        className="w-full border border-neutral-200 bg-[#FAF9F6] rounded-lg pl-7 pr-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A] font-mono font-bold"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[9px] tracking-widest text-neutral-400 uppercase font-bold block mb-1">MAXIMUM RETAIL PRICE (MRP) (INR)</label>
                    <div className="relative">
                      <span className="absolute left-3 top-2 text-neutral-400 text-xs font-mono">₹</span>
                      <input
                        type="number"
                        value={mrp}
                        onChange={e => handleMrpChange(e.target.value)}
                        placeholder="Strike-through original tag rate"
                        className="w-full border border-neutral-200 bg-[#FAF9F6] rounded-lg pl-7 pr-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A] font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[9px] tracking-widest text-neutral-400 uppercase font-bold block mb-1">TAX CLASS RATE</label>
                    <select
                      value={taxClass}
                      onChange={e => setTaxClass(e.target.value)}
                      className="w-full border border-neutral-200 bg-[#FAF9F6] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A]"
                    >
                      <option value="GST 5%">GST 5% (Standard Handlooms)</option>
                      <option value="GST 12%">GST 12% (Premium Silk Apparel)</option>
                      <option value="GST 18%">GST 18% (Luxury Accessories)</option>
                      <option value="Exempt">Exempt / No Tax</option>
                    </select>
                  </div>

                  {discountPercent && (
                    <div className="sm:col-span-2 bg-[#FAF9F6] p-3 rounded-lg border border-neutral-200 flex justify-between items-center text-xs">
                      <span className="text-neutral-500">Calculated Promotional Rate:</span>
                      <span className="font-bold text-green-600 font-mono">
                        {discountPercent}% OFF (Promotional Sale Price: ₹{parseFloat(discountPrice).toLocaleString()})
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: INVENTORY LEDGER */}
              {formTab === "inventory" && (
                <div className="space-y-6 animate-fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-[9px] tracking-widest text-neutral-400 uppercase font-bold block mb-1">CURRENT PHYSICAL STOCK IN VAULT *</label>
                      <input
                        type="number"
                        required
                        value={stock}
                        onChange={e => setStock(e.target.value)}
                        className="w-full border border-neutral-200 bg-[#FAF9F6] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A] font-mono font-bold"
                      />
                    </div>

                    <div>
                      <label className="text-[9px] tracking-widest text-neutral-400 uppercase font-bold block mb-1">RESERVED (IN-CART / PENDING ORDERS)</label>
                      <input
                        type="number"
                        value={reservedStock}
                        onChange={e => setReservedStock(e.target.value)}
                        className="w-full border border-neutral-200 bg-[#FAF9F6] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A] font-mono"
                      />
                    </div>

                    <div>
                      <label className="text-[9px] tracking-widest text-neutral-400 uppercase font-bold block mb-1">LOW STOCK THRESHOLD ALERT</label>
                      <input
                        type="number"
                        value={lowStockAlert}
                        onChange={e => setLowStockAlert(e.target.value)}
                        className="w-full border border-neutral-200 bg-[#FAF9F6] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A] font-mono"
                      />
                    </div>

                    <div className="flex items-center gap-3 bg-neutral-50 p-3 rounded-lg border border-neutral-200">
                      <input
                        type="checkbox"
                        id="backorder"
                        checked={backorder}
                        onChange={e => setBackorder(e.target.checked)}
                        className="rounded text-[#C8A96A] focus:ring-[#C8A96A]"
                      />
                      <label htmlFor="backorder" className="text-[10px] tracking-wider text-neutral-700 uppercase font-bold cursor-pointer">
                        Allow Backorders (Over-selling)
                      </label>
                    </div>
                  </div>

                  {/* Stock change logic & History ledger */}
                  <div className="border-t border-neutral-200 pt-4">
                    <h4 className="text-xs font-serif font-bold tracking-wider mb-3 flex items-center gap-1.5 text-neutral-800">
                      <History size={13} className="text-[#C8A96A]" />
                      <span>Stock Adjustments Ledger</span>
                    </h4>
                    
                    <div className="flex flex-col sm:flex-row gap-3 bg-neutral-50 p-3 rounded-lg border border-neutral-200 mb-4">
                      <input
                        type="number"
                        placeholder="Qty Adjust e.g. -2, 5"
                        value={newStockChange}
                        onChange={e => setNewStockChange(e.target.value)}
                        className="w-full sm:w-44 border border-neutral-200 bg-white rounded-lg px-3 py-1.5 text-xs focus:outline-none"
                      />
                      <input
                        type="text"
                        placeholder="Reason/Note for stock change..."
                        value={newStockNote}
                        onChange={e => setNewStockNote(e.target.value)}
                        className="w-full flex-1 border border-neutral-200 bg-white rounded-lg px-3 py-1.5 text-xs focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleAddStockChange}
                        className="py-1.5 px-4 bg-[#111111] hover:bg-[#C8A96A] text-white hover:text-neutral-900 rounded text-[10px] tracking-wider font-bold uppercase transition-colors shrink-0"
                      >
                        Adjust stock
                      </button>
                    </div>

                    {stockHistory.length > 0 ? (
                      <div className="max-h-44 overflow-y-auto border border-neutral-100 rounded-lg divide-y divide-neutral-50 text-[11px]">
                        {stockHistory.map((item, idx) => (
                          <div key={idx} className="p-2 flex justify-between items-center bg-white hover:bg-neutral-50">
                            <div>
                              <span className="font-bold text-neutral-800 uppercase block sm:inline">{item.note}</span>
                              <span className="text-[9px] text-neutral-400 block sm:inline sm:ml-2">
                                {new Date(item.date).toLocaleString()}
                              </span>
                            </div>
                            <span className={`font-mono font-bold text-xs ${item.change >= 0 ? "text-green-600" : "text-red-600"}`}>
                              {item.change >= 0 ? `+${item.change}` : item.change}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[10px] text-neutral-400 italic">No manual inventory adjustments recorded.</p>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 8: SPECIFICATIONS */}
              {formTab === "specifications" && (
                <div className="space-y-6 animate-fade-in">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[11px] tracking-widest font-bold uppercase text-neutral-800">Technical Drape Specifications</h4>
                    <span className="text-[10px] text-gray-400 font-mono">Master Template Sync</span>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                    {drapeSpecTemplate?.fields?.map((field) => (
                      <div key={field.id} className="space-y-1.5 p-3 bg-neutral-50/50 rounded-lg border border-neutral-200/60 shadow-sm transition-hover hover:border-[#C8A96A]/40">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">{field.label}</label>
                        <input 
                          type="text" 
                          value={drapeSpecifications[field.id] || ""} 
                          onChange={(e) => {
                            setDrapeSpecifications(prev => ({
                              ...prev,
                              [field.id]: e.target.value
                            }));
                          }} 
                          placeholder={`Enter ${field.label}...`}
                          className="w-full bg-white border border-neutral-200 rounded px-3 py-1.5 text-xs focus:outline-none focus:border-[#C8A96A] transition-colors"
                        />
                      </div>
                    ))}
                  </div>

                  {(!drapeSpecTemplate?.fields || drapeSpecTemplate.fields.length === 0) && (
                    <div className="py-12 text-center border-2 border-dashed border-gray-100 rounded-xl">
                      <p className="text-xs text-gray-400">No drape specifications found in master template. Go to CMS to define fields.</p>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 5: UNLIMITED VARIANTS */}
              {formTab === "variants" && (
                <div className="space-y-6 animate-fade-in">
                  <div className="bg-[#FAF9F6] p-4 rounded-xl border border-neutral-200">
                    <h4 className="text-[11px] tracking-widest font-bold uppercase text-neutral-800 mb-3">Add Custom Design Variant</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="text-[8px] text-neutral-400 block mb-1">COLOR NAME</label>
                        <input
                          type="text"
                          value={vColorName}
                          onChange={e => setVColorName(e.target.value)}
                          placeholder="e.g. Amber Gold"
                          className="w-full border border-neutral-200 bg-white rounded px-2.5 py-1.5 text-xs focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[8px] text-neutral-400 block mb-1">COLOR HEX CODE</label>
                        <div className="flex gap-2">
                          <input
                            type="color"
                            value={vColorHex}
                            onChange={e => setVColorHex(e.target.value)}
                            className="w-8 h-8 rounded border-0 cursor-pointer"
                          />
                          <input
                            type="text"
                            value={vColorHex}
                            onChange={e => setVColorHex(e.target.value)}
                            className="w-full border border-neutral-200 bg-white rounded px-1.5 py-1 text-xs focus:outline-none font-mono"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-[8px] text-neutral-400 block mb-1">SIZE</label>
                        <input
                          type="text"
                          value={vSize}
                          onChange={e => setVSize(e.target.value)}
                          placeholder="e.g. Standard"
                          className="w-full border border-neutral-200 bg-white rounded px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="text-[8px] text-neutral-400 block mb-1">FABRIC VARIANT</label>
                        <input
                          type="text"
                          value={vFabric}
                          onChange={e => setVFabric(e.target.value)}
                          placeholder="e.g. Georgette Silk"
                          className="w-full border border-neutral-200 bg-white rounded px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="text-[8px] text-neutral-400 block mb-1">VARIANT SKU *</label>
                        <input
                          type="text"
                          value={vSku}
                          onChange={e => setVSku(e.target.value)}
                          placeholder="e.g. LLS-BAN-VAR"
                          className="w-full border border-neutral-200 bg-white rounded px-2.5 py-1.5 text-xs font-mono uppercase"
                        />
                      </div>
                      <div>
                        <label className="text-[8px] text-neutral-400 block mb-1">PRICE (INR)</label>
                        <input
                          type="number"
                          value={vPrice}
                          onChange={e => setVPrice(e.target.value)}
                          placeholder="e.g. 45000"
                          className="w-full border border-neutral-200 bg-white rounded px-2.5 py-1.5 text-xs font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[8px] text-neutral-400 block mb-1">STOCK LEVEL</label>
                        <input
                          type="number"
                          value={vStock}
                          onChange={e => setVStock(e.target.value)}
                          placeholder="e.g. 5"
                          className="w-full border border-neutral-200 bg-white rounded px-2.5 py-1.5 text-xs font-mono"
                        />
                      </div>
                      <div className="flex items-end">
                        <button
                          type="button"
                          onClick={handleAddVariant}
                          className="w-full py-2 bg-[#111111] hover:bg-[#C8A96A] text-white hover:text-neutral-900 rounded text-[10px] tracking-wider font-bold uppercase transition-colors"
                        >
                          Inject Variant
                        </button>
                      </div>
                    </div>
                  </div>

                  {variants.length > 0 ? (
                    <div className="border border-neutral-200 rounded-xl overflow-hidden shadow-xs">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#FAF9F6]">
                          <tr className="border-b border-neutral-200 text-neutral-500 font-bold uppercase text-[9px]">
                            <th className="py-2.5 px-3">Color Preview</th>
                            <th className="py-2.5 px-2">Size</th>
                            <th className="py-2.5 px-2">SKU</th>
                            <th className="py-2.5 px-2">Fabric Var</th>
                            <th className="py-2.5 px-2">Price</th>
                            <th className="py-2.5 px-2">Stock</th>
                            <th className="py-2.5 px-3 text-right">Delete</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-100 bg-white">
                          {variants.map((v, index) => (
                            <tr key={v.id || index} className="hover:bg-neutral-50">
                              <td className="py-2.5 px-3 flex items-center gap-2">
                                {v.colorHex && (
                                  <span className="w-4 h-4 rounded-full border border-neutral-300" style={{ backgroundColor: v.colorHex }}></span>
                                )}
                                <span className="font-semibold text-neutral-800">{v.colorName || "No Color"}</span>
                              </td>
                              <td className="py-2.5 px-2 text-neutral-600">{v.size || "Standard"}</td>
                              <td className="py-2.5 px-2 font-mono text-neutral-600 uppercase">{v.sku}</td>
                              <td className="py-2.5 px-2 text-neutral-600">{v.fabricVariant || "Standard"}</td>
                              <td className="py-2.5 px-2 font-mono font-semibold text-neutral-900">₹{v.price.toLocaleString()}</td>
                              <td className="py-2.5 px-2 font-mono">{v.stock}</td>
                              <td className="py-2.5 px-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => handleRemoveVariant(v.id)}
                                  className="p-1 border border-neutral-200 hover:border-red-500 hover:text-red-500 text-neutral-400 rounded transition-colors"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-xs text-neutral-400 italic">No variants created. This product will serve as a standard single-color drape.</p>
                  )}
                </div>
              )}

              {/* TAB 6: VISUAL GALLERY & DRAG & DROP MEDIA */}
              {formTab === "media" && (
                <div className="space-y-6 animate-fade-in">
                  
                  {/* Drag and Drop Zone */}
                  <div
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-neutral-300 hover:border-[#C8A96A] bg-neutral-50/50 hover:bg-[#FAF9F6]/50 p-8 text-center rounded-xl cursor-pointer transition-all flex flex-col items-center justify-center gap-2"
                  >
                    <Upload size={28} className="text-neutral-400" />
                    <span className="text-xs font-bold text-neutral-700 uppercase tracking-wider">Drag & Drop Premium Images Here</span>
                    <span className="text-[10px] text-neutral-400">or click to choose files from disk (supports multiple select)</span>
                    <input
                      type="file"
                      ref={fileInputRef}
                      multiple
                      accept="image/*"
                      className="hidden"
                      onChange={handleFileSelect}
                    />
                  </div>

                  {isUploading && (
                    <div className="flex items-center gap-2 text-xs text-[#C8A96A] font-bold">
                      <RefreshCw className="animate-spin" size={14} />
                      <span>Uploading and syncing visual assets...</span>
                    </div>
                  )}

                  {/* Manual URL Input */}
                  <div className="flex gap-2">
                    <input
                      type="url"
                      placeholder="Paste high-res Unsplash or direct image URL..."
                      value={imageInput}
                      onChange={e => setImageInput(e.target.value)}
                      className="w-full border border-neutral-200 bg-[#FAF9F6] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A]"
                    />
                    <button
                      type="button"
                      onClick={handleAddImageUrl}
                      className="py-2 px-4 bg-[#111111] hover:bg-[#C8A96A] text-white hover:text-neutral-900 rounded-lg text-[10px] tracking-wider font-bold uppercase transition-colors shrink-0"
                    >
                      Add Url
                    </button>
                  </div>

                  {/* Gallery of active images */}
                  {images.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
                      {images.map((url, index) => (
                        <div key={index} className="relative group border border-neutral-200 rounded-xl overflow-hidden bg-neutral-100 shadow-xs">
                          {url ? (
                            <img src={url} alt="" className="w-full h-32 object-cover" />
                          ) : (
                            <div className="w-full h-32 flex flex-col items-center justify-center text-neutral-400 gap-2">
                               <ImageIcon size={24} />
                               <span className="text-[9px] tracking-widest font-bold uppercase">No Image</span>
                            </div>
                          )}
                          
                          {/* Banner for primary image */}
                          {index === 0 && (
                            <span className="absolute top-2 left-2 bg-[#111111]/80 text-[#C8A96A] text-[7px] tracking-widest uppercase font-bold px-1.5 py-0.5 rounded">
                              Main Visual
                            </span>
                          )}

                          {/* Overlay Controls */}
                          <div className="absolute inset-0 bg-[#111111]/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 p-2">
                            {/* Reorder Up */}
                            <button
                              type="button"
                              disabled={index === 0}
                              onClick={() => handleMoveImage(index, "up")}
                              className="p-1 bg-white/10 hover:bg-white text-white hover:text-neutral-900 rounded disabled:opacity-30 disabled:pointer-events-none transition-colors"
                              title="Move left/up"
                            >
                              <ArrowUp size={12} />
                            </button>
                            {/* Reorder Down */}
                            <button
                              type="button"
                              disabled={index === images.length - 1}
                              onClick={() => handleMoveImage(index, "down")}
                              className="p-1 bg-white/10 hover:bg-white text-white hover:text-neutral-900 rounded disabled:opacity-30 disabled:pointer-events-none transition-colors"
                              title="Move right/down"
                            >
                              <ArrowDown size={12} />
                            </button>
                            {/* Compress (only new Base64 uploads) */}
                            {url.startsWith("data:image") && (
                              <button
                                type="button"
                                onClick={() => handleCompressImageAt(index)}
                                className="p-1 bg-white/10 hover:bg-white text-white hover:text-neutral-900 rounded text-[9px] font-bold"
                                title="Optimize canvas file size"
                              >
                                Compact
                              </button>
                            )}
                            {/* Delete */}
                            <button
                              type="button"
                              onClick={() => handleDeleteImage(index)}
                              className="p-1 bg-white/10 hover:bg-red-600 text-white rounded transition-colors"
                              title="Remove image"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-neutral-400 italic">No design images uploaded. We will apply the Signature Woven Banaras fallback.</p>
                  )}
                </div>
              )}

              {/* TAB 7: VISIBILITY STATUS & EXCLUSIVE LABEL HIGHLIGHTS */}
              {formTab === "visibility" && (
                <div className="space-y-6 animate-fade-in">
                  
                  {/* Visibility Dropdown */}
                  <div>
                    <label className="text-[9px] tracking-widest text-neutral-400 uppercase font-bold block mb-1">VISIBILITY STATUS *</label>
                    <select
                      value={status}
                      onChange={e => setStatus(e.target.value as any)}
                      className="w-full border border-neutral-200 bg-[#FAF9F6] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#C8A96A]"
                    >
                      <option value="published">Published (Active on customer boutique)</option>
                      <option value="draft">Draft (Saved only in administrative registry)</option>
                      <option value="hidden">Hidden (Active but un-browsable in catalog)</option>
                      <option value="archived">Archived (Discontinued from all search channels)</option>
                    </select>
                  </div>

                  {/* Exclusive Labels Grid */}
                  <div className="border-t border-neutral-200 pt-4">
                    <h4 className="text-xs font-serif font-bold tracking-wider mb-4 text-neutral-800">Exclusive Luxury Label Badges</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      
                      <div className="flex items-center gap-3 bg-neutral-50 p-3 rounded-lg border border-neutral-200">
                        <input
                          type="checkbox"
                          id="isNewArrival"
                          checked={isNewArrival}
                          onChange={e => setIsNewArrival(e.target.checked)}
                          className="rounded text-[#C8A96A] focus:ring-[#C8A96A]"
                        />
                        <label htmlFor="isNewArrival" className="text-[10px] tracking-wider text-neutral-700 uppercase font-bold cursor-pointer">
                          New Arrival Highlight
                        </label>
                      </div>

                      <div className="flex items-center gap-3 bg-neutral-50 p-3 rounded-lg border border-neutral-200">
                        <input
                          type="checkbox"
                          id="isBestSeller"
                          checked={isBestSeller}
                          onChange={e => setIsBestSeller(e.target.checked)}
                          className="rounded text-[#C8A96A] focus:ring-[#C8A96A]"
                        />
                        <label htmlFor="isBestSeller" className="text-[10px] tracking-wider text-neutral-700 uppercase font-bold cursor-pointer">
                          Best Seller Highlight
                        </label>
                      </div>

                      <div className="flex items-center gap-3 bg-neutral-50 p-3 rounded-lg border border-neutral-200">
                        <input
                          type="checkbox"
                          id="isTrending"
                          checked={isTrending}
                          onChange={e => setIsTrending(e.target.checked)}
                          className="rounded text-[#C8A96A] focus:ring-[#C8A96A]"
                        />
                        <label htmlFor="isTrending" className="text-[10px] tracking-wider text-neutral-700 uppercase font-bold cursor-pointer">
                          Trending Hot Design
                        </label>
                      </div>

                      <div className="flex items-center gap-3 bg-neutral-50 p-3 rounded-lg border border-neutral-200">
                        <input
                          type="checkbox"
                          id="isFeatured"
                          checked={isFeatured}
                          onChange={e => setIsFeatured(e.target.checked)}
                          className="rounded text-[#C8A96A] focus:ring-[#C8A96A]"
                        />
                        <label htmlFor="isFeatured" className="text-[10px] tracking-wider text-neutral-700 uppercase font-bold cursor-pointer">
                          Featured Homepiece
                        </label>
                      </div>

                      <div className="flex items-center gap-3 bg-neutral-50 p-3 rounded-lg border border-neutral-200">
                        <input
                          type="checkbox"
                          id="isSale"
                          checked={isSale}
                          onChange={e => setIsSale(e.target.checked)}
                          className="rounded text-[#C8A96A] focus:ring-[#C8A96A]"
                        />
                        <label htmlFor="isSale" className="text-[10px] tracking-wider text-neutral-700 uppercase font-bold cursor-pointer">
                          Sale Promotional Deal
                        </label>
                      </div>

                      <div className="flex items-center gap-3 bg-neutral-50 p-3 rounded-lg border border-neutral-200">
                        <input
                          type="checkbox"
                          id="isLimitedEdition"
                          checked={isLimitedEdition}
                          onChange={e => setIsLimitedEdition(e.target.checked)}
                          className="rounded text-[#C8A96A] focus:ring-[#C8A96A]"
                        />
                        <label htmlFor="isLimitedEdition" className="text-[10px] tracking-wider text-neutral-700 uppercase font-bold cursor-pointer">
                          Limited Edition Release
                        </label>
                      </div>

                    </div>
                  </div>

                </div>
              )}

              {/* Modal Buttons Footer */}
              <div className="pt-6 mt-8 border-t border-neutral-200 flex flex-col sm:flex-row gap-3 justify-between items-center bg-neutral-50 p-4 -mx-6 -mb-6 rounded-b-2xl">
                <div className="text-[10px] text-neutral-400">
                  Real-time database sync propagates instantly.
                </div>
                
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="py-2.5 px-6 border border-neutral-300 bg-white text-[10px] tracking-widest font-bold uppercase hover:bg-neutral-100 transition-colors cursor-pointer rounded-lg"
                  >
                    CANCEL
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="py-2.5 px-8 bg-[#111111] text-[#FAF9F6] text-[10px] tracking-widest font-bold uppercase hover:bg-[#C8A96A] hover:text-neutral-900 transition-colors cursor-pointer rounded-lg flex items-center gap-1.5"
                  >
                    {isSaving ? (
                      <>
                        <RefreshCw className="animate-spin" size={12} />
                        <span>SAVING IN VAULT...</span>
                      </>
                    ) : (
                      <>
                        <Check size={14} />
                        <span>COMMIT DESIGN LIVE</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};
