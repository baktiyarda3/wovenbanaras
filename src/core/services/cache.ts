import { OperationType } from "./db";

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

const memoryCache = new Map<string, CacheEntry<any>>();
const inFlightRequests = new Map<string, Promise<any>>();

/**
 * Get cached item from memory or localStorage if within ttl
 */
export function getCached<T>(key: string, ttlMs: number): T | null {
  const now = Date.now();
  
  // Check memory first
  const mem = memoryCache.get(key);
  if (mem && (now - mem.timestamp < ttlMs)) {
    return mem.data as T;
  }
  
  // Check localStorage
  try {
    const raw = localStorage.getItem(`cache_${key}`);
    if (raw) {
      const parsed = JSON.parse(raw) as CacheEntry<T>;
      if (parsed && typeof parsed.timestamp === 'number' && (now - parsed.timestamp < ttlMs)) {
        memoryCache.set(key, parsed);
        return parsed.data;
      }
    }
  } catch (e) {
    // Ignore JSON or localStorage error
  }
  
  return null;
}

/**
 * Set item in memory & localStorage
 */
export function setCached<T>(key: string, data: T): void {
  const entry: CacheEntry<T> = { data, timestamp: Date.now() };
  memoryCache.set(key, entry);
  try {
    localStorage.setItem(`cache_${key}`, JSON.stringify(entry));
  } catch (e) {
    // Ignore quota / localStorage errors
  }
}

/**
 * Invalidate a cache key or prefix
 */
export function invalidateCache(keyOrPrefix: string): void {
  for (const k of memoryCache.keys()) {
    if (k.startsWith(keyOrPrefix)) {
      memoryCache.delete(k);
    }
  }
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(`cache_${keyOrPrefix}`)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach(k => localStorage.removeItem(k));
  } catch (e) {}
}

/**
 * Fetch with cache, request deduplication, backoff retry, and silent fallback on quota error
 */
export async function fetchWithCache<T>(
  cacheKey: string,
  fetcher: () => Promise<T>,
  fallback: T,
  ttlMs: number
): Promise<T> {
  // 1. Return cached if available and fresh
  const cachedData = getCached<T>(cacheKey, ttlMs);
  if (cachedData !== null) {
    return cachedData;
  }

  // 2. Prevent duplicate simultaneous requests
  if (inFlightRequests.has(cacheKey)) {
    try {
      return await inFlightRequests.get(cacheKey)!;
    } catch (err) {
      return fallback;
    }
  }

  // 3. Execute request with exponential backoff & fallback
  const requestPromise = (async (): Promise<T> => {
    let attempts = 0;
    const maxAttempts = 2;
    while (attempts < maxAttempts) {
      attempts++;
      try {
        const result = await fetcher();
        if (result !== undefined && result !== null) {
          setCached(cacheKey, result);
          return result;
        }
        break;
      } catch (err: any) {
        const msg = err?.message || String(err);
        if (msg.includes("Quota limit exceeded") || msg.includes("resource-exhausted")) {
          console.warn(`[Cache] Firestore quota exceeded for ${cacheKey}. Using fallback/cached data.`);
          const stale = memoryCache.get(cacheKey)?.data;
          if (stale !== undefined) return stale;
          return fallback;
        }
        if (attempts < maxAttempts) {
          await new Promise(r => setTimeout(r, attempts * 500));
        } else {
          console.warn(`[Cache] Fetch failed for ${cacheKey}:`, msg);
        }
      }
    }
    const stale = memoryCache.get(cacheKey)?.data;
    if (stale !== undefined) return stale;
    return fallback;
  })();

  inFlightRequests.set(cacheKey, requestPromise);

  try {
    const finalData = await requestPromise;
    return finalData;
  } finally {
    inFlightRequests.delete(cacheKey);
  }
}

// TTL CONSTANTS
export const TTL_HOMEPAGE = 10 * 60 * 1000;       // 10 minutes (Rule 12)
export const TTL_CATEGORIES = 24 * 60 * 60 * 1000; // 24 hours (Rule 13)
export const TTL_SETTINGS = 24 * 60 * 60 * 1000;   // 24 hours (Rule 13)
export const TTL_PRODUCT_DETAILS = 60 * 60 * 1000; // 1 hour (Rule 14)
export const TTL_CMS_CONTENT = 24 * 60 * 60 * 1000;// 24 hours (Rule 15)
