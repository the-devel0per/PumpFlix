const CW_STORAGE_KEY = 'pumpflix_continue_watching';
const LEGACY_CW_KEY = 'wf_cw_cache_items';

export const getContinueWatchingItems = () => {
  try {
    const val = localStorage.getItem(CW_STORAGE_KEY) || localStorage.getItem(LEGACY_CW_KEY);
    return val ? JSON.parse(val) : [];
  } catch {
    return [];
  }
};

/**
 * Save or update a movie/show in local Continue Watching storage.
 * Prevents duplicate records by matching (id, mediaType) and tracks
 * individual TV episodes independently inside item.episodes.
 */
export const saveToContinueWatching = (_userUid, item) => {
  if (!item || !item.id) return;

  try {
    const current = getContinueWatchingItems();
    const targetId = String(item.id);
    const existing = current.find(i => String(i.id) === targetId);
    const filtered = current.filter(i => String(i.id) !== targetId);

    const isTv = item.mediaType === 'tv' || item.isTv;
    let episodes = existing?.episodes ? { ...existing.episodes } : undefined;

    if (isTv && item.season != null && item.episode != null) {
      const epKey = `${item.season}_${item.episode}`;
      episodes = episodes || {};
      episodes[epKey] = {
        season: Number(item.season),
        episode: Number(item.episode),
        currentTime: typeof item.currentTime === 'number' ? item.currentTime : (episodes[epKey]?.currentTime ?? 0),
        duration: typeof item.duration === 'number' ? item.duration : (episodes[epKey]?.duration ?? 0),
        progress: typeof item.progress === 'number' ? item.progress : (episodes[epKey]?.progress ?? 0),
        completed: Boolean(item.completed),
        updatedAt: Date.now(),
      };
    }

    const merged = {
      ...existing,
      ...item,
      ...(episodes ? { episodes } : {}),
      updatedAt: Date.now(),
    };

    const updated = [merged, ...filtered].slice(0, 20);
    localStorage.setItem(CW_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event('pumpflix_cw_update'));
  } catch (err) {
    console.error('Failed to save to continue watching', err);
  }
};

export const getSavedPlaybackProgress = (id, mediaType = 'movie', season = null, episode = null) => {
  if (!id) return null;
  const items = getContinueWatchingItems();
  const entry = items.find(i => String(i.id) === String(id));
  if (!entry) return null;

  if (mediaType === 'tv' && season != null && episode != null && entry.episodes) {
    const ep = entry.episodes[`${season}_${episode}`];
    if (ep) return ep;
  }

  if (mediaType === 'tv' && season != null && episode != null) {
    if (Number(entry.season) === Number(season) && Number(entry.episode) === Number(episode)) {
      return {
        currentTime: entry.currentTime ?? 0,
        duration: entry.duration ?? 0,
        progress: entry.progress ?? 0,
        completed: Boolean(entry.completed),
      };
    }
    return null;
  }

  return {
    currentTime: entry.currentTime ?? 0,
    duration: entry.duration ?? 0,
    progress: entry.progress ?? 0,
    completed: Boolean(entry.completed),
  };
};

export const removeFromContinueWatching = (_userUid, id) => {
  if (!id) return;
  try {
    const current = getContinueWatchingItems();
    const updated = current.filter(i => String(i.id) !== String(id));
    localStorage.setItem(CW_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event('pumpflix_cw_update'));
  } catch (err) {
    console.error('Failed to remove from continue watching', err);
  }
};

const WATCHED_STORAGE_KEY = 'pumpflix_watched';

export const getWatchedMap = () => {
  try {
    const raw = localStorage.getItem(WATCHED_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

export const isMarkedWatched = (id, mediaType = 'movie') => {
  if (!id) return false;
  const map = getWatchedMap();
  return Boolean(map[`${mediaType}_${id}`]);
};

export const toggleWatchedStatus = (id, mediaType = 'movie') => {
  if (!id) return false;
  try {
    const map = getWatchedMap();
    const key = `${mediaType}_${id}`;
    const next = !map[key];
    if (next) map[key] = Date.now();
    else delete map[key];
    localStorage.setItem(WATCHED_STORAGE_KEY, JSON.stringify(map));
    return next;
  } catch {
    return false;
  }
};
