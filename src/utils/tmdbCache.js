const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const STORAGE_PREFIX = 'pumpflix_tmdb_v1_';

const memoryCache = new Map();
const inflightRequests = new Map();

export function getCachedTmdbSync(url) {
  const now = Date.now();
  const mem = memoryCache.get(url);
  if (mem && now - mem.ts < CACHE_TTL_MS) {
    return mem.data;
  }
  try {
    const raw = sessionStorage.getItem(STORAGE_PREFIX + url);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && now - parsed.ts < CACHE_TTL_MS) {
        memoryCache.set(url, parsed);
        return parsed.data;
      }
      sessionStorage.removeItem(STORAGE_PREFIX + url);
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

export async function fetchTmdbCached(url) {
  const cached = getCachedTmdbSync(url);
  if (cached) return cached;

  const existing = inflightRequests.get(url);
  if (existing) return existing;

  const req = (async () => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`TMDB error (${res.status})`);
    const data = await res.json();
    const entry = { data, ts: Date.now() };
    memoryCache.set(url, entry);
    try {
      sessionStorage.setItem(STORAGE_PREFIX + url, JSON.stringify(entry));
    } catch {
      // Ignore quota errors
    }
    return data;
  })();

  inflightRequests.set(url, req);
  try {
    return await req;
  } finally {
    inflightRequests.delete(url);
  }
}
