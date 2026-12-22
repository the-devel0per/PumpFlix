import { useState, useEffect, useRef, useCallback } from 'react';
import PropTypes from 'prop-types';
import { BiChevronLeft, BiChevronRight } from 'react-icons/bi';
import MovieCard from '../../components/MovieCard';
import { useWatchlist } from '../../context/WatchlistContext';
import { getContinueWatchingItems } from '../../utils/continueWatching';

const API_KEY = import.meta.env.VITE_TMDB_API || '05bec1b544500997841caac755545ab3';
const BASE_URL = import.meta.env.VITE_BASE_URL || 'https://api.themoviedb.org/3';

async function fetchRecsForItem(mediaType, mediaId, count = 8) {
  try {
    const url = new URL(`${BASE_URL}/${mediaType}/${mediaId}/recommendations`);
    url.searchParams.append('api_key', API_KEY);
    url.searchParams.append('language', 'en-US');
    const res = await fetch(url);
    if (!res.ok) return [];
    const data = await res.json();
    return (data.results ?? [])
      .filter(i => i.backdrop_path || i.poster_path)
      .slice(0, count)
      .map(i => ({ ...i, media_type: mediaType }));
  } catch {
    return [];
  }
}

async function buildPersonalisedFeed(watchlistItems, seedCount = 3) {
  const cwItems = getContinueWatchingItems().slice(0, seedCount);
  const seeds = [...cwItems];

  for (const wl of (watchlistItems ?? [])) {
    if (seeds.length >= seedCount) break;
    if (!seeds.find(s => s.id === (wl.mediaId || wl.id))) {
      seeds.push({ id: wl.mediaId || wl.id, mediaType: wl.type || wl.mediaType || 'movie', title: wl.title });
    }
  }

  if (seeds.length === 0) return { items: [], seedTitle: '' };

  const rawTitle = (seeds[0].title || seeds[0].name || '').replace(/\s*-\s*S\d+E\d+.*$/, '');

  const recArrays = await Promise.all(
    seeds.map(s => fetchRecsForItem(s.mediaType || 'movie', s.id, 8))
  );

  const seen = new Set();
  const merged = [];
  for (const arr of recArrays) {
    for (const item of arr) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      merged.push(item);
    }
  }

  return { items: merged.slice(0, 20), seedTitle: rawTitle };
}

export default function PersonalizedRow({ onSelect }) {
  const [items, setItems] = useState([]);
  const [seedTitle, setSeedTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const { watchlistItems } = useWatchlist();

  const rowRef = useRef(null);
  const dragRef = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });
  const suppressClickRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    buildPersonalisedFeed(watchlistItems)
      .then(({ items: feed, seedTitle: title }) => {
        if (cancelled) return;
        setItems(feed);
        setSeedTitle(title);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [watchlistItems]);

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

  if (loading || !items.length) return null;

  return (
    <section className="max-w-[1600px] mx-auto mb-14">
      {/* Header */}
      <div className="flex items-end justify-between px-6 sm:px-10 mb-5">
        <div>
          <span className="block text-[10px] font-bold tracking-[0.22em] uppercase text-[#969696] mb-1">
            FOR YOU — BECAUSE YOU WATCHED
          </span>
          <h2 className="text-[#F5F5F5] text-2xl sm:text-[26px] font-bold tracking-tight leading-tight">
            {seedTitle || 'Recommended'}
          </h2>
          <p className="text-[#969696] text-xs mt-1">
            Titles with a similar mood, story and pace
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

      {/* Horizontal Landscape Row */}
      <div
        ref={rowRef}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseLeave={endDrag}
        className={`flex gap-4 overflow-x-auto hide-scrollbar px-6 sm:px-10 select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {items.map((item, idx) => {
          const match = Math.max(54, 98 - idx * 3);
          return (
            <MovieCard
              key={`${item.media_type}-${item.id}`}
              item={item}
              mediaType={item.media_type}
              matchPercent={idx === 0 ? 100 : match}
              onClick={() => {
                if (suppressClickRef.current) return;
                onSelect(item, item.media_type);
              }}
            />
          );
        })}
      </div>
    </section>
  );
}

PersonalizedRow.propTypes = {
  onSelect: PropTypes.func.isRequired,
};
