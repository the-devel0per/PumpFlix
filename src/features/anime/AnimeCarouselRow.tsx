import { useRef, useState, useEffect, useCallback, ReactNode } from 'react';
import { FiArrowLeft, FiArrowRight } from 'react-icons/fi';

interface AnimeCarouselRowProps {
  numberLabel: string;
  title: string;
  subtitle: string;
  ambientGlow?: boolean;
  loading?: boolean;
  skeletonVariant?: 'portrait' | 'landscape';
  children: ReactNode;
}

export default function AnimeCarouselRow({
  numberLabel,
  title,
  subtitle,
  ambientGlow = false,
  loading = false,
  skeletonVariant = 'portrait',
  children,
}: AnimeCarouselRowProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(true);

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 8);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  useEffect(() => {
    updateScrollState();
    const el = scrollRef.current;
    if (!el) return;
    const ro = new ResizeObserver(updateScrollState);
    ro.observe(el);
    return () => ro.disconnect();
  }, [updateScrollState, loading, children]);

  const scrollBy = (dir: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    const amount = Math.max(300, el.clientWidth * 0.78);
    el.scrollBy({ left: dir * amount, behavior: 'smooth' });
  };

  return (
    <section className="relative py-6 sm:py-8">
      {ambientGlow && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-6 h-52 bg-[radial-gradient(ellipse_at_top,rgba(95,203,135,0.08),transparent_68%)]"
        />
      )}

      <div className="relative max-w-[1600px] mx-auto px-4 sm:px-8">
        <div className="flex items-end justify-between gap-4 mb-5">
          <div>
            <div className="text-[11px] font-mono tracking-[0.22em] uppercase text-white/40 mb-1">
              {numberLabel}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#F5F2ED] tracking-tight leading-tight">
              {title}
            </h2>
            <p className="text-xs sm:text-sm text-white/50 mt-0.5">{subtitle}</p>
          </div>

          <div className="hidden sm:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scrollBy(-1)}
              disabled={!canLeft}
              aria-label={`Scroll ${title} left`}
              className="w-9 h-9 rounded-full bg-[#15161B] border border-white/[0.09] hover:border-white/25 disabled:opacity-30 disabled:pointer-events-none text-white/80 hover:text-white flex items-center justify-center transition-colors"
            >
              <FiArrowLeft className="text-sm" />
            </button>
            <button
              type="button"
              onClick={() => scrollBy(1)}
              disabled={!canRight}
              aria-label={`Scroll ${title} right`}
              className="w-9 h-9 rounded-full bg-[#15161B] border border-white/[0.09] hover:border-white/25 disabled:opacity-30 disabled:pointer-events-none text-white/80 hover:text-white flex items-center justify-center transition-colors"
            >
              <FiArrowRight className="text-sm" />
            </button>
          </div>
        </div>

        <div
          ref={scrollRef}
          onScroll={updateScrollState}
          className="flex gap-4 overflow-x-auto hide-scrollbar scroll-smooth pb-2"
        >
          {loading
            ? Array.from({ length: 7 }).map((_, i) => (
                <div
                  key={i}
                  className={`shrink-0 animate-pulse ${
                    skeletonVariant === 'landscape'
                      ? 'w-[270px] sm:w-[310px] md:w-[340px]'
                      : 'w-[156px] sm:w-[178px] md:w-[196px]'
                  }`}
                >
                  <div
                    className={`w-full rounded-xl bg-[#15161B] border border-white/[0.06] ${
                      skeletonVariant === 'landscape' ? 'aspect-video' : 'aspect-[2/3]'
                    }`}
                  />
                  <div className="h-3.5 w-3/4 bg-[#15161B] rounded mt-2.5" />
                  <div className="h-2.5 w-1/2 bg-[#15161B] rounded mt-1.5" />
                </div>
              ))
            : children}
        </div>
      </div>
    </section>
  );
}
