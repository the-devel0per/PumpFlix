import { FaStar } from 'react-icons/fa';
import AnimeCarouselRow from './AnimeCarouselRow';
import { AnimeSummary } from './animeTypes';
import { formatAnimeTypeLabel } from './animeService';

interface AnimeTopTenRowProps {
  items: AnimeSummary[];
  loading?: boolean;
  onSelect: (anime: AnimeSummary) => void;
}

export default function AnimeTopTenRow({ items, loading = false, onSelect }: AnimeTopTenRowProps) {
  return (
    <AnimeCarouselRow
      numberLabel="NO. 01"
      title="Top 10 anime"
      subtitle="The most watched series this week"
      ambientGlow
      loading={loading}
      skeletonVariant="portrait"
    >
      {items.slice(0, 10).map((anime, idx) => (
        <button
          key={anime.id}
          type="button"
          onClick={() => onSelect(anime)}
          className="group relative flex items-end shrink-0 pl-10 sm:pl-12 md:pl-14 pr-2 text-left focus:outline-none"
        >
          {/* Oversized outlined ranking number positioned behind left edge of poster */}
          <span
            aria-hidden="true"
            style={{
              WebkitTextStroke: '1.5px rgba(255,255,255,0.28)',
              color: 'transparent',
            }}
            className="absolute left-0 bottom-8 sm:bottom-9 font-black text-[104px] sm:text-[124px] md:text-[144px] leading-[0.82] select-none pointer-events-none z-0 tracking-tighter transition-all duration-300 group-hover:opacity-90"
          >
            {idx + 1}
          </span>

          <div className="relative z-10 w-[138px] sm:w-[156px] md:w-[174px]">
            <div className="w-full aspect-[2/3] rounded-xl overflow-hidden bg-[#15161B] border border-white/[0.08] group-hover:border-white/25 transition-colors shadow-xl shadow-black/50">
              {anime.poster && (
                <img
                  src={anime.poster}
                  alt={anime.title}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover transition-transform duration-[380ms] ease-out group-hover:scale-[1.04]"
                />
              )}
            </div>

            <div className="mt-2 px-0.5">
              <div className="text-xs sm:text-[13px] font-semibold text-[#F5F5F5] truncate group-hover:text-[#5FCB87] transition-colors">
                {anime.title}
              </div>
              <div className="flex items-center gap-1.5 mt-0.5 text-[11px] font-mono text-white/45 truncate">
                {anime.rating !== null && (
                  <>
                    <span className="inline-flex items-center gap-1 text-white/75 font-semibold">
                      <FaStar className="text-amber-400 text-[10px]" />
                      {anime.rating.toFixed(1)}
                    </span>
                    <span>/</span>
                  </>
                )}
                {anime.year && (
                  <>
                    <span>{anime.year}</span>
                    <span>/</span>
                  </>
                )}
                <span>{formatAnimeTypeLabel(anime.format)}</span>
              </div>
            </div>
          </div>
        </button>
      ))}
    </AnimeCarouselRow>
  );
}
