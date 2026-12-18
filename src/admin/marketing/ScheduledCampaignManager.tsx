import React, { useState } from "react";
import { useApp } from "../../core/providers/AppContext";
import { 
  Calendar, 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Clock, 
  Bell, 
  CheckCircle2, 
  PauseCircle, 
  PlayCircle,
  XCircle,
  Info,
  Users,
  Layout,
  ExternalLink,
  Smartphone,
  Smartphone as PhoneIcon,
  Zap,
  ArrowRight,
  AlertTriangle,
  Loader2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { ScheduledCampaign, PushNotification } from "../../types";

export const ScheduledCampaignManager: React.FC = () => {
  const { 
    scheduledCampaigns, 
    pushNotifications,
    saveScheduledCampaign, 
    deleteScheduledCampaign,
    navigateTo
  } = useApp();
  
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<ScheduledCampaign | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Delete States
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleCreate = () => {
    const newCampaign: ScheduledCampaign = {
      id: `SCH-${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
      name: "",
      notificationId: "",
      scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
      recurring: false,
      status: "active",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    setEditingCampaign(newCampaign);
    setIsEditorOpen(true);
  };

  const handleEdit = (campaign: ScheduledCampaign) => {
    setEditingCampaign({ ...campaign });
    setIsEditorOpen(true);
  };

  const handleDelete = async () => {
    if (!confirmDeleteId) return;
    setIsDeleting(true);
    try {
      await deleteScheduledCampaign(confirmDeleteId);
      setConfirmDeleteId(null);
    } catch (err) {
      console.error("Delete error:", err);
    } finally {
      setIsDeleting(false);
    }
  };

  const toggleStatus = async (campaign: ScheduledCampaign) => {
    const newStatus = campaign.status === 'active' ? 'paused' : 'active';
    await saveScheduledCampaign({ ...campaign, status: newStatus });
  };

  const filteredCampaigns = scheduledCampaigns.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getPushTitle = (id: string) => {
    const push = pushNotifications.find(p => p.id === id);
    return push ? push.title : "Unknown Notification";
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-serif tracking-widest text-luxury-black uppercase">Scheduled Campaigns</h1>
          <p className="text-xs text-gray-500 tracking-wider mt-1">Plan and automate your push notification marketing schedule</p>
        </div>
        <button
          onClick={handleCreate}
          className="flex items-center gap-2 bg-luxury-black text-white px-5 py-2.5 text-[11px] font-bold tracking-[0.2em] uppercase hover:bg-luxury-gold hover:text-luxury-black transition-all shadow-lg"
        >
          <Plus size={14} />
          Schedule New Campaign
        </button>
      </div>

      {/* Warning/Info */}
      <div className="bg-luxury-gray-light border-l-4 border-luxury-gold p-4 flex gap-3 items-start shadow-sm">
        <Info className="text-luxury-gold shrink-0 mt-0.5" size={16} />
        <p className="text-[10px] text-luxury-black font-medium leading-relaxed uppercase tracking-widest">
          Scheduled campaigns will be automatically dispatched at the specified time to their defined target segments. Ensure notification content is verified before scheduling.
        </p>
      </div>

      {/* List */}
      <div className="bg-white border border-luxury-border shadow-sm overflow-hidden">
        <div className="p-4 border-b border-luxury-border flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-gray-400">Campaign Timeline</span>
          </div>
          <div className="relative w-full md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
            <input
              type="text"
              placeholder="SEARCH BY NAME..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-luxury-gray-light border-none text-[11px] focus:ring-1 focus:ring-luxury-gold outline-none tracking-widest font-medium"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-luxury-gray-light/50 border-b border-luxury-border">
                <th className="px-6 py-4 text-[10px] font-bold tracking-widest uppercase text-gray-500">Campaign Details</th>
                <th className="px-6 py-4 text-[10px] font-bold tracking-widest uppercase text-gray-500">Scheduled Time</th>
                <th className="px-6 py-4 text-[10px] font-bold tracking-widest uppercase text-gray-500">Target Content</th>
                <th className="px-6 py-4 text-[10px] font-bold tracking-widest uppercase text-gray-500 text-center">Status</th>
                <th className="px-6 py-4 text-[10px] font-bold tracking-widest uppercase text-gray-500 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-luxury-gray-light">
              {filteredCampaigns.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <Calendar size={32} className="text-gray-200 mx-auto mb-3" />
                    <p className="text-[10px] tracking-[0.2em] uppercase text-gray-400">No campaigns scheduled for dispatch</p>
                  </td>
                </tr>
              ) : (
                filteredCampaigns.map((camp) => (
                  <tr key={camp.id} className="hover:bg-luxury-gray-light/20 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-[11px] font-bold text-luxury-black tracking-widest uppercase">{camp.name}</span>
                        <span className="text-[9px] text-gray-400 font-mono mt-0.5">{camp.id}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-luxury-black">
                        <Clock size={12} className="text-luxury-gold" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">
                          {new Date(camp.scheduledAt).toLocaleString('en-IN', { 
                            day: '2-digit', month: 'short', year: 'numeric', 
                            hour: '2-digit', minute: '2-digit' 
                          })}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <button 
                        onClick={() => navigateTo('admin-push-notifications')}
                        className="flex items-center gap-2 text-[10px] font-medium text-gray-500 hover:text-luxury-gold transition-colors group/link"
                      >
                        <Bell size={12} />
                        <span className="truncate max-w-[180px] font-bold tracking-wider uppercase">{getPushTitle(camp.notificationId)}</span>
                        <ExternalLink size={10} className="opacity-0 group-hover/link:opacity-100" />
                      </button>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-center">
                        <span className={`px-2.5 py-1 text-[8px] font-bold uppercase tracking-widest rounded-sm ${
                          camp.status === 'active' ? 'bg-green-50 text-green-600' : 
                          camp.status === 'completed' ? 'bg-blue-50 text-blue-600' : 
                          'bg-yellow-50 text-yellow-600'
                        }`}>
                          {camp.status}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {camp.status !== 'completed' && (
                          <button 
                            onClick={() => toggleStatus(camp)}
                            className="p-1.5 text-gray-400 hover:text-luxury-black transition-colors"
                            title={camp.status === 'active' ? "Pause" : "Resume"}
                          >
                            {camp.status === 'active' ? <PauseCircle size={16} /> : <PlayCircle size={16} />}
                          </button>
                        )}
                        <button 
                          onClick={() => handleEdit(camp)}
                          className="p-1.5 text-gray-400 hover:text-luxury-black transition-colors"
                          title="Modify"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button 
                          onClick={() => setConfirmDeleteId(camp.id)}
                          className="p-1.5 text-gray-400 hover:text-red-500 transition-colors"
                          title="Cancel"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Editor Overlay */}
      <AnimatePresence>
        {isEditorOpen && editingCampaign && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsEditorOpen(false)}
              className="absolute inset-0 bg-luxury-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-white shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="p-6 border-b border-luxury-border flex items-center justify-between shrink-0">
                <div>
                  <h2 className="text-lg font-serif tracking-[0.2em] text-luxury-black uppercase">
                    {editingCampaign.name ? "Modify Schedule" : "Automate Campaign"}
                  </h2>
                  <p className="text-[10px] text-gray-500 tracking-widest uppercase mt-1">Define execution parameters for automated dispatch</p>
                </div>
                <button
                  onClick={() => setIsEditorOpen(false)}
                  className="p-2 text-gray-400 hover:text-luxury-black transition-colors"
                >
                  <XCircle size={20} />
                </button>
              </div>

              <div className="flex-grow overflow-y-auto p-8 space-y-8 scrollbar-thin">
                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Campaign Designation</label>
                    <input
                      type="text"
                      value={editingCampaign.name}
                      onChange={(e) => setEditingCampaign({ ...editingCampaign, name: e.target.value })}
                      placeholder="E.G. DIWALI EVE DISPATCH"
                      className="w-full px-4 py-3 bg-luxury-gray-light border-none text-[12px] font-bold focus:ring-1 focus:ring-luxury-gold outline-none tracking-widest uppercase"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Target Notification</label>
                      <select
                        value={editingCampaign.notificationId}
                        onChange={(e) => setEditingCampaign({ ...editingCampaign, notificationId: e.target.value })}
                        className="w-full px-4 py-3 bg-luxury-gray-light border-none text-[11px] font-bold focus:ring-1 focus:ring-luxury-gold outline-none uppercase tracking-widest"
                      >
                        <option value="">Select a Draft Notification</option>
                        {pushNotifications.filter(p => p.status === 'draft').map(push => (
                          <option key={push.id} value={push.id}>{push.title}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">Dispatch Timestamp</label>
                      <input
                        type="datetime-local"
                        value={editingCampaign.scheduledAt}
                        onChange={(e) => setEditingCampaign({ ...editingCampaign, scheduledAt: e.target.value })}
                        className="w-full px-4 py-3 bg-luxury-gray-light border-none text-[11px] font-bold focus:ring-1 focus:ring-luxury-gold outline-none uppercase tracking-widest"
                      />
                    </div>
                  </div>

                  {editingCampaign.notificationId && (
                    <div className="p-5 bg-luxury-black text-white rounded shadow-inner">
                      <div className="flex items-center gap-3 mb-4 border-b border-luxury-gray-dark pb-3">
                        <PhoneIcon size={16} className="text-luxury-gold" />
                        <h4 className="text-[10px] font-bold tracking-widest uppercase">Target Payload Preview</h4>
                      </div>
                      <div className="space-y-3">
                        <div>
                          <p className="text-[9px] font-bold text-luxury-gold uppercase tracking-widest mb-1">Title</p>
                          <p className="text-xs font-serif tracking-wide">{getPushTitle(editingCampaign.notificationId)}</p>
                        </div>
                        <div>
                          <p className="text-[9px] font-bold text-luxury-gold uppercase tracking-widest mb-1">Body Preview</p>
                          <p className="text-[10px] text-gray-400 font-medium tracking-wider italic leading-relaxed">
                            {pushNotifications.find(p => p.id === editingCampaign.notificationId)?.message}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="bg-blue-50 border border-blue-100 p-4 flex gap-3 rounded">
                  <Clock className="text-blue-400 shrink-0 mt-0.5" size={16} />
                  <div>
                    <p className="text-[10px] font-bold text-blue-900 uppercase tracking-widest">Automation Note</p>
                    <p className="text-[10px] text-blue-700 leading-relaxed mt-1 italic uppercase tracking-wider">
                      Dispatch will occur precisely at the scheduled timestamp using the system's global cron executor.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-6 border-t border-luxury-border bg-luxury-gray-light/30 flex items-center justify-between shrink-0">
                <button
                  onClick={() => setIsEditorOpen(false)}
                  className="px-6 py-2.5 text-[11px] font-bold tracking-[0.2em] text-gray-400 hover:text-luxury-black uppercase transition-all"
                >
                  Discard Changes
                </button>
                <button
                  onClick={() => {
                    if (!editingCampaign.name || !editingCampaign.notificationId) {
                      alert("Please provide a name and select a target notification.");
                      return;
                    }
                    saveScheduledCampaign(editingCampaign);
                    setIsEditorOpen(false);
                  }}
                  className="px-8 py-2.5 bg-luxury-black text-white text-[11px] font-bold tracking-[0.2em] uppercase hover:bg-luxury-gold hover:text-luxury-black transition-all shadow-xl"
                >
                  Confirm Schedule
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {confirmDeleteId && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !isDeleting && setConfirmDeleteId(null)}
              className="absolute inset-0 bg-luxury-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-white p-8 shadow-2xl text-center"
            >
              <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
                <AlertTriangle size={32} />
              </div>
              <h3 className="text-lg font-serif tracking-widest text-luxury-black uppercase mb-3">Confirm Deletion</h3>
              <p className="text-xs text-gray-500 tracking-wider leading-relaxed mb-8">
                Are you sure you want to delete this scheduled campaign? This action cannot be undone and the automation will be permanently removed.
              </p>
              <div className="flex gap-4">
                <button
                  disabled={isDeleting}
                  onClick={() => setConfirmDeleteId(null)}
                  className="flex-1 px-6 py-3 border border-luxury-border text-[11px] font-bold tracking-[0.2em] uppercase hover:bg-luxury-gray-light transition-all disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  disabled={isDeleting}
                  onClick={handleDelete}
                  className="flex-1 px-6 py-3 bg-red-600 text-white text-[11px] font-bold tracking-[0.2em] uppercase hover:bg-red-700 transition-all shadow-lg flex items-center justify-center gap-2 disabled:bg-red-400"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    "Delete"
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
