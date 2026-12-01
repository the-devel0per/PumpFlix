import { useState } from 'react';
import { FaPlay, FaPlus, FaCheck, FaEye, FaFilm, FaShareAlt, FaExpandAlt } from 'react-icons/fa';

interface MovieDetailsActionsProps {
  onPlay: () => void;
  inWatchlist: boolean;
  onToggleWatchlist: () => void;
  watched: boolean;
  onToggleWatched: () => void;
  hasTrailer: boolean;
  onPlayTrailer: () => void;
  onShare: () => void;
  onExpand: () => void;
}

export default function MovieDetailsActions({
  onPlay,
  inWatchlist,
  onToggleWatchlist,
  watched,
  onToggleWatched,
  hasTrailer,
  onPlayTrailer,
  onShare,
  onExpand,
}: MovieDetailsActionsProps) {
  const [copied, setCopied] = useState(false);

  const handleShareClick = () => {
    onShare();
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <button
        type="button"
        onClick={onPlay}
        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#F5F5F5] hover:bg-[#84EFAB] text-[#08090B] text-sm font-bold transition-colors"
      >
        <FaPlay className="text-[11px]" />
        <span>Play</span>
      </button>

      <button
        type="button"
        onClick={onToggleWatchlist}
        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold border transition-colors ${
          inWatchlist
            ? 'bg-[#5FCB87]/20 border-[#5FCB87]/50 text-[#5FCB87]'
            : 'bg-[#191A1F] hover:bg-white/10 border-white/[0.1] text-[#F5F5F5]'
        }`}
      >
        {inWatchlist ? <FaCheck className="text-xs" /> : <FaPlus className="text-xs" />}
        <span>{inWatchlist ? 'In Watchlist' : 'Watchlist'}</span>
      </button>

      <button
        type="button"
        onClick={onToggleWatched}
        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold border transition-colors ${
          watched
            ? 'bg-[#5FCB87]/20 border-[#5FCB87]/50 text-[#5FCB87]'
            : 'bg-[#191A1F] hover:bg-white/10 border-white/[0.1] text-[#F5F5F5]'
        }`}
      >
        <FaEye className="text-xs" />
        <span>{watched ? 'Watched' : 'Mark watched'}</span>
      </button>

      {hasTrailer && (
        <button
          type="button"
          onClick={onPlayTrailer}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#191A1F] hover:bg-white/10 border border-white/[0.1] text-[#F5F5F5] text-xs sm:text-sm font-semibold transition-colors"
        >
          <FaFilm className="text-xs text-[#92939A]" />
          <span>Trailer</span>
        </button>
      )}

      <button
        type="button"
        onClick={handleShareClick}
        title="Share title"
        className="w-10 h-10 rounded-full bg-[#191A1F] hover:bg-white/10 border border-white/[0.1] text-[#F5F5F5] flex items-center justify-center transition-colors"
      >
        {copied ? <FaCheck className="text-xs text-[#5FCB87]" /> : <FaShareAlt className="text-xs" />}
      </button>

      <button
        type="button"
        onClick={onExpand}
        title="Open full page"
        className="w-10 h-10 rounded-full bg-[#191A1F] hover:bg-white/10 border border-white/[0.1] text-[#F5F5F5] flex items-center justify-center transition-colors"
      >
        <FaExpandAlt className="text-xs" />
      </button>
    </div>
  );
}
