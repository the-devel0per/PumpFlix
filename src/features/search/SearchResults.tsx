import { FaArrowLeft } from 'react-icons/fa';
import DiscoverCard from '../discover/DiscoverCard';
import DiscoverSkeleton from '../discover/DiscoverSkeleton';
import DiscoverPagination from '../discover/DiscoverPagination';
import PersonCard, { PersonItem } from './PersonCard';
import { StudioItem } from './StudioCard';

export type SearchFilterType = 'all' | 'movie' | 'tv' | 'person';

interface SearchResultsProps {
  query: string;
  studio: StudioItem | null;
  filter: SearchFilterType;
  onFilterChange: (next: SearchFilterType) => void;
  results: any[];
  totalPages: number;
  totalResults: number;
  page: number;
  onPageChange: (nextPage: number) => void;
  loading: boolean;
  error: string | null;
  onReset: () => void;
}

const FILTER_TABS: { id: SearchFilterType; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'movie', label: 'Movies' },
  { id: 'tv', label: 'TV Shows' },
  { id: 'person', label: 'People' },
];

export default function SearchResults({
  query,
  studio,
  filter,
  onFilterChange,
  results,
  totalPages,
  totalResults,
  page,
  onPageChange,
  loading,
  error,
  onReset,
}: SearchResultsProps) {
  const mediaItems = results.filter(
    (item) => (item.media_type === 'movie' || item.media_type === 'tv') && item.poster_path
  );
  const peopleItems = results.filter((item) => item.media_type === 'person') as PersonItem[];

  const availableTabs = studio
    ? FILTER_TABS.filter((t) => t.id !== 'person')
    : FILTER_TABS;

  return (
    <section className="pt-2 pb-12">
      {/* Results Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/[0.09] mb-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#111216] border border-white/[0.09] hover:border-[#5FCB87]/50 text-xs font-semibold text-[#92939A] hover:text-[#F5F5F5] transition-colors"
          >
            <FaArrowLeft className="text-[10px]" />
            <span>Back</span>
          </button>

          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#F5F5F5] tracking-tight">
              {studio ? `${studio.name} Catalog` : `Results for "${query}"`}
            </h2>
            {!loading && (
              <p className="text-xs text-[#92939A]">
                {totalResults.toLocaleString()} {totalResults === 1 ? 'result' : 'results'} found
              </p>
            )}
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="inline-flex items-center gap-1 bg-[#111216] border border-white/[0.09] rounded-full p-1 self-start sm:self-auto">
          {availableTabs.map((t) => {
            const isActive = filter === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onFilterChange(t.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-[#F5F5F5] text-[#08090B]'
                    : 'text-[#92939A] hover:text-[#F5F5F5]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Loading / Error / Empty / Results */}
      {error ? (
        <div className="py-16 text-center rounded-2xl bg-[#111216] border border-white/[0.09]">
          <p className="text-sm font-semibold text-[#F5F5F5]">{error}</p>
        </div>
      ) : loading ? (
        <DiscoverSkeleton />
      ) : mediaItems.length === 0 && peopleItems.length === 0 ? (
        <div className="py-20 text-center rounded-2xl bg-[#111216] border border-white/[0.09]">
          <p className="text-sm font-semibold text-[#F5F5F5]">No results found</p>
          <p className="text-xs text-[#92939A] mt-1">
            Try a different title, actor, director, or studio name.
          </p>
        </div>
      ) : (
        <div className="space-y-10">
          {peopleItems.length > 0 && (
            <div>
              <h3 className="text-sm font-bold uppercase tracking-[0.16em] text-[#92939A] mb-4">
                People
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-3.5">
                {peopleItems.map((p) => (
                  <PersonCard key={`person-${p.id}`} person={p} />
                ))}
              </div>
            </div>
          )}

          {mediaItems.length > 0 && (
            <div>
              {peopleItems.length > 0 && (
                <h3 className="text-sm font-bold uppercase tracking-[0.16em] text-[#92939A] mb-4">
                  Movies &amp; TV Shows
                </h3>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-x-5 gap-y-8">
                {mediaItems.map((item) => (
                  <DiscoverCard key={`${item.media_type}-${item.id}`} item={item} />
                ))}
              </div>
            </div>
          )}

          <DiscoverPagination
            page={page}
            totalPages={totalPages}
            totalResults={totalResults}
            onPageChange={onPageChange}
          />
        </div>
      )}
    </section>
  );
}
