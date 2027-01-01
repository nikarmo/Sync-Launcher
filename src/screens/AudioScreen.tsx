import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AudioLines,
  Bluetooth,
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CirclePlay,
  Disc3,
  ExternalLink,
  Globe,
  Hash,
  ListMusic,
  Loader2,
  Music2,
  Pause,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Repeat,
  Search,
  ShieldCheck,
  Shuffle,
  SkipBack,
  SkipForward,
  Sliders,
  Trash2,
  Usb,
  X,
  Youtube,
} from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { useQueueCovers } from '../hooks/useQueueCovers';
import type { NativeMediaQueueItem } from '../utils/androidBridge';
import { isYoutube } from '../data/appCatalog';
import { CoverArt } from '../components/CoverArt';
import { TrackElapsed, TrackProgressBar } from '../components/PlaybackProgress';
import { AudioSource, InternetRadioCategory, InternetRadioStation } from '../types/launcher';
import {
  My20NextIcon,
  My20PauseIcon,
  My20PlayIcon,
  My20PrevIcon,
  ProjectionSourceIcon,
  tabIcon,
} from '../components/SyncIcons';
import { PolishRadioLogo } from '../components/PolishRadioLogo';
import { searchRadioBrowserStations } from '../services/radioBrowser';

function formatSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

const NO_QUEUE: NativeMediaQueueItem[] = [];

export const AudioScreen: React.FC = () => {
  const {
    audioSource,
    setAudioSource,
    isPlaying,
    togglePlay,
    tracks,
    currentTrackIndex,
    currentTrack,
    nextTrackOrStation,
    prevTrackOrStation,
    selectTrack,
    fmFreq,
    amFreq,
    tuneFm,
    tuneAm,
    presets,
    saveCurrentToPreset,
    stationInfo,
    netRadioStations,
    activeNetRadioStation,
    activeNetRadioStream,
    netRadioPreferredStreams,
    netRadioPresetIds,
    netRadioStatus,
    netRadioNowPlaying,
    getNetRadioStationById,
    tuneNetRadio,
    addCustomNetRadioStation,
    removeCustomNetRadioStation,
    selectNetRadioStream,
    saveCurrentNetRadioPreset,
    shuffle,
    setShuffle,
    repeat,
    setRepeat,
    sound,
    updateSound,
    isAndroidApk,
    nativeMedia,
    nativeMediaHistory,
    skipNativeQueueItem,
    openActiveMediaApp,
    openAndroidMediaAccessSettings,
    openNativeDspEq,
    availableAudioSources,
    nothingPlaying,
    nativeDspPackage,
    getAppIconUrl,
    settings,
    t,
  } = useLauncher();
  const queueCover = useQueueCovers(nativeMedia?.active ? nativeMedia.queue : NO_QUEUE);

  const allSources: Array<{ id: AudioSource; label: string; Icon: React.FC<{ className?: string }> }> = [
    { id: 'fm', label: isAndroidApk ? 'Radio FM' : 'FM', Icon: Radio },
    { id: 'am', label: 'AM', Icon: Radio },
    { id: 'netradio', label: t.audio.netRadioSource, Icon: Globe },
    { id: 'media', label: t.audio.nowPlayingSource, Icon: Disc3 },
    { id: 'spotify', label: 'Spotify', Icon: Music2 },
    { id: 'youtube', label: 'YouTube', Icon: Youtube },
    { id: 'ytmusic', label: 'YT Music', Icon: CirclePlay },
    { id: 'projection', label: t.dock[tabIcon('projection', settings.projectionKind)], Icon: ProjectionSourceIcon },
    { id: 'bluetooth', label: 'Bluetooth', Icon: Bluetooth },
    { id: 'usb', label: 'USB', Icon: Usb },
  ];
  const sources = allSources.filter(
    (s) => availableAudioSources.includes(s.id) && settings.enabledAudioSources[s.id] !== false
  );

  /** The "now playing" source wears the icon of the app that plays */
  const playingAppIcon = nativeMedia?.playingPackage ? getAppIconUrl(nativeMedia.playingPackage) : null;
  const sourceName = allSources.find((s) => s.id === audioSource)?.label ?? '';
  const hasOwnApp = ['spotify', 'youtube', 'ytmusic', 'projection'].includes(audioSource);
  // Known for these, so there is no point in explaining it every time
  const explainsNoQueue = audioSource !== 'projection' && !isYoutube(nativeMedia?.packageName ?? '');

  const isMy20Skin = settings.skin.startsWith('sync34-my20');
  const [storeMode, setStoreMode] = useState<boolean>(false);
  const [directTuneOpen, setDirectTuneOpen] = useState<boolean>(false);
  const [directInput, setDirectInput] = useState<string>('');
  const [soundDrawerOpen, setSoundDrawerOpen] = useState<boolean>(false);
  const [netDirectoryOpen, setNetDirectoryOpen] = useState<boolean>(false);
  const [netDirTab, setNetDirTab] = useState<'catalog' | 'online' | 'custom'>('catalog');
  const [streamModalOpen, setStreamModalOpen] = useState<boolean>(false);
  const [netCategory, setNetCategory] = useState<'all' | InternetRadioCategory>('all');
  const [netSearch, setNetSearch] = useState<string>('');

  // Radio Browser live online search state
  const [onlineQuery, setOnlineQuery] = useState<string>('');
  const [onlineResults, setOnlineResults] = useState<InternetRadioStation[]>([]);
  const [onlineLoading, setOnlineLoading] = useState<boolean>(false);
  const [onlineSearched, setOnlineSearched] = useState<boolean>(false);

  // Manual custom stream URL form state
  const [customName, setCustomName] = useState<string>('');
  const [customUrl, setCustomUrl] = useState<string>('');
  const [customGenre, setCustomGenre] = useState<string>('');
  const [customLogo, setCustomLogo] = useState<string>('');
  const [customError, setCustomError] = useState<string | null>(null);

  // Horizontal touch/pointer swipe on the hero stage to switch station/track
  const heroSwipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const netHeroRef = useRef<HTMLDivElement | null>(null);
  const [netLogoPx, setNetLogoPx] = useState<number>(128);
  const mediaHeroRef = useRef<HTMLDivElement | null>(null);
  const [mediaArtPx, setMediaArtPx] = useState<number>(140);
  /** Height for the title and the lines around it, in rem, as the text grows with the interface scale */
  const [mediaTextRem, setMediaTextRem] = useState<number>(9);
  // YouTube gives its own name as the album
  const showsAlbum =
    Boolean(currentTrack.album) && currentTrack.album !== nativeMedia?.appName && mediaTextRem >= 6.45;

  // A long list may hide the source in use below its edge
  const activeSourceRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    activeSourceRef.current?.scrollIntoView({ block: 'nearest' });
  }, [audioSource]);

  const isRadio = audioSource === 'fm' || audioSource === 'am';
  const isNetRadio = audioSource === 'netradio';

  // Keep Net Radio logo and Media album art strictly proportional to available stage space.
  // Measured before the first paint, or they would jump to their size after it
  useLayoutEffect(() => {
    const updateNetLogo = () => {
      const el = netHeroRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width < 120 || rect.height < 40) return;
      const byHeight = Math.floor(rect.height);
      const byWidth = Math.floor(rect.width * 0.28);
      const next = Math.max(72, Math.min(168, byHeight, byWidth));
      setNetLogoPx(next);
    };

    const updateMediaArt = () => {
      const el = mediaHeroRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width < 120 || rect.height < 40) return;
      // The full height, so that the cover keeps the same distance to the frame on every side
      const byHeight = Math.floor(rect.height);
      const byWidth = Math.floor(rect.width * 0.42);
      const next = Math.max(72, Math.min(192, byHeight, byWidth));
      setMediaArtPx(next);
      const remPx = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      setMediaTextRem(Math.floor((rect.height / remPx) * 10) / 10);
    };

    updateNetLogo();
    updateMediaArt();

    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      updateNetLogo();
      updateMediaArt();
    });
    if (netHeroRef.current) ro.observe(netHeroRef.current);
    if (mediaHeroRef.current) ro.observe(mediaHeroRef.current);
    return () => ro.disconnect();
  }, [audioSource, isNetRadio, netDirectoryOpen, soundDrawerOpen, settings.uiScale]);
  const handleHeroPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    heroSwipeStartRef.current = { x: e.clientX, y: e.clientY };
  };
  const handleHeroPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = heroSwipeStartRef.current;
    heroSwipeStartRef.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      if (dx < 0) nextTrackOrStation();
      else prevTrackOrStation();
    }
  };

  const handleOnlineSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const q = onlineQuery.trim();
    if (!q) return;
    setOnlineLoading(true);
    setOnlineSearched(true);
    try {
      const results = await searchRadioBrowserStations(q, 24);
      setOnlineResults(results);
    } finally {
      setOnlineLoading(false);
    }
  };

  const handleCustomStationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = customName.trim();
    const trimmedUrl = customUrl.trim();
    if (!trimmedName || !/^https?:\/\/.+/i.test(trimmedUrl)) {
      setCustomError(t.audio.netRadioCustomUrlError);
      return;
    }
    const cleanLogo = customLogo.trim();
    const validLogo = /^https?:\/\/.+/i.test(cleanLogo) ? cleanLogo : '';
    const genreLabel = customGenre.trim() || 'Radio online';
    const codec = trimmedUrl.toLowerCase().includes('aac')
      ? 'AAC'
      : trimmedUrl.toLowerCase().includes('ogg')
        ? 'OGG'
        : 'MP3';
    const id = `custom-url-${Date.now().toString(36)}`;
    const newStation: InternetRadioStation = {
      id,
      name: trimmedName,
      shortName: trimmedName.length > 14 ? `${trimmedName.slice(0, 13)}…` : trimmedName,
      tagline: genreLabel,
      genre: genreLabel,
      city: 'Online',
      category: 'pop',
      logoUrl: validLogo,
      streams: [
        {
          id: `${id}-main`,
          label: `128 kbps ${codec}`,
          codec,
          bitrateKbps: 128,
          url: trimmedUrl,
        },
      ],
      metadataApi: { provider: 'icy' },
      accentColor: '#105dab',
      isCustom: true,
    };
    addCustomNetRadioStation(newStation, true);
    setCustomName('');
    setCustomUrl('');
    setCustomGenre('');
    setCustomLogo('');
    setCustomError(null);
    setNetDirTab('catalog');
    setNetDirectoryOpen(false);
  };

  const bandPresets = presets.filter((p) => p.band === (audioSource === 'am' ? 'am' : 'fm'));

  const sortedActiveStreams = useMemo(
    () => [...activeNetRadioStation.streams].sort((a, b) => b.bitrateKbps - a.bitrateKbps),
    [activeNetRadioStation]
  );
  const bestStreamForActive = sortedActiveStreams[0] ?? activeNetRadioStream;
  const hasMultipleStreams = sortedActiveStreams.length > 1;
  const preferredStreamId = netRadioPreferredStreams[activeNetRadioStation.id] ?? null;
  const nowPlayingLine = netRadioNowPlaying
    ? netRadioNowPlaying.artist
      ? `${netRadioNowPlaying.artist} – ${netRadioNowPlaying.title}`
      : netRadioNowPlaying.title
    : null;

  const filteredNetStations = useMemo(() => {
    const q = netSearch.trim().toLowerCase();
    return netRadioStations.filter((st) => {
      if (netCategory !== 'all' && st.category !== netCategory) return false;
      if (!q) return true;
      return (
        st.name.toLowerCase().includes(q) ||
        st.genre.toLowerCase().includes(q) ||
        st.city.toLowerCase().includes(q) ||
        st.tagline.toLowerCase().includes(q)
      );
    });
  }, [netRadioStations, netCategory, netSearch]);

  const handleDirectTuneSubmit = () => {
    const val = parseFloat(directInput);
    if (!Number.isNaN(val)) {
      if (audioSource === 'fm') tuneFm(val);
      else tuneAm(val);
    }
    setDirectInput('');
    setDirectTuneOpen(false);
  };

  return (
    <div className="h-full w-full p-1.5 flex flex-col sm:flex-row gap-1.5 overflow-hidden">
      {/* Left Column: Sync 3 Audio Source Rail */}
      <aside
        aria-label="Audio sources"
        className="sync-panel sync-my20-list sm:w-[clamp(8.75rem,14.5vw,9.25rem)] shrink-0 rounded-xl p-1.5 flex sm:flex-col gap-1.5 low:gap-1 half:gap-1 overflow-x-auto sm:overflow-y-auto overscroll-contain"
      >
        <div className="contents sm:flex sm:flex-col sm:flex-auto sm:min-h-0 gap-1.5 low:gap-1 overflow-y-auto overscroll-contain">
          {sources.map(({ id, label, Icon }) => {
            const active = audioSource === id;
            return (
              <button
                key={id}
                aria-label={label}
                ref={active ? activeSourceRef : undefined}
                type="button"
                onClick={() => {
                  setAudioSource(id);
                  setSoundDrawerOpen(false);
                  setStoreMode(false);
                  if (id !== 'netradio') {
                    setNetDirectoryOpen(false);
                    setStreamModalOpen(false);
                  }
                }}
                // With many sources they get lower instead of pushing the sound buttons out
                className="sync-press flex items-center justify-center sm:justify-start gap-2 px-2.5 min-h-[clamp(38px,2.45rem,46px)] sm:min-h-[30px] sm:basis-[clamp(38px,2.45rem,46px)] low:basis-[34px] rounded-lg border text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 sm:shrink min-w-0 half:flex-1 half:basis-0 half:low:basis-0 half:min-w-[30px] half:min-h-[42px] half:justify-center half:px-1"
                style={{
                  backgroundColor: active ? 'var(--sync-accent)' : 'var(--sync-surface-subtle)',
                  borderColor: active ? 'var(--sync-accent)' : 'var(--sync-border)',
                  color: active ? 'var(--sync-accent-ink)' : 'var(--sync-ink)',
                }}
              >
                {id === 'media' && playingAppIcon ? (
                  <img src={playingAppIcon} alt="" className="w-4 h-4 half:w-5 half:h-5 shrink-0 object-contain" />
                ) : (
                  <Icon className="w-4 h-4 half:w-5 half:h-5 shrink-0" />
                )}
                <span className="truncate half:hidden">{label}</span>
              </button>
            );
          })}
        </div>

        <div
          className="sync-my20-foot half:contents sm:mt-auto sm:pt-1.5 low:pt-1 sm:border-t flex sm:flex-col low:flex-row gap-1.5 low:gap-1 shrink-0"
          style={{ borderColor: 'var(--sync-border)' }}
        >
          <button
            type="button"
            onClick={() => {
              const launched = openNativeDspEq();
              if (!launched) {
                setSoundDrawerOpen(true);
              }
            }}
            title={nativeDspPackage ? `${t.audio.dspOpenTitle} (${nativeDspPackage})` : t.audio.dspOpenTitle}
            className="sync-press w-full low:w-0 low:flex-1 low:shrink flex items-center justify-center sm:justify-start low:justify-center gap-2 px-2.5 min-h-[clamp(38px,2.45rem,46px)] low:min-h-[34px] rounded-lg border text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 min-w-0 half:flex-1 half:basis-0 half:low:basis-0 half:min-w-[30px] half:min-h-[42px] half:justify-center half:px-1"
            style={{
              backgroundColor: 'var(--sync-accent-soft)',
              borderColor: 'var(--sync-accent)',
              color: 'var(--sync-accent)',
            }}
          >
            <AudioLines className="w-4 h-4 half:w-5 half:h-5 shrink-0" />
            <span className="truncate low:hidden half:hidden">{t.audio.dspShortBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => setSoundDrawerOpen((s) => !s)}
            aria-label={t.audio.sound}
            className="sync-press w-full low:w-0 low:flex-1 low:shrink flex items-center justify-center sm:justify-start low:justify-center gap-2 px-2.5 min-h-[clamp(38px,2.45rem,46px)] low:min-h-[34px] rounded-lg border text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 min-w-0 half:flex-1 half:basis-0 half:low:basis-0 half:min-w-[30px] half:min-h-[42px] half:justify-center half:px-1"
            style={{
              backgroundColor: soundDrawerOpen ? 'var(--sync-accent)' : 'var(--sync-surface-subtle)',
              borderColor: soundDrawerOpen ? 'var(--sync-accent)' : 'var(--sync-border)',
              color: soundDrawerOpen ? 'var(--sync-on-color)' : 'var(--sync-ink)',
            }}
          >
            <Sliders className="w-4 h-4 half:w-5 half:h-5 shrink-0" />
            <span className="truncate low:hidden half:hidden">{t.audio.sound}</span>
          </button>
        </div>
      </aside>

      {/* Main Audio Content Panel */}
      <section className="sync-panel half:[container-type:size] flex-1 rounded-xl p-2.5 sm:p-3.5 low:p-2 flex flex-col justify-between min-w-0 min-h-0 overflow-y-auto overscroll-contain touch-pan-y">
        {soundDrawerOpen ? (
          <div className="min-h-full flex flex-col justify-between gap-3 low:gap-1.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="font-display text-lg font-bold" style={{ color: 'var(--sync-title, var(--sync-ink))' }}>
                {t.audio.soundSettings}
              </h2>
              <div className="flex items-center gap-2">
                {isAndroidApk && (
                  <button
                    type="button"
                    onClick={() => openNativeDspEq()}
                    className="sync-press flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold text-white whitespace-nowrap"
                    style={{ backgroundColor: 'var(--sync-accent)' }}
                  >
                    <AudioLines className="w-4 h-4 shrink-0" />
                    <span>{t.audio.dspOpenBtn}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSoundDrawerOpen(false)}
                  className="sync-press px-3.5 min-h-[40px] rounded-lg border text-sm font-semibold"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                    color: 'var(--sync-ink)',
                  }}
                >
                  {t.common.done}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 items-center">
              {/* Tone Controls */}
              <div className="flex flex-col gap-3 low:gap-1.5 min-w-0">
                {(
                  [
                    { key: 'treble', label: t.audio.treble },
                    { key: 'mid', label: t.audio.midrange },
                    { key: 'bass', label: t.audio.bass },
                  ] as const
                ).map(({ key, label }) => (
                  <div key={key} className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                    <span className="w-16 sm:w-20 shrink-0 text-xs sm:text-sm font-semibold truncate" style={{ color: 'var(--sync-ink)' }}>
                      {label}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateSound({ [key]: Math.max(-7, sound[key] - 1) })}
                      className="sync-press w-10 h-10 shrink-0 rounded-lg border font-bold text-lg"
                      style={{
                        backgroundColor: 'var(--sync-surface-subtle)',
                        borderColor: 'var(--sync-border)',
                        color: 'var(--sync-ink)',
                      }}
                    >
                      −
                    </button>
                    <input
                      type="range"
                      min={-7}
                      max={7}
                      value={sound[key]}
                      onChange={(e) => updateSound({ [key]: Number(e.target.value) })}
                      aria-label={label}
                      className="flex-1 min-w-0 accent-[#105dab]"
                    />
                    <button
                      type="button"
                      onClick={() => updateSound({ [key]: Math.min(7, sound[key] + 1) })}
                      className="sync-press w-10 h-10 shrink-0 rounded-lg border font-bold text-lg"
                      style={{
                        backgroundColor: 'var(--sync-surface-subtle)',
                        borderColor: 'var(--sync-border)',
                        color: 'var(--sync-ink)',
                      }}
                    >
                      +
                    </button>
                    <span
                      className="w-8 shrink-0 text-right font-mono-tabular text-sm font-semibold"
                      style={{ color: 'var(--sync-accent)' }}
                    >
                      {sound[key] > 0 ? `+${sound[key]}` : sound[key]}
                    </span>
                  </div>
                ))}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <span className="text-xs sm:text-sm font-semibold" style={{ color: 'var(--sync-ink)' }}>
                    {t.audio.occupancyMode}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {(['all', 'driver'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => updateSound({ occupancy: mode })}
                        className="sync-press px-3 min-h-[40px] rounded-lg border text-xs font-semibold whitespace-nowrap"
                        style={{
                          backgroundColor:
                            sound.occupancy === mode
                              ? 'var(--sync-accent)'
                              : 'var(--sync-surface-subtle)',
                          borderColor:
                            sound.occupancy === mode ? 'var(--sync-accent)' : 'var(--sync-border)',
                          color: sound.occupancy === mode ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                        }}
                      >
                        {mode === 'all' ? t.audio.allSeats : t.audio.driverFocus}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Cabin Balance / Fade Target Pad */}
              <div className="flex flex-col items-center gap-2 low:gap-1 min-w-0">
                <span className="text-xs font-semibold" style={{ color: 'var(--sync-ink)' }}>
                  {t.audio.balanceFade}
                </span>
                <div
                  className="relative w-32 h-32 sm:w-36 sm:h-36 low:scale-50 low:-my-9 rounded-2xl border flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border-strong)',
                  }}
                >
                  <div
                    className="absolute inset-x-4 top-1/2 h-px"
                    style={{ backgroundColor: 'var(--sync-border)' }}
                  />
                  <div
                    className="absolute inset-y-4 left-1/2 w-px"
                    style={{ backgroundColor: 'var(--sync-border)' }}
                  />
                  <span className="absolute top-1.5 text-xs font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
                    {t.audio.front}
                  </span>
                  <span className="absolute bottom-1.5 text-xs font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
                    {t.audio.rear}
                  </span>
                  <span className="absolute left-2 text-xs font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
                    L
                  </span>
                  <span className="absolute right-2 text-xs font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
                    P
                  </span>

                  {/* Crosshair Indicator */}
                  <div
                    className="w-6 h-6 rounded-full border-2 border-white shadow-md transition-transform"
                    style={{
                      backgroundColor: 'var(--sync-accent)',
                      transform: `translate(${sound.balance * 8}px, ${-sound.fade * 8}px)`,
                    }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateSound({ balance: Math.max(-7, sound.balance - 1) })}
                    className="sync-press px-3 min-h-[40px] rounded-lg border text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--sync-surface-subtle)',
                      borderColor: 'var(--sync-border)',
                      color: 'var(--sync-ink)',
                    }}
                  >
                    {t.audio.left}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSound({ fade: Math.min(7, sound.fade + 1) })}
                    className="sync-press px-3 min-h-[40px] rounded-lg border text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--sync-surface-subtle)',
                      borderColor: 'var(--sync-border)',
                      color: 'var(--sync-ink)',
                    }}
                  >
                    {t.audio.front}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSound({ balance: 0, fade: 0 })}
                    className="sync-press px-3 min-h-[40px] rounded-lg border text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--sync-accent-soft)',
                      borderColor: 'var(--sync-accent)',
                      color: 'var(--sync-accent)',
                    }}
                  >
                    {t.audio.center}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSound({ fade: Math.max(-7, sound.fade - 1) })}
                    className="sync-press px-3 min-h-[40px] rounded-lg border text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--sync-surface-subtle)',
                      borderColor: 'var(--sync-border)',
                      color: 'var(--sync-ink)',
                    }}
                  >
                    {t.audio.rear}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSound({ balance: Math.min(7, sound.balance + 1) })}
                    className="sync-press px-3 min-h-[40px] rounded-lg border text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--sync-surface-subtle)',
                      borderColor: 'var(--sync-border)',
                      color: 'var(--sync-ink)',
                    }}
                  >
                    {t.audio.right}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : isRadio ? (
          /* RADIO TUNER VIEW (FM / AM) */
          <div className="min-h-full flex flex-col justify-between gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold truncate" style={{ color: 'var(--sync-ink-muted)' }}>
                  {audioSource === 'fm' ? t.audio.fmStereo : t.audio.amClear}
                </div>
                <div className="flex items-baseline gap-2.5 mt-1">
                  <span
                    className="font-display text-[clamp(2rem,4.4vw,3.125rem)] leading-none font-bold tabular-nums tracking-tight"
                    style={{ color: 'var(--sync-ink)' }}
                  >
                    {audioSource === 'fm' ? fmFreq.toFixed(1) : amFreq}
                  </span>
                  <span className="text-sm sm:text-base font-bold" style={{ color: 'var(--sync-accent)' }}>
                    {audioSource === 'fm' ? 'MHz' : 'kHz'}
                  </span>
                </div>
                <div className="text-sm sm:text-base font-semibold mt-0.5 truncate" style={{ color: 'var(--sync-ink)' }}>
                  {stationInfo.callsign} ·{' '}
                  <span style={{ color: 'var(--sync-ink-muted)' }}>{stationInfo.genre}</span>
                </div>
                <div className="text-xs sm:text-sm truncate" style={{ color: 'var(--sync-ink-muted)' }}>
                  {stationInfo.song}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setDirectTuneOpen(true)}
                  className="sync-press flex items-center gap-1.5 px-3 min-h-[clamp(38px,2.5rem,44px)] rounded-lg border text-xs sm:text-sm font-semibold whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                    color: 'var(--sync-ink)',
                  }}
                >
                  <Hash className="w-4 h-4 shrink-0" style={{ color: 'var(--sync-accent)' }} />
                  <span>{t.audio.directTune}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStoreMode((s) => !s)}
                  className="sync-press flex items-center gap-1.5 px-3 min-h-[clamp(38px,2.5rem,44px)] rounded-lg border text-xs sm:text-sm font-semibold whitespace-nowrap"
                  style={{
                    backgroundColor: storeMode ? 'var(--sync-accent)' : 'var(--sync-surface-subtle)',
                    borderColor: storeMode ? 'var(--sync-accent)' : 'var(--sync-border)',
                    color: storeMode ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                  }}
                >
                  <BookmarkPlus className="w-4 h-4 shrink-0" />
                  <span>{storeMode ? t.audio.tapPresetToSave : t.audio.savePreset}</span>
                </button>
              </div>
            </div>

            {/* Frequency Tuning Controls */}
            <div className="sync-my20-joined grid grid-cols-4 gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={prevTrackOrStation}
                className="sync-press flex items-center justify-center gap-1 px-1.5 min-h-[clamp(40px,2.6rem,46px)] rounded-lg border text-xs sm:text-sm font-semibold min-w-0"
                style={{
                  backgroundColor: 'var(--sync-surface-subtle)',
                  borderColor: 'var(--sync-border)',
                  color: 'var(--sync-ink)',
                }}
              >
                <SkipBack className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.audio.seek}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  audioSource === 'fm' ? tuneFm(fmFreq - 0.2) : tuneAm(amFreq - 10)
                }
                className="sync-press flex items-center justify-center gap-1 px-1.5 min-h-[clamp(40px,2.6rem,46px)] rounded-lg border text-xs sm:text-sm font-semibold min-w-0"
                style={{
                  backgroundColor: 'var(--sync-surface-subtle)',
                  borderColor: 'var(--sync-border)',
                  color: 'var(--sync-ink)',
                }}
              >
                <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                <span className="truncate">{t.audio.tuneMinus}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  audioSource === 'fm' ? tuneFm(fmFreq + 0.2) : tuneAm(amFreq + 10)
                }
                className="sync-press flex items-center justify-center gap-1 px-1.5 min-h-[clamp(40px,2.6rem,46px)] rounded-lg border text-xs sm:text-sm font-semibold min-w-0"
                style={{
                  backgroundColor: 'var(--sync-surface-subtle)',
                  borderColor: 'var(--sync-border)',
                  color: 'var(--sync-ink)',
                }}
              >
                <span className="truncate">{t.audio.tunePlus}</span>
                <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              </button>
              <button
                type="button"
                onClick={nextTrackOrStation}
                className="sync-press flex items-center justify-center gap-1 px-1.5 min-h-[clamp(40px,2.6rem,46px)] rounded-lg border text-xs sm:text-sm font-semibold min-w-0"
                style={{
                  backgroundColor: 'var(--sync-surface-subtle)',
                  borderColor: 'var(--sync-border)',
                  color: 'var(--sync-ink)',
                }}
              >
                <span className="truncate">{t.audio.seek}</span>
                <SkipForward className="w-4 h-4 shrink-0" />
              </button>
            </div>

            {/* Iconic 6-Slot Sync 3 Preset Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 sm:gap-2">
              {bandPresets.map((preset) => {
                const isTuned =
                  audioSource === 'fm'
                    ? Math.abs(preset.frequency - fmFreq) < 0.05
                    : preset.frequency === amFreq;
                return (
                  <button
                    key={`${preset.band}-${preset.slot}`}
                    type="button"
                    onClick={() => {
                      if (storeMode) {
                        saveCurrentToPreset(preset.slot);
                        setStoreMode(false);
                      } else if (audioSource === 'fm') {
                        tuneFm(preset.frequency);
                      } else {
                        tuneAm(preset.frequency);
                      }
                    }}
                    className="sync-press flex flex-col items-start justify-center px-2.5 sm:px-3 py-2 min-h-[clamp(52px,3.6rem,64px)] rounded-xl border text-left min-w-0 overflow-hidden"
                    style={{
                      backgroundColor: isTuned
                        ? 'var(--sync-accent)'
                        : 'var(--sync-surface-subtle)',
                      borderColor: storeMode
                        ? 'var(--sync-accent)'
                        : isTuned
                          ? 'var(--sync-accent)'
                          : 'var(--sync-border)',
                      color: isTuned ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                    }}
                  >
                    <div className="flex items-baseline justify-between gap-1 w-full">
                      <span className="font-display text-[clamp(1rem,1.4vw,1.25rem)] font-bold tabular-nums leading-tight">
                        {preset.band === 'fm' ? preset.frequency.toFixed(1) : preset.frequency}
                      </span>
                      <span className="text-xs font-semibold opacity-75 shrink-0">P{preset.slot}</span>
                    </div>
                    <span className="text-xs font-medium opacity-85 truncate max-w-full">
                      {storeMode ? t.audio.tapToOverwrite : `${preset.callsign} · ${preset.genre}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : isNetRadio ? (
          /* POLISH INTERNET RADIO VIEW (TUNER + PRESETS OR STATION DIRECTORY) */
          netDirectoryOpen ? (
            <div className="h-full flex flex-col gap-2.5 min-h-0">
              {/* Directory Header & Mode Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setNetDirectoryOpen(false)}
                  className="sync-press flex items-center gap-1.5 px-3 min-h-[2.625rem] rounded-lg border text-xs sm:text-sm font-semibold whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                    color: 'var(--sync-ink)',
                  }}
                >
                  <ChevronLeft className="w-4 h-4 shrink-0" />
                  <span>{t.audio.netRadioBackToTuner}</span>
                </button>

                <div
                  className="flex items-center p-0.5 rounded-lg border gap-0.5 shrink-0"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                  }}
                >
                  {(
                    [
                      { id: 'catalog' as const, label: t.audio.netRadioTabCatalog },
                      { id: 'online' as const, label: t.audio.netRadioTabOnline },
                      { id: 'custom' as const, label: t.audio.netRadioTabCustom },
                    ]
                  ).map((tab) => {
                    const active = netDirTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setNetDirTab(tab.id)}
                        className="sync-press px-2.5 min-h-[2.25rem] rounded-md text-xs font-bold whitespace-nowrap"
                        style={{
                          backgroundColor: active ? 'var(--sync-accent)' : 'transparent',
                          color: active ? 'var(--sync-on-color)' : 'var(--sync-ink-muted)',
                        }}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {netDirTab === 'catalog' ? (
                <>
                  {/* Category Filter Tabs + Local Search */}
                  <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                      {(
                        [
                          { id: 'all', label: t.audio.netRadioCatAll },
                          { id: 'pop', label: t.audio.netRadioCatPop },
                          { id: 'rock', label: t.audio.netRadioCatRock },
                          { id: 'talk', label: t.audio.netRadioCatTalk },
                          { id: 'chill', label: t.audio.netRadioCatChill },
                        ] as const
                      ).map((cat) => {
                        const active = netCategory === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setNetCategory(cat.id)}
                            className="sync-press px-3 min-h-[2.375rem] rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0"
                            style={{
                              backgroundColor: active
                                ? 'var(--sync-accent)'
                                : 'var(--sync-surface-subtle)',
                              borderColor: active ? 'var(--sync-accent)' : 'var(--sync-border)',
                              color: active ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                            }}
                          >
                            {cat.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="relative flex-1 min-w-[160px] max-w-xs">
                      <Search
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4"
                        style={{ color: 'var(--sync-ink-muted)' }}
                      />
                      <input
                        type="text"
                        value={netSearch}
                        onChange={(e) => setNetSearch(e.target.value)}
                        placeholder={t.audio.netRadioSearchPlaceholder}
                        className="w-full h-[2.375rem] pl-9 pr-8 rounded-lg border text-xs sm:text-sm outline-none"
                        style={{
                          backgroundColor: 'var(--sync-surface-subtle)',
                          borderColor: 'var(--sync-border)',
                          color: 'var(--sync-ink)',
                        }}
                      />
                      {netSearch && (
                        <button
                          type="button"
                          onClick={() => setNetSearch('')}
                          aria-label={t.common.close}
                          className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded"
                          style={{ color: 'var(--sync-ink-muted)' }}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Scrollable Polish & Custom Stations Grid */}
                  <div className="flex-1 min-h-0 overflow-y-auto">
                    {filteredNetStations.length === 0 ? (
                      <div
                        className="h-full flex items-center justify-center text-sm font-medium"
                        style={{ color: 'var(--sync-ink-muted)' }}
                      >
                        {t.audio.netRadioNoResults}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {filteredNetStations.map((st) => {
                          const isCurrent = st.id === activeNetRadioStation.id;
                          const bestStStream = [...st.streams].sort(
                            (a, b) => b.bitrateKbps - a.bitrateKbps
                          )[0];
                          return (
                            <div
                              key={st.id}
                              role="button"
                              tabIndex={0}
                              onClick={() => {
                                tuneNetRadio(st.id);
                                setNetDirectoryOpen(false);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  tuneNetRadio(st.id);
                                  setNetDirectoryOpen(false);
                                }
                              }}
                              className="sync-press cursor-pointer flex items-center gap-2.5 p-2 min-h-[4rem] rounded-xl border text-left min-w-0 overflow-hidden"
                              style={{
                                backgroundColor: isCurrent
                                  ? 'var(--sync-accent)'
                                  : 'var(--sync-surface-subtle)',
                                borderColor: isCurrent ? 'var(--sync-accent)' : 'var(--sync-border)',
                                color: isCurrent ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                              }}
                            >
                              <div
                                className="w-11 h-11 rounded-lg overflow-hidden border shrink-0 shadow-sm"
                                style={{
                                  borderColor: isCurrent
                                    ? 'rgba(255,255,255,0.35)'
                                    : 'var(--sync-border)',
                                }}
                              >
                                <PolishRadioLogo
                                  stationId={st.id}
                                  station={st}
                                  className="w-full h-full"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="font-display text-sm font-bold truncate leading-tight">
                                    {st.name}
                                  </span>
                                  {st.isCustom && (
                                    <span
                                      className="px-1.5 py-0.5 rounded text-xs font-bold uppercase shrink-0"
                                      style={{
                                        backgroundColor: isCurrent
                                          ? 'rgba(255,255,255,0.2)'
                                          : 'var(--sync-accent-soft)',
                                        color: isCurrent ? 'var(--sync-on-color)' : 'var(--sync-accent)',
                                      }}
                                    >
                                      {t.audio.netRadioCustomBadge}
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs opacity-80 truncate mt-0.5">
                                  {st.genre}
                                </div>
                                <div className="text-xs opacity-70 truncate tabular-nums">
                                  {st.city}
                                  {bestStStream
                                    ? ` · ${bestStStream.bitrateKbps} kbps ${bestStStream.codec}`
                                    : ''}
                                  {st.streams.length > 1 ? ` · ${st.streams.length}×` : ''}
                                </div>
                              </div>
                              {st.isCustom && (
                                <button
                                  type="button"
                                  aria-label={t.audio.netRadioRemoveCustom}
                                  title={t.audio.netRadioRemoveCustom}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    removeCustomNetRadioStation(st.id);
                                  }}
                                  className="sync-press w-8 h-8 rounded-lg flex items-center justify-center shrink-0 opacity-80 hover:opacity-100"
                                  style={{
                                    backgroundColor: isCurrent
                                      ? 'rgba(0,0,0,0.22)'
                                      : 'var(--sync-surface)',
                                    color: isCurrent ? 'var(--sync-on-color)' : 'var(--sync-danger)',
                                  }}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              ) : netDirTab === 'online' ? (
                /* LIVE RADIO BROWSER ONLINE SEARCH */
                <div className="flex-1 min-h-0 flex flex-col gap-2.5">
                  <form onSubmit={handleOnlineSearch} className="flex items-center gap-2 shrink-0">
                    <div className="relative flex-1 min-w-0">
                      <Globe
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4"
                        style={{ color: 'var(--sync-accent)' }}
                      />
                      <input
                        type="text"
                        value={onlineQuery}
                        onChange={(e) => setOnlineQuery(e.target.value)}
                        placeholder={t.audio.netRadioOnlinePlaceholder}
                        className="w-full h-[2.625rem] pl-9 pr-8 rounded-lg border text-xs sm:text-sm outline-none"
                        style={{
                          backgroundColor: 'var(--sync-surface-subtle)',
                          borderColor: 'var(--sync-border)',
                          color: 'var(--sync-ink)',
                        }}
                      />
                      {onlineQuery && (
                        <button
                          type="button"
                          onClick={() => setOnlineQuery('')}
                          aria-label={t.common.close}
                          className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded"
                          style={{ color: 'var(--sync-ink-muted)' }}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <button
                      type="submit"
                      disabled={onlineLoading || !onlineQuery.trim()}
                      className="sync-press flex items-center gap-1.5 px-4 h-[2.625rem] rounded-lg text-xs sm:text-sm font-semibold text-white whitespace-nowrap disabled:opacity-50"
                      style={{ backgroundColor: 'var(--sync-accent)' }}
                    >
                      {onlineLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Search className="w-4 h-4" />
                      )}
                      <span>{t.audio.netRadioOnlineSearchBtn}</span>
                    </button>
                  </form>

                  <div className="flex-1 min-h-0 overflow-y-auto">
                    {onlineLoading ? (
                      <div
                        className="h-full flex items-center justify-center gap-2 text-sm font-medium"
                        style={{ color: 'var(--sync-ink-muted)' }}
                      >
                        <Loader2 className="w-4 h-4 animate-spin" style={{ color: 'var(--sync-accent)' }} />
                        <span>{t.audio.netRadioOnlineSearching}</span>
                      </div>
                    ) : !onlineSearched ? (
                      <div
                        className="h-full flex flex-col items-center justify-center text-center px-6 gap-2"
                        style={{ color: 'var(--sync-ink-muted)' }}
                      >
                        <Globe className="w-8 h-8 opacity-60" style={{ color: 'var(--sync-accent)' }} />
                        <p className="text-xs sm:text-sm max-w-md">{t.audio.netRadioOnlineHint}</p>
                      </div>
                    ) : onlineResults.length === 0 ? (
                      <div
                        className="h-full flex items-center justify-center text-sm font-medium text-center px-4"
                        style={{ color: 'var(--sync-ink-muted)' }}
                      >
                        {t.audio.netRadioOnlineEmpty}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {onlineResults.map((st) => {
                          const isSaved = netRadioStations.some((x) => x.id === st.id);
                          const bestStream = st.streams[0];
                          return (
                            <div
                              key={st.id}
                              className="flex items-center gap-2.5 p-2 rounded-xl border"
                              style={{
                                backgroundColor: 'var(--sync-surface-subtle)',
                                borderColor: 'var(--sync-border)',
                                color: 'var(--sync-ink)',
                              }}
                            >
                              <div
                                className="w-11 h-11 rounded-lg overflow-hidden border shrink-0 shadow-sm"
                                style={{ borderColor: 'var(--sync-border)' }}
                              >
                                <PolishRadioLogo
                                  stationId={st.id}
                                  station={st}
                                  className="w-full h-full"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="font-display text-sm font-bold truncate leading-tight">
                                  {st.name}
                                </div>
                                <div
                                  className="text-xs truncate mt-0.5"
                                  style={{ color: 'var(--sync-ink-muted)' }}
                                >
                                  {st.genre}
                                </div>
                                <div
                                  className="text-xs truncate tabular-nums"
                                  style={{ color: 'var(--sync-ink-subtle)' }}
                                >
                                  {st.city}
                                  {bestStream
                                    ? ` · ${bestStream.bitrateKbps} kbps ${bestStream.codec}`
                                    : ''}
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    addCustomNetRadioStation(st, true);
                                    setNetDirectoryOpen(false);
                                  }}
                                  aria-label="Play"
                                  className="sync-press w-9 h-9 rounded-lg flex items-center justify-center text-white"
                                  style={{ backgroundColor: 'var(--sync-accent)' }}
                                >
                                  <Play className="w-4 h-4 ml-0.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={isSaved}
                                  onClick={() => addCustomNetRadioStation(st, false)}
                                  className="sync-press flex items-center gap-1 px-2.5 h-9 rounded-lg border text-xs font-semibold whitespace-nowrap disabled:opacity-70"
                                  style={{
                                    backgroundColor: isSaved
                                      ? 'var(--sync-accent-soft)'
                                      : 'var(--sync-surface)',
                                    borderColor: isSaved
                                      ? 'var(--sync-accent)'
                                      : 'var(--sync-border)',
                                    color: isSaved ? 'var(--sync-accent)' : 'var(--sync-ink)',
                                  }}
                                >
                                  {isSaved ? (
                                    <Check className="w-3.5 h-3.5" />
                                  ) : (
                                    <Plus className="w-3.5 h-3.5" />
                                  )}
                                  <span>
                                    {isSaved
                                      ? t.audio.netRadioAdded
                                      : t.audio.netRadioAddToList}
                                  </span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* ADD CUSTOM STREAM URL FORM */
                <form
                  onSubmit={handleCustomStationSubmit}
                  className="flex-1 min-h-0 overflow-y-auto flex flex-col justify-between gap-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="flex flex-col gap-1">
                      <span
                        className="text-xs font-semibold"
                        style={{ color: 'var(--sync-ink-muted)' }}
                      >
                        {t.audio.netRadioCustomName} *
                      </span>
                      <input
                        type="text"
                        value={customName}
                        onChange={(e) => {
                          setCustomName(e.target.value);
                          setCustomError(null);
                        }}
                        placeholder="np. Radio 357 / SomaFM"
                        className="h-[2.625rem] px-3 rounded-lg border text-sm outline-none"
                        style={{
                          backgroundColor: 'var(--sync-surface-subtle)',
                          borderColor: 'var(--sync-border)',
                          color: 'var(--sync-ink)',
                        }}
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span
                        className="text-xs font-semibold"
                        style={{ color: 'var(--sync-ink-muted)' }}
                      >
                        {t.audio.netRadioCustomGenre}
                      </span>
                      <input
                        type="text"
                        value={customGenre}
                        onChange={(e) => setCustomGenre(e.target.value)}
                        placeholder="Pop · Rock · Jazz"
                        className="h-[2.625rem] px-3 rounded-lg border text-sm outline-none"
                        style={{
                          backgroundColor: 'var(--sync-surface-subtle)',
                          borderColor: 'var(--sync-border)',
                          color: 'var(--sync-ink)',
                        }}
                      />
                    </label>
                    <label className="flex flex-col gap-1 sm:col-span-2">
                      <span
                        className="text-xs font-semibold"
                        style={{ color: 'var(--sync-ink-muted)' }}
                      >
                        {t.audio.netRadioCustomUrl} *
                      </span>
                      <input
                        type="url"
                        value={customUrl}
                        onChange={(e) => {
                          setCustomUrl(e.target.value);
                          setCustomError(null);
                        }}
                        placeholder="https://stream.example.com/radio.mp3"
                        className="h-[2.625rem] px-3 rounded-lg border text-sm outline-none font-mono-tabular"
                        style={{
                          backgroundColor: 'var(--sync-surface-subtle)',
                          borderColor: customError ? '#ef4444' : 'var(--sync-border)',
                          color: 'var(--sync-ink)',
                        }}
                      />
                    </label>
                    <label className="flex flex-col gap-1 sm:col-span-2">
                      <span
                        className="text-xs font-semibold"
                        style={{ color: 'var(--sync-ink-muted)' }}
                      >
                        {t.audio.netRadioCustomLogo}
                      </span>
                      <input
                        type="url"
                        value={customLogo}
                        onChange={(e) => setCustomLogo(e.target.value)}
                        placeholder="https://example.com/logo.png"
                        className="h-[2.625rem] px-3 rounded-lg border text-sm outline-none font-mono-tabular"
                        style={{
                          backgroundColor: 'var(--sync-surface-subtle)',
                          borderColor: 'var(--sync-border)',
                          color: 'var(--sync-ink)',
                        }}
                      />
                    </label>
                  </div>

                  {customError && (
                    <div className="text-xs font-semibold text-red-500">{customError}</div>
                  )}

                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      className="sync-press flex items-center gap-2 px-5 h-[2.75rem] rounded-lg text-sm font-semibold text-white"
                      style={{ backgroundColor: 'var(--sync-accent)' }}
                    >
                      <Plus className="w-4 h-4" />
                      <span>{t.audio.netRadioCustomSave}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : (
            <div className="min-h-full flex flex-col justify-between gap-2.5 sm:gap-3 low:gap-1.5">
              {/* Hero Station Stage — ResizeObserver-Fitted Official Logo + Fluid Metadata (Swipeable) */}
              <div
                ref={netHeroRef}
                onPointerDown={handleHeroPointerDown}
                onPointerUp={handleHeroPointerUp}
                onPointerCancel={() => {
                  heroSwipeStartRef.current = null;
                }}
                className={`flex-1 min-h-[112px] low:min-h-[80px] half:min-h-max flex ${settings.coverOnRight ? 'flex-row-reverse' : ''} items-center gap-3 sm:gap-4 touch-pan-y select-none min-w-0`}
              >
                <div
                  className="rounded-xl overflow-hidden border shrink-0 shadow-md"
                  style={{
                    width: `${netLogoPx}px`,
                    height: `${netLogoPx}px`,
                    // Takes up less room than it fills, so that it can shrink again with the stage
                    margin: '-1px 0',
                    borderColor: 'var(--sync-border-strong)',
                    backgroundColor: 'var(--sync-surface-subtle)',
                  }}
                >
                  <PolishRadioLogo
                    stationId={activeNetRadioStation.id}
                    station={activeNetRadioStation}
                    className="w-full h-full"
                  />
                </div>

                <div
                  className="min-w-0 flex-1 flex flex-col justify-between gap-2 low:gap-0"
                  // From the top edge of the logo to its bottom edge, with the logo's own margin
                  style={{ minHeight: `${netLogoPx}px`, margin: '-1px 0' }}
                >
                  {/* Top: Full-Width Fluid Station & Live Now Playing Info */}
                  <div className="min-w-0">
                    <div
                      className="text-[clamp(13px,1.2vw,16px)] leading-tight font-semibold truncate tabular-nums low:hidden"
                      style={{ color: 'var(--sync-ink-muted)' }}
                    >
                      {t.audio.netRadioTitle} · {activeNetRadioStream.bitrateKbps} kbps{' '}
                      {activeNetRadioStream.codec}
                      {hasMultipleStreams && !preferredStreamId ? ' · Auto' : ''}
                    </div>
                    <h2
                      className="sync-track-title font-display text-[clamp(1.25rem,2.7vw,2.1rem)] leading-tight font-bold tracking-tight truncate mt-0.5"
                      style={{ color: 'var(--sync-ink)' }}
                    >
                      {activeNetRadioStation.name}
                    </h2>
                    <div
                      className="text-[clamp(15px,1.45vw,18px)] leading-snug font-bold truncate mt-0.5"
                      style={{ color: netRadioStatus === 'error' ? 'var(--sync-danger)' : 'var(--sync-ink)' }}
                    >
                      {netRadioStatus === 'error'
                        ? t.audio.netRadioError
                        : nowPlayingLine ??
                          `${activeNetRadioStation.genre} · ${activeNetRadioStation.city}`}
                    </div>
                    <div
                      className="text-[clamp(13px,1.2vw,16px)] leading-snug font-medium truncate low:hidden half:hidden"
                      style={{ color: 'var(--sync-ink-muted)' }}
                    >
                      {netRadioNowPlaying?.nextTrack
                        ? `${t.audio.netRadioUpNext}: ${netRadioNowPlaying.nextTrack}`
                        : nowPlayingLine
                          ? `${activeNetRadioStation.genre} · ${activeNetRadioStation.city}`
                          : activeNetRadioStation.tagline}
                    </div>
                  </div>

                  {/* Bottom: Live Status + Wrapping Fluid Action Controls */}
                  <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-1.5 min-w-0">
                    <div className="min-h-[34px] flex items-center gap-1.5 text-xs sm:text-sm font-semibold min-w-0 max-w-full overflow-hidden">
                      {netRadioStatus === 'connecting' ? (
                        <span
                          className="inline-flex items-center gap-1.5 truncate"
                          style={{ color: 'var(--sync-accent)' }}
                        >
                          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                          <span className="truncate">{t.audio.netRadioConnecting}</span>
                        </span>
                      ) : netRadioStatus === 'playing' ? (
                        <span
                          className="inline-flex items-center gap-1.5 truncate"
                          style={{ color: 'var(--sync-accent)' }}
                        >
                          <Radio className="w-4 h-4 shrink-0" />
                          <span className="truncate">{t.audio.netRadioLive}</span>
                        </span>
                      ) : netRadioStatus === 'error' ? (
                        <button
                          type="button"
                          onClick={() => tuneNetRadio(activeNetRadioStation.id)}
                          className="inline-flex items-center gap-1 min-h-[34px] underline font-bold shrink-0"
                          style={{ color: 'var(--sync-danger)' }}
                        >
                          <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                          <span>{t.audio.netRadioRetry}</span>
                        </button>
                      ) : (
                        <span className="truncate" style={{ color: 'var(--sync-ink-muted)' }}>
                          {t.audio.netRadioPaused}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 shrink-0 half:w-full half:[&_svg:first-child]:hidden">
                      <button
                        type="button"
                        disabled={!hasMultipleStreams}
                        onClick={() => {
                          if (!hasMultipleStreams) return;
                          setStoreMode(false);
                          setStreamModalOpen(true);
                        }}
                        title={
                          hasMultipleStreams
                            ? t.audio.netRadioStreamModalTitle
                            : `${activeNetRadioStream.bitrateKbps} kbps ${activeNetRadioStream.codec}`
                        }
                        className={`h-[clamp(34px,2.35rem,42px)] low:h-[34px] px-2 half:px-1 rounded-lg border text-xs font-semibold whitespace-nowrap tabular-nums flex items-center justify-center gap-1 shrink-0 ${
                          hasMultipleStreams ? 'sync-press' : 'opacity-70 cursor-default'
                        }`}
                        style={{
                          backgroundColor: 'var(--sync-surface-subtle)',
                          borderColor: 'var(--sync-border)',
                          color: 'var(--sync-ink)',
                        }}
                      >
                        <Radio
                          className="w-3.5 h-3.5 shrink-0"
                          style={{ color: 'var(--sync-accent)' }}
                        />
                        <span>
                          {activeNetRadioStream.bitrateKbps} {activeNetRadioStream.codec}
                        </span>
                        {hasMultipleStreams && (
                          <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-75" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setStoreMode(false);
                          setNetDirectoryOpen(true);
                        }}
                        className="sync-press h-[clamp(34px,2.35rem,42px)] low:h-[34px] px-2 half:px-1 rounded-lg border text-xs font-semibold whitespace-nowrap flex items-center justify-center gap-1.5 shrink-0"
                        style={{
                          backgroundColor: 'var(--sync-surface-subtle)',
                          borderColor: 'var(--sync-border)',
                          color: 'var(--sync-ink)',
                        }}
                      >
                        <ListMusic
                          className="w-4 h-4 shrink-0"
                          style={{ color: 'var(--sync-accent)' }}
                        />
                        <span className="tabular-nums">
                          {t.audio.netRadioStationsBtn} ({netRadioStations.length})
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setStoreMode((s) => !s)}
                        className="sync-press h-[clamp(34px,2.35rem,42px)] low:h-[34px] px-2 half:px-1 rounded-lg border text-xs font-semibold whitespace-nowrap flex items-center justify-center gap-1.5 shrink-0"
                        style={{
                          backgroundColor: storeMode
                            ? 'var(--sync-accent)'
                            : 'var(--sync-surface-subtle)',
                          borderColor: storeMode ? 'var(--sync-accent)' : 'var(--sync-border)',
                          color: storeMode ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                        }}
                      >
                        <BookmarkPlus className="w-4 h-4 shrink-0" />
                        <span>
                          {storeMode ? t.common.cancel : t.audio.savePreset}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Lower Control Deck — Separated Transport Controls + 6-Slot Presets */}
              <div className="flex flex-col gap-2 sm:gap-2.5 low:gap-1.5 shrink-0">
                {/* Separated Transport & Station Step Strip */}
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2 low:gap-1.5">
                  <button
                    type="button"
                    onClick={prevTrackOrStation}
                    aria-label={t.audio.netRadioPrevStation}
                    className="sync-pill sync-press flex items-center justify-center gap-1.5 px-2 h-[clamp(38px,2.55rem,46px)] rounded-lg border text-xs sm:text-sm font-semibold min-w-0"
                    style={{
                      backgroundColor: 'var(--sync-surface-subtle)',
                      borderColor: 'var(--sync-border)',
                      color: 'var(--sync-ink)',
                    }}
                  >
                    {isMy20Skin ? (
                      <My20PrevIcon className="w-5 h-4 shrink-0" />
                    ) : (
                      <SkipBack className="w-4 h-4 shrink-0" />
                    )}
                    <span className="truncate">{t.audio.netRadioPrevStation}</span>
                  </button>
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                    className={`sync-pill sync-press flex items-center justify-center gap-2 h-[clamp(38px,2.55rem,46px)] rounded-lg text-sm font-semibold min-w-0 ${
                      isMy20Skin ? 'border' : 'text-white'
                    }`}
                    style={
                      isMy20Skin
                        ? {
                            backgroundColor: 'var(--sync-surface-subtle)',
                            borderColor: 'var(--sync-border)',
                            color: 'var(--sync-ink)',
                          }
                        : { backgroundColor: 'var(--sync-accent)' }
                    }
                  >
                    {netRadioStatus === 'connecting' ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : isMy20Skin ? (
                      isPlaying ? (
                        <My20PauseIcon className="w-5 h-5" />
                      ) : (
                        <My20PlayIcon className="w-5 h-5" />
                      )
                    ) : isPlaying ? (
                      <Pause className="w-5 h-5" />
                    ) : (
                      <Play className="w-5 h-5 ml-0.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={nextTrackOrStation}
                    aria-label={t.audio.netRadioNextStation}
                    className="sync-pill sync-press flex items-center justify-center gap-1.5 px-2 h-[clamp(38px,2.55rem,46px)] rounded-lg border text-xs sm:text-sm font-semibold min-w-0"
                    style={{
                      backgroundColor: 'var(--sync-surface-subtle)',
                      borderColor: 'var(--sync-border)',
                      color: 'var(--sync-ink)',
                    }}
                  >
                    <span className="truncate">{t.audio.netRadioNextStation}</span>
                    {isMy20Skin ? (
                      <My20NextIcon className="w-5 h-4 shrink-0" />
                    ) : (
                      <SkipForward className="w-4 h-4 shrink-0" />
                    )}
                  </button>
                </div>

                {/* Iconic 6-Slot Sync 3 Preset Grid with Polish & Custom Station Logos */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 sm:gap-2 low:gap-1.5">
                  {netRadioPresetIds.map((stationId, idx) => {
                    const presetStation = getNetRadioStationById(stationId);
                    const isTuned = presetStation.id === activeNetRadioStation.id;
                    return (
                      <button
                        key={`net-preset-${idx}`}
                        type="button"
                        onClick={() => {
                          if (storeMode) {
                            saveCurrentNetRadioPreset(idx);
                            setStoreMode(false);
                          } else {
                            tuneNetRadio(presetStation.id);
                          }
                        }}
                        className="sync-press flex items-center gap-2 px-2 py-1.5 low:py-0.5 min-h-[clamp(50px,3.45rem,64px)] low:min-h-[44px] rounded-xl border text-left min-w-0 overflow-hidden"
                        style={{
                          backgroundColor: isTuned
                            ? 'var(--sync-accent)'
                            : 'var(--sync-surface-subtle)',
                          borderColor: storeMode
                            ? 'var(--sync-accent)'
                            : isTuned
                              ? 'var(--sync-accent)'
                              : 'var(--sync-border)',
                          color: isTuned ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                        }}
                      >
                        <div
                          className="w-9 h-9 sm:w-10 sm:h-10 low:w-9 low:h-9 rounded-lg overflow-hidden border shrink-0 shadow-sm"
                          style={{
                            borderColor: isTuned
                              ? 'rgba(255,255,255,0.35)'
                              : 'var(--sync-border)',
                          }}
                        >
                          <PolishRadioLogo
                            stationId={presetStation.id}
                            station={presetStation}
                            className="w-full h-full"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-1">
                            <span className="font-display text-[clamp(15px,1.45vw,18px)] font-bold truncate leading-tight">
                              {presetStation.shortName}
                            </span>
                            <span className="text-xs font-semibold opacity-75 tabular-nums shrink-0">
                              P{idx + 1}
                            </span>
                          </div>
                          <div className="text-xs font-medium opacity-85 truncate mt-0.5">
                            {storeMode ? t.audio.tapToOverwrite : presetStation.genre}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )
        ) : (
          /* STREAMING / BLUETOOTH / USB MEDIA VIEW */
          <div className="min-h-full md:h-full flex flex-col gap-2.5 low:gap-1.5 min-h-0 half:min-h-full">
            {isAndroidApk && !nativeMedia?.hasPermission && (
              <div
                className="flex items-center justify-between gap-3 px-3.5 py-2 low:py-1 rounded-xl border shrink-0"
                style={{
                  backgroundColor: 'var(--sync-accent-soft)',
                  borderColor: 'var(--sync-accent)',
                }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: 'var(--sync-accent)' }} />
                  <span className="text-xs font-medium" style={{ color: 'var(--sync-ink)' }}>
                    {t.audio.enableNotifBanner}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={openAndroidMediaAccessSettings}
                  className="sync-press px-3 min-h-[34px] rounded-lg text-xs font-semibold text-white whitespace-nowrap shrink-0"
                  style={{ backgroundColor: 'var(--sync-accent)' }}
                >
                  {t.common.enable}
                </button>
              </div>
            )}

            <div className="flex-1 min-h-0 half:min-h-max grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4 items-stretch">
            {/* Beside an app window it fills the whole panel, and the queue is a scroll below */}
            <div className="half:h-[100cqh] half:min-h-[12.5rem] md:col-span-7 flex flex-col justify-between md:h-full gap-2.5 low:gap-1.5 min-h-0 min-w-0">
              <div
                ref={mediaHeroRef}
                onPointerDown={handleHeroPointerDown}
                onPointerUp={handleHeroPointerUp}
                onPointerCancel={() => {
                  heroSwipeStartRef.current = null;
                }}
                className={`flex-1 min-h-[104px] flex ${settings.coverOnRight ? 'flex-row-reverse' : ''} items-center gap-3 sm:gap-4 touch-pan-y select-none min-w-0`}
              >
                <div
                  className="rounded-2xl overflow-hidden border shrink-0 shadow-md"
                  style={{
                    width: `${mediaArtPx}px`,
                    height: `${mediaArtPx}px`,
                    borderColor: 'var(--sync-border)',
                    backgroundColor: 'var(--sync-surface-subtle)',
                  }}
                >
                  <CoverArt track={currentTrack} />
                </div>
                <div className="min-w-0 flex-1 flex flex-col justify-center gap-1">
                  <div
                    className="flex items-center gap-1.5 text-xs font-semibold mb-0.5"
                    style={{ color: 'var(--sync-accent)' }}
                  >
                    <Disc3 className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      {nativeMedia?.active && nativeMedia.appName
                        ? `${nativeMedia.appName} · ${t.home.liveSuffix}`
                        : audioSource === 'media' || audioSource === 'projection'
                          ? sourceName
                          : `${sourceName} ${t.audio.audioSuffix}`}
                    </span>
                  </div>
                  <h2
                    className={`sync-track-title font-display text-lg sm:text-xl font-bold leading-snug [overflow-wrap:anywhere] ${
                      // One long word ends in dots, a second line would hold just its last letters
                      currentTrack.title.trim().includes(' ') && mediaTextRem >= (showsAlbum ? 8.25 : 6.7)
                        ? 'line-clamp-2'
                        : 'line-clamp-1'
                    }`}
                    style={{ color: 'var(--sync-ink)' }}
                  >
                    {currentTrack.title}
                  </h2>
                  <div
                    className="text-sm font-medium truncate"
                    style={{ color: 'var(--sync-ink-muted)' }}
                  >
                    {currentTrack.artist}
                  </div>
                  {showsAlbum && (
                    <div
                      className="text-sm truncate"
                      style={{ color: 'var(--sync-ink-muted)' }}
                    >
                      {currentTrack.album}
                    </div>
                  )}
                </div>
              </div>

              {/* Full-width Scrubber directly above transport bar (dot-free OEM Sync 3.4 style) */}
              <div className={`shrink-0 ${nothingPlaying ? 'invisible low:hidden' : ''}`}>
                <div className="relative flex items-center h-5 low:h-4 select-none">
                  <div
                    className="w-full h-[3px] rounded-full"
                    style={{ backgroundColor: 'var(--sync-progress-track)' }}
                  />
                  <TrackProgressBar seekable />
                </div>
                <div
                  className="flex items-center justify-between text-xs font-mono-tabular mt-0.5"
                  style={{ color: 'var(--sync-ink-muted)' }}
                >
                  <TrackElapsed format={formatSec} />
                  <span style={{ color: 'var(--sync-ink)' }}>
                    {(() => {
                      if (isAndroidApk && nativeMedia?.active) {
                        if (nativeMedia.queue.length > 0) {
                          const qIdx = nativeMedia.queue.findIndex(
                            (q) =>
                              (nativeMedia.activeQueueId && q.queueId === nativeMedia.activeQueueId) ||
                              (q.title === nativeMedia.title &&
                                (!q.artist || q.artist === nativeMedia.artist))
                          );
                          return `${qIdx >= 0 ? qIdx + 1 : 1}/${nativeMedia.queue.length}`;
                        }
                        return nativeMedia.appName || t.audio.netRadioLive;
                      }
                      if (isAndroidApk) return '–';
                      return `${currentTrackIndex + 1}/${tracks.length}`;
                    })()}
                  </span>
                  <span>{currentTrack.durationSec > 0 ? formatSec(currentTrack.durationSec) : ''}</span>
                </div>
              </div>

              {/* Sync 3 Transport Bar (joined flush glass strip in MY20 skins) */}
              <div className="sync-my20-joined grid grid-cols-5 gap-1.5 sm:gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShuffle(!shuffle)}
                  aria-label="Toggle shuffle"
                  className="sync-press flex items-center justify-center min-h-[clamp(40px,2.7rem,48px)] rounded-xl border"
                  style={{
                    backgroundColor: shuffle ? 'var(--sync-accent-soft)' : 'var(--sync-surface-subtle)',
                    borderColor: shuffle ? 'var(--sync-accent)' : 'var(--sync-border)',
                    color: shuffle ? 'var(--sync-accent)' : 'var(--sync-ink-muted)',
                  }}
                >
                  <Shuffle className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={prevTrackOrStation}
                  aria-label="Previous track"
                  className="sync-press flex items-center justify-center min-h-[clamp(40px,2.7rem,48px)] rounded-xl border"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                    color: 'var(--sync-ink)',
                  }}
                >
                  {isMy20Skin ? <My20PrevIcon className="w-7 h-5" /> : <SkipBack className="w-5 h-5" />}
                </button>
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className={`sync-press flex items-center justify-center min-h-[clamp(40px,2.7rem,48px)] rounded-xl ${
                    isMy20Skin ? 'border' : 'text-white'
                  }`}
                  style={
                    isMy20Skin
                      ? {
                          backgroundColor: 'var(--sync-surface-subtle)',
                          borderColor: 'var(--sync-border)',
                          color: 'var(--sync-ink)',
                        }
                      : { backgroundColor: 'var(--sync-accent)' }
                  }
                >
                  {isMy20Skin ? (
                    isPlaying ? (
                      <My20PauseIcon className="w-5 h-5" />
                    ) : (
                      <My20PlayIcon className="w-5 h-5" />
                    )
                  ) : isPlaying ? (
                    <Pause className="w-5 h-5" />
                  ) : (
                    <Play className="w-5 h-5 ml-0.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={nextTrackOrStation}
                  aria-label="Next track"
                  className="sync-press flex items-center justify-center min-h-[clamp(40px,2.7rem,48px)] rounded-xl border"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                    color: 'var(--sync-ink)',
                  }}
                >
                  {isMy20Skin ? <My20NextIcon className="w-7 h-5" /> : <SkipForward className="w-5 h-5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setRepeat(!repeat)}
                  aria-label="Toggle repeat"
                  className="sync-press flex items-center justify-center min-h-[clamp(40px,2.7rem,48px)] rounded-xl border"
                  style={{
                    backgroundColor: repeat ? 'var(--sync-accent-soft)' : 'var(--sync-surface-subtle)',
                    borderColor: repeat ? 'var(--sync-accent)' : 'var(--sync-border)',
                    color: repeat ? 'var(--sync-accent)' : 'var(--sync-ink-muted)',
                  }}
                >
                  <Repeat className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Up Next Track Queue (Live Android MediaSession Queue, Session History, or Web Demo) */}
            <div
              className={`md:col-span-5 md:h-full min-h-[160px] md:min-h-0 flex flex-col border-t md:border-t-0 md:border-l pt-2 md:pt-0 md:pl-3.5 min-w-0 ${nothingPlaying ? 'half:hidden' : ''}`}
              style={{ borderColor: 'var(--sync-border)' }}
            >
              {isAndroidApk ? (
                nativeMedia?.active && nativeMedia.queue.length > 0 ? (
                  <>
                    <div className="flex items-center justify-between gap-2 mb-1.5 shrink-0">
                      <span
                        className="text-xs font-semibold truncate"
                        style={{ color: 'var(--sync-ink-muted)' }}
                      >
                        {nativeMedia.queueTitle || t.audio.playlistQueue} ({nativeMedia.queue.length})
                      </span>
                      <button
                        type="button"
                        onClick={openActiveMediaApp}
                        className="flex items-center gap-1 text-xs font-semibold whitespace-nowrap hover:underline shrink-0"
                        style={{ color: 'var(--sync-accent)' }}
                      >
                        <span>{t.audio.openAppQueue}</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="sync-my20-list flex flex-col gap-1.5 overflow-y-auto flex-1 min-h-0">
                      {nativeMedia.queue.map((qItem, idx) => {
                        const isActive =
                          (Boolean(nativeMedia.activeQueueId) &&
                            qItem.queueId === nativeMedia.activeQueueId) ||
                          (!nativeMedia.activeQueueId &&
                            qItem.title === nativeMedia.title &&
                            (!qItem.artist || qItem.artist === nativeMedia.artist));
                        const thumbUrl =
                          qItem.artworkUrl ||
                          (isActive && nativeMedia.artworkDataUrl) ||
                          queueCover(qItem);
                        return (
                          <button
                            key={`${qItem.queueId}-${idx}`}
                            type="button"
                            onClick={() => skipNativeQueueItem(qItem.queueId)}
                            className="sync-press flex items-center gap-2.5 p-2 rounded-lg border text-left min-h-[3.25rem]"
                            style={{
                              backgroundColor: isActive
                                ? 'var(--sync-accent)'
                                : 'var(--sync-surface-subtle)',
                              borderColor: isActive ? 'var(--sync-accent)' : 'var(--sync-border)',
                              color: isActive ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                            }}
                          >
                            {thumbUrl ? (
                              <img
                                src={thumbUrl}
                                alt={qItem.title}
                                referrerPolicy="no-referrer"
                                className="w-10 h-10 rounded object-cover shrink-0"
                              />
                            ) : (
                              <div
                                className="w-10 h-10 rounded flex items-center justify-center shrink-0 border"
                                style={{
                                  backgroundColor: isActive
                                    ? 'rgba(255,255,255,0.16)'
                                    : 'var(--sync-surface)',
                                  borderColor: isActive
                                    ? 'rgba(255,255,255,0.25)'
                                    : 'var(--sync-border)',
                                }}
                              >
                                <Music2 className="w-4 h-4 opacity-80" />
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-semibold truncate">{qItem.title}</div>
                              {qItem.artist && (
                                <div className="text-xs opacity-80 truncate">{qItem.artist}</div>
                              )}
                            </div>
                            <span className="text-xs font-mono-tabular opacity-70 shrink-0">
                              {idx + 1}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                ) : nativeMedia?.active ? (
                  <>
                    <div className="flex items-center justify-between gap-2 mb-1.5 shrink-0">
                      <span
                        className="text-xs font-semibold truncate"
                        style={{ color: 'var(--sync-ink-muted)' }}
                      >
                        {nativeMediaHistory.length > 0
                          ? t.audio.recentTracks
                          : t.audio.playlistQueue}
                      </span>
                      <button
                        type="button"
                        onClick={openActiveMediaApp}
                        className="sync-press flex items-center gap-1 px-2.5 h-7 rounded-md text-xs font-semibold text-white whitespace-nowrap shrink-0"
                        style={{ backgroundColor: 'var(--sync-accent)' }}
                      >
                        <span>
                          {nativeMedia.appName
                            ? `${nativeMedia.appName}`
                            : t.audio.openAppQueue}
                        </span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>
                    {nativeMediaHistory.length > 0 ? (
                      <div className="flex flex-col gap-1.5 overflow-y-auto flex-1 min-h-0">
                        {nativeMediaHistory.map((hItem, idx) => {
                          const isCurrent = idx === 0;
                          return (
                            <div
                              key={hItem.id}
                              className="flex items-center gap-2.5 p-2 rounded-lg border min-h-[3.25rem]"
                              style={{
                                backgroundColor: isCurrent
                                  ? 'var(--sync-accent-soft)'
                                  : 'var(--sync-surface-subtle)',
                                borderColor: isCurrent
                                  ? 'var(--sync-accent)'
                                  : 'var(--sync-border)',
                                color: 'var(--sync-ink)',
                              }}
                            >
                              {hItem.artworkUrl ? (
                                <img
                                  src={hItem.artworkUrl}
                                  alt={hItem.title}
                                  referrerPolicy="no-referrer"
                                  className="w-10 h-10 rounded object-cover shrink-0"
                                />
                              ) : (
                                <div
                                  className="w-10 h-10 rounded flex items-center justify-center shrink-0 border"
                                  style={{
                                    backgroundColor: 'var(--sync-surface)',
                                    borderColor: 'var(--sync-border)',
                                  }}
                                >
                                  <Music2 className="w-4 h-4 opacity-70" />
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="text-sm font-semibold truncate">{hItem.title}</div>
                                <div
                                  className="text-xs truncate"
                                  style={{ color: 'var(--sync-ink-muted)' }}
                                >
                                  {hItem.artist}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                        {explainsNoQueue && (
                          <div
                            className="text-xs leading-snug pt-1 px-0.5"
                            style={{ color: 'var(--sync-ink-subtle)' }}
                          >
                            {t.audio.queueUnavailable}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 px-3">
                        <ListMusic
                          className="w-8 h-8 opacity-50 low:hidden"
                          style={{ color: 'var(--sync-accent)' }}
                        />
                        {explainsNoQueue && (
                          <p className="text-xs leading-relaxed" style={{ color: 'var(--sync-ink-muted)' }}>
                            {t.audio.queueUnavailable}
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={openActiveMediaApp}
                          className="sync-press flex items-center gap-1.5 px-4 min-h-[2.625rem] rounded-lg text-xs font-semibold text-white"
                          style={{ backgroundColor: 'var(--sync-accent)' }}
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>
                            {nativeMedia.appName
                              ? `${t.audio.openAppQueue} (${nativeMedia.appName})`
                              : t.audio.openAppQueue}
                          </span>
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 px-3">
                    <Music2 className="w-8 h-8 opacity-50 low:hidden" style={{ color: 'var(--sync-accent)' }} />
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--sync-ink-muted)' }}>
                      {hasOwnApp
                        ? t.audio.waitingForApp.replace('{app}', sourceName)
                        : t.audio.waitingForAnyApp}
                    </p>
                    {hasOwnApp && (
                      <button
                        type="button"
                        onClick={openActiveMediaApp}
                        className="sync-press flex items-center gap-1.5 px-4 min-h-[2.625rem] rounded-lg text-xs font-semibold text-white"
                        style={{ backgroundColor: 'var(--sync-accent)' }}
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>
                          {t.audio.openSource} {sourceName}
                        </span>
                      </button>
                    )}
                  </div>
                )
              ) : (
                <>
                  <div
                    className="text-xs font-semibold mb-1.5"
                    style={{ color: 'var(--sync-ink-muted)' }}
                  >
                    {t.audio.playlistQueue}
                  </div>
                  <div className="flex flex-col gap-1.5 overflow-y-auto">
                    {tracks.map((tItem, i) => {
                      const active = i === currentTrackIndex;
                      return (
                        <button
                          key={tItem.id}
                          type="button"
                          onClick={() => selectTrack(i)}
                          className="sync-press flex items-center gap-3 p-2 rounded-lg border text-left min-h-[54px]"
                          style={{
                            backgroundColor: active
                              ? 'var(--sync-accent)'
                              : 'var(--sync-surface-subtle)',
                            borderColor: active ? 'var(--sync-accent)' : 'var(--sync-border)',
                            color: active ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                          }}
                        >
                          <img
                            src={tItem.coverUrl}
                            alt={tItem.title}
                            referrerPolicy="no-referrer"
                            className="w-10 h-10 rounded object-cover shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-semibold truncate">{tItem.title}</div>
                            <div className="text-xs opacity-80 truncate">{tItem.artist}</div>
                          </div>
                          <span className="text-xs font-mono-tabular opacity-75 shrink-0">
                            {formatSec(tItem.durationSec)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
            </div>
          </div>
        )}
      </section>

      {/* Direct Tune Modal */}
      {directTuneOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3">
          <div
            className="w-full max-w-xs max-h-[90vh] overflow-y-auto rounded-2xl border p-4 shadow-2xl"
            style={{
              backgroundColor: 'var(--sync-surface-raised)',
              borderColor: 'var(--sync-border-strong)',
            }}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="font-display text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                {t.audio.directTune} ({audioSource.toUpperCase()})
              </span>
              <button
                type="button"
                onClick={() => {
                  setDirectTuneOpen(false);
                  setDirectInput('');
                }}
                aria-label={t.common.close}
                className="w-10 h-10 flex items-center justify-center rounded-lg"
                style={{ color: 'var(--sync-ink-muted)' }}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div
              className="h-12 px-3 rounded-lg border flex items-center justify-end font-mono-tabular text-2xl font-bold mb-3"
              style={{
                backgroundColor: 'var(--sync-surface-subtle)',
                borderColor: 'var(--sync-border)',
                color: 'var(--sync-ink)',
              }}
            >
              {directInput || (audioSource === 'fm' ? '101.1' : '760')}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'].map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    if (k === '⌫') setDirectInput((v) => v.slice(0, -1));
                    else if (directInput.length < 5) setDirectInput((v) => v + k);
                  }}
                  className="sync-press h-11 rounded-lg border font-display text-lg font-semibold"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                    color: 'var(--sync-ink)',
                  }}
                >
                  {k}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleDirectTuneSubmit}
              className="sync-press mt-3 w-full h-11 rounded-lg text-sm font-semibold text-white"
              style={{ backgroundColor: 'var(--sync-accent)' }}
            >
              {t.audio.enterFrequency}
            </button>
          </div>
        </div>
      )}

      {/* Stream Quality Picker Modal (shown when station offers multiple streams) */}
      {streamModalOpen && isNetRadio && hasMultipleStreams && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3"
          onClick={() => setStreamModalOpen(false)}
        >
          <div
            className="w-full max-w-sm max-h-[90vh] overflow-y-auto rounded-2xl border p-4 shadow-2xl"
            style={{
              backgroundColor: 'var(--sync-surface-raised)',
              borderColor: 'var(--sync-border-strong)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="min-w-0">
                <div
                  className="font-display text-base font-bold truncate"
                  style={{ color: 'var(--sync-ink)' }}
                >
                  {t.audio.netRadioStreamModalTitle}
                </div>
                <div className="text-xs truncate" style={{ color: 'var(--sync-ink-muted)' }}>
                  {activeNetRadioStation.name}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStreamModalOpen(false)}
                aria-label={t.common.close}
                className="w-10 h-10 flex items-center justify-center rounded-lg shrink-0"
                style={{ color: 'var(--sync-ink-muted)' }}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {/* Auto (Best Available) Option */}
              <button
                type="button"
                onClick={() => {
                  selectNetRadioStream(activeNetRadioStation.id, null);
                  setStreamModalOpen(false);
                }}
                className="sync-press flex items-center justify-between gap-3 px-3.5 py-2.5 min-h-[54px] rounded-xl border text-left"
                style={{
                  backgroundColor:
                    preferredStreamId === null
                      ? 'var(--sync-accent)'
                      : 'var(--sync-surface-subtle)',
                  borderColor:
                    preferredStreamId === null ? 'var(--sync-accent)' : 'var(--sync-border)',
                  color: preferredStreamId === null ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                }}
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold leading-tight">
                    {t.audio.netRadioStreamAuto}
                  </div>
                  <div className="text-xs opacity-80 truncate mt-0.5 tabular-nums">
                    {t.audio.netRadioStreamAutoDesc} · {bestStreamForActive.bitrateKbps} kbps{' '}
                    {bestStreamForActive.codec}
                  </div>
                </div>
                {preferredStreamId === null && <Check className="w-5 h-5 shrink-0" />}
              </button>

              {/* Individual Available Streams */}
              {sortedActiveStreams.map((stream) => {
                const isSelected = preferredStreamId === stream.id;
                return (
                  <button
                    key={stream.id}
                    type="button"
                    onClick={() => {
                      selectNetRadioStream(activeNetRadioStation.id, stream.id);
                      setStreamModalOpen(false);
                    }}
                    className="sync-press flex items-center justify-between gap-3 px-3.5 py-2.5 min-h-[54px] rounded-xl border text-left"
                    style={{
                      backgroundColor: isSelected
                        ? 'var(--sync-accent)'
                        : 'var(--sync-surface-subtle)',
                      borderColor: isSelected ? 'var(--sync-accent)' : 'var(--sync-border)',
                      color: isSelected ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                    }}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold leading-tight truncate">
                        {stream.label}
                      </div>
                      <div className="text-xs opacity-80 tabular-nums mt-0.5">
                        {stream.bitrateKbps} kbps · {stream.codec}
                      </div>
                    </div>
                    {isSelected && <Check className="w-5 h-5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
