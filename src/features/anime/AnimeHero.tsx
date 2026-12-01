import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FaCheck, FaPlay, FaPlus, FaStar } from 'react-icons/fa';
import { FiArrowUpRight } from 'react-icons/fi';
import { AnimeSummary } from './animeTypes';
import { formatAnimeTypeLabel } from './animeService';
import { useWatchlist } from '../../context/WatchlistContext';

interface AnimeHeroProps {
  items: AnimeSummary[];
  onPlay: (anime: AnimeSummary) => void;
  onOpenDetails: (anime: AnimeSummary) => void;
}

const INTERVAL = 7500;

export default function AnimeHero({ items, onPlay, onOpenDetails }: AnimeHeroProps) {
  const slides = useMemo(() => items.slice(0, 8), [items]);
  const [active, setActive] = useState(0);
  const [fade, setFade] = useState(true);
  const [barKey, setBarKey] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const fadeTimerRef = useRef<number | null>(null);
  const { watchlistIds, toggleWatchlist, ready } = useWatchlist();

  const goTo = useCallback((idx: number) => {
    if (fadeTimerRef.current) window.clearTimeout(fadeTimerRef.current);
    setFade(false);
    fadeTimerRef.current = window.setTimeout(() => {
      setActive(idx);
      setBarKey((k) => k + 1);
      setFade(true);
    }, 240);
  }, []);

  useEffect(() => {
    return () => {
      if (fadeTimerRef.current) window.clearTimeout(fadeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (slides.length < 2 || isPaused) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const id = window.setInterval(() => {
      goTo((active + 1) % slides.length);
    }, INTERVAL);

    return () => window.clearInterval(id);
  }, [active, slides.length, isPaused, goTo]);

  const current = slides[active] || slides[0];
  if (!current) return null;

  const upNextItems = [1, 2, 3]
    .map((offset) => {
      const idx = (active + offset) % slides.length;
      return { item: slides[idx], idx };
    })
    .filter((entry) => Boolean(entry.item) && entry.idx !== active);

  const inWatchlist =
    ready && (watchlistIds.has(`anime_${current.id}`) || watchlistIds.has(String(current.id)));

  const handleToggleWatchlist = () => {
    toggleWatchlist({
      id: `anime_${current.id}`,
      mediaId: `anime_${current.id}`,
      anilistId: current.id,
      media_type: 'anime',
      title: current.title,
      poster_path: current.poster,
      backdrop_path: current.backdrop,
      vote_average: current.rating || 0,
      release_date: current.year ? `${current.year}-01-01` : null,
    });
  };

  const rankLabel = String(active + 1).padStart(2, '0');
  const typeLabel = current.format === 'MOVIE' ? 'Anime Film' : 'Anime Series';

  return (
    <section
      className="relative w-full h-[78vh] sm:h-[82vh] md:h-[88vh] min-h-[480px] max-h-[860px] overflow-hidden select-none bg-[#15161B]"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      aria-label="Featured Anime"
    >
      {/* Slow Descale Backdrop Artwork (identical to Home HeroBanner) */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ${
          fade ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {(current.backdrop || current.poster) && (
          <img
            key={barKey}
            src={current.backdrop || current.poster || ''}
            alt={current.title}
            fetchPriority="high"
            decoding="async"
            className="w-full h-full object-cover object-center hero-descale will-change-transform"
          />
        )}
      </div>

      {/* Cinematic Gradients blending into #15161B */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#15161B] via-[#15161B]/45 to-[#15161B]/30 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#15161B]/95 via-[#15161B]/50 to-transparent pointer-events-none" />

      {/* Foreground Content Container */}
      <div className="relative z-10 max-w-[1600px] mx-auto h-full px-6 sm:px-10 pt-24 pb-12 md:pb-16 flex flex-col justify-end lg:flex-row lg:items-end lg:justify-between gap-8">
        {/* Left: Slide Bars, Meta, Title, Overview, Actions */}
        <div className={`max-w-xl transition-opacity duration-300 ${fade ? 'opacity-100' : 'opacity-0'}`}>
          {/* Slide progress bars */}
          {slides.length > 1 && (
            <div className="flex items-center gap-1.5 mb-5" role="tablist" aria-label="Hero slides">
              {slides.map((slide, i) => (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={i === active}
                  aria-label={`Slide ${i + 1}: ${slide.title}`}
                  onClick={() => {
                    if (i !== active) goTo(i);
                  }}
                  className="relative h-[3px] w-7 rounded-full overflow-hidden bg-white/20 hover:bg-white/35 transition-colors"
                >
                  {i === active && (
                    <span
                      key={barKey}
                      className="absolute inset-y-0 left-0 bg-[#F5F5F5] rounded-full"
                      style={{
                        animation: `heroFill ${INTERVAL}ms linear forwards`,
                        animationPlayState: isPaused ? 'paused' : 'running',
                      }}
                    />
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Trending Label */}
          <div className="flex items-center gap-2.5 mb-3">
            <span className="w-5 h-[1.5px] bg-[#5FCB87]" />
            <span className="text-[11px] font-bold tracking-[0.22em] uppercase text-[#969696]">
              TRENDING ANIME <span className="text-white/30 mx-1">/</span>{' '}
              <span className="text-[#F5F5F5]">NO. {rankLabel}</span>
            </span>
          </div>

          {/* Title */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-[#F5F5F5] leading-[1.03] tracking-tight mb-3.5 line-clamp-2 drop-shadow-sm">
            {current.title}
          </h1>

          {/* Meta */}
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold text-[#969696] mb-4">
            {current.rating !== null && (
              <>
                <span className="flex items-center gap-1 text-[#F5F5F5]">
                  <FaStar className="text-[#5FCB87] text-[11px]" />
                  {current.rating.toFixed(1)}
                </span>
                <span className="text-white/25">·</span>
              </>
            )}
            {current.year && (
              <>
                <span>{current.year}</span>
                <span className="text-white/25">·</span>
              </>
            )}
            <span>{typeLabel || formatAnimeTypeLabel(current.format)}</span>
            {current.episodes && (
              <>
                <span className="text-white/25">·</span>
                <span>{current.episodes} eps</span>
              </>
            )}
          </div>

          {/* Description */}
          {current.synopsis && (
            <p className="text-[#969696] text-sm leading-relaxed mb-6 line-clamp-3">
              {current.synopsis}
            </p>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onPlay(current)}
              className="flex items-center gap-2 bg-[#F5F5F5] hover:bg-[#84EFAB] text-[#15161B] font-bold px-6 py-2.5 rounded-full text-sm transition-colors duration-200"
            >
              <FaPlay className="text-[11px]" />
              <span>Play</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenDetails(current)}
              className="flex items-center gap-1.5 bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-[#F5F5F5] font-semibold px-5 py-2.5 rounded-full text-sm transition-colors duration-200 backdrop-blur-md"
            >
              <span>Details</span>
              <FiArrowUpRight className="text-sm text-[#969696]" />
            </button>

            <button
              type="button"
              onClick={handleToggleWatchlist}
              title={inWatchlist ? 'Remove from Library' : 'Add to Library'}
              aria-label={inWatchlist ? 'Remove from Library' : 'Add to Library'}
              className={`w-10 h-10 rounded-full flex items-center justify-center border transition-colors duration-200 backdrop-blur-md ${
                inWatchlist
                  ? 'bg-[#5FCB87]/20 border-[#5FCB87]/50 text-[#5FCB87]'
                  : 'bg-white/[0.08] hover:bg-white/[0.14] border-white/[0.12] text-[#F5F5F5]'
              }`}
            >
              {inWatchlist ? <FaCheck className="text-xs" /> : <FaPlus className="text-xs" />}
            </button>
          </div>
        </div>

        {/* Right: Up Next Preview List (identical to Home HeroBanner) */}
        {upNextItems.length > 0 && (
          <div className="hidden lg:flex flex-col gap-2 w-[265px] shrink-0">
            <span className="text-[10px] font-bold tracking-[0.22em] uppercase text-[#969696] mb-1">
              UP NEXT
            </span>
            {upNextItems.map(({ item: nextItem, idx }) => {
              const nextNo = String(idx + 1).padStart(2, '0');
              return (
                <button
                  key={nextItem.id}
                  type="button"
                  onClick={() => goTo(idx)}
                  className="group flex items-center gap-3 p-1.5 rounded-xl bg-[#1C1E26]/70 hover:bg-[#1C1E26] border border-white/[0.07] hover:border-white/[0.16] backdrop-blur-md text-left transition-colors duration-200"
                >
                  <div className="w-20 aspect-video rounded-lg overflow-hidden shrink-0 bg-[#15161B]">
                    {(nextItem.backdrop || nextItem.poster) && (
                      <img
                        src={nextItem.backdrop || nextItem.poster || ''}
                        alt={nextItem.title}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                      />
                    )}
                  </div>
                  <div className="min-w-0 pr-2">
                    <div className="text-[10px] font-bold text-[#969696] tracking-wider uppercase">
                      No. {nextNo}
                    </div>
                    <div className="text-xs font-semibold text-[#F5F5F5] line-clamp-1">
                      {nextItem.title}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <style>{`
        @keyframes heroFill {
          from { width: 0%; }
          to   { width: 100%; }
        }
        @keyframes heroDescale {
          from { transform: scale(1.08); }
          to   { transform: scale(1); }
        }
        .hero-descale {
          animation: heroDescale ${INTERVAL}ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
      `}</style>
    </section>
  );
}
