import {
  CineLiteEmbedOptions,
  CineLiteMediaMetadata,
  CineLiteOutgoingCommand,
  CineLitePlaybackProgressPayload,
  CineLiteQuality,
} from './playerTypes';
import { saveToContinueWatching } from '../../utils/continueWatching';

export const CINELITE_ORIGIN = 'https://embed.cinelite.xyz';
export const DEFAULT_ACCENT_COLOR = '5FCB87';
export const DEFAULT_QUALITY: CineLiteQuality = 'auto';
export const SUPPORTED_QUALITIES: CineLiteQuality[] = ['auto', '4k', '1080p', '720p', '480p'];

export const isValidCineLiteOrigin = (origin: string): boolean => {
  return origin === CINELITE_ORIGIN;
};

/**
 * Safely builds a CineLite embed URL using URL and URLSearchParams.
 * Supports:
 *  - Movies: /movie/{tmdb_id}
 *  - TV:     /tv/{tmdb_id}/{season}/{episode}
 *  - Anime:  /anime/{anilist_id}/{season}/{episode} or /anime/{anilist_id}/{episode}
 */
export const buildCineLiteEmbedUrl = (options: CineLiteEmbedOptions): string => {
  const {
    contentId,
    contentType,
    season,
    episode,
    startTime,
    reset,
    quality = DEFAULT_QUALITY,
    accentColor = DEFAULT_ACCENT_COLOR,
    suggestionUi,
  } = options;

  const cleanId = encodeURIComponent(String(contentId));
  let path = `/movie/${cleanId}`;

  if (contentType === 'tv') {
    const s = season && season > 0 ? Math.floor(season) : 1;
    const e = episode && episode > 0 ? Math.floor(episode) : 1;
    path = `/tv/${cleanId}/${s}/${e}`;
  } else if (contentType === 'anime') {
    if (season && season > 0 && episode && episode > 0) {
      path = `/anime/${cleanId}/${Math.floor(season)}/${Math.floor(episode)}`;
    } else if (episode && episode > 0) {
      path = `/anime/${cleanId}/${Math.floor(episode)}`;
    } else {
      path = `/anime/${cleanId}`;
    }
  }

  const url = new URL(path, CINELITE_ORIGIN);
  const params = new URLSearchParams();

  const normalizedColor = accentColor.replace(/^#/, '').trim() || DEFAULT_ACCENT_COLOR;
  params.set('color', normalizedColor);

  const safeQuality = SUPPORTED_QUALITIES.includes(quality) ? quality : DEFAULT_QUALITY;
  params.set('quality', safeQuality);

  if (reset) {
    params.set('reset', 'true');
  } else if (typeof startTime === 'number' && Number.isFinite(startTime) && startTime > 0) {
    params.set('t', String(Math.floor(startTime)));
  }

  if (typeof suggestionUi === 'boolean') {
    params.set('suggestionui', String(suggestionUi));
  }

  url.search = params.toString();
  return url.toString();
};

export const sendCineLiteCommand = (
  iframe: HTMLIFrameElement | null,
  command: CineLiteOutgoingCommand
): void => {
  if (!iframe?.contentWindow) return;
  iframe.contentWindow.postMessage(command, CINELITE_ORIGIN);
};

export const formatTimestamp = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
};

export const persistCineLiteProgress = (
  payload: CineLitePlaybackProgressPayload,
  fallbackMeta?: CineLiteMediaMetadata
): void => {
  if (!payload || !payload.mediaId) return;

  const mediaType = payload.isTv ? 'tv' : payload.isAnime ? 'anime' : 'movie';
  const meta = payload.media || fallbackMeta || {};
  const baseTitle = meta.title || meta.name || fallbackMeta?.title || fallbackMeta?.name || `Title ${payload.mediaId}`;
  const displayTitle =
    mediaType === 'tv' && payload.season != null && payload.episode != null
      ? `${baseTitle} - S${payload.season}E${payload.episode}`
      : baseTitle;

  const progressPct = Math.min(100, Math.max(0, Math.round(payload.progress ?? 0)));

  saveToContinueWatching(null, {
    id: payload.mediaId,
    mediaType,
    isTv: payload.isTv,
    isAnime: payload.isAnime,
    title: displayTitle,
    poster_path: meta.poster_path ?? fallbackMeta?.poster_path ?? null,
    backdrop_path: meta.backdrop_path ?? fallbackMeta?.backdrop_path ?? null,
    vote_average: meta.vote_average ?? fallbackMeta?.vote_average ?? 0,
    release_date: meta.release_date || meta.first_air_date || fallbackMeta?.release_date || fallbackMeta?.first_air_date || null,
    season: payload.season,
    episode: payload.episode,
    currentTime: payload.currentTime ?? 0,
    duration: payload.duration ?? 0,
    progress: progressPct,
    completed: Boolean(payload.completed),
    lastWatchedAt: payload.updatedAt || Date.now(),
  });
};
