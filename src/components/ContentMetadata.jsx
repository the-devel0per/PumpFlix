import PropTypes from 'prop-types';
import { FaStar } from 'react-icons/fa';

export default function ContentMetadata({ title, rating, year, mediaType, extra }) {
  const ratingStr = rating && Number(rating) > 0 ? Number(rating).toFixed(1) : null;
  const typeLabel = mediaType === 'tv' ? 'Series' : 'Film';

  return (
    <div className="pt-2.5 px-0.5">
      <h3 className="text-[#F5F5F5] text-sm font-semibold leading-snug line-clamp-1">
        {title}
      </h3>
      <div className="flex items-center gap-1.5 mt-1 text-xs text-[#969696]">
        {ratingStr && (
          <>
            <span className="inline-flex items-center gap-1 text-[#F5F5F5]/90 font-medium">
              <FaStar className="text-[#5FCB87] text-[10px]" />
              {ratingStr}
            </span>
            <span className="text-white/20">/</span>
          </>
        )}
        {year && (
          <>
            <span>{year}</span>
            <span className="text-white/20">/</span>
          </>
        )}
        <span>{extra || typeLabel}</span>
      </div>
    </div>
  );
}

ContentMetadata.propTypes = {
  title: PropTypes.string.isRequired,
  rating: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  year: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  mediaType: PropTypes.string,
  extra: PropTypes.string,
};
