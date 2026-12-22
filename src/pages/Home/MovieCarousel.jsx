import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import PropTypes from 'prop-types';
import { useInView } from 'react-intersection-observer';
import { BiChevronLeft, BiChevronRight } from 'react-icons/bi';
import MovieCard from '../../components/MovieCard';
import { fetchTmdbCached, getCachedTmdbSync } from '../../utils/tmdbCache';

const API_KEY = import.meta.env.VITE_TMDB_API || '05bec1b544500997841caac755545ab3';
const BASE_URL = import.meta.env.VITE_BASE_URL || 'https://api.themoviedb.org/3';

const filterCarouselItems = (data) =>
  (data?.results ?? [])
    .filter((i) => i.backdrop_path || i.poster_path)
    .slice(0, 18);

export default function MovieCarousel({
  numberLabel,
  title,
  subtitle,
  endpoint,
  params = {},
  mediaType = 'movie',
  showNewBadge = false,
  onSelect,
}) {
  const paramsKey = JSON.stringify(params);
  const requestUrl = useMemo(() => {
    const url = new URL(`${BASE_URL}${endpoint}`);
    url.searchParams.append('api_key', API_KEY);
    url.searchParams.append('language', 'en-US');
    url.searchParams.append('page', '1');
    const parsedParams = JSON.parse(paramsKey);
    Object.entries(parsedParams).forEach(([k, v]) => {
      if (v !== undefined && v !== null) url.searchParams.append(k, String(v));
    });
    return url.toString();
  }, [endpoint, paramsKey]);

  const initialCached = getCachedTmdbSync(requestUrl);
  const [items, setItems] = useState(() => (initialCached ? filterCarouselItems(initialCached) : []));
  const [loading, setLoading] = useState(() => !initialCached);
  const rowRef = useRef(null);
  const dragRef = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });
  const suppressClickRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  const { ref: inViewRef, inView } = useInView({
    triggerOnce: true,
    rootMargin: '400px 0px',
    skip: Boolean(initialCached),
  });

  useEffect(() => {
    if (!inView && !initialCached) return;
    let alive = true;
    if (!initialCached) setLoading(true);
    (async () => {
      try {
        const data = await fetchTmdbCached(requestUrl);
        if (alive) setItems(filterCarouselItems(data));
      } catch (e) {
        console.error(`Carousel fetch error (${title}):`, e);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [requestUrl, title, inView, initialCached]);

  const scroll = (dir) => {
    rowRef.current?.scrollBy({ left: dir * 640, behavior: 'smooth' });
  };

  const onMouseDown = useCallback((e) => {
    if (e.button !== 0 || !rowRef.current) return;
    dragRef.current = { active: true, startX: e.pageX, scrollLeft: rowRef.current.scrollLeft, moved: false };
    setIsDragging(true);
  }, []);

  const onMouseMove = useCallback((e) => {
    if (!dragRef.current.active || !rowRef.current) return;
    const delta = e.pageX - dragRef.current.startX;
    if (Math.abs(delta) > 4) dragRef.current.moved = true;
    rowRef.current.scrollLeft = dragRef.current.scrollLeft - delta;
  }, []);

  const endDrag = useCallback(() => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    suppressClickRef.current = dragRef.current.moved;
    setIsDragging(false);
    setTimeout(() => { suppressClickRef.current = false; }, 0);
  }, []);

  useEffect(() => {
    window.addEventListener('mouseup', endDrag);
    return () => window.removeEventListener('mouseup', endDrag);
  }, [endDrag]);

  if (loading) {
    return (
      <section ref={inViewRef} className="max-w-[1600px] mx-auto px-6 sm:px-10 mb-14">
        <div className="w-16 h-3 bg-white/[0.06] rounded mb-2 animate-pulse" />
        <div className="w-60 h-7 bg-white/[0.06] rounded mb-5 animate-pulse" />
        <div className="flex gap-4 overflow-hidden">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="shrink-0 w-[295px] aspect-video rounded-xl bg-[#1C1E26] animate-pulse" />
          ))}
        </div>
      </section>
    );
  }

  if (!items.length) return null;

  return (
    <section className="max-w-[1600px] mx-auto mb-14">
      {/* Header */}
      <div className="flex items-end justify-between px-6 sm:px-10 mb-5">
        <div>
          {numberLabel && (
            <span className="block text-[10px] font-bold tracking-[0.22em] uppercase text-[#969696] mb-1">
              {numberLabel}
            </span>
          )}
          <h2 className="text-[#F5F5F5] text-2xl sm:text-[26px] font-bold tracking-tight leading-tight">
            {title}
          </h2>
          {subtitle && (
            <p className="text-[#969696] text-xs mt-1">{subtitle}</p>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => scroll(-1)}
            aria-label="Scroll left"
            className="w-8 h-8 rounded-full bg-[#1C1E26] border border-white/[0.08] hover:border-white/20 text-[#969696] hover:text-[#F5F5F5] flex items-center justify-center transition-colors"
          >
            <BiChevronLeft className="text-lg" />
          </button>
          <button
            onClick={() => scroll(1)}
            aria-label="Scroll right"
            className="w-8 h-8 rounded-full bg-[#1C1E26] border border-white/[0.08] hover:border-white/20 text-[#969696] hover:text-[#F5F5F5] flex items-center justify-center transition-colors"
          >
            <BiChevronRight className="text-lg" />
          </button>
        </div>
      </div>

      {/* Horizontal Landscape Row */}
      <div
        ref={rowRef}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseLeave={endDrag}
        className={`flex gap-4 overflow-x-auto overflow-y-hidden hide-scrollbar px-6 sm:px-10 select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {items.map((item, idx) => {
          const itemType = item.media_type ?? mediaType;
          const isNew = showNewBadge && idx < 3;
          return (
            <MovieCard
              key={`${itemType}-${item.id}`}
              item={item}
              mediaType={itemType}
              badgeText={isNew ? 'New release' : undefined}
              onClick={() => {
                if (suppressClickRef.current) return;
                onSelect(item, itemType);
              }}
            />
          );
        })}
      </div>
    </section>
  );
}

MovieCarousel.propTypes = {
  numberLabel: PropTypes.string,
  title: PropTypes.string.isRequired,
  subtitle: PropTypes.string,
  endpoint: PropTypes.string.isRequired,
  params: PropTypes.object,
  mediaType: PropTypes.oneOf(['movie', 'tv', 'all']),
  showNewBadge: PropTypes.bool,
  onSelect: PropTypes.func.isRequired,
};
