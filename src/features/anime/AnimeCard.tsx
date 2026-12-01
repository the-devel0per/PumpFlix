import { memo } from 'react';
import { FaStar } from 'react-icons/fa';
import { AnimeSummary } from './animeTypes';
import { formatAnimeTypeLabel } from './animeService';

export type AnimeCardVariant = 'portrait' | 'landscape' | 'landscape-overlay';

interface AnimeCardProps {
  anime: AnimeSummary;
  variant?: AnimeCardVariant;
  showUpcomingMeta?: boolean;
  onSelect: (anime: AnimeSummary) => void;
}

const AnimeCard = memo(({ anime, variant = 'portrait', showUpcomingMeta = false, onSelect }: AnimeCardProps) => {
  const isLandscape = variant === 'landscape' || variant === 'landscape-overlay';
  const imageSrc = isLandscape ? (anime.backdrop || anime.poster) : (anime.poster || anime.backdrop);
  const typeLabel = formatAnimeTypeLabel(anime.format);

  return (
    <button
      type="button"
      onClick={() => onSelect(anime)}
      className={`group text-left shrink-0 focus:outline-none ${
        isLandscape ? 'w-[270px] sm:w-[310px] md:w-[340px]' : 'w-[156px] sm:w-[178px] md:w-[196px]'
      }`}
    >
      <div
        className={`relative w-full overflow-hidden rounded-xl bg-[#15161B] border border-white/[0.08] group-hover:border-white/25 transition-colors ${
          isLandscape ? 'aspect-video' : 'aspect-[2/3]'
        }`}
      >
        {imageSrc ? (
          <img
            src={imageSrc}
            alt={anime.title}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover transition-transform duration-[380ms] ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs text-white/30 px-3 text-center">
            {anime.title}
          </div>
        )}

        {variant === 'landscape-overlay' && (
          <>
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-none" />
            <div className="absolute inset-x-0 bottom-0 p-3.5 pointer-events-none">
              <div className="text-sm sm:text-[15px] font-bold text-[#F5F2ED] leading-snug line-clamp-2 drop-shadow">
                {anime.title}
              </div>
            </div>
          </>
        )}

        {showUpcomingMeta && anime.status === 'NOT_YET_RELEASED' && (
          <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md border border-white/10 text-[10px] font-mono uppercase tracking-wider text-[#84EFAB]">
            Upcoming
          </div>
        )}
      </div>

      <div className="mt-2.5 px-0.5">
        <h3 className="text-[13px] sm:text-sm font-semibold text-[#F5F5F5] truncate group-hover:text-[#5FCB87] transition-colors">
          {anime.title}
        </h3>
        <div className="flex items-center gap-1.5 mt-1 text-[11px] text-white/45 font-mono truncate">
          {anime.rating !== null && (
            <>
              <span className="inline-flex items-center gap-1 text-white/75 font-semibold">
                <FaStar className="text-amber-400 text-[10px]" />
                {anime.rating.toFixed(1)}
              </span>
              <span>/</span>
            </>
          )}
          {showUpcomingMeta && anime.releaseDateLabel ? (
            <>
              <span>{anime.releaseDateLabel}</span>
              <span>/</span>
            </>
          ) : anime.year ? (
            <>
              <span>{anime.year}</span>
              <span>/</span>
            </>
          ) : null}
          <span>{typeLabel}</span>
        </div>
      </div>
    </button>
  );
});

AnimeCard.displayName = 'AnimeCard';

export default AnimeCard;
