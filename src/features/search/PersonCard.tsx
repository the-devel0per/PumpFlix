import { memo } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaUser } from 'react-icons/fa';
import { toSlug } from '../../pages/Home/urlUtils';

const PROFILE_BASE = 'https://image.tmdb.org/t/p/w185';

export interface PersonItem {
  id: number;
  name: string;
  profile_path?: string | null;
  known_for_department?: string;
  known_for?: { title?: string; name?: string }[];
}

interface PersonCardProps {
  person: PersonItem;
}

function PersonCard({ person }: PersonCardProps) {
  const navigate = useNavigate();

  const knownTitles = (person.known_for || [])
    .map((k) => k.title || k.name)
    .filter(Boolean)
    .slice(0, 2)
    .join(', ');

  const subtitle = knownTitles || person.known_for_department || 'Artist';

  const handleClick = () => {
    navigate(`/person/${person.id}/${toSlug(person.name)}`, {
      state: { from: '/search' },
    });
  };

  return (
    <div
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleClick();
        }
      }}
      className="group h-[196px] rounded-2xl bg-[#111216] hover:bg-[#191A1F] border border-white/[0.09] hover:border-[#5FCB87]/40 px-3 py-4 flex flex-col items-center justify-center text-center cursor-pointer transition-colors duration-200 focus:outline-none"
    >
      <div className="w-[104px] h-[104px] rounded-full overflow-hidden bg-[#191A1F] border-2 border-white/[0.1] group-hover:border-[#5FCB87] transition-colors duration-200 shrink-0 flex items-center justify-center">
        {person.profile_path ? (
          <img
            src={`${PROFILE_BASE}${person.profile_path}`}
            alt={person.name}
            loading="lazy"
            className="w-full h-full object-cover"
          />
        ) : (
          <FaUser className="text-2xl text-[#92939A]" />
        )}
      </div>

      <h3 className="mt-3 text-xs font-bold text-[#F5F5F5] group-hover:text-[#5FCB87] line-clamp-1 w-full transition-colors duration-200">
        {person.name}
      </h3>
      <p className="mt-0.5 text-[11px] text-[#92939A] line-clamp-1 w-full">
        {subtitle}
      </p>
    </div>
  );
}

export default memo(PersonCard);
