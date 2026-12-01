export type DiscoverContentType = 'all' | 'movie' | 'tv' | 'networks';

export type DiscoverSortOption =
  | 'popularity.desc'
  | 'vote_average.desc'
  | 'trending'
  | 'recently_released'
  | 'upcoming'
  | 'latest_added';

export interface DiscoverGenreItem {
  key: string;
  name: string;
  movieId: number | null;
  tvId: number | null;
}

export interface DiscoverMediaItem {
  id: number;
  title?: string;
  name?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  vote_average?: number;
  release_date?: string;
  first_air_date?: string;
  media_type?: 'movie' | 'tv';
}
