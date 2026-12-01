import { FaPlay } from 'react-icons/fa';

interface MovieTrailersSectionProps {
  videos: any[];
  onPlayVideo: (youtubeKey: string) => void;
}

export default function MovieTrailersSection({ videos, onPlayVideo }: MovieTrailersSectionProps) {
  if (!videos || videos.length === 0) return null;

  return (
    <section className="pt-6 border-t border-white/[0.08]">
      <h3 className="text-base sm:text-lg font-bold text-[#F5F5F5] tracking-tight mb-4">
        Trailers &amp; Clips
      </h3>

      <div className="flex gap-4 overflow-x-auto hide-scrollbar pb-2">
        {videos.slice(0, 10).map((vid) => (
          <button
            key={vid.id || vid.key}
            type="button"
            onClick={() => onPlayVideo(vid.key)}
            className="group shrink-0 w-[235px] sm:w-[260px] text-left focus:outline-none"
          >
            <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-[#191A1F] border border-white/[0.08]">
              <img
                src={`https://img.youtube.com/vi/${vid.key}/hqdefault.jpg`}
                alt={vid.name}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-black/35 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                <span className="w-10 h-10 rounded-full bg-[#F5F5F5] group-hover:bg-[#5FCB87] text-[#08090B] flex items-center justify-center transition-colors">
                  <FaPlay className="text-xs ml-0.5" />
                </span>
              </div>
              {vid.type && (
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/75 text-[#F5F5F5] text-[10px] font-semibold">
                  {vid.type}
                </span>
              )}
            </div>
            <p className="mt-2 text-xs font-semibold text-[#F5F5F5] line-clamp-1">{vid.name}</p>
          </button>
        ))}
      </div>
    </section>
  );
}
