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

const ROTATE_INTERVAL_MS = 7500;

export default function AnimeHero({ items, onPlay, onOpenDetails }: AnimeHeroProps) {
  const slides = useMemo(() => items.slice(0, 8), [items]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [fade, setFade] = useState(true);
  const [barKey, setBarKey] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const fadeTimerRef = useRef<number | null>(null);
  const { watchlistIds, toggleWatchlist } = useWatchlist();

  const goTo = useCallback((idx: number) => {
    if (fadeTimerRef.current) window.clearTimeout(fadeTimerRef.current);
    setFade(false);
    fadeTimerRef.current = window.setTimeout(() => {
      setActiveIndex(idx);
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
    if (slides.length <= 1 || isPaused) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      goTo((activeIndex + 1) % slides.length);
    }, ROTATE_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [activeIndex, slides.length, isPaused, goTo]);

  const current = slides[activeIndex] || slides[0];
  if (!current) return null;

  const upNextItems = [1, 2, 3]
    .map((offset) => {
      const idx = (activeIndex + offset) % slides.length;
      return { item: slides[idx], rank: idx + 1, index: idx };
    })
    .filter((entry) => Boolean(entry.item) && entry.index !== activeIndex);

  const inWatchlist = watchlistIds.has(`anime_${current.id}`) || watchlistIds.has(String(current.id));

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

  const rankLabel = String(activeIndex + 1).padStart(2, '0');
  const typeLabel = current.format === 'MOVIE' ? 'Anime film' : 'Anime series';

  return (
    <section
      className="relative w-full min-h-[560px] sm:min-h-[620px] lg:h-[78vh] lg:min-h-[650px] lg:max-h-[780px] overflow-hidden bg-[#08090B]"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      aria-label="Featured Anime"
    >
      {/* Background artwork with Home-style hero-descale & crossfade */}
      <div className="absolute inset-0">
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

        {/* Cinematic readability overlays */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#08090B]/95 via-[#08090B]/60 to-[#08090B]/20 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#08090B] via-[#08090B]/35 to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#08090B]/75 to-transparent pointer-events-none" />
      </div>

      {/* Content container */}
      <div className="relative z-10 max-w-[1600px] mx-auto h-full px-4 sm:px-8 pt-24 sm:pt-28 pb-12 sm:pb-16 flex flex-col justify-end">
        {/* Top carousel progress bars with heroFill animation */}
        <div className="flex items-center gap-1.5 mb-6" role="tablist" aria-label="Hero slides">
          {slides.map((slide, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Show ${slide.title}`}
                onClick={() => {
                  if (idx !== activeIndex) goTo(idx);
                }}
                className="relative h-[3px] w-7 rounded-full overflow-hidden bg-white/20 hover:bg-white/35 transition-colors"
              >
                {active && (
                  <span
                    key={barKey}
                    className="absolute inset-y-0 left-0 bg-[#F5F5F5] rounded-full"
                    style={{
                      animation: `heroFill ${ROTATE_INTERVAL_MS}ms linear forwards`,
                      animationPlayState: isPaused ? 'paused' : 'running',
                    }}
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          {/* Left hero info */}
          <div className={`max-w-2xl transition-opacity duration-300 ${fade ? 'opacity-100' : 'opacity-0'}`}>
            <div className="flex items-center gap-2.5 mb-3">
              <span className="w-5 h-[2px] bg-[#5FCB87] rounded-full" />
              <span className="text-[11px] font-mono tracking-[0.2em] uppercase text-white/70">
                Trending Anime / No. {rankLabel}
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-[#F5F2ED] leading-[1.06] mb-3.5 line-clamp-2">
              {current.title}
            </h1>

            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-white/75 font-medium mb-4">
              {current.rating !== null && (
                <>
                  <span className="inline-flex items-center gap-1.5 text-[#F5F2ED] font-semibold">
                    <FaStar className="text-amber-400 text-xs" />
                    {current.rating.toFixed(1)}
                  </span>
                  <span className="text-white/30">•</span>
                </>
              )}
              {current.year && (
                <>
                  <span>{current.year}</span>
                  <span className="text-white/30">•</span>
                </>
              )}
              <span>{typeLabel || formatAnimeTypeLabel(current.format)}</span>
              {current.episodes && (
                <>
                  <span className="text-white/30">•</span>
                  <span>{current.episodes} eps</span>
                </>
              )}
            </div>

            {current.synopsis && (
              <p className="text-sm sm:text-[15px] text-white/70 leading-relaxed line-clamp-3 mb-6 max-w-xl">
                {current.synopsis}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onPlay(current)}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2.5 bg-[#F5F5F5] hover:bg-white text-[#08090B] font-bold px-7 py-3 rounded-full text-sm transition-all active:scale-95 shadow-lg shadow-black/30"
              >
                <FaPlay className="text-xs" />
                Play
              </button>

              <button
                type="button"
                onClick={() => onOpenDetails(current)}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-[#F5F5F5] font-semibold px-6 py-3 rounded-full text-sm backdrop-blur-md transition-colors"
              >
                Details
                <FiArrowUpRight className="text-base opacity-80" />
              </button>

              <button
                type="button"
                onClick={handleToggleWatchlist}
                aria-label={inWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}
                title={inWatchlist ? 'In Watchlist' : 'Add to Watchlist'}
                className={`w-11 h-11 rounded-full border flex items-center justify-center transition-colors backdrop-blur-md shrink-0 ${
                  inWatchlist
                    ? 'bg-[#5FCB87]/20 border-[#5FCB87]/60 text-[#84EFAB]'
                    : 'bg-white/[0.08] hover:bg-white/[0.15] border-white/15 text-[#F5F5F5]'
                }`}
              >
                {inWatchlist ? <FaCheck className="text-xs" /> : <FaPlus className="text-xs" />}
              </button>
            </div>
          </div>

          {/* Right Up Next panel (tablet + desktop) */}
          {upNextItems.length > 0 && (
            <div className="hidden md:flex flex-col w-[250px] lg:w-[295px] shrink-0">
              <span className="text-[10px] font-mono tracking-[0.22em] uppercase text-white/45 mb-2.5">
                Up Next
              </span>
              <div className="flex flex-col gap-2">
                {upNextItems.map(({ item, rank, index }) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goTo(index)}
                    className="w-full flex items-center gap-3 p-2 rounded-xl bg-black/50 hover:bg-black/75 border border-white/[0.09] hover:border-white/25 backdrop-blur-md transition-all text-left group"
                  >
                    <div className="w-20 h-11 rounded-lg overflow-hidden bg-[#15161B] shrink-0">
                      {(item.backdrop || item.poster) && (
                        <img
                          src={item.backdrop || item.poster || ''}
                          alt={item.title}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-mono text-white/45 mb-0.5">
                        No. {String(rank).padStart(2, '0')}
                      </div>
                      <div className="text-xs sm:text-sm font-semibold text-[#F5F5F5] truncate group-hover:text-[#5FCB87] transition-colors">
                        {item.title}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
