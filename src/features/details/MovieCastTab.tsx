import { useNavigate } from 'react-router-dom';
import { FaUser } from 'react-icons/fa';
import { toSlug } from '../../pages/Home/urlUtils';

const PROFILE_BASE = 'https://image.tmdb.org/t/p/w342';

interface MovieCastTabProps {
  cast: any[];
  onNavigateClose: () => void;
}

export default function MovieCastTab({ cast, onNavigateClose }: MovieCastTabProps) {
  const navigate = useNavigate();

  if (!cast || cast.length === 0) {
    return (
      <p className="text-sm text-[#92939A] py-4">No cast information available.</p>
    );
  }

  return (
    <div className="flex gap-3.5 overflow-x-auto hide-scrollbar pb-2">
      {cast.slice(0, 24).map((actor) => (
        <button
          key={`${actor.id}-${actor.credit_id || actor.character}`}
          type="button"
          onClick={() => {
            onNavigateClose();
            navigate(`/person/${actor.id}/${toSlug(actor.name)}`);
          }}
          className="group shrink-0 w-[130px] sm:w-[145px] text-left focus:outline-none"
        >
          <div className="w-full aspect-[2/3] rounded-xl overflow-hidden bg-[#191A1F] border border-white/[0.08] group-hover:border-[#5FCB87]/50 transition-colors flex items-center justify-center">
            {actor.profile_path ? (
              <img
                src={`${PROFILE_BASE}${actor.profile_path}`}
                alt={actor.name}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
              />
            ) : (
              <FaUser className="text-2xl text-[#92939A]" />
            )}
          </div>
          <p className="mt-2 text-xs font-bold text-[#F5F5F5] group-hover:text-[#5FCB87] line-clamp-1 transition-colors">
            {actor.name}
          </p>
          {actor.character && (
            <p className="text-[11px] text-[#92939A] line-clamp-1">{actor.character}</p>
          )}
        </button>
      ))}
    </div>
  );
}
