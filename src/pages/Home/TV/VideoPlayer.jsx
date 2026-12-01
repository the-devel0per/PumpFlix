import { memo, useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import { FaServer, FaShieldAlt } from 'react-icons/fa';

const SOURCES = [
  { name: 'Server 1 (VidNest)', url: (id, s, e) => `https://vidnest.fun/tv/${id}/${s}/${e}` },
  { name: 'Server 2 (VidLink)', url: (id, s, e) => `https://vidlink.pro/tv/${id}/${s}/${e}?primaryColor=55f992&secondaryColor=2bd6e7&iconColor=55f992&poster=true&title=true&nextbutton=false&player=jw&autoplay=false` },
  { name: 'Server 3 (VidSrc RU)', url: (id, s, e) => `https://vidsrc-embed.ru/embed/tv/${id}/${s}/${e}` },
  { name: 'Server 4 (Super)', url: (id, s, e) => `https://multiembed.mov/?video_id=${id}&tmdb=1&s=${s}&e=${e}` },
];

const VideoPlayer = ({ tvId, season = 1, episode = 1 }) => {
    const [shouldRender, setShouldRender] = useState(false);
    const [sourceIdx, setSourceIdx] = useState(0);
    const [adShield, setAdShield] = useState(true);

    useEffect(() => {
        setShouldRender(false);
        const timer = setTimeout(() => setShouldRender(true), 150);
        return () => clearTimeout(timer);
    }, [tvId, season, episode, sourceIdx, adShield]);

    if (!tvId) return null;

    const iframeSrc = SOURCES[sourceIdx].url(tvId, season, episode);
    
    return (
        <div className="w-full flex flex-col gap-3">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex flex-wrap items-center gap-2">
                    <FaServer className="text-gray-400 text-sm mr-1" />
                    <span className="text-sm text-gray-400 font-medium mr-2">Source:</span>
                    {SOURCES.map((src, idx) => (
                        <button
                            key={idx}
                            onClick={() => setSourceIdx(idx)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                sourceIdx === idx 
                                    ? 'bg-[#55f992] text-black shadow-md shadow-[#55f992]/25' 
                                    : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'
                            }`}
                        >
                            {src.name}
                        </button>
                    ))}
                </div>

                <button
                    type="button"
                    onClick={() => setAdShield(prev => !prev)}
                    title={adShield ? 'Popup & redirect blocker active (click to disable if a server fails to load)' : 'Popup blocker disabled (click to enable)'}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                        adShield
                            ? 'bg-[#55f992]/15 border-[#55f992]/40 text-[#55f992] shadow-sm shadow-[#55f992]/20'
                            : 'bg-white/5 border-white/10 text-gray-400 hover:text-white hover:border-white/20'
                    }`}
                >
                    <FaShieldAlt className="text-xs" />
                    <span>Ad-Shield {adShield ? 'ON' : 'OFF'}</span>
                </button>
            </div>

            {/* Player */}
            <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden ring-1 ring-white/10 shadow-[0_0_40px_rgba(0,0,0,0.5)]">
                {shouldRender && (
                    <iframe
                        key={`${iframeSrc}-${adShield}`}
                        src={iframeSrc}
                        sandbox={adShield ? 'allow-scripts allow-same-origin allow-forms allow-presentation' : undefined}
                        title={`TV Show: ${tvId} - S${season}E${episode}`}
                        className="absolute inset-0 w-full h-full border-0"
                        allow="fullscreen *; picture-in-picture *; autoplay *; encrypted-media *; screen-wake-lock *;"
                        allowFullScreen
                        webkitallowfullscreen="true"
                        mozallowfullscreen="true"
                        referrerPolicy="origin"
                    />
                )}
            </div>
        </div>
    );
}

VideoPlayer.propTypes = {
    tvId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    season: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    episode: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
};

export default memo(VideoPlayer);
