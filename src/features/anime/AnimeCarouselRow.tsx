import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { BiChevronLeft, BiChevronRight } from 'react-icons/bi';

interface AnimeCarouselRowProps {
  numberLabel: string;
  title: string;
  subtitle: string;
  loading?: boolean;
  skeletonVariant?: 'portrait' | 'landscape';
  children: ReactNode;
}

export default function AnimeCarouselRow({
  numberLabel,
  title,
  subtitle,
  loading = false,
  skeletonVariant = 'landscape',
  children,
}: AnimeCarouselRowProps) {
  const rowRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });
  const suppressClickRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  const scroll = (dir: -1 | 1) => {
    rowRef.current?.scrollBy({ left: dir * 640, behavior: 'smooth' });
  };

  const onMouseDown = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !rowRef.current) return;
    dragRef.current = {
      active: true,
      startX: e.pageX,
      scrollLeft: rowRef.current.scrollLeft,
      moved: false,
    };
    setIsDragging(true);
  }, []);

  const onMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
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
    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 0);
  }, []);

  useEffect(() => {
    window.addEventListener('mouseup', endDrag);
    return () => window.removeEventListener('mouseup', endDrag);
  }, [endDrag]);

  if (loading) {
    return (
      <section className="max-w-[1600px] mx-auto px-6 sm:px-10 mb-14">
        <div className="w-16 h-3 bg-white/[0.06] rounded mb-2 animate-pulse" />
        <div className="w-60 h-7 bg-white/[0.06] rounded mb-5 animate-pulse" />
        <div className="flex gap-4 overflow-hidden">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className={`shrink-0 rounded-xl bg-[#1C1E26] animate-pulse ${
                skeletonVariant === 'landscape'
                  ? 'w-[295px] aspect-video'
                  : 'w-[165px] aspect-[2/3]'
              }`}
            />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-[1600px] mx-auto mb-14">
      {/* Header (identical to MovieCarousel) */}
      <div className="flex items-end justify-between px-6 sm:px-10 mb-5">
        <div>
          <span className="block text-[10px] font-bold tracking-[0.22em] uppercase text-[#969696] mb-1">
            {numberLabel}
          </span>
          <h2 className="text-[#F5F5F5] text-2xl sm:text-[26px] font-bold tracking-tight leading-tight">
            {title}
          </h2>
          <p className="text-[#969696] text-xs mt-1">{subtitle}</p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => scroll(-1)}
            aria-label={`Scroll ${title} left`}
            className="w-8 h-8 rounded-full bg-[#1C1E26] border border-white/[0.08] hover:border-white/20 text-[#969696] hover:text-[#F5F5F5] flex items-center justify-center transition-colors"
          >
            <BiChevronLeft className="text-lg" />
          </button>
          <button
            type="button"
            onClick={() => scroll(1)}
            aria-label={`Scroll ${title} right`}
            className="w-8 h-8 rounded-full bg-[#1C1E26] border border-white/[0.08] hover:border-white/20 text-[#969696] hover:text-[#F5F5F5] flex items-center justify-center transition-colors"
          >
            <BiChevronRight className="text-lg" />
          </button>
        </div>
      </div>

      {/* Horizontal Row with drag-to-scroll */}
      <div
        ref={rowRef}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseLeave={endDrag}
        onClickCapture={(e) => {
          if (suppressClickRef.current) e.stopPropagation();
        }}
        className={`flex gap-4 overflow-x-auto overflow-y-hidden hide-scrollbar px-6 sm:px-10 select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {children}
      </div>
    </section>
  );
}
