import { useState, useEffect, useRef, useCallback } from 'react';
import PropTypes from 'prop-types';
import { BiChevronLeft, BiChevronRight } from 'react-icons/bi';
import PosterCard from '../../components/PosterCard';
import { fetchTmdbCached, getCachedTmdbSync } from '../../utils/tmdbCache';

const API_KEY = import.meta.env.VITE_TMDB_API || '05bec1b544500997841caac755545ab3';
const BASE_URL = import.meta.env.VITE_BASE_URL || 'https://api.themoviedb.org/3';

const buildTopTenUrl = () => {
  const url = new URL(`${BASE_URL}/trending/all/week`);
  url.searchParams.append('api_key', API_KEY);
  url.searchParams.append('language', 'en-US');
  return url.toString();
};

const filterTopTen = (data) =>
  (data?.results ?? [])
    .filter((i) => i.poster_path && (i.media_type === 'movie' || i.media_type === 'tv'))
    .slice(0, 10);

export default function TopTenSection({ onSelect }) {
  const topTenUrl = buildTopTenUrl();
  const initialCached = getCachedTmdbSync(topTenUrl);
  const [items, setItems] = useState(() => (initialCached ? filterTopTen(initialCached) : []));
  const [loading, setLoading] = useState(() => !initialCached);
  const rowRef = useRef(null);
  const dragRef = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });
  const suppressClickRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const data = await fetchTmdbCached(topTenUrl);
        if (alive) setItems(filterTopTen(data));
      } catch (e) {
        console.error('Top 10 fetch error:', e);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [topTenUrl]);

  const scroll = (dir) => {
    rowRef.current?.scrollBy({ left: dir * 600, behavior: 'smooth' });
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
      <section className="max-w-[1600px] mx-auto px-6 sm:px-10 mb-14">
        <div className="w-16 h-3 bg-white/[0.06] rounded mb-2 animate-pulse" />
        <div className="w-56 h-7 bg-white/[0.06] rounded mb-6 animate-pulse" />
        <div className="flex gap-8 overflow-hidden">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="shrink-0 w-[165px] aspect-[2/3] rounded-xl bg-[#1C1E26] animate-pulse" />
          ))}
        </div>
      </section>
    );
  }

  if (!items.length) return null;

  return (
    <section className="max-w-[1600px] mx-auto mb-14">
      {/* Header */}
      <div className="flex items-end justify-between px-6 sm:px-10 mb-6">
        <div>
          <span className="block text-[10px] font-bold tracking-[0.22em] uppercase text-[#969696] mb-1">
            NO. 01
          </span>
          <h2 className="text-[#F5F5F5] text-2xl sm:text-[26px] font-bold tracking-tight leading-tight">
            Top 10 on PumpFlix
          </h2>
          <p className="text-[#969696] text-xs mt-1">
            The most watched titles right now
          </p>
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

      {/* Horizontal Numbered Row */}
      <div
        ref={rowRef}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseLeave={endDrag}
        className={`flex items-end gap-5 sm:gap-7 overflow-x-auto overflow-y-hidden hide-scrollbar px-6 sm:px-10 pt-3 pb-4 select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {items.map((item, idx) => (
          <div
            key={`${item.media_type}-${item.id}`}
            className="relative flex items-end shrink-0 pl-8 sm:pl-12"
          >
            {/* Oversized outlined rank number behind the poster */}
            <span
              aria-hidden="true"
              className="rank-outline absolute left-0 bottom-[-8px] z-0 font-black leading-[0.82] tracking-tighter text-[92px] sm:text-[120px] lg:text-[135px] pointer-events-none"
            >
              {idx + 1}
            </span>

            {/* 3D Tilt Poster Card */}
            <PosterCard
              item={item}
              onClick={() => {
                if (suppressClickRef.current) return;
                onSelect(item, item.media_type);
              }}
            />
          </div>
        ))}
      </div>
    </section>
  );
}

TopTenSection.propTypes = {
  onSelect: PropTypes.func.isRequired,
};
