const BACKDROP_BASE = 'https://image.tmdb.org/t/p/w1280';

interface MovieDetailsHeroProps {
  details: any;
  type: 'movie' | 'tv';
}

const formatRuntime = (minutes?: number): string | null => {
  if (!minutes || minutes <= 0) return null;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0 && m > 0) return `${h}H ${m}M`;
  if (h > 0) return `${h}H`;
  return `${m}M`;
};

const extractCertification = (details: any, type: 'movie' | 'tv'): string | null => {
  if (type === 'tv') {
    const us = details?.content_ratings?.results?.find((r: any) => r.iso_3166_1 === 'US');
    return us?.rating || details?.content_ratings?.results?.[0]?.rating || null;
  }
  const us = details?.release_dates?.results?.find((r: any) => r.iso_3166_1 === 'US');
  const cert = us?.release_dates?.find((d: any) => d.certification)?.certification;
  return cert || null;
};

export default function MovieDetailsHero({ details, type }: MovieDetailsHeroProps) {
  const title = details.title || details.name;
  const release = details.release_date || details.first_air_date;
  const year = release ? release.slice(0, 4) : null;
  const runtimeStr =
    type === 'movie'
      ? formatRuntime(details.runtime)
      : details.number_of_seasons
        ? `${details.number_of_seasons} Season${details.number_of_seasons > 1 ? 's' : ''}`
        : null;
  const certification = extractCertification(details, type);
  const rating = details.vote_average ? Number(details.vote_average).toFixed(1) : null;
  const votes = details.vote_count ? Number(details.vote_count).toLocaleString() : null;
  const genres = details.genres || [];

  return (
    <div className="relative pt-14 sm:pt-20 pb-6 px-5 sm:px-10 overflow-hidden">
      {/* Backdrop Artwork */}
      {details.backdrop_path && (
        <img
          src={`${BACKDROP_BASE}${details.backdrop_path}`}
          alt={title}
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover object-top opacity-45"
        />
      )}

      {/* Gradients blending smoothly into modal surface #0D0E12 */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#0D0E12] via-[#0D0E12]/70 to-[#0D0E12]/35 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#0D0E12]/95 via-[#0D0E12]/55 to-transparent pointer-events-none" />

      <div className="relative z-10 max-w-3xl">
        {/* Top Metadata Line */}
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold tracking-[0.2em] uppercase text-[#92939A] mb-3">
          <span className="w-5 h-[1.5px] bg-[#5FCB87]" />
          <span className="text-[#F5F5F5]">{type === 'tv' ? 'SERIES' : 'FILM'}</span>
          {year && (
            <>
              <span className="text-white/25">/</span>
              <span>{year}</span>
            </>
          )}
          {runtimeStr && (
            <>
              <span className="text-white/25">/</span>
              <span>{runtimeStr}</span>
            </>
          )}
          {certification && (
            <>
              <span className="text-white/25">/</span>
              <span className="text-[#F5F5F5]">{certification}</span>
            </>
          )}
        </div>

        {/* Large Title */}
        <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-[#F5F5F5] leading-[1.04] mb-4">
          {title}
        </h2>

        {/* Rating Ring + Votes + Genre Badges */}
        <div className="flex flex-wrap items-center gap-3">
          {rating && (
            <div className="flex items-center gap-2.5 pr-1">
              <div className="w-10 h-10 rounded-full border-2 border-[#5FCB87] bg-[#111216]/90 flex items-center justify-center text-xs font-extrabold text-[#F5F5F5]">
                {rating}
              </div>
              <div className="leading-tight">
                <div className="text-[11px] font-semibold text-[#F5F5F5]">TMDB score</div>
                {votes && <div className="text-[11px] text-[#92939A]">{votes} votes</div>}
              </div>
            </div>
          )}

          {genres.map((g: any) => (
            <span
              key={g.id}
              className="px-3 py-1 rounded-full bg-[#191A1F]/90 border border-white/[0.1] text-xs font-medium text-[#F5F5F5]/90"
            >
              {g.name}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
