/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from "react";
import { useApp } from "../../core/providers/AppContext";
import { pincodeService } from "../../core/services/pincodeService";
import { PincodeRule, DeliveryRequest } from "../../types";
import { 
  MapPin, 
  Truck, 
  CheckCircle2, 
  XCircle, 
  Search, 
  Plus, 
  Upload, 
  Download, 
  Edit3, 
  Trash2, 
  Power, 
  RefreshCw, 
  Filter, 
  Zap, 
  Banknote, 
  Bell, 
  FileSpreadsheet, 
  Loader2, 
  X, 
  Globe, 
  Check, 
  AlertCircle,
  HelpCircle,
  Sliders,
  Sparkles
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export const AdminDeliveryView: React.FC = () => {
  const { storeSettingsFeatures, updateStoreSettingsFeatures, addNotification } = useApp();

  const [activeTab, setActiveTab] = useState<"pincodes" | "requests" | "settings">("pincodes");
  const [pincodes, setPincodes] = useState<PincodeRule[]>([]);
  const [requests, setRequests] = useState<DeliveryRequest[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Search & Filter state for pincodes
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [countryFilter, setCountryFilter] = useState<string>("ALL");
  const [deliveryFilter, setDeliveryFilter] = useState<string>("ALL");
  const [codFilter, setCodFilter] = useState<string>("ALL");
  const [expressFilter, setExpressFilter] = useState<string>("ALL");
  const [activeFilter, setActiveFilter] = useState<string>("ALL");

  // Search & Filter state for delivery requests
  const [requestSearchQuery, setRequestSearchQuery] = useState<string>("");
  const [requestStatusFilter, setRequestStatusFilter] = useState<string>("ALL");

  // Modal States
  const [showAddEditModal, setShowAddEditModal] = useState<boolean>(false);
  const [editingRule, setEditingRule] = useState<PincodeRule | null>(null);
  const [showImportModal, setShowImportModal] = useState<boolean>(false);
  const [importCsvText, setImportCsvText] = useState<string>("");
  const [importing, setImporting] = useState<boolean>(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Form State for Add / Edit
  const [formData, setFormData] = useState<Partial<PincodeRule>>({
    pincode: "",
    city: "",
    state: "",
    country: "India",
    deliveryAvailable: true,
    codAvailable: true,
    expressAvailable: false,
    estimatedDays: "2-4 Business Days",
    shippingCharge: 99,
    freeShippingAbove: 2999,
    priority: 1,
    notes: "",
    active: true
  });

  // Load Data
  const loadAllData = async () => {
    setLoading(true);
    try {
      const [pins, reqs] = await Promise.all([
        pincodeService.getPincodes(),
        pincodeService.getDeliveryRequests()
      ]);
      setPincodes(pins);
      setRequests(reqs);
    } catch (e) {
      console.error("Error loading delivery management data:", e);
      addNotification("Data Load Failure", "Failed to fetch pincodes and delivery requests.", "system");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    loadAllData();
  };

  // Dashboard Statistics
  const stats = useMemo(() => {
    const total = pincodes.length;
    const available = pincodes.filter(p => p.deliveryAvailable && p.active).length;
    const unavailable = pincodes.filter(p => !p.deliveryAvailable || !p.active).length;
    const codEnabled = pincodes.filter(p => p.codAvailable && p.active).length;
    const expressEnabled = pincodes.filter(p => p.expressAvailable && p.active).length;
    const pendingRequests = requests.filter(r => r.status === "pending").length;

    return { total, available, unavailable, codEnabled, expressEnabled, pendingRequests };
  }, [pincodes, requests]);

  // Filtered Pincodes list
  const filteredPincodes = useMemo(() => {
    return pincodes.filter(p => {
      const q = searchQuery.toLowerCase().trim();
      const matchQuery = !q || 
        p.pincode.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.state.toLowerCase().includes(q) ||
        p.country.toLowerCase().includes(q) ||
        (p.notes || "").toLowerCase().includes(q);

      const matchCountry = countryFilter === "ALL" || p.country.toUpperCase() === countryFilter.toUpperCase();
      const matchDelivery = deliveryFilter === "ALL" || (deliveryFilter === "YES" ? p.deliveryAvailable : !p.deliveryAvailable);
      const matchCod = codFilter === "ALL" || (codFilter === "YES" ? p.codAvailable : !p.codAvailable);
      const matchExpress = expressFilter === "ALL" || (expressFilter === "YES" ? p.expressAvailable : !p.expressAvailable);
      const matchActive = activeFilter === "ALL" || (activeFilter === "YES" ? p.active : !p.active);

      return matchQuery && matchCountry && matchDelivery && matchCod && matchExpress && matchActive;
    });
  }, [pincodes, searchQuery, countryFilter, deliveryFilter, codFilter, expressFilter, activeFilter]);

  // Filtered Requests list
  const filteredRequests = useMemo(() => {
    return requests.filter(r => {
      const q = requestSearchQuery.toLowerCase().trim();
      const matchQ = !q ||
        r.name.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        r.pincode.toLowerCase().includes(q) ||
        (r.productName || "").toLowerCase().includes(q);

      const matchStatus = requestStatusFilter === "ALL" || r.status === requestStatusFilter;

      return matchQ && matchStatus;
    });
  }, [requests, requestSearchQuery, requestStatusFilter]);

  // Open Add Modal
  const handleOpenAdd = () => {
    setEditingRule(null);
    setFormData({
      pincode: "",
      city: "",
      state: "",
      country: "India",
      deliveryAvailable: true,
      codAvailable: true,
      expressAvailable: false,
      estimatedDays: "2-4 Business Days",
      shippingCharge: 99,
      freeShippingAbove: 2999,
      priority: 1,
      notes: "",
      active: true
    });
    setShowAddEditModal(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (rule: PincodeRule) => {
    setEditingRule(rule);
    setFormData({ ...rule });
    setShowAddEditModal(true);
  };

  // Save Pincode Rule
  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.pincode?.trim()) {
      addNotification("Validation Error", "Pincode is required.", "system");
      return;
    }
    if (!formData.city?.trim() || !formData.state?.trim()) {
      addNotification("Validation Error", "City and State are required.", "system");
      return;
    }

    try {
      const saved = await pincodeService.savePincode(formData);
      addNotification(
        editingRule ? "Pincode Updated" : "Pincode Added",
        `Pincode ${saved.pincode} (${saved.city}) saved successfully.`,
        "system"
      );
      setShowAddEditModal(false);
      loadAllData();
    } catch (e: any) {
      console.error("Save pincode error:", e);
      addNotification("Save Failed", e.message || "Failed to save pincode rule.", "system");
    }
  };

  // Toggle Enable / Disable directly
  const handleToggleActive = async (rule: PincodeRule) => {
    try {
      const updated = await pincodeService.savePincode({ ...rule, active: !rule.active });
      addNotification(
        "Status Changed",
        `Pincode ${updated.pincode} is now ${updated.active ? "Enabled" : "Disabled"}.`,
        "system"
      );
      setPincodes(prev => prev.map(p => p.id === rule.id ? updated : p));
    } catch (e) {
      console.error("Error toggling active:", e);
    }
  };

  // Delete Pincode
  const handleDeletePincode = async (id: string) => {
    try {
      await pincodeService.deletePincode(id);
      addNotification("Pincode Deleted", "Pincode rule removed successfully.", "system");
      setDeleteConfirmId(null);
      setPincodes(prev => prev.filter(p => p.id !== id));
    } catch (e) {
      console.error("Error deleting pincode:", e);
      addNotification("Delete Failed", "Could not delete pincode rule.", "system");
    }
  };

  // Export Pincodes CSV
  const handleExportPincodesCsv = () => {
    if (pincodes.length === 0) {
      addNotification("Export Empty", "No pincodes available to export.", "system");
      return;
    }
    const headers = [
      "Pincode", "City", "State", "Country", "DeliveryAvailable", "CODAvailable", 
      "ExpressAvailable", "EstimatedDays", "ShippingCharge", "FreeShippingAbove", "Priority", "Notes", "Active"
    ];
    const rows = pincodes.map(p => [
      `"${p.pincode}"`,
      `"${p.city}"`,
      `"${p.state}"`,
      `"${p.country}"`,
      p.deliveryAvailable ? "Yes" : "No",
      p.codAvailable ? "Yes" : "No",
      p.expressAvailable ? "Yes" : "No",
      `"${p.estimatedDays}"`,
      p.shippingCharge,
      p.freeShippingAbove,
      p.priority,
      `"${(p.notes || "").replace(/"/g, '""')}"`,
      p.active ? "Yes" : "No"
    ].join(","));

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Loom_Lux_Pincodes_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addNotification("Export Complete", `Exported ${pincodes.length} pincodes to CSV file.`, "system");
  };

  // Process CSV Import
  const handleProcessImportCsv = async () => {
    if (!importCsvText.trim()) {
      addNotification("Import Error", "Please paste CSV content or upload a CSV file.", "system");
      return;
    }
    setImporting(true);
    try {
      const lines = importCsvText.trim().split("\n");
      const rulesToImport: Partial<PincodeRule>[] = [];

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line || line.toLowerCase().startsWith("pincode")) continue; // Skip header

        // Simple CSV splitter respecting quotes
        const cols = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || line.split(",");
        const cleanCols = cols.map(c => c.replace(/^"|"$/g, "").trim());

        if (cleanCols.length >= 3) {
          const pincode = cleanCols[0];
          const city = cleanCols[1] || "City";
          const state = cleanCols[2] || "State";
          const country = cleanCols[3] || "India";
          const delAvail = cleanCols[4]?.toLowerCase() === "yes" || cleanCols[4]?.toLowerCase() === "true" || cleanCols[4] === "1";
          const codAvail = cleanCols[5]?.toLowerCase() === "yes" || cleanCols[5]?.toLowerCase() === "true" || cleanCols[5] === "1";
          const expAvail = cleanCols[6]?.toLowerCase() === "yes" || cleanCols[6]?.toLowerCase() === "true" || cleanCols[6] === "1";
          const estDays = cleanCols[7] || "2-4 Business Days";
          const shipCharge = parseFloat(cleanCols[8]) || 0;
          const freeShip = parseFloat(cleanCols[9]) || 2999;
          const priority = parseInt(cleanCols[10]) || 1;
          const notes = cleanCols[11] || "";
          const active = cleanCols[12] ? (cleanCols[12].toLowerCase() === "yes" || cleanCols[12].toLowerCase() === "true") : true;

          rulesToImport.push({
            pincode,
            city,
            state,
            country,
            deliveryAvailable: delAvail,
            codAvailable: codAvail,
            expressAvailable: expAvail,
            estimatedDays: estDays,
            shippingCharge: shipCharge,
            freeShippingAbove: freeShip,
            priority,
            notes,
            active
          });
        }
      }

      if (rulesToImport.length === 0) {
        addNotification("Import Warning", "No valid pincode records were found in CSV.", "system");
        setImporting(false);
        return;
      }

      const importedCount = await pincodeService.importPincodes(rulesToImport);
      addNotification("Import Successful", `Bulk imported ${importedCount} pincodes into database.`, "system");
      setShowImportModal(false);
      setImportCsvText("");
      loadAllData();
    } catch (e: any) {
      console.error("CSV Import error:", e);
      addNotification("Import Error", "Failed to parse CSV file format.", "system");
    } finally {
      setImporting(false);
    }
  };

  // CSV File upload reader
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        const text = evt.target?.result as string;
        if (text) setImportCsvText(text);
      };
      reader.readAsText(file);
    }
  };

  // Export Delivery Requests CSV
  const handleExportRequestsCsv = () => {
    if (requests.length === 0) {
      addNotification("Export Empty", "No delivery requests to export.", "system");
      return;
    }
    const headers = ["ID", "Name", "Email", "Phone", "RequestedPincode", "Product", "Status", "CreatedAt"];
    const rows = requests.map(r => [
      `"${r.id}"`,
      `"${r.name}"`,
      `"${r.email}"`,
      `"${r.phone}"`,
      `"${r.pincode}"`,
      `"${(r.productName || "General").replace(/"/g, '""')}"`,
      `"${r.status}"`,
      `"${r.createdAt}"`
    ].join(","));

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Loom_Lux_Delivery_Requests_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addNotification("Export Complete", `Exported ${requests.length} customer delivery requests.`, "system");
  };

  // Delete Request
  const handleDeleteRequest = async (id: string) => {
    try {
      await pincodeService.deleteDeliveryRequest(id);
      addNotification("Request Deleted", "Delivery request removed.", "system");
      setRequests(prev => prev.filter(r => r.id !== id));
    } catch (e) {
      console.error("Error deleting request:", e);
    }
  };

  // Update Request Status
  const handleUpdateRequestStatus = async (id: string, status: "pending" | "reviewed" | "notified") => {
    try {
      await pincodeService.updateDeliveryRequestStatus(id, status);
      addNotification("Status Updated", `Delivery request status updated to ${status}.`, "system");
      setRequests(prev => prev.map(r => r.id === id ? { ...r, status } : r));
    } catch (e) {
      console.error("Error updating status:", e);
    }
  };

  // Toggle Master Switch
  const isCheckerEnabled = storeSettingsFeatures?.isPincodeCheckerEnabled !== false;

  const handleToggleMasterSwitch = async () => {
    const nextVal = !isCheckerEnabled;
    try {
      await updateStoreSettingsFeatures({ isPincodeCheckerEnabled: nextVal });
      addNotification(
        "Master Switch Updated",
        `Pincode Checker is now ${nextVal ? "ENABLED" : "DISABLED"} across the storefront.`,
        "system"
      );
    } catch (e) {
      console.error("Error toggling master switch:", e);
    }
  };

  return (
    <div className="p-4 lg:p-8 max-w-7xl mx-auto min-h-[calc(100vh-64px)] bg-gray-50/50 select-text">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-luxury-black text-luxury-gold flex items-center justify-center font-serif shadow-sm">
              <MapPin size={18} />
            </div>
            <h1 className="text-2xl md:text-3xl font-serif font-bold text-luxury-black tracking-tight">
              Delivery Management
            </h1>
          </div>
          <p className="text-xs text-gray-500 mt-1 uppercase tracking-wider font-sans">
            Manage regional pincode accessibility, courier rules, COD limits, and customer area requests
          </p>
        </div>

        {/* Master Switch Card in Header */}
        <div className="flex items-center gap-3 bg-white p-3 rounded-xl border border-luxury-border/30 shadow-sm">
          <div className="flex flex-col">
            <span className="text-[10px] font-bold uppercase tracking-widest text-luxury-black">
              Pincode Checker
            </span>
            <span className={`text-[9px] font-bold uppercase tracking-wider ${isCheckerEnabled ? "text-emerald-600" : "text-gray-400"}`}>
              {isCheckerEnabled ? "ACTIVE ON STORE" : "DISABLED (HIDDEN)"}
            </span>
          </div>

          <button
            type="button"
            onClick={handleToggleMasterSwitch}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none cursor-pointer ${
              isCheckerEnabled ? "bg-luxury-black" : "bg-gray-300"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                isCheckerEnabled ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>
      </div>

      {/* STATISTICS CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4 mb-8">
        <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-sm flex flex-col justify-between">
          <span className="text-[9px] font-bold uppercase tracking-widest text-gray-400">Total Pincodes</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-bold font-serif text-luxury-black">{stats.total}</span>
            <MapPin size={16} className="text-luxury-gold" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-emerald-100 shadow-sm flex flex-col justify-between">
          <span className="text-[9px] font-bold uppercase tracking-widest text-emerald-800">Available</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-bold font-serif text-emerald-700">{stats.available}</span>
            <CheckCircle2 size={16} className="text-emerald-500" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-red-100 shadow-sm flex flex-col justify-between">
          <span className="text-[9px] font-bold uppercase tracking-widest text-red-800">Unavailable</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-bold font-serif text-red-700">{stats.unavailable}</span>
            <XCircle size={16} className="text-red-400" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-sm flex flex-col justify-between">
          <span className="text-[9px] font-bold uppercase tracking-widest text-gray-400">COD Enabled</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-bold font-serif text-luxury-black">{stats.codEnabled}</span>
            <Banknote size={16} className="text-emerald-600" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-sm flex flex-col justify-between">
          <span className="text-[9px] font-bold uppercase tracking-widest text-gray-400">Express Enabled</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-bold font-serif text-luxury-black">{stats.expressEnabled}</span>
            <Zap size={16} className="text-amber-500" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-amber-100 shadow-sm flex flex-col justify-between">
          <span className="text-[9px] font-bold uppercase tracking-widest text-amber-800">Pending Requests</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-bold font-serif text-amber-600">{stats.pendingRequests}</span>
            <Bell size={16} className="text-amber-500 animate-pulse" />
          </div>
        </div>
      </div>

      {/* NAVIGATION TABS */}
      <div className="flex items-center justify-between border-b border-gray-200 mb-6 pb-2 overflow-x-auto">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("pincodes")}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-wider transition-all rounded-lg cursor-pointer ${
              activeTab === "pincodes"
                ? "bg-luxury-black text-white shadow-md"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            Pincode Rules ({pincodes.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("requests")}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-wider transition-all rounded-lg cursor-pointer flex items-center gap-1.5 ${
              activeTab === "requests"
                ? "bg-luxury-black text-white shadow-md"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            <span>Delivery Requests</span>
            {stats.pendingRequests > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[9px] font-bold">
                {stats.pendingRequests}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-wider transition-all rounded-lg cursor-pointer ${
              activeTab === "settings"
                ? "bg-luxury-black text-white shadow-md"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            Settings
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="p-2 border border-gray-200 text-gray-600 hover:bg-gray-100 rounded-lg text-xs flex items-center gap-1 font-bold uppercase tracking-wider transition-colors cursor-pointer"
          >
            <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          {activeTab === "pincodes" && (
            <>
              <button
                type="button"
                onClick={() => setShowImportModal(true)}
                className="px-3 py-2 border border-gray-200 text-gray-700 hover:bg-gray-100 text-xs font-bold uppercase tracking-wider rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Upload size={14} />
                <span className="hidden sm:inline">Import CSV</span>
              </button>

              <button
                type="button"
                onClick={handleExportPincodesCsv}
                className="px-3 py-2 border border-gray-200 text-gray-700 hover:bg-gray-100 text-xs font-bold uppercase tracking-wider rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Download size={14} />
                <span className="hidden sm:inline">Export CSV</span>
              </button>

              <button
                type="button"
                onClick={handleOpenAdd}
                className="px-4 py-2 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black text-xs font-bold uppercase tracking-widest rounded-lg shadow-sm transition-all duration-300 flex items-center gap-1.5 cursor-pointer"
              >
                <Plus size={14} />
                <span>Add Pincode</span>
              </button>
            </>
          )}

          {activeTab === "requests" && (
            <button
              type="button"
              onClick={handleExportRequestsCsv}
              className="px-3 py-2 border border-gray-200 text-gray-700 hover:bg-gray-100 text-xs font-bold uppercase tracking-wider rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Download size={14} />
              <span>Export CSV</span>
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: PINCODES LIST */}
      {activeTab === "pincodes" && (
        <div className="space-y-4">
          
          {/* SEARCH & FILTERS BAR */}
          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-3">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search pincode, city, state, country or notes..."
                  className="w-full pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-200 focus:border-luxury-gold outline-none text-xs text-luxury-black rounded-lg"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-luxury-black"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <select
                  value={countryFilter}
                  onChange={e => setCountryFilter(e.target.value)}
                  className="bg-gray-50 border border-gray-200 text-xs text-gray-700 rounded-lg p-2.5 outline-none font-bold uppercase tracking-wider"
                >
                  <option value="ALL">All Countries</option>
                  <option value="INDIA">India</option>
                  <option value="USA">USA</option>
                  <option value="UK">UK</option>
                  <option value="INTERNATIONAL">International</option>
                </select>

                <select
                  value={deliveryFilter}
                  onChange={e => setDeliveryFilter(e.target.value)}
                  className="bg-gray-50 border border-gray-200 text-xs text-gray-700 rounded-lg p-2.5 outline-none font-bold uppercase tracking-wider"
                >
                  <option value="ALL">Delivery: All</option>
                  <option value="YES">Available</option>
                  <option value="NO">Unavailable</option>
                </select>

                <select
                  value={codFilter}
                  onChange={e => setCodFilter(e.target.value)}
                  className="bg-gray-50 border border-gray-200 text-xs text-gray-700 rounded-lg p-2.5 outline-none font-bold uppercase tracking-wider"
                >
                  <option value="ALL">COD: All</option>
                  <option value="YES">COD Enabled</option>
                  <option value="NO">COD Disabled</option>
                </select>

                <select
                  value={expressFilter}
                  onChange={e => setExpressFilter(e.target.value)}
                  className="bg-gray-50 border border-gray-200 text-xs text-gray-700 rounded-lg p-2.5 outline-none font-bold uppercase tracking-wider"
                >
                  <option value="ALL">Express: All</option>
                  <option value="YES">Express Enabled</option>
                  <option value="NO">Express Disabled</option>
                </select>
              </div>
            </div>
          </div>

          {/* TABLE OF PINCODES */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            {loading ? (
              <div className="p-12 text-center text-gray-400 space-y-2">
                <Loader2 size={24} className="animate-spin mx-auto text-luxury-gold" />
                <p className="text-xs uppercase tracking-widest font-serif">Loading Pincode Registry...</p>
              </div>
            ) : filteredPincodes.length === 0 ? (
              <div className="p-12 text-center text-gray-500 space-y-3">
                <MapPin size={32} className="mx-auto text-gray-300" />
                <p className="text-sm font-serif font-bold uppercase tracking-wider">No Pincodes Found</p>
                <p className="text-xs text-gray-400">
                  Try adjusting your search criteria or click "Add Pincode" to create a new rule.
                </p>
                <button
                  type="button"
                  onClick={handleOpenAdd}
                  className="px-4 py-2 bg-luxury-black text-white hover:bg-luxury-gold hover:text-luxury-black text-xs font-bold uppercase tracking-widest rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus size={14} /> Add First Pincode
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-sans">
                  <thead className="bg-gray-50 text-[10px] font-bold text-gray-500 uppercase tracking-widest border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3.5">Pincode & Region</th>
                      <th className="px-4 py-3.5">Delivery Status</th>
                      <th className="px-4 py-3.5">COD / Express</th>
                      <th className="px-4 py-3.5">Est. Days & Charges</th>
                      <th className="px-4 py-3.5">Priority & Notes</th>
                      <th className="px-4 py-3.5 text-center">Rule State</th>
                      <th className="px-4 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-150">
                    {filteredPincodes.map(rule => (
                      <tr key={rule.id} className="hover:bg-gray-50/80 transition-colors">
                        
                        {/* Pincode & Region */}
                        <td className="px-4 py-3.5">
                          <div className="font-bold text-luxury-black font-mono text-sm tracking-wide">
                            {rule.pincode}
                          </div>
                          <div className="text-[11px] text-gray-600 font-medium mt-0.5">
                            {rule.city}, {rule.state}
                          </div>
                          <div className="text-[9px] text-gray-400 uppercase tracking-wider">
                            {rule.country}
                          </div>
                        </td>

                        {/* Delivery Status */}
                        <td className="px-4 py-3.5">
                          {rule.deliveryAvailable ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 text-[10px] font-bold tracking-wider uppercase border border-emerald-200">
                              <CheckCircle2 size={11} className="text-emerald-600" />
                              Available
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-50 text-red-800 text-[10px] font-bold tracking-wider uppercase border border-red-200">
                              <XCircle size={11} className="text-red-500" />
                              Unavailable
                            </span>
                          )}
                        </td>

                        {/* COD / Express */}
                        <td className="px-4 py-3.5 space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                              rule.codAvailable ? "bg-emerald-100 text-emerald-900" : "bg-gray-100 text-gray-400"
                            }`}>
                              COD: {rule.codAvailable ? "YES" : "NO"}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                              rule.expressAvailable ? "bg-amber-100 text-amber-900" : "bg-gray-100 text-gray-400"
                            }`}>
                              Express: {rule.expressAvailable ? "YES" : "NO"}
                            </span>
                          </div>
                        </td>

                        {/* Est. Days & Charges */}
                        <td className="px-4 py-3.5">
                          <div className="font-bold text-luxury-black text-xs">
                            {rule.estimatedDays}
                          </div>
                          <div className="text-[10px] text-gray-500 mt-0.5">
                            Shipping: {rule.shippingCharge === 0 ? "FREE" : `₹${rule.shippingCharge}`}
                          </div>
                          <div className="text-[9px] text-gray-400">
                            Free Above: ₹{rule.freeShippingAbove}
                          </div>
                        </td>

                        {/* Priority & Notes */}
                        <td className="px-4 py-3.5">
                          <span className="inline-block text-[9px] font-bold uppercase tracking-wider bg-gray-100 text-gray-700 px-2 py-0.5 rounded mb-1">
                            Prio: #{rule.priority}
                          </span>
                          {rule.notes && (
                            <div className="text-[10px] text-gray-500 italic max-w-xs truncate">
                              "{rule.notes}"
                            </div>
                          )}
                        </td>

                        {/* Active Toggle */}
                        <td className="px-4 py-3.5 text-center">
                          <button
                            type="button"
                            onClick={() => handleToggleActive(rule)}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              rule.active
                                ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                                : "bg-gray-200 text-gray-500 hover:bg-gray-300"
                            }`}
                            title={rule.active ? "Click to Disable" : "Click to Enable"}
                          >
                            <Power size={14} />
                          </button>
                        </td>

                        {/* Actions */}
                        <td className="px-4 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(rule)}
                              className="p-1.5 text-gray-600 hover:text-luxury-black hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                              title="Edit Pincode"
                            >
                              <Edit3 size={14} />
                            </button>

                            <button
                              type="button"
                              onClick={() => setDeleteConfirmId(rule.id)}
                              className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                              title="Delete Pincode"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>

                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: DELIVERY REQUESTS (NOTIFY ME) */}
      {activeTab === "requests" && (
        <div className="space-y-4">
          
          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={requestSearchQuery}
                onChange={e => setRequestSearchQuery(e.target.value)}
                placeholder="Search customer name, email, phone or pincode..."
                className="w-full pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-200 focus:border-luxury-gold outline-none text-xs text-luxury-black rounded-lg"
              />
            </div>

            <select
              value={requestStatusFilter}
              onChange={e => setRequestStatusFilter(e.target.value)}
              className="bg-gray-50 border border-gray-200 text-xs text-gray-700 rounded-lg p-2.5 outline-none font-bold uppercase tracking-wider"
            >
              <option value="ALL">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="reviewed">Reviewed</option>
              <option value="notified">Notified</option>
            </select>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            {filteredRequests.length === 0 ? (
              <div className="p-12 text-center text-gray-500 space-y-2">
                <Bell size={32} className="mx-auto text-gray-300" />
                <p className="text-sm font-serif font-bold uppercase tracking-wider">No Delivery Requests Found</p>
                <p className="text-xs text-gray-400">
                  When customers request delivery to unserviced pincodes, their details appear here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-sans">
                  <thead className="bg-gray-50 text-[10px] font-bold text-gray-500 uppercase tracking-widest border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3.5">Customer Info</th>
                      <th className="px-4 py-3.5">Requested Pincode</th>
                      <th className="px-4 py-3.5">Product & Context</th>
                      <th className="px-4 py-3.5">Date</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-4 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-150">
                    {filteredRequests.map(req => (
                      <tr key={req.id} className="hover:bg-gray-50/80 transition-colors">
                        
                        <td className="px-4 py-3.5">
                          <div className="font-bold text-luxury-black">{req.name}</div>
                          <div className="text-[10px] text-gray-500">{req.email}</div>
                          <div className="text-[10px] text-gray-500">{req.phone}</div>
                        </td>

                        <td className="px-4 py-3.5">
                          <span className="font-mono font-bold text-luxury-black bg-gray-100 px-2.5 py-1 rounded text-xs">
                            {req.pincode}
                          </span>
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="text-xs font-semibold text-luxury-black">
                            {req.productName || "General Store Request"}
                          </div>
                          {req.notes && (
                            <div className="text-[10px] text-gray-400 italic mt-0.5">
                              {req.notes}
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3.5 text-gray-500 text-[10px]">
                          {new Date(req.createdAt).toLocaleDateString("en-IN", {
                            day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
                          })}
                        </td>

                        <td className="px-4 py-3.5">
                          <select
                            value={req.status}
                            onChange={e => handleUpdateRequestStatus(req.id, e.target.value as any)}
                            className={`text-[10px] font-bold uppercase tracking-wider rounded px-2 py-1 border outline-none cursor-pointer ${
                              req.status === "pending"
                                ? "bg-amber-50 text-amber-800 border-amber-200"
                                : req.status === "reviewed"
                                ? "bg-blue-50 text-blue-800 border-blue-200"
                                : "bg-emerald-50 text-emerald-800 border-emerald-200"
                            }`}
                          >
                            <option value="pending">Pending</option>
                            <option value="reviewed">Reviewed</option>
                            <option value="notified">Notified</option>
                          </select>
                        </td>

                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteRequest(req.id)}
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                            title="Delete Request"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>

                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: SETTINGS */}
      {activeTab === "settings" && (
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm max-w-2xl space-y-6">
          <div className="border-b border-gray-150 pb-4">
            <h3 className="text-sm font-serif font-bold uppercase tracking-widest text-luxury-black">
              Storefront Delivery Settings
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Global controls and fallback parameters for storefront delivery validation.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-200">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-luxury-black">
                  Enable Pincode Checker
                </p>
                <p className="text-[10px] text-gray-500 mt-0.5">
                  When turned OFF, the delivery checker widget is hidden from all product pages.
                </p>
              </div>

              <button
                type="button"
                onClick={handleToggleMasterSwitch}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none cursor-pointer ${
                  isCheckerEnabled ? "bg-luxury-black" : "bg-gray-300"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    isCheckerEnabled ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            <div className="p-4 bg-amber-50/60 border border-amber-200 rounded-xl space-y-2">
              <h4 className="text-xs font-bold text-amber-950 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles size={14} className="text-luxury-gold" /> Future-Ready Postal Architecture
              </h4>
              <p className="text-[11px] text-amber-900 leading-relaxed font-sans">
                The database natively supports Indian 6-digit Pincodes, USA ZIP codes (e.g. 10001), UK Postcodes (e.g. SW1A 1AA), and International Postal Codes without schema changes. Add custom postal rules with specified shipping rates and priority for seamless international fulfillment.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT PINCODE MODAL */}
      <AnimatePresence>
        {showAddEditModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-luxury-gold/40 max-w-xl w-full rounded-2xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto relative"
            >
              <button
                type="button"
                onClick={() => setShowAddEditModal(false)}
                className="absolute right-4 top-4 text-gray-400 hover:text-luxury-black transition-colors"
              >
                <X size={18} />
              </button>

              <div className="flex items-center gap-3 mb-6 border-b border-gray-150 pb-4">
                <div className="p-2.5 bg-luxury-black text-luxury-gold rounded-xl">
                  <MapPin size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-serif font-bold uppercase tracking-widest text-luxury-black">
                    {editingRule ? "Edit Pincode Rule" : "Add New Pincode Rule"}
                  </h3>
                  <p className="text-[10px] text-gray-500 uppercase tracking-wider">
                    Specify location, service availability & shipping rates
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveForm} className="space-y-4 text-xs font-sans">
                
                {/* Pincode & Country */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                      Pincode / Postal Code <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.pincode}
                      onChange={e => setFormData({ ...formData, pincode: e.target.value.toUpperCase() })}
                      placeholder="e.g. 400001 or 10001"
                      className="w-full bg-gray-50 border border-gray-200 focus:border-luxury-gold outline-none p-2.5 text-xs text-luxury-black font-mono font-bold rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                      Country
                    </label>
                    <select
                      value={formData.country}
                      onChange={e => setFormData({ ...formData, country: e.target.value })}
                      className="w-full bg-gray-50 border border-gray-200 focus:border-luxury-gold outline-none p-2.5 text-xs text-luxury-black font-bold uppercase tracking-wider rounded-lg"
                    >
                      <option value="India">India</option>
                      <option value="USA">USA</option>
                      <option value="UK">UK</option>
                      <option value="Canada">Canada</option>
                      <option value="Australia">Australia</option>
                      <option value="International">International</option>
                    </select>
                  </div>
                </div>

                {/* City & State */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                      City <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.city}
                      onChange={e => setFormData({ ...formData, city: e.target.value })}
                      placeholder="e.g. Mumbai"
                      className="w-full bg-gray-50 border border-gray-200 focus:border-luxury-gold outline-none p-2.5 text-xs text-luxury-black rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                      State <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.state}
                      onChange={e => setFormData({ ...formData, state: e.target.value })}
                      placeholder="e.g. Maharashtra"
                      className="w-full bg-gray-50 border border-gray-200 focus:border-luxury-gold outline-none p-2.5 text-xs text-luxury-black rounded-lg"
                    />
                  </div>
                </div>

                {/* Toggles: Delivery, COD, Express */}
                <div className="grid grid-cols-3 gap-2 bg-gray-50 p-3 rounded-xl border border-gray-200">
                  
                  <label className="flex flex-col items-center justify-center p-2 rounded-lg bg-white border border-gray-200 text-center cursor-pointer">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-gray-500 mb-1">Delivery</span>
                    <input
                      type="checkbox"
                      checked={formData.deliveryAvailable}
                      onChange={e => setFormData({ ...formData, deliveryAvailable: e.target.checked })}
                      className="accent-luxury-black h-4 w-4"
                    />
                  </label>

                  <label className="flex flex-col items-center justify-center p-2 rounded-lg bg-white border border-gray-200 text-center cursor-pointer">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-gray-500 mb-1">COD</span>
                    <input
                      type="checkbox"
                      checked={formData.codAvailable}
                      onChange={e => setFormData({ ...formData, codAvailable: e.target.checked })}
                      className="accent-luxury-black h-4 w-4"
                    />
                  </label>

                  <label className="flex flex-col items-center justify-center p-2 rounded-lg bg-white border border-gray-200 text-center cursor-pointer">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-gray-500 mb-1">Express</span>
                    <input
                      type="checkbox"
                      checked={formData.expressAvailable}
                      onChange={e => setFormData({ ...formData, expressAvailable: e.target.checked })}
                      className="accent-luxury-black h-4 w-4"
                    />
                  </label>

                </div>

                {/* Estimated Days & Charges */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                      Est. Delivery Days
                    </label>
                    <input
                      type="text"
                      value={formData.estimatedDays}
                      onChange={e => setFormData({ ...formData, estimatedDays: e.target.value })}
                      placeholder="e.g. 2-4 Business Days"
                      className="w-full bg-gray-50 border border-gray-200 focus:border-luxury-gold outline-none p-2.5 text-xs text-luxury-black rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                      Shipping Charge (₹)
                    </label>
                    <input
                      type="number"
                      value={formData.shippingCharge}
                      onChange={e => setFormData({ ...formData, shippingCharge: parseFloat(e.target.value) || 0 })}
                      placeholder="99"
                      className="w-full bg-gray-50 border border-gray-200 focus:border-luxury-gold outline-none p-2.5 text-xs text-luxury-black rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                      Free Shipping Above (₹)
                    </label>
                    <input
                      type="number"
                      value={formData.freeShippingAbove}
                      onChange={e => setFormData({ ...formData, freeShippingAbove: parseFloat(e.target.value) || 0 })}
                      placeholder="2999"
                      className="w-full bg-gray-50 border border-gray-200 focus:border-luxury-gold outline-none p-2.5 text-xs text-luxury-black rounded-lg"
                    />
                  </div>
                </div>

                {/* Priority & Notes */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                      Priority (1 = Highest)
                    </label>
                    <input
                      type="number"
                      value={formData.priority}
                      onChange={e => setFormData({ ...formData, priority: parseInt(e.target.value) || 1 })}
                      className="w-full bg-gray-50 border border-gray-200 focus:border-luxury-gold outline-none p-2.5 text-xs text-luxury-black rounded-lg"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                      Notes
                    </label>
                    <input
                      type="text"
                      value={formData.notes}
                      onChange={e => setFormData({ ...formData, notes: e.target.value })}
                      placeholder="e.g. Metro priority route"
                      className="w-full bg-gray-50 border border-gray-200 focus:border-luxury-gold outline-none p-2.5 text-xs text-luxury-black rounded-lg"
                    />
                  </div>
                </div>

                {/* Form Buttons */}
                <div className="pt-4 flex items-center justify-end gap-2 border-t border-gray-150">
                  <button
                    type="button"
                    onClick={() => setShowAddEditModal(false)}
                    className="px-4 py-2 border border-gray-200 text-gray-600 hover:bg-gray-100 text-xs font-bold uppercase tracking-wider rounded-lg transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="px-6 py-2 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black text-xs font-bold uppercase tracking-widest rounded-lg shadow-sm transition-all duration-300 cursor-pointer"
                  >
                    Save Pincode
                  </button>
                </div>

              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* BULK IMPORT CSV MODAL */}
      <AnimatePresence>
        {showImportModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-luxury-gold/40 max-w-xl w-full rounded-2xl p-6 shadow-2xl relative"
            >
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="absolute right-4 top-4 text-gray-400 hover:text-luxury-black transition-colors"
              >
                <X size={18} />
              </button>

              <div className="flex items-center gap-3 mb-4 border-b border-gray-150 pb-3">
                <div className="p-2.5 bg-luxury-black text-luxury-gold rounded-xl">
                  <Upload size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-serif font-bold uppercase tracking-widest text-luxury-black">
                    Bulk Import Pincodes (CSV)
                  </h3>
                  <p className="text-[10px] text-gray-500 uppercase tracking-wider">
                    Upload a .csv file or paste raw CSV text
                  </p>
                </div>
              </div>

              <div className="space-y-4 text-xs font-sans">
                
                <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 space-y-1">
                  <p className="font-bold text-luxury-black text-[10px] uppercase tracking-wider">Expected Format Header:</p>
                  <code className="text-[9px] text-gray-600 block bg-white p-2 rounded border border-gray-200 overflow-x-auto">
                    Pincode,City,State,Country,DeliveryAvailable,CODAvailable,ExpressAvailable,EstimatedDays,ShippingCharge,FreeShippingAbove,Priority,Notes,Active
                  </code>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                    Upload File (.csv)
                  </label>
                  <input
                    type="file"
                    accept=".csv,.txt"
                    onChange={handleFileUpload}
                    className="w-full text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-luxury-black file:text-white hover:file:bg-luxury-gold hover:file:text-luxury-black file:cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                    Or Paste CSV Content:
                  </label>
                  <textarea
                    rows={6}
                    value={importCsvText}
                    onChange={e => setImportCsvText(e.target.value)}
                    placeholder={`Pincode,City,State,Country,DeliveryAvailable,CODAvailable,ExpressAvailable,EstimatedDays,ShippingCharge,FreeShippingAbove,Priority,Notes,Active\n400001,Mumbai,Maharashtra,India,Yes,Yes,Yes,1-2 Business Days,0,1999,1,Metro Hub,Yes`}
                    className="w-full bg-gray-50 border border-gray-200 focus:border-luxury-gold outline-none p-3 text-xs font-mono text-luxury-black rounded-lg"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowImportModal(false)}
                    className="px-4 py-2 border border-gray-200 text-gray-600 hover:bg-gray-100 text-xs font-bold uppercase tracking-wider rounded-lg transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    onClick={handleProcessImportCsv}
                    disabled={importing || !importCsvText.trim()}
                    className="px-6 py-2 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black text-xs font-bold uppercase tracking-widest rounded-lg shadow-sm transition-all duration-300 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    {importing ? (
                      <>
                        <Loader2 size={13} className="animate-spin" />
                        Processing...
                      </>
                    ) : (
                      "Import Pincodes"
                    )}
                  </button>
                </div>

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DELETE CONFIRMATION MODAL */}
      <AnimatePresence>
        {deleteConfirmId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-red-200 max-w-sm w-full rounded-2xl p-6 shadow-2xl space-y-4"
            >
              <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
                <Trash2 size={20} />
              </div>

              <div className="text-center">
                <h3 className="text-sm font-serif font-bold uppercase tracking-wider text-luxury-black">
                  Delete Pincode Rule?
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  Are you sure you want to delete this pincode entry? Customers in this pincode will revert to default delivery rules.
                </p>
              </div>

              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteConfirmId(null)}
                  className="px-4 py-2 border border-gray-200 text-gray-600 hover:bg-gray-100 text-xs font-bold uppercase tracking-wider rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={() => handleDeletePincode(deleteConfirmId)}
                  className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-wider rounded-lg shadow-sm transition-colors cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};
