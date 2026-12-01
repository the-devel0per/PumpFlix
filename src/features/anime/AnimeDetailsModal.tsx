import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  FaBookmark,
  FaCheck,
  FaPlay,
  FaRegBookmark,
  FaShareAlt,
  FaStar,
  FaTv,
} from 'react-icons/fa';
import { FiArrowRight, FiMaximize2, FiMinimize2, FiX } from 'react-icons/fi';
import { fetchAnimeDetails, formatAnimeTypeLabel } from './animeService';
import { AnimeAudioType, AnimeDetails, AnimeSummary } from './animeTypes';
import { useWatchlist } from '../../context/WatchlistContext';

interface AnimeDetailsModalProps {
  animeId: number;
  initialData?: AnimeSummary | null;
  onClose: () => void;
  onSelectAnime: (anime: AnimeSummary) => void;
}

const EPISODES_PER_PAGE = 50;

export default function AnimeDetailsModal({
  animeId,
  initialData,
  onClose,
  onSelectAnime,
}: AnimeDetailsModalProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { watchlistIds, toggleWatchlist } = useWatchlist();

  const [details, setDetails] = useState<AnimeDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [audio, setAudio] = useState<AnimeAudioType>('sub');
  const [isExpanded, setIsExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [epPage, setEpPage] = useState(0);
  const [jumpInput, setJumpInput] = useState('');
  const [highlightedEp, setHighlightedEp] = useState<number | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const watchedStorageKey = `pumpflix_anime_watched_${animeId}`;
  const [isWatched, setIsWatched] = useState<boolean>(() => {
    try {
      return localStorage.getItem(watchedStorageKey) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    setEpPage(0);
    setJumpInput('');
    setHighlightedEp(null);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
    try {
      setIsWatched(localStorage.getItem(`pumpflix_anime_watched_${animeId}`) === '1');
    } catch {
      setIsWatched(false);
    }

    fetchAnimeDetails(animeId)
      .then((data) => {
        if (alive) {
          setDetails(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (alive) {
          setError(err instanceof Error ? err.message : 'Failed to load anime details');
          setLoading(false);
        }
      });

    return () => {
      alive = false;
    };
  }, [animeId]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const display = details || initialData;

  const totalEpisodes = useMemo(() => {
    if (details?.episodes && details.episodes > 0) return details.episodes;
    if (details?.nextAiringEpisode?.episode && details.nextAiringEpisode.episode > 1) {
      return details.nextAiringEpisode.episode - 1;
    }
    if (initialData?.episodes && initialData.episodes > 0) return initialData.episodes;
    if (display?.status === 'NOT_YET_RELEASED') return 0;
    return 1;
  }, [details, initialData, display?.status]);

  const totalEpPages = Math.max(1, Math.ceil(totalEpisodes / EPISODES_PER_PAGE));
  const episodeNumbers = useMemo(() => {
    if (totalEpisodes <= 0) return [];
    const start = epPage * EPISODES_PER_PAGE + 1;
    const end = Math.min(totalEpisodes, start + EPISODES_PER_PAGE - 1);
    const list: number[] = [];
    for (let i = start; i <= end; i += 1) list.push(i);
    return list;
  }, [totalEpisodes, epPage]);

  const inWatchlist = watchlistIds.has(`anime_${animeId}`) || watchlistIds.has(String(animeId));

  const handleToggleWatchlist = () => {
    if (!display) return;
    toggleWatchlist({
      id: `anime_${display.id}`,
      mediaId: `anime_${display.id}`,
      anilistId: display.id,
      media_type: 'anime',
      title: display.title,
      poster_path: display.poster,
      backdrop_path: display.backdrop,
      vote_average: display.rating || 0,
      release_date: display.year ? `${display.year}-01-01` : null,
    });
  };

  const handleToggleWatched = () => {
    const next = !isWatched;
    setIsWatched(next);
    try {
      if (next) localStorage.setItem(watchedStorageKey, '1');
      else localStorage.removeItem(watchedStorageKey);
    } catch {
      // Ignore storage errors
    }
  };

  const handlePlayEpisode = (epNum: number) => {
    onClose();
    navigate(`/watch/anime/${animeId}?episode=${epNum}&dub=${audio === 'dub' ? '1' : '0'}`, {
      state: {
        from: location.pathname + location.search,
        animeMeta: display
          ? {
              id: display.id,
              title: display.title,
              poster_path: display.poster,
              backdrop_path: display.backdrop,
              vote_average: display.rating,
              release_date: display.year ? `${display.year}-01-01` : null,
            }
          : undefined,
      },
    });
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/watch/anime/${animeId}?episode=1`;
    try {
      if (navigator.share) {
        await navigator.share({ title: display?.title || 'PumpFlix Anime', url: shareUrl });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // Ignore cancelled share
    }
  };

  const handleJumpToEpisode = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(jumpInput);
    if (!Number.isFinite(num) || num < 1 || num > totalEpisodes) return;
    const targetPage = Math.floor((num - 1) / EPISODES_PER_PAGE);
    setEpPage(targetPage);
    setHighlightedEp(num);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 md:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={display?.title || 'Anime Details'}
    >
      <div
        className={`relative bg-[#0B0C10] border border-white/[0.09] shadow-2xl shadow-black/80 overflow-hidden flex flex-col transition-all duration-300 ${
          isExpanded
            ? 'w-full h-[100dvh] sm:w-[96vw] sm:h-[95vh] sm:rounded-2xl'
            : 'w-full h-[100dvh] sm:h-auto sm:max-h-[90vh] sm:max-w-[1120px] sm:rounded-2xl'
        }`}
      >
        {/* Top-right floating Expand + Close */}
        <div className="absolute top-3.5 right-3.5 z-30 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsExpanded((v) => !v)}
            aria-label={isExpanded ? 'Restore modal size' : 'Expand modal'}
            className="hidden sm:flex w-9 h-9 rounded-full bg-black/60 hover:bg-black/80 border border-white/15 text-white/85 hover:text-white items-center justify-center backdrop-blur-md transition-colors"
          >
            {isExpanded ? <FiMinimize2 className="text-sm" /> : <FiMaximize2 className="text-sm" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-full bg-black/60 hover:bg-black/80 border border-white/15 text-white/85 hover:text-white flex items-center justify-center backdrop-blur-md transition-colors"
          >
            <FiX className="text-base" />
          </button>
        </div>

        {/* Scrollable body */}
        <div ref={scrollContainerRef} className="overflow-y-auto flex-1 scrollbar-thin scrollbar-thumb-white/15">
          {/* Hero section */}
          <div className="relative min-h-[300px] sm:min-h-[360px] flex flex-col justify-end p-5 sm:p-8">
            {(display?.backdrop || display?.poster) && (
              <img
                src={display.backdrop || display.poster || ''}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0C10] via-[#0B0C10]/65 to-[#0B0C10]/20" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0B0C10]/85 via-[#0B0C10]/35 to-transparent" />

            <div className="relative z-10 max-w-3xl pt-12">
              <h2 className="text-2xl sm:text-4xl font-extrabold text-[#F5F2ED] tracking-tight leading-tight mb-2.5">
                {display?.title || 'Loading...'}
              </h2>

              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-white/75 mb-5">
                {display?.rating !== null && display?.rating !== undefined && (
                  <>
                    <span className="inline-flex items-center gap-1.5 text-[#F5F2ED] font-semibold">
                      <FaStar className="text-amber-400 text-xs" />
                      {display.rating.toFixed(1)}
                    </span>
                    <span className="text-white/30">•</span>
                  </>
                )}
                {display?.year && (
                  <>
                    <span>{display.year}</span>
                    <span className="text-white/30">•</span>
                  </>
                )}
                <span className="px-2 py-0.5 rounded bg-white/10 border border-white/15 text-[11px] font-mono uppercase text-white/90">
                  {display?.format || 'TV'}
                </span>
                {totalEpisodes > 0 && (
                  <>
                    <span className="text-white/30">•</span>
                    <span>
                      {totalEpisodes} {totalEpisodes === 1 ? 'Episode' : 'Episodes'}
                    </span>
                  </>
                )}
                {display?.studio && (
                  <>
                    <span className="text-white/30">•</span>
                    <span className="text-white/85">{display.studio}</span>
                  </>
                )}
              </div>

              {/* Action bar */}
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handlePlayEpisode(1)}
                  disabled={totalEpisodes === 0}
                  className="inline-flex items-center gap-2 bg-[#F5F5F5] hover:bg-white disabled:opacity-40 text-[#08090B] font-bold px-5 py-2.5 rounded-full text-sm transition-transform active:scale-95"
                >
                  <FaPlay className="text-xs" />
                  Play Ep 1
                </button>

                {/* SUB / DUB toggle */}
                <div className="inline-flex items-center p-1 rounded-full bg-[#15161B]/90 border border-white/15">
                  {(['sub', 'dub'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setAudio(mode)}
                      className={`px-3 py-1 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider transition-colors ${
                        audio === mode
                          ? 'bg-[#5FCB87] text-[#08090B]'
                          : 'text-white/60 hover:text-white'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleToggleWatched}
                  className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold border transition-colors ${
                    isWatched
                      ? 'bg-[#5FCB87]/20 border-[#5FCB87]/50 text-[#84EFAB]'
                      : 'bg-white/[0.07] hover:bg-white/[0.14] border-white/15 text-white/85'
                  }`}
                >
                  <FaCheck className="text-[11px]" />
                  {isWatched ? 'Watched' : 'Mark Watched'}
                </button>

                <button
                  type="button"
                  onClick={handleToggleWatchlist}
                  aria-label={inWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}
                  className={`w-10 h-10 rounded-full border flex items-center justify-center transition-colors ${
                    inWatchlist
                      ? 'bg-[#5FCB87]/20 border-[#5FCB87]/50 text-[#84EFAB]'
                      : 'bg-white/[0.07] hover:bg-white/[0.14] border-white/15 text-white/85'
                  }`}
                >
                  {inWatchlist ? <FaBookmark className="text-xs" /> : <FaRegBookmark className="text-xs" />}
                </button>

                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="Share anime"
                  title={copied ? 'Link copied!' : 'Share'}
                  className="w-10 h-10 rounded-full bg-white/[0.07] hover:bg-white/[0.14] border border-white/15 text-white/85 flex items-center justify-center transition-colors"
                >
                  {copied ? <FaCheck className="text-xs text-[#5FCB87]" /> : <FaShareAlt className="text-xs" />}
                </button>
              </div>
            </div>
          </div>

          {/* Body content */}
          <div className="px-5 sm:px-8 pb-8 space-y-8">
            {error && (
              <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/25 text-sm text-red-300">
                {error}
              </div>
            )}

            {/* Overview & Genres */}
            {(display?.synopsis || (display?.genres && display.genres.length > 0)) && (
              <div>
                <div className="text-[11px] font-mono tracking-[0.2em] uppercase text-white/45 mb-2">
                  Overview
                </div>
                {display?.synopsis && (
                  <p className="text-sm text-white/75 leading-relaxed">{display.synopsis}</p>
                )}
                {display?.genres && display.genres.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-4">
                    {display.genres.map((g) => (
                      <span
                        key={g}
                        className="px-3 py-1 rounded-full bg-white/[0.06] border border-white/[0.08] text-xs text-white/80"
                      >
                        {g}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Episodes Grid */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2.5">
                  <FaTv className="text-[#5FCB87] text-base" />
                  <h3 className="text-lg font-bold text-[#F5F2ED]">Episodes</h3>
                  <span className="text-xs font-mono text-white/45">({totalEpisodes} total)</span>
                </div>

                {totalEpisodes > 0 && (
                  <form onSubmit={handleJumpToEpisode} className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={1}
                      max={totalEpisodes}
                      value={jumpInput}
                      onChange={(e) => setJumpInput(e.target.value)}
                      placeholder="Jump to ep..."
                      className="w-28 bg-[#15161B] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[#5FCB87]"
                    />
                    <button
                      type="submit"
                      aria-label="Jump to episode"
                      className="w-8 h-8 rounded-lg bg-[#15161B] hover:bg-white/10 border border-white/10 text-white/80 flex items-center justify-center transition-colors"
                    >
                      <FiArrowRight className="text-xs" />
                    </button>
                  </form>
                )}
              </div>

              {totalEpPages > 1 && (
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {Array.from({ length: totalEpPages }).map((_, idx) => {
                    const start = idx * EPISODES_PER_PAGE + 1;
                    const end = Math.min(totalEpisodes, start + EPISODES_PER_PAGE - 1);
                    const active = idx === epPage;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setEpPage(idx)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-colors ${
                          active
                            ? 'bg-[#5FCB87] text-[#08090B] border-[#5FCB87] font-bold'
                            : 'bg-[#15161B] text-white/60 border-white/[0.08] hover:text-white'
                        }`}
                      >
                        {start}–{end}
                      </button>
                    );
                  })}
                </div>
              )}

              {totalEpisodes === 0 ? (
                <div className="p-4 rounded-xl bg-[#15161B] border border-white/[0.07] text-xs text-white/55">
                  Episodes are not yet available for this upcoming title.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
                  {episodeNumbers.map((epNum) => {
                    const isHighlighted = highlightedEp === epNum;
                    return (
                      <button
                        key={epNum}
                        type="button"
                        onClick={() => handlePlayEpisode(epNum)}
                        className={`group rounded-xl p-3 text-left border transition-all ${
                          isHighlighted
                            ? 'bg-[#5FCB87]/15 border-[#5FCB87]'
                            : 'bg-[#15161B] hover:bg-[#1C1E25] border-white/[0.07] hover:border-[#5FCB87]/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className="text-xs sm:text-sm font-semibold text-[#F5F5F5] group-hover:text-[#5FCB87] transition-colors">
                            Episode {epNum}
                          </span>
                          <span className="w-7 h-7 rounded-full bg-white/[0.07] group-hover:bg-[#5FCB87] text-white/75 group-hover:text-[#08090B] flex items-center justify-center transition-colors shrink-0">
                            <FaPlay className="text-[9px] ml-0.5" />
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[11px] font-mono">
                          <span className="text-white/40">~{display?.duration || 24}m</span>
                          <span className="text-[#5FCB87] font-bold uppercase">{audio}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Characters & Voice Cast */}
            {loading && !details ? (
              <div className="h-28 rounded-xl bg-[#15161B] animate-pulse" />
            ) : (
              details &&
              details.characters.length > 0 && (
                <div>
                  <h3 className="text-lg font-bold text-[#F5F2ED] mb-4">Characters & Voice Cast</h3>
                  <div className="flex gap-5 overflow-x-auto hide-scrollbar pb-2">
                    {details.characters.map((char) => (
                      <div key={char.id} className="w-24 shrink-0 text-center">
                        <div className="w-20 h-20 mx-auto rounded-full overflow-hidden bg-[#15161B] border border-white/10">
                          {char.image && (
                            <img
                              src={char.image}
                              alt={char.name}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <div className="text-xs font-semibold text-[#F5F5F5] truncate mt-2">
                          {char.name}
                        </div>
                        {char.nativeName && (
                          <div className="text-[11px] text-white/45 truncate">
                            {char.nativeName}
                          </div>
                        )}
                        {char.voiceActor && (
                          <div className="text-[10px] text-[#5FCB87]/80 truncate mt-0.5">
                            VA: {char.voiceActor.name}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )
            )}

            {/* Recommended Anime */}
            {details && details.recommendations.length > 0 && (
              <div>
                <h3 className="text-lg font-bold text-[#F5F2ED] mb-4">Recommended Anime</h3>
                <div className="flex gap-3.5 overflow-x-auto hide-scrollbar pb-2">
                  {details.recommendations.map((rec) => (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => onSelectAnime(rec)}
                      className="group w-[136px] sm:w-[154px] shrink-0 text-left focus:outline-none"
                    >
                      <div className="relative w-full aspect-[2/3] rounded-xl overflow-hidden bg-[#15161B] border border-white/[0.08] group-hover:border-white/25 transition-colors">
                        {rec.poster && (
                          <img
                            src={rec.poster}
                            alt={rec.title}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                          />
                        )}
                        {rec.rating !== null && (
                          <span className="absolute top-2 right-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-black/75 backdrop-blur-md text-[10px] font-mono font-semibold text-[#F5F2ED]">
                            <FaStar className="text-amber-400 text-[9px]" />
                            {rec.rating.toFixed(1)}
                          </span>
                        )}
                      </div>
                      <div className="mt-2">
                        <div className="text-xs sm:text-[13px] font-semibold text-[#F5F5F5] truncate group-hover:text-[#5FCB87] transition-colors">
                          {rec.title}
                        </div>
                        <div className="text-[11px] font-mono text-white/45 mt-0.5">
                          {formatAnimeTypeLabel(rec.format)}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
