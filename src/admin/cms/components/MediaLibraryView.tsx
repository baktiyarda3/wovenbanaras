import React, { useState, useEffect, useRef, useMemo } from "react";
import { Upload, Trash2, Plus, X, Search, FileText, Image as ImageIcon, Check, Edit2, RefreshCw, Copy, ExternalLink, MoreVertical, Loader2 } from "lucide-react";
import { mediaService } from "../../../core/services/mediaService";
import { storageService } from "../../../core/services/storageService";
import { useApp } from "../../../core/providers/AppContext";
import { MediaLibrary } from "../../../types";
import { motion, AnimatePresence } from "motion/react";

interface UploadTask {
  id: string;
  file: File;
  progress: number;
  status: "uploading" | "completed" | "error";
  error?: string;
}

export const MediaLibraryView: React.FC = () => {
  const { addNotification } = useApp();
  const [media, setMedia] = useState<MediaLibrary[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [uploadTasks, setUploadTasks] = useState<UploadTask[]>([]);
  const [selectedFile, setSelectedFile] = useState<MediaLibrary | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadMedia();
  }, []);

  async function loadMedia() {
    setLoading(true);
    try {
      const data = await mediaService.getMedia();
      setMedia(data);
    } catch (error) {
      console.error("Error loading media:", error);
      addNotification("Error", (error as Error).message || "Failed to load media library", "system");
    } finally {
      setLoading(false);
    }
  }

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    const newTasks: UploadTask[] = Array.from(files).map((file) => ({
      id: Math.random().toString(36).substring(2, 9),
      file: file as File,
      progress: 0,
      status: "uploading" as const
    }));

    setUploadTasks(prev => [...prev, ...newTasks]);

    for (const task of newTasks) {
      try {
        const file = task.file;
        const timestamp = Date.now();
        const safeName = file.name.replace(/[^a-z0-9.]/gi, '_').toLowerCase();
        const storagePath = `media/${timestamp}_${safeName}`;
        
        let uploadFile: File | Blob = file;
        if (file.type.startsWith("image/")) {
          try {
            uploadFile = await storageService.compressImage(file);
          } catch (e) {
            console.warn("Compression failed", e);
          }
        }

        const url = await storageService.uploadFileResumable(
          uploadFile, 
          storagePath, 
          (progress) => {
            setUploadTasks(prev => prev.map(t => t.id === task.id ? { ...t, progress } : t));
          }
        );
        
        await mediaService.addMedia({
          name: file.name,
          folder: "general",
          type: file.type,
          url,
          storagePath,
          size: uploadFile.size,
          uploadedBy: "admin",
          uploadedAt: new Date().toISOString(),
          status: "active"
        });

        setUploadTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: "completed", progress: 100 } : t));
      } catch (error) {
        console.error("Upload error:", error);
        setUploadTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: "error", error: "Upload failed" } : t));
      }
    }
    
    addNotification("Upload Complete", `${newTasks.length} file(s) processed`, "system");
    setIsUploading(false);
    loadMedia();
    
    // Clear the input
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDelete = async (id: string, storagePath: string) => {
    if (!window.confirm("Are you sure you want to delete this file? This cannot be undone.")) return;
    
    try {
      await mediaService.deleteMedia(id);
      await storageService.deleteFile(storagePath);
      addNotification("Deleted", "File removed from library", "system");
      if (selectedFile?.id === id) setSelectedFile(null);
      loadMedia();
    } catch (error) {
      addNotification("Error", (error as Error).message || "Failed to delete file", "system");
    }
  };

  const handleRename = async (file: MediaLibrary) => {
    const newName = window.prompt("Enter new name:", file.name);
    if (!newName || newName === file.name) return;

    try {
      await mediaService.updateMedia(file.id, { name: newName });
      addNotification("Renamed", "File name updated", "system");
      loadMedia();
    } catch (error) {
      addNotification("Error", (error as Error).message || "Failed to rename file", "system");
    }
  };

  const handleReplace = async (file: MediaLibrary, newFile: File) => {
    try {
      setLoading(true);
      // Delete old file from storage
      await storageService.deleteFile(file.storagePath);
      
      // Upload new file to same path (or new path if you prefer)
      const timestamp = Date.now();
      const safeName = newFile.name.replace(/[^a-z0-9.]/gi, '_').toLowerCase();
      const storagePath = `media/${timestamp}_${safeName}`;
      
      let uploadFile: File | Blob = newFile;
      if (newFile.type.startsWith("image/")) {
        uploadFile = await storageService.compressImage(newFile);
      }

      const url = await storageService.uploadFileResumable(uploadFile, storagePath);
      
      await mediaService.updateMedia(file.id, {
        name: newFile.name,
        url,
        storagePath,
        size: uploadFile.size,
        type: newFile.type,
        uploadedAt: new Date().toISOString()
      });

      addNotification("Replaced", "File replaced successfully", "system");
      setSelectedFile(null);
      loadMedia();
    } catch (error) {
      addNotification("Error", (error as Error).message || "Failed to replace file", "system");
    } finally {
      setLoading(false);
    }
  };

  const filteredMedia = useMemo(() => {
    if (!searchQuery) return media;
    return media.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [media, searchQuery]);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    addNotification("Copied", "Link copied to clipboard", "system");
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="flex flex-col h-full bg-luxury-gray-light/30">
      {/* Header */}
      <div className="bg-white border-b border-luxury-border/50 p-4 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-serif font-bold text-luxury-black tracking-tight">Media Library</h2>
            <p className="text-[10px] text-gray-400 tracking-widest uppercase mt-1">Manage your digital assets</p>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input 
                type="text" 
                placeholder="Search assets..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-4 py-2 border border-luxury-border/50 bg-luxury-gray-light/20 text-xs focus:ring-1 focus:ring-luxury-gold outline-none w-full sm:w-64"
              />
            </div>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileUpload} 
              className="hidden" 
              multiple 
              accept="image/*,video/*,application/pdf"
            />
            <button 
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="flex items-center gap-2 bg-luxury-black text-white px-5 py-2 text-xs font-bold tracking-widest uppercase hover:bg-luxury-gold hover:text-luxury-black transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isUploading ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
              <span>{isUploading ? "Uploading..." : "Upload Assets"}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-grow overflow-hidden">
        {/* Main Grid */}
        <div className="flex-grow p-4 sm:p-6 overflow-y-auto">
          {/* Upload Progress Area */}
          <AnimatePresence>
            {uploadTasks.length > 0 && uploadTasks.some(t => t.status !== "completed") && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="mb-6 bg-white border border-luxury-border/50 rounded-lg overflow-hidden"
              >
                <div className="p-4 border-b border-luxury-border/30 flex items-center justify-between bg-luxury-gray-light/20">
                  <span className="text-[10px] font-bold tracking-widest uppercase">Ongoing Uploads</span>
                  <button 
                    onClick={() => setUploadTasks([])}
                    className="text-gray-400 hover:text-luxury-black"
                  >
                    <X size={14} />
                  </button>
                </div>
                <div className="p-4 space-y-3">
                  {uploadTasks.filter(t => t.status !== "completed").map(task => (
                    <div key={task.id} className="space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="truncate max-w-[200px] font-medium">{task.file.name}</span>
                        <span className={task.status === "error" ? "text-red-500" : ""}>
                          {task.status === "error" ? "Error" : `${Math.round(task.progress)}%`}
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-luxury-gray-light rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${task.progress}%` }}
                          className={`h-full ${task.status === "error" ? "bg-red-500" : "bg-luxury-gold"}`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-gray-400">
              <Loader2 size={32} className="animate-spin mb-4 text-luxury-gold" />
              <span className="text-xs tracking-widest uppercase">Scanning Atelier Vault...</span>
            </div>
          ) : filteredMedia.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-gray-400 border-2 border-dashed border-luxury-border/30 rounded-xl">
              <ImageIcon size={48} strokeWidth={1} className="mb-4 opacity-20" />
              <span className="text-xs tracking-widest uppercase">No assets found</span>
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 text-[10px] font-bold text-luxury-gold underline tracking-widest uppercase"
              >
                Upload your first masterwork
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {filteredMedia.map((file) => (
                <motion.div 
                  layout
                  key={file.id} 
                  onClick={() => setSelectedFile(file)}
                  className={`relative group bg-white border cursor-pointer overflow-hidden rounded transition-all duration-300 ${
                    selectedFile?.id === file.id ? "ring-2 ring-luxury-gold border-transparent shadow-lg" : "border-luxury-border/50 hover:shadow-md"
                  }`}
                >
                  <div className="aspect-square bg-luxury-gray-light flex items-center justify-center overflow-hidden">
                    {file.type.startsWith("image/") ? (
                      <img src={file.url} alt={file.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                      <FileText size={40} className="text-gray-300" />
                    )}
                  </div>
                  <div className="p-2 bg-white">
                    <p className="text-[10px] font-medium truncate text-luxury-black">{file.name}</p>
                    <p className="text-[9px] text-gray-400 mt-0.5">{formatSize(file.size)}</p>
                  </div>
                  
                  <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={(e) => { e.stopPropagation(); handleDelete(file.id, file.storagePath); }}
                      className="p-1.5 bg-white/90 text-red-500 hover:bg-red-500 hover:text-white rounded shadow-sm transition-colors"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar Detail Panel */}
        <AnimatePresence>
          {selectedFile && (
            <motion.aside 
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              className="w-80 bg-white border-l border-luxury-border/50 overflow-y-auto hidden lg:flex flex-col"
            >
              <div className="p-4 border-b border-luxury-border/50 flex items-center justify-between">
                <h3 className="text-[10px] font-bold tracking-[0.2em] uppercase">Asset Details</h3>
                <button onClick={() => setSelectedFile(null)} className="text-gray-400 hover:text-luxury-black">
                  <X size={16} />
                </button>
              </div>

              <div className="p-6 flex-grow space-y-6">
                <div className="aspect-square bg-luxury-gray-light rounded border border-luxury-border/30 overflow-hidden flex items-center justify-center">
                  {selectedFile.type.startsWith("image/") ? (
                    <img src={selectedFile.url} alt={selectedFile.name} className="max-w-full max-h-full object-contain" />
                  ) : (
                    <FileText size={64} className="text-gray-300" />
                  )}
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-[9px] font-bold text-gray-400 tracking-widest uppercase block mb-1">File Name</label>
                    <div className="flex items-center gap-2 group">
                      <span className="text-xs font-serif font-bold text-luxury-black truncate flex-grow">{selectedFile.name}</span>
                      <button onClick={() => handleRename(selectedFile)} className="p-1.5 text-gray-400 hover:text-luxury-gold">
                        <Edit2 size={12} />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[9px] font-bold text-gray-400 tracking-widest uppercase block mb-1">Type</label>
                      <span className="text-[10px] font-mono text-luxury-black">{selectedFile.type.split('/')[1].toUpperCase()}</span>
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-gray-400 tracking-widest uppercase block mb-1">Size</label>
                      <span className="text-[10px] font-mono text-luxury-black">{formatSize(selectedFile.size)}</span>
                    </div>
                  </div>

                  <div>
                    <label className="text-[9px] font-bold text-gray-400 tracking-widest uppercase block mb-1">Uploaded On</label>
                    <span className="text-[10px] text-luxury-black">
                      {new Date(selectedFile.uploadedAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                    </span>
                  </div>

                  <div className="pt-4 space-y-2">
                    <button 
                      onClick={() => copyToClipboard(selectedFile.url)}
                      className="w-full flex items-center justify-center gap-2 py-2.5 border border-luxury-border text-[10px] font-bold tracking-widest uppercase hover:bg-luxury-gray-light transition-colors"
                    >
                      <Copy size={12} />
                      Copy Download URL
                    </button>
                    <a 
                      href={selectedFile.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="w-full flex items-center justify-center gap-2 py-2.5 border border-luxury-border text-[10px] font-bold tracking-widest uppercase hover:bg-luxury-gray-light transition-colors"
                    >
                      <ExternalLink size={12} />
                      View Full Resolution
                    </a>
                    <button 
                      onClick={() => replaceInputRef.current?.click()}
                      className="w-full flex items-center justify-center gap-2 py-2.5 bg-luxury-gray-dark text-white text-[10px] font-bold tracking-widest uppercase hover:bg-luxury-black transition-colors"
                    >
                      <RefreshCw size={12} />
                      Replace Image
                    </button>
                    <input 
                      type="file" 
                      ref={replaceInputRef} 
                      className="hidden" 
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleReplace(selectedFile, file);
                      }}
                    />
                    <button 
                      onClick={() => handleDelete(selectedFile.id, selectedFile.storagePath)}
                      className="w-full flex items-center justify-center gap-2 py-2.5 text-red-500 border border-red-100 hover:bg-red-50 transition-colors text-[10px] font-bold tracking-widest uppercase"
                    >
                      <Trash2 size={12} />
                      Permanent Removal
                    </button>
                  </div>
                </div>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
