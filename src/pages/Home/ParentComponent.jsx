import { useState, useEffect, useCallback } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BiUpArrowAlt, BiHomeAlt, BiMoviePlay, BiTv, BiSearch, BiBookmark } from 'react-icons/bi';
import Navbar from '../../components/Navbar';

function ParentComponent() {
  const location = useLocation();
  const navigate = useNavigate();
  const [scrollPosition, setScrollPosition] = useState(0);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  const activePage =
    location.pathname === '/' ? 'home'
      : location.pathname.includes('/anime') ? 'anime'
        : location.pathname.startsWith('/movies') || location.pathname.startsWith('/movie/') ? 'movies'
          : location.pathname.startsWith('/series') || location.pathname.startsWith('/tv/') ? 'series'
            : location.pathname.startsWith('/search') ? 'search'
              : location.pathname.startsWith('/watchlist') ? 'watchlist'
                : 'home';

  const handleScroll = useCallback(() => {
    setScrollPosition(window.scrollY);
  }, []);

  useEffect(() => {
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  // Hide bottom nav when the virtual keyboard is open (mobile)
  useEffect(() => {
    let timeoutId;
    const handleFocus = (e) => {
      const tag = e.target.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea') {
        setKeyboardOpen(true);
      }
    };
    const handleBlur = (e) => {
      const tag = e.target.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea') {
        timeoutId = setTimeout(() => {
          const activeTag = document.activeElement?.tagName?.toLowerCase();
          if (activeTag !== 'input' && activeTag !== 'textarea') {
            setKeyboardOpen(false);
          }
        }, 150);
      }
    };

    document.addEventListener('focus', handleFocus, true);
    document.addEventListener('blur', handleBlur, true);

    const vv = window.visualViewport;
    const handleResize = () => {
      if (vv && vv.height < window.innerHeight * 0.85) {
        setKeyboardOpen(true);
      }
    };
    if (vv) vv.addEventListener('resize', handleResize);

    return () => {
      clearTimeout(timeoutId);
      document.removeEventListener('focus', handleFocus, true);
      document.removeEventListener('blur', handleBlur, true);
      if (vv) vv.removeEventListener('resize', handleResize);
    };
  }, []);

  const handleNavigation = (page) => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (page === 'home') navigate('/');
    else if (page === 'movies') navigate('/movies');
    else if (page === 'series') navigate('/series');
    else navigate(`/${page}`);
  };

  return (
    <div className="min-h-screen relative bg-[#15161B] text-[#F5F5F5]">
      <Navbar />

      {scrollPosition > 400 && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] md:bottom-6 right-6 z-50 text-[#F5F5F5] p-3 rounded-full bg-[#1C1E26]/90 border border-white/[0.1] hover:border-[#5FCB87]/50 hover:text-[#5FCB87] shadow-lg transition-all duration-200"
          aria-label="Scroll to Top"
        >
          <BiUpArrowAlt className="text-xl" />
        </button>
      )}

      {/* Full-width page content */}
      <div className="pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0">
        <Outlet />

        {/* Footer — home page only */}
        {location.pathname === '/' && (
          <footer className="bg-[#15161B] border-t border-white/[0.06]">
            <div className="max-w-[1600px] mx-auto px-6 sm:px-10 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#969696]">
              <div className="flex items-center gap-3">
                <span className="text-[#F5F5F5] font-extrabold text-sm tracking-tight">
                  Pump<span className="text-[#5FCB87]">Flix</span>
                </span>
                <span>·</span>
                <span>Cinematic streaming discovery</span>
              </div>
              <div className="flex items-center gap-3">
                <span>© {new Date().getFullYear()} PumpFlix</span>
                <span>·</span>
                <span>
                  Data by{' '}
                  <a
                    href="https://www.themoviedb.org"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#F5F5F5] hover:text-[#5FCB87] underline underline-offset-2 transition-colors"
                  >
                    TMDB
                  </a>
                </span>
              </div>
            </div>
          </footer>
        )}
      </div>

      {/* Mobile bottom navigation */}
      <nav
        className={`md:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#15161B]/95 backdrop-blur-xl border-t border-white/[0.08] items-center justify-around px-2 pt-2 pb-[calc(env(safe-area-inset-bottom)+0.45rem)] ${
          keyboardOpen ? 'hidden' : 'flex'
        }`}
      >
        {[
          { id: 'home', icon: BiHomeAlt, label: 'Home' },
          { id: 'discover', icon: BiMoviePlay, label: 'Discover' },
          { id: 'series', icon: BiTv, label: 'TV' },
          { id: 'watchlist', icon: BiBookmark, label: 'Library' },
          { id: 'search', icon: BiSearch, label: 'Search' },
        ].map(({ id, icon: Icon, label }) => {
          const isActive = activePage === id;
          return (
            <button
              key={id}
              onClick={() => handleNavigation(id)}
              className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-colors ${
                isActive ? 'text-[#5FCB87]' : 'text-[#969696] hover:text-[#F5F5F5]'
              }`}
            >
              <Icon className="text-2xl" />
              <span className="text-[10px] font-medium">{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default ParentComponent;
