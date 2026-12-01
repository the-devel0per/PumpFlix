export type ContentType = 'movie' | 'tv' | 'anime';

export type CineLiteQuality = 'auto' | '4k' | '1080p' | '720p' | '480p';

export type CineLiteCommandAction = 'play' | 'pause' | 'toggle';

export interface CineLiteEmbedOptions {
  contentId: string | number;
  contentType: ContentType;
  season?: number | null;
  episode?: number | null;
  startTime?: number;
  reset?: boolean;
  quality?: CineLiteQuality;
  accentColor?: string;
  suggestionUi?: boolean;
}

export interface CineLiteMediaMetadata {
  id?: string | number;
  title?: string;
  name?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  media_type?: string;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
}

export interface CineLitePlaybackProgressPayload {
  mediaId: string;
  isTv: boolean;
  isAnime: boolean;
  season: number | null;
  episode: number | null;
  currentTime: number;
  duration: number;
  progress: number;
  completed: boolean;
  media?: CineLiteMediaMetadata;
  updatedAt: number;
}

export interface CineLitePlayerStatePayload {
  playing: boolean;
}

export interface CineLiteEpisodeChangedPayload {
  id: string | number;
  season: number;
  episode: number;
}

export type CineLiteIncomingEvent =
  | { type: 'CINELITE_PLAYBACK_PROGRESS'; payload: CineLitePlaybackProgressPayload }
  | { type: 'CINELITE_EXIT_PLAYER' }
  | { type: 'CINELITE_PLAYER_STATE'; playing?: boolean; payload?: CineLitePlayerStatePayload }
  | { type: 'CINELITE_EPISODE_CHANGED'; id?: string | number; season?: number; episode?: number; payload?: CineLiteEpisodeChangedPayload }
  | { type: 'CINELITE_REQUEST_ADDONS' }
  | { type: 'CINELITE_SYNC_ADDONS'; addons?: unknown[] };

export type CineLiteOutgoingCommand =
  | { type: 'CINELITE_CMD'; action: CineLiteCommandAction }
  | { type: 'CINELITE_SYNC_SETTINGS'; preferredQuality: CineLiteQuality }
  | { type: 'CINELITE_THEATRE_STATE'; active: boolean }
  | { type: 'CINELITE_MINI'; active: boolean };
