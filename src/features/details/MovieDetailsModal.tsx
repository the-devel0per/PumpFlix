import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaTimes } from 'react-icons/fa';
import {
  fetchModalCoreDetails,
  fetchModalVideos,
} from '../../pages/Home/Fetcher';
import { useWatchlist } from '../../context/WatchlistContext';
import { isMarkedWatched, toggleWatchedStatus } from '../../utils/continueWatching';
import { toDetailPath } from '../../pages/Home/urlUtils';
import MovieDetailsHero from './MovieDetailsHero';
import MovieDetailsActions from './MovieDetailsActions';
import MovieAboutTab from './MovieAboutTab';
import MovieCastTab from './MovieCastTab';
import MovieRecommendationsTab from './MovieRecommendationsTab';
import MovieTrailersSection from './MovieTrailersSection';

const BACKDROP_BASE = 'https://image.tmdb.org/t/p/w1280';

interface MovieDetailsModalProps {
  id: string;
  type: 'movie' | 'tv';
  onClose: () => void;
  onSelectRelated: (nextId: number, nextType: 'movie' | 'tv') => void;
}

type ModalTab = 'about' | 'cast' | 'more';

export default function MovieDetailsModal({
  id,
  type,
  onClose,
  onSelectRelated,
}: MovieDetailsModalProps) {
  const navigate = useNavigate();
  const { watchlistIds, toggleWatchlist, ready } = useWatchlist();

  const [details, setDetails] = useState<any>(null);
  const [videos, setVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ModalTab>('about');
  const [watched, setWatched] = useState<boolean>(() => isMarkedWatched(id, type));
  const [activeTrailerKey, setActiveTrailerKey] = useState<string | null>(null);

  // Lock background page scroll while modal is open
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Escape key dismissal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeTrailerKey) setActiveTrailerKey(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, activeTrailerKey]);

  // Fetch core details + videos
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setActiveTab('about');
    setWatched(isMarkedWatched(id, type));
    setActiveTrailerKey(null);

    Promise.all([
      fetchModalCoreDetails(type, id, controller.signal),
      fetchModalVideos(type, id, controller.signal),
    ])
      .then(([core, vids]) => {
        setDetails(core);
        setVideos(vids);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err.message || 'Failed to load details');
        setLoading(false);
      });

    return () => controller.abort();
  }, [id, type]);

  const inWatchlist = ready && watchlistIds.has(String(id));
  const title = details?.title || details?.name || '';
  const mainTrailer = videos.find((v) => v.type === 'Trailer') || videos[0];

  const handlePlay = () => {
    onClose();
    const search = type === 'tv' ? '?season=1&episode=1' : '';
    navigate(`/watch/${type}/${id}${search}`);
  };

  const handleToggleWatchlist = () => {
    if (!details) return;
    toggleWatchlist({
      mediaId: details.id,
      type,
      title,
      poster_path: details.poster_path || null,
      backdrop_path: details.backdrop_path || null,
      vote_average: details.vote_average || 0,
      release_date: details.release_date || details.first_air_date || null,
    });
  };

  const handleToggleWatched = () => {
    setWatched(toggleWatchedStatus(id, type));
  };

  const handleShare = async () => {
    const url = `${window.location.origin}${toDetailPath(type, id, title)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
      }
    } catch {
      // Ignore cancelled share
    }
  };

  const handleExpand = () => {
    onClose();
    navigate(toDetailPath(type, id, title));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Details'}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center md:p-6 animate-fadeIn"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full h-[100dvh] md:h-auto md:max-h-[90vh] md:max-w-[1220px] bg-[#0D0E12] md:rounded-3xl md:border md:border-white/[0.09] shadow-2xl overflow-y-auto custom-scrollbar flex flex-col"
      >
        {/* Sticky Top-Right Close Button (zero layout height) */}
        <div className="sticky top-0 z-30 h-0 flex justify-end pointer-events-none">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="pointer-events-auto mr-4 mt-4 w-9 h-9 rounded-full bg-[#191A1F]/90 hover:bg-[#5FCB87] text-[#F5F5F5] hover:text-[#08090B] border border-white/15 flex items-center justify-center transition-colors backdrop-blur-md shrink-0"
          >
            <FaTimes className="text-xs" />
          </button>
        </div>

        {loading ? (
          <div className="min-h-[460px] flex items-center justify-center">
            <div className="w-10 h-10 border-2 border-white/15 border-t-[#5FCB87] rounded-full animate-spin" />
          </div>
        ) : error || !details ? (
          <div className="min-h-[400px] flex flex-col items-center justify-center p-8 text-center gap-4">
            <p className="text-sm font-semibold text-[#F5F5F5]">{error || 'Unable to load details'}</p>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-full bg-[#5FCB87] text-[#08090B] text-xs font-bold"
            >
              Close
            </button>
          </div>
        ) : (
          <>
            {/* Unified Cinematic Hero Section spanning Backdrop -> Title -> Actions -> Synopsis */}
            <div className="relative min-h-[380px] sm:min-h-[430px] pt-14 sm:pt-16 pb-8 px-5 sm:px-10 flex flex-col justify-end overflow-hidden">
              {details.backdrop_path && (
                <img
                  src={`${BACKDROP_BASE}${details.backdrop_path}`}
                  alt={title}
                  fetchPriority="high"
                  decoding="async"
                  className="absolute inset-0 w-full h-full object-cover object-top opacity-55"
                />
              )}

              {/* Gradients blending smoothly into #0D0E12 */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0D0E12] via-[#0D0E12]/65 to-[#0D0E12]/30 pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#0D0E12]/95 via-[#0D0E12]/55 to-transparent pointer-events-none" />

              <div className="relative z-10 space-y-6">
                <MovieDetailsHero details={details} type={type} />

                <MovieDetailsActions
                  onPlay={handlePlay}
                  inWatchlist={inWatchlist}
                  onToggleWatchlist={handleToggleWatchlist}
                  watched={watched}
                  onToggleWatched={handleToggleWatched}
                  hasTrailer={Boolean(mainTrailer)}
                  onPlayTrailer={() => mainTrailer && setActiveTrailerKey(mainTrailer.key)}
                  onShare={handleShare}
                  onExpand={handleExpand}
                />

                {details.overview && (
                  <p className="text-[#F5F5F5]/85 text-sm sm:text-[15px] leading-relaxed max-w-3xl">
                    {details.overview}
                  </p>
                )}
              </div>
            </div>

            <div className="px-5 sm:px-10 pb-10 space-y-6">
              {/* Tab Navigation */}
              <div className="border-b border-white/[0.08] flex items-center gap-6 pt-2">
                {[
                  { id: 'about', label: 'About' },
                  { id: 'cast', label: 'Cast' },
                  { id: 'more', label: 'More like this' },
                ].map((t) => {
                  const isActive = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTab(t.id as ModalTab)}
                      className={`pb-3 text-xs sm:text-sm font-semibold border-b-2 transition-colors ${
                        isActive
                          ? 'border-[#5FCB87] text-[#F5F5F5]'
                          : 'border-transparent text-[#92939A] hover:text-[#F5F5F5]'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>

              {/* Tab Content */}
              <div>
                {activeTab === 'about' && (
                  <MovieAboutTab details={details} type={type} onNavigateClose={onClose} />
                )}
                {activeTab === 'cast' && (
                  <MovieCastTab cast={details?.credits?.cast || []} onNavigateClose={onClose} />
                )}
                {activeTab === 'more' && (
                  <MovieRecommendationsTab
                    id={id}
                    type={type}
                    onSelectRelated={(nextId, nextType) => onSelectRelated(nextId, nextType)}
                  />
                )}
              </div>

              {/* Trailers & Clips */}
              <MovieTrailersSection
                videos={videos}
                onPlayVideo={(ytKey) => setActiveTrailerKey(ytKey)}
              />
            </div>
          </>
        )}
      </div>

      {/* Inline Trailer Overlay */}
      {activeTrailerKey && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            setActiveTrailerKey(null);
          }}
          className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl aspect-video bg-black rounded-2xl overflow-hidden border border-white/15"
          >
            <button
              type="button"
              onClick={() => setActiveTrailerKey(null)}
              aria-label="Close trailer"
              className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-black/75 text-[#F5F5F5] hover:text-[#5FCB87] flex items-center justify-center border border-white/15"
            >
              <FaTimes className="text-xs" />
            </button>
            <iframe
              src={`https://www.youtube.com/embed/${activeTrailerKey}?autoplay=1&rel=0`}
              title="Trailer"
              allow="autoplay; encrypted-media; fullscreen"
              allowFullScreen
              className="w-full h-full border-0"
            />
          </div>
        </div>
      )}
    </div>
  );
}
