import { searchAPI } from "./apiClient";
import { SearchSettings, TrendingSearch, PopularSearch, Synonym } from "../../types";

export const searchService = {
  async getSettings(): Promise<SearchSettings> {
    try {
      const res = await searchAPI.getSettings();
      return (
        res || {
          isEnabled: true,
          autocompleteEnabled: true,
          maxResults: 100,
          analyticsEnabled: true,
        }
      );
    } catch {
      return {
        isEnabled: true,
        autocompleteEnabled: true,
        maxResults: 100,
        analyticsEnabled: true,
      };
    }
  },

  async updateSettings(settings: SearchSettings): Promise<void> {
    await searchAPI.saveSettings(settings);
  },

  async getRecentSearches(userId?: string): Promise<string[]> {
    if (!userId) {
      const local = localStorage.getItem("wovenbanaras_recent_searches");
      return local ? JSON.parse(local) : [];
    }
    try {
      const res = await searchAPI.getHistory();
      return Array.isArray(res) ? res : [];
    } catch {
      return [];
    }
  },

  async addSearchHistory(keyword: string, userId?: string): Promise<void> {
    if (!keyword.trim()) return;
    const lowerKeyword = keyword.trim().toLowerCase();

    if (userId) {
      await searchAPI.addHistory(lowerKeyword).catch(() => {});
    } else {
      const local = localStorage.getItem("wovenbanaras_recent_searches");
      let searches: string[] = local ? JSON.parse(local) : [];
      searches = [lowerKeyword, ...searches.filter((s) => s !== lowerKeyword)].slice(0, 5);
      localStorage.setItem("wovenbanaras_recent_searches", JSON.stringify(searches));
    }

    try {
      await this.logSearchAnalytics(lowerKeyword);
    } catch {
      // non-critical analytics
    }
  },

  async clearRecentSearches(userId?: string): Promise<void> {
    if (userId) {
      await searchAPI.clearHistory().catch(() => {});
    } else {
      localStorage.removeItem("wovenbanaras_recent_searches");
    }
  },

  async getTrendingSearches(): Promise<TrendingSearch[]> {
    try {
      const res = await searchAPI.getTrending();
      return Array.isArray(res) ? res : [];
    } catch {
      return [];
    }
  },

  async getPopularSearches(): Promise<PopularSearch[]> {
    try {
      const res = await searchAPI.getPopular();
      return Array.isArray(res) ? res : [];
    } catch {
      return [];
    }
  },

  async saveTrendingSearch(item: TrendingSearch): Promise<void> {
    await searchAPI.saveTrending(item);
  },

  async deleteTrendingSearch(id: string): Promise<void> {
    await searchAPI.deleteTrending(id);
  },

  async getSynonyms(): Promise<Synonym[]> {
    try {
      const res = await searchAPI.getSynonyms();
      return Array.isArray(res) ? res : [];
    } catch {
      return [];
    }
  },

  async saveSynonym(item: Synonym): Promise<void> {
    await searchAPI.saveSynonym(item);
  },

  async deleteSynonym(id: string): Promise<void> {
    await searchAPI.deleteSynonym(id);
  },

  async logSearchAnalytics(keyword: string, resultsCount: number = 0): Promise<void> {
    if (!keyword.trim()) return;
    await searchAPI.trackAnalytics(keyword.trim().toLowerCase(), resultsCount).catch(() => {});
  },
};
