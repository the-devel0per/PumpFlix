import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { toDetailPath } from './urlUtils';
import HeroBanner from './HeroBanner';
import ContinueWatchingRow from './ContinueWatchingRow';
import PersonalizedRow from './PersonalizedRow';
import TopTenSection from './TopTenSection';
import MovieCarousel from './MovieCarousel';
import SEO from './SEO';

export default function HomePage() {
  const navigate = useNavigate();
  const location = useLocation();

  const handleSelect = (item, type) => {
    const mediaType = item.media_type ?? item.mediaType ?? type;
    const pathname = toDetailPath(mediaType === 'tv' ? 'tv' : 'movie', item.id, item.title || item.name);

    let search = '';
    if (mediaType === 'tv' && item.season && item.episode) {
      search = `?season=${item.season}&episode=${item.episode}`;
    }

    navigate(
      { pathname, search },
      { state: { from: location.pathname + location.search } }
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="bg-[#15161B] min-h-screen"
    >
      <SEO
        title="PumpFlix — Stream Movies & TV Shows"
        description="Watch trending movies and TV shows for free. Browse by genre, discover new releases, and stream instantly on PumpFlix."
        noSuffix
      />

      <HeroBanner />

      <div className="pt-8 pb-16">
        <ContinueWatchingRow onSelect={handleSelect} />
        <PersonalizedRow onSelect={handleSelect} />
        <TopTenSection onSelect={handleSelect} />

        <MovieCarousel
          numberLabel="NO. 02"
          title="Current & Upcoming TV Shows"
          subtitle="New episodes and premieres on the way"
          endpoint="/tv/on_the_air"
          mediaType="tv"
          onSelect={handleSelect}
        />

        <MovieCarousel
          numberLabel="NO. 03"
          title="Trending This Week"
          subtitle="What everyone is watching this week"
          endpoint="/trending/movie/week"
          mediaType="movie"
          showNewBadge
          onSelect={handleSelect}
        />

        <MovieCarousel
          numberLabel="NO. 04"
          title="Top Rated Masterpieces"
          subtitle="Critically acclaimed cinema and all-time favorites"
          endpoint="/movie/top_rated"
          mediaType="movie"
          onSelect={handleSelect}
        />

        <MovieCarousel
          numberLabel="NO. 05"
          title="Sci-Fi & Future Universes"
          subtitle="Mind-bending worlds and cosmic adventures"
          endpoint="/discover/movie"
          params={{ with_genres: '878', sort_by: 'popularity.desc' }}
          mediaType="movie"
          onSelect={handleSelect}
        />

        <MovieCarousel
          numberLabel="NO. 06"
          title="High-Octane Action"
          subtitle="Relentless thrills, stunts and adrenaline"
          endpoint="/discover/movie"
          params={{ with_genres: '28', sort_by: 'popularity.desc' }}
          mediaType="movie"
          onSelect={handleSelect}
        />

        <MovieCarousel
          numberLabel="NO. 07"
          title="Animated Worlds"
          subtitle="Spectacular animated cinema for everyone"
          endpoint="/discover/movie"
          params={{ with_genres: '16', sort_by: 'popularity.desc' }}
          mediaType="movie"
          onSelect={handleSelect}
        />

        <MovieCarousel
          numberLabel="NO. 08"
          title="Anime Collection"
          subtitle="Essential anime series and films"
          endpoint="/discover/tv"
          params={{ with_genres: '16', with_keywords: '210024', sort_by: 'popularity.desc' }}
          mediaType="tv"
          onSelect={handleSelect}
        />
      </div>
    </motion.div>
  );
}
