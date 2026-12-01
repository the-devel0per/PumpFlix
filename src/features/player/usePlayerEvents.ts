import { useEffect, useRef } from 'react';
import {
  CineLiteEpisodeChangedPayload,
  CineLitePlaybackProgressPayload,
} from './playerTypes';
import { isValidCineLiteOrigin } from './playerService';

interface UsePlayerEventsOptions {
  enabled?: boolean;
  debounceMs?: number;
  onProgress?: (payload: CineLitePlaybackProgressPayload) => void;
  onExit?: () => void;
  onPlayerState?: (playing: boolean) => void;
  onEpisodeChanged?: (payload: CineLiteEpisodeChangedPayload) => void;
  onRequestAddons?: () => void;
  onSyncAddons?: (addons: unknown[]) => void;
}

const isValidProgressPayload = (p: unknown): p is CineLitePlaybackProgressPayload => {
  if (!p || typeof p !== 'object') return false;
  const obj = p as Record<string, unknown>;
  return (
    (typeof obj.mediaId === 'string' || typeof obj.mediaId === 'number') &&
    typeof obj.currentTime === 'number' &&
    typeof obj.duration === 'number'
  );
};

export function usePlayerEvents({
  enabled = true,
  debounceMs = 1500,
  onProgress,
  onExit,
  onPlayerState,
  onEpisodeChanged,
  onRequestAddons,
  onSyncAddons,
}: UsePlayerEventsOptions) {
  const callbacksRef = useRef({
    onProgress,
    onExit,
    onPlayerState,
    onEpisodeChanged,
    onRequestAddons,
    onSyncAddons,
  });
  callbacksRef.current = {
    onProgress,
    onExit,
    onPlayerState,
    onEpisodeChanged,
    onRequestAddons,
    onSyncAddons,
  };

  const pendingProgressRef = useRef<CineLitePlaybackProgressPayload | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!enabled) return;

    const flushProgress = () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (pendingProgressRef.current) {
        callbacksRef.current.onProgress?.(pendingProgressRef.current);
        pendingProgressRef.current = null;
      }
    };

    const handleMessage = (event: MessageEvent) => {
      // Strictly reject any message not originating from embed.cinelite.xyz
      if (!isValidCineLiteOrigin(event.origin)) return;

      const data = event.data;
      if (!data || typeof data !== 'object' || typeof data.type !== 'string') return;

      switch (data.type) {
        case 'CINELITE_PLAYBACK_PROGRESS': {
          const payload = data.payload;
          if (!isValidProgressPayload(payload)) return;

          const normalized: CineLitePlaybackProgressPayload = {
            ...payload,
            mediaId: String(payload.mediaId),
            isTv: Boolean(payload.isTv),
            isAnime: Boolean(payload.isAnime),
            season: typeof payload.season === 'number' ? payload.season : null,
            episode: typeof payload.episode === 'number' ? payload.episode : null,
            progress: typeof payload.progress === 'number' ? payload.progress : 0,
            completed: Boolean(payload.completed),
            updatedAt: typeof payload.updatedAt === 'number' ? payload.updatedAt : Date.now(),
          };

          pendingProgressRef.current = normalized;

          // Flush immediately when completed, otherwise debounce
          if (normalized.completed) {
            flushProgress();
          } else if (!timerRef.current) {
            timerRef.current = setTimeout(flushProgress, debounceMs);
          }
          break;
        }

        case 'CINELITE_EXIT_PLAYER': {
          flushProgress();
          callbacksRef.current.onExit?.();
          break;
        }

        case 'CINELITE_PLAYER_STATE': {
          const playing =
            typeof data.playing === 'boolean'
              ? data.playing
              : typeof data.payload?.playing === 'boolean'
                ? data.payload.playing
                : null;
          if (playing !== null) {
            callbacksRef.current.onPlayerState?.(playing);
          }
          break;
        }

        case 'CINELITE_EPISODE_CHANGED': {
          const p = data.payload || data;
          if (typeof p.season === 'number' && typeof p.episode === 'number') {
            flushProgress();
            callbacksRef.current.onEpisodeChanged?.({
              id: p.id,
              season: p.season,
              episode: p.episode,
            });
          }
          break;
        }

        case 'CINELITE_REQUEST_ADDONS': {
          callbacksRef.current.onRequestAddons?.();
          break;
        }

        case 'CINELITE_SYNC_ADDONS': {
          if (Array.isArray(data.addons)) {
            callbacksRef.current.onSyncAddons?.(data.addons);
          }
          break;
        }

        default:
          break;
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      flushProgress();
    };
  }, [enabled, debounceMs]);
}
