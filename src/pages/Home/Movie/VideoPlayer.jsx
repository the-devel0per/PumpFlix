import { memo } from 'react';
import PropTypes from 'prop-types';
import { useNavigate } from 'react-router-dom';
import CineLitePlayer from '../../../features/player/CineLitePlayer';

const VideoPlayer = ({ movieId, title, metadata, startTime, reset, onBack }) => {
  const navigate = useNavigate();

  if (!movieId) return null;

  return (
    <CineLitePlayer
      contentId={movieId}
      contentType="movie"
      title={title}
      metadata={metadata}
      startTime={startTime}
      reset={reset}
      onBack={onBack || (() => navigate(-1))}
    />
  );
};

VideoPlayer.propTypes = {
  movieId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  title: PropTypes.string,
  metadata: PropTypes.object,
  startTime: PropTypes.number,
  reset: PropTypes.bool,
  onBack: PropTypes.func,
};

export default memo(VideoPlayer);
