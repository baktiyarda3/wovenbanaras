import { backupAPI } from "./apiClient";
import JSZip from "jszip";

export interface BackupMetadata {
  id: string;
  name: string;
  date: string;
  size: number;
  createdBy: string;
  status: "completed" | "failed" | "processing";
  downloadUrl?: string;
  type: "manual" | "auto";
  contents: string[];
  stats: Record<string, number>;
}

export interface BackupLog {
  id: string;
  operation: "backup" | "restore";
  status: "started" | "completed" | "failed";
  message: string;
  details?: string;
  timestamp: string;
}

export interface BackupSettings {
  autoBackupEnabled: boolean;
  frequency: "daily" | "weekly" | "monthly";
  backupTime: string;
  retentionPeriod: number;
  autoDeleteOldBackups: boolean;
}

export const COLLECTIONS_TO_BACKUP = [
  "products",
  "categories",
  "users",
  "orders",
  "inventory",
  "homepage_banners",
  "homepage_sections",
  "cms_navigation",
  "cms_policies",
  "cms_pages",
  "faqs",
  "blogs",
  "store_configs",
  "shipping_methods",
  "shipping_zones",
  "shipping_rates",
  "pincode_services",
  "coupons",
  "gift_cards",
  "promotions",
  "reviews",
  "media_library",
  "page_seo",
  "product_seo",
  "category_seo",
  "redirect_rules",
];

export const backupService = {
  async createBackup(
    _adminId: string,
    name?: string,
    onProgress?: (percent: number) => void
  ): Promise<string> {
    if (onProgress) onProgress(15);
    const created = await backupAPI.create({
      name: name || `Full Backup - ${new Date().toLocaleString()}`,
      type: name?.startsWith("Auto") ? "AUTO" : "MANUAL",
    });
    if (onProgress) onProgress(100);
    return created?.id || "";
  },

  async restoreBackup(
    backupId: string,
    options: { granular?: string[] } = {},
    _adminId: string,
    onProgress?: (percent: number) => void
  ): Promise<void> {
    if (onProgress) onProgress(20);
    await backupAPI.restore(backupId, options.granular);
    if (onProgress) onProgress(100);
  },

  async downloadBackupBlob(backupId: string): Promise<{ blob: Blob; filename: string }> {
    const payload = await backupAPI.download(backupId);
    const snapshot = payload?.snapshotData || {};
    const zip = new JSZip();
    for (const [col, rows] of Object.entries(snapshot)) {
      if (Array.isArray(rows) && rows.length > 0) {
        zip.file(`${col}.json`, JSON.stringify(rows, null, 2));
      }
    }
    const blob = await zip.generateAsync({
      type: "blob",
      compression: "DEFLATE",
      compressionOptions: { level: 6 },
    });
    const safeName = String(payload?.name || backupId).replace(/[^a-zA-Z0-9_-]/g, "_");
    return { blob, filename: `${safeName}.zip` };
  },

  async importBackup(
    file: File,
    _adminId: string,
    onProgress?: (percent: number) => void
  ): Promise<void> {
    if (onProgress) onProgress(15);
    const snapshotData: Record<string, any[]> = {};

    if (file.name.toLowerCase().endsWith(".json")) {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (parsed?.snapshotData && typeof parsed.snapshotData === "object") {
        Object.assign(snapshotData, parsed.snapshotData);
      } else if (typeof parsed === "object" && parsed !== null) {
        Object.assign(snapshotData, parsed);
      }
    } else {
      const zip = await JSZip.loadAsync(file);
      for (const colName of COLLECTIONS_TO_BACKUP) {
        const zipFile = zip.file(`${colName}.json`);
        if (!zipFile) continue;
        const content = await zipFile.async("string");
        const parsed = JSON.parse(content);
        if (Array.isArray(parsed)) {
          snapshotData[colName] = parsed;
        }
      }
    }

    if (onProgress) onProgress(60);
    await backupAPI.importBackup({ name: file.name, data: snapshotData });
    if (onProgress) onProgress(100);
  },

  exportToCSV(data: any[]): string {
    if (!Array.isArray(data) || data.length === 0) return "";
    const headers = Object.keys(data[0]);
    const csvRows = [
      headers.join(","),
      ...data.map((row) =>
        headers
          .map((header) => {
            const val = row[header];
            const stringVal = val === null || val === undefined
              ? ""
              : typeof val === "object"
                ? JSON.stringify(val)
                : String(val);
            return `"${stringVal.replace(/"/g, '""')}"`;
          })
          .join(",")
      ),
    ];
    return csvRows.join("\n");
  },

  async deleteBackup(backupId: string): Promise<void> {
    await backupAPI.delete(backupId);
  },

  async logOperation(_log: Omit<BackupLog, "id">): Promise<void> {
    // Backup and restore logs are persisted atomically on the server during backup operations.
  },

  async getBackups(): Promise<BackupMetadata[]> {
    const list = await backupAPI.list();
    return Array.isArray(list) ? list : [];
  },

  async getSettings(): Promise<BackupSettings | null> {
    return backupAPI.getSettings();
  },

  async getCollectionData(colName: string): Promise<any[]> {
    const res = await backupAPI.getCollectionData(colName);
    return Array.isArray(res) ? res : [];
  },

  async updateSettings(settings: BackupSettings): Promise<void> {
    await backupAPI.saveSettings(settings);
  },

  async getLogs(type: "backup" | "restore"): Promise<BackupLog[]> {
    const logs = await backupAPI.getLogs();
    const all = Array.isArray(logs) ? logs : [];
    return all.filter((l: BackupLog) => l.operation === type);
  },
};
