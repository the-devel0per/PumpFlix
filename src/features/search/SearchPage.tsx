import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { fetchSearchCatalog, ICONIC_STUDIOS } from '../../pages/Home/Fetcher';
import { toSlug } from '../../pages/Home/urlUtils';
import SEO from '../../pages/Home/SEO';
import SearchHero from './SearchHero';
import TrendingPeople from './TrendingPeople';
import TrendingStudios from './TrendingStudios';
import SearchResults, { SearchFilterType } from './SearchResults';
import { StudioItem } from './StudioCard';

const DEBOUNCE_MS = 300;

export default function SearchPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialQuery = searchParams.get('q') || '';
  const initialFilter = (searchParams.get('filter') as SearchFilterType) || 'all';
  const initialStudioId = searchParams.get('studio') || '';
  const initialPage = Math.max(1, Math.min(500, Number(searchParams.get('page')) || 1));

  const [inputValue, setInputValue] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const [filter, setFilter] = useState<SearchFilterType>(initialFilter);
  const [activeStudio, setActiveStudio] = useState<StudioItem | null>(() => {
    if (!initialStudioId) return null;
    return (ICONIC_STUDIOS as StudioItem[]).find((s) => s.id === initialStudioId) || null;
  });
  const [page, setPage] = useState(initialPage);

  const [results, setResults] = useState<any[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const syncUrl = useCallback(
    (q: string, f: SearchFilterType, studio: StudioItem | null, p: number) => {
      const next = new URLSearchParams();
      if (q.trim()) next.set('q', q.trim());
      if (f !== 'all') next.set('filter', f);
      if (studio) next.set('studio', studio.id);
      if (p > 1) next.set('page', String(p));
      setSearchParams(next, { replace: true });
    },
    [setSearchParams]
  );

  // Debounce query input by ~300ms
  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = inputValue.trim();
      setDebouncedQuery(trimmed);
      if (trimmed) {
        setActiveStudio(null);
      }
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [inputValue]);

  const isResultsMode = Boolean(debouncedQuery || activeStudio);

  // Execute search / studio fetch with request cancellation
  useEffect(() => {
    if (!isResultsMode) {
      setResults([]);
      setTotalPages(1);
      setTotalResults(0);
      setLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchSearchCatalog({
      query: debouncedQuery,
      filter,
      page,
      studio: activeStudio,
      signal: controller.signal,
    })
      .then((res) => {
        setResults(res.results);
        setTotalPages(res.totalPages);
        setTotalResults(res.totalResults);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err.message || 'Search failed');
        setLoading(false);
      });

    return () => controller.abort();
  }, [isResultsMode, debouncedQuery, filter, page, activeStudio]);

  const handleSubmit = () => {
    const trimmed = inputValue.trim();
    setActiveStudio(null);
    setDebouncedQuery(trimmed);
    setPage(1);
    syncUrl(trimmed, filter, null, 1);
  };

  const handleClear = () => {
    setInputValue('');
    setDebouncedQuery('');
    setActiveStudio(null);
    setFilter('all');
    setPage(1);
    syncUrl('', 'all', null, 1);
  };

  const handleSelectSuggestion = (term: string) => {
    setActiveStudio(null);
    setInputValue(term);
    setDebouncedQuery(term);
    setFilter('all');
    setPage(1);
    syncUrl(term, 'all', null, 1);
  };

  const handleSelectStudio = (studio: StudioItem) => {
    navigate(`/studio/${studio.kind}/${studio.tmdbId}/${toSlug(studio.name)}`, {
      state: { from: '/search' },
    });
  };

  const handleFilterChange = (nextFilter: SearchFilterType) => {
    setFilter(nextFilter);
    setPage(1);
    syncUrl(debouncedQuery, nextFilter, activeStudio, 1);
  };

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    syncUrl(debouncedQuery, filter, activeStudio, nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#08090B] text-[#F5F5F5] pt-24 pb-16 overflow-x-hidden">
      <SEO
        title={
          debouncedQuery
            ? `"${debouncedQuery}" — Search | PumpFlix`
            : activeStudio
              ? `${activeStudio.name} — Search | PumpFlix`
              : 'Search PumpFlix — Movies, TV Shows, Stars & Studios'
        }
        description="Search movies, TV shows, anime, actors, directors, and iconic studios on PumpFlix."
      />

      <div className="max-w-[1800px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-[74px]">
        <SearchHero
          query={inputValue}
          onQueryChange={(val) => {
            setInputValue(val);
            setPage(1);
            if (!val.trim() && !activeStudio) {
              syncUrl('', filter, null, 1);
            }
          }}
          onSubmit={handleSubmit}
          onClear={handleClear}
          onSelectSuggestion={handleSelectSuggestion}
          loading={loading}
        />

        {isResultsMode ? (
          <SearchResults
            query={debouncedQuery}
            studio={activeStudio}
            filter={filter}
            onFilterChange={handleFilterChange}
            results={results}
            totalPages={totalPages}
            totalResults={totalResults}
            page={page}
            onPageChange={handlePageChange}
            loading={loading}
            error={error}
            onReset={handleClear}
          />
        ) : (
          <div className="pt-4">
            <TrendingPeople />
            <TrendingStudios onSelectStudio={handleSelectStudio} />
          </div>
        )}
      </div>
    </div>
  );
}
