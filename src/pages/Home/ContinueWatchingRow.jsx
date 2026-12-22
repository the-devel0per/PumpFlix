import { useState, useEffect, useRef, useCallback } from 'react';
import PropTypes from 'prop-types';
import { useNavigate } from 'react-router-dom';
import { BiChevronLeft, BiChevronRight } from 'react-icons/bi';
import { getContinueWatchingItems } from '../../utils/continueWatching';
import ContentMetadata from '../../components/ContentMetadata';

const BACKDROP_BASE = 'https://image.tmdb.org/t/p/w780';
const POSTER_BASE = 'https://image.tmdb.org/t/p/w500';

export default function ContinueWatchingRow({ onSelect }) {
  const navigate = useNavigate();
  const [items, setItems] = useState(getContinueWatchingItems);
  const rowRef = useRef(null);
  const dragRef = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });
  const suppressClickRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const handleSync = () => setItems(getContinueWatchingItems());
    window.addEventListener('pumpflix_cw_update', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('pumpflix_cw_update', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  const scroll = (dir) => {
    rowRef.current?.scrollBy({ left: dir * 580, behavior: 'smooth' });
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

  if (!items.length) return null;

  return (
    <section className="max-w-[1600px] mx-auto mb-14">
      {/* Header */}
      <div className="flex items-end justify-between px-6 sm:px-10 mb-6">
        <div>
          <span className="block text-[10px] font-bold tracking-[0.22em] uppercase text-[#969696] mb-1">
            YOUR QUEUE
          </span>
          <div className="flex items-center gap-2.5">
            <h2 className="text-[#F5F5F5] text-2xl sm:text-[26px] font-bold tracking-tight leading-tight">
              Continue Watching
            </h2>
            <span className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#5FCB87]/15 border border-[#5FCB87]/35 text-[#5FCB87] text-[11px] font-bold">
              {items.length}
            </span>
          </div>
          <p className="text-[#969696] text-xs mt-1">
            Pick up right where you left off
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
        className={`flex gap-4 overflow-x-auto overflow-y-hidden hide-scrollbar px-6 sm:px-10 select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {items.map((item) => {
          const resolveImg = (path, base) =>
            path ? (path.startsWith('http') ? path : `${base}${path}`) : null;
          const img =
            resolveImg(item.backdrop_path, BACKDROP_BASE) ||
            resolveImg(item.poster_path, POSTER_BASE) ||
            '/placeholder.svg';
          const progress = item.progress ?? (item.mediaType === 'tv' ? 42 : 32);
          const year = item.release_date ? item.release_date.slice(0, 4) : null;
          const resumeLabel = (item.mediaType === 'tv' || item.mediaType === 'anime') && item.season && item.episode
            ? `S${item.season} E${item.episode} · Resume`
            : 'Resume';

          return (
            <div
              key={`${item.mediaType}-${item.id}`}
              onClick={() => {
                if (suppressClickRef.current) return;
                const type = item.mediaType === 'tv' || item.isTv ? 'tv' : item.mediaType === 'anime' || item.isAnime ? 'anime' : 'movie';
                const params = new URLSearchParams();
                if (type === 'tv' && item.season) params.set('season', String(item.season));
                if ((type === 'tv' || type === 'anime') && item.episode) params.set('episode', String(item.episode));
                if (item.currentTime > 5 && !item.completed) params.set('t', String(Math.floor(item.currentTime)));
                const qs = params.toString();
                navigate(`/watch/${type}/${item.id}${qs ? `?${qs}` : ''}`, { state: { from: '/' } });
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(item, item.mediaType);
                }
              }}
              className="group w-[240px] sm:w-[275px] md:w-[295px] shrink-0 cursor-pointer focus:outline-none"
            >
              {/* Fixed outer card — image-only zoom inside */}
              <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-[#1C1E26] border border-white/[0.08]">
                <img
                  src={img}
                  alt={item.title}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover transition-transform duration-[380ms] ease-out group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent pointer-events-none" />

                {/* Bottom-right progress percent */}
                <span className="absolute bottom-2.5 right-2.5 text-[11px] font-semibold text-[#F5F5F5]/90 bg-black/55 px-1.5 py-0.5 rounded">
                  {progress}%
                </span>

                {/* Progress bar attached to bottom */}
                <div className="absolute bottom-0 inset-x-0 h-[3px] bg-white/20">
                  <div
                    className="h-full bg-[#5FCB87] transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              <ContentMetadata
                title={item.title}
                year={year}
                mediaType={item.mediaType}
                extra={resumeLabel}
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}

ContinueWatchingRow.propTypes = {
  onSelect: PropTypes.func.isRequired,
};
