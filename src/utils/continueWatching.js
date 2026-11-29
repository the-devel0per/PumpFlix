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

// Helper to save current movie/show to user's local continue_watching list
export const saveToContinueWatching = (_userUid, item) => {
  if (!item || !item.id) return;

  try {
    const current = getContinueWatchingItems();
    const filtered = current.filter(i => String(i.id) !== String(item.id));
    const updated = [
      {
        ...item,
        updatedAt: Date.now(),
      },
      ...filtered,
    ].slice(0, 20);

    localStorage.setItem(CW_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event('pumpflix_cw_update'));
  } catch (err) {
    console.error('Failed to save to continue watching', err);
  }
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
