import React, { useState } from 'react';
import {
  Bluetooth,
  BookmarkPlus,
  ChevronLeft,
  ChevronRight,
  Disc3,
  Hash,
  Music2,
  Pause,
  Play,
  Radio,
  Repeat,
  ShieldCheck,
  Shuffle,
  SkipBack,
  SkipForward,
  Sliders,
  Usb,
  X,
} from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { AudioSource } from '../types/launcher';
import { My20NextIcon, My20PauseIcon, My20PlayIcon, My20PrevIcon } from '../components/SyncIcons';

function formatSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

const SOURCES: Array<{ id: AudioSource; label: string; Icon: React.FC<{ className?: string }> }> = [
  { id: 'fm', label: 'FM', Icon: Radio },
  { id: 'am', label: 'AM', Icon: Radio },
  { id: 'spotify', label: 'Spotify', Icon: Music2 },
  { id: 'bluetooth', label: 'Bluetooth', Icon: Bluetooth },
  { id: 'usb', label: 'USB', Icon: Usb },
];

export const AudioScreen: React.FC = () => {
  const {
    audioSource,
    setAudioSource,
    isPlaying,
    togglePlay,
    tracks,
    currentTrackIndex,
    currentTrack,
    trackElapsedSec,
    seekTrack,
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
    shuffle,
    setShuffle,
    repeat,
    setRepeat,
    sound,
    updateSound,
    isAndroidApk,
    nativeMedia,
    openAndroidMediaAccessSettings,
    settings,
    t,
  } = useLauncher();

  const isMy20Skin = settings.skin.startsWith('sync34-my20');
  const progressPct = Math.min(
    100,
    Math.max(0, (trackElapsedSec / Math.max(1, currentTrack.durationSec)) * 100)
  );
  const [storeMode, setStoreMode] = useState<boolean>(false);
  const [directTuneOpen, setDirectTuneOpen] = useState<boolean>(false);
  const [directInput, setDirectInput] = useState<string>('');
  const [soundDrawerOpen, setSoundDrawerOpen] = useState<boolean>(false);

  const isRadio = audioSource === 'fm' || audioSource === 'am';
  const bandPresets = presets.filter((p) => p.band === (audioSource === 'am' ? 'am' : 'fm'));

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
    <div className="h-full w-full p-2.5 sm:p-3 flex flex-col sm:flex-row gap-2.5 sm:gap-3 overflow-hidden">
      {/* Left Column: Sync 3 Audio Source Rail */}
      <aside
        aria-label="Audio sources"
        className="sync-panel sm:w-[138px] shrink-0 rounded-xl p-1.5 flex sm:flex-col gap-1.5 overflow-x-auto sm:overflow-y-auto"
      >
        {SOURCES.map(({ id, label, Icon }) => {
          const active = audioSource === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setAudioSource(id);
                setSoundDrawerOpen(false);
                setStoreMode(false);
              }}
              className="sync-press flex items-center justify-center sm:justify-start gap-2 px-3 min-h-[44px] rounded-lg border text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0"
              style={{
                backgroundColor: active ? 'var(--sync-accent)' : 'var(--sync-surface-subtle)',
                borderColor: active ? 'var(--sync-accent)' : 'var(--sync-border)',
                color: active ? 'var(--sync-accent-ink)' : 'var(--sync-ink)',
              }}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}

        <div className="sm:mt-auto sm:pt-1.5 sm:border-t" style={{ borderColor: 'var(--sync-border)' }}>
          <button
            type="button"
            onClick={() => setSoundDrawerOpen((s) => !s)}
            className="sync-press w-full flex items-center justify-center sm:justify-start gap-2 px-3 min-h-[44px] rounded-lg border text-xs sm:text-sm font-semibold whitespace-nowrap"
            style={{
              backgroundColor: soundDrawerOpen ? 'var(--sync-accent)' : 'var(--sync-surface-subtle)',
              borderColor: soundDrawerOpen ? 'var(--sync-accent)' : 'var(--sync-border)',
              color: soundDrawerOpen ? '#ffffff' : 'var(--sync-ink)',
            }}
          >
            <Sliders className="w-4 h-4 shrink-0" />
            <span>{t.audio.sound}</span>
          </button>
        </div>
      </aside>

      {/* Main Audio Content Panel */}
      <section className="sync-panel flex-1 rounded-xl p-3 sm:p-4 flex flex-col justify-between min-w-0 overflow-y-auto">
        {soundDrawerOpen ? (
          <div className="h-full flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold" style={{ color: 'var(--sync-ink)' }}>
                {t.audio.soundSettings}
              </h2>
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 items-center">
              {/* Tone Controls */}
              <div className="flex flex-col gap-4">
                {(
                  [
                    { key: 'treble', label: t.audio.treble },
                    { key: 'mid', label: t.audio.midrange },
                    { key: 'bass', label: t.audio.bass },
                  ] as const
                ).map(({ key, label }) => (
                  <div key={key} className="flex items-center gap-3">
                    <span className="w-20 text-sm font-semibold" style={{ color: 'var(--sync-ink)' }}>
                      {label}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateSound({ [key]: Math.max(-7, sound[key] - 1) })}
                      className="sync-press w-11 h-11 rounded-lg border font-bold text-lg"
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
                      className="flex-1 accent-[#105dab]"
                    />
                    <button
                      type="button"
                      onClick={() => updateSound({ [key]: Math.min(7, sound[key] + 1) })}
                      className="sync-press w-11 h-11 rounded-lg border font-bold text-lg"
                      style={{
                        backgroundColor: 'var(--sync-surface-subtle)',
                        borderColor: 'var(--sync-border)',
                        color: 'var(--sync-ink)',
                      }}
                    >
                      +
                    </button>
                    <span
                      className="w-9 text-right font-mono-tabular text-sm font-semibold"
                      style={{ color: 'var(--sync-accent)' }}
                    >
                      {sound[key] > 0 ? `+${sound[key]}` : sound[key]}
                    </span>
                  </div>
                ))}

                <div className="flex items-center justify-between pt-2">
                  <span className="text-sm font-semibold" style={{ color: 'var(--sync-ink)' }}>
                    {t.audio.occupancyMode}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {(['all', 'driver'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => updateSound({ occupancy: mode })}
                        className="sync-press px-4 min-h-[42px] rounded-lg border text-xs font-semibold"
                        style={{
                          backgroundColor:
                            sound.occupancy === mode
                              ? 'var(--sync-accent)'
                              : 'var(--sync-surface-subtle)',
                          borderColor:
                            sound.occupancy === mode ? 'var(--sync-accent)' : 'var(--sync-border)',
                          color: sound.occupancy === mode ? '#ffffff' : 'var(--sync-ink)',
                        }}
                      >
                        {mode === 'all' ? t.audio.allSeats : t.audio.driverFocus}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Cabin Balance / Fade Target Pad */}
              <div className="flex flex-col items-center gap-2">
                <span className="text-xs font-semibold" style={{ color: 'var(--sync-ink)' }}>
                  {t.audio.balanceFade}
                </span>
                <div
                  className="relative w-40 h-40 rounded-2xl border flex items-center justify-center"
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
                  <span className="absolute top-2 text-[11px] font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
                    {t.audio.front}
                  </span>
                  <span className="absolute bottom-2 text-[11px] font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
                    {t.audio.rear}
                  </span>
                  <span className="absolute left-2 text-[11px] font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
                    L
                  </span>
                  <span className="absolute right-2 text-[11px] font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
                    P
                  </span>

                  {/* Crosshair Indicator */}
                  <div
                    className="w-7 h-7 rounded-full border-2 border-white shadow-md transition-transform"
                    style={{
                      backgroundColor: 'var(--sync-accent)',
                      transform: `translate(${sound.balance * 10}px, ${-sound.fade * 10}px)`,
                    }}
                  />
                </div>
                <div className="flex items-center gap-2">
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
          <div className="h-full flex flex-col justify-between gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
                  {audioSource === 'fm' ? t.audio.fmStereo : t.audio.amClear}
                </div>
                <div className="flex items-baseline gap-3 mt-1">
                  <span
                    className="font-display text-4xl sm:text-5xl font-bold tabular-nums tracking-tight"
                    style={{ color: 'var(--sync-ink)' }}
                  >
                    {audioSource === 'fm' ? fmFreq.toFixed(1) : amFreq}
                  </span>
                  <span className="text-base font-bold" style={{ color: 'var(--sync-accent)' }}>
                    {audioSource === 'fm' ? 'MHz' : 'kHz'}
                  </span>
                </div>
                <div className="text-sm sm:text-base font-semibold mt-0.5" style={{ color: 'var(--sync-ink)' }}>
                  {stationInfo.callsign} ·{' '}
                  <span style={{ color: 'var(--sync-ink-muted)' }}>{stationInfo.genre}</span>
                </div>
                <div className="text-xs sm:text-sm" style={{ color: 'var(--sync-ink-muted)' }}>
                  {stationInfo.song}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDirectTuneOpen(true)}
                  className="sync-press flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-lg border text-xs sm:text-sm font-semibold whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                    color: 'var(--sync-ink)',
                  }}
                >
                  <Hash className="w-4 h-4" style={{ color: 'var(--sync-accent)' }} />
                  <span>{t.audio.directTune}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStoreMode((s) => !s)}
                  className="sync-press flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-lg border text-xs sm:text-sm font-semibold whitespace-nowrap"
                  style={{
                    backgroundColor: storeMode ? 'var(--sync-accent)' : 'var(--sync-surface-subtle)',
                    borderColor: storeMode ? 'var(--sync-accent)' : 'var(--sync-border)',
                    color: storeMode ? '#ffffff' : 'var(--sync-ink)',
                  }}
                >
                  <BookmarkPlus className="w-4 h-4" />
                  <span>{storeMode ? t.audio.tapPresetToSave : t.audio.savePreset}</span>
                </button>
              </div>
            </div>

            {/* Frequency Tuning Controls */}
            <div className="sync-my20-joined grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={prevTrackOrStation}
                className="sync-press flex items-center justify-center gap-1.5 min-h-[46px] rounded-lg border text-sm font-semibold"
                style={{
                  backgroundColor: 'var(--sync-surface-subtle)',
                  borderColor: 'var(--sync-border)',
                  color: 'var(--sync-ink)',
                }}
              >
                <SkipBack className="w-4 h-4" />
                <span>{t.audio.seek}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  audioSource === 'fm' ? tuneFm(fmFreq - 0.2) : tuneAm(amFreq - 10)
                }
                className="sync-press flex items-center justify-center gap-1 min-h-[46px] rounded-lg border text-sm font-semibold"
                style={{
                  backgroundColor: 'var(--sync-surface-subtle)',
                  borderColor: 'var(--sync-border)',
                  color: 'var(--sync-ink)',
                }}
              >
                <ChevronLeft className="w-5 h-5" />
                <span>{t.audio.tuneMinus}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  audioSource === 'fm' ? tuneFm(fmFreq + 0.2) : tuneAm(amFreq + 10)
                }
                className="sync-press flex items-center justify-center gap-1 min-h-[46px] rounded-lg border text-sm font-semibold"
                style={{
                  backgroundColor: 'var(--sync-surface-subtle)',
                  borderColor: 'var(--sync-border)',
                  color: 'var(--sync-ink)',
                }}
              >
                <span>{t.audio.tunePlus}</span>
                <ChevronRight className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={nextTrackOrStation}
                className="sync-press flex items-center justify-center gap-1.5 min-h-[46px] rounded-lg border text-sm font-semibold"
                style={{
                  backgroundColor: 'var(--sync-surface-subtle)',
                  borderColor: 'var(--sync-border)',
                  color: 'var(--sync-ink)',
                }}
              >
                <span>{t.audio.seek}</span>
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            {/* Iconic 6-Slot Sync 3 Preset Grid */}
            <div className="grid grid-cols-3 gap-2">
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
                    className="sync-press flex flex-col items-start justify-center px-3.5 py-2.5 min-h-[64px] rounded-xl border text-left"
                    style={{
                      backgroundColor: isTuned
                        ? 'var(--sync-accent)'
                        : 'var(--sync-surface-subtle)',
                      borderColor: storeMode
                        ? 'var(--sync-accent)'
                        : isTuned
                          ? 'var(--sync-accent)'
                          : 'var(--sync-border)',
                      color: isTuned ? '#ffffff' : 'var(--sync-ink)',
                    }}
                  >
                    <div className="flex items-baseline justify-between w-full">
                      <span className="font-display text-xl font-bold tabular-nums">
                        {preset.band === 'fm' ? preset.frequency.toFixed(1) : preset.frequency}
                      </span>
                      <span className="text-[11px] font-semibold opacity-75">P{preset.slot}</span>
                    </div>
                    <span className="text-xs font-medium opacity-85 truncate max-w-full">
                      {storeMode ? t.audio.tapToOverwrite : `${preset.callsign} · ${preset.genre}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          /* STREAMING / BLUETOOTH / USB MEDIA VIEW */
          <div className="h-full flex flex-col gap-2.5 min-h-0">
            {isAndroidApk && !nativeMedia?.hasPermission && (
              <div
                className="flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl border shrink-0"
                style={{
                  backgroundColor: 'var(--sync-accent-soft)',
                  borderColor: 'var(--sync-accent)',
                }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: 'var(--sync-accent)' }} />
                  <span className="text-xs font-medium truncate" style={{ color: 'var(--sync-ink)' }}>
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

            <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            {/* Now Playing Column */}
            <div className="md:col-span-7 flex flex-col justify-between h-full gap-3 min-h-0">
              <div className="flex-1 min-h-0 flex items-center gap-4">
                <div
                  className="h-full max-h-[240px] max-w-[52%] aspect-square rounded-2xl overflow-hidden border shrink-0 shadow-md"
                  style={{
                    borderColor: 'var(--sync-border)',
                    backgroundColor: 'var(--sync-surface-subtle)',
                  }}
                >
                  <img
                    src={currentTrack.coverUrl}
                    alt={currentTrack.album}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1 flex flex-col justify-center gap-1">
                  <div
                    className="flex items-center gap-1.5 text-xs font-semibold mb-0.5"
                    style={{ color: 'var(--sync-accent)' }}
                  >
                    <Disc3 className="w-3.5 h-3.5 shrink-0" />
                    <span className="capitalize truncate">
                      {nativeMedia?.active && nativeMedia.appName
                        ? `${nativeMedia.appName} · ${t.home.liveSuffix}`
                        : `${audioSource} ${t.audio.audioSuffix}`}
                    </span>
                  </div>
                  <h2
                    className="font-display text-lg sm:text-xl font-bold leading-snug line-clamp-2"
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
                  {currentTrack.album && (
                    <div
                      className="text-xs truncate"
                      style={{ color: 'var(--sync-ink-subtle)' }}
                    >
                      {currentTrack.album}
                    </div>
                  )}
                </div>
              </div>

              {/* Full-width Scrubber directly above transport bar (dot-free OEM Sync 3.4 style) */}
              <div className="shrink-0">
                <div className="relative flex items-center h-5 select-none">
                  <div
                    className="w-full h-[3px] rounded-full"
                    style={{ backgroundColor: 'var(--sync-progress-track)' }}
                  />
                  <div
                    className="pointer-events-none absolute left-0 h-[6px] rounded-full transition-[width] duration-150"
                    style={{
                      width: `${progressPct}%`,
                      backgroundColor: 'var(--sync-progress-fill)',
                    }}
                  />
                  <input
                    type="range"
                    min={0}
                    max={currentTrack.durationSec}
                    value={trackElapsedSec}
                    onChange={(e) => seekTrack(Number(e.target.value))}
                    aria-label="Track playback position"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </div>
                <div
                  className="flex items-center justify-between text-xs font-mono-tabular mt-0.5"
                  style={{ color: 'var(--sync-ink-muted)' }}
                >
                  <span>{formatSec(trackElapsedSec)}</span>
                  <span style={{ color: 'var(--sync-ink)' }}>
                    {nativeMedia?.active ? '1/1' : `${currentTrackIndex + 1}/${tracks.length}`}
                  </span>
                  <span>{formatSec(currentTrack.durationSec)}</span>
                </div>
              </div>

              {/* Sync 3 Transport Bar (joined flush glass strip in MY20 skins) */}
              <div className="sync-my20-joined grid grid-cols-5 gap-2">
                <button
                  type="button"
                  onClick={() => setShuffle(!shuffle)}
                  aria-label="Toggle shuffle"
                  className="sync-press flex items-center justify-center min-h-[48px] rounded-xl border"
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
                  className="sync-press flex items-center justify-center min-h-[48px] rounded-xl border"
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
                  className={`sync-press flex items-center justify-center min-h-[48px] rounded-xl ${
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
                  className="sync-press flex items-center justify-center min-h-[48px] rounded-xl border"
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
                  className="sync-press flex items-center justify-center min-h-[48px] rounded-xl border"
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

            {/* Up Next Track Queue */}
            <div
              className="md:col-span-5 h-full flex flex-col border-t md:border-t-0 md:border-l pt-2 md:pt-0 md:pl-3.5 min-h-0"
              style={{ borderColor: 'var(--sync-border)' }}
            >
              <div className="text-xs font-semibold mb-1.5" style={{ color: 'var(--sync-ink-muted)' }}>
                {t.audio.playlistQueue}
              </div>
              <div className="flex flex-col gap-1.5 overflow-y-auto pr-1">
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
                        color: active ? '#ffffff' : 'var(--sync-ink)',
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
            </div>
            </div>
          </div>
        )}
      </section>

      {/* Direct Tune Modal */}
      {directTuneOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div
            className="w-full max-w-xs rounded-2xl border p-4 shadow-2xl"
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
                  className="sync-press h-12 rounded-lg border font-display text-lg font-semibold"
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
              className="sync-press mt-3 w-full h-12 rounded-lg text-sm font-semibold text-white"
              style={{ backgroundColor: 'var(--sync-accent)' }}
            >
              {t.audio.enterFrequency}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
