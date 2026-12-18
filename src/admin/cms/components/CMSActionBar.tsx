import React from "react";
import { Save, Send, Archive, Copy, RefreshCcw, Trash2, Clock, Check, AlertCircle } from "lucide-react";
import { CMSDocumentStatus } from "../../../types";

interface Props {
  status: CMSDocumentStatus;
  saving: boolean;
  error: string;
  autoSaveStatus?: "saving" | "saved" | "failed" | "idle";
  onSaveDraft: () => void;
  onPublish: () => void;
  onUnpublish: () => void;
  onDuplicate: () => void;
  onRestore: () => void;
  onDelete: () => void;
}

export const CMSActionBar: React.FC<Props> = ({
  status,
  saving,
  error,
  autoSaveStatus,
  onSaveDraft,
  onPublish,
  onUnpublish,
  onDuplicate,
  onRestore,
  onDelete
}) => {
  return (
    <div className="flex flex-col gap-4 border-t border-luxury-border/30 pt-4 mt-6">
      {/* Status Bar */}
      <div className="flex justify-between items-center bg-gray-50 p-3 rounded-lg border border-gray-200 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Current Status:</span>
          <span className={`px-2.5 py-1 text-[9px] font-bold tracking-widest rounded uppercase ${
            status === 'published' ? 'bg-green-100 text-green-800' :
            status === 'draft' ? 'bg-orange-100 text-orange-800' :
            'bg-gray-200 text-gray-600'
          }`}>
            {status}
          </span>
        </div>
        
        {/* Auto-save indicator */}
        <div className="flex items-center gap-2">
          {autoSaveStatus === "saving" && (
            <span className="flex items-center gap-1.5 text-xs text-gray-500 font-semibold"><Clock size={12} className="animate-spin" /> Saving...</span>
          )}
          {autoSaveStatus === "saved" && (
            <span className="flex items-center gap-1.5 text-xs text-green-600 font-semibold"><Check size={12} /> Saved Successfully</span>
          )}
          {autoSaveStatus === "failed" && (
            <span className="flex items-center gap-1.5 text-xs text-red-600 font-semibold"><AlertCircle size={12} /> Failed to Save</span>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onSaveDraft} disabled={saving} className="px-4 py-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 text-[10px] font-bold uppercase tracking-wider rounded transition flex items-center gap-1.5 disabled:opacity-50">
            <Save size={14} /> Update
          </button>
          
          <button type="button" onClick={onDuplicate} disabled={saving} className="px-4 py-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 text-[10px] font-bold uppercase tracking-wider rounded transition flex items-center gap-1.5 disabled:opacity-50">
            <Copy size={14} /> Duplicate
          </button>
          
          <button type="button" onClick={onRestore} disabled={saving} className="px-4 py-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 text-[10px] font-bold uppercase tracking-wider rounded transition flex items-center gap-1.5 disabled:opacity-50">
            <RefreshCcw size={14} /> Restore
          </button>

          {status === "published" ? (
            <button type="button" onClick={onUnpublish} disabled={saving} className="px-4 py-2 bg-orange-50 border border-orange-200 hover:bg-orange-100 text-orange-700 text-[10px] font-bold uppercase tracking-wider rounded transition flex items-center gap-1.5 disabled:opacity-50">
              <Archive size={14} /> Unpublish (Draft)
            </button>
          ) : (
            <button type="button" onClick={onPublish} disabled={saving} className="px-4 py-2 bg-green-50 border border-green-200 hover:bg-green-100 text-green-700 text-[10px] font-bold uppercase tracking-wider rounded transition flex items-center gap-1.5 disabled:opacity-50">
              <Send size={14} /> Publish
            </button>
          )}

          <button type="button" onClick={onDelete} disabled={saving} className="px-4 py-2 bg-red-50 border border-red-200 hover:bg-red-100 text-red-700 text-[10px] font-bold uppercase tracking-wider rounded transition flex items-center gap-1.5 disabled:opacity-50 ml-4">
            <Trash2 size={14} /> Delete
          </button>
        </div>

        <button
          type="button"
          onClick={onPublish}
          disabled={saving}
          className="py-2.5 px-6 bg-luxury-black text-white hover:bg-luxury-gold hover:text-luxury-black font-bold tracking-widest text-[10px] uppercase transition-all rounded shadow-md disabled:bg-gray-400 flex items-center gap-2"
        >
          {saving && <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />}
          <span>{saving ? "SAVING..." : "SAVE & PUBLISH"}</span>
        </button>
      </div>
    </div>
  );
};
