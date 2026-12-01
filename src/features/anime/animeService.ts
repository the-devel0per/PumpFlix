import {
  AnimeCharacter,
  AnimeDetails,
  AnimeGenreCollections,
  AnimeHomeCollections,
  AnimeSummary,
} from './animeTypes';

const ANILIST_ENDPOINT = 'https://graphql.anilist.co';
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const STORAGE_PREFIX = 'pumpflix_anilist_v1_';

interface CacheEntry<T> {
  data: T;
  ts: number;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();
const inflightRequests = new Map<string, Promise<unknown>>();

function getCached<T>(key: string): T | null {
  const now = Date.now();
  const mem = memoryCache.get(key) as CacheEntry<T> | undefined;
  if (mem && now - mem.ts < CACHE_TTL_MS) {
    return mem.data;
  }
  try {
    const raw = sessionStorage.getItem(STORAGE_PREFIX + key);
    if (raw) {
      const parsed = JSON.parse(raw) as CacheEntry<T>;
      if (parsed && now - parsed.ts < CACHE_TTL_MS) {
        memoryCache.set(key, parsed);
        return parsed.data;
      }
      sessionStorage.removeItem(STORAGE_PREFIX + key);
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

function setCached<T>(key: string, data: T): void {
  const entry: CacheEntry<T> = { data, ts: Date.now() };
  memoryCache.set(key, entry);
  try {
    sessionStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(entry));
  } catch {
    // Ignore quota errors
  }
}

async function queryAniList<T>(
  cacheKey: string,
  query: string,
  variables: Record<string, unknown> = {}
): Promise<T> {
  const cached = getCached<T>(cacheKey);
  if (cached) return cached;

  const existing = inflightRequests.get(cacheKey) as Promise<T> | undefined;
  if (existing) return existing;

  const req = (async () => {
    const res = await fetch(ANILIST_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ query, variables }),
    });

    if (!res.ok) {
      throw new Error(`AniList API error (${res.status})`);
    }

    const json = await res.json();
    if (json.errors?.length) {
      throw new Error(json.errors[0]?.message || 'AniList GraphQL error');
    }

    setCached(cacheKey, json.data as T);
    return json.data as T;
  })();

  inflightRequests.set(cacheKey, req);
  try {
    return await req;
  } finally {
    inflightRequests.delete(cacheKey);
  }
}

export function stripHtml(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/?[^>]+(>|$)/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatStartDate(startDate?: { year?: number | null; month?: number | null; day?: number | null }): string | null {
  if (!startDate?.year) return null;
  if (startDate.month && startDate.day) {
    const m = MONTH_NAMES[startDate.month - 1];
    return m ? `${m} ${startDate.day}, ${startDate.year}` : String(startDate.year);
  }
  if (startDate.month) {
    const m = MONTH_NAMES[startDate.month - 1];
    return m ? `${m} ${startDate.year}` : String(startDate.year);
  }
  return String(startDate.year);
}

export function formatAnimeTypeLabel(format: string | null | undefined): string {
  switch (format) {
    case 'MOVIE':
      return 'Anime Film';
    case 'OVA':
      return 'OVA';
    case 'ONA':
      return 'ONA';
    case 'SPECIAL':
      return 'Special';
    case 'TV_SHORT':
      return 'TV Short';
    default:
      return 'Anime';
  }
}

interface RawAniListMedia {
  id: number;
  title?: { english?: string | null; romaji?: string | null; native?: string | null };
  coverImage?: { extraLarge?: string | null; large?: string | null; color?: string | null };
  bannerImage?: string | null;
  averageScore?: number | null;
  seasonYear?: number | null;
  startDate?: { year?: number | null; month?: number | null; day?: number | null };
  format?: string | null;
  episodes?: number | null;
  duration?: number | null;
  status?: string | null;
  description?: string | null;
  genres?: string[];
  studios?: { nodes?: Array<{ name: string }> };
}

function normalizeMedia(m: RawAniListMedia): AnimeSummary {
  const title = m.title?.english || m.title?.romaji || m.title?.native || 'Untitled Anime';
  const poster = m.coverImage?.extraLarge || m.coverImage?.large || null;
  const backdrop = m.bannerImage || m.coverImage?.extraLarge || m.coverImage?.large || null;
  const rating = typeof m.averageScore === 'number' && m.averageScore > 0 ? Number((m.averageScore / 10).toFixed(1)) : null;
  const year = m.seasonYear || m.startDate?.year || null;

  return {
    id: m.id,
    title,
    romajiTitle: m.title?.romaji || null,
    nativeTitle: m.title?.native || null,
    poster,
    backdrop,
    rating,
    year,
    releaseDateLabel: formatStartDate(m.startDate),
    format: m.format || null,
    episodes: m.episodes ?? null,
    duration: m.duration ?? null,
    status: m.status || null,
    synopsis: stripHtml(m.description),
    genres: Array.isArray(m.genres) ? m.genres : [],
    studio: m.studios?.nodes?.[0]?.name || null,
    isUpcoming: m.status === 'NOT_YET_RELEASED',
  };
}

function getCurrentAnimeSeason(): { season: string; year: number } {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  if (month >= 1 && month <= 3) return { season: 'WINTER', year };
  if (month >= 4 && month <= 6) return { season: 'SPRING', year };
  if (month >= 7 && month <= 9) return { season: 'SUMMER', year };
  return { season: 'FALL', year };
}

const MEDIA_CARD_FIELDS = `
  id
  title {
    english
    romaji
    native
  }
  coverImage {
    extraLarge
    large
    color
  }
  bannerImage
  averageScore
  seasonYear
  startDate {
    year
    month
    day
  }
  format
  episodes
  duration
  status
  description(asHtml: false)
  genres
  studios(isMain: true) {
    nodes {
      name
    }
  }
`;

export function getCachedAnimeHomeSync(): AnimeHomeCollections | null {
  const { season, year } = getCurrentAnimeSeason();
  const cached = getCached<AnimeHomeCollections>(`normalized_home_${season}_${year}`);
  return cached;
}

export function getCachedAnimeGenresSync(): AnimeGenreCollections | null {
  return getCached<AnimeGenreCollections>('normalized_genres_v1');
}

export async function fetchAnimeHomeCollections(): Promise<AnimeHomeCollections> {
  const { season, year } = getCurrentAnimeSeason();
  const normKey = `normalized_home_${season}_${year}`;
  const normCached = getCached<AnimeHomeCollections>(normKey);
  if (normCached) return normCached;
  const cacheKey = `home_${season}_${year}`;

  const query = `
    query AnimeHome($season: MediaSeason, $seasonYear: Int) {
      topTen: Page(page: 1, perPage: 10) {
        media(type: ANIME, sort: TRENDING_DESC, isAdult: false) {
          ${MEDIA_CARD_FIELDS}
        }
      }
      trending: Page(page: 1, perPage: 16) {
        media(type: ANIME, sort: TRENDING_DESC, isAdult: false) {
          ${MEDIA_CARD_FIELDS}
        }
      }
      popularSeason: Page(page: 1, perPage: 16) {
        media(type: ANIME, season: $season, seasonYear: $seasonYear, sort: POPULARITY_DESC, isAdult: false) {
          ${MEDIA_CARD_FIELDS}
        }
      }
      topRated: Page(page: 1, perPage: 16) {
        media(type: ANIME, sort: SCORE_DESC, isAdult: false) {
          ${MEDIA_CARD_FIELDS}
        }
      }
      upcoming: Page(page: 1, perPage: 16) {
        media(type: ANIME, status: NOT_YET_RELEASED, sort: POPULARITY_DESC, isAdult: false) {
          ${MEDIA_CARD_FIELDS}
        }
      }
    }
  `;

  type RawHomeResponse = {
    topTen: { media: RawAniListMedia[] };
    trending: { media: RawAniListMedia[] };
    popularSeason: { media: RawAniListMedia[] };
    topRated: { media: RawAniListMedia[] };
    upcoming: { media: RawAniListMedia[] };
  };

  const data = await queryAniList<RawHomeResponse>(cacheKey, query, { season, seasonYear: year });

  const result: AnimeHomeCollections = {
    topTen: (data.topTen?.media || []).map(normalizeMedia),
    trending: (data.trending?.media || []).map(normalizeMedia),
    popularSeason: (data.popularSeason?.media || []).map(normalizeMedia),
    topRated: (data.topRated?.media || []).map(normalizeMedia),
    upcoming: (data.upcoming?.media || []).map(normalizeMedia),
  };
  setCached(normKey, result);
  return result;
}

export async function fetchAnimeGenreCollections(): Promise<AnimeGenreCollections> {
  const normCached = getCached<AnimeGenreCollections>('normalized_genres_v1');
  if (normCached) return normCached;
  const cacheKey = 'genres_v1';

  const query = `
    query AnimeGenres {
      action: Page(page: 1, perPage: 14) {
        media(type: ANIME, genre_in: ["Action"], sort: POPULARITY_DESC, isAdult: false) {
          ${MEDIA_CARD_FIELDS}
        }
      }
      romance: Page(page: 1, perPage: 14) {
        media(type: ANIME, genre_in: ["Romance"], sort: POPULARITY_DESC, isAdult: false) {
          ${MEDIA_CARD_FIELDS}
        }
      }
      fantasy: Page(page: 1, perPage: 14) {
        media(type: ANIME, genre_in: ["Fantasy"], sort: POPULARITY_DESC, isAdult: false) {
          ${MEDIA_CARD_FIELDS}
        }
      }
      scifi: Page(page: 1, perPage: 14) {
        media(type: ANIME, genre_in: ["Sci-Fi"], sort: POPULARITY_DESC, isAdult: false) {
          ${MEDIA_CARD_FIELDS}
        }
      }
      mystery: Page(page: 1, perPage: 14) {
        media(type: ANIME, genre_in: ["Mystery", "Psychological"], sort: POPULARITY_DESC, isAdult: false) {
          ${MEDIA_CARD_FIELDS}
        }
      }
      comedy: Page(page: 1, perPage: 14) {
        media(type: ANIME, genre_in: ["Comedy", "Slice of Life"], sort: POPULARITY_DESC, isAdult: false) {
          ${MEDIA_CARD_FIELDS}
        }
      }
    }
  `;

  type RawGenreResponse = {
    action: { media: RawAniListMedia[] };
    romance: { media: RawAniListMedia[] };
    fantasy: { media: RawAniListMedia[] };
    scifi: { media: RawAniListMedia[] };
    mystery: { media: RawAniListMedia[] };
    comedy: { media: RawAniListMedia[] };
  };

  const data = await queryAniList<RawGenreResponse>(cacheKey, query);

  const result: AnimeGenreCollections = {
    action: (data.action?.media || []).map(normalizeMedia),
    romance: (data.romance?.media || []).map(normalizeMedia),
    fantasy: (data.fantasy?.media || []).map(normalizeMedia),
    scifi: (data.scifi?.media || []).map(normalizeMedia),
    mystery: (data.mystery?.media || []).map(normalizeMedia),
    comedy: (data.comedy?.media || []).map(normalizeMedia),
  };
  setCached('normalized_genres_v1', result);
  return result;
}

export async function fetchAnimeDetails(id: number | string): Promise<AnimeDetails> {
  const numId = Number(id);
  const cacheKey = `details_${numId}`;

  const query = `
    query AnimeDetails($id: Int) {
      Media(id: $id, type: ANIME) {
        ${MEDIA_CARD_FIELDS}
        nextAiringEpisode {
          episode
          airingAt
        }
        characters(sort: [ROLE, RELEVANCE], perPage: 20) {
          edges {
            role
            node {
              id
              name {
                full
                native
              }
              image {
                large
                medium
              }
            }
            voiceActors(language: JAPANESE, sort: [RELEVANCE]) {
              id
              name {
                full
                native
              }
              image {
                medium
              }
            }
          }
        }
        recommendations(sort: [RATING_DESC], perPage: 14) {
          nodes {
            mediaRecommendation {
              ${MEDIA_CARD_FIELDS}
            }
          }
        }
      }
    }
  `;

  interface RawDetailsResponse {
    Media: RawAniListMedia & {
      nextAiringEpisode?: { episode: number; airingAt: number } | null;
      characters?: {
        edges?: Array<{
          role?: string | null;
          node?: {
            id: number;
            name?: { full?: string | null; native?: string | null };
            image?: { large?: string | null; medium?: string | null };
          };
          voiceActors?: Array<{
            id: number;
            name?: { full?: string | null; native?: string | null };
            image?: { medium?: string | null };
          }>;
        }>;
      };
      recommendations?: {
        nodes?: Array<{
          mediaRecommendation?: RawAniListMedia | null;
        }>;
      };
    };
  }

  const data = await queryAniList<RawDetailsResponse>(cacheKey, query, { id: numId });
  const raw = data.Media;
  const base = normalizeMedia(raw);

  const characters: AnimeCharacter[] = (raw.characters?.edges || [])
    .filter((e) => e.node)
    .map((edge) => {
      const va = edge.voiceActors?.[0];
      return {
        id: edge.node!.id,
        name: edge.node!.name?.full || 'Unknown',
        nativeName: edge.node!.name?.native || null,
        image: edge.node!.image?.large || edge.node!.image?.medium || null,
        role: edge.role || null,
        voiceActor: va
          ? {
              id: va.id,
              name: va.name?.full || 'Unknown',
              nativeName: va.name?.native || null,
              image: va.image?.medium || null,
            }
          : null,
      };
    });

  const recommendations: AnimeSummary[] = (raw.recommendations?.nodes || [])
    .map((n) => n.mediaRecommendation)
    .filter((m): m is RawAniListMedia => Boolean(m && m.id))
    .map(normalizeMedia);

  return {
    ...base,
    characters,
    recommendations,
    nextAiringEpisode: raw.nextAiringEpisode || null,
  };
}
