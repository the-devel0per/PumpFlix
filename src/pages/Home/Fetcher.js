const API_KEY = import.meta.env.VITE_TMDB_API || '05bec1b544500997841caac755545ab3';
const BASE_URL = import.meta.env.VITE_BASE_URL || 'https://api.themoviedb.org/3';

/**
 * Fetch content by genre — or by custom override params for special categories
 */
export const fetchContentByGenre = async (type, genreId, page = 1, overrideParams = null, sortBy = 'popularity.desc', signal) => {
  try {
    const validPage = Math.min(Math.max(1, Math.floor(page)), 500);
    const isSpecialCategory = genreId != null && genreId < 0;
    const isDonghuaCategory = type === 'tv' && genreId === -4;
    const isPopularitySort = sortBy === 'popularity.desc';
    const isMoviePopularitySort = type === 'movie' && isPopularitySort;
    const isMovieNewestSort = type === 'movie' && sortBy === 'primary_release_date.desc';
    const isTvNewestSort = type === 'tv' && sortBy === 'first_air_date.desc';
    const isTvPopularitySort = type === 'tv' && sortBy === 'popularity.desc';
    const isTvTopRatedSort = type === 'tv' && sortBy.startsWith('vote_average');
    const today = new Date().toISOString().slice(0, 10);

    // Relax vote floors on deeper pages for special categories so scrolling stays long.
    const specialTopRatedMinVotes = isDonghuaCategory
      ? (validPage <= 3 ? 12 : validPage <= 10 ? 6 : 2)
      : (validPage <= 3 ? 35 : validPage <= 10 ? 20 : 8);
    const tvPopularMinVotes = isSpecialCategory
      ? (isDonghuaCategory ? (validPage <= 3 ? 8 : 2) : (validPage <= 3 ? 20 : 8))
      : (validPage <= 3 ? 80 : validPage <= 10 ? 40 : 20);
    const moviePopularMinVotes = isSpecialCategory
      ? (validPage <= 3 ? 25 : 10)
      : (validPage <= 3 ? 120 : validPage <= 10 ? 60 : 25);

    const url = new URL(`${BASE_URL}/discover/${type}`);
    url.searchParams.append('api_key', API_KEY);
    url.searchParams.append('page', validPage);
    url.searchParams.append('sort_by', sortBy);
    url.searchParams.append('include_adult', 'false');
    // Require minimum votes when sorting by rating to avoid low-vote noise
    if (sortBy.startsWith('vote_average')) {
      url.searchParams.append('vote_count.gte', isSpecialCategory ? String(specialTopRatedMinVotes) : '300');
    } else if (!isPopularitySort) {
      // General floor for Newest/Oldest on generic genres
      if (!isSpecialCategory) url.searchParams.append('vote_count.gte', '50');
    }

    // Keep TV top-rated results realistic and avoid sparse lists with invalid/future dates.
    if (isTvTopRatedSort) {
      if (!isDonghuaCategory) {
        url.searchParams.append('include_null_first_air_dates', 'false');
        url.searchParams.append('first_air_date.lte', today);
      }
    }

    // Keep "Newest" practical: only aired shows with real dates and minimum traction.
    if (isTvNewestSort) {
      url.searchParams.append('include_null_first_air_dates', 'false');
      url.searchParams.append('first_air_date.lte', today);
      url.searchParams.append('vote_count.gte', '50');
    }
    
    if (isMovieNewestSort) {
      url.searchParams.append('primary_release_date.lte', today);
      url.searchParams.append('vote_count.gte', '50');
    }

    // Improve "Most Popular" quality for TV by filtering out low-signal or unaired records.
    if (isTvPopularitySort) {
      if (!isDonghuaCategory) {
        url.searchParams.append('include_null_first_air_dates', 'false');
        url.searchParams.append('first_air_date.lte', today);
      }
      url.searchParams.append('vote_count.gte', String(tvPopularMinVotes));
    }

    // Improve movie "Most Popular" by excluding future/low-signal releases.
    if (isMoviePopularitySort) {
      url.searchParams.append('primary_release_date.lte', today);
      url.searchParams.append('vote_count.gte', String(moviePopularMinVotes));
    }

    if (overrideParams) {
      Object.entries(overrideParams).forEach(([k, v]) => url.searchParams.append(k, v));
    } else if (genreId) {
      url.searchParams.append('with_genres', genreId);
    }

    const response = await fetch(url, { signal });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.status_message || `Failed to fetch ${type}s`);
    }

    const data = await response.json();
    const filteredResults = isPopularitySort
      ? (data.results ?? []).filter((item) => Boolean(item.poster_path))
      : (data.results ?? []);

    return filteredResults;
  } catch (error) {
    const formattedType = typeof type === 'string' && type.length > 0
      ? type.charAt(0).toUpperCase() + type.slice(1)
      : 'Content';
    throw new Error(`${formattedType} fetch failed: ${error.message}`);
  }
};

/**
 * Fetch trending content (movie or tv) for a given time window
 */
export const fetchTrending = async (type, page = 1, timeWindow = 'week', signal) => {
  try {
    const validPage = Math.min(Math.max(1, Math.floor(page)), 500);
    const url = new URL(`${BASE_URL}/trending/${type}/${timeWindow}`);
    url.searchParams.append('api_key', API_KEY);
    url.searchParams.append('page', validPage);

    const response = await fetch(url, { signal });
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.status_message || `Failed to fetch trending ${type}`);
    }
    const data = await response.json();
    return data.results;
  } catch (error) {
    throw new Error(`Trending fetch failed: ${error.message}`);
  }
};

/**
 * Fetch details for a specific movie
 * @param {number} movieId - The ID of the movie
 */
export const fetchMovieDetails = async (movieId) => {
  try {
    const url = new URL(`${BASE_URL}/movie/${movieId}`);
    url.searchParams.append('api_key', API_KEY);
    url.searchParams.append('language', 'en-US');
    url.searchParams.append('append_to_response', 'credits');

    let response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Failed to fetch movie details`);
    }

    try {
      const text = await response.text();
      return JSON.parse(text);
    } catch (parseError) {
      // TMDB edge cache can sometimes return corrupted/double-gzipped binary blobs.
      // Retry with a cache buster to force a fresh JSON response from origin.
      url.searchParams.set('cb', Date.now());
      const retryResponse = await fetch(url);
      if (!retryResponse.ok) throw new Error(`Retry failed`);
      const retryText = await retryResponse.text();
      return JSON.parse(retryText);
    }
  } catch (error) {
    throw new Error(`Movie details fetch failed: ${error.message}`);
  }
};

/**
 * Fetch related movies based on a specific movie ID
 * @param {number} movieId - The ID of the movie
 */
export const fetchRelatedMovies = async (movieId) => {
  try {
    const url = new URL(`${BASE_URL}/movie/${movieId}/recommendations`);
    url.searchParams.append('api_key', API_KEY);
    url.searchParams.append('language', 'en-US');

    const response = await fetch(url);

    if (!response.ok) {
      console.warn(`Failed to fetch related movies for ${movieId}`);
      return [];
    }

    const relatedData = await response.json();
    return relatedData.results || [];
  } catch (error) {
    console.warn(`Related movies fetch failed: ${error.message}`);
    return [];
  }
};


/**
 * Fetch details for a specific TV series
 * @param {number} tvId - The ID of the TV series
 */
export const fetchSeriesDetails = async (tvId) => {
  try {
    const url = new URL(`${BASE_URL}/tv/${tvId}`);
    url.searchParams.append('api_key', API_KEY);
    url.searchParams.append('language', 'en-US');
    url.searchParams.append('append_to_response', 'credits');

    let response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Failed to fetch TV series details`);
    }

    try {
      const text = await response.text();
      return JSON.parse(text);
    } catch (parseError) {
      url.searchParams.set('cb', Date.now());
      const retryResponse = await fetch(url);
      if (!retryResponse.ok) throw new Error(`Retry failed`);
      const retryText = await retryResponse.text();
      return JSON.parse(retryText);
    }
  } catch (error) {
    throw new Error(`TV series details fetch failed: ${error.message}`);
  }
};




/**
 * Fetch details for all episodes of each season for a specific TV series
 * @param {number} tvId - The ID of the TV series
 */
export const fetchAllEpisodes = async (tvId) => {
  try {
    const seriesDetails = await fetchSeriesDetails(tvId);
    const { seasons } = seriesDetails;

    if (!seasons) return [];

    const seasonDetailsPromises = seasons.map(async (season) => {
      try {
        const url = new URL(`${BASE_URL}/tv/${tvId}/season/${season.season_number}`);
        url.searchParams.append('api_key', API_KEY);
        url.searchParams.append('language', 'en-US');

        let response = await fetch(url);
        if (!response.ok) {
          console.warn(`Failed to fetch season ${season.season_number} for TV ${tvId}`);
          return null; // Return null instead of throwing to prevent Promise.all from failing
        }

        try {
          const text = await response.text();
          return JSON.parse(text);
        } catch (parseError) {
          url.searchParams.set('cb', Date.now());
          const retryResponse = await fetch(url);
          if (!retryResponse.ok) return null;
          const retryText = await retryResponse.text();
          return JSON.parse(retryText);
        }
      } catch (err) {
        console.warn(`Error fetching season ${season.season_number} for TV ${tvId}:`, err);
        return null;
      }
    });

    const allSeasonsDetails = await Promise.all(seasonDetailsPromises);
    return allSeasonsDetails.filter(Boolean); // Filter out any failed seasons
  } catch (error) {
    throw new Error(`All episodes fetch failed: ${error.message}`);
  }
};



/**
 * Fetch related series based on a specific TV series ID
 * @param {number} tvId - The ID of the TV series
 */
export const fetchRelatedSeries = async (tvId) => {
  try {
    const url = new URL(`${BASE_URL}/tv/${tvId}/recommendations`);
    url.searchParams.append('api_key', API_KEY);
    url.searchParams.append('language', 'en-US');

    const response = await fetch(url);

    if (!response.ok) {
      console.warn(`Failed to fetch related TV series for ${tvId}`);
      return [];
    }

    const relatedSeriesData = await response.json();
    return relatedSeriesData.results || [];
  } catch (error) {
    console.warn(`Related TV series fetch failed: ${error.message}`);
    return [];
  }
};

/**
 * Fetch actor/crew details and combined credits.
 * @param {number} personId - The ID of the person
 */
export const fetchPersonDetails = async (personId) => {
  try {
    const url = new URL(`${BASE_URL}/person/${personId}`);
    url.searchParams.append('api_key', API_KEY);
    url.searchParams.append('language', 'en-US');
    url.searchParams.append('append_to_response', 'combined_credits,images');

    const response = await fetch(url);

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.status_message || `Failed to fetch person details`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    throw new Error(`Person fetch failed: ${error.message}`);
  }
};

// ── Discover Catalog Cache & Helpers ──────────────────────────────────────────
const discoverCache = new Map();
const genreCache = new Map();

export const NETWORKS_AND_STUDIOS = [
  { id: 'netflix', name: 'Netflix', kind: 'network', tmdbId: 213, mediaType: 'tv' },
  { id: 'hbo', name: 'HBO', kind: 'network', tmdbId: 49, mediaType: 'tv' },
  { id: 'disney-plus', name: 'Disney+', kind: 'network', tmdbId: 2739, mediaType: 'tv' },
  { id: 'apple-tv', name: 'Apple TV+', kind: 'network', tmdbId: 2552, mediaType: 'tv' },
  { id: 'prime', name: 'Prime Video', kind: 'network', tmdbId: 1024, mediaType: 'tv' },
  { id: 'a24', name: 'A24', kind: 'company', tmdbId: 41077, mediaType: 'movie' },
  { id: 'marvel', name: 'Marvel Studios', kind: 'company', tmdbId: 420, mediaType: 'movie' },
  { id: 'warner', name: 'Warner Bros.', kind: 'company', tmdbId: 174, mediaType: 'movie' },
  { id: 'ghibli', name: 'Studio Ghibli', kind: 'company', tmdbId: 10342, mediaType: 'movie' },
  { id: 'pixar', name: 'Pixar', kind: 'company', tmdbId: 3, mediaType: 'movie' },
];

/**
 * Dynamically fetch TMDB genre list for 'movie' or 'tv' (cached).
 */
export const fetchTmdbGenres = async (type, signal) => {
  if (genreCache.has(type)) return genreCache.get(type);

  const url = new URL(`${BASE_URL}/genre/${type === 'tv' ? 'tv' : 'movie'}/list`);
  url.searchParams.set('api_key', API_KEY);
  url.searchParams.set('language', 'en-US');

  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Failed to fetch ${type} genres`);
  const data = await res.json();
  const genres = data.genres || [];
  genreCache.set(type, genres);
  return genres;
};

const mapSortParam = (sortBy, mediaType) => {
  switch (sortBy) {
    case 'vote_average.desc':
      return 'vote_average.desc';
    case 'release_date.desc':
      return mediaType === 'tv' ? 'first_air_date.desc' : 'primary_release_date.desc';
    case 'upcoming':
      return mediaType === 'tv' ? 'first_air_date.asc' : 'primary_release_date.asc';
    case 'latest_added':
      return mediaType === 'tv' ? 'first_air_date.desc' : 'primary_release_date.desc';
    case 'popularity.desc':
    default:
      return 'popularity.desc';
  }
};

/**
 * Fetch paginated Discover catalog from TMDB with response caching & cancellation.
 */
export const fetchDiscoverCatalog = async ({
  contentType = 'all',
  genreId = null,
  movieGenreId = null,
  tvGenreId = null,
  sortBy = 'popularity.desc',
  page = 1,
  networkStudioId = 'netflix',
  signal,
}) => {
  const safePage = Math.max(1, Math.min(500, Math.floor(page)));
  const cacheKey = JSON.stringify({
    contentType,
    genreId,
    movieGenreId,
    tvGenreId,
    sortBy,
    page: safePage,
    networkStudioId,
  });

  if (discoverCache.has(cacheKey)) {
    return discoverCache.get(cacheKey);
  }

  const today = new Date().toISOString().slice(0, 10);

  const fetchSingle = async (type, gId, extra = {}) => {
    // Use trending endpoint when sortBy === 'trending' and no genre/network filter
    if (sortBy === 'trending' && !gId && !extra.with_networks && !extra.with_companies) {
      const url = new URL(`${BASE_URL}/trending/${type}/week`);
      url.searchParams.set('api_key', API_KEY);
      url.searchParams.set('language', 'en-US');
      url.searchParams.set('page', String(safePage));
      const res = await fetch(url, { signal });
      if (!res.ok) throw new Error('TMDB trending request failed');
      const data = await res.json();
      return {
        results: (data.results || []).filter((i) => i.poster_path).map((i) => ({ ...i, media_type: type })),
        totalPages: Math.min(500, data.total_pages || 1),
        totalResults: data.total_results || 0,
      };
    }

    const url = new URL(`${BASE_URL}/discover/${type}`);
    url.searchParams.set('api_key', API_KEY);
    url.searchParams.set('language', 'en-US');
    url.searchParams.set('page', String(safePage));
    url.searchParams.set('sort_by', mapSortParam(sortBy, type));

    if (sortBy === 'vote_average.desc') {
      url.searchParams.set('vote_count.gte', '200');
    } else if (sortBy === 'recently_released' || sortBy === 'release_date.desc' || sortBy === 'latest_added') {
      const dateField = type === 'tv' ? 'first_air_date.lte' : 'primary_release_date.lte';
      url.searchParams.set(dateField, today);
      url.searchParams.set('vote_count.gte', '20');
    } else if (sortBy === 'upcoming') {
      const dateField = type === 'tv' ? 'first_air_date.gte' : 'primary_release_date.gte';
      url.searchParams.set(dateField, today);
    }

    if (gId) url.searchParams.set('with_genres', String(gId));
    Object.entries(extra).forEach(([k, v]) => {
      if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
    });

    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(`TMDB discover ${type} failed`);
    const data = await res.json();
    return {
      results: (data.results || []).filter((i) => i.poster_path).map((i) => ({ ...i, media_type: type })),
      totalPages: Math.min(500, data.total_pages || 1),
      totalResults: data.total_results || 0,
    };
  };

  let payload;

  if (contentType === 'networks') {
    const selected = NETWORKS_AND_STUDIOS.find((n) => n.id === networkStudioId) || NETWORKS_AND_STUDIOS[0];
    const extra =
      selected.kind === 'network'
        ? { with_networks: selected.tmdbId }
        : { with_companies: selected.tmdbId };
    const gId = selected.mediaType === 'tv' ? (tvGenreId ?? genreId) : (movieGenreId ?? genreId);
    payload = await fetchSingle(selected.mediaType, gId, extra);
  } else if (contentType === 'movie') {
    payload = await fetchSingle('movie', movieGenreId ?? genreId);
  } else if (contentType === 'tv') {
    payload = await fetchSingle('tv', tvGenreId ?? genreId);
  } else {
    // 'all': combine movie + tv results
    if (sortBy === 'trending' && !genreId && !movieGenreId && !tvGenreId) {
      const url = new URL(`${BASE_URL}/trending/all/week`);
      url.searchParams.set('api_key', API_KEY);
      url.searchParams.set('language', 'en-US');
      url.searchParams.set('page', String(safePage));
      const res = await fetch(url, { signal });
      if (!res.ok) throw new Error('TMDB trending all failed');
      const data = await res.json();
      payload = {
        results: (data.results || []).filter((i) => i.poster_path && (i.media_type === 'movie' || i.media_type === 'tv')),
        totalPages: Math.min(500, data.total_pages || 1),
        totalResults: data.total_results || 0,
      };
    } else {
      const [mRes, tRes] = await Promise.all([
        fetchSingle('movie', movieGenreId ?? genreId),
        fetchSingle('tv', tvGenreId ?? genreId),
      ]);
      const combined = [];
      const maxLen = Math.max(mRes.results.length, tRes.results.length);
      for (let i = 0; i < maxLen; i++) {
        if (mRes.results[i]) combined.push(mRes.results[i]);
        if (tRes.results[i]) combined.push(tRes.results[i]);
      }
      payload = {
        results: combined.slice(0, 21),
        totalPages: Math.min(500, Math.max(mRes.totalPages, tRes.totalPages)),
        totalResults: mRes.totalResults + tRes.totalResults,
      };
    }
  }

  discoverCache.set(cacheKey, payload);
  return payload;
};

// ── Search & People Helpers ───────────────────────────────────────────────────
const peopleCache = new Map();
const networkLogoCache = new Map();

export const ICONIC_STUDIOS = [
  { id: 'hbo', name: 'HBO', kind: 'network', tmdbId: 49, short: 'HBO' },
  { id: 'netflix', name: 'Netflix', kind: 'network', tmdbId: 213, short: 'NETFLIX' },
  { id: 'apple-tv', name: 'Apple TV+', kind: 'network', tmdbId: 2552, short: 'Apple TV+' },
  { id: 'disney-plus', name: 'Disney+', kind: 'network', tmdbId: 2739, short: 'Disney+' },
  { id: 'prime', name: 'Amazon Prime Video', kind: 'network', tmdbId: 1024, short: 'prime video' },
  { id: 'hulu', name: 'Hulu', kind: 'network', tmdbId: 453, short: 'hulu' },
  { id: 'amc', name: 'AMC', kind: 'network', tmdbId: 174, short: 'amc' },
  { id: 'fx', name: 'FX', kind: 'network', tmdbId: 88, short: 'FX' },
  { id: 'showtime', name: 'Showtime', kind: 'network', tmdbId: 67, short: 'SHOWTIME' },
  { id: 'bbc-one', name: 'BBC One', kind: 'network', tmdbId: 4, short: 'BBC ONE' },
  { id: 'paramount', name: 'Paramount+', kind: 'network', tmdbId: 4330, short: 'Paramount+' },
  { id: 'peacock', name: 'Peacock', kind: 'network', tmdbId: 3353, short: 'peacock' },
];

export const fetchNetworkLogo = async (networkId, signal) => {
  if (networkLogoCache.has(networkId)) return networkLogoCache.get(networkId);
  try {
    const res = await fetch(`${BASE_URL}/network/${networkId}/images?api_key=${API_KEY}`, { signal });
    if (!res.ok) return null;
    const data = await res.json();
    const logo = data.logos?.[0]?.file_path || null;
    networkLogoCache.set(networkId, logo);
    return logo;
  } catch {
    return null;
  }
};

export const fetchPopularPeople = async (page = 1, signal) => {
  if (peopleCache.has(page)) return peopleCache.get(page);
  const url = new URL(`${BASE_URL}/person/popular`);
  url.searchParams.set('api_key', API_KEY);
  url.searchParams.set('language', 'en-US');
  url.searchParams.set('page', String(page));
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error('Failed to fetch popular people');
  const data = await res.json();
  const list = (data.results || []).filter((p) => p.name);
  peopleCache.set(page, list);
  return list;
};

export const fetchSearchCatalog = async ({
  query = '',
  filter = 'all',
  page = 1,
  studio = null,
  signal,
}) => {
  const safePage = Math.max(1, Math.min(500, Math.floor(page)));

  // Studio / Network discovery mode
  if (studio) {
    const isMovieOnly = filter === 'movie';
    const endpoint = isMovieOnly ? '/discover/movie' : '/discover/tv';
    const url = new URL(`${BASE_URL}${endpoint}`);
    url.searchParams.set('api_key', API_KEY);
    url.searchParams.set('language', 'en-US');
    url.searchParams.set('sort_by', 'popularity.desc');
    url.searchParams.set('page', String(safePage));
    if (studio.kind === 'network' && !isMovieOnly) {
      url.searchParams.set('with_networks', String(studio.tmdbId));
    } else {
      url.searchParams.set('with_companies', String(studio.tmdbId));
    }
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error('Studio search failed');
    const data = await res.json();
    const mediaType = isMovieOnly ? 'movie' : 'tv';
    return {
      results: (data.results || []).filter((i) => i.poster_path).map((i) => ({ ...i, media_type: mediaType })),
      totalPages: Math.min(500, data.total_pages || 1),
      totalResults: data.total_results || 0,
    };
  }

  const trimmed = query.trim();
  if (!trimmed) return { results: [], totalPages: 1, totalResults: 0 };

  const endpointMap = {
    all: '/search/multi',
    movie: '/search/movie',
    tv: '/search/tv',
    person: '/search/person',
  };
  const endpoint = endpointMap[filter] || '/search/multi';
  const url = new URL(`${BASE_URL}${endpoint}`);
  url.searchParams.set('api_key', API_KEY);
  url.searchParams.set('language', 'en-US');
  url.searchParams.set('query', trimmed);
  url.searchParams.set('page', String(safePage));
  url.searchParams.set('include_adult', 'false');

  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error('TMDB search failed');
  const data = await res.json();

  let results = (data.results || []).map((item) => ({
    ...item,
    media_type: item.media_type || (filter === 'all' ? 'movie' : filter),
  }));

  // Also check /search/company when on 'all' and query is short/brand-like
  if (filter === 'all' && safePage === 1) {
    try {
      const cUrl = new URL(`${BASE_URL}/search/company`);
      cUrl.searchParams.set('api_key', API_KEY);
      cUrl.searchParams.set('query', trimmed);
      const cRes = await fetch(cUrl, { signal });
      if (cRes.ok) {
        const cData = await cRes.json();
        const topCompany = cData.results?.[0];
        if (topCompany && topCompany.name.toLowerCase() === trimmed.toLowerCase()) {
          const dUrl = new URL(`${BASE_URL}/discover/movie`);
          dUrl.searchParams.set('api_key', API_KEY);
          dUrl.searchParams.set('with_companies', String(topCompany.id));
          dUrl.searchParams.set('sort_by', 'popularity.desc');
          const dRes = await fetch(dUrl, { signal });
          if (dRes.ok) {
            const dData = await dRes.json();
            const companyMovies = (dData.results || [])
              .filter((m) => m.poster_path)
              .slice(0, 7)
              .map((m) => ({ ...m, media_type: 'movie' }));
            const seen = new Set(results.map((r) => `${r.media_type}-${r.id}`));
            results = [
              ...companyMovies.filter((m) => !seen.has(`movie-${m.id}`)),
              ...results,
            ];
          }
        }
      }
    } catch {
      // Ignore optional company boost failures
    }
  }

  return {
    results,
    totalPages: Math.min(500, data.total_pages || 1),
    totalResults: data.total_results || results.length,
  };
};

// ── Studio / Network Profile Helpers ──────────────────────────────────────────
export const fetchStudioDetails = async (kind, id, signal) => {
  const isNetwork = kind === 'network';
  const endpoint = isNetwork ? `/network/${id}` : `/company/${id}`;
  const imgEndpoint = isNetwork ? `/network/${id}/images` : `/company/${id}/images`;

  const [detailRes, imgRes] = await Promise.all([
    fetch(`${BASE_URL}${endpoint}?api_key=${API_KEY}`, { signal }),
    fetch(`${BASE_URL}${imgEndpoint}?api_key=${API_KEY}`, { signal }),
  ]);

  if (!detailRes.ok) {
    throw new Error('Failed to load studio or network details');
  }

  const detail = await detailRes.json();
  let logoPath = detail.logo_path || null;

  if (imgRes.ok) {
    const imgData = await imgRes.json();
    if (imgData.logos?.[0]?.file_path) {
      logoPath = imgData.logos[0].file_path;
    }
  }

  return {
    ...detail,
    kind: isNetwork ? 'network' : 'company',
    logoPath,
  };
};

export const fetchStudioCatalog = async ({
  kind,
  id,
  mediaFilter = 'all',
  sortBy = 'popularity.desc',
  page = 1,
  signal,
}) => {
  const safePage = Math.max(1, Math.min(500, Math.floor(page)));
  const isNetwork = kind === 'network';

  const queryOne = async (mediaType) => {
    const url = new URL(`${BASE_URL}/discover/${mediaType}`);
    url.searchParams.set('api_key', API_KEY);
    url.searchParams.set('language', 'en-US');
    url.searchParams.set('page', String(safePage));
    url.searchParams.set('sort_by', mapSortParam(sortBy, mediaType));
    if (sortBy === 'vote_average.desc') {
      url.searchParams.set('vote_count.gte', '100');
    }
    if (isNetwork) {
      url.searchParams.set('with_networks', String(id));
    } else {
      url.searchParams.set('with_companies', String(id));
    }

    const res = await fetch(url, { signal });
    if (!res.ok) return { results: [], totalPages: 1, totalResults: 0 };
    const data = await res.json();
    return {
      results: (data.results || []).filter((i) => i.poster_path).map((i) => ({ ...i, media_type: mediaType })),
      totalPages: Math.min(500, data.total_pages || 1),
      totalResults: data.total_results || 0,
    };
  };

  if (isNetwork) {
    // TMDB networks only index TV shows
    return queryOne('tv');
  }

  if (mediaFilter === 'movie') return queryOne('movie');
  if (mediaFilter === 'tv') return queryOne('tv');

  const [mRes, tRes] = await Promise.all([queryOne('movie'), queryOne('tv')]);
  const combined = [];
  const maxLen = Math.max(mRes.results.length, tRes.results.length);
  for (let i = 0; i < maxLen; i++) {
    if (mRes.results[i]) combined.push(mRes.results[i]);
    if (tRes.results[i]) combined.push(tRes.results[i]);
  }
  return {
    results: combined.slice(0, 24),
    totalPages: Math.min(500, Math.max(mRes.totalPages, tRes.totalPages)),
    totalResults: mRes.totalResults + tRes.totalResults,
  };
};

// ── Details Modal Cached Fetchers ─────────────────────────────────────────────
const modalCoreCache = new Map();
const modalVideosCache = new Map();
const modalRecsCache = new Map();

export const fetchModalCoreDetails = async (type, id, signal) => {
  const mediaType = type === 'tv' ? 'tv' : 'movie';
  const key = `${mediaType}-${id}`;
  if (modalCoreCache.has(key)) return modalCoreCache.get(key);

  const append = mediaType === 'tv' ? 'credits,content_ratings,images' : 'credits,release_dates,images';
  const url = new URL(`${BASE_URL}/${mediaType}/${id}`);
  url.searchParams.set('api_key', API_KEY);
  url.searchParams.set('language', 'en-US');
  url.searchParams.set('append_to_response', append);
  url.searchParams.set('include_image_language', 'en,null');

  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Failed to load ${mediaType} details`);
  const data = await res.json();
  modalCoreCache.set(key, data);
  return data;
};

export const fetchModalVideos = async (type, id, signal) => {
  const mediaType = type === 'tv' ? 'tv' : 'movie';
  const key = `${mediaType}-${id}`;
  if (modalVideosCache.has(key)) return modalVideosCache.get(key);

  const url = new URL(`${BASE_URL}/${mediaType}/${id}/videos`);
  url.searchParams.set('api_key', API_KEY);
  const res = await fetch(url, { signal });
  if (!res.ok) return [];
  const data = await res.json();
  const list = (data.results || []).filter((v) => v.site === 'YouTube' && v.key);
  modalVideosCache.set(key, list);
  return list;
};

export const fetchModalRecommendations = async (type, id, signal) => {
  const mediaType = type === 'tv' ? 'tv' : 'movie';
  const key = `${mediaType}-${id}`;
  if (modalRecsCache.has(key)) return modalRecsCache.get(key);

  const recUrl = new URL(`${BASE_URL}/${mediaType}/${id}/recommendations`);
  recUrl.searchParams.set('api_key', API_KEY);
  recUrl.searchParams.set('language', 'en-US');
  const res = await fetch(recUrl, { signal });
  let list = [];
  if (res.ok) {
    const data = await res.json();
    list = (data.results || []).filter((i) => i.poster_path);
  }

  if (list.length === 0) {
    const simUrl = new URL(`${BASE_URL}/${mediaType}/${id}/similar`);
    simUrl.searchParams.set('api_key', API_KEY);
    simUrl.searchParams.set('language', 'en-US');
    const simRes = await fetch(simUrl, { signal });
    if (simRes.ok) {
      const simData = await simRes.json();
      list = (simData.results || []).filter((i) => i.poster_path);
    }
  }

  const normalized = list.slice(0, 20).map((i) => ({ ...i, media_type: i.media_type || mediaType }));
  modalRecsCache.set(key, normalized);
  return normalized;
};





