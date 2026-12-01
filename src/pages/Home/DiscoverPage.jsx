import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BiChevronLeft, BiChevronRight, BiFilterAlt, BiMoviePlay, BiTv } from 'react-icons/bi';
import { HiSparkles } from 'react-icons/hi';
import { FaPlay, FaPlus, FaCheck, FaStar } from 'react-icons/fa';
import { useWatchlist } from '../../context/WatchlistContext';
import { toDetailPath } from './urlUtils';
import SEO from './SEO';

const API_KEY = import.meta.env.VITE_TMDB_API || '05bec1b544500997841caac755545ab3';
const BASE_URL = import.meta.env.VITE_BASE_URL || 'https://api.themoviedb.org/3';
const POSTER_BASE = 'https://image.tmdb.org/t/p/w500';

const DISCOVER_GENRES = [
  { id: 'all', name: 'All Genres', movieId: null, tvId: null },
  { id: 'action-adventure', name: 'Action & Adventure', movieId: 28, tvId: 10759 },
  { id: 'adventure', name: 'Adventure', movieId: 12, tvId: 10759 },
  { id: 'animation', name: 'Animation', movieId: 16, tvId: 16 },
  { id: 'comedy', name: 'Comedy', movieId: 35, tvId: 35 },
  { id: 'crime', name: 'Crime', movieId: 80, tvId: 80 },
  { id: 'documentary', name: 'Documentary', movieId: 99, tvId: 99 },
  { id: 'drama', name: 'Drama', movieId: 18, tvId: 18 },
  { id: 'family', name: 'Family', movieId: 10751, tvId: 10751 },
  { id: 'fantasy', name: 'Fantasy', movieId: 14, tvId: 10765 },
  { id: 'history', name: 'History', movieId: 36, tvId: 36 },
  { id: 'horror', name: 'Horror', movieId: 27, tvId: 9648 },
  { id: 'kids', name: 'Kids', movieId: 10751, tvId: 10762 },
  { id: 'music', name: 'Music', movieId: 10402, tvId: 10402 },
  { id: 'mystery', name: 'Mystery', movieId: 9648, tvId: 9648 },
  { id: 'romance', name: 'Romance', movieId: 10749, tvId: 10749 },
  { id: 'scifi', name: 'Sci-Fi & Fantasy', movieId: 878, tvId: 10765 },
  { id: 'thriller', name: 'Thriller', movieId: 53, tvId: 80 },
  { id: 'war', name: 'War & Politics', movieId: 10752, tvId: 10768 },
  { id: 'western', name: 'Western', movieId: 37, tvId: 37 },
];

const SORT_OPTIONS = [
  { value: 'popularity.desc', label: 'Most Popular' },
  { value: 'vote_average.desc', label: 'Top Rated' },
  { value: 'release_date.desc', label: 'Newest' },
  { value: 'release_date.asc', label: 'Oldest' },
];

const TABS = [
  { id: 'all', label: 'All', icon: HiSparkles },
  { id: 'movie', label: 'Movies', icon: BiMoviePlay },
  { id: 'tv', label: 'TV Shows', icon: BiTv },
];

export default function DiscoverPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { watchlistIds, toggleWatchlist, ready } = useWatchlist();

  const initialTab = searchParams.get('type') || 'all';
  const initialGenre = searchParams.get('genre') || 'all';
  const initialSort = searchParams.get('sort') || 'popularity.desc';
  const initialPage = Math.max(1, Math.min(500, Number(searchParams.get('page')) || 1));

  const [tab, setTab] = useState(initialTab);
  const [genreKey, setGenreKey] = useState(initialGenre);
  const [sortBy, setSortBy] = useState(initialSort);
  const [page, setPage] = useState(initialPage);
  const [jumpInput, setJumpInput] = useState('');

  const [items, setItems] = useState([]);
  const [totalPages, setTotalPages] = useState(500);
  const [totalResults, setTotalResults] = useState(0);
  const [loading, setLoading] = useState(true);

  const genreBarRef = useRef(null);

  const updateUrl = useCallback(
    (nextTab, nextGenre, nextSort, nextPage) => {
      const params = new URLSearchParams();
      if (nextTab !== 'all') params.set('type', nextTab);
      if (nextGenre !== 'all') params.set('genre', nextGenre);
      if (nextSort !== 'popularity.desc') params.set('sort', nextSort);
      if (nextPage > 1) params.set('page', String(nextPage));
      setSearchParams(params, { replace: true });
    },
    [setSearchParams]
  );

  useEffect(() => {
    let alive = true;
    setLoading(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const genreObj = DISCOVER_GENRES.find((g) => g.id === genreKey) || DISCOVER_GENRES[0];

    const fetchDiscover = async () => {
      try {
        if (tab === 'all') {
          if (genreObj.id === 'all' && sortBy === 'popularity.desc') {
            const url = new URL(`${BASE_URL}/trending/all/week`);
            url.searchParams.set('api_key', API_KEY);
            url.searchParams.set('language', 'en-US');
            url.searchParams.set('page', String(page));
            const res = await fetch(url);
            const data = await res.json();
            if (!alive) return;
            const valid = (data.results ?? []).filter((i) => i.poster_path && (i.media_type === 'movie' || i.media_type === 'tv'));
            setItems(valid);
            setTotalPages(Math.min(500, data.total_pages || 500));
            setTotalResults(data.total_results || valid.length);
            return;
          }

          // Merge movie + tv discover results for "All" tab with genre/sort
          const mUrl = new URL(`${BASE_URL}/discover/movie`);
          mUrl.searchParams.set('api_key', API_KEY);
          mUrl.searchParams.set('language', 'en-US');
          mUrl.searchParams.set('sort_by', sortBy === 'release_date.desc' ? 'primary_release_date.desc' : sortBy === 'release_date.asc' ? 'primary_release_date.asc' : sortBy);
          mUrl.searchParams.set('page', String(page));
          if (sortBy === 'vote_average.desc') mUrl.searchParams.set('vote_count.gte', '200');
          if (genreObj.movieId) mUrl.searchParams.set('with_genres', String(genreObj.movieId));

          const tUrl = new URL(`${BASE_URL}/discover/tv`);
          tUrl.searchParams.set('api_key', API_KEY);
          tUrl.searchParams.set('language', 'en-US');
          tUrl.searchParams.set('sort_by', sortBy === 'release_date.desc' ? 'first_air_date.desc' : sortBy === 'release_date.asc' ? 'first_air_date.asc' : sortBy);
          tUrl.searchParams.set('page', String(page));
          if (sortBy === 'vote_average.desc') tUrl.searchParams.set('vote_count.gte', '200');
          if (genreObj.tvId) tUrl.searchParams.set('with_genres', String(genreObj.tvId));

          const [mRes, tRes] = await Promise.all([fetch(mUrl), fetch(tUrl)]);
          const [mData, tData] = await Promise.all([mRes.json(), tRes.json()]);
          if (!alive) return;

          const movies = (mData.results ?? []).filter((i) => i.poster_path).map((i) => ({ ...i, media_type: 'movie' }));
          const tvs = (tData.results ?? []).filter((i) => i.poster_path).map((i) => ({ ...i, media_type: 'tv' }));

          // Interleave movies & TV
          const combined = [];
          const maxLen = Math.max(movies.length, tvs.length);
          for (let i = 0; i < maxLen; i++) {
            if (movies[i]) combined.push(movies[i]);
            if (tvs[i]) combined.push(tvs[i]);
          }
          setItems(combined.slice(0, 21));
          setTotalPages(Math.min(500, Math.max(mData.total_pages || 1, tData.total_pages || 1)));
          setTotalResults((mData.total_results || 0) + (tData.total_results || 0));
        } else {
          const isTv = tab === 'tv';
          const url = new URL(`${BASE_URL}/discover/${isTv ? 'tv' : 'movie'}`);
          url.searchParams.set('api_key', API_KEY);
          url.searchParams.set('language', 'en-US');
          const mappedSort = isTv
            ? sortBy === 'release_date.desc'
              ? 'first_air_date.desc'
              : sortBy === 'release_date.asc'
                ? 'first_air_date.asc'
                : sortBy
            : sortBy === 'release_date.desc'
              ? 'primary_release_date.desc'
              : sortBy === 'release_date.asc'
                ? 'primary_release_date.asc'
                : sortBy;
          url.searchParams.set('sort_by', mappedSort);
          url.searchParams.set('page', String(page));
          if (sortBy === 'vote_average.desc') url.searchParams.set('vote_count.gte', '200');
          const gId = isTv ? genreObj.tvId : genreObj.movieId;
          if (gId) url.searchParams.set('with_genres', String(gId));

          const res = await fetch(url);
          const data = await res.json();
          if (!alive) return;
          const valid = (data.results ?? []).filter((i) => i.poster_path).map((i) => ({ ...i, media_type: isTv ? 'tv' : 'movie' }));
          setItems(valid);
          setTotalPages(Math.min(500, data.total_pages || 1));
          setTotalResults(data.total_results || valid.length);
        }
      } catch (err) {
        console.error('Discover fetch error:', err);
      } finally {
        if (alive) setLoading(false);
      }
    };

    fetchDiscover();
    return () => {
      alive = false;
    };
  }, [tab, genreKey, sortBy, page]);

  const handleTabChange = (nextTab) => {
    setTab(nextTab);
    setPage(1);
    updateUrl(nextTab, genreKey, sortBy, 1);
  };

  const handleGenreChange = (nextGenre) => {
    setGenreKey(nextGenre);
    setPage(1);
    updateUrl(tab, nextGenre, sortBy, 1);
  };

  const handleSortChange = (nextSort) => {
    setSortBy(nextSort);
    setPage(1);
    updateUrl(tab, genreKey, nextSort, 1);
  };

  const handlePageChange = (nextPage) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    setPage(clamped);
    updateUrl(tab, genreKey, sortBy, clamped);
  };

  const handleJumpSubmit = (e) => {
    e.preventDefault();
    const num = Number(jumpInput);
    if (Number.isInteger(num) && num >= 1 && num <= totalPages) {
      handlePageChange(num);
      setJumpInput('');
    }
  };

  const currentYear = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-[#15161B] text-[#F5F5F5] pt-24 pb-16 px-4 sm:px-8">
      <SEO
        title="Discover — All Movies & TV Shows | PumpFlix"
        description="Explore thousands of blockbuster films and television series across every genre on PumpFlix."
      />

      <div className="max-w-[1600px] mx-auto">
        {/* ── Header Row ── */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-white/[0.06]">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.2em] uppercase text-[#5FCB87] mb-2">
              <HiSparkles className="text-sm" />
              <span>LIVE TMDB CATALOG</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[#F5F5F5]">
              {tab === 'movie' ? 'All Movies' : tab === 'tv' ? 'All TV Shows' : 'All Movies & TV Shows'}
            </h1>
            <p className="text-xs sm:text-sm text-[#969696] mt-1.5">
              Explore thousands of blockbuster films and television series across every genre
            </p>
          </div>

          {/* Right: Type Tabs + Sort Select */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-1 bg-[#1C1E26] border border-white/[0.08] rounded-full p-1">
              {TABS.map(({ id, label, icon: Icon }) => {
                const isActive = tab === id;
                return (
                  <button
                    key={id}
                    onClick={() => handleTabChange(id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                      isActive
                        ? 'bg-[#F5F5F5] text-[#15161B] shadow-sm'
                        : 'text-[#969696] hover:text-[#F5F5F5]'
                    }`}
                  >
                    <Icon className="text-sm" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            <select
              value={sortBy}
              onChange={(e) => handleSortChange(e.target.value)}
              className="bg-[#1C1E26] border border-white/[0.08] hover:border-white/20 text-[#F5F5F5] text-xs font-semibold px-4 py-2.5 rounded-full focus:outline-none focus:border-[#5FCB87] cursor-pointer"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-[#15161B]">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* ── Genre Filter Strip ── */}
        <div className="py-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.18em] uppercase text-[#969696]">
              <BiFilterAlt className="text-[#5FCB87] text-sm" />
              <span>FILTER BY GENRE ({DISCOVER_GENRES.length - 1} AVAILABLE)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => genreBarRef.current?.scrollBy({ left: -320, behavior: 'smooth' })}
                aria-label="Scroll genres left"
                className="w-7 h-7 rounded-full bg-[#1C1E26] border border-white/[0.08] hover:border-white/20 text-[#969696] hover:text-[#F5F5F5] flex items-center justify-center transition-colors"
              >
                <BiChevronLeft />
              </button>
              <button
                onClick={() => genreBarRef.current?.scrollBy({ left: 320, behavior: 'smooth' })}
                aria-label="Scroll genres right"
                className="w-7 h-7 rounded-full bg-[#1C1E26] border border-white/[0.08] hover:border-white/20 text-[#969696] hover:text-[#F5F5F5] flex items-center justify-center transition-colors"
              >
                <BiChevronRight />
              </button>
            </div>
          </div>

          <div
            ref={genreBarRef}
            className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-1"
          >
            {DISCOVER_GENRES.map((g) => {
              const isActive = genreKey === g.id;
              return (
                <button
                  key={g.id}
                  onClick={() => handleGenreChange(g.id)}
                  className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    isActive
                      ? 'bg-[#F5F5F5] border-[#F5F5F5] text-[#15161B]'
                      : 'bg-[#1C1E26] border-white/[0.08] text-[#969696] hover:text-[#F5F5F5] hover:border-white/20'
                  }`}
                >
                  {g.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── 7-Column Portrait Grid ── */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-4 mt-2">
            {Array.from({ length: 21 }).map((_, idx) => (
              <div key={idx}>
                <div className="w-full aspect-[2/3] rounded-xl bg-[#1C1E26] animate-pulse" />
                <div className="h-4 w-3/4 bg-[#1C1E26] rounded mt-2.5 animate-pulse" />
                <div className="h-3 w-1/2 bg-[#1C1E26] rounded mt-1.5 animate-pulse" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="py-24 text-center">
            <p className="text-[#969696] text-sm">No titles found for this filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-x-4 gap-y-6 mt-2">
            {items.map((item) => {
              const type = item.media_type === 'tv' ? 'tv' : 'movie';
              const title = item.title || item.name;
              const release = item.release_date || item.first_air_date;
              const year = release ? release.slice(0, 4) : null;
              const isNew = year && Number(year) >= currentYear;
              const ratingStr = item.vote_average > 0 ? item.vote_average.toFixed(1) : null;
              const inWatchlist = ready && watchlistIds.has(String(item.id));

              return (
                <div
                  key={`${type}-${item.id}`}
                  onClick={() => navigate(toDetailPath(type, item.id, title), { state: { from: '/discover' } })}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      navigate(toDetailPath(type, item.id, title), { state: { from: '/discover' } });
                    }
                  }}
                  className="group cursor-pointer focus:outline-none"
                >
                  {/* Fixed outer container — image-only zoom */}
                  <div className="relative w-full aspect-[2/3] rounded-xl overflow-hidden bg-[#1C1E26] border border-white/[0.08]">
                    <img
                      src={`${POSTER_BASE}${item.poster_path}`}
                      alt={title}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-[380ms] ease-out group-hover:scale-[1.04]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-50 group-hover:opacity-85 transition-opacity duration-300 pointer-events-none" />

                    {isNew && (
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#5FCB87] text-[#15161B] text-[10px] font-bold tracking-tight">
                        New release
                      </span>
                    )}

                    {/* Hover actions */}
                    <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                      <button
                        type="button"
                        onClick={(e) => {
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
                        }}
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
                          navigate(`/watch/${type}/${item.id}${type === 'tv' ? '?season=1&episode=1' : ''}`, {
                            state: { from: '/discover' },
                          });
                        }}
                        title="Play Now"
                        className="w-8 h-8 rounded-full bg-[#F5F5F5] hover:bg-[#84EFAB] text-[#15161B] flex items-center justify-center transition-colors"
                      >
                        <FaPlay className="text-[10px] ml-0.5" />
                      </button>
                    </div>
                  </div>

                  {/* Metadata */}
                  <div className="pt-2.5 px-0.5">
                    <h3 className="text-[#F5F5F5] text-sm font-semibold leading-snug line-clamp-1">
                      {title}
                    </h3>
                    <div className="flex items-center gap-1.5 mt-1 text-xs text-[#969696]">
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
            })}
          </div>
        )}

        {/* ── Pagination Footer ── */}
        <div className="mt-12 pt-6 border-t border-white/[0.06] flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="text-xs text-[#969696]">
            Page <span className="text-[#F5F5F5] font-semibold">{page}</span> of{' '}
            <span className="text-[#F5F5F5] font-semibold">{totalPages}</span>
            {totalResults > 0 && (
              <>
                <span className="mx-2 text-white/20">·</span>
                <span>{totalResults.toLocaleString()} Titles Available</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => handlePageChange(page - 1)}
              disabled={page <= 1}
              className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#1C1E26] border border-white/[0.08] text-[#969696] hover:text-[#F5F5F5] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              ‹ Prev
            </button>

            {[1, 2, 3]
              .filter((n) => n <= totalPages)
              .map((n) => (
                <button
                  key={n}
                  onClick={() => handlePageChange(n)}
                  className={`w-8 h-8 rounded-full text-xs font-bold transition-colors ${
                    page === n
                      ? 'bg-[#F5F5F5] text-[#15161B]'
                      : 'bg-[#1C1E26] border border-white/[0.08] text-[#969696] hover:text-[#F5F5F5]'
                  }`}
                >
                  {n}
                </button>
              ))}

            {page > 3 && page < totalPages && (
              <>
                <span className="text-[#969696] px-1 text-xs">…</span>
                <button className="w-8 h-8 rounded-full text-xs font-bold bg-[#F5F5F5] text-[#15161B]">
                  {page}
                </button>
              </>
            )}

            {totalPages > 3 && (
              <>
                <span className="text-[#969696] px-1 text-xs">…</span>
                <button
                  onClick={() => handlePageChange(totalPages)}
                  className={`px-2.5 h-8 rounded-full text-xs font-bold transition-colors ${
                    page === totalPages
                      ? 'bg-[#F5F5F5] text-[#15161B]'
                      : 'bg-[#1C1E26] border border-white/[0.08] text-[#969696] hover:text-[#F5F5F5]'
                  }`}
                >
                  {totalPages}
                </button>
              </>
            )}

            <button
              onClick={() => handlePageChange(page + 1)}
              disabled={page >= totalPages}
              className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#1C1E26] border border-white/[0.08] text-[#969696] hover:text-[#F5F5F5] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Next ›
            </button>
          </div>

          <form onSubmit={handleJumpSubmit} className="flex items-center gap-2">
            <span className="text-xs text-[#969696]">Jump:</span>
            <input
              type="number"
              min={1}
              max={totalPages}
              value={jumpInput}
              onChange={(e) => setJumpInput(e.target.value)}
              placeholder="Page"
              className="w-16 bg-[#1C1E26] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-xs text-[#F5F5F5] placeholder-[#969696] focus:outline-none focus:border-[#5FCB87]"
            />
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-lg bg-[#5FCB87] hover:bg-[#84EFAB] text-[#15161B] text-xs font-bold transition-colors"
            >
              Go
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
