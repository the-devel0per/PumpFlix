import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import {
  BiSearch,
  BiHomeAlt,
  BiMoviePlay,
  BiTv,
  BiBookmark
} from 'react-icons/bi';
import { FaPlay, FaSignOutAlt, FaUserCircle } from 'react-icons/fa';
import { GENRES, SPECIAL_CATEGORIES } from './tmdb';
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "../../firebase";

const NAV_ITEMS = [
  { id: 'search', icon: BiSearch, action: 'navigate', label: 'Search' },
  { id: 'home', icon: BiHomeAlt, action: 'navigate', label: 'Home' },
  { id: 'movies', icon: BiMoviePlay, action: 'navigate', label: 'Movies' },
  { id: 'series', icon: BiTv, action: 'navigate', label: 'TV Shows' },
  { id: 'watchlist', icon: BiBookmark, action: 'navigate', label: 'Watchlist' },
];

// Read cached auth flag from localStorage for instant render
const getCachedUser = () => {
  try { return JSON.parse(localStorage.getItem('pumpflix_user') || localStorage.getItem('weflix_user')) ?? null; } catch { return null; }
};

function Sidebar({ activePage, onNavigate, selectedGenreId, onGenreSelect, onOpenAuthModal }) {
  const [user, setUser] = useState(getCachedUser);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        const cached = { uid: currentUser.uid, displayName: currentUser.displayName, email: currentUser.email };
        localStorage.setItem('pumpflix_user', JSON.stringify(cached));
        localStorage.setItem('weflix_user', JSON.stringify(cached));
      } else {
        localStorage.removeItem('pumpflix_user');
        localStorage.removeItem('weflix_user');
      }
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const ACTIVE_MAP = { search: 'search', movies: 'movies', series: 'series', watchlist: 'watchlist', home: 'home' };
  const activeId = ACTIVE_MAP[activePage] ?? 'home';

  const showCategories = activePage === 'movies' || activePage === 'series';
  const genreType = activePage === 'movies' ? 'movie' : 'tv';
  const allCategories = showCategories
    ? [...GENRES[genreType], ...SPECIAL_CATEGORIES[genreType]].sort((a, b) => a.name.localeCompare(b.name))
    : [];

  return (
    <aside className="
      group fixed top-0 left-0 h-full z-50
      hidden md:flex flex-col
      w-[84px] hover:w-[260px]
      bg-gray-900/95 backdrop-blur-xl
      border-r border-white/10
      shadow-2xl shadow-black/30
      overflow-hidden
      transition-[width] duration-300 ease-in-out
      select-none
    ">

      <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#55f992]/10 to-transparent pointer-events-none" />

      {/* Logo */}
      <button onClick={() => onNavigate('home')} className="relative flex items-center gap-4 px-[18px] pt-8 pb-8 shrink-0 text-left hover:opacity-90 transition-opacity">
        <div className="flex items-center justify-center w-[48px] h-[48px] rounded-2xl bg-gradient-to-br from-[#55f992] to-[#2bd6e7] shadow-lg shadow-[#55f992]/25 ring-1 ring-white/10 shrink-0 overflow-hidden">
          <svg viewBox="0 0 40 40" className="w-7 h-7" fill="none">
            <g transform="translate(20, 20) rotate(-45)">
              <path d="M -7,-12 C -7,-17 7,-17 7,-12 L 7, -1 L -7, -1 Z" fill="#0c1017"/>
              <path d="M -7, 1 L 7, 1 L 7, 12 C 7, 17 -7, 17 -7, 12 Z" fill="#ffffff"/>
              <polygon points="-2,-4 4,0 -2,4" fill="#0c1017"/>
            </g>
          </svg>
        </div>
        <div className="flex flex-col leading-tight whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200 delay-100">
          <span className="text-white font-black text-[20px] tracking-tight">
            Pump<span className="text-[#55f992]">Flix</span>
          </span>
          <span className="text-[#55f992]/80 text-[10px] font-semibold tracking-[0.22em] uppercase mt-0.5">Streaming</span>
        </div>
      </button>

      {/* Nav section label */}
      <div className="px-[18px] mb-1 shrink-0">
        <span className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 delay-75 text-[11px] font-bold tracking-[0.22em] uppercase text-gray-500 whitespace-nowrap">
          Menu
        </span>
      </div>

      {/* Nav items */}
      <nav className={`flex flex-col gap-1 px-[10px] ${showCategories ? 'shrink-0 pb-3' : 'flex-1 pb-6'}`}>
        {NAV_ITEMS.map(({ id, icon: Icon, action, label }) => {
          const isActive = activeId === id;
          return (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              title={label}
              className={`
                relative flex items-center gap-4 px-4 py-3.5 rounded-2xl
                w-full text-[14px] font-medium whitespace-nowrap
                border-2 transition-colors duration-200 focus:outline-none
                ${isActive
                  ? 'border-[#55f992]/35 bg-[#55f992]/15 text-white shadow-sm shadow-[#55f992]/20'
                  : 'border-transparent text-gray-400 hover:text-[#55f992] hover:bg-[#55f992]/10 hover:border-transparent'
                }
              `}
            >
              <Icon className={`text-[24px] shrink-0 transition-colors duration-200 ${isActive ? 'text-[#55f992]' : ''}`} />
              <span className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 delay-75">
                {label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Categories section — only on movies / series */}
      {showCategories && (
        <>
          <div className="mx-[18px] h-px bg-gradient-to-r from-transparent via-white/10 to-transparent shrink-0" />
          <div className="flex-1 flex flex-col min-h-0 pt-4 pb-4">
            {/* Section label */}
            <div className="px-[18px] mb-2 shrink-0">
              <span className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 delay-75 text-[11px] font-bold tracking-[0.22em] uppercase text-gray-500 whitespace-nowrap">
                Genres
              </span>
            </div>
            {/* Scrollable genre list */}
            <div className="flex-1 overflow-y-auto hide-scrollbar px-[10px] pt-1 flex flex-col gap-0.5">
              {allCategories.map((genre) => {
                const isActiveGenre = selectedGenreId === genre.id;
                return (
                  <button
                    key={genre.id}
                    onClick={() => onGenreSelect && onGenreSelect(genre.id)}
                    title={genre.name}
                    className={`
                      relative flex items-center gap-4 px-4 py-2.5 rounded-2xl
                      w-full text-[13px] font-medium whitespace-nowrap
                      border-2 transition-colors duration-200 focus:outline-none text-left
                      ${isActiveGenre
                        ? 'border-[#55f992]/30 bg-[#55f992]/15 text-white'
                        : 'border-transparent text-gray-500 hover:text-[#55f992] hover:bg-[#55f992]/10 hover:border-transparent'
                      }
                    `}
                  >
                    <span className={`
                      w-2 h-2 rounded-full shrink-0 transition-all duration-200
                      ${isActiveGenre ? 'bg-[#55f992]' : 'bg-gray-700'}
                    `} />
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 delay-75">
                      {genre.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Bottom spacer */}
      {!showCategories && <div className="h-6 shrink-0" />}

      {/* User profile / Logout */}
      <div className="mt-auto pt-4 pb-6 px-[10px] shrink-0 border-t border-white/5 relative z-10 bg-gray-900/95">
        {user ? (
          <button
            onClick={handleLogout}
            title="Log Out"
            className="
              relative flex items-center gap-4 px-4 py-3.5 rounded-2xl
              w-full whitespace-nowrap
              border-2 border-transparent text-gray-400 hover:text-[#55f992] hover:bg-[#55f992]/10 hover:border-[#55f992]/20 transition-colors duration-200 focus:outline-none group/user
            "
          >
            <FaSignOutAlt className="text-[24px] shrink-0" />
            <div className="flex flex-col text-left opacity-0 group-hover:opacity-100 transition-opacity duration-200 delay-75">
              <span className="text-white line-clamp-1 text-[13px] font-bold">{user.displayName || user.email?.split('@')[0]}</span>
              <span className="text-[#55f992] text-[10px] font-bold uppercase tracking-wider">Log Out</span>
            </div>
          </button>
        ) : (
          <button
            onClick={onOpenAuthModal}
            title="Log In"
            className="
              relative flex items-center gap-4 px-4 py-3.5 rounded-2xl
              w-full text-[14px] font-medium whitespace-nowrap
              border-2 border-transparent text-gray-400 hover:text-[#55f992] hover:bg-[#55f992]/10 hover:border-[#55f992]/20 transition-colors duration-200 focus:outline-none
            "
          >
            <FaUserCircle className="text-[24px] shrink-0" />
            <span className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 delay-75 w-24 overflow-hidden">
              Sign In
            </span>
          </button>
        )}
      </div>
    </aside>
  );
}

Sidebar.propTypes = {
  activePage: PropTypes.string.isRequired,
  onNavigate: PropTypes.func.isRequired,
  selectedGenreId: PropTypes.number,
  onGenreSelect: PropTypes.func,
  onOpenAuthModal: PropTypes.func
};

export default React.memo(Sidebar);
