import { memo, useRef, useState, useCallback, useEffect } from 'react';
import PropTypes from 'prop-types';

const POSTER_BASE = 'https://image.tmdb.org/t/p/w342';

function PosterCard({ item, onClick }) {
  const cardRef = useRef(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [canHover, setCanHover] = useState(false);

  useEffect(() => {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setCanHover(finePointer && !reduced);
  }, []);

  const handleMouseMove = useCallback((e) => {
    if (!canHover || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;  // 0 to 1
    const y = (e.clientY - rect.top) / rect.height; // 0 to 1
    const maxDeg = 6;
    const ry = (x - 0.5) * (maxDeg * 2);
    const rx = (0.5 - y) * (maxDeg * 2);
    setTilt({ rx, ry });
  }, [canHover]);

  const handleMouseLeave = useCallback(() => {
    setTilt({ rx: 0, ry: 0 });
  }, []);

  const title = item.title || item.name || 'Untitled';
  const poster = item.poster_path
    ? item.poster_path.startsWith('http')
      ? item.poster_path
      : `${POSTER_BASE}${item.poster_path}`
    : '/placeholder.svg';

  return (
    <div
      ref={cardRef}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.();
        }
      }}
      style={{
        transform: `perspective(800px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transition: tilt.rx === 0 && tilt.ry === 0 ? 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)' : 'transform 80ms linear',
      }}
      className="relative z-10 w-[145px] sm:w-[165px] aspect-[2/3] rounded-xl overflow-hidden bg-[#1C1E26] border border-white/[0.08] hover:border-[#5FCB87]/40 cursor-pointer focus:outline-none will-change-transform"
    >
      <img
        src={poster}
        alt={title}
        loading="lazy"
        decoding="async"
        className="w-full h-full object-cover"
      />
    </div>
  );
}

PosterCard.propTypes = {
  item: PropTypes.object.isRequired,
  onClick: PropTypes.func,
};

export default memo(PosterCard);
