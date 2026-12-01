import { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { FaArrowLeft, FaMapMarkerAlt, FaGlobe, FaFilm } from 'react-icons/fa';
import { FiArrowUpRight } from 'react-icons/fi';
import { fetchStudioDetails, fetchStudioCatalog } from './Fetcher';
import { toDetailPath } from './urlUtils';
import DiscoverCard from '../../features/discover/DiscoverCard';
import DiscoverSkeleton from '../../features/discover/DiscoverSkeleton';
import DiscoverPagination from '../../features/discover/DiscoverPagination';
import SEO from './SEO';

const LOGO_BASE = 'https://image.tmdb.org/t/p/w300';
const BACKDROP_BASE = 'https://image.tmdb.org/t/p/w1280';

export default function StudioPage() {
  const { kind = 'network', id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const studioKind = kind === 'company' ? 'company' : 'network';

  const [studio, setStudio] = useState(null);
  const [detailLoading, setDetailLoading] = useState(true);
  const [error, setError] = useState(null);

  const [mediaFilter, setMediaFilter] = useState('all'); // 'all' | 'tv' | 'movie'
  const [sortBy, setSortBy] = useState('popularity.desc');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [catalogLoading, setCatalogLoading] = useState(true);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    const controller = new AbortController();
    setDetailLoading(true);
    setError(null);
    setPage(1);
    setMediaFilter('all');

    fetchStudioDetails(studioKind, id, controller.signal)
      .then((data) => {
        setStudio(data);
        setDetailLoading(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err.message || 'Failed to load studio details');
        setDetailLoading(false);
      });

    return () => controller.abort();
  }, [studioKind, id]);

  useEffect(() => {
    const controller = new AbortController();
    setCatalogLoading(true);

    fetchStudioCatalog({
      kind: studioKind,
      id,
      mediaFilter,
      sortBy,
      page,
      signal: controller.signal,
    })
      .then((res) => {
        setItems(res.results);
        setTotalPages(res.totalPages);
        setTotalResults(res.totalResults);
        setCatalogLoading(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setCatalogLoading(false);
      });

    return () => controller.abort();
  }, [studioKind, id, mediaFilter, sortBy, page]);

  const handleBack = () => {
    if (location.state?.from) navigate(location.state.from);
    else navigate(-1);
  };

  if (detailLoading) {
    return (
      <div className="min-h-screen bg-[#08090B] flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-white/15 border-t-[#5FCB87] rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !studio) {
    return (
      <div className="min-h-screen bg-[#08090B] flex items-center justify-center p-6">
        <div className="bg-[#111216] border border-white/[0.09] rounded-2xl p-8 max-w-sm w-full text-center">
          <p className="text-[#F5F5F5] mb-5 text-sm font-semibold">{error || 'Studio not found'}</p>
          <button
            onClick={handleBack}
            className="w-full py-2.5 rounded-full bg-[#5FCB87] hover:bg-[#84EFAB] text-[#08090B] text-xs font-bold transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const featuredRelease = items.find((i) => i.backdrop_path) || items[0] || null;
  const typeLabel = studioKind === 'network' ? 'TELEVISION NETWORK' : 'PRODUCTION STUDIO';

  return (
    <div className="min-h-screen bg-[#08090B] text-[#F5F5F5] pb-20">
      <SEO
        title={`${studio.name} — Catalogue & Releases | PumpFlix`}
        description={`Browse titles produced or distributed by ${studio.name} on PumpFlix.`}
      />

      {/* ── Cinematic Hero ── */}
      <section className="relative w-full min-h-[400px] sm:min-h-[460px] lg:min-h-[540px] flex flex-col justify-between overflow-hidden pt-20">
        {featuredRelease?.backdrop_path ? (
          <img
            src={`${BACKDROP_BASE}${featuredRelease.backdrop_path}`}
            alt={featuredRelease.title || featuredRelease.name}
            fetchPriority="high"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-30"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#111216] via-[#08090B] to-[#08090B]" />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#08090B] via-[#08090B]/65 to-[#08090B]/50 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#08090B]/95 via-[#08090B]/55 to-transparent pointer-events-none" />

        {/* Top Bar Inside Hero */}
        <div className="relative z-10 max-w-[1800px] w-full mx-auto px-4 sm:px-8 lg:px-12 xl:px-[74px] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#111216]/80 border border-white/[0.1] hover:border-[#5FCB87]/50 text-xs font-semibold text-[#F5F5F5] transition-colors backdrop-blur-md"
          >
            <FaArrowLeft className="text-[11px]" />
            <span>Back</span>
          </button>

          {featuredRelease && (
            <button
              type="button"
              onClick={() =>
                navigate(
                  toDetailPath(
                    featuredRelease.media_type || (studioKind === 'network' ? 'tv' : 'movie'),
                    featuredRelease.id,
                    featuredRelease.title || featuredRelease.name
                  )
                )
              }
              className="hidden sm:inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#111216]/80 border border-white/[0.1] hover:border-[#5FCB87]/40 text-[11px] text-[#92939A] hover:text-[#F5F5F5] transition-colors backdrop-blur-md"
            >
              <FaFilm className="text-[#5FCB87] text-[10px]" />
              <span>
                Featured Release:{' '}
                <strong className="text-[#F5F5F5]">{featuredRelease.title || featuredRelease.name}</strong>
              </span>
            </button>
          )}
        </div>

        {/* Hero Studio Composition */}
        <div className="relative z-10 max-w-[1800px] w-full mx-auto px-4 sm:px-8 lg:px-12 xl:px-[74px] py-10 flex flex-col md:flex-row items-start md:items-end gap-8">
          {/* Logo Box */}
          <div className="w-[210px] sm:w-[240px] h-[140px] sm:h-[160px] rounded-2xl bg-[#111216]/90 border border-white/[0.12] flex items-center justify-center p-6 shadow-2xl shrink-0">
            {studio.logoPath ? (
              <img
                src={`${LOGO_BASE}${studio.logoPath}`}
                alt={studio.name}
                className="max-h-20 max-w-full object-contain brightness-0 invert"
              />
            ) : (
              <span className="text-2xl font-black tracking-tight text-[#F5F5F5] text-center">
                {studio.name}
              </span>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0 pb-1">
            <div className="flex flex-wrap items-center gap-2.5 mb-3">
              <span className="px-3 py-1 rounded-full bg-[#5FCB87] text-[#08090B] text-[10px] font-extrabold tracking-widest uppercase">
                {typeLabel}
              </span>
              {studio.origin_country && (
                <span className="px-3 py-1 rounded-full bg-[#111216]/85 border border-white/[0.1] text-[#F5F5F5] text-[10px] font-bold tracking-wider uppercase">
                  ORIGIN: {studio.origin_country}
                </span>
              )}
            </div>

            <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-[#F5F5F5] leading-[1.05] mb-4">
              {studio.name}
            </h1>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-[#92939A]">
              {studio.headquarters && (
                <span className="inline-flex items-center gap-2">
                  <FaMapMarkerAlt className="text-[#5FCB87] text-xs" />
                  <span>{studio.headquarters}</span>
                </span>
              )}
              {studio.homepage && (
                <a
                  href={studio.homepage}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#5FCB87] hover:text-[#84EFAB] font-semibold transition-colors"
                >
                  <FaGlobe className="text-xs" />
                  <span>Official Website</span>
                  <FiArrowUpRight className="text-xs" />
                </a>
              )}
              <span className="inline-flex items-center gap-2 text-[#5FCB87] font-semibold">
                <FaFilm className="text-xs" />
                <span>{totalResults.toLocaleString()} Catalogue Titles Available</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Catalogue & Releases ── */}
      <div className="max-w-[1800px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-[74px] pt-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#F5F5F5] tracking-tight">
              Catalogue &amp; Releases
            </h2>
            <p className="text-xs sm:text-sm text-[#92939A] mt-1">
              Browse all titles produced or distributed by {studio.name}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-1 bg-[#111216] border border-white/[0.09] rounded-full p-1">
              {studioKind === 'network' ? (
                <>
                  <button
                    type="button"
                    onClick={() => { setMediaFilter('all'); setPage(1); }}
                    className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#F5F5F5] text-[#08090B]"
                  >
                    TV Shows ({totalResults.toLocaleString()})
                  </button>
                </>
              ) : (
                [
                  { id: 'all', label: 'All' },
                  { id: 'movie', label: 'Movies' },
                  { id: 'tv', label: 'TV Shows' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => { setMediaFilter(t.id); setPage(1); }}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                      mediaFilter === t.id
                        ? 'bg-[#F5F5F5] text-[#08090B]'
                        : 'text-[#92939A] hover:text-[#F5F5F5]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))
              )}
            </div>

            <select
              value={sortBy}
              onChange={(e) => { setSortBy(e.target.value); setPage(1); }}
              aria-label="Sort studio catalogue"
              className="bg-[#111216] border border-white/[0.09] hover:border-white/25 focus:border-[#5FCB87] text-[#F5F5F5] text-xs font-semibold px-4 py-2.5 rounded-full focus:outline-none cursor-pointer"
            >
              <option value="popularity.desc">Most Popular</option>
              <option value="vote_average.desc">Top Rated</option>
              <option value="release_date.desc">Latest Release</option>
              <option value="upcoming">Upcoming</option>
            </select>
          </div>
        </div>

        {catalogLoading ? (
          <DiscoverSkeleton />
        ) : items.length === 0 ? (
          <div className="py-16 text-center rounded-2xl bg-[#111216] border border-white/[0.09]">
            <p className="text-sm text-[#92939A]">No titles available for this filter.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-x-4 gap-y-7">
              {items.map((item) => (
                <DiscoverCard key={`${item.media_type}-${item.id}`} item={item} />
              ))}
            </div>

            <DiscoverPagination
              page={page}
              totalPages={totalPages}
              totalResults={totalResults}
              onPageChange={(nextPage) => {
                setPage(nextPage);
                window.scrollTo({ top: 420, behavior: 'smooth' });
              }}
            />
          </>
        )}
      </div>
    </div>
  );
}
