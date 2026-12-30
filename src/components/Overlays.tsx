import React from 'react';
import { Minus, Music2, Plus, Radio, Snowflake } from 'lucide-react';
import { useLauncher, useClock, useNav } from '../context/LauncherContext';
import { SpeakerIcon, soundLevelOf } from './SoundWaves';

export const VolumeRingOverlay: React.FC = () => {
  const {
    volume,
    volumeMax,
    muted,
    volumeOverlayVisible,
    adjustVolume,
    setVolumeDirect,
    toggleMute,
    settings,
    isAndroidApk,
    t,
  } = useLauncher();

  if (!volumeOverlayVisible) return null;
  if (isAndroidApk && settings.volumeControlMode === 'system') return null;

  const soundLevel = soundLevelOf(volume, volumeMax, muted);
  const pct = muted ? 0 : (volume / volumeMax) * 100;

  // Web preview representation of the horizontal Android system volume bar
  if (settings.volumeControlMode === 'system') {
    return (
      <div
        role="dialog"
        aria-label="System audio volume"
        className="absolute top-14 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-xl border shadow-xl w-[288px] sm:w-[308px]"
        style={{
          backgroundColor: 'var(--sync-surface-raised)',
          borderColor: 'var(--sync-border-strong)',
        }}
      >
        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? t.overlays.unmute : t.overlays.mute}
          className="sync-press flex items-center justify-center w-9 h-9 rounded-lg border shrink-0"
          style={{
            backgroundColor: muted ? 'var(--sync-danger)' : 'var(--sync-surface-subtle)',
            borderColor: muted ? 'var(--sync-danger)' : 'var(--sync-border)',
            color: muted ? 'var(--sync-on-color)' : 'var(--sync-accent)',
          }}
        >
          <SpeakerIcon level={soundLevel} className="w-[1.34rem] h-[1.34rem]" />
        </button>

        <div className="flex-1 flex flex-col gap-1 min-w-0">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span style={{ color: 'var(--sync-ink-muted)' }}>
              {muted ? t.overlays.muted : t.overlays.audio}
            </span>
            <span className="font-mono-tabular" style={{ color: 'var(--sync-ink)' }}>
              {muted ? '0' : volume} / {volumeMax}
            </span>
          </div>
          <div className="relative flex items-center h-5 select-none">
            <div
              className="w-full h-[3px] rounded-full"
              style={{ backgroundColor: 'var(--sync-progress-track)' }}
            />
            <div
              className="pointer-events-none absolute left-0 h-[6px] rounded-full transition-[width] duration-100"
              style={{
                width: `${pct}%`,
                backgroundColor: muted ? 'var(--sync-danger)' : 'var(--sync-progress-fill)',
              }}
            />
            <input
              type="range"
              min={0}
              max={volumeMax}
              value={muted ? 0 : volume}
              onChange={(e) => setVolumeDirect(Number(e.target.value))}
              aria-label="System audio volume"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </div>
        </div>
      </div>
    );
  }

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div
      role="dialog"
      aria-label="Audio volume"
      className="absolute top-14 right-4 z-50 w-[16rem] flex flex-col items-center gap-3 p-4 rounded-2xl border shadow-xl"
      style={{
        backgroundColor: 'var(--sync-surface-raised)',
        borderColor: 'var(--sync-border-strong)',
      }}
    >
      <div className="relative w-36 h-36 flex items-center justify-center">
        <svg className="w-36 h-36 -rotate-90" viewBox="0 0 140 140">
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="var(--sync-border)"
            strokeWidth="10"
          />
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke={muted ? 'var(--sync-danger)' : 'var(--sync-accent)'}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 140ms ease' }}
          />
        </svg>
        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? t.overlays.unmute : t.overlays.mute}
          className="absolute inset-0 flex flex-col items-center justify-center cursor-pointer"
        >
          <SpeakerIcon
            level={soundLevel}
            className="w-[1.6rem] h-[1.6rem] mb-0.5 shrink-0"
            style={{ color: muted ? 'var(--sync-danger)' : 'var(--sync-accent)' }}
          />
          <span
            className="font-display text-3xl font-bold tabular-nums leading-none"
            style={{ color: 'var(--sync-ink)' }}
          >
            {muted ? '0' : volume}
          </span>
          <span className="text-xs font-medium mt-1" style={{ color: 'var(--sync-ink-muted)' }}>
            {muted ? t.overlays.muted : t.overlays.audio}
          </span>
        </button>
      </div>

      <div className="w-full flex items-center gap-2">
        <button
          type="button"
          onClick={() => adjustVolume(-2)}
          aria-label="Decrease volume"
          className="sync-press flex items-center justify-center w-11 h-11 shrink-0 rounded-lg border"
          style={{
            backgroundColor: 'var(--sync-surface-subtle)',
            borderColor: 'var(--sync-border)',
            color: 'var(--sync-ink)',
          }}
        >
          <Minus className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={toggleMute}
          className="sync-press flex-1 min-w-0 px-2 h-11 rounded-lg border text-xs font-semibold whitespace-nowrap truncate"
          style={{
            backgroundColor: muted ? 'var(--sync-danger)' : 'var(--sync-surface-subtle)',
            borderColor: muted ? 'var(--sync-danger)' : 'var(--sync-border)',
            color: muted ? 'var(--sync-on-color)' : 'var(--sync-ink)',
          }}
        >
          {muted ? t.overlays.unmute : t.overlays.mute}
        </button>
        <button
          type="button"
          onClick={() => adjustVolume(2)}
          aria-label="Increase volume"
          className="sync-press flex items-center justify-center w-11 h-11 shrink-0 rounded-lg border"
          style={{
            backgroundColor: 'var(--sync-surface-subtle)',
            borderColor: 'var(--sync-border)',
            color: 'var(--sync-ink)',
          }}
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

export const CalmScreenOverlay: React.FC = () => {
  const { calmScreen } = useLauncher();
  return calmScreen ? <CalmScreen /> : null;
};

const CalmScreen: React.FC = () => {
  const {
    setCalmScreen,
    settings,
    outsideTempF,
    formatWeatherTemp,
    formatSpeed,
    audioSource,
    isPlaying,
    currentTrack,
    nothingPlaying,
    fmFreq,
    amFreq,
    stationInfo,
    activeNetRadioStation,
    netRadioNowPlaying,
    lang,
    t,
  } = useLauncher();
  const now = useClock();
  const { nav } = useNav();

  const locale = lang === 'pl' ? 'pl-PL' : 'en-US';
  const timeString = now.toLocaleTimeString(locale, {
    hour: settings.clock24h ? '2-digit' : 'numeric',
    minute: '2-digit',
    hour12: !settings.clock24h,
  });

  const dateString = now.toLocaleDateString(locale, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const outsideTempC = (outsideTempF - 32) * (5 / 9);
  const isFrostRisk = outsideTempC <= 3.4;
  const speed = formatSpeed(nav.speedMph);
  const isRadioSource = audioSource === 'netradio' || audioSource === 'fm' || audioSource === 'am';

  const nowPlayingText =
    audioSource === 'netradio'
      ? netRadioNowPlaying
        ? `${activeNetRadioStation.name} · ${
            netRadioNowPlaying.artist
              ? `${netRadioNowPlaying.artist} – ${netRadioNowPlaying.title}`
              : netRadioNowPlaying.title
          }`
        : `${activeNetRadioStation.name} · ${activeNetRadioStation.genre}`
      : audioSource === 'fm' || audioSource === 'am'
        ? `${audioSource === 'fm' ? `${fmFreq.toFixed(1)} FM` : `${amFreq} AM`} · ${stationInfo.callsign}`
        : [currentTrack.title, currentTrack.artist].filter(Boolean).join(' · ');

  return (
    <button
      type="button"
      onClick={() => setCalmScreen(false)}
      className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black text-zinc-200 cursor-pointer select-none"
      aria-label="Exit Calm Screen"
    >
      <div className="flex flex-col items-center gap-3 px-6 text-center max-w-2xl w-full">
        <span className="font-display text-6xl sm:text-8xl font-semibold tracking-tight tabular-nums text-zinc-100 leading-none">
          {timeString}
        </span>

        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-base sm:text-lg text-zinc-400">
          <span className="capitalize">{dateString}</span>
          <span aria-hidden="true" className="text-zinc-600">·</span>
          <span
            className="inline-flex items-center gap-1 tabular-nums"
            style={{ color: isFrostRisk ? '#7dd3fc' : undefined }}
          >
            {isFrostRisk && <Snowflake className="w-4 h-4 shrink-0" />}
            <span>{formatWeatherTemp(outsideTempF)}</span>
          </span>
          <span aria-hidden="true" className="text-zinc-600">·</span>
          <span className="font-mono-tabular text-zinc-300 font-semibold">
            {speed.value}{' '}
            <span className="text-sm font-normal text-zinc-500">{speed.unit}</span>
          </span>
        </div>

        {!nothingPlaying && (
          <div
            className={`mt-4 inline-flex items-center gap-2 max-w-full px-4 py-1.5 rounded-full border border-zinc-800/80 bg-zinc-950/80 text-xs sm:text-sm ${
              isPlaying ? 'text-zinc-300' : 'text-zinc-500'
            }`}
          >
            {isRadioSource ? (
              <Radio className="w-3.5 h-3.5 shrink-0 text-sky-400/80" />
            ) : (
              <Music2 className="w-3.5 h-3.5 shrink-0 text-sky-400/80" />
            )}
            <span className="truncate">{nowPlayingText}</span>
          </div>
        )}

        <span className="mt-8 text-xs text-zinc-600">{t.overlays.tapToWake}</span>
      </div>
    </button>
  );
};
