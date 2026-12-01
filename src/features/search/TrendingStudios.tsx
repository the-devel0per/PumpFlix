import { FaFire } from 'react-icons/fa';
import { ICONIC_STUDIOS } from '../../pages/Home/Fetcher';
import StudioCard, { StudioItem } from './StudioCard';

interface TrendingStudiosProps {
  onSelectStudio: (studio: StudioItem) => void;
}

export default function TrendingStudios({ onSelectStudio }: TrendingStudiosProps) {
  return (
    <section className="mb-14">
      <div className="flex items-center gap-2 mb-5">
        <FaFire className="text-[#5FCB87] text-base" />
        <h2 className="text-[#F5F5F5] text-lg sm:text-xl font-bold tracking-tight">
          Iconic Studios &amp; Networks
        </h2>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-3.5">
        {(ICONIC_STUDIOS as StudioItem[]).map((studio) => (
          <StudioCard key={studio.id} studio={studio} onSelect={onSelectStudio} />
        ))}
      </div>
    </section>
  );
}
