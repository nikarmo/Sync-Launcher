import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CloudRain,
  Crosshair,
  Droplets,
  Eye,
  Gauge,
  Loader2,
  Lock,
  MapPin,
  Radio,
  RefreshCw,
  Search,
  Smartphone,
  Snowflake,
  Video,
  Wind,
} from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { REAR_CAMERA_IMAGE } from '../data/defaults';
import {
  describeRainSummary,
  describeWmoCode,
  formatPrecipAmount,
  formatSnowAmount,
  formatVisibility,
  formatWind,
  OpenMeteoCityResult,
  searchOpenMeteoCities,
} from '../services/openMeteo';
import { WeatherGlyph } from './WeatherGlyph';
import { RainTempChart } from './RainTempChart';
import { ShareQrCode } from './ShareQrCode';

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
    formatWeatherTemp,
    setActiveTab,
    weather,
    weatherLoading,
    weatherError,
    refreshWeather,
    setWeatherCity,
    useGpsForWeather,
    lang,
    t,
  } = useLauncher();

  // Weather city search state
  const [cityQuery, setCityQuery] = useState<string>('');
  const [cityResults, setCityResults] = useState<OpenMeteoCityResult[]>([]);
  const [citySearching, setCitySearching] = useState<boolean>(false);

  // OBD2 Live Telemetry
  const [throttle, setThrottle] = useState<number>(22);
  const [rpm, setRpm] = useState<number>(1850);
  const [boost, setBoost] = useState<number>(3.4);

  // Dashcam state
  const [recording, setRecording] = useState<boolean>(true);
  const [clipsLocked, setClipsLocked] = useState<number>(2);
  const [dvrRes, setDvrRes] = useState<'1080p 60fps' | '1440p HDR'>('1440p HDR');

  // Trip Calculator state
  const [tripDist, setTripDist] = useState<string>('240');
  const [consumption, setConsumption] = useState<string>('7.5');
  const [fuelPrice, setFuelPrice] = useState<string>('6.45');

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

  useEffect(() => {
    if (activeAppModal !== 'weather') return;
    const trimmed = cityQuery.trim();
    if (trimmed.length < 2) {
      setCityResults([]);
      setCitySearching(false);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setCitySearching(true);
      try {
        const results = await searchOpenMeteoCities(trimmed, lang);
        if (!cancelled) setCityResults(results);
      } catch {
        if (!cancelled) setCityResults([]);
      } finally {
        if (!cancelled) setCitySearching(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [activeAppModal, cityQuery, lang]);

  if (!activeAppModal) return null;
  if (activeAppModal === 'phone-qr') return <ShareQrCode onClose={() => setActiveAppModal(null)} />;

  const isMetric = settings.units === 'metric';
  const distVal = parseFloat(tripDist) || 0;
  const consVal = Math.max(0.1, parseFloat(consumption) || 0.1);
  const priceVal = parseFloat(fuelPrice) || 0;
  const fuelNeeded = isMetric ? (distVal / 100) * consVal : distVal / consVal;
  const tripCost = fuelNeeded * priceVal;

  return (
    <div
      className="absolute inset-0 z-20 flex flex-col p-3 sm:p-4 low:p-2 overflow-hidden"
      style={{ backgroundColor: 'var(--sync-canvas)' }}
    >
      {/* Module Header */}
      <div className="flex items-center justify-between gap-3 mb-3 low:mb-2 shrink-0">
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
          <span>{t.common.back}</span>
        </button>

        <h2
          className="font-display text-lg sm:text-xl font-bold truncate"
          style={{ color: 'var(--sync-ink)' }}
        >
          {t.modals.titles[activeAppModal] ?? 'Android'}
        </h2>

        <div className="w-20 hidden sm:block" />
      </div>

      {/* Module Body */}
      <div className="sync-panel flex-1 rounded-xl p-4 sm:p-5 low:p-2.5 overflow-y-auto">
        {activeAppModal === 'obd2' && (
          <div className="h-full flex flex-col justify-between gap-5">
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {[
                { label: t.modals.obd.engineSpeed, value: `${rpm}`, unit: 'RPM', pct: Math.min(100, (rpm / 6800) * 100) },
                { label: t.modals.obd.turboBoost, value: `${boost > 0 ? '+' : ''}${boost}`, unit: isMetric ? 'BAR' : 'PSI', pct: Math.max(0, Math.min(100, ((boost + 10) / 30) * 100)) },
                { label: t.modals.obd.coolantTemp, value: isMetric ? '90' : '194', unit: isMetric ? '°C' : '°F', pct: 62 },
                { label: t.modals.obd.batteryVoltage, value: '14.2', unit: 'V', pct: 84 },
                { label: t.modals.obd.oilPressure, value: '48', unit: 'PSI', pct: 68 },
                { label: t.modals.obd.instantEconomy, value: isMetric ? '8.4' : '28.1', unit: isMetric ? 'L/100' : 'MPG', pct: 74 },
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
                {t.modals.obd.throttleSim}
              </span>
              <input
                type="range"
                min={0}
                max={100}
                value={throttle}
                onChange={(e) => setThrottle(Number(e.target.value))}
                className="flex-1 min-w-[180px] accent-[var(--sync-accent)]"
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
                  {t.modals.eqPresets[name] ?? name}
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
                      aria-label={`${freq} Hz`}
                      className="w-32 -rotate-90 accent-[var(--sync-accent)]"
                    />
                  </div>
                  <span className="font-mono-tabular text-xs font-medium" style={{ color: 'var(--sync-ink-muted)' }}>
                    {freq}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeAppModal === 'weather' && (() => {
          const wmo = describeWmoCode(
            weather?.current.weatherCode ?? 2,
            weather?.current.isDay ?? true,
            lang
          );
          const visStr = formatVisibility(
            weather?.current.visibilityMeters ?? null,
            settings.units,
            lang
          );
          const windStr = formatWind(
            weather?.current.windMph ?? 0,
            weather?.current.windCompass ?? 'SW',
            settings.units
          );
          const daily = weather?.daily ?? [];
          const rainTimeline = weather?.rainTimeline ?? [];
          const rainSummary = describeRainSummary(rainTimeline, settings.units, lang);

          return (
            <div className="flex flex-col gap-3 pb-1">
              {/* City Search + GPS + Refresh Bar */}
              <div className="relative flex flex-wrap items-center gap-2 shrink-0">
                <div className="relative flex-1 min-w-[200px]">
                  <Search
                    className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--sync-ink-muted)' }}
                  />
                  <input
                    type="text"
                    value={cityQuery}
                    onChange={(e) => setCityQuery(e.target.value)}
                    placeholder={t.modals.weather.searchCityPlaceholder}
                    className="w-full min-h-[42px] pl-9 pr-3 rounded-lg border text-sm focus:outline-none"
                    style={{
                      backgroundColor: 'var(--sync-surface-subtle)',
                      borderColor: 'var(--sync-border)',
                      color: 'var(--sync-ink)',
                    }}
                  />
                  {(citySearching || cityResults.length > 0) && (
                    <div
                      className="absolute left-0 right-0 top-[46px] z-30 rounded-xl border shadow-xl overflow-hidden"
                      style={{
                        backgroundColor: 'var(--sync-surface-raised)',
                        borderColor: 'var(--sync-border-strong)',
                      }}
                    >
                      {citySearching && (
                        <div
                          className="flex items-center gap-2 px-3 py-2.5 text-xs"
                          style={{ color: 'var(--sync-ink-muted)' }}
                        >
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>{t.modals.weather.searchingCities}</span>
                        </div>
                      )}
                      {cityResults.map((c) => {
                        const fullLabel = [c.name, c.admin1, c.country].filter(Boolean).join(', ');
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              setWeatherCity(c.admin1 ? `${c.name}, ${c.admin1}` : c.name, c.latitude, c.longitude);
                              setCityQuery('');
                              setCityResults([]);
                            }}
                            className="sync-press w-full flex items-center gap-2 px-3 py-2.5 text-left text-sm border-b last:border-b-0 hover:opacity-85"
                            style={{
                              borderColor: 'var(--sync-border)',
                              color: 'var(--sync-ink)',
                            }}
                          >
                            <MapPin className="w-4 h-4 shrink-0" style={{ color: 'var(--sync-accent)' }} />
                            <span className="truncate font-medium">{fullLabel}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={useGpsForWeather}
                  className="sync-press flex items-center gap-1.5 px-3 min-h-[42px] rounded-lg border text-xs font-semibold whitespace-nowrap"
                  style={{
                    backgroundColor: settings.weatherLocation.useGps
                      ? 'var(--sync-accent)'
                      : 'var(--sync-surface-subtle)',
                    borderColor: settings.weatherLocation.useGps
                      ? 'var(--sync-accent)'
                      : 'var(--sync-border)',
                    color: settings.weatherLocation.useGps ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                  }}
                >
                  <Crosshair className="w-4 h-4" />
                  <span>{t.modals.weather.useGps}</span>
                </button>

                <button
                  type="button"
                  onClick={refreshWeather}
                  className="sync-press flex items-center gap-1.5 px-3 min-h-[42px] rounded-lg border text-xs font-semibold whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                    color: 'var(--sync-ink)',
                  }}
                >
                  <RefreshCw className={`w-4 h-4 ${weatherLoading ? 'animate-spin' : ''}`} />
                  <span>{t.common.refresh}</span>
                </button>
              </div>

              {/* Current Live Weather Banner */}
              <div
                className="shrink-0 flex flex-wrap items-center justify-between gap-4 p-3.5 rounded-xl border"
                style={{
                  backgroundColor: 'var(--sync-surface-subtle)',
                  borderColor: 'var(--sync-border)',
                }}
              >
                <div className="flex items-center gap-3.5">
                  <WeatherGlyph
                    iconKey={wmo.iconKey}
                    className="w-11 h-11 shrink-0"
                    style={{ color: 'var(--sync-accent)' }}
                  />
                  <div>
                    <div className="flex items-baseline gap-2.5">
                      <span
                        className="font-display text-3xl sm:text-4xl font-bold tabular-nums"
                        style={{ color: 'var(--sync-ink)' }}
                      >
                        {formatWeatherTemp(weather?.current.tempF ?? settings.outsideTempF)}
                      </span>
                      <span className="text-xs font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
                        {t.home.feelsLike} {formatWeatherTemp(weather?.current.feelsLikeF ?? settings.outsideTempF)}
                      </span>
                    </div>
                    <div className="text-sm font-medium" style={{ color: 'var(--sync-ink-muted)' }}>
                      {wmo.label} · {weather?.locationName ?? settings.weatherLocation.name}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-sm">
                  <div>
                    <div className="text-xs flex items-center gap-1" style={{ color: 'var(--sync-ink-muted)' }}>
                      {(weather?.current.snowfallCmNow ?? 0) >= 0.05 ? (
                        <Snowflake className="w-3.5 h-3.5" style={{ color: '#38bdf8' }} />
                      ) : (
                        <CloudRain className="w-3.5 h-3.5" />
                      )}{' '}
                      {t.home.rainNow}
                    </div>
                    <div className="font-semibold tabular-nums" style={{ color: 'var(--sync-ink)' }}>
                      {(weather?.current.snowfallCmNow ?? 0) >= 0.05
                        ? `${formatSnowAmount(weather?.current.snowfallCmNow ?? 0, settings.units, true)} · ${weather?.current.precipProbNow ?? 0}%`
                        : `${formatPrecipAmount(weather?.current.precipMmNow ?? 0, settings.units, true)} · ${weather?.current.precipProbNow ?? 0}%`}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs flex items-center gap-1" style={{ color: 'var(--sync-ink-muted)' }}>
                      <Eye className="w-3.5 h-3.5" /> {t.home.visibility}
                    </div>
                    <div className="font-semibold" style={{ color: 'var(--sync-ink)' }}>{visStr}</div>
                  </div>
                  <div>
                    <div className="text-xs flex items-center gap-1" style={{ color: 'var(--sync-ink-muted)' }}>
                      <Wind className="w-3.5 h-3.5" /> {t.home.wind}
                    </div>
                    <div className="font-semibold" style={{ color: 'var(--sync-ink)' }}>{windStr}</div>
                  </div>
                  <div>
                    <div className="text-xs flex items-center gap-1" style={{ color: 'var(--sync-ink-muted)' }}>
                      <Droplets className="w-3.5 h-3.5" /> {t.modals.weather.humidity}
                    </div>
                    <div className="font-semibold tabular-nums" style={{ color: 'var(--sync-ink)' }}>
                      {weather?.current.humidityPct ?? 0}%
                    </div>
                  </div>
                </div>
              </div>

              {weatherError && (
                <div className="text-xs font-semibold px-3 py-2 rounded-lg border text-amber-500" style={{ borderColor: 'var(--sync-border)' }}>
                  {t.modals.weather.refreshError}: {weatherError}
                </div>
              )}

              {/* 8-Hour Rain/Snow Precipitation & Temperature Chart */}
              <div
                className="shrink-0 min-h-[218px] p-3 rounded-xl border flex flex-col gap-2"
                style={{
                  backgroundColor: 'var(--sync-surface-subtle)',
                  borderColor: 'var(--sync-border)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-2 text-sm font-bold" style={{ color: 'var(--sync-ink)' }}>
                    {rainTimeline.some((s) => s.precipType === 'snow' || s.precipType === 'mixed') ? (
                      <Snowflake className="w-4 h-4" style={{ color: '#38bdf8' }} />
                    ) : (
                      <CloudRain className="w-4 h-4" style={{ color: 'var(--sync-accent)' }} />
                    )}
                    <span>{t.modals.weather.rainAndTemp8h}</span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold ml-1" style={{ color: 'var(--sync-ink-muted)' }}>
                      <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ backgroundColor: 'var(--sync-accent)' }} />
                      {t.modals.weather.rainLegend}
                      <span className="w-2.5 h-2.5 rounded-sm inline-block ml-1.5" style={{ backgroundColor: '#38bdf8' }} />
                      {lang === 'pl' ? 'Śnieg' : 'Snow'}
                      <span className="w-3 h-0.5 rounded-full inline-block ml-1.5" style={{ backgroundColor: 'var(--sync-temp-line)' }} />
                      {t.modals.weather.tempLegend}
                    </span>
                  </div>
                  <span className="text-xs sm:text-sm font-semibold truncate" style={{ color: 'var(--sync-ink-muted)' }}>
                    {rainSummary}
                  </span>
                </div>

                <RainTempChart
                  timeline={rainTimeline}
                  units={settings.units}
                  formatWeatherTemp={formatWeatherTemp}
                  loading={weatherLoading}
                  adaptiveColor={settings.adaptiveTempLine}
                />
              </div>

              {/* Real 5-Day Daily Forecast from Open-Meteo */}
              <div className="shrink-0 grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {daily.map((day) => {
                  const dayWmo = describeWmoCode(day.weatherCode, true, lang);
                  const hasSnowDay = (day.snowfallSumCm ?? 0) >= 0.1;
                  return (
                    <div
                      key={day.dateIso}
                      className="p-2.5 rounded-xl border flex flex-col items-center gap-1 text-center"
                      style={{
                        backgroundColor: 'var(--sync-surface-subtle)',
                        borderColor: 'var(--sync-border)',
                      }}
                    >
                      <span className="text-sm sm:text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                        {day.dayLabel}
                      </span>
                      <WeatherGlyph
                        iconKey={dayWmo.iconKey}
                        className="w-7 h-7"
                        style={{ color: hasSnowDay ? '#38bdf8' : 'var(--sync-accent)' }}
                      />
                      <span className="text-xs truncate max-w-full" style={{ color: 'var(--sync-ink-muted)' }}>
                        {dayWmo.label}
                      </span>
                      <span className="text-sm sm:text-base font-bold tabular-nums" style={{ color: 'var(--sync-ink)' }}>
                        {formatWeatherTemp(day.highF)} / {formatWeatherTemp(day.lowF)}
                      </span>
                      <span
                        className="text-xs font-semibold tabular-nums"
                        style={{ color: hasSnowDay ? '#38bdf8' : 'var(--sync-accent)' }}
                      >
                        {hasSnowDay
                          ? `${formatSnowAmount(day.snowfallSumCm, settings.units)} · ${day.precipProbMax}%`
                          : day.precipSumMm >= 0.1
                            ? `${formatPrecipAmount(day.precipSumMm, settings.units)} · ${day.precipProbMax}%`
                            : `${day.precipProbMax}% ${t.home.rainWord}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {activeAppModal === 'dashcam' && (
          <div className="h-full grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-8 relative rounded-xl overflow-hidden border bg-black min-h-[220px]" style={{ borderColor: 'var(--sync-border)' }}>
              <img
                src={REAR_CAMERA_IMAGE}
                alt={t.modals.titles.dashcam}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute top-3 left-3 px-3 py-1.5 rounded-lg bg-black/75 text-white text-xs font-mono-tabular flex items-center gap-2">
                <Video className="w-4 h-4 text-red-500" />
                <span>{recording ? 'REC · 3m' : 'PAUZA'}</span>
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
                  {recording ? t.modals.dashcam.stopRecording : t.modals.dashcam.startRecording}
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
                  <span>{t.modals.dashcam.lockClip} ({clipsLocked})</span>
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
                  {t.modals.dashcam.quality}: {dvrRes}
                </button>
              </div>
              <div className="p-3 rounded-xl border text-xs" style={{ backgroundColor: 'var(--sync-surface-subtle)', borderColor: 'var(--sync-border)', color: 'var(--sync-ink-muted)' }}>
                {t.modals.dashcam.sdStorage}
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
                {t.modals.zlink.title}
              </h3>
              <p className="text-sm mt-1" style={{ color: 'var(--sync-ink-muted)' }}>
                {connectedDevice
                  ? `${connectedDevice.name} ${t.modals.zlink.pairedDesc}`
                  : t.modals.zlink.unpairedDesc}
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
                    color: projectionMode === m ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                  }}
                >
                  {m === 'android-auto' ? t.modals.zlink.androidAuto : t.modals.zlink.carPlay}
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
                {t.modals.zlink.launchNav}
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
                <span>{t.modals.zlink.mediaControls}</span>
              </button>
            </div>
          </div>
        )}

        {activeAppModal === 'calculator' && (
          <div className="max-w-lg mx-auto flex flex-col gap-4 low:gap-3 py-2 low:py-0">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="flex flex-col gap-1 text-xs font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
                {t.modals.calc.distance} ({isMetric ? 'km' : 'mi'})
                <input
                  type="number"
                  value={tripDist}
                  onChange={(e) => setTripDist(e.target.value)}
                  className="min-h-[48px] px-3 rounded-xl border text-lg font-mono-tabular font-bold"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                    color: 'var(--sync-ink)',
                  }}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
                {t.modals.calc.mpg} ({isMetric ? 'L/100km' : 'MPG'})
                <input
                  type="number"
                  step="0.1"
                  value={consumption}
                  onChange={(e) => setConsumption(e.target.value)}
                  className="min-h-[48px] px-3 rounded-xl border text-lg font-mono-tabular font-bold"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                    color: 'var(--sync-ink)',
                  }}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
                {t.modals.calc.fuelPrice} ({isMetric ? 'zł/L' : '$/gal'})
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
              className="grid grid-cols-2 gap-4 p-5 low:p-3 rounded-xl border"
              style={{
                backgroundColor: 'var(--sync-surface-subtle)',
                borderColor: 'var(--sync-border)',
              }}
            >
              <div>
                <div className="text-xs font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.modals.calc.estFuel}
                </div>
                <div className="font-mono-tabular text-3xl font-bold mt-1" style={{ color: 'var(--sync-ink)' }}>
                  {fuelNeeded.toFixed(1)} {isMetric ? 'L' : 'gal'}
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.modals.calc.estCost}
                </div>
                <div className="font-mono-tabular text-3xl font-bold mt-1" style={{ color: 'var(--sync-accent)' }}>
                  {isMetric ? `${tripCost.toFixed(2)} zł` : `$${tripCost.toFixed(2)}`}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
