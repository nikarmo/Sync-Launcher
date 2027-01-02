import React, { useEffect, useState } from 'react';
import { useLauncher } from '../context/LauncherContext';
import { useQueueCovers } from '../hooks/useQueueCovers';
import { coverKey, largeCover, loadCoverCache } from '../lib/coverLookup';
import { PolishRadioLogo } from './PolishRadioLogo';

const SEARCH_MS = 5000;
const HINT_MS = 2000;

/** Logo of the station on the air; a tap shows the cover of its song, another one the logo again. */
export const RadioArt: React.FC<{ className: string; style: React.CSSProperties }> = ({ className, style }) => {
  const { activeNetRadioStation, netRadioNowPlaying, settings, updateSettings, t } = useLauncher();
  const [brokenUrl, setBrokenUrl] = useState('');
  const [loadedUrl, setLoadedUrl] = useState('');
  const [hint, setHint] = useState<'searching' | 'none' | null>(null);

  const isOn = settings.radioShowsCover;
  const title = netRadioNowPlaying?.title ?? '';
  const artist = netRadioNowPlaying?.artist ?? '';
  const ownCover = netRadioNowPlaying?.coverUrl;
  const song = { title, artist, artworkUrl: ownCover && ownCover !== brokenUrl ? ownCover : '' };
  const findCover = useQueueCovers(isOn ? [song] : []);
  const found = song.artworkUrl || largeCover(findCover(song));
  const url = isOn && found !== brokenUrl ? found : '';
  const isCover = url !== '' && url === loadedUrl;

  const isMissing =
    hint !== null && !url && (!artist || loadCoverCache()[coverKey({ title, artist })] === '');

  useEffect(() => {
    if (hint === null) return;
    if (isCover) return setHint(null);
    if (hint === 'searching' && isMissing) return setHint('none');
    const timer = window.setTimeout(
      () => setHint(hint === 'searching' ? 'none' : null),
      hint === 'searching' ? SEARCH_MS : HINT_MS
    );
    return () => window.clearTimeout(timer);
  }, [hint, isCover, isMissing]);

  const handleClick = () => {
    // By what is on the screen: a logo may be there only because this song has no cover
    updateSettings({ radioShowsCover: !isCover });
    setHint(isCover ? null : 'searching');
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={isCover ? t.audio.showStationLogo : t.audio.showSongCover}
      className={`relative [container-type:size] ${className}`}
      style={style}
    >
      <PolishRadioLogo stationId={activeNetRadioStation.id} station={activeNetRadioStation} className="w-full h-full" />
      {url && (
        <img
          key={url}
          src={url}
          alt=""
          referrerPolicy="no-referrer"
          onLoad={() => setLoadedUrl(url)}
          onError={() => setBrokenUrl(url)}
          className={`absolute inset-0 w-full h-full object-cover ${isCover ? '' : 'opacity-0'}`}
        />
      )}
      {hint && !isCover && (
        <span
          role="status"
          className="absolute inset-x-0 bottom-0 py-0.5 text-[clamp(0.6rem,12cqw,0.85rem)] leading-tight font-semibold text-center text-white bg-black/70"
        >
          {hint === 'searching' ? t.audio.searchingCover : t.audio.noCover}
        </span>
      )}
    </button>
  );
};
