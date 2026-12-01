import React, { useEffect } from 'react';
import PropTypes from 'prop-types';
import { useLocation, useNavigate } from 'react-router-dom';
import { BiSearch, BiTv, BiMoviePlay } from 'react-icons/bi';

const NAV_LINKS = [
  { id: 'home', label: 'Home', path: '/' },
  { id: 'anime', label: 'Anime', path: '/series/anime' },
  { id: 'discover', label: 'Discover', path: '/discover' },
  { id: 'library', label: 'Library', path: '/watchlist' },
];

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();

  // Global Ctrl+K / Cmd+K shortcut for Search
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        navigate('/search');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate]);

  const activeId = (() => {
    const p = location.pathname;
    if (p === '/') return 'home';
    if (p.includes('/anime')) return 'anime';
    if (p.startsWith('/watchlist')) return 'library';
    if (p.startsWith('/discover') || p.startsWith('/movies') || p.startsWith('/series') || p.startsWith('/movie/') || p.startsWith('/tv/')) return 'discover';
    return '';
  })();

  return (
    <header className="fixed top-0 inset-x-0 z-50 px-4 sm:px-8 py-3.5 pointer-events-none">
      <div className="max-w-[1600px] mx-auto flex items-center justify-between gap-4">
        {/* Left: PumpFlix Brand Logo */}
        <button
          onClick={() => navigate('/')}
          className="pointer-events-auto flex items-center gap-2.5 group focus:outline-none"
          aria-label="PumpFlix Home"
        >
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[#1C1E26]/90 border border-white/[0.1] group-hover:border-[#5FCB87]/50 transition-colors">
            <svg viewBox="0 0 40 40" className="w-5 h-5" fill="none">
              <g transform="translate(20, 20) rotate(-45)">
                <path d="M -7,-12 C -7,-17 7,-17 7,-12 L 7, -1 L -7, -1 Z" fill="#5FCB87" />
                <path d="M -7, 1 L 7, 1 L 7, 12 C 7, 17 -7, 17 -7, 12 Z" fill="#F5F5F5" />
                <polygon points="-2,-4 4,0 -2,4" fill="#15161B" />
              </g>
            </svg>
          </div>
          <span className="text-[#F5F5F5] font-extrabold text-lg tracking-tight hidden sm:inline">
            Pump<span className="text-[#5FCB87]">Flix</span>
          </span>
        </button>

        {/* Center: Floating Navigation Capsule */}
        <nav
          aria-label="Primary Navigation"
          className="pointer-events-auto hidden md:flex items-center gap-1 bg-[#15161B]/80 backdrop-blur-xl border border-white/[0.08] rounded-full p-1 shadow-lg shadow-black/40"
        >
          {NAV_LINKS.map((item) => {
            const isActive = activeId === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  window.scrollTo({ top: 0, behavior: 'auto' });
                  navigate(item.path);
                }}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-[#F5F5F5] text-[#15161B] shadow-sm'
                    : 'text-[#969696] hover:text-[#F5F5F5] hover:bg-white/[0.05]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right: Search & Compact Utility Buttons */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={() => navigate('/search')}
            className={`flex items-center gap-2.5 backdrop-blur-xl border rounded-full px-3.5 py-2 text-xs font-semibold transition-colors shadow-lg shadow-black/30 ${
              location.pathname.startsWith('/search')
                ? 'bg-[#F5F5F5] border-[#F5F5F5] text-[#08090B]'
                : 'bg-[#15161B]/80 border-white/[0.08] hover:border-white/20 text-[#969696] hover:text-[#F5F5F5]'
            }`}
          >
            <BiSearch className={`text-sm ${location.pathname.startsWith('/search') ? 'text-[#08090B]' : 'text-[#F5F5F5]'}`} />
            <span>Search</span>
            <kbd
              className={`hidden sm:inline-block px-1.5 py-0.5 rounded text-[10px] font-mono ${
                location.pathname.startsWith('/search')
                  ? 'bg-black/10 border border-black/15 text-[#08090B]'
                  : 'bg-white/[0.06] border border-white/[0.08] text-[#969696]'
              }`}
            >
              Ctrl K
            </kbd>
          </button>

          <button
            onClick={() => navigate('/movies')}
            title="Movies"
            className="hidden sm:flex items-center justify-center w-9 h-9 rounded-full bg-[#15161B]/80 backdrop-blur-xl border border-white/[0.08] hover:border-[#5FCB87]/40 text-[#969696] hover:text-[#5FCB87] transition-colors shadow-lg shadow-black/30"
          >
            <BiMoviePlay className="text-base" />
          </button>

          <button
            onClick={() => navigate('/series')}
            title="TV Shows"
            className="hidden sm:flex items-center justify-center w-9 h-9 rounded-full bg-[#15161B]/80 backdrop-blur-xl border border-white/[0.08] hover:border-[#5FCB87]/40 text-[#969696] hover:text-[#5FCB87] transition-colors shadow-lg shadow-black/30"
          >
            <BiTv className="text-base" />
          </button>
        </div>
      </div>
    </header>
  );
}

Navbar.propTypes = {
  className: PropTypes.string,
};
