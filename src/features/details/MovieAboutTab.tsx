import { useNavigate } from 'react-router-dom';
import { FaUser } from 'react-icons/fa';
import { toSlug } from '../../pages/Home/urlUtils';

const PROFILE_BASE = 'https://image.tmdb.org/t/p/w185';
const LOGO_BASE = 'https://image.tmdb.org/t/p/w185';

interface MovieAboutTabProps {
  details: any;
  type: 'movie' | 'tv';
  onNavigateClose: () => void;
}

const formatCurrency = (val?: number): string | null => {
  if (!val || val <= 0) return null;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(val);
};

export default function MovieAboutTab({ details, type, onNavigateClose }: MovieAboutTabProps) {
  const navigate = useNavigate();

  const crew = details?.credits?.crew || [];
  const directors =
    type === 'tv' && details?.created_by?.length
      ? details.created_by
      : crew.filter((c: any) => c.job === 'Director').slice(0, 4);

  const writers = crew
    .filter((c: any) => ['Screenplay', 'Writer', 'Story'].includes(c.job))
    .filter((c: any, idx: number, arr: any[]) => arr.findIndex((x) => x.id === c.id) === idx)
    .slice(0, 4);

  const studios = details?.production_companies || [];

  const cert =
    type === 'tv'
      ? details?.content_ratings?.results?.find((r: any) => r.iso_3166_1 === 'US')?.rating
      : details?.release_dates?.results?.find((r: any) => r.iso_3166_1 === 'US')?.release_dates?.find((d: any) => d.certification)?.certification;

  const metaItems = [
    { label: 'Status', value: details.status },
    { label: 'Release date', value: details.release_date || details.first_air_date },
    {
      label: type === 'tv' ? 'Episodes' : 'Runtime',
      value:
        type === 'tv'
          ? details.number_of_episodes
            ? `${details.number_of_episodes} episodes`
            : null
          : details.runtime
            ? `${details.runtime} min`
            : null,
    },
    { label: 'Budget', value: formatCurrency(details.budget) },
    { label: 'Box office', value: formatCurrency(details.revenue) },
    { label: 'Original language', value: details.original_language?.toUpperCase() },
    { label: 'Content rating', value: cert },
    {
      label: 'Country of origin',
      value: details.origin_country?.join(', ') || details.production_countries?.map((c: any) => c.iso_3166_1).join(', '),
    },
  ].filter((m) => Boolean(m.value));

  const goPerson = (person: any) => {
    onNavigateClose();
    navigate(`/person/${person.id}/${toSlug(person.name)}`);
  };

  const goStudio = (company: any) => {
    onNavigateClose();
    navigate(`/studio/company/${company.id}/${toSlug(company.name)}`);
  };

  return (
    <div className="space-y-6">
      {/* Directors & Writers */}
      {(directors.length > 0 || writers.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {directors.length > 0 && (
            <div>
              <h4 className="text-[11px] font-bold tracking-[0.18em] uppercase text-[#92939A] mb-2.5">
                {type === 'tv' ? 'Created by' : 'Directed by'}
              </h4>
              <div className="flex flex-wrap gap-2">
                {directors.map((p: any) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => goPerson(p)}
                    className="inline-flex items-center gap-2.5 pr-3.5 pl-1.5 py-1.5 rounded-full bg-[#191A1F] hover:bg-white/10 border border-white/[0.08] hover:border-[#5FCB87]/50 text-xs font-semibold text-[#F5F5F5] transition-colors"
                  >
                    <span className="w-7 h-7 rounded-full overflow-hidden bg-[#111216] flex items-center justify-center shrink-0">
                      {p.profile_path ? (
                        <img
                          src={`${PROFILE_BASE}${p.profile_path}`}
                          alt={p.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <FaUser className="text-[10px] text-[#92939A]" />
                      )}
                    </span>
                    <span>{p.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {writers.length > 0 && (
            <div>
              <h4 className="text-[11px] font-bold tracking-[0.18em] uppercase text-[#92939A] mb-2.5">
                Written by
              </h4>
              <div className="flex flex-wrap gap-2">
                {writers.map((p: any) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => goPerson(p)}
                    className="inline-flex items-center gap-2.5 pr-3.5 pl-1.5 py-1.5 rounded-full bg-[#191A1F] hover:bg-white/10 border border-white/[0.08] hover:border-[#5FCB87]/50 text-xs font-semibold text-[#F5F5F5] transition-colors"
                  >
                    <span className="w-7 h-7 rounded-full overflow-hidden bg-[#111216] flex items-center justify-center shrink-0">
                      {p.profile_path ? (
                        <img
                          src={`${PROFILE_BASE}${p.profile_path}`}
                          alt={p.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <FaUser className="text-[10px] text-[#92939A]" />
                      )}
                    </span>
                    <span>{p.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Metadata Grid — clean 2-column layout */}
      {metaItems.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-4 pt-4 border-t border-white/[0.06]">
          {metaItems.map((m) => (
            <div key={m.label} className="flex items-baseline justify-between gap-4 border-b border-white/[0.04] pb-2.5">
              <span className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#92939A]">
                {m.label}
              </span>
              <span className="text-xs sm:text-sm font-semibold text-[#F5F5F5] text-right">
                {m.value}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Production Studios */}
      {studios.length > 0 && (
        <div className="pt-2 border-t border-white/[0.06]">
          <h4 className="text-[11px] font-bold tracking-[0.18em] uppercase text-[#92939A] mb-3">
            Production studios
          </h4>
          <div className="flex flex-wrap gap-2.5">
            {studios.map((s: any) => (
              <button
                key={s.id}
                type="button"
                onClick={() => goStudio(s)}
                className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#191A1F] hover:bg-white/10 border border-white/[0.08] hover:border-[#5FCB87]/50 text-xs font-semibold text-[#F5F5F5] transition-colors"
              >
                {s.logo_path && (
                  <img
                    src={`${LOGO_BASE}${s.logo_path}`}
                    alt={s.name}
                    className="h-4 max-w-[60px] object-contain brightness-0 invert"
                  />
                )}
                <span>{s.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
