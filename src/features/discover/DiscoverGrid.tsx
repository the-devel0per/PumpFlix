import { DiscoverMediaItem } from './discoverTypes';
import DiscoverCard from './DiscoverCard';

interface DiscoverGridProps {
  items: DiscoverMediaItem[];
}

export default function DiscoverGrid({ items }: DiscoverGridProps) {
  if (items.length === 0) {
    return (
      <div className="py-24 text-center border border-white/[0.06] rounded-2xl bg-[#111216]/60 mt-4">
        <p className="text-sm font-semibold text-[#F5F5F5]">No titles match these filters</p>
        <p className="text-xs text-[#92939A] mt-1">
          Try selecting another genre, sort order, or content category.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-x-5 gap-y-8 mt-2">
      {items.map((item) => (
        <DiscoverCard key={`${item.media_type || 'movie'}-${item.id}`} item={item} />
      ))}
    </div>
  );
}
