import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import CineLitePlayer from '../../features/player/CineLitePlayer';
import { fetchMovieDetails, fetchSeriesDetails } from './Fetcher';
import SEO from './SEO';

export default function WatchPage() {
  const { type, id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();

  const contentType = type === 'tv' ? 'tv' : type === 'anime' ? 'anime' : 'movie';
  const season = searchParams.get('season') ? Number(searchParams.get('season')) : contentType === 'tv' ? 1 : null;
  const episode = searchParams.get('episode') ? Number(searchParams.get('episode')) : contentType === 'tv' ? 1 : null;
  const startTime = searchParams.get('t') ? Number(searchParams.get('t')) : undefined;
  const reset = searchParams.get('reset') === 'true' || searchParams.get('reset') === '1';

  const [details, setDetails] = useState(null);

  useEffect(() => {
    let alive = true;
    if (!id || contentType === 'anime') return;
    const loader = contentType === 'tv' ? fetchSeriesDetails : fetchMovieDetails;
    loader(id)
      .then((data) => {
        if (alive) setDetails(data);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [id, contentType]);

  const title = details?.title || details?.name || `Watching ${contentType.toUpperCase()} #${id}`;

  const handleBack = () => {
    if (location.state?.from) {
      navigate(location.state.from);
    } else {
      navigate(-1);
    }
  };

  const handleEpisodeChanged = ({ season: nextS, episode: nextE }) => {
    const next = new URLSearchParams(searchParams);
    next.set('season', String(nextS));
    next.set('episode', String(nextE));
    next.delete('t');
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#08090C] text-[#F5F5F5] pt-20 md:pt-24 pb-10 px-4 sm:px-8 flex flex-col justify-center">
      <SEO title={`${title} — PumpFlix`} />
      <div className="w-full max-w-[1440px] mx-auto">
        <CineLitePlayer
          contentId={id}
          contentType={contentType}
          title={title}
          season={season}
          episode={episode}
          startTime={startTime}
          reset={reset}
          metadata={
            details
              ? {
                  id: details.id,
                  title: details.title || details.name,
                  poster_path: details.poster_path,
                  backdrop_path: details.backdrop_path,
                  vote_average: details.vote_average,
                  release_date: details.release_date || details.first_air_date,
                }
              : undefined
          }
          onBack={handleBack}
          onEpisodeChanged={handleEpisodeChanged}
        />
      </div>
    </div>
  );
}
