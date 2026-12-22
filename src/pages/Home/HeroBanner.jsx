import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { toDetailPath } from './urlUtils';
import { FaPlay, FaStar, FaPlus, FaCheck, FaFilm, FaTimes } from 'react-icons/fa';
import { FiArrowUpRight } from 'react-icons/fi';
import { useWatchlist } from '../../context/WatchlistContext';
import { useDetailsModal } from '../../context/DetailsModalContext';
import { fetchTmdbCached, getCachedTmdbSync } from '../../utils/tmdbCache';

const API_KEY = import.meta.env.VITE_TMDB_API || '05bec1b544500997841caac755545ab3';
const BASE_URL = import.meta.env.VITE_BASE_URL || 'https://api.themoviedb.org/3';
const BACKDROP = 'https://image.tmdb.org/t/p/w1280';
const THUMB = 'https://image.tmdb.org/t/p/w300';
const INTERVAL = 7500;

const buildHeroUrl = () => {
  const url = new URL(`${BASE_URL}/trending/all/day`);
  url.searchParams.append('api_key', API_KEY);
  url.searchParams.append('language', 'en-US');
  return url.toString();
};

const filterHeroItems = (data) =>
  (data?.results ?? [])
    .filter((i) => i.backdrop_path && (i.media_type === 'movie' || i.media_type === 'tv'))
    .slice(0, 8);

const useTrending = () => {
  const heroUrl = buildHeroUrl();
  const initialCached = getCachedTmdbSync(heroUrl);
  const [items, setItems] = useState(() => (initialCached ? filterHeroItems(initialCached) : []));
  const [loading, setLoading] = useState(() => !initialCached);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const data = await fetchTmdbCached(heroUrl);
        if (alive) setItems(filterHeroItems(data));
      } catch (e) {
        console.error('Hero fetch error:', e);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [heroUrl]);

  return { items, loading };
};

export default function HeroBanner() {
  const { items, loading } = useTrending();
  const [active, setActive] = useState(0);
  const [fade, setFade] = useState(true);
  const [barKey, setBarKey] = useState(0);
  const [trailerKey, setTrailerKey] = useState(null);
  const [trailerLoading, setTrailerLoading] = useState(false);

  const navigate = useNavigate();
  const { watchlistIds, toggleWatchlist, ready } = useWatchlist();
  const { openDetails } = useDetailsModal();

  const goTo = useCallback((idx) => {
    setFade(false);
    setTimeout(() => {
      setActive(idx);
      setBarKey(k => k + 1);
      setFade(true);
    }, 240);
  }, []);

  useEffect(() => {
    if (items.length < 2 || trailerKey) return;
    const id = setInterval(() => {
      goTo((active + 1) % items.length);
    }, INTERVAL);
    return () => clearInterval(id);
  }, [active, items.length, goTo, trailerKey]);

  const handleOpenTrailer = async (item) => {
    if (!item?.id) return;
    setTrailerLoading(true);
    try {
      const mediaType = item.media_type === 'tv' ? 'tv' : 'movie';
      const res = await fetch(`${BASE_URL}/${mediaType}/${item.id}/videos?api_key=${API_KEY}`);
      const data = await res.json();
      const yt = (data.results ?? []).find(v => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser'));
      if (yt?.key) {
        setTrailerKey(yt.key);
      } else {
        navigate(toDetailPath(mediaType, item.id, item.title || item.name));
      }
    } catch {
      // Fallback to detail page
    } finally {
      setTrailerLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full h-[80vh] md:h-[88vh] bg-[#15161B] relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-t from-[#15161B] via-[#1C1E26]/40 to-[#15161B]" />
      </div>
    );
  }

  if (!items.length) return null;

  const item = items[active];
  const isTV = item.media_type === 'tv';
  const title = item.title || item.name;
  const year = (item.release_date || item.first_air_date)?.slice(0, 4);
  const rating = item.vote_average ? item.vote_average.toFixed(1) : null;
  const overview = item.overview?.length > 180 ? `${item.overview.slice(0, 180).trim()}…` : item.overview;
  const inWatchlist = ready && watchlistIds.has(String(item.id));
  const rankLabel = String(active + 1).padStart(2, '0');

  const handlePlay = () => {
    const type = isTV ? 'tv' : 'movie';
    const search = isTV ? '?season=1&episode=1' : '';
    navigate(`/watch/${type}/${item.id}${search}`, { state: { from: '/' } });
  };

  const handleDetails = () => {
    openDetails({ id: item.id, type: isTV ? 'tv' : 'movie' });
  };

  const handleWatchlist = () => {
    toggleWatchlist({
      mediaId: item.id,
      type: isTV ? 'tv' : 'movie',
      title,
      poster_path: item.poster_path || null,
      vote_average: item.vote_average || 0,
      release_date: item.release_date || item.first_air_date || null,
    });
  };

  const upNextItems = [1, 2, 3].map(offset => {
    const idx = (active + offset) % items.length;
    return { item: items[idx], idx };
  });

  return (
    <section className="relative w-full h-[78vh] sm:h-[82vh] md:h-[88vh] min-h-[480px] max-h-[860px] overflow-hidden select-none bg-[#15161B]">
      {/* ── Slow Descale Backdrop Artwork ── */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ${fade ? 'opacity-100' : 'opacity-0'}`}
      >
        <img
          key={barKey}
          src={`${BACKDROP}${item.backdrop_path}`}
          alt={title}
          fetchPriority="high"
          decoding="async"
          className="w-full h-full object-cover object-center hero-descale will-change-transform"
        />
      </div>

      {/* ── Cinematic Gradients blending into #15161B ── */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#15161B] via-[#15161B]/45 to-[#15161B]/30 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#15161B]/95 via-[#15161B]/50 to-transparent pointer-events-none" />

      {/* ── Foreground Content Container ── */}
      <div className="relative z-10 max-w-[1600px] mx-auto h-full px-6 sm:px-10 pt-24 pb-12 md:pb-16 flex flex-col justify-end lg:flex-row lg:items-end lg:justify-between gap-8">
        {/* Left: Slide Bars, Meta, Title, Overview, Actions */}
        <div className={`max-w-xl transition-opacity duration-300 ${fade ? 'opacity-100' : 'opacity-0'}`}>
          {/* Slide progress bars */}
          {items.length > 1 && (
            <div className="flex items-center gap-1.5 mb-5">
              {items.map((_, i) => (
                <button
                  key={i}
                  onClick={() => { if (i !== active) goTo(i); }}
                  aria-label={`Slide ${i + 1}`}
                  className="relative h-[3px] w-7 rounded-full overflow-hidden bg-white/20 hover:bg-white/35 transition-colors"
                >
                  {i === active && (
                    <span
                      key={barKey}
                      className="absolute inset-y-0 left-0 bg-[#F5F5F5] rounded-full"
                      style={{ animation: `heroFill ${INTERVAL}ms linear forwards` }}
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
              TRENDING TODAY <span className="text-white/30 mx-1">/</span> <span className="text-[#F5F5F5]">NO. {rankLabel}</span>
            </span>
          </div>

          {/* Title */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-[#F5F5F5] leading-[1.03] tracking-tight mb-3.5 drop-shadow-sm">
            {title}
          </h1>

          {/* Meta */}
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold text-[#969696] mb-4">
            {rating && (
              <span className="flex items-center gap-1 text-[#F5F5F5]">
                <FaStar className="text-[#5FCB87] text-[11px]" />
                {rating}
              </span>
            )}
            {year && (
              <>
                <span className="text-white/25">·</span>
                <span>{year}</span>
              </>
            )}
            <span className="text-white/25">·</span>
            <span>{isTV ? 'Series' : 'Film'}</span>
          </div>

          {/* Description */}
          {overview && (
            <p className="text-[#969696] text-sm leading-relaxed mb-6 line-clamp-3">
              {overview}
            </p>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handlePlay}
              className="flex items-center gap-2 bg-[#F5F5F5] hover:bg-[#84EFAB] text-[#15161B] font-bold px-6 py-2.5 rounded-full text-sm transition-colors duration-200"
            >
              <FaPlay className="text-[11px]" />
              <span>Play</span>
            </button>

            <button
              onClick={handleDetails}
              className="flex items-center gap-1.5 bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-[#F5F5F5] font-semibold px-5 py-2.5 rounded-full text-sm transition-colors duration-200 backdrop-blur-md"
            >
              <span>Details</span>
              <FiArrowUpRight className="text-sm text-[#969696]" />
            </button>

            <button
              onClick={handleWatchlist}
              title={inWatchlist ? 'Remove from Library' : 'Add to Library'}
              className={`w-10 h-10 rounded-full flex items-center justify-center border transition-colors duration-200 backdrop-blur-md ${
                inWatchlist
                  ? 'bg-[#5FCB87]/20 border-[#5FCB87]/50 text-[#5FCB87]'
                  : 'bg-white/[0.08] hover:bg-white/[0.14] border-white/[0.12] text-[#F5F5F5]'
              }`}
            >
              {inWatchlist ? <FaCheck className="text-xs" /> : <FaPlus className="text-xs" />}
            </button>

            <button
              onClick={() => handleOpenTrailer(item)}
              disabled={trailerLoading}
              className="flex items-center gap-2 bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-[#F5F5F5] font-semibold px-5 py-2.5 rounded-full text-sm transition-colors duration-200 backdrop-blur-md"
            >
              <FaFilm className="text-xs text-[#969696]" />
              <span>{trailerLoading ? 'Loading…' : 'Trailer'}</span>
            </button>
          </div>
        </div>

        {/* Right: Up Next Preview List */}
        {items.length > 3 && (
          <div className="hidden lg:flex flex-col gap-2 w-[265px] shrink-0">
            <span className="text-[10px] font-bold tracking-[0.22em] uppercase text-[#969696] mb-1">
              UP NEXT
            </span>
            {upNextItems.map(({ item: nextItem, idx }) => {
              const nextTitle = nextItem.title || nextItem.name;
              const nextNo = String(idx + 1).padStart(2, '0');
              return (
                <button
                  key={nextItem.id}
                  onClick={() => goTo(idx)}
                  className="group flex items-center gap-3 p-1.5 rounded-xl bg-[#1C1E26]/70 hover:bg-[#1C1E26] border border-white/[0.07] hover:border-white/[0.16] backdrop-blur-md text-left transition-colors duration-200"
                >
                  <div className="w-20 aspect-video rounded-lg overflow-hidden shrink-0 bg-[#15161B]">
                    <img
                      src={`${THUMB}${nextItem.backdrop_path}`}
                      alt={nextTitle}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="min-w-0 pr-2">
                    <div className="text-[10px] font-bold text-[#969696] tracking-wider uppercase">
                      No. {nextNo}
                    </div>
                    <div className="text-xs font-semibold text-[#F5F5F5] line-clamp-1">
                      {nextTitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Inline Trailer Modal */}
      {trailerKey && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setTrailerKey(null)}
        >
          <div
            className="relative w-full max-w-4xl aspect-video bg-[#15161B] rounded-2xl overflow-hidden border border-white/10 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setTrailerKey(null)}
              className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-black/70 text-[#F5F5F5] hover:text-[#5FCB87] flex items-center justify-center border border-white/10"
              aria-label="Close trailer"
            >
              <FaTimes />
            </button>
            <iframe
              src={`https://www.youtube.com/embed/${trailerKey}?autoplay=1&rel=0`}
              title="Trailer"
              allow="autoplay; encrypted-media; fullscreen"
              allowFullScreen
              className="w-full h-full border-0"
            />
          </div>
        </div>
      )}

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
