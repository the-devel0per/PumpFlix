export type AnimeAudioType = 'sub' | 'dub';

export interface AnimeTitle {
  english: string | null;
  romaji: string | null;
  native: string | null;
}

export interface AnimeCoverImage {
  extraLarge: string | null;
  large: string | null;
  medium?: string | null;
  color: string | null;
}

export interface AnimeSummary {
  id: number;
  title: string;
  romajiTitle: string | null;
  nativeTitle: string | null;
  poster: string | null;
  backdrop: string | null;
  rating: number | null;
  year: number | null;
  releaseDateLabel: string | null;
  format: string | null;
  episodes: number | null;
  duration: number | null;
  status: string | null;
  synopsis: string;
  genres: string[];
  studio: string | null;
  isUpcoming: boolean;
}

export interface AnimeCharacter {
  id: number;
  name: string;
  nativeName: string | null;
  image: string | null;
  role: string | null;
  voiceActor: {
    id: number;
    name: string;
    nativeName: string | null;
    image: string | null;
  } | null;
}

export interface AnimeDetails extends AnimeSummary {
  characters: AnimeCharacter[];
  recommendations: AnimeSummary[];
  nextAiringEpisode: {
    episode: number;
    airingAt: number;
  } | null;
}

export interface AnimeHomeCollections {
  topTen: AnimeSummary[];
  trending: AnimeSummary[];
  popularSeason: AnimeSummary[];
  topRated: AnimeSummary[];
  upcoming: AnimeSummary[];
}

export interface AnimeGenreCollections {
  action: AnimeSummary[];
  romance: AnimeSummary[];
  fantasy: AnimeSummary[];
  scifi: AnimeSummary[];
  mystery: AnimeSummary[];
  comedy: AnimeSummary[];
}
