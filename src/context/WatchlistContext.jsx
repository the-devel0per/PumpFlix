import React, { createContext, useContext, useState, useCallback, useEffect, useMemo } from 'react';

const STORAGE_KEY = 'pumpflix_watchlist';
const LEGACY_KEYS = ['pf_watchlist_guest', 'wf_watchlist_guest', 'pumpflix_watchlist'];

const getStoredWatchlist = () => {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    if (val) return JSON.parse(val);

    for (const k of LEGACY_KEYS) {
      const leg = localStorage.getItem(k);
      if (leg) return JSON.parse(leg);
    }

    // Check for any prior user-keyed watchlist
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.startsWith('pf_watchlist_') || key.startsWith('wf_watchlist_'))) {
        const itemVal = localStorage.getItem(key);
        if (itemVal) return JSON.parse(itemVal);
      }
    }
    return null;
  } catch {
    return null;
  }
};

const WatchlistContext = createContext(null);

export function WatchlistProvider({ children }) {
  const [watchlistIds, setWatchlistIds] = useState(() => {
    const stored = getStoredWatchlist();
    return stored?.ids ? new Set(stored.ids.map(String)) : new Set();
  });

  const [watchlistItems, setWatchlistItems] = useState(() => {
    const stored = getStoredWatchlist();
    return stored?.items || [];
  });

  const saveToStorage = (ids, items) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ids: [...ids], items }));
      window.dispatchEvent(new Event('pumpflix_wl_update'));
    } catch (e) {
      console.error('Watchlist storage error', e);
    }
  };

  const toggleWatchlist = useCallback((item) => {
    if (!item) return;
    const id = String(item.mediaId || item.id);

    setWatchlistIds(prevIds => {
      const nextIds = new Set(prevIds);
      const isRemoving = nextIds.has(id);

      if (isRemoving) {
        nextIds.delete(id);
      } else {
        nextIds.add(id);
      }

      setWatchlistItems(prevItems => {
        let nextItems;
        if (isRemoving) {
          nextItems = prevItems.filter(i => String(i.mediaId || i.id) !== id);
        } else {
          const newItem = {
            id,
            mediaId: id,
            ...item,
            addedAt: new Date().toISOString(),
          };
          nextItems = [newItem, ...prevItems];
        }
        saveToStorage(nextIds, nextItems);
        return nextItems;
      });

      return nextIds;
    });
  }, []);

  // Listen to cross-tab or external changes
  useEffect(() => {
    const handleSync = () => {
      const stored = getStoredWatchlist();
      if (stored) {
        setWatchlistIds(new Set(stored.ids ? stored.ids.map(String) : []));
        setWatchlistItems(stored.items || []);
      }
    };
    window.addEventListener('storage', handleSync);
    window.addEventListener('pumpflix_wl_update', handleSync);
    return () => {
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('pumpflix_wl_update', handleSync);
    };
  }, []);

  const contextValue = useMemo(
    () => ({
      watchlistIds,
      watchlistItems,
      toggleWatchlist,
      ready: true,
      user: null,
    }),
    [watchlistIds, watchlistItems, toggleWatchlist]
  );

  return (
    <WatchlistContext.Provider value={contextValue}>
      {children}
    </WatchlistContext.Provider>
  );
}

export function useWatchlist() {
  const ctx = useContext(WatchlistContext);
  if (!ctx) throw new Error('useWatchlist must be used inside WatchlistProvider');
  return ctx;
}
