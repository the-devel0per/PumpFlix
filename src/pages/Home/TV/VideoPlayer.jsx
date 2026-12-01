import { memo } from 'react';
import PropTypes from 'prop-types';
import { useNavigate } from 'react-router-dom';
import CineLitePlayer from '../../../features/player/CineLitePlayer';

const VideoPlayer = ({
  tvId,
  season = 1,
  episode = 1,
  title,
  metadata,
  startTime,
  reset,
  onBack,
  onEpisodeChanged,
}) => {
  const navigate = useNavigate();

  if (!tvId) return null;

  return (
    <CineLitePlayer
      contentId={tvId}
      contentType="tv"
      season={Number(season)}
      episode={Number(episode)}
      title={title}
      metadata={metadata}
      startTime={startTime}
      reset={reset}
      onBack={onBack || (() => navigate(-1))}
      onEpisodeChanged={onEpisodeChanged}
    />
  );
};

VideoPlayer.propTypes = {
  tvId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  season: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  episode: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  title: PropTypes.string,
  metadata: PropTypes.object,
  startTime: PropTypes.number,
  reset: PropTypes.bool,
  onBack: PropTypes.func,
  onEpisodeChanged: PropTypes.func,
};

export default memo(VideoPlayer);
