import { createContext, useContext, useState, useCallback, lazy, Suspense } from 'react';
import PropTypes from 'prop-types';

const MovieDetailsModal = lazy(() => import('../features/details/MovieDetailsModal'));

const DetailsModalContext = createContext(null);

export function DetailsModalProvider({ children }) {
  const [target, setTarget] = useState(null); // { id, type: 'movie' | 'tv' }

  const openDetails = useCallback(({ id, type = 'movie' }) => {
    if (!id) return;
    setTarget({
      id: String(id),
      type: type === 'tv' ? 'tv' : 'movie',
    });
  }, []);

  const closeDetails = useCallback(() => {
    setTarget(null);
  }, []);

  return (
    <DetailsModalContext.Provider value={{ target, openDetails, closeDetails }}>
      {children}
      {target && (
        <Suspense fallback={null}>
          <MovieDetailsModal
            key={`${target.type}-${target.id}`}
            id={target.id}
            type={target.type}
            onClose={closeDetails}
            onSelectRelated={(nextId, nextType) => openDetails({ id: nextId, type: nextType })}
          />
        </Suspense>
      )}
    </DetailsModalContext.Provider>
  );
}

DetailsModalProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

export function useDetailsModal() {
  const ctx = useContext(DetailsModalContext);
  if (!ctx) {
    throw new Error('useDetailsModal must be used within DetailsModalProvider');
  }
  return ctx;
}
