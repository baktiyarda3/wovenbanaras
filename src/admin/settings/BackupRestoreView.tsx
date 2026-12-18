import React, { useState, useEffect } from "react";
import { 
  Database, 
  Download, 
  RefreshCcw, 
  Trash2, 
  Clock, 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle, 
  Loader2, 
  Plus, 
  Settings,
  History,
  FileJson,
  Archive,
  BarChart,
  HardDrive,
  Calendar,
  MoreVertical,
  Play,
  Save,
  Check,
  X
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import JSZip from "jszip";
import { backupService, BackupMetadata, BackupLog, BackupSettings, COLLECTIONS_TO_BACKUP } from "../../core/services/backupService";
import { useApp } from "../../core/providers/AppContext";

export const AdminBackupRestoreView: React.FC = () => {
  const { user, addNotification } = useApp();
  const [backups, setBackups] = useState<BackupMetadata[]>([]);
  const [backupLogs, setBackupLogs] = useState<BackupLog[]>([]);
  const [restoreLogs, setRestoreLogs] = useState<BackupLog[]>([]);
  const [settings, setSettings] = useState<BackupSettings>({
    autoBackupEnabled: false,
    frequency: 'daily',
    backupTime: '00:00',
    retentionPeriod: 30,
    autoDeleteOldBackups: true
  });

  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [restoring, setRestoring] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [currentExportCol, setCurrentExportCol] = useState("");
  
  const [activeTab, setActiveTab] = useState<'backups' | 'settings' | 'logs' | 'export'>('backups');
  const [backupProgress, setBackupProgress] = useState(0);
  
  // Granular Restore State
  const [showRestoreModal, setShowRestoreModal] = useState<BackupMetadata | null>(null);
  const [granularSelection, setGranularSelection] = useState<string[]>([]);

  // Stats
  const [stats, setStats] = useState({
    lastBackupDate: '-',
    totalBackups: 0,
    totalSize: 0,
    status: 'Ready'
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [backupsData, bLogs, rLogs, settingsData] = await Promise.all([
        backupService.getBackups(),
        backupService.getLogs('backup'),
        backupService.getLogs('restore'),
        backupService.getSettings()
      ]);

      setBackups(backupsData);
      setBackupLogs(bLogs);
      setRestoreLogs(rLogs);
      if (settingsData) setSettings(settingsData);

      // Calculate stats
      if (backupsData.length > 0) {
        const completed = backupsData.filter(b => b.status === 'completed');
        const totalSize = completed.reduce((acc, b) => acc + (b.size || 0), 0);
        setStats({
          lastBackupDate: completed[0]?.date ? new Date(completed[0].date).toLocaleString() : '-',
          totalBackups: backupsData.length,
          totalSize,
          status: backupsData[0]?.status === 'processing' ? 'Processing' : 'Ready'
        });
      }
    } catch (error) {
      console.error("Failed to load backup data:", error);
      addNotification("Error", "Failed to load backup data", "system");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBackup = async () => {
    if (!user) return;
    setCreating(true);
    setBackupProgress(0);

    try {
      await backupService.createBackup(user.uid, undefined, (percent) => {
        setBackupProgress(percent);
      });
      addNotification("Success", "Backup created successfully", "system");
      setTimeout(() => {
        setCreating(false);
        setBackupProgress(0);
        loadData();
      }, 1000);
    } catch (error) {
      console.error("Backup failed:", error);
      addNotification("Error", "Backup operation failed", "system");
      setCreating(false);
      setBackupProgress(0);
    }
  };

  const handleRestore = async (backup: BackupMetadata) => {
    if (!user) return;
    if (!confirm(`Are you sure you want to restore the store data from backup "${backup.name}"? This will overwrite existing data. A rollback snapshot will be created automatically.`)) {
      return;
    }

    setRestoring(backup.id);
    setBackupProgress(0);
    try {
      await backupService.restoreBackup(backup.id, {}, user.uid, (percent) => {
        setBackupProgress(percent);
      });
      addNotification("Success", "Store data restored successfully", "system");
      loadData();
    } catch (error) {
      console.error("Restore failed:", error);
      addNotification("Error", "Restore operation failed", "system");
    } finally {
      setRestoring(null);
      setBackupProgress(0);
    }
  };

  const handleDelete = async (backupId: string) => {
    if (!confirm("Are you sure you want to permanently delete this backup?")) return;
    setDeleting(backupId);
    try {
      await backupService.deleteBackup(backupId);
      addNotification("Success", "Backup deleted successfully", "system");
      loadData();
    } catch (error) {
      console.error("Delete failed:", error);
      addNotification("Error", "Failed to delete backup", "system");
    } finally {
      setDeleting(null);
    }
  };

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    try {
      await backupService.updateSettings(settings);
      addNotification("Success", "Backup settings updated", "system");
    } catch (error) {
      console.error("Settings update failed:", error);
      addNotification("Error", "Failed to update backup settings", "system");
    } finally {
      setSavingSettings(false);
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getNextBackupDate = () => {
    if (!settings.autoBackupEnabled) return 'Disabled';
    const now = new Date();
    const [hours, minutes] = (settings.backupTime || '00:00').split(':').map(Number);
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes);
    
    if (next <= now) {
      if (settings.frequency === 'daily') next.setDate(next.getDate() + 1);
      else if (settings.frequency === 'weekly') next.setDate(next.getDate() + 7);
      else if (settings.frequency === 'monthly') next.setMonth(next.getMonth() + 1);
    }
    return next.toLocaleString();
  };

  const handleGranularRestore = async () => {
    if (!showRestoreModal || !user) return;
    setRestoring(showRestoreModal.id);
    setBackupProgress(0);
    try {
      await backupService.restoreBackup(showRestoreModal.id, { 
        granular: granularSelection.length > 0 ? granularSelection : undefined 
      }, user.uid, (percent) => {
        setBackupProgress(percent);
      });
      addNotification("Success", "Restoration completed successfully", "system");
      setShowRestoreModal(null);
      loadData();
    } catch (error) {
      console.error("Restore failed:", error);
      addNotification("Error", "Restore operation failed", "system");
    } finally {
      setRestoring(null);
      setBackupProgress(0);
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    if (!confirm(`Are you sure you want to import data from "${file.name}"? This will overwrite existing store data. A rollback snapshot will be created automatically.`)) {
      e.target.value = '';
      return;
    }

    setImporting(true);
    setBackupProgress(0);
    try {
      await backupService.importBackup(file, user.uid, (percent) => {
        setBackupProgress(percent);
      });
      addNotification("Success", "Data imported successfully", "system");
      loadData();
    } catch (error) {
      console.error("Import failed:", error);
      addNotification("Error", "Import failed. Please check file format.", "system");
    } finally {
      setImporting(false);
      setBackupProgress(0);
      e.target.value = '';
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-luxury-gray-light h-full">
        <Loader2 className="w-8 h-8 animate-spin text-luxury-gold" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-luxury-gray-light overflow-hidden">
      {/* Header Bar */}
      <div className="border-b border-gray-200 bg-white px-4 md:px-8 py-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm z-10">
        <div>
          <h1 className="text-lg md:text-xl font-serif text-luxury-black tracking-widest flex items-center gap-2 uppercase">
            <Database size={20} className="text-luxury-gold" />
            Backup & Restore
          </h1>
          <p className="text-[10px] md:text-[11px] text-gray-500 font-sans uppercase tracking-[0.15em] mt-1">
            Secure store data with automated cloud backups
          </p>
        </div>

        <button
          onClick={handleCreateBackup}
          disabled={creating}
          className="flex items-center justify-center gap-2 px-4 md:px-6 py-2.5 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black text-[10px] md:text-xs uppercase tracking-widest transition-all duration-300 shadow-md font-sans font-medium disabled:opacity-50 cursor-pointer w-full md:w-auto"
        >
          {creating ? (
            <>
              <Loader2 size={14} className="animate-spin" />
              Processing... {backupProgress}%
            </>
          ) : (
            <>
              <Plus size={14} />
              Manual Backup
            </>
          )}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 md:space-y-8">
        {/* Stats Dashboard */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4">
          <div className="bg-white p-4 md:p-5 border border-gray-200 shadow-sm col-span-2 md:col-span-1">
            <div className="flex items-center justify-between mb-2">
              <Clock size={16} className="text-luxury-gold" />
              <span className="text-[9px] md:text-[10px] text-gray-400 uppercase tracking-widest">Last Backup</span>
            </div>
            <p className="text-xs md:text-sm font-bold text-luxury-black">{stats.lastBackupDate}</p>
          </div>
          <div className="bg-white p-4 md:p-5 border border-gray-200 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <Calendar size={16} className="text-luxury-gold" />
              <span className="text-[9px] md:text-[10px] text-gray-400 uppercase tracking-widest">Next</span>
            </div>
            <p className="text-xs md:text-sm font-bold text-luxury-black">{getNextBackupDate().split(',')[0]}</p>
          </div>
          <div className="bg-white p-4 md:p-5 border border-gray-200 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <Archive size={16} className="text-luxury-gold" />
              <span className="text-[9px] md:text-[10px] text-gray-400 uppercase tracking-widest">Total</span>
            </div>
            <p className="text-xs md:text-sm font-bold text-luxury-black">{stats.totalBackups}</p>
          </div>
          <div className="bg-white p-4 md:p-5 border border-gray-200 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <HardDrive size={16} className="text-luxury-gold" />
              <span className="text-[9px] md:text-[10px] text-gray-400 uppercase tracking-widest">Size</span>
            </div>
            <p className="text-xs md:text-sm font-bold text-luxury-black">{formatSize(stats.totalSize)}</p>
          </div>
          <div className="bg-white p-4 md:p-5 border border-gray-200 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <ShieldCheck size={16} className="text-luxury-gold" />
              <span className="text-[9px] md:text-[10px] text-gray-400 uppercase tracking-widest">Status</span>
            </div>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${stats.status === 'Ready' ? 'bg-green-500' : 'bg-yellow-500 animate-pulse'}`} />
              <p className="text-xs md:text-sm font-bold text-luxury-black">{stats.status}</p>
            </div>
          </div>
        </div>

        {/* Main Content Sections */}
        <div className="bg-white border border-gray-200 shadow-sm">
          {/* Tabs */}
          <div className="flex border-b border-gray-200 overflow-x-auto scrollbar-hide">
            <button
              onClick={() => setActiveTab('backups')}
              className={`px-4 md:px-8 py-3 md:py-4 text-[10px] md:text-xs uppercase tracking-widest font-bold transition-all whitespace-nowrap ${
                activeTab === 'backups' ? 'border-b-2 border-luxury-gold text-luxury-black' : 'text-gray-400 hover:text-luxury-black'
              }`}
            >
              Backups
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`px-4 md:px-8 py-3 md:py-4 text-[10px] md:text-xs uppercase tracking-widest font-bold transition-all whitespace-nowrap ${
                activeTab === 'settings' ? 'border-b-2 border-luxury-gold text-luxury-black' : 'text-gray-400 hover:text-luxury-black'
              }`}
            >
              Schedule
            </button>
            <button
              onClick={() => setActiveTab('logs')}
              className={`px-4 md:px-8 py-3 md:py-4 text-[10px] md:text-xs uppercase tracking-widest font-bold transition-all whitespace-nowrap ${
                activeTab === 'logs' ? 'border-b-2 border-luxury-gold text-luxury-black' : 'text-gray-400 hover:text-luxury-black'
              }`}
            >
              Logs
            </button>
            <button
              onClick={() => setActiveTab('export')}
              className={`px-4 md:px-8 py-3 md:py-4 text-[10px] md:text-xs uppercase tracking-widest font-bold transition-all whitespace-nowrap ${
                activeTab === 'export' ? 'border-b-2 border-luxury-gold text-luxury-black' : 'text-gray-400 hover:text-luxury-black'
              }`}
            >
              Export
            </button>
          </div>

          <div className="p-4 md:p-6">
            {activeTab === 'backups' && (
              <div className="space-y-4">
                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-gray-100">
                        <th className="py-4 text-[10px] uppercase tracking-widest text-gray-400 font-bold">Backup Name</th>
                        <th className="py-4 text-[10px] uppercase tracking-widest text-gray-400 font-bold">Date & Time</th>
                        <th className="py-4 text-[10px] uppercase tracking-widest text-gray-400 font-bold">Size</th>
                        <th className="py-4 text-[10px] uppercase tracking-widest text-gray-400 font-bold">Type</th>
                        <th className="py-4 text-[10px] uppercase tracking-widest text-gray-400 font-bold">Status</th>
                        <th className="py-4 text-[10px] uppercase tracking-widest text-gray-400 font-bold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {backups.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-12 text-center text-gray-400 text-xs italic">
                            No backups available yet. Create your first backup now.
                          </td>
                        </tr>
                      ) : (
                        backups.map((backup) => (
                          <tr key={backup.id} className="group hover:bg-gray-50/50 transition-colors">
                            <td className="py-4">
                              <div className="flex items-center gap-3">
                                <FileJson size={18} className="text-gray-400" />
                                <span className="text-xs font-bold text-luxury-black uppercase tracking-wider">{backup.name}</span>
                              </div>
                            </td>
                            <td className="py-4 text-xs text-gray-500">{new Date(backup.date).toLocaleString()}</td>
                            <td className="py-4 text-xs text-gray-500">{formatSize(backup.size)}</td>
                            <td className="py-4">
                              <span className={`px-2 py-1 text-[9px] font-bold uppercase tracking-widest rounded ${
                                backup.type === 'manual' ? 'bg-blue-50 text-blue-600' : 'bg-purple-50 text-purple-600'
                              }`}>
                                {backup.type}
                              </span>
                            </td>
                            <td className="py-4">
                              <div className="flex items-center gap-1.5">
                                <div className={`w-1.5 h-1.5 rounded-full ${
                                  backup.status === 'completed' ? 'bg-green-500' : 
                                  backup.status === 'failed' ? 'bg-red-500' : 'bg-yellow-500'
                                }`} />
                                <span className="text-[10px] font-bold uppercase tracking-widest">{backup.status}</span>
                              </div>
                            </td>
                            <td className="py-4 text-right">
                              <div className="flex items-center justify-end gap-1 md:gap-2">
                                <button 
                                  onClick={() => {
                                    if (backup.downloadUrl) {
                                      window.open(backup.downloadUrl, '_blank');
                                    } else {
                                      addNotification("Error", "Download URL not available", "system");
                                    }
                                  }}
                                  className="p-2 hover:bg-gray-200 text-gray-400 hover:text-luxury-black transition-colors rounded"
                                  title="Download"
                                >
                                  <Download size={14} />
                                </button>
                                <button
                                  onClick={() => {
                                    setShowRestoreModal(backup);
                                    setGranularSelection([]);
                                  }}
                                  disabled={!!restoring || backup.status !== 'completed'}
                                  className="p-2 hover:bg-gray-200 text-gray-400 hover:text-green-600 transition-colors rounded disabled:opacity-30"
                                  title="Restore"
                                >
                                  {restoring === backup.id ? <Loader2 size={14} className="animate-spin" /> : <RefreshCcw size={14} />}
                                </button>
                                <button
                                  onClick={() => handleDelete(backup.id)}
                                  disabled={!!deleting}
                                  className="p-2 hover:bg-gray-200 text-gray-400 hover:text-red-600 transition-colors rounded disabled:opacity-30"
                                  title="Delete"
                                >
                                  {deleting === backup.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="md:hidden space-y-4">
                  {backups.length === 0 ? (
                    <div className="py-12 text-center text-gray-400 text-xs italic bg-gray-50 border border-dashed border-gray-200 rounded">
                      No backups available yet.
                    </div>
                  ) : (
                    backups.map((backup) => (
                      <div key={backup.id} className="bg-white border border-gray-100 p-4 shadow-sm space-y-3 rounded">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <FileJson size={16} className="text-luxury-gold shrink-0" />
                            <span className="text-[11px] font-bold text-luxury-black uppercase tracking-wider truncate">{backup.name}</span>
                          </div>
                          <span className={`px-2 py-0.5 text-[8px] font-bold uppercase tracking-widest rounded shrink-0 ${
                            backup.type === 'manual' ? 'bg-blue-50 text-blue-600' : 'bg-purple-50 text-purple-600'
                          }`}>
                            {backup.type}
                          </span>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-2 text-[10px] py-1">
                          <div className="text-gray-400 uppercase tracking-tighter">Date: <span className="text-gray-600 ml-1">{new Date(backup.date).toLocaleDateString()}</span></div>
                          <div className="text-gray-400 uppercase tracking-tighter">Size: <span className="text-gray-600 ml-1">{formatSize(backup.size)}</span></div>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-gray-50 gap-2">
                          <div className="flex items-center gap-1.5 shrink-0">
                            <div className={`w-1.5 h-1.5 rounded-full ${
                              backup.status === 'completed' ? 'bg-green-500' : 
                              backup.status === 'failed' ? 'bg-red-500' : 'bg-yellow-500 animate-pulse'
                            }`} />
                            <span className="text-[9px] font-bold uppercase tracking-widest text-gray-600">{backup.status}</span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button 
                              onClick={() => {
                                if (backup.downloadUrl) {
                                  window.open(backup.downloadUrl, '_blank');
                                } else {
                                  addNotification("Error", "Download URL not available", "system");
                                }
                              }}
                              className="p-2.5 bg-gray-50 text-gray-400 active:text-luxury-black active:bg-gray-100 rounded border border-gray-100 transition-colors"
                              title="Download"
                            >
                              <Download size={14} />
                            </button>
                            <button
                              onClick={() => { setShowRestoreModal(backup); setGranularSelection([]); }}
                              disabled={!!restoring || backup.status !== 'completed'}
                              className="p-2.5 bg-gray-50 text-gray-400 active:text-green-600 active:bg-gray-100 rounded border border-gray-100 disabled:opacity-30 transition-colors"
                              title="Restore"
                            >
                              <RefreshCcw size={14} />
                            </button>
                            <button
                              onClick={() => handleDelete(backup.id)}
                              disabled={!!deleting}
                              className="p-2.5 bg-gray-50 text-gray-400 active:text-red-600 active:bg-gray-100 rounded border border-gray-100 disabled:opacity-30 transition-colors"
                              title="Delete"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {activeTab === 'settings' && (
              <div className="max-w-2xl space-y-8">
                <div className="flex items-center justify-between p-6 bg-luxury-gray-light border border-gray-200">
                  <div>
                    <h3 className="text-sm font-bold text-luxury-black uppercase tracking-wider">Enable Automated Backups</h3>
                    <p className="text-[11px] text-gray-500 mt-1">Automatically create store backups on a regular schedule</p>
                  </div>
                  <button
                    onClick={() => setSettings({ ...settings, autoBackupEnabled: !settings.autoBackupEnabled })}
                    className={`w-12 h-6 rounded-full transition-all duration-300 relative ${
                      settings.autoBackupEnabled ? 'bg-luxury-gold' : 'bg-gray-300'
                    }`}
                  >
                    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all duration-300 ${
                      settings.autoBackupEnabled ? 'right-1' : 'left-1'
                    }`} />
                  </button>
                </div>

                <div className={`space-y-6 transition-opacity duration-300 ${settings.autoBackupEnabled ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Frequency</label>
                      <select
                        value={settings.frequency}
                        onChange={(e) => setSettings({ ...settings, frequency: e.target.value as any })}
                        className="w-full bg-white border border-gray-200 p-3 text-xs uppercase tracking-wider outline-none focus:border-luxury-gold"
                      >
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Backup Time</label>
                      <input
                        type="time"
                        value={settings.backupTime}
                        onChange={(e) => setSettings({ ...settings, backupTime: e.target.value })}
                        className="w-full bg-white border border-gray-200 p-3 text-xs outline-none focus:border-luxury-gold"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Retention Period (Days)</label>
                    <div className="flex items-center gap-4">
                      <input
                        type="range"
                        min="7"
                        max="365"
                        value={settings.retentionPeriod}
                        onChange={(e) => setSettings({ ...settings, retentionPeriod: parseInt(e.target.value) })}
                        className="flex-1 accent-luxury-gold"
                      />
                      <span className="text-xs font-bold w-12">{settings.retentionPeriod} Days</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="autoDelete"
                      checked={settings.autoDeleteOldBackups}
                      onChange={(e) => setSettings({ ...settings, autoDeleteOldBackups: e.target.checked })}
                      className="accent-luxury-gold"
                    />
                    <label htmlFor="autoDelete" className="text-[11px] text-gray-600 font-bold uppercase tracking-widest cursor-pointer">
                      Automatically delete backups older than the retention period
                    </label>
                  </div>
                </div>

                <div className="pt-4">
                  <button
                    onClick={handleSaveSettings}
                    disabled={savingSettings}
                    className="px-8 py-3 bg-luxury-black text-white hover:bg-luxury-gold hover:text-luxury-black text-[10px] font-bold uppercase tracking-widest transition-all shadow-lg flex items-center gap-2 disabled:opacity-50"
                  >
                    {savingSettings ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
                    Save Schedule Settings
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'export' && (
              <div className="space-y-6 md:space-y-8 max-w-4xl">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                  {/* Export Section */}
                  <div className="p-4 md:p-8 border border-gray-100 bg-luxury-gray-light rounded space-y-4 md:space-y-6">
                    <div className="flex items-center gap-3 mb-2">
                      <Download className="text-luxury-gold" size={20} />
                      <h3 className="text-xs md:text-sm font-bold text-luxury-black uppercase tracking-widest">Export Data</h3>
                    </div>
                    <p className="text-[10px] md:text-[11px] text-gray-500 leading-relaxed">
                      Download current live store data in various formats for manual backup.
                    </p>
                    
                    <div className="grid grid-cols-1 gap-2 md:gap-3 pt-2">
                      <button 
                        onClick={async () => {
                          if (exporting) return;
                          setExporting(true);
                          setExportProgress(0);
                          try {
                            addNotification("Export", "Preparing JSON export...", "system");
                            const zip = new JSZip();
                            for (let i = 0; i < COLLECTIONS_TO_BACKUP.length; i++) {
                              const col = COLLECTIONS_TO_BACKUP[i];
                              setCurrentExportCol(col);
                              const data = await backupService.getCollectionData(col);
                              if (data.length > 0) {
                                zip.file(`${col}.json`, JSON.stringify(data, null, 2));
                              }
                              setExportProgress(Math.round(((i + 1) / COLLECTIONS_TO_BACKUP.length) * 100));
                            }
                            const content = await zip.generateAsync({ type: "blob" });
                            const url = URL.createObjectURL(content);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `wovenbanaras_store_full_export_${new Date().toISOString().split('T')[0]}.zip`;
                            a.click();
                            addNotification("Success", "Full JSON Export downloaded", "system");
                          } catch (error) {
                            console.error("Export failed:", error);
                            addNotification("Error", "Failed to generate export", "system");
                          } finally {
                            setExporting(false);
                            setExportProgress(0);
                            setCurrentExportCol("");
                          }
                        }}
                        disabled={exporting}
                        className="flex items-center justify-between p-3 md:p-4 bg-white border border-gray-200 hover:border-luxury-gold transition-all group disabled:opacity-50 cursor-pointer w-full"
                      >
                        <div className="flex items-center gap-3">
                          {exporting ? (
                            <Loader2 size={16} className="animate-spin text-luxury-gold" />
                          ) : (
                            <FileJson size={16} className="text-gray-400 group-hover:text-luxury-gold" />
                          )}
                          <span className="text-[9px] md:text-[10px] font-bold uppercase tracking-widest text-left">
                            {exporting ? `Exporting (${exportProgress}% - ${currentExportCol})` : "Full Store (ZIP)"}
                          </span>
                        </div>
                        <Download size={12} className="text-gray-300 group-hover:text-luxury-gold" />
                      </button>

                      <button 
                        onClick={async () => {
                          try {
                            addNotification("Export", "Preparing CSV export...", "system");
                            const data = await backupService.getCollectionData('products');
                            const csv = backupService.exportToCSV(data);
                            const blob = new Blob([csv], { type: 'text/csv' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `wovenbanaras_products_export_${new Date().toISOString().split('T')[0]}.csv`;
                            a.click();
                            addNotification("Success", "Products CSV exported", "system");
                          } catch (error) {
                            addNotification("Error", "Failed to export CSV", "system");
                          }
                        }}
                        className="flex items-center justify-between p-3 md:p-4 bg-white border border-gray-200 hover:border-luxury-gold transition-all group"
                      >
                        <div className="flex items-center gap-3">
                          <BarChart size={16} className="text-gray-400 group-hover:text-luxury-gold" />
                          <span className="text-[9px] md:text-[10px] font-bold uppercase tracking-widest">Products (CSV)</span>
                        </div>
                        <Download size={12} className="text-gray-300 group-hover:text-luxury-gold" />
                      </button>

                      <button 
                         onClick={async () => {
                          try {
                            addNotification("Export", "Preparing CSV export...", "system");
                            const data = await backupService.getCollectionData('orders');
                            const csv = backupService.exportToCSV(data);
                            const blob = new Blob([csv], { type: 'text/csv' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `wovenbanaras_orders_export_${new Date().toISOString().split('T')[0]}.csv`;
                            a.click();
                            addNotification("Success", "Orders CSV exported", "system");
                          } catch (error) {
                            addNotification("Error", "Failed to export CSV", "system");
                          }
                        }}
                        className="flex items-center justify-between p-3 md:p-4 bg-white border border-gray-200 hover:border-luxury-gold transition-all group"
                      >
                        <div className="flex items-center gap-3">
                          <History size={16} className="text-gray-400 group-hover:text-luxury-gold" />
                          <span className="text-[9px] md:text-[10px] font-bold uppercase tracking-widest">Orders (CSV)</span>
                        </div>
                        <Download size={12} className="text-gray-300 group-hover:text-luxury-gold" />
                      </button>
                    </div>
                  </div>

                  {/* Import Section */}
                  <div className="p-4 md:p-8 border border-gray-100 bg-luxury-gray-light rounded space-y-4 md:space-y-6">
                    <div className="flex items-center gap-3 mb-2">
                      <Plus className="text-luxury-gold" size={20} />
                      <h3 className="text-xs md:text-sm font-bold text-luxury-black uppercase tracking-widest">Import Store Data</h3>
                    </div>
                    <p className="text-[10px] md:text-[11px] text-gray-500 leading-relaxed">
                      Upload ZIP or JSON to bulk update your store data.
                    </p>
                    
                    <label className="border-2 border-dashed border-gray-200 bg-white p-6 md:p-12 flex flex-col items-center justify-center gap-3 md:gap-4 group hover:border-luxury-gold transition-all cursor-pointer relative overflow-hidden">
                      {importing ? (
                        <div className="flex flex-col items-center gap-2">
                          <Loader2 size={32} className="animate-spin text-luxury-gold" />
                          <p className="text-[9px] md:text-[10px] font-bold uppercase tracking-widest text-luxury-black">Importing...</p>
                        </div>
                      ) : (
                        <>
                          <Archive size={24} className="md:size-32 text-gray-300 group-hover:text-luxury-gold transition-colors" />
                          <div className="text-center">
                            <p className="text-[9px] md:text-[10px] font-bold uppercase tracking-widest text-luxury-black">Upload or Drag & Drop</p>
                            <p className="text-[8px] md:text-[9px] text-gray-400 mt-1 uppercase">ZIP/JSON (Max 50MB)</p>
                          </div>
                        </>
                      )}
                      <input 
                        type="file" 
                        className="hidden" 
                        accept=".zip,.json" 
                        onChange={handleImport}
                        disabled={importing}
                      />
                    </label>

                    <div className="bg-blue-50 border-l-4 border-blue-400 p-3 md:p-4">
                      <div className="flex items-start gap-2 md:gap-3">
                        <ShieldCheck size={14} className="text-blue-600 mt-0.5" />
                        <p className="text-[8px] md:text-[9px] text-blue-700 leading-relaxed uppercase tracking-wider font-medium">
                          Imports are validated before being committed.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            {activeTab === 'logs' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-luxury-black uppercase tracking-widest flex items-center gap-2 border-b border-gray-100 pb-3">
                    <Archive size={14} className="text-luxury-gold" />
                    Backup Activity
                  </h3>
                  <div className="h-[400px] overflow-y-auto pr-2 space-y-3 scrollbar-thin">
                    {backupLogs.length === 0 ? (
                      <p className="text-[10px] text-gray-400 italic">No backup activity logs found.</p>
                    ) : (
                      backupLogs.map((log) => (
                        <div key={log.id} className={`p-4 border-l-4 rounded-r bg-gray-50/50 ${
                          log.status === 'completed' ? 'border-green-500' : 
                          log.status === 'failed' ? 'border-red-500' : 'border-blue-500'
                        }`}>
                          <div className="flex justify-between items-start mb-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider">{log.status}</span>
                            <span className="text-[9px] text-gray-400 font-mono">
                              {log.timestamp?.toDate ? log.timestamp.toDate().toLocaleString() : 'Just now'}
                            </span>
                          </div>
                          <p className="text-[11px] text-luxury-black font-medium">{log.message}</p>
                          {log.details && <p className="text-[10px] text-gray-500 mt-1 font-mono">{log.details}</p>}
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-luxury-black uppercase tracking-widest flex items-center gap-2 border-b border-gray-100 pb-3">
                    <RefreshCcw size={14} className="text-luxury-gold" />
                    Restore Activity
                  </h3>
                  <div className="h-[400px] overflow-y-auto pr-2 space-y-3 scrollbar-thin">
                    {restoreLogs.length === 0 ? (
                      <p className="text-[10px] text-gray-400 italic">No restore activity logs found.</p>
                    ) : (
                      restoreLogs.map((log) => (
                        <div key={log.id} className={`p-4 border-l-4 rounded-r bg-gray-50/50 ${
                          log.status === 'completed' ? 'border-green-500' : 
                          log.status === 'failed' ? 'border-red-500' : 'border-blue-500'
                        }`}>
                          <div className="flex justify-between items-start mb-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider">{log.status}</span>
                            <span className="text-[9px] text-gray-400 font-mono">
                              {log.timestamp?.toDate ? log.timestamp.toDate().toLocaleString() : 'Just now'}
                            </span>
                          </div>
                          <p className="text-[11px] text-luxury-black font-medium">{log.message}</p>
                          {log.details && <p className="text-[10px] text-gray-500 mt-1 font-mono">{log.details}</p>}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Granular Restore Modal */}
      <AnimatePresence>
        {showRestoreModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white w-full max-w-2xl border border-gray-200 shadow-2xl overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-luxury-gray-light">
                <h3 className="text-xs font-bold text-luxury-black uppercase tracking-widest flex items-center gap-2">
                  <RefreshCcw size={14} className="text-luxury-gold" />
                  Restore Options: {showRestoreModal.name}
                </h3>
                <button onClick={() => setShowRestoreModal(null)} className="text-gray-400 hover:text-luxury-black transition-colors">
                  <X size={18} />
                </button>
              </div>

              <div className="p-8">
                <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6">
                  <div className="flex items-start gap-3">
                    <AlertTriangle size={16} className="text-yellow-600 mt-0.5" />
                    <div>
                      <p className="text-[11px] font-bold text-yellow-800 uppercase tracking-widest">Caution: Overwrite Warning</p>
                      <p className="text-[10px] text-yellow-700 mt-1">Restoring will replace existing data in the selected collections. This action cannot be undone.</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Select Collections to Restore</p>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-h-[250px] overflow-y-auto p-1 scrollbar-thin">
                    {showRestoreModal.contents.map(col => (
                      <button
                        key={col}
                        onClick={() => {
                          if (granularSelection.includes(col)) {
                            setGranularSelection(granularSelection.filter(s => s !== col));
                          } else {
                            setGranularSelection([...granularSelection, col]);
                          }
                        }}
                        className={`p-3 text-[10px] uppercase tracking-wider font-medium border transition-all text-left flex items-center justify-between ${
                          granularSelection.includes(col) 
                            ? 'bg-luxury-gold/10 border-luxury-gold text-luxury-black' 
                            : 'bg-white border-gray-200 text-gray-500 hover:border-gray-400'
                        }`}
                      >
                        {col.replace(/_/g, ' ')}
                        {granularSelection.includes(col) && <Check size={10} />}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center justify-between mt-4">
                    <button 
                      onClick={() => setGranularSelection([])}
                      className="text-[9px] uppercase tracking-widest font-bold text-gray-400 hover:text-luxury-black transition-colors"
                    >
                      Clear Selection
                    </button>
                    <button 
                      onClick={() => setGranularSelection([...showRestoreModal.contents])}
                      className="text-[9px] uppercase tracking-widest font-bold text-luxury-gold hover:text-luxury-black transition-colors"
                    >
                      Select All
                    </button>
                  </div>
                </div>
              </div>

              <div className="px-8 py-6 bg-gray-50 flex items-center justify-end gap-4 border-t border-gray-100">
                <button
                  onClick={() => setShowRestoreModal(null)}
                  className="px-6 py-2.5 text-[10px] font-bold uppercase tracking-widest text-gray-500 hover:text-luxury-black transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleGranularRestore}
                  disabled={!!restoring}
                  className="px-8 py-2.5 bg-luxury-black text-white hover:bg-luxury-gold hover:text-luxury-black text-[10px] font-bold uppercase tracking-widest transition-all shadow-lg flex items-center gap-2 disabled:opacity-50"
                >
                  {restoring ? <Loader2 size={12} className="animate-spin" /> : <Play size={12} />}
                  {granularSelection.length === 0 ? "Restore Entire Store" : `Restore ${granularSelection.length} Collections`}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
