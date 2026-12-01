import { memo, useEffect, useState } from 'react';
import { fetchNetworkLogo } from '../../pages/Home/Fetcher';

export interface StudioItem {
  id: string;
  name: string;
  kind: 'network' | 'company';
  tmdbId: number;
  short: string;
}

interface StudioCardProps {
  studio: StudioItem;
  onSelect: (studio: StudioItem) => void;
}

const LOGO_BASE = 'https://image.tmdb.org/t/p/w300';

function StudioCard({ studio, onSelect }: StudioCardProps) {
  const [logoPath, setLogoPath] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchNetworkLogo(studio.tmdbId, controller.signal).then((path) => {
      if (path) setLogoPath(path);
    });
    return () => controller.abort();
  }, [studio.tmdbId]);

  return (
    <button
      type="button"
      onClick={() => onSelect(studio)}
      className="group h-[130px] rounded-2xl bg-[#111216] hover:bg-[#191A1F] border border-white/[0.09] hover:border-[#5FCB87]/40 px-4 py-4 flex flex-col items-center justify-between text-center transition-colors duration-200 focus:outline-none"
    >
      <div className="flex-1 flex items-center justify-center w-full overflow-hidden">
        {logoPath ? (
          <img
            src={`${LOGO_BASE}${logoPath}`}
            alt={studio.name}
            loading="lazy"
            className="max-h-9 max-w-[115px] object-contain brightness-0 invert opacity-90 group-hover:opacity-100 transition-opacity"
          />
        ) : (
          <span className="text-base font-black tracking-tight text-[#F5F5F5] group-hover:text-[#5FCB87] transition-colors">
            {studio.short}
          </span>
        )}
      </div>

      <span className="text-[11px] font-medium text-[#92939A] group-hover:text-[#F5F5F5] line-clamp-1 transition-colors">
        {studio.name}
      </span>
    </button>
  );
}

export default memo(StudioCard);
