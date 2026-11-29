import React, { useState, useEffect, useRef, useCallback } from 'react';
import { BiChevronLeft, BiChevronRight, BiTime } from 'react-icons/bi';
import { getContinueWatchingItems } from '../../utils/continueWatching';
import ContentCard from './ContentCard';

export default function ContinueWatchingRow({ onSelect, accent }) {
  const [items, setItems] = useState(getContinueWatchingItems);
  const rowRef = useRef(null);
  const dragStateRef = useRef({ active: false, startX: 0, startScrollLeft: 0, moved: false });
  const suppressClickRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  // Sync from localStorage
  useEffect(() => {
    const handleSync = () => {
      setItems(getContinueWatchingItems());
    };
    window.addEventListener('pumpflix_cw_update', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('pumpflix_cw_update', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  const scroll = (dir) => {
    const el = rowRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 580, behavior: 'smooth' });
  };

  const onRowMouseDown = useCallback((e) => {
    if (e.button !== 0) return;
    const el = rowRef.current;
    if (!el) return;

    dragStateRef.current = {
      active: true,
      startX: e.pageX,
      startScrollLeft: el.scrollLeft,
      moved: false,
    };
    setIsDragging(true);
  }, []);

  const onRowMouseMove = useCallback((e) => {
    const el = rowRef.current;
    const drag = dragStateRef.current;
    if (!el || !drag.active) return;

    const delta = e.pageX - drag.startX;
    if (Math.abs(delta) > 4) drag.moved = true;
    el.scrollLeft = drag.startScrollLeft - delta;
  }, []);

  const endRowDrag = useCallback(() => {
    const drag = dragStateRef.current;
    if (!drag.active) return;

    drag.active = false;
    suppressClickRef.current = drag.moved;
    setIsDragging(false);

    setTimeout(() => {
      suppressClickRef.current = false;
    }, 0);
  }, []);

  useEffect(() => {
    window.addEventListener('mouseup', endRowDrag);
    return () => window.removeEventListener('mouseup', endRowDrag);
  }, [endRowDrag]);

  if (!items.length) return null;

  return (
    <section className="mb-12 group/row" style={{ overflow: 'visible' }}>
      {/* ── Section header ── */}
      <div className="flex items-center justify-between px-4 sm:px-6 mb-5">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#55f992]/20 text-[#55f992] flex items-center justify-center">
            <BiTime className="text-xl" />
          </div>
          <h2 className="text-white font-bold text-lg md:text-xl tracking-tight">Continue Watching</h2>
        </div>
        <div className="flex items-center gap-2">
          {/* Nav arrows */}
          <div className="flex items-center gap-1 opacity-40 group-hover/row:opacity-100 transition-opacity duration-200">
            <button
              onClick={() => scroll(-1)}
              className="w-8 h-8 rounded-full bg-white/[0.08] hover:bg-[#55f992] hover:text-black flex items-center justify-center text-white transition-all shadow-sm hover:shadow-[#55f992]/30"
            >
              <BiChevronLeft className="text-xl" />
            </button>
            <button
              onClick={() => scroll(1)}
              className="w-8 h-8 rounded-full bg-white/[0.08] hover:bg-[#55f992] hover:text-black flex items-center justify-center text-white transition-all shadow-sm hover:shadow-[#55f992]/30"
            >
              <BiChevronRight className="text-xl" />
            </button>
          </div>
        </div>
      </div>

      {/* ── Card row ── */}
      <div
        ref={rowRef}
        onMouseDown={onRowMouseDown}
        onMouseMove={onRowMouseMove}
        onMouseLeave={endRowDrag}
        className={`flex gap-3 overflow-x-auto hide-scrollbar px-4 sm:px-6 select-none ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        style={{ paddingTop: 24, paddingBottom: 24, marginTop: -16, marginBottom: -16 }}
      >
        {items.map((item) => (
          <div key={`${item.mediaType}-${item.id}`} className="shrink-0" style={{ width: 160 }}>
            <ContentCard
              title={item.title}
              poster={item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : '/placeholder.svg'}
              rating={item.vote_average}
              releaseDate={item.release_date}
              onClick={() => {
                if (suppressClickRef.current) return;
                onSelect(item.id, item.mediaType, item.title, {
                  season: item.season,
                  episode: item.episode,
                });
              }}
              mediaId={item.id}
              mediaType={item.mediaType}
              posterPath={item.poster_path}
              voteAverage={item.vote_average}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
