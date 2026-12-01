import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useInView } from 'react-intersection-observer';
import AnimeHero from './AnimeHero';
import AnimeTopTenRow from './AnimeTopTenRow';
import AnimeCarouselRow from './AnimeCarouselRow';
import AnimeCard, { AnimeCardVariant } from './AnimeCard';
import { fetchAnimeGenreCollections, fetchAnimeHomeCollections } from './animeService';
import { AnimeGenreCollections, AnimeHomeCollections, AnimeSummary } from './animeTypes';
import SEO from '../../pages/Home/SEO';

const AnimeDetailsModal = lazy(() => import('./AnimeDetailsModal'));

interface GenreSectionConfig {
  key: keyof AnimeGenreCollections;
  numberLabel: string;
  title: string;
  subtitle: string;
  variant: AnimeCardVariant;
  ambientGlow?: boolean;
}

const GENRE_SECTIONS: GenreSectionConfig[] = [
  {
    key: 'action',
    numberLabel: 'NO. 06',
    title: 'High-Octane Action',
    subtitle: 'Thrilling battles, shonen powers, and intense showdowns',
    variant: 'landscape-overlay',
    ambientGlow: true,
  },
  {
    key: 'romance',
    numberLabel: 'NO. 07',
    title: 'Heartfelt Romance',
    subtitle: 'Love stories, slice-of-life, and school rom-coms',
    variant: 'portrait',
  },
  {
    key: 'fantasy',
    numberLabel: 'NO. 08',
    title: 'Fantasy & Isekai',
    subtitle: 'Magical worlds, dungeon quests, and reincarnation',
    variant: 'landscape-overlay',
    ambientGlow: true,
  },
  {
    key: 'scifi',
    numberLabel: 'NO. 09',
    title: 'Sci-Fi & Cyberpunk',
    subtitle: 'Futuristic tech, space odysseys, and mecha wars',
    variant: 'portrait',
  },
  {
    key: 'mystery',
    numberLabel: 'NO. 10',
    title: 'Mystery & Psychological',
    subtitle: 'Mind-bending thrillers, twists, and dark suspense',
    variant: 'landscape-overlay',
    ambientGlow: true,
  },
  {
    key: 'comedy',
    numberLabel: 'NO. 11',
    title: 'Comedy & Slice of Life',
    subtitle: 'Lighthearted laughs, cozy moments, and everyday charm',
    variant: 'portrait',
  },
];

export default function AnimePage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [homeData, setHomeData] = useState<AnimeHomeCollections | null>(null);
  const [genreData, setGenreData] = useState<AnimeGenreCollections | null>(null);
  const [loadingHome, setLoadingHome] = useState(true);
  const [loadingGenres, setLoadingGenres] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedAnime, setSelectedAnime] = useState<AnimeSummary | null>(null);

  const { ref: genreTriggerRef, inView: genresInView } = useInView({
    triggerOnce: true,
    rootMargin: '400px 0px',
  });

  const loadHome = useCallback(() => {
    let alive = true;
    setLoadingHome(true);
    setError(null);
    fetchAnimeHomeCollections()
      .then((data) => {
        if (alive) {
          setHomeData(data);
          setLoadingHome(false);
        }
      })
      .catch((err) => {
        if (alive) {
          setError(err instanceof Error ? err.message : 'Unable to load anime catalog');
          setLoadingHome(false);
        }
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    return loadHome();
  }, [loadHome]);

  useEffect(() => {
    if (!genresInView || genreData) return;
    let alive = true;
    setLoadingGenres(true);
    fetchAnimeGenreCollections()
      .then((data) => {
        if (alive) {
          setGenreData(data);
          setLoadingGenres(false);
        }
      })
      .catch(() => {
        if (alive) setLoadingGenres(false);
      });
    return () => {
      alive = false;
    };
  }, [genresInView, genreData]);

  const handlePlay = useCallback(
    (anime: AnimeSummary) => {
      navigate(`/watch/anime/${anime.id}?episode=1`, {
        state: {
          from: location.pathname + location.search,
          animeMeta: {
            id: anime.id,
            title: anime.title,
            poster_path: anime.poster,
            backdrop_path: anime.backdrop,
            vote_average: anime.rating,
            release_date: anime.year ? `${anime.year}-01-01` : null,
          },
        },
      });
    },
    [navigate, location.pathname, location.search]
  );

  const handleOpenDetails = useCallback((anime: AnimeSummary) => {
    setSelectedAnime(anime);
  }, []);

  return (
    <div className="min-h-screen bg-[#15161B] text-[#F5F5F5] pb-16 overflow-x-hidden">
      <SEO
        title="Anime — PumpFlix"
        description="Explore trending anime, top 10 series, seasonal broadcasts, all-time classics, and genre collections on PumpFlix."
        url="https://www.pumpflix.app/series/anime"
      />

      {/* Hero Section */}
      {loadingHome ? (
        <div className="w-full min-h-[560px] sm:min-h-[620px] lg:h-[78vh] lg:min-h-[650px] bg-[#0C0D11] animate-pulse relative">
          <div className="max-w-[1600px] mx-auto h-full px-4 sm:px-8 pb-16 flex flex-col justify-end">
            <div className="h-3 w-36 bg-white/10 rounded mb-4" />
            <div className="h-12 w-2/3 max-w-lg bg-white/10 rounded mb-4" />
            <div className="h-4 w-56 bg-white/10 rounded mb-6" />
            <div className="flex gap-3">
              <div className="h-11 w-28 bg-white/15 rounded-full" />
              <div className="h-11 w-28 bg-white/10 rounded-full" />
            </div>
          </div>
        </div>
      ) : error ? (
        <div className="max-w-[1600px] mx-auto px-4 sm:px-8 pt-32 pb-16">
          <div className="rounded-2xl bg-[#15161B] border border-white/[0.08] p-8 text-center">
            <p className="text-sm text-white/75 mb-4">{error}</p>
            <button
              type="button"
              onClick={loadHome}
              className="px-5 py-2.5 rounded-full bg-[#5FCB87] text-[#08090B] text-xs font-bold hover:bg-[#84EFAB] transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      ) : (
        homeData?.trending &&
        homeData.trending.length > 0 && (
          <AnimeHero
            items={homeData.trending}
            onPlay={handlePlay}
            onOpenDetails={handleOpenDetails}
          />
        )
      )}

      {/* NO. 01 Top 10 Anime */}
      {!error && (
        <AnimeTopTenRow
          items={homeData?.topTen || []}
          loading={loadingHome}
          onSelect={handleOpenDetails}
        />
      )}

      {/* NO. 02 Trending Anime */}
      {!error && (
        <AnimeCarouselRow
          numberLabel="NO. 02"
          title="Trending anime"
          subtitle="The most talked about anime series right now"
          loading={loadingHome}
          skeletonVariant="landscape"
        >
          {(homeData?.trending || []).map((anime) => (
            <AnimeCard
              key={anime.id}
              anime={anime}
              variant="landscape"
              onSelect={handleOpenDetails}
            />
          ))}
        </AnimeCarouselRow>
      )}

      {/* NO. 03 Popular This Season */}
      {!error && (
        <AnimeCarouselRow
          numberLabel="NO. 03"
          title="Popular This Season"
          subtitle="Top airing broadcast anime this season"
          ambientGlow
          loading={loadingHome}
          skeletonVariant="portrait"
        >
          {(homeData?.popularSeason || []).map((anime) => (
            <AnimeCard
              key={anime.id}
              anime={anime}
              variant="portrait"
              onSelect={handleOpenDetails}
            />
          ))}
        </AnimeCarouselRow>
      )}

      {/* NO. 04 All-Time Classics & Top Rated */}
      {!error && (
        <AnimeCarouselRow
          numberLabel="NO. 04"
          title="All-Time Classics & Top Rated"
          subtitle="Critically acclaimed masterpieces"
          ambientGlow
          loading={loadingHome}
          skeletonVariant="landscape"
        >
          {(homeData?.topRated || []).map((anime) => (
            <AnimeCard
              key={anime.id}
              anime={anime}
              variant="landscape-overlay"
              onSelect={handleOpenDetails}
            />
          ))}
        </AnimeCarouselRow>
      )}

      {/* NO. 05 Anticipated Next Season */}
      {!error && (
        <AnimeCarouselRow
          numberLabel="NO. 05"
          title="Anticipated Next Season"
          subtitle="Upcoming anime series premiering soon"
          loading={loadingHome}
          skeletonVariant="portrait"
        >
          {(homeData?.upcoming || []).map((anime) => (
            <AnimeCard
              key={anime.id}
              anime={anime}
              variant="portrait"
              showUpcomingMeta
              onSelect={handleOpenDetails}
            />
          ))}
        </AnimeCarouselRow>
      )}

      {/* NO. 06 – NO. 11 Genre Collections (lazy-loaded on scroll) */}
      <div ref={genreTriggerRef}>
        {!error &&
          GENRE_SECTIONS.map((sec) => {
            const list = genreData?.[sec.key] || [];
            const isLoading = loadingGenres || (!genreData && !error);
            return (
              <AnimeCarouselRow
                key={sec.key}
                numberLabel={sec.numberLabel}
                title={sec.title}
                subtitle={sec.subtitle}
                ambientGlow={sec.ambientGlow}
                loading={isLoading}
                skeletonVariant={sec.variant === 'portrait' ? 'portrait' : 'landscape'}
              >
                {list.map((anime) => (
                  <AnimeCard
                    key={anime.id}
                    anime={anime}
                    variant={sec.variant}
                    onSelect={handleOpenDetails}
                  />
                ))}
              </AnimeCarouselRow>
            );
          })}
      </div>

      {/* Anime Details Modal */}
      {selectedAnime && (
        <Suspense fallback={null}>
          <AnimeDetailsModal
            animeId={selectedAnime.id}
            initialData={selectedAnime}
            onClose={() => setSelectedAnime(null)}
            onSelectAnime={(next) => setSelectedAnime(next)}
          />
        </Suspense>
      )}
    </div>
  );
}
