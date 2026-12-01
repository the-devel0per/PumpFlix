import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  fetchDiscoverCatalog,
  fetchTmdbGenres,
  NETWORKS_AND_STUDIOS,
} from '../../pages/Home/Fetcher';
import SEO from '../../pages/Home/SEO';
import {
  DiscoverContentType,
  DiscoverGenreItem,
  DiscoverMediaItem,
  DiscoverSortOption,
} from './discoverTypes';
import DiscoverHeader from './DiscoverHeader';
import GenreFilter from './GenreFilter';
import DiscoverGrid from './DiscoverGrid';
import DiscoverSkeleton from './DiscoverSkeleton';
import DiscoverPagination from './DiscoverPagination';

const VALID_TYPES: DiscoverContentType[] = ['all', 'movie', 'tv', 'networks'];
const VALID_SORTS: DiscoverSortOption[] = [
  'popularity.desc',
  'vote_average.desc',
  'trending',
  'recently_released',
  'upcoming',
  'latest_added',
];

export default function DiscoverPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const resultsTopRef = useRef<HTMLDivElement | null>(null);

  const paramType = searchParams.get('type') as DiscoverContentType | null;
  const paramSort = searchParams.get('sort') as DiscoverSortOption | null;
  const paramGenre = searchParams.get('genre') || 'all';
  const paramNetwork = searchParams.get('network') || 'netflix';
  const paramPage = Math.max(1, Math.min(500, Number(searchParams.get('page')) || 1));

  const [contentType, setContentType] = useState<DiscoverContentType>(
    paramType && VALID_TYPES.includes(paramType) ? paramType : 'all'
  );
  const [sortBy, setSortBy] = useState<DiscoverSortOption>(
    paramSort && VALID_SORTS.includes(paramSort) ? paramSort : 'popularity.desc'
  );
  const [selectedGenreKey, setSelectedGenreKey] = useState<string>(paramGenre);
  const [networkStudioId, setNetworkStudioId] = useState<string>(paramNetwork);
  const [page, setPage] = useState<number>(paramPage);

  const [movieGenres, setMovieGenres] = useState<{ id: number; name: string }[]>([]);
  const [tvGenres, setTvGenres] = useState<{ id: number; name: string }[]>([]);
  const [genresLoading, setGenresLoading] = useState<boolean>(true);

  const [items, setItems] = useState<DiscoverMediaItem[]>([]);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalResults, setTotalResults] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Sync URL params cleanly
  const syncParams = useCallback(
    (
      nextType: DiscoverContentType,
      nextGenre: string,
      nextSort: DiscoverSortOption,
      nextNetwork: string,
      nextPage: number
    ) => {
      const next = new URLSearchParams();
      if (nextType !== 'all') next.set('type', nextType);
      if (nextGenre !== 'all') next.set('genre', nextGenre);
      if (nextSort !== 'popularity.desc') next.set('sort', nextSort);
      if (nextType === 'networks' && nextNetwork !== 'netflix') next.set('network', nextNetwork);
      if (nextPage > 1) next.set('page', String(nextPage));
      setSearchParams(next, { replace: true });
    },
    [setSearchParams]
  );

  // Fetch dynamic TMDB genres
  useEffect(() => {
    const controller = new AbortController();
    setGenresLoading(true);
    Promise.all([
      fetchTmdbGenres('movie', controller.signal),
      fetchTmdbGenres('tv', controller.signal),
    ])
      .then(([m, t]) => {
        setMovieGenres(m);
        setTvGenres(t);
        setGenresLoading(false);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setGenresLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  // Build category-appropriate genre list from TMDB data
  const availableGenres = useMemo<DiscoverGenreItem[]>(() => {
    const activeNetwork = NETWORKS_AND_STUDIOS.find((n) => n.id === networkStudioId);
    const effectiveMode =
      contentType === 'networks' ? (activeNetwork?.mediaType || 'tv') : contentType;

    if (effectiveMode === 'movie') {
      return movieGenres.map((g) => ({
        key: String(g.id),
        name: g.name,
        movieId: g.id,
        tvId: null,
      }));
    }

    if (effectiveMode === 'tv') {
      return tvGenres.map((g) => ({
        key: String(g.id),
        name: g.name,
        movieId: null,
        tvId: g.id,
      }));
    }

    // 'all': merge movie & tv genres by normalized name
    const merged = new Map<string, DiscoverGenreItem>();
    movieGenres.forEach((g) => {
      const key = g.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      merged.set(key, { key, name: g.name, movieId: g.id, tvId: null });
    });
    tvGenres.forEach((g) => {
      const key = g.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const existing = merged.get(key);
      if (existing) {
        existing.tvId = g.id;
      } else {
        merged.set(key, { key, name: g.name, movieId: null, tvId: g.id });
      }
    });

    return Array.from(merged.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [contentType, networkStudioId, movieGenres, tvGenres]);

  // Reset invalid genre selection if category changes
  useEffect(() => {
    if (selectedGenreKey === 'all' || availableGenres.length === 0) return;
    const exists = availableGenres.some((g) => g.key === selectedGenreKey);
    if (!exists) {
      setSelectedGenreKey('all');
      syncParams(contentType, 'all', sortBy, networkStudioId, 1);
    }
  }, [availableGenres, selectedGenreKey, contentType, sortBy, networkStudioId, syncParams]);

  // Fetch Discover results with cancellation
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    const activeGenre = availableGenres.find((g) => g.key === selectedGenreKey);

    fetchDiscoverCatalog({
      contentType,
      genreId: activeGenre ? (activeGenre.movieId ?? activeGenre.tvId) : null,
      movieGenreId: activeGenre?.movieId ?? null,
      tvGenreId: activeGenre?.tvId ?? null,
      sortBy,
      page,
      networkStudioId,
      signal: controller.signal,
    })
      .then((res) => {
        setItems(res.results);
        setTotalPages(res.totalPages);
        setTotalResults(res.totalResults);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err.message || 'Failed to load catalog');
        setLoading(false);
      });

    return () => controller.abort();
  }, [contentType, selectedGenreKey, sortBy, page, networkStudioId, availableGenres]);

  const handleContentTypeChange = (nextType: DiscoverContentType) => {
    setContentType(nextType);
    setSelectedGenreKey('all');
    setPage(1);
    syncParams(nextType, 'all', sortBy, networkStudioId, 1);
  };

  const handleSortChange = (nextSort: DiscoverSortOption) => {
    setSortBy(nextSort);
    setPage(1);
    syncParams(contentType, selectedGenreKey, nextSort, networkStudioId, 1);
  };

  const handleGenreSelect = (nextKey: string) => {
    setSelectedGenreKey(nextKey);
    setPage(1);
    syncParams(contentType, nextKey, sortBy, networkStudioId, 1);
  };

  const handleNetworkChange = (nextNetId: string) => {
    setNetworkStudioId(nextNetId);
    setPage(1);
    syncParams(contentType, selectedGenreKey, sortBy, nextNetId, 1);
  };

  const handlePageChange = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages || 1, nextPage));
    setPage(clamped);
    syncParams(contentType, selectedGenreKey, sortBy, networkStudioId, clamped);
    resultsTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-[#08090B] text-[#F5F5F5] pt-24 pb-16 overflow-x-hidden">
      <SEO
        title="Discover — All Movies & TV Shows | PumpFlix"
        description="Explore thousands of blockbuster films and television series across every genre on PumpFlix."
      />

      <div className="max-w-[1800px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-[74px]">
        <DiscoverHeader
          contentType={contentType}
          onContentTypeChange={handleContentTypeChange}
          sortBy={sortBy}
          onSortChange={handleSortChange}
        />

        {/* Networks & Studios Sub-bar when selected */}
        {contentType === 'networks' && (
          <div className="pt-5 pb-1 flex items-center gap-2 overflow-x-auto hide-scrollbar">
            {NETWORKS_AND_STUDIOS.map((net) => {
              const isActive = networkStudioId === net.id;
              return (
                <button
                  key={net.id}
                  type="button"
                  onClick={() => handleNetworkChange(net.id)}
                  className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    isActive
                      ? 'bg-[#5FCB87] border-[#5FCB87] text-[#08090B]'
                      : 'bg-[#111216] border-white/[0.09] text-[#92939A] hover:text-[#F5F5F5] hover:border-white/25'
                  }`}
                >
                  {net.name}
                </button>
              );
            })}
          </div>
        )}

        <GenreFilter
          genres={availableGenres}
          selectedKey={selectedGenreKey}
          onSelect={handleGenreSelect}
          loading={genresLoading}
        />

        <div ref={resultsTopRef} className="scroll-mt-24">
          {error ? (
            <div className="py-20 text-center border border-white/[0.09] rounded-2xl bg-[#111216] mt-4">
              <p className="text-sm font-semibold text-[#F5F5F5]">{error}</p>
              <button
                type="button"
                onClick={() => handlePageChange(page)}
                className="mt-4 px-5 py-2 rounded-full bg-[#5FCB87] hover:bg-[#84EFAB] text-[#08090B] text-xs font-bold transition-colors"
              >
                Retry
              </button>
            </div>
          ) : loading ? (
            <DiscoverSkeleton />
          ) : (
            <>
              <DiscoverGrid items={items} />
              <DiscoverPagination
                page={page}
                totalPages={totalPages}
                totalResults={totalResults}
                onPageChange={handlePageChange}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
