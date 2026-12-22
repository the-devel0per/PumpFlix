import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import ParentComponent from './pages/Home/ParentComponent';
import HomePage from './pages/Home/HomePage';
import { DetailsModalProvider } from './context/DetailsModalContext';

// Route-based code splitting for fast initial bundle & FCP
const DiscoverPage = lazy(() => import('./features/discover/DiscoverPage'));
const SearchPage = lazy(() => import('./features/search/SearchPage'));
const AnimePage = lazy(() => import('./features/anime/AnimePage'));
const Movie = lazy(() => import('./pages/Home/Movie/Movie'));
const Series = lazy(() => import('./pages/Home/TV/Series'));
const MovieDetails = lazy(() => import('./pages/Home/Movie/MovieDetails'));
const TvDetails = lazy(() => import('./pages/Home/TV/TvDetails'));
const WatchPage = lazy(() => import('./pages/Home/WatchPage'));
const PersonPage = lazy(() => import('./pages/Home/Person/PersonPage'));
const StudioPage = lazy(() => import('./pages/Home/StudioPage'));
const WatchlistPage = lazy(() => import('./pages/Home/WatchlistPage'));
const LegalPage = lazy(() => import('./pages/LegalPage'));

const PageFallback = () => (
  <div className="min-h-screen bg-[#08090B] flex items-center justify-center">
    <div className="w-8 h-8 border-2 border-white/15 border-t-[#5FCB87] rounded-full animate-spin" />
  </div>
);

function App() {
  return (
    <Router>
      <DetailsModalProvider>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            {/* Dedicated full-viewport player route (no Navbar/Footer) */}
            <Route path="/watch/:type/:id" element={<WatchPage />} />

            <Route element={<ParentComponent />}>
              <Route index element={<HomePage />} />
              <Route path="/discover" element={<DiscoverPage />} />
              <Route path="/movies" element={<Movie />} />
              <Route path="/movies/:genreSlug" element={<Movie />} />
              <Route path="/movies/:genreSlug/:sortSlug" element={<Movie />} />
              <Route path="/series" element={<Series />} />
              <Route path="/series/anime" element={<AnimePage />} />
              <Route path="/anime" element={<AnimePage />} />
              <Route path="/series/:genreSlug" element={<Series />} />
              <Route path="/series/:genreSlug/:sortSlug" element={<Series />} />
              <Route path="/movies/watch/:slug" element={<MovieDetails />} />
              <Route path="/series/watch/:slug" element={<TvDetails />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/person/:id/:slug" element={<PersonPage />} />
              <Route path="/studio/:kind/:id/:slug" element={<StudioPage />} />
              <Route path="/watchlist" element={<WatchlistPage />} />
              <Route path="/privacy" element={<LegalPage mode="privacy" />} />
              <Route path="/terms" element={<LegalPage mode="terms" />} />
              {/* Legacy detail URLs (auto-canonicalized in page components) */}
              <Route path="/movie/:slug" element={<MovieDetails />} />
              <Route path="/tv/:slug" element={<TvDetails />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </Suspense>
      </DetailsModalProvider>
      <Analytics />
      <SpeedInsights />
    </Router>
  );
}

export default App;
