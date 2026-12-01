import { memo, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaCheck, FaPlay, FaPlus } from 'react-icons/fa';
import { AnimeSummary } from './animeTypes';
import { formatAnimeTypeLabel } from './animeService';
import { useWatchlist } from '../../context/WatchlistContext';
import ContentMetadata from '../../components/ContentMetadata';

export type AnimeCardVariant = 'portrait' | 'landscape' | 'landscape-overlay';

interface AnimeCardProps {
  anime: AnimeSummary;
  variant?: AnimeCardVariant;
  showUpcomingMeta?: boolean;
  onSelect: (anime: AnimeSummary) => void;
}

const AnimeCard = memo(
  ({ anime, variant = 'landscape', showUpcomingMeta = false, onSelect }: AnimeCardProps) => {
    const navigate = useNavigate();
    const location = useLocation();
    const { watchlistIds, toggleWatchlist, ready } = useWatchlist();

    const isLandscape = variant === 'landscape' || variant === 'landscape-overlay';
    const imageSrc = isLandscape ? anime.backdrop || anime.poster : anime.poster || anime.backdrop;
    const typeLabel = formatAnimeTypeLabel(anime.format);
    const inWatchlist =
      ready && (watchlistIds.has(`anime_${anime.id}`) || watchlistIds.has(String(anime.id)));

    const handleWatchlist = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        toggleWatchlist({
          id: `anime_${anime.id}`,
          mediaId: `anime_${anime.id}`,
          anilistId: anime.id,
          media_type: 'anime',
          title: anime.title,
          poster_path: anime.poster,
          backdrop_path: anime.backdrop,
          vote_average: anime.rating || 0,
          release_date: anime.year ? `${anime.year}-01-01` : null,
        });
      },
      [anime, toggleWatchlist]
    );

    const handlePlay = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        navigate(`/watch/anime/${anime.id}?episode=1`, {
          state: {
            from: location.pathname + location.search,
            animeMeta: {
              id: anime.id,
              title: anime.title,
              poster_path: anime.poster,
              backdrop_path: anime.backdrop,
              vote_average: anime.rating,
              release_date: anime.year ? `${anime.year}-01-01` : null,
            },
          },
        });
      },
      [anime, navigate, location.pathname, location.search]
    );

    return (
      <div
        onClick={() => onSelect(anime)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(anime);
          }
        }}
        className={`group shrink-0 cursor-pointer focus:outline-none ${
          isLandscape ? 'w-[240px] sm:w-[275px] md:w-[295px]' : 'w-[145px] sm:w-[165px]'
        }`}
      >
        {/* Fixed outer container — NEVER scales or shifts */}
        <div
          className={`relative w-full rounded-xl overflow-hidden bg-[#1C1E26] border border-white/[0.08] ${
            isLandscape ? 'aspect-video' : 'aspect-[2/3]'
          }`}
        >
          {/* Inner image ONLY scales on hover */}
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

          {/* Subtle bottom vignette (identical to MovieCard) */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-60 group-hover:opacity-85 transition-opacity duration-300 pointer-events-none" />

          {variant === 'landscape-overlay' && (
            <div className="absolute inset-x-0 bottom-0 p-3 pointer-events-none">
              <div className="text-sm font-bold text-[#F5F5F5] leading-snug line-clamp-2 drop-shadow">
                {anime.title}
              </div>
            </div>
          )}

          {showUpcomingMeta && anime.status === 'NOT_YET_RELEASED' && (
            <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#5FCB87] text-[#15161B] text-[10px] font-bold tracking-tight">
              Upcoming
            </span>
          )}

          {/* Bottom-right subtle action buttons on hover (identical to MovieCard) */}
          <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <button
              type="button"
              onClick={handleWatchlist}
              title={inWatchlist ? 'Remove from Library' : 'Add to Library'}
              className={`w-8 h-8 rounded-full flex items-center justify-center border backdrop-blur-md transition-colors ${
                inWatchlist
                  ? 'bg-[#5FCB87] border-[#5FCB87] text-[#15161B]'
                  : 'bg-[#15161B]/80 border-white/20 text-[#F5F5F5] hover:border-[#5FCB87] hover:text-[#5FCB87]'
              }`}
            >
              {inWatchlist ? <FaCheck className="text-[10px]" /> : <FaPlus className="text-[10px]" />}
            </button>
            <button
              type="button"
              onClick={handlePlay}
              title="Play Now"
              className="w-8 h-8 rounded-full bg-[#F5F5F5] hover:bg-[#84EFAB] text-[#15161B] flex items-center justify-center transition-colors"
            >
              <FaPlay className="text-[10px] ml-0.5" />
            </button>
          </div>
        </div>

        <ContentMetadata
          title={anime.title}
          rating={anime.rating}
          year={showUpcomingMeta && anime.releaseDateLabel ? anime.releaseDateLabel : anime.year}
          mediaType="tv"
          extra={typeLabel}
        />
      </div>
    );
  }
);

AnimeCard.displayName = 'AnimeCard';

export default AnimeCard;
