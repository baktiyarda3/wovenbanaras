import { wishlistAPI, interactionAPI } from "./apiClient";
import {
  WishlistSettings,
  CompareSettings,
  RecentlyViewedSettings,
  WishlistItem,
  CompareItem,
  RecentlyViewedItem,
} from "../../types";

const DEFAULT_SETTINGS = {
  wishlist: { isEnabled: true, maxItems: 100 },
  compare: { isEnabled: true, maxItems: 4 },
  recentlyViewed: { isEnabled: true, maxItems: 20 },
};

export const interactionService = {
  // --- Settings ---
  async getSettings(): Promise<{
    wishlist: WishlistSettings;
    compare: CompareSettings;
    recentlyViewed: RecentlyViewedSettings;
  }> {
    try {
      const res = await interactionAPI.getSettings();
      if (res) {
        return {
          wishlist: res.wishlist || DEFAULT_SETTINGS.wishlist,
          compare: res.compare || DEFAULT_SETTINGS.compare,
          recentlyViewed: res.recentlyViewed || DEFAULT_SETTINGS.recentlyViewed,
        };
      }
    } catch (e) {
      console.warn("Could not load interaction settings", e);
    }
    return DEFAULT_SETTINGS;
  },

  async updateSettings(settings: {
    wishlist: WishlistSettings;
    compare: CompareSettings;
    recentlyViewed: RecentlyViewedSettings;
  }): Promise<void> {
    await interactionAPI.saveSettings(settings);
  },

  // --- Wishlist ---
  async getWishlist(userId?: string): Promise<WishlistItem[]> {
    if (!userId) {
      const local = localStorage.getItem("wovenbanaras_wishlist");
      return local ? JSON.parse(local) : [];
    }
    try {
      const res = await wishlistAPI.get().catch(() => null);
      if (res && Array.isArray(res.items)) {
        return res.items.map((item: any) => ({
          productId: item.productId,
          addedAt: item.createdAt || new Date().toISOString(),
          userId,
        }));
      }
      return [];
    } catch {
      return [];
    }
  },

  async toggleWishlistItem(productId: string, userId?: string, maxItems: number = 100): Promise<boolean> {
    let current = await this.getWishlist(userId);
    const existing = current.find((item) => item.productId === productId);

    if (existing) {
      if (userId) {
        await wishlistAPI.removeItem(productId);
      } else {
        current = current.filter((item) => item.productId !== productId);
        localStorage.setItem("wovenbanaras_wishlist", JSON.stringify(current));
      }
      return false;
    }

    if (current.length >= maxItems) {
      throw new Error(`Wishlist is full. Maximum ${maxItems} items allowed.`);
    }

    const newItem: WishlistItem = {
      productId,
      addedAt: new Date().toISOString(),
      userId,
    };

    if (userId) {
      await wishlistAPI.addItem(productId);
    } else {
      current.push(newItem);
      localStorage.setItem("wovenbanaras_wishlist", JSON.stringify(current));
    }

    this.logInteractionAnalytics("wishlist", productId);
    return true;
  },

  async clearWishlist(userId?: string): Promise<void> {
    if (userId) {
      await wishlistAPI.clear();
    } else {
      localStorage.removeItem("wovenbanaras_wishlist");
    }
  },

  // --- Compare ---
  async getCompareList(userId?: string): Promise<CompareItem[]> {
    if (!userId) {
      const local = localStorage.getItem("wovenbanaras_compare");
      return local ? JSON.parse(local) : [];
    }
    try {
      const res = await interactionAPI.getCompare();
      return Array.isArray(res) ? res : [];
    } catch {
      return [];
    }
  },

  async toggleCompareItem(productId: string, userId?: string, maxItems: number = 4): Promise<boolean> {
    let current = await this.getCompareList(userId);
    const existing = current.find((item) => item.productId === productId);

    if (existing) {
      if (userId) {
        await interactionAPI.removeCompare(productId);
      } else {
        current = current.filter((item) => item.productId !== productId);
        localStorage.setItem("wovenbanaras_compare", JSON.stringify(current));
      }
      return false;
    }

    if (current.length >= maxItems) {
      throw new Error(`You can only compare up to ${maxItems} products at once.`);
    }

    const newItem: CompareItem = {
      productId,
      addedAt: new Date().toISOString(),
      userId,
    };

    if (userId) {
      await interactionAPI.addCompare(productId);
    } else {
      current.push(newItem);
      localStorage.setItem("wovenbanaras_compare", JSON.stringify(current));
    }

    this.logInteractionAnalytics("compare", productId);
    return true;
  },

  // --- Recently Viewed ---
  async getRecentlyViewed(userId?: string): Promise<RecentlyViewedItem[]> {
    if (!userId) {
      const local = localStorage.getItem("wovenbanaras_recently_viewed");
      return local ? JSON.parse(local) : [];
    }
    try {
      const res = await interactionAPI.getRecentlyViewed();
      return Array.isArray(res) ? res : [];
    } catch {
      return [];
    }
  },

  async addRecentlyViewed(productId: string, userId?: string, maxItems: number = 20): Promise<void> {
    let current = await this.getRecentlyViewed(userId);
    const existing = current.find((item) => item.productId === productId);
    const now = new Date().toISOString();

    if (userId) {
      await interactionAPI.addRecentlyViewed(productId).catch(() => {});
    } else {
      current = current.filter((item) => item.productId !== productId);
      current.unshift({ productId, viewedAt: now, userId });
      if (current.length > maxItems) {
        current = current.slice(0, maxItems);
      }
      localStorage.setItem("wovenbanaras_recently_viewed", JSON.stringify(current));
    }

    if (!existing) {
      this.logInteractionAnalytics("view", productId);
    }
  },

  async clearRecentlyViewed(userId?: string): Promise<void> {
    if (userId) {
      await interactionAPI.clearRecentlyViewed();
    } else {
      localStorage.removeItem("wovenbanaras_recently_viewed");
    }
  },

  // Sync guest session items into MySQL on login
  async syncGuestData(_userId: string): Promise<void> {
    try {
      const localWish = localStorage.getItem("wovenbanaras_wishlist");
      if (localWish) {
        const parsed: WishlistItem[] = JSON.parse(localWish);
        for (const item of parsed) {
          await wishlistAPI.addItem(item.productId).catch(() => {});
        }
        localStorage.removeItem("wovenbanaras_wishlist");
      }

      const localCompare = localStorage.getItem("wovenbanaras_compare");
      if (localCompare) {
        const parsed: CompareItem[] = JSON.parse(localCompare);
        if (parsed.length > 0) {
          await interactionAPI.syncCompare(parsed.map((p) => p.productId)).catch(() => {});
        }
        localStorage.removeItem("wovenbanaras_compare");
      }

      const localRecent = localStorage.getItem("wovenbanaras_recently_viewed");
      if (localRecent) {
        const parsed: RecentlyViewedItem[] = JSON.parse(localRecent);
        if (parsed.length > 0) {
          await interactionAPI.syncRecentlyViewed(parsed).catch(() => {});
        }
        localStorage.removeItem("wovenbanaras_recently_viewed");
      }
    } catch {
      // ignore sync error
    }
  },

  // Analytics
  async logInteractionAnalytics(type: "wishlist" | "compare" | "view", productId: string) {
    try {
      await interactionAPI.trackAnalytics(type, productId).catch(() => {});
    } catch {
      // ignore non-critical telemetry
    }
  },
};
