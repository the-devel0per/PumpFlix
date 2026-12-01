import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FaArrowLeft, FaExclamationTriangle, FaRedo, FaExpand, FaCompress } from 'react-icons/fa';
import {
  CineLiteEpisodeChangedPayload,
  CineLiteMediaMetadata,
  CineLiteQuality,
  ContentType,
} from './playerTypes';
import {
  buildCineLiteEmbedUrl,
  DEFAULT_ACCENT_COLOR,
  DEFAULT_QUALITY,
  formatTimestamp,
  persistCineLiteProgress,
  sendCineLiteCommand,
  SUPPORTED_QUALITIES,
} from './playerService';
import { usePlayerEvents } from './usePlayerEvents';
import { getSavedPlaybackProgress } from '../../utils/continueWatching';

export interface CineLitePlayerProps {
  contentId: string | number;
  contentType: ContentType;
  title?: string;
  season?: number | null;
  episode?: number | null;
  startTime?: number;
  reset?: boolean;
  preferredQuality?: CineLiteQuality;
  accentColor?: string;
  suggestionUi?: boolean;
  metadata?: CineLiteMediaMetadata;
  fullScreen?: boolean;
  onBack?: () => void;
  onEpisodeChanged?: (payload: CineLiteEpisodeChangedPayload) => void;
}

const LOAD_TIMEOUT_MS = 18000;
const BACKDROP_BASE = 'https://image.tmdb.org/t/p/w1280';

function CineLitePlayer({
  contentId,
  contentType,
  title,
  season = null,
  episode = null,
  startTime,
  reset = false,
  preferredQuality = DEFAULT_QUALITY,
  accentColor = DEFAULT_ACCENT_COLOR,
  suggestionUi = false,
  metadata,
  fullScreen = false,
  onBack,
  onEpisodeChanged,
}: CineLitePlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [quality, setQuality] = useState<CineLiteQuality>(preferredQuality);
  const [forceReset, setForceReset] = useState<boolean>(reset);
  const [reloadNonce, setReloadNonce] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [hasError, setHasError] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [controlsVisible, setControlsVisible] = useState<boolean>(true);
  const [isDocFullscreen, setIsDocFullscreen] = useState<boolean>(false);

  // Resolve initial resume timestamp once per content/episode mount
  const resolvedStartTime = useMemo(() => {
    if (forceReset) return 0;
    if (typeof startTime === 'number' && startTime > 0) return startTime;
    const saved = getSavedPlaybackProgress(contentId, contentType, season, episode);
    if (saved && !saved.completed && saved.currentTime > 5) {
      return saved.currentTime;
    }
    return 0;
  }, [contentId, contentType, season, episode, startTime, forceReset]);

  const embedUrl = useMemo(() => {
    return buildCineLiteEmbedUrl({
      contentId,
      contentType,
      season,
      episode,
      startTime: resolvedStartTime,
      reset: forceReset,
      quality,
      accentColor,
      suggestionUi,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contentId, contentType, season, episode, resolvedStartTime, forceReset, accentColor, suggestionUi, reloadNonce]);

  useEffect(() => {
    setIsLoading(true);
    setHasError(false);
    const timer = setTimeout(() => {
      setIsLoading((stillLoading) => {
        if (stillLoading) setHasError(true);
        return false;
      });
    }, LOAD_TIMEOUT_MS);

    return () => clearTimeout(timer);
  }, [embedUrl]);

  // Track browser fullscreen state
  useEffect(() => {
    const onFsChange = () => {
      setIsDocFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Auto-hide floating top overlay after inactivity while playing
  const bumpControls = useCallback(() => {
    setControlsVisible(true);
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    if (isPlaying) {
      idleTimerRef.current = setTimeout(() => {
        setControlsVisible(false);
      }, 3000);
    }
  }, [isPlaying]);

  useEffect(() => {
    if (!isPlaying) {
      setControlsVisible(true);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    } else {
      bumpControls();
    }
    return () => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, [isPlaying, bumpControls]);

  const handleProgress = useCallback(
    (payload) => {
      persistCineLiteProgress(payload, metadata);
    },
    [metadata]
  );

  usePlayerEvents({
    enabled: Boolean(contentId),
    debounceMs: 1500,
    onProgress: handleProgress,
    onExit: onBack,
    onPlayerState: setIsPlaying,
    onEpisodeChanged,
  });

  const handleQualityChange = (nextQuality: CineLiteQuality) => {
    setQuality(nextQuality);
    sendCineLiteCommand(iframeRef.current, {
      type: 'CINELITE_SYNC_SETTINGS',
      preferredQuality: nextQuality,
    });
  };

  const handleStartFromBeginning = () => {
    setForceReset(true);
    setReloadNonce((n) => n + 1);
  };

  const handleRetry = () => {
    setHasError(false);
    setIsLoading(true);
    setReloadNonce((n) => n + 1);
  };

  const toggleBrowserFullscreen = async () => {
    try {
      if (!document.fullscreenElement && containerRef.current) {
        await containerRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be blocked by browser policy
    }
  };

  if (!contentId) return null;

  const year = (metadata?.release_date || metadata?.first_air_date)?.slice(0, 4);

  // ── True Full-Viewport Mode (used by WatchPage /watch/:type/:id) ──────────
  if (fullScreen) {
    return (
      <div
        ref={containerRef}
        onMouseMove={bumpControls}
        onTouchStart={bumpControls}
        className="relative w-screen h-[100dvh] bg-black overflow-hidden select-none"
      >
        {/* Minimal Floating Top Controls (never blocks iframe interior clicks) */}
        <div
          className={`pointer-events-none fixed top-0 inset-x-0 z-30 px-4 sm:px-6 pt-4 pb-10 bg-gradient-to-b from-black/80 via-black/35 to-transparent flex items-start justify-between gap-3 transition-opacity duration-300 ${
            controlsVisible || isLoading || hasError ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {/* Top-Left: Circular Back + Title + Year / Episode */}
          <div className="pointer-events-auto flex items-center gap-3 min-w-0">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label="Go Back"
                className="w-10 h-10 rounded-full bg-black/60 hover:bg-[#5FCB87] text-[#F5F5F5] hover:text-[#08090B] border border-white/15 flex items-center justify-center transition-colors backdrop-blur-md shrink-0"
              >
                <FaArrowLeft className="text-xs" />
              </button>
            )}
            <div className="min-w-0">
              {title && (
                <h1 className="text-sm sm:text-base font-bold text-[#F5F5F5] truncate drop-shadow">
                  {title}
                </h1>
              )}
              <div className="flex items-center gap-2 text-[11px] text-[#92939A]">
                {contentType === 'tv' && season && episode ? (
                  <span className="text-[#5FCB87] font-semibold">
                    Season {season} · Episode {episode}
                  </span>
                ) : year ? (
                  <span>{year}</span>
                ) : null}
                {resolvedStartTime > 5 && !forceReset && (
                  <>
                    <span className="text-white/25">·</span>
                    <button
                      type="button"
                      onClick={handleStartFromBeginning}
                      className="text-[#F5F5F5]/80 hover:text-[#5FCB87] underline underline-offset-2 transition-colors"
                    >
                      Restart (Resumed {formatTimestamp(resolvedStartTime)})
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Top-Right: Stream status, Quality selector, Fullscreen */}
          <div className="pointer-events-auto flex items-center gap-2 shrink-0">
            <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/60 border border-white/15 text-[11px] font-semibold text-[#F5F5F5] backdrop-blur-md">
              <span className="w-1.5 h-1.5 rounded-full bg-[#5FCB87]" />
              CineLite
            </span>

            <select
              aria-label="Playback quality"
              value={quality}
              onChange={(e) => handleQualityChange(e.target.value as CineLiteQuality)}
              className="bg-black/60 hover:bg-black/80 border border-white/15 focus:border-[#5FCB87] text-[#F5F5F5] text-[11px] font-bold uppercase px-3 py-1.5 rounded-full focus:outline-none backdrop-blur-md cursor-pointer"
            >
              {SUPPORTED_QUALITIES.map((q) => (
                <option key={q} value={q} className="bg-[#111216] text-[#F5F5F5]">
                  {q.toUpperCase()}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={toggleBrowserFullscreen}
              aria-label={isDocFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="w-9 h-9 rounded-full bg-black/60 hover:bg-white/15 border border-white/15 text-[#F5F5F5] flex items-center justify-center transition-colors backdrop-blur-md"
            >
              {isDocFullscreen ? <FaCompress className="text-xs" /> : <FaExpand className="text-xs" />}
            </button>
          </div>
        </div>

        {/* Full-bleed Loading Experience (no bordered box) */}
        {isLoading && !hasError && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black pointer-events-none">
            {metadata?.backdrop_path && (
              <img
                src={`${BACKDROP_BASE}${metadata.backdrop_path}`}
                alt=""
                className="absolute inset-0 w-full h-full object-cover opacity-25"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/70 to-black/60" />
            <div className="relative z-10 flex flex-col items-center gap-3 px-6 text-center">
              <div className="w-11 h-11 rounded-full border-2 border-white/20 border-t-[#5FCB87] animate-spin" />
              {title && (
                <p className="text-base sm:text-lg font-bold text-[#F5F5F5]">{title}</p>
              )}
              <span className="text-xs font-medium text-[#92939A]">
                Connecting to stream…
              </span>
            </div>
          </div>
        )}

        {/* Error / Unavailable Stream Overlay */}
        {hasError ? (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black p-6 text-center gap-3">
            <FaExclamationTriangle className="text-[#5FCB87] text-3xl" />
            <p className="text-base font-semibold text-[#F5F5F5]">
              Stream temporarily unavailable
            </p>
            <p className="text-xs text-[#92939A] max-w-sm">
              This title may not have an active stream right now, or the embed timed out.
            </p>
            <div className="flex items-center gap-3 mt-2">
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="px-4 py-2 rounded-full bg-[#111216] border border-white/15 text-[#F5F5F5] text-xs font-semibold"
                >
                  Go Back
                </button>
              )}
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#5FCB87] hover:bg-[#84EFAB] text-[#08090B] text-xs font-bold transition-colors"
              >
                <FaRedo className="text-[10px]" />
                Retry
              </button>
            </div>
          </div>
        ) : (
          <iframe
            ref={iframeRef}
            key={embedUrl}
            src={embedUrl}
            title={title || 'PumpFlix Player'}
            allow="autoplay; fullscreen; encrypted-media; picture-in-picture; presentation"
            allowFullScreen
            onLoad={() => {
              setIsLoading(false);
              setHasError(false);
            }}
            onError={() => {
              setIsLoading(false);
              setHasError(true);
            }}
            className="w-full h-full border-0 block"
          />
        )}
      </div>
    );
  }

  // ── Inline 16:9 Embed Mode (used inside MovieDetails / TvDetails) ─────────
  return (
    <div className="w-full flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2.5 min-w-0">
          {title && (
            <span className="text-xs sm:text-sm font-semibold text-[#F5F5F5] truncate">
              {title}
              {contentType === 'tv' && season && episode ? ` · S${season} E${episode}` : ''}
            </span>
          )}
          {resolvedStartTime > 5 && !forceReset && (
            <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full bg-[#5FCB87]/15 border border-[#5FCB87]/30 text-[#5FCB87] text-[10px] font-semibold">
              Resuming {formatTimestamp(resolvedStartTime)}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {resolvedStartTime > 5 && !forceReset && (
            <button
              type="button"
              onClick={handleStartFromBeginning}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[#1C1E26] border border-white/[0.08] text-[#969696] hover:text-[#F5F5F5] hover:border-white/20 transition-colors"
            >
              Start From Beginning
            </button>
          )}

          <div className="flex flex-wrap items-center gap-1 bg-[#1C1E26] border border-white/[0.08] rounded-lg p-0.5">
            {SUPPORTED_QUALITIES.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleQualityChange(q)}
                className={`px-2 py-1 rounded-md text-[11px] font-semibold uppercase transition-colors ${
                  quality === q
                    ? 'bg-[#5FCB87] text-[#15161B]'
                    : 'text-[#969696] hover:text-[#F5F5F5]'
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden border border-white/[0.08]">
        {isLoading && !hasError && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#15161B] gap-3 pointer-events-none">
            <div className="w-9 h-9 rounded-full border-2 border-white/15 border-t-[#5FCB87] animate-spin" />
            <span className="text-xs font-medium text-[#969696]">Loading stream…</span>
          </div>
        )}

        {hasError ? (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#15161B] p-6 text-center gap-3">
            <FaExclamationTriangle className="text-[#5FCB87] text-2xl" />
            <p className="text-sm font-semibold text-[#F5F5F5]">
              Stream temporarily unavailable
            </p>
            <p className="text-xs text-[#969696] max-w-sm">
              This title may not have an active stream right now, or the embed timed out.
            </p>
            <button
              type="button"
              onClick={handleRetry}
              className="mt-1 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#5FCB87] hover:bg-[#84EFAB] text-[#15161B] text-xs font-bold transition-colors"
            >
              <FaRedo className="text-[10px]" />
              Retry
            </button>
          </div>
        ) : (
          <iframe
            ref={iframeRef}
            key={embedUrl}
            src={embedUrl}
            title={title || 'PumpFlix Player'}
            allow="autoplay; fullscreen; encrypted-media; picture-in-picture; presentation"
            allowFullScreen
            onLoad={() => {
              setIsLoading(false);
              setHasError(false);
            }}
            onError={() => {
              setIsLoading(false);
              setHasError(true);
            }}
            className="absolute inset-0 w-full h-full border-0"
          />
        )}
      </div>
    </div>
  );
}

export default memo(CineLitePlayer);
