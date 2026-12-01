import { BiSortAlt2, BiChevronDown } from 'react-icons/bi';
import { DiscoverSortOption } from './discoverTypes';

interface SortDropdownProps {
  value: DiscoverSortOption;
  onChange: (next: DiscoverSortOption) => void;
}

const SORT_OPTIONS: { value: DiscoverSortOption; label: string }[] = [
  { value: 'popularity.desc', label: 'Most Popular' },
  { value: 'vote_average.desc', label: 'Top Rated' },
  { value: 'trending', label: 'Trending' },
  { value: 'recently_released', label: 'Recently Released' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'latest_added', label: 'Latest Added' },
];

export default function SortDropdown({ value, onChange }: SortDropdownProps) {
  return (
    <div className="relative inline-flex items-center">
      <BiSortAlt2 className="absolute left-3.5 text-[#5FCB87] text-sm pointer-events-none" />
      <select
        aria-label="Sort catalog"
        value={value}
        onChange={(e) => onChange(e.target.value as DiscoverSortOption)}
        className="appearance-none bg-[#111216] border border-white/[0.09] hover:border-white/20 focus:border-[#5FCB87] text-[#F5F5F5] text-xs font-semibold pl-9 pr-9 py-2.5 rounded-full focus:outline-none cursor-pointer transition-colors"
      >
        {SORT_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-[#111216] text-[#F5F5F5]">
            {opt.label}
          </option>
        ))}
      </select>
      <BiChevronDown className="absolute right-3.5 text-[#92939A] text-sm pointer-events-none" />
    </div>
  );
}
