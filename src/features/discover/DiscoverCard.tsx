import { memo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaPlay, FaPlus, FaCheck, FaStar } from 'react-icons/fa';
import { DiscoverMediaItem } from './discoverTypes';
import { useWatchlist } from '../../context/WatchlistContext';
import { useDetailsModal } from '../../context/DetailsModalContext';

const POSTER_BASE = 'https://image.tmdb.org/t/p/w342';
const SIXTY_DAYS_MS = 60 * 24 * 60 * 60 * 1000;

interface DiscoverCardProps {
  item: DiscoverMediaItem;
}

const isRecentRelease = (dateStr?: string): boolean => {
  if (!dateStr) return false;
  const parsed = Date.parse(dateStr);
  if (Number.isNaN(parsed)) return false;
  const now = Date.now();
  return parsed <= now && now - parsed <= SIXTY_DAYS_MS;
};

function DiscoverCard({ item }: DiscoverCardProps) {
  const navigate = useNavigate();
  const { watchlistIds, toggleWatchlist, ready } = useWatchlist();
  const { openDetails } = useDetailsModal();

  const type = item.media_type === 'tv' ? 'tv' : 'movie';
  const title = item.title || item.name || 'Untitled';
  const release = item.release_date || item.first_air_date;
  const year = release ? release.slice(0, 4) : null;
  const ratingStr =
    typeof item.vote_average === 'number' && item.vote_average > 0
      ? item.vote_average.toFixed(1)
      : null;
  const showNewBadge = isRecentRelease(release);
  const inWatchlist = ready && watchlistIds.has(String(item.id));

  const openDetailsModal = useCallback(() => {
    openDetails({ id: item.id, type });
  }, [openDetails, type, item.id]);

  const handlePlay = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      navigate(`/watch/${type}/${item.id}${type === 'tv' ? '?season=1&episode=1' : ''}`, {
        state: { from: '/discover' },
      });
    },
    [navigate, type, item.id]
  );

  const handleWatchlist = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      toggleWatchlist({
        mediaId: item.id,
        type,
        title,
        poster_path: item.poster_path || null,
        backdrop_path: item.backdrop_path || null,
        vote_average: item.vote_average || 0,
        release_date: release || null,
      });
    },
    [toggleWatchlist, item, type, title, release]
  );

  return (
    <div
      onClick={openDetailsModal}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openDetailsModal();
        }
      }}
      className="group cursor-pointer focus:outline-none"
    >
      {/* Fixed outer container — NEVER scales, lifts, or shifts */}
      <div className="relative w-full aspect-[2/3] rounded-2xl overflow-hidden bg-[#111216] border border-white/[0.09]">
        <img
          src={item.poster_path ? `${POSTER_BASE}${item.poster_path}` : '/placeholder.svg'}
          alt={title}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover transition-transform duration-[360ms] ease-out group-hover:scale-[1.04]"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-45 group-hover:opacity-85 transition-opacity duration-300 pointer-events-none" />

        {showNewBadge && (
          <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#5FCB87] text-[#08090B] text-[10px] font-bold tracking-tight">
            New Release
          </span>
        )}

        {/* Quick actions on hover */}
        <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <button
            type="button"
            onClick={handleWatchlist}
            title={inWatchlist ? 'Remove from Library' : 'Add to Library'}
            className={`w-8 h-8 rounded-full flex items-center justify-center border transition-colors ${
              inWatchlist
                ? 'bg-[#5FCB87] border-[#5FCB87] text-[#08090B]'
                : 'bg-[#111216]/85 border-white/20 text-[#F5F5F5] hover:border-[#5FCB87] hover:text-[#5FCB87]'
            }`}
          >
            {inWatchlist ? <FaCheck className="text-[10px]" /> : <FaPlus className="text-[10px]" />}
          </button>

          <button
            type="button"
            onClick={handlePlay}
            title="Play Now"
            className="w-8 h-8 rounded-full bg-[#F5F5F5] hover:bg-[#84EFAB] text-[#08090B] flex items-center justify-center transition-colors"
          >
            <FaPlay className="text-[10px] ml-0.5" />
          </button>
        </div>
      </div>

      {/* Metadata below poster */}
      <div className="pt-2.5 px-0.5">
        <h3 className="text-[#F5F5F5] text-sm font-semibold leading-snug line-clamp-1">
          {title}
        </h3>
        <div className="flex items-center gap-1.5 mt-1 text-xs text-[#92939A]">
          {ratingStr && (
            <>
              <span className="inline-flex items-center gap-1 text-[#F5F5F5]/90 font-medium">
                <FaStar className="text-[#5FCB87] text-[10px]" />
                {ratingStr}
              </span>
              <span className="text-white/20">/</span>
            </>
          )}
          {year && (
            <>
              <span>{year}</span>
              <span className="text-white/20">/</span>
            </>
          )}
          <span>{type === 'tv' ? 'Series' : 'Film'}</span>
        </div>
      </div>
    </div>
  );
}

export default memo(DiscoverCard);
