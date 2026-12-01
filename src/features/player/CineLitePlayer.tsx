import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FaArrowLeft, FaExclamationTriangle, FaRedo } from 'react-icons/fa';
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
  onBack?: () => void;
  onEpisodeChanged?: (payload: CineLiteEpisodeChangedPayload) => void;
}

const LOAD_TIMEOUT_MS = 18000;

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
  onBack,
  onEpisodeChanged,
}: CineLitePlayerProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [quality, setQuality] = useState<CineLiteQuality>(preferredQuality);
  const [forceReset, setForceReset] = useState<boolean>(reset);
  const [reloadNonce, setReloadNonce] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [hasError, setHasError] = useState<boolean>(false);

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

  // Keep initial URL stable across quality changes (quality syncs via postMessage)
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
        if (stillLoading) {
          setHasError(true);
        }
        return false;
      });
    }, LOAD_TIMEOUT_MS);

    return () => clearTimeout(timer);
  }, [embedUrl]);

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

  if (!contentId) return null;

  return (
    <div className="w-full flex flex-col gap-3">
      {/* Minimal surrounding toolbar (never overlays the iframe) */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2.5 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#1C1E26] border border-white/[0.08] text-[#F5F5F5] hover:border-[#5FCB87]/50 hover:text-[#5FCB87] transition-colors"
            >
              <FaArrowLeft className="text-[10px]" />
              <span>Back</span>
            </button>
          )}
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

          {/* Documented CineLite quality options */}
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

      {/* 16:9 Responsive Embed Container */}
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
