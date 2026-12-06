import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CloudRain,
  CloudSun,
  Gauge,
  Lock,
  Radio,
  Smartphone,
  Sun,
  Video,
  Wind,
} from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { REAR_CAMERA_IMAGE } from '../data/defaults';

const EQ_FREQS = ['32', '64', '125', '250', '500', '1k', '2k', '4k', '8k', '16k'];

const EQ_PRESETS: Record<string, number[]> = {
  Flat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  Rock: [4, 3, 1, -1, -1, 1, 3, 4, 4, 3],
  Vocal: [-2, -1, 0, 2, 4, 4, 3, 1, 0, -1],
  'Bass Boost': [6, 5, 4, 2, 0, 0, 1, 1, 1, 0],
  Acoustic: [2, 2, 1, 1, 2, 2, 3, 3, 2, 2],
};

export const AppModuleModal: React.FC = () => {
  const {
    activeAppModal,
    setActiveAppModal,
    dspBands,
    setDspBand,
    applyDspPreset,
    connectedDevice,
    settings,
    formatTemp,
    setActiveTab,
  } = useLauncher();

  // OBD2 Live Telemetry
  const [throttle, setThrottle] = useState<number>(22);
  const [rpm, setRpm] = useState<number>(1850);
  const [boost, setBoost] = useState<number>(3.4);

  // Dashcam state
  const [recording, setRecording] = useState<boolean>(true);
  const [clipsLocked, setClipsLocked] = useState<number>(2);
  const [dvrRes, setDvrRes] = useState<'1080p 60fps' | '1440p HDR'>('1440p HDR');

  // Trip Calculator state
  const [tripMiles, setTripMiles] = useState<string>('185');
  const [mpg, setMpg] = useState<string>('26');
  const [fuelPrice, setFuelPrice] = useState<string>('3.49');

  // CarLink mode
  const [projectionMode, setProjectionMode] = useState<'android-auto' | 'carplay'>('android-auto');

  useEffect(() => {
    if (activeAppModal !== 'obd2') return;
    const id = window.setInterval(() => {
      const targetRpm = 780 + throttle * 56;
      const jitter = (Math.random() - 0.5) * 90;
      setRpm(Math.round(targetRpm + jitter));
      setBoost(Number((-6.5 + (throttle / 100) * 24.5 + (Math.random() - 0.5) * 0.4).toFixed(1)));
    }, 280);
    return () => window.clearInterval(id);
  }, [activeAppModal, throttle]);

  if (!activeAppModal) return null;

  const titles: Record<string, string> = {
    obd2: 'Torque OBD2 · Vehicle Gauges',
    equalizer: 'DSP 10-Band Equalizer',
    weather: 'Automotive Weather Radar',
    dashcam: 'DVR Front Dashcam',
    zlink: 'CarLink · Wireless Projection',
    calculator: 'Fuel & Trip Cost Calculator',
  };

  const tripCost =
    ((parseFloat(tripMiles) || 0) / Math.max(1, parseFloat(mpg) || 1)) *
    (parseFloat(fuelPrice) || 0);
  const gallonsUsed = (parseFloat(tripMiles) || 0) / Math.max(1, parseFloat(mpg) || 1);

  return (
    <div
      className="absolute inset-0 z-20 flex flex-col p-3 sm:p-4 overflow-hidden"
      style={{ backgroundColor: 'var(--sync-canvas)' }}
    >
      {/* Module Header */}
      <div className="flex items-center justify-between gap-3 mb-3 shrink-0">
        <button
          type="button"
          onClick={() => setActiveAppModal(null)}
          className="sync-press flex items-center gap-2 px-4 min-h-[44px] rounded-xl border text-sm font-semibold whitespace-nowrap"
          style={{
            backgroundColor: 'var(--sync-surface)',
            borderColor: 'var(--sync-border)',
            color: 'var(--sync-ink)',
          }}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <h2
          className="font-display text-lg sm:text-xl font-bold truncate"
          style={{ color: 'var(--sync-ink)' }}
        >
          {titles[activeAppModal] ?? 'Android App'}
        </h2>

        <div className="w-20 hidden sm:block" />
      </div>

      {/* Module Body */}
      <div className="sync-panel flex-1 rounded-xl p-4 sm:p-5 overflow-y-auto">
        {activeAppModal === 'obd2' && (
          <div className="h-full flex flex-col justify-between gap-5">
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {[
                { label: 'Engine Speed', value: `${rpm}`, unit: 'RPM', pct: Math.min(100, (rpm / 6800) * 100) },
                { label: 'Turbo Boost', value: `${boost > 0 ? '+' : ''}${boost}`, unit: 'PSI', pct: Math.max(0, Math.min(100, ((boost + 10) / 30) * 100)) },
                { label: 'Coolant Temp', value: settings.units === 'metric' ? '90' : '194', unit: settings.units === 'metric' ? '°C' : '°F', pct: 62 },
                { label: 'Battery Voltage', value: '14.2', unit: 'V', pct: 84 },
                { label: 'Oil Pressure', value: '48', unit: 'PSI', pct: 68 },
                { label: 'Instant Economy', value: settings.units === 'metric' ? '8.4' : '28.1', unit: settings.units === 'metric' ? 'L/100' : 'MPG', pct: 74 },
              ].map((g) => (
                <div
                  key={g.label}
                  className="p-4 rounded-xl border flex flex-col justify-between gap-2"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
                      {g.label}
                    </span>
                    <Gauge className="w-4 h-4" style={{ color: 'var(--sync-accent)' }} />
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono-tabular text-3xl font-bold" style={{ color: 'var(--sync-ink)' }}>
                      {g.value}
                    </span>
                    <span className="text-xs font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
                      {g.unit}
                    </span>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--sync-border)' }}>
                    <div
                      className="h-full rounded-full transition-all duration-200"
                      style={{
                        width: `${g.pct}%`,
                        backgroundColor: g.pct > 82 ? 'var(--sync-heat)' : 'var(--sync-accent)',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div
              className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border"
              style={{
                backgroundColor: 'var(--sync-surface-subtle)',
                borderColor: 'var(--sync-border)',
              }}
            >
              <span className="text-sm font-semibold" style={{ color: 'var(--sync-ink)' }}>
                Throttle Pedal Simulation
              </span>
              <input
                type="range"
                min={0}
                max={100}
                value={throttle}
                onChange={(e) => setThrottle(Number(e.target.value))}
                className="flex-1 min-w-[180px] accent-[#105dab]"
              />
              <span className="font-mono-tabular text-sm font-bold w-12 text-right" style={{ color: 'var(--sync-accent)' }}>
                {throttle}%
              </span>
            </div>
          </div>
        )}

        {activeAppModal === 'equalizer' && (
          <div className="h-full flex flex-col justify-between gap-5">
            <div className="flex flex-wrap items-center gap-2">
              {Object.entries(EQ_PRESETS).map(([name, bands]) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => applyDspPreset(bands)}
                  className="sync-press px-4 min-h-[42px] rounded-lg border text-xs sm:text-sm font-semibold"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                    color: 'var(--sync-ink)',
                  }}
                >
                  {name}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 sm:gap-3 flex-1 items-center py-2">
              {EQ_FREQS.map((freq, idx) => (
                <div key={freq} className="flex flex-col items-center gap-2 h-full justify-center">
                  <span className="font-mono-tabular text-xs font-semibold" style={{ color: 'var(--sync-accent)' }}>
                    {dspBands[idx] > 0 ? `+${dspBands[idx]}` : dspBands[idx]}
                  </span>
                  <div className="h-40 flex items-center justify-center">
                    <input
                      type="range"
                      min={-10}
                      max={10}
                      value={dspBands[idx]}
                      onChange={(e) => setDspBand(idx, Number(e.target.value))}
                      aria-label={`${freq} Hz band`}
                      className="w-32 -rotate-90 accent-[#105dab]"
                    />
                  </div>
                  <span className="font-mono-tabular text-[11px] font-medium" style={{ color: 'var(--sync-ink-muted)' }}>
                    {freq}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeAppModal === 'weather' && (
          <div className="h-full flex flex-col justify-between gap-5">
            <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-xl border" style={{ backgroundColor: 'var(--sync-surface-subtle)', borderColor: 'var(--sync-border)' }}>
              <div className="flex items-center gap-4">
                <CloudSun className="w-14 h-14" style={{ color: 'var(--sync-accent)' }} />
                <div>
                  <div className="font-display text-4xl font-bold tabular-nums" style={{ color: 'var(--sync-ink)' }}>
                    {formatTemp(settings.outsideTempF)}
                  </div>
                  <div className="text-sm font-medium" style={{ color: 'var(--sync-ink-muted)' }}>
                    Partly Cloudy · Dearborn Metro
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-6 text-sm">
                <div>
                  <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>Road Visibility</div>
                  <div className="font-semibold" style={{ color: 'var(--sync-ink)' }}>10 mi Clear</div>
                </div>
                <div>
                  <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>Wind</div>
                  <div className="font-semibold flex items-center gap-1" style={{ color: 'var(--sync-ink)' }}>
                    <Wind className="w-4 h-4" /> 9 mph SW
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                { day: 'Today', high: 66, low: 52, cond: 'Partly Cloudy', Icon: CloudSun },
                { day: 'Sat', high: 71, low: 54, cond: 'Sunny', Icon: Sun },
                { day: 'Sun', high: 68, low: 51, cond: 'Clear', Icon: Sun },
                { day: 'Mon', high: 61, low: 48, cond: 'Light Rain', Icon: CloudRain },
                { day: 'Tue', high: 64, low: 49, cond: 'Partly Cloudy', Icon: CloudSun },
              ].map(({ day, high, low, cond, Icon }) => (
                <div
                  key={day}
                  className="p-4 rounded-xl border flex flex-col items-center gap-2 text-center"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                  }}
                >
                  <span className="text-sm font-bold" style={{ color: 'var(--sync-ink)' }}>{day}</span>
                  <Icon className="w-7 h-7" style={{ color: 'var(--sync-accent)' }} />
                  <span className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>{cond}</span>
                  <span className="text-sm font-semibold tabular-nums" style={{ color: 'var(--sync-ink)' }}>
                    {formatTemp(high)} / {formatTemp(low)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeAppModal === 'dashcam' && (
          <div className="h-full grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-8 relative rounded-xl overflow-hidden border bg-black min-h-[220px]" style={{ borderColor: 'var(--sync-border)' }}>
              <img
                src={REAR_CAMERA_IMAGE}
                alt="Front DVR camera preview"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute top-3 left-3 px-3 py-1.5 rounded-lg bg-black/75 text-white text-xs font-mono-tabular flex items-center gap-2">
                <Video className="w-4 h-4 text-red-500" />
                <span>{recording ? 'REC · Loop 3m' : 'PAUSED'}</span>
                <span>·</span>
                <span>{dvrRes}</span>
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col justify-between gap-3">
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => setRecording((r) => !r)}
                  className="sync-press w-full min-h-[50px] rounded-xl text-sm font-bold text-white"
                  style={{ backgroundColor: recording ? 'var(--sync-danger)' : 'var(--sync-accent)' }}
                >
                  {recording ? 'Stop Recording' : 'Start Loop Recording'}
                </button>
                <button
                  type="button"
                  onClick={() => setClipsLocked((c) => c + 1)}
                  className="sync-press w-full flex items-center justify-center gap-2 min-h-[50px] rounded-xl border text-sm font-semibold"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                    color: 'var(--sync-ink)',
                  }}
                >
                  <Lock className="w-4 h-4" style={{ color: 'var(--sync-accent)' }} />
                  <span>Lock Incident Clip ({clipsLocked})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDvrRes((r) => (r === '1440p HDR' ? '1080p 60fps' : '1440p HDR'))}
                  className="sync-press w-full min-h-[48px] rounded-xl border text-sm font-semibold"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                    color: 'var(--sync-ink)',
                  }}
                >
                  Quality: {dvrRes}
                </button>
              </div>
              <div className="p-3 rounded-xl border text-xs" style={{ backgroundColor: 'var(--sync-surface-subtle)', borderColor: 'var(--sync-border)', color: 'var(--sync-ink-muted)' }}>
                SD Storage: 74 GB free of 128 GB · G-Sensor Medium
              </div>
            </div>
          </div>
        )}

        {activeAppModal === 'zlink' && (
          <div className="h-full flex flex-col items-center justify-center gap-5 text-center max-w-xl mx-auto">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center text-white"
              style={{ backgroundColor: 'var(--sync-accent)' }}
            >
              <Smartphone className="w-8 h-8" />
            </div>
            <div>
              <h3 className="font-display text-2xl font-bold" style={{ color: 'var(--sync-ink)' }}>
                Wireless Phone Projection
              </h3>
              <p className="text-sm mt-1" style={{ color: 'var(--sync-ink-muted)' }}>
                {connectedDevice
                  ? `${connectedDevice.name} paired via Bluetooth & 5 GHz Wi-Fi Direct.`
                  : 'Connect a phone in Phone → Devices to enable wireless projection.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 w-full">
              {(['android-auto', 'carplay'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setProjectionMode(m)}
                  className="sync-press min-h-[54px] rounded-xl border text-sm font-bold"
                  style={{
                    backgroundColor:
                      projectionMode === m ? 'var(--sync-accent)' : 'var(--sync-surface-subtle)',
                    borderColor:
                      projectionMode === m ? 'var(--sync-accent)' : 'var(--sync-border)',
                    color: projectionMode === m ? '#ffffff' : 'var(--sync-ink)',
                  }}
                >
                  {m === 'android-auto' ? 'Android Auto Wireless' : 'Apple CarPlay Wireless'}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setActiveAppModal(null);
                  setActiveTab('nav');
                }}
                className="sync-press px-5 min-h-[48px] rounded-xl text-sm font-semibold text-white"
                style={{ backgroundColor: 'var(--sync-accent)' }}
              >
                Launch Projected Navigation
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveAppModal(null);
                  setActiveTab('audio');
                }}
                className="sync-press flex items-center gap-2 px-5 min-h-[48px] rounded-xl border text-sm font-semibold"
                style={{
                  backgroundColor: 'var(--sync-surface-subtle)',
                  borderColor: 'var(--sync-border)',
                  color: 'var(--sync-ink)',
                }}
              >
                <Radio className="w-4 h-4" />
                <span>Media Controls</span>
              </button>
            </div>
          </div>
        )}

        {activeAppModal === 'calculator' && (
          <div className="max-w-lg mx-auto flex flex-col gap-4 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="flex flex-col gap-1 text-xs font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
                Distance (mi)
                <input
                  type="number"
                  value={tripMiles}
                  onChange={(e) => setTripMiles(e.target.value)}
                  className="min-h-[48px] px-3 rounded-xl border text-lg font-mono-tabular font-bold"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                    color: 'var(--sync-ink)',
                  }}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
                Vehicle MPG
                <input
                  type="number"
                  value={mpg}
                  onChange={(e) => setMpg(e.target.value)}
                  className="min-h-[48px] px-3 rounded-xl border text-lg font-mono-tabular font-bold"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                    color: 'var(--sync-ink)',
                  }}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
                Fuel Price ($/gal)
                <input
                  type="number"
                  step="0.01"
                  value={fuelPrice}
                  onChange={(e) => setFuelPrice(e.target.value)}
                  className="min-h-[48px] px-3 rounded-xl border text-lg font-mono-tabular font-bold"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                    color: 'var(--sync-ink)',
                  }}
                />
              </label>
            </div>

            <div
              className="grid grid-cols-2 gap-4 p-5 rounded-xl border"
              style={{
                backgroundColor: 'var(--sync-surface-subtle)',
                borderColor: 'var(--sync-border)',
              }}
            >
              <div>
                <div className="text-xs font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
                  Estimated Fuel Needed
                </div>
                <div className="font-mono-tabular text-3xl font-bold mt-1" style={{ color: 'var(--sync-ink)' }}>
                  {gallonsUsed.toFixed(1)} gal
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
                  Estimated Trip Cost
                </div>
                <div className="font-mono-tabular text-3xl font-bold mt-1" style={{ color: 'var(--sync-accent)' }}>
                  ${tripCost.toFixed(2)}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
