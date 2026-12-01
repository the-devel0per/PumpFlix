import { useEffect, useState, useMemo, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  FaArrowLeft,
  FaBirthdayCake,
  FaMapMarkerAlt,
  FaFilm,
  FaStar,
  FaUser,
  FaTimes,
  FaChevronLeft,
  FaChevronRight,
} from 'react-icons/fa';
import { fetchPersonDetails } from '../Fetcher';
import { toDetailPath } from '../urlUtils';
import DiscoverCard from '../../../features/discover/DiscoverCard';
import SEO from '../SEO';

const PROFILE_BASE = 'https://image.tmdb.org/t/p/w342';
const BACKDROP_BASE = 'https://image.tmdb.org/t/p/w1280';
const PHOTO_ORIGINAL = 'https://image.tmdb.org/t/p/original';

const PROFESSION_MAP = {
  Acting: 'ACTING STAR',
  Directing: 'DIRECTOR',
  Writing: 'WRITER',
  Production: 'PRODUCER',
  Camera: 'CINEMATOGRAPHER',
  Sound: 'SOUND & MUSIC',
  Editing: 'EDITOR',
  Art: 'ART DIRECTION',
};

const calculateAge = (birthday, deathday) => {
  if (!birthday) return null;
  const birth = new Date(birthday);
  if (Number.isNaN(birth.getTime())) return null;
  const end = deathday ? new Date(deathday) : new Date();
  if (Number.isNaN(end.getTime())) return null;

  let age = end.getFullYear() - birth.getFullYear();
  const m = end.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && end.getDate() < birth.getDate())) {
    age--;
  }
  return age >= 0 ? age : null;
};

export default function PersonPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [person, setPerson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [mediaTab, setMediaTab] = useState('all'); // 'all' | 'movie' | 'tv'
  const [sortBy, setSortBy] = useState('popularity.desc'); // 'popularity.desc' | 'vote_average.desc' | 'latest' | 'oldest'
  const [lightboxIdx, setLightboxIdx] = useState(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    let alive = true;
    setLoading(true);
    setError(null);
    setLightboxIdx(null);

    fetchPersonDetails(id)
      .then((data) => {
        if (!alive) return;
        setPerson(data);
        setLoading(false);
      })
      .catch((err) => {
        if (!alive) return;
        setError(err.message || 'Failed to load person details');
        setLoading(false);
      });

    return () => { alive = false; };
  }, [id]);

  // Deduplicated filmography credits (combining cast + crew)
  const allCredits = useMemo(() => {
    if (!person?.combined_credits) return [];
    const cast = person.combined_credits.cast || [];
    const crew = person.combined_credits.crew || [];
    const map = new Map();

    [...cast, ...crew].forEach((item) => {
      if (!item.poster_path || (item.media_type !== 'movie' && item.media_type !== 'tv')) return;
      const key = `${item.media_type}-${item.id}`;
      if (!map.has(key)) {
        map.set(key, item);
      }
    });

    return Array.from(map.values());
  }, [person]);

  const movieCount = useMemo(() => allCredits.filter((c) => c.media_type === 'movie').length, [allCredits]);
  const tvCount = useMemo(() => allCredits.filter((c) => c.media_type === 'tv').length, [allCredits]);

  // Featured backdrop from top filmography item
  const featuredWork = useMemo(() => {
    const withBackdrop = allCredits
      .filter((c) => c.backdrop_path)
      .sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    return withBackdrop[0] || null;
  }, [allCredits]);

  // Distinct portrait photos
  const photos = useMemo(() => {
    const raw = person?.images?.profiles || [];
    const seen = new Set();
    return raw.filter((img) => {
      if (!img.file_path || seen.has(img.file_path)) return false;
      seen.add(img.file_path);
      return true;
    });
  }, [person]);

  // Filtered & sorted credits
  const displayedCredits = useMemo(() => {
    let list =
      mediaTab === 'all'
        ? [...allCredits]
        : allCredits.filter((c) => c.media_type === mediaTab);

    list.sort((a, b) => {
      if (sortBy === 'vote_average.desc') {
        return (b.vote_average || 0) - (a.vote_average || 0);
      }
      if (sortBy === 'latest' || sortBy === 'oldest') {
        const da = Date.parse(a.release_date || a.first_air_date || '') || 0;
        const db = Date.parse(b.release_date || b.first_air_date || '') || 0;
        return sortBy === 'latest' ? db - da : da - db;
      }
      return (b.popularity || 0) - (a.popularity || 0);
    });

    return list;
  }, [allCredits, mediaTab, sortBy]);

  // Lightbox keyboard navigation
  const closeLightbox = useCallback(() => setLightboxIdx(null), []);
  const prevPhoto = useCallback(() => {
    setLightboxIdx((idx) => (idx === null ? null : (idx - 1 + photos.length) % photos.length));
  }, [photos.length]);
  const nextPhoto = useCallback(() => {
    setLightboxIdx((idx) => (idx === null ? null : (idx + 1) % photos.length));
  }, [photos.length]);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e) => {
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') prevPhoto();
      else if (e.key === 'ArrowRight') nextPhoto();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, closeLightbox, prevPhoto, nextPhoto]);

  const handleBack = () => {
    if (location.state?.from) navigate(location.state.from);
    else navigate(-1);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#08090B] flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-white/15 border-t-[#5FCB87] rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !person) {
    return (
      <div className="min-h-screen bg-[#08090B] flex items-center justify-center p-6">
        <div className="bg-[#111216] border border-white/[0.09] rounded-2xl p-8 max-w-sm w-full text-center">
          <p className="text-[#F5F5F5] mb-5 text-sm font-semibold">{error || 'Person not found'}</p>
          <button
            onClick={handleBack}
            className="w-full py-2.5 rounded-full bg-[#5FCB87] hover:bg-[#84EFAB] text-[#08090B] text-xs font-bold transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const professionLabel =
    PROFESSION_MAP[person.known_for_department] ||
    (person.known_for_department ? person.known_for_department.toUpperCase() : 'ARTIST');
  const age = calculateAge(person.birthday, person.deathday);
  const popScore = person.popularity ? Math.round(person.popularity) : null;

  return (
    <div className="min-h-screen bg-[#08090B] text-[#F5F5F5] pb-20">
      <SEO
        title={`${person.name} — PumpFlix`}
        description={person.biography || `Explore movies and TV shows featuring ${person.name}.`}
        image={person.profile_path ? `${PROFILE_BASE}${person.profile_path}` : undefined}
      />

      {/* ── Cinematic Hero ── */}
      <section className="relative w-full min-h-[420px] sm:min-h-[540px] lg:min-h-[640px] flex flex-col justify-between overflow-hidden pt-20">
        {/* Atmospheric Backdrop */}
        {featuredWork?.backdrop_path ? (
          <img
            src={`${BACKDROP_BASE}${featuredWork.backdrop_path}`}
            alt={featuredWork.title || featuredWork.name}
            fetchPriority="high"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-35"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#111216] via-[#08090B] to-[#08090B]" />
        )}

        {/* Vignette Gradients */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#08090B] via-[#08090B]/65 to-[#08090B]/50 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#08090B]/95 via-[#08090B]/55 to-transparent pointer-events-none" />

        {/* Top Bar Inside Hero */}
        <div className="relative z-10 max-w-[1800px] w-full mx-auto px-4 sm:px-8 lg:px-12 xl:px-[74px] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#111216]/80 border border-white/[0.1] hover:border-[#5FCB87]/50 text-xs font-semibold text-[#F5F5F5] transition-colors backdrop-blur-md"
          >
            <FaArrowLeft className="text-[11px]" />
            <span>Back</span>
          </button>

          {featuredWork && (
            <button
              type="button"
              onClick={() =>
                navigate(
                  toDetailPath(
                    featuredWork.media_type,
                    featuredWork.id,
                    featuredWork.title || featuredWork.name
                  )
                )
              }
              className="hidden sm:inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#111216]/80 border border-white/[0.1] hover:border-[#5FCB87]/40 text-[11px] text-[#92939A] hover:text-[#F5F5F5] transition-colors backdrop-blur-md"
            >
              <FaFilm className="text-[#5FCB87] text-[10px]" />
              <span>
                Featured Backdrop:{' '}
                <strong className="text-[#F5F5F5]">{featuredWork.title || featuredWork.name}</strong>
              </span>
            </button>
          )}
        </div>

        {/* Hero Profile Composition */}
        <div className="relative z-10 max-w-[1800px] w-full mx-auto px-4 sm:px-8 lg:px-12 xl:px-[74px] py-10 flex flex-col md:flex-row items-start md:items-end gap-8">
          {/* Portrait */}
          <div className="w-[150px] sm:w-[210px] lg:w-[240px] h-[215px] sm:h-[295px] lg:h-[330px] rounded-2xl overflow-hidden bg-[#111216] border border-white/[0.12] shadow-2xl shrink-0">
            {person.profile_path ? (
              <img
                src={`${PROFILE_BASE}${person.profile_path}`}
                alt={person.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[#92939A]">
                <FaUser className="text-5xl" />
              </div>
            )}
          </div>

          {/* Details */}
          <div className="flex-1 min-w-0 pb-2">
            <div className="flex flex-wrap items-center gap-2.5 mb-3">
              <span className="px-3 py-1 rounded-full bg-[#5FCB87] text-[#08090B] text-[10px] font-extrabold tracking-widest uppercase">
                {professionLabel}
              </span>
              {popScore !== null && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#111216]/85 border border-white/[0.1] text-[#F5F5F5] text-[11px] font-semibold">
                  <FaStar className="text-[#5FCB87] text-[10px]" />
                  Popularity Score: {popScore}
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-[#F5F5F5] leading-[1.05] mb-4">
              {person.name}
            </h1>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-[#92939A]">
              {person.birthday && (
                <span className="inline-flex items-center gap-2">
                  <FaBirthdayCake className="text-[#5FCB87] text-xs" />
                  <span>
                    Born {person.birthday}
                    {age !== null ? ` (${age} years old)` : ''}
                  </span>
                </span>
              )}
              {person.place_of_birth && (
                <span className="inline-flex items-center gap-2">
                  <FaMapMarkerAlt className="text-[#5FCB87] text-xs" />
                  <span>{person.place_of_birth}</span>
                </span>
              )}
              <span className="inline-flex items-center gap-2 text-[#5FCB87] font-semibold">
                <FaFilm className="text-xs" />
                <span>{allCredits.length} Filmography Credits</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Main Content Container ── */}
      <div className="max-w-[1800px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-[74px] space-y-14">
        {/* THE STORY (Biography) */}
        <section className="rounded-2xl bg-[#111216]/90 border border-white/[0.08] p-6 sm:p-8">
          <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.22em] uppercase text-[#92939A] mb-3">
            <span className="w-2 h-2 rounded-full bg-[#5FCB87]" />
            <span>THE STORY</span>
          </div>
          {person.biography ? (
            <p className="text-[#F5F5F5]/90 text-sm sm:text-[15px] leading-relaxed whitespace-pre-line">
              {person.biography}
            </p>
          ) : (
            <p className="text-[#92939A] text-sm italic">
              No biography is currently available for {person.name}.
            </p>
          )}
        </section>

        {/* Portraits & Photos */}
        {photos.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl sm:text-2xl font-bold text-[#F5F5F5] tracking-tight">
                Portraits &amp; Photos
              </h2>
              <span className="text-xs text-[#92939A] font-medium">
                {photos.length} High-Res {photos.length === 1 ? 'Photo' : 'Photos'}
              </span>
            </div>

            <div className="flex gap-4 overflow-x-auto hide-scrollbar pb-2">
              {photos.map((photo, idx) => (
                <button
                  key={photo.file_path}
                  type="button"
                  onClick={() => setLightboxIdx(idx)}
                  className="group shrink-0 w-[145px] sm:w-[175px] aspect-[2/3] rounded-2xl overflow-hidden bg-[#111216] border border-white/[0.09] hover:border-[#5FCB87]/50 transition-colors focus:outline-none"
                >
                  <img
                    src={`${PROFILE_BASE}${photo.file_path}`}
                    alt={`${person.name} portrait ${idx + 1}`}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Works & Filmography */}
        <section>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#F5F5F5] tracking-tight">
                Works &amp; Filmography
              </h2>
              <p className="text-xs sm:text-sm text-[#92939A] mt-1">
                Explore movies and television works by {person.name}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-1 bg-[#111216] border border-white/[0.09] rounded-full p-1">
                {[
                  { id: 'all', label: `All (${allCredits.length})` },
                  { id: 'movie', label: `Movies (${movieCount})` },
                  { id: 'tv', label: `TV Shows (${tvCount})` },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setMediaTab(t.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                      mediaTab === t.id
                        ? 'bg-[#F5F5F5] text-[#08090B]'
                        : 'text-[#92939A] hover:text-[#F5F5F5]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort filmography"
                className="bg-[#111216] border border-white/[0.09] hover:border-white/25 focus:border-[#5FCB87] text-[#F5F5F5] text-xs font-semibold px-4 py-2.5 rounded-full focus:outline-none cursor-pointer"
              >
                <option value="popularity.desc">Most Popular</option>
                <option value="vote_average.desc">Top Rated</option>
                <option value="latest">Latest Release</option>
                <option value="oldest">Oldest Release</option>
              </select>
            </div>
          </div>

          {displayedCredits.length === 0 ? (
            <div className="py-16 text-center rounded-2xl bg-[#111216] border border-white/[0.09]">
              <p className="text-sm text-[#92939A]">No credits found in this category.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-x-4 gap-y-7">
              {displayedCredits.map((credit) => (
                <DiscoverCard key={`${credit.media_type}-${credit.id}`} item={credit} />
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Full-Screen Photo Lightbox */}
      {lightboxIdx !== null && photos[lightboxIdx] && (
        <div
          className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex items-center justify-center p-4"
          onClick={closeLightbox}
        >
          <button
            type="button"
            onClick={closeLightbox}
            aria-label="Close viewer"
            className="absolute top-5 right-5 w-10 h-10 rounded-full bg-[#111216] border border-white/15 text-[#F5F5F5] hover:text-[#5FCB87] flex items-center justify-center"
          >
            <FaTimes />
          </button>

          {photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); prevPhoto(); }}
                aria-label="Previous photo"
                className="absolute left-4 sm:left-8 w-10 h-10 rounded-full bg-[#111216] border border-white/15 text-[#F5F5F5] hover:text-[#5FCB87] flex items-center justify-center"
              >
                <FaChevronLeft />
              </button>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); nextPhoto(); }}
                aria-label="Next photo"
                className="absolute right-4 sm:right-8 w-10 h-10 rounded-full bg-[#111216] border border-white/15 text-[#F5F5F5] hover:text-[#5FCB87] flex items-center justify-center"
              >
                <FaChevronRight />
              </button>
            </>
          )}

          <img
            src={`${PHOTO_ORIGINAL}${photos[lightboxIdx].file_path}`}
            alt={`${person.name} high resolution`}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] max-w-[90vw] object-contain rounded-xl shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
