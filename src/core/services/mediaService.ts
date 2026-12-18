import { apiFetch } from "./apiClient";
import { MediaLibrary } from "../../types";

export const mediaService = {
  async getMedia(): Promise<MediaLibrary[]> {
    try {
      const res = await apiFetch("/api/media").catch(() => []);
      return Array.isArray(res) ? res : [];
    } catch (err) {
      return [];
    }
  },
  async addMedia(media: Omit<MediaLibrary, 'id'>): Promise<string> {
    try {
      const res = await apiFetch("/api/media", {
        method: "POST",
        body: JSON.stringify(media)
      });
      return res.id || String(Date.now());
    } catch (err: any) {
      throw new Error(err.message || "Failed to save media record");
    }
  },
  async updateMedia(id: string, data: Partial<MediaLibrary>): Promise<void> {
    try {
      await apiFetch(`/api/media/${id}`, {
        method: "PUT",
        body: JSON.stringify(data)
      });
    } catch (err: any) {
      throw new Error(err.message || "Failed to update media record");
    }
  },
  async deleteMedia(id: string): Promise<void> {
    try {
      await apiFetch(`/api/media/${id}`, { method: "DELETE" });
    } catch (err: any) {
      throw new Error(err.message || "Failed to delete media record");
    }
  }
};
