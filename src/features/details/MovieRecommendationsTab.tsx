import { useEffect, useState } from 'react';
import { FaStar } from 'react-icons/fa';
import { fetchModalRecommendations } from '../../pages/Home/Fetcher';

const POSTER_BASE = 'https://image.tmdb.org/t/p/w342';

interface MovieRecommendationsTabProps {
  id: string;
  type: 'movie' | 'tv';
  onSelectRelated: (nextId: number, nextType: 'movie' | 'tv') => void;
}

export default function MovieRecommendationsTab({
  id,
  type,
  onSelectRelated,
}: MovieRecommendationsTabProps) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    fetchModalRecommendations(type, id, controller.signal)
      .then((list) => {
        setItems(list);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setLoading(false);
      });
    return () => controller.abort();
  }, [id, type]);

  if (loading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="aspect-[2/3] rounded-xl bg-[#191A1F] animate-pulse" />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return <p className="text-sm text-[#92939A] py-4">No similar titles found.</p>;
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
      {items.slice(0, 15).map((item) => {
        const title = item.title || item.name;
        const year = (item.release_date || item.first_air_date)?.slice(0, 4);
        const rating = item.vote_average > 0 ? item.vote_average.toFixed(1) : null;
        const itemType = item.media_type === 'tv' ? 'tv' : 'movie';

        return (
          <div
            key={`${itemType}-${item.id}`}
            onClick={() => onSelectRelated(item.id, itemType)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectRelated(item.id, itemType);
              }
            }}
            className="group cursor-pointer focus:outline-none"
          >
            <div className="relative w-full aspect-[2/3] rounded-xl overflow-hidden bg-[#191A1F] border border-white/[0.08]">
              <img
                src={`${POSTER_BASE}${item.poster_path}`}
                alt={title}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
              />
            </div>
            <p className="mt-2 text-xs font-semibold text-[#F5F5F5] line-clamp-1">{title}</p>
            <div className="flex items-center gap-1.5 text-[11px] text-[#92939A] mt-0.5">
              {rating && (
                <>
                  <span className="inline-flex items-center gap-1 text-[#F5F5F5]/90">
                    <FaStar className="text-[#5FCB87] text-[9px]" />
                    {rating}
                  </span>
                  <span className="text-white/20">/</span>
                </>
              )}
              {year && <span>{year}</span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
