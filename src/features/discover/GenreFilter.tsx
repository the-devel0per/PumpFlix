import { useRef } from 'react';
import { BiChevronLeft, BiChevronRight, BiFilterAlt } from 'react-icons/bi';
import { DiscoverGenreItem } from './discoverTypes';

interface GenreFilterProps {
  genres: DiscoverGenreItem[];
  selectedKey: string;
  onSelect: (key: string) => void;
  loading?: boolean;
}

export default function GenreFilter({
  genres,
  selectedKey,
  onSelect,
  loading = false,
}: GenreFilterProps) {
  const rowRef = useRef<HTMLDivElement | null>(null);

  return (
    <div className="py-5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.18em] uppercase text-[#92939A]">
          <BiFilterAlt className="text-[#5FCB87] text-sm" />
          <span>
            FILTER BY GENRE {genres.length > 0 ? `(${genres.length} AVAILABLE)` : ''}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => rowRef.current?.scrollBy({ left: -340, behavior: 'smooth' })}
            aria-label="Scroll genres left"
            className="w-7 h-7 rounded-full bg-[#111216] border border-white/[0.09] hover:border-white/25 text-[#92939A] hover:text-[#F5F5F5] flex items-center justify-center transition-colors"
          >
            <BiChevronLeft />
          </button>
          <button
            type="button"
            onClick={() => rowRef.current?.scrollBy({ left: 340, behavior: 'smooth' })}
            aria-label="Scroll genres right"
            className="w-7 h-7 rounded-full bg-[#111216] border border-white/[0.09] hover:border-white/25 text-[#92939A] hover:text-[#F5F5F5] flex items-center justify-center transition-colors"
          >
            <BiChevronRight />
          </button>
        </div>
      </div>

      <div
        ref={rowRef}
        className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-1"
      >
        <button
          type="button"
          onClick={() => onSelect('all')}
          className={`shrink-0 h-8 px-4 rounded-full text-xs font-semibold border transition-colors ${
            selectedKey === 'all'
              ? 'bg-[#F5F5F5] border-[#F5F5F5] text-[#08090B]'
              : 'bg-[#111216] border-white/[0.09] text-[#92939A] hover:text-[#F5F5F5] hover:border-white/25'
          }`}
        >
          All Genres
        </button>

        {loading && genres.length === 0
          ? Array.from({ length: 10 }).map((_, idx) => (
              <div
                key={idx}
                className="shrink-0 h-8 w-24 rounded-full bg-[#111216] border border-white/[0.06] animate-pulse"
              />
            ))
          : genres.map((g) => {
              const isActive = selectedKey === g.key;
              return (
                <button
                  key={g.key}
                  type="button"
                  onClick={() => onSelect(g.key)}
                  className={`shrink-0 h-8 px-4 rounded-full text-xs font-semibold border transition-colors ${
                    isActive
                      ? 'bg-[#F5F5F5] border-[#F5F5F5] text-[#08090B]'
                      : 'bg-[#111216] border-white/[0.09] text-[#92939A] hover:text-[#F5F5F5] hover:border-white/25'
                  }`}
                >
                  {g.name}
                </button>
              );
            })}
      </div>
    </div>
  );
}
