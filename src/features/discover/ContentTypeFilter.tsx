import { HiSparkles } from 'react-icons/hi';
import { BiMoviePlay, BiTv, BiBuildings } from 'react-icons/bi';
import { DiscoverContentType } from './discoverTypes';

interface ContentTypeFilterProps {
  value: DiscoverContentType;
  onChange: (next: DiscoverContentType) => void;
}

const OPTIONS: { id: DiscoverContentType; label: string; Icon: typeof HiSparkles }[] = [
  { id: 'all', label: 'All', Icon: HiSparkles },
  { id: 'movie', label: 'Movies', Icon: BiMoviePlay },
  { id: 'tv', label: 'TV Shows', Icon: BiTv },
  { id: 'networks', label: 'Networks & Studios', Icon: BiBuildings },
];

export default function ContentTypeFilter({ value, onChange }: ContentTypeFilterProps) {
  return (
    <div
      role="tablist"
      aria-label="Content type filter"
      className="inline-flex flex-wrap items-center gap-1 bg-[#111216] border border-white/[0.09] rounded-full p-1"
    >
      {OPTIONS.map(({ id, label, Icon }) => {
        const isActive = value === id;
        return (
          <button
            key={id}
            role="tab"
            aria-selected={isActive}
            type="button"
            onClick={() => onChange(id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors duration-200 ${
              isActive
                ? 'bg-[#F5F5F5] text-[#08090B]'
                : 'text-[#92939A] hover:text-[#F5F5F5] hover:bg-white/[0.04]'
            }`}
          >
            <Icon className={`text-sm ${isActive ? 'text-[#08090B]' : 'text-[#92939A]'}`} />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
