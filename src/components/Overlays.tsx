import React, { useState } from 'react';
import { Minus, Plus, Volume2, VolumeX, X } from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { REAR_CAMERA_IMAGE } from '../data/defaults';

export const VolumeRingOverlay: React.FC = () => {
  const {
    volume,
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

  const pct = muted ? 0 : (volume / 30) * 100;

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
            color: muted ? '#ffffff' : 'var(--sync-accent)',
          }}
        >
          {muted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>

        <div className="flex-1 flex flex-col gap-1 min-w-0">
          <div className="flex items-center justify-between text-[11px] font-semibold">
            <span style={{ color: 'var(--sync-ink-muted)' }}>
              {muted ? t.overlays.muted : t.overlays.audio}
            </span>
            <span className="font-mono-tabular" style={{ color: 'var(--sync-ink)' }}>
              {muted ? '0' : volume} / 30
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
              max={30}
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
      className="absolute top-14 right-4 z-50 w-[224px] flex flex-col items-center gap-3 p-4 rounded-2xl border shadow-xl"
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
          {muted ? (
            <VolumeX className="w-5 h-5 mb-0.5 shrink-0" style={{ color: 'var(--sync-danger)' }} />
          ) : (
            <Volume2 className="w-5 h-5 mb-0.5 shrink-0" style={{ color: 'var(--sync-accent)' }} />
          )}
          <span
            className="font-display text-3xl font-bold tabular-nums leading-none"
            style={{ color: 'var(--sync-ink)' }}
          >
            {muted ? '0' : volume}
          </span>
          <span className="text-[11px] font-medium mt-1" style={{ color: 'var(--sync-ink-muted)' }}>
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
            color: muted ? '#ffffff' : 'var(--sync-ink)',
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
  const { calmScreen, setCalmScreen, now, settings, formatWeatherTemp, lang, t } = useLauncher();

  if (!calmScreen) return null;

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

  return (
    <button
      type="button"
      onClick={() => setCalmScreen(false)}
      className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black text-zinc-200 cursor-pointer"
      aria-label="Exit Calm Screen"
    >
      <div className="flex flex-col items-center gap-3 px-6 text-center">
        <span className="font-display text-6xl sm:text-8xl font-semibold tracking-tight tabular-nums text-zinc-100">
          {timeString}
        </span>
        <div className="flex items-center gap-3 text-base sm:text-lg text-zinc-400">
          <span className="capitalize">{dateString}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{formatWeatherTemp(settings.outsideTempF)}</span>
        </div>
        <span className="mt-10 text-xs text-zinc-500">{t.overlays.tapToWake}</span>
      </div>
    </button>
  );
};

export const ReverseCameraOverlay: React.FC = () => {
  const { reverseCamOpen, setReverseCamOpen, t } = useLauncher();
  const [steerAngle, setSteerAngle] = useState<number>(0); // -30 to +30 deg
  const [zoomedHitch, setZoomedHitch] = useState<boolean>(false);

  if (!reverseCamOpen) return null;

  const bend = steerAngle * 4.5;

  return (
    <div className="absolute inset-0 z-50 flex flex-col bg-black text-white">
      {/* Camera Feed */}
      <div className="relative flex-1 overflow-hidden">
        <img
          src={REAR_CAMERA_IMAGE}
          alt="Rear backup camera view"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transition-transform duration-200"
          style={{ transform: zoomedHitch ? 'scale(1.45) translateY(-10%)' : 'scale(1)' }}
        />

        {/* Top Warning Strip (Authentic Ford Backup Camera Banner) */}
        <div className="absolute top-0 inset-x-0 flex items-center justify-between px-5 py-3 bg-gradient-to-b from-black/80 via-black/45 to-transparent">
          <div className="flex items-center gap-3">
            <span className="text-sm sm:text-base font-semibold tracking-tight text-white">
              {t.overlays.checkSurroundings}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setZoomedHitch((z) => !z)}
              className="sync-press px-3.5 min-h-[44px] rounded-lg border border-white/30 bg-black/60 text-sm font-semibold whitespace-nowrap"
            >
              {zoomedHitch ? t.overlays.normalView : t.overlays.hitchZoom}
            </button>
            <button
              type="button"
              onClick={() => setReverseCamOpen(false)}
              className="sync-press flex items-center gap-1.5 px-4 min-h-[44px] rounded-lg bg-[#105dab] text-sm font-semibold whitespace-nowrap"
            >
              <X className="w-4 h-4" />
              {t.overlays.exitReverse}
            </button>
          </div>
        </div>

        {/* Dynamic Predictive Steering Trajectory Lines */}
        <svg
          viewBox="0 0 1000 560"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 w-full h-full"
        >
          {/* Fixed Outer Distance Guides (Green -> Amber -> Red) */}
          <path
            d="M 270 555 L 360 330 M 730 555 L 640 330"
            stroke="#22c55e"
            strokeWidth="5"
            fill="none"
            opacity="0.7"
          />
          <path
            d="M 300 480 L 700 480"
            stroke="#ef4444"
            strokeWidth="4"
            strokeDasharray="16 10"
            opacity="0.85"
          />
          <path
            d="M 332 405 L 668 405"
            stroke="#eab308"
            strokeWidth="3.5"
            strokeDasharray="14 10"
            opacity="0.85"
          />
          <path
            d="M 360 335 L 640 335"
            stroke="#22c55e"
            strokeWidth="3"
            opacity="0.75"
          />

          {/* Dynamic Curved Steering Path */}
          <path
            d={`M 295 555 Q ${340 + bend * 0.5} 430 ${385 + bend} 315`}
            stroke="#ffffff"
            strokeWidth="5"
            fill="none"
            opacity="0.92"
          />
          <path
            d={`M 705 555 Q ${660 + bend * 0.5} 430 ${615 + bend} 315`}
            stroke="#ffffff"
            strokeWidth="5"
            fill="none"
            opacity="0.92"
          />
          {/* Centerline Hitch Guide */}
          <path
            d={`M 500 555 Q ${500 + bend * 0.5} 430 ${500 + bend} 315`}
            stroke="#38bdf8"
            strokeWidth="3"
            strokeDasharray="10 10"
            fill="none"
            opacity="0.85"
          />
        </svg>

        {/* Top-Right Ford Park Pilot Overhead Vehicle Radar Graphic */}
        <div className="hidden sm:flex flex-col items-center justify-center absolute top-16 right-5 w-28 py-3 px-2 rounded-xl bg-black/70 border border-white/20">
          <span className="text-[11px] font-medium text-slate-300 mb-2">{t.overlays.parkAid}</span>
          <svg viewBox="0 0 80 120" className="w-16 h-24">
            <rect x="20" y="18" width="40" height="72" rx="10" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" />
            <rect x="25" y="30" width="30" height="16" rx="3" fill="#334155" />
            <rect x="26" y="66" width="28" height="12" rx="2" fill="#334155" />
            {/* Rear Sonar Arcs */}
            <path d="M 22 97 Q 40 104 58 97" stroke="#22c55e" strokeWidth="4" fill="none" strokeLinecap="round" />
            <path d="M 16 106 Q 40 115 64 106" stroke="#22c55e" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.65" />
          </svg>
          <span className="text-[11px] text-emerald-400 font-semibold mt-1">{t.overlays.clear}</span>
        </div>

        {/* Interactive Steering Angle Test Slider */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-4 px-5 py-2.5 rounded-xl bg-black/75 border border-white/20">
          <span className="text-xs font-medium text-slate-300 whitespace-nowrap">{t.overlays.steeringWheel}</span>
          <input
            type="range"
            min={-30}
            max={30}
            value={steerAngle}
            onChange={(e) => setSteerAngle(Number(e.target.value))}
            aria-label="Simulate steering wheel angle"
            className="w-40 sm:w-56 accent-[#1c7ed6]"
          />
          <span className="text-xs font-mono-tabular text-white w-10 text-right">
            {steerAngle > 0 ? `+${steerAngle}°` : `${steerAngle}°`}
          </span>
        </div>
      </div>
    </div>
  );
};
