import { HiSparkles } from 'react-icons/hi';
import { DiscoverContentType, DiscoverSortOption } from './discoverTypes';
import ContentTypeFilter from './ContentTypeFilter';
import SortDropdown from './SortDropdown';

interface DiscoverHeaderProps {
  contentType: DiscoverContentType;
  onContentTypeChange: (next: DiscoverContentType) => void;
  sortBy: DiscoverSortOption;
  onSortChange: (next: DiscoverSortOption) => void;
}

const HEADING_MAP: Record<DiscoverContentType, string> = {
  all: 'All Movies & TV Shows',
  movie: 'All Movies',
  tv: 'All TV Shows',
  networks: 'Networks & Studios',
};

export default function DiscoverHeader({
  contentType,
  onContentTypeChange,
  sortBy,
  onSortChange,
}: DiscoverHeaderProps) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-white/[0.09]">
      <div>
        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.2em] uppercase text-[#5FCB87] mb-2">
          <HiSparkles className="text-sm" />
          <span>LIVE TMDB CATALOG</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[#F5F5F5]">
          {HEADING_MAP[contentType]}
        </h1>
        <p className="text-xs sm:text-sm text-[#92939A] mt-1.5">
          Explore thousands of blockbuster films and television series across every genre.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <ContentTypeFilter value={contentType} onChange={onContentTypeChange} />
        <SortDropdown value={sortBy} onChange={onSortChange} />
      </div>
    </div>
  );
}
