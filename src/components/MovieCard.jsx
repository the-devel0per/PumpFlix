import { memo, useCallback } from 'react';
import PropTypes from 'prop-types';
import { useNavigate } from 'react-router-dom';
import { FaPlay, FaPlus, FaCheck } from 'react-icons/fa';
import { useWatchlist } from '../context/WatchlistContext';
import ContentMetadata from './ContentMetadata';

const BACKDROP_BASE = 'https://image.tmdb.org/t/p/w780';
const POSTER_BASE = 'https://image.tmdb.org/t/p/w500';

function MovieCard({ item, mediaType, badgeText, matchPercent, onClick }) {
  const navigate = useNavigate();
  const { watchlistIds, toggleWatchlist, ready } = useWatchlist();

  const id = item.id ?? item.mediaId;
  const type = item.media_type ?? item.mediaType ?? mediaType ?? 'movie';
  const title = item.title || item.name || 'Untitled';
  const release = item.release_date || item.first_air_date;
  const year = release ? release.slice(0, 4) : null;
  const inWatchlist = ready && !!id && watchlistIds.has(String(id));

  const imageSrc = item.backdrop_path
    ? `${BACKDROP_BASE}${item.backdrop_path}`
    : item.poster_path
      ? `${POSTER_BASE}${item.poster_path}`
      : '/placeholder.svg';

  const handleWatchlist = useCallback((e) => {
    e.stopPropagation();
    if (!id) return;
    toggleWatchlist({
      mediaId: id,
      type,
      title,
      poster_path: item.poster_path || null,
      backdrop_path: item.backdrop_path || null,
      vote_average: item.vote_average || 0,
      release_date: release || null,
    });
  }, [id, type, title, item.poster_path, item.backdrop_path, item.vote_average, release, toggleWatchlist]);

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.();
        }
      }}
      className="group w-[240px] sm:w-[275px] md:w-[295px] shrink-0 cursor-pointer focus:outline-none"
    >
      {/* Fixed outer container — NEVER scales or shifts */}
      <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-[#1C1E26] border border-white/[0.08]">
        {/* Inner image ONLY scales on hover */}
        <img
          src={imageSrc}
          alt={title}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover transition-transform duration-[380ms] ease-out group-hover:scale-[1.04]"
        />

        {/* Subtle bottom vignette */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-60 group-hover:opacity-85 transition-opacity duration-300 pointer-events-none" />

        {/* Top-left badge (Match % or New release) */}
        {matchPercent ? (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-[#F5F5F5] text-[#15161B] text-[10px] font-bold tracking-tight">
            {matchPercent}% Match
          </span>
        ) : badgeText ? (
          <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#5FCB87] text-[#15161B] text-[10px] font-bold tracking-tight">
            {badgeText}
          </span>
        ) : null}

        {/* Bottom-right subtle action buttons on hover */}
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
            onClick={(e) => {
              e.stopPropagation();
              if (!id) return;
              const watchType = type === 'tv' ? 'tv' : 'movie';
              const search = watchType === 'tv' ? '?season=1&episode=1' : '';
              navigate(`/watch/${watchType}/${id}${search}`, { state: { from: '/' } });
            }}
            title="Play Now"
            className="w-8 h-8 rounded-full bg-[#F5F5F5] hover:bg-[#84EFAB] text-[#15161B] flex items-center justify-center transition-colors"
          >
            <FaPlay className="text-[10px] ml-0.5" />
          </button>
        </div>
      </div>

      <ContentMetadata
        title={title}
        rating={item.vote_average}
        year={year}
        mediaType={type}
      />
    </div>
  );
}

MovieCard.propTypes = {
  item: PropTypes.object.isRequired,
  mediaType: PropTypes.string,
  badgeText: PropTypes.string,
  matchPercent: PropTypes.number,
  onClick: PropTypes.func,
};

export default memo(MovieCard);
