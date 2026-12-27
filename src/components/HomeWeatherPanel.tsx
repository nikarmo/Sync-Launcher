import React, { useState } from 'react';
import {
  CloudRain,
  Crosshair,
  Droplets,
  Eye,
  RefreshCw,
  Snowflake,
  Wind,
} from 'lucide-react';
import { useLauncher, useNav } from '../context/LauncherContext';
import {
  describeRainSummary,
  describeWmoCode,
  formatPrecipAmount,
  formatSnowAmount,
  formatVisibility,
  formatWind,
} from '../services/openMeteo';
import { WeatherGlyph } from './WeatherGlyph';
import { RainTempChart } from './RainTempChart';
import { SpeedLimitSign } from './SpeedLimitSign';
import { isOverSpeedLimit } from '../services/speedLimit';

interface HomeWeatherPanelProps {
  headerToggle?: React.ReactNode;
}

export const HomeWeatherPanel: React.FC<HomeWeatherPanelProps> = ({ headerToggle }) => {
  const {
    settings,
    weather,
    weatherLoading,
    weatherError,
    refreshWeather,
    useGpsForWeather,
    formatWeatherTemp,
    setActiveAppModal,
    lang,
    t,
  } = useLauncher();
  const { nav } = useNav();

  const [stripMode, setStripMode] = useState<'rain' | 'hourly'>('rain');
  const overspeed =
    settings.speedLimitMode !== 'off' && isOverSpeedLimit(
      nav.speedMph,
      nav.speedLimit?.limitKmh,
      settings.overspeedToleranceKmh
    );

  const currentTempF = weather?.current.tempF ?? settings.outsideTempF;
  const feelsLikeF = weather?.current.feelsLikeF ?? currentTempF;
  const wmo = describeWmoCode(
    weather?.current.weatherCode ?? 2,
    weather?.current.isDay ?? true,
    lang
  );
  const visibilityValue = formatVisibility(
    weather?.current.visibilityMeters ?? null,
    settings.units,
    lang
  );
  const windValue = formatWind(
    weather?.current.windMph ?? 0,
    weather?.current.windCompass ?? 'SW',
    settings.units
  );
  const precipProbNow = weather?.current.precipProbNow ?? 0;
  const precipMmNow = weather?.current.precipMmNow ?? 0;
  const snowfallCmNow = weather?.current.snowfallCmNow ?? 0;
  const locationLabel = weather?.locationName ?? settings.weatherLocation.name;

  const hourlySlots = weather?.hourly ?? [];
  const rainTimeline = weather?.rainTimeline ?? [];
  const rainSummary = describeRainSummary(rainTimeline, settings.units, lang);
  const hasSnowInTimeline = rainTimeline.some(
    (s) => s.precipType === 'snow' || s.precipType === 'mixed'
  );

  return (
    <div
      className="h-full w-full p-2.5 flex flex-col gap-2 min-h-0 overflow-hidden"
      style={{ backgroundColor: 'var(--sync-surface)' }}
    >
      {/* Top Row: Speed Limit Sign + Location on Left, GPS/Refresh & Navi/Weather Controls on Right */}
      <div className="flex items-start justify-between gap-3 min-h-[2.5rem] shrink-0">
        <div className="flex items-center gap-4 pl-0.5 min-h-[2.5rem] min-w-0">
          {settings.speedLimitMode === 'widgets' && nav.speedLimit && (
            <SpeedLimitSign
              limitKmh={nav.speedLimit.limitKmh}
              units={settings.units}
              overspeed={overspeed}
              size="sm"
              roadName={nav.speedLimit.roadName}
              titlePrefix={t.nav.speedLimit}
            />
          )}
          <div className="min-w-0">
            <div
              className="text-[0.625rem] font-semibold uppercase tracking-wider leading-tight truncate"
              style={{ color: 'var(--sync-ink-muted)' }}
            >
              {weatherError
                ? weather
                  ? `${t.home.weatherSaved} ${new Date(weather.updatedAt).toLocaleTimeString(
                      lang === 'pl' ? 'pl-PL' : 'en-US',
                      { hour: '2-digit', minute: '2-digit', hour12: !settings.clock24h }
                    )}`
                  : t.home.weatherOffline
                : t.home.openMeteoLive}
            </div>
            <div
              className="text-sm sm:text-base font-bold leading-tight truncate"
              style={{ color: 'var(--sync-ink)' }}
            >
              {locationLabel}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={useGpsForWeather}
            title="Use vehicle GPS"
            aria-label="Use GPS for weather"
            className="sync-press flex items-center justify-center w-10 h-10 rounded-lg border"
            style={{
              backgroundColor: 'var(--sync-surface-subtle)',
              borderColor: 'var(--sync-border)',
              color: settings.weatherLocation.useGps ? 'var(--sync-accent)' : 'var(--sync-ink-muted)',
            }}
          >
            <Crosshair className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={refreshWeather}
            title="Refresh live weather"
            aria-label="Refresh live weather"
            className="sync-press flex items-center justify-center w-10 h-10 rounded-lg border"
            style={{
              backgroundColor: 'var(--sync-surface-subtle)',
              borderColor: 'var(--sync-border)',
              color: 'var(--sync-ink)',
            }}
          >
            <RefreshCw className={`w-4 h-4 ${weatherLoading ? 'animate-spin' : ''}`} />
          </button>
          {headerToggle}
        </div>
      </div>

      {/* Scrollable Weather Content (never clips on compact screens or high UI scale) */}
      <div className="@container flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y flex flex-col gap-2 pr-0.5">
      {/* Hero Temperature & Road Conditions Row (enlarged for 7" screen) */}
      <div
        className="shrink-0 flex items-center justify-between gap-3 px-3.5 py-2 short:py-1 low:flex-1 rounded-xl border"
        style={{
          backgroundColor: 'var(--sync-surface-subtle)',
          borderColor: 'var(--sync-border)',
        }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="flex items-center justify-center w-12 h-12 rounded-xl shrink-0"
            style={{ backgroundColor: 'var(--sync-accent-soft)' }}
          >
            <WeatherGlyph
              iconKey={wmo.iconKey}
              className="w-8 h-8"
              style={{ color: 'var(--sync-accent)' }}
            />
          </div>
          <div className="min-w-0 short:flex short:items-center short:gap-2.5">
            <div className="flex items-baseline gap-2.5 flex-wrap short:shrink-0">
              <span
                className="font-display text-4xl sm:text-[2.625rem] font-bold leading-none tabular-nums"
                style={{ color: 'var(--sync-ink)' }}
              >
                {formatWeatherTemp(currentTempF)}
              </span>
              <span
                className="text-xs sm:text-sm font-semibold tabular-nums short:hidden"
                style={{ color: 'var(--sync-ink-muted)' }}
              >
                {t.home.feelsLike} {formatWeatherTemp(feelsLikeF)}
              </span>
            </div>
            <div
              className="text-xs sm:text-sm font-semibold mt-0.5 short:mt-0 truncate short:whitespace-normal short:leading-tight"
              style={{ color: 'var(--sync-ink-muted)' }}
            >
              {wmo.label} · {wmo.roadHint}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveAppModal('weather')}
          className="sync-press shrink-0 px-3 min-h-[2.5rem] rounded-lg border text-xs sm:text-sm font-bold whitespace-nowrap"
          style={{
            backgroundColor: 'var(--sync-surface-raised)',
            borderColor: 'var(--sync-border)',
            color: 'var(--sync-accent)',
          }}
        >
          {t.home.fiveDayCity}
        </button>
      </div>

      {/* Driving Metrics Strip (Rain/Snow Now, Wind, Visibility — enlarged for 7" display) */}
      <div className="shrink-0 grid grid-cols-3 gap-2">
        <div
          className="px-2.5 py-1.5 rounded-lg border flex items-center gap-2 min-w-0"
          style={{
            backgroundColor: 'var(--sync-surface-subtle)',
            borderColor:
              snowfallCmNow >= 0.05 || precipMmNow >= 0.1 || precipProbNow >= 50
                ? 'var(--sync-accent)'
                : 'var(--sync-border)',
          }}
        >
          {snowfallCmNow >= 0.05 ? (
            <Snowflake className="w-5 h-5 shrink-0 hidden @min-[28rem]:block narrow:hidden" style={{ color: '#38bdf8' }} />
          ) : (
            <CloudRain className="w-5 h-5 shrink-0 hidden @min-[28rem]:block narrow:hidden" style={{ color: 'var(--sync-accent)' }} />
          )}
          <div className="min-w-0">
            <div className="text-xs font-semibold leading-tight" style={{ color: 'var(--sync-ink-muted)' }}>
              {t.home.rainNow}
            </div>
            <div className="text-sm sm:text-[0.9375rem] font-bold truncate tabular-nums leading-snug" style={{ color: 'var(--sync-ink)' }}>
              {snowfallCmNow >= 0.05
                ? `${formatSnowAmount(snowfallCmNow, settings.units, true)} · ${precipProbNow}%`
                : `${formatPrecipAmount(precipMmNow, settings.units, true)} · ${precipProbNow}%`}
            </div>
          </div>
        </div>

        <div
          className="px-2.5 py-1.5 rounded-lg border flex items-center gap-2 min-w-0"
          style={{
            backgroundColor: 'var(--sync-surface-subtle)',
            borderColor: 'var(--sync-border)',
          }}
        >
          <Wind className="w-5 h-5 shrink-0 hidden @min-[28rem]:block narrow:hidden" style={{ color: 'var(--sync-accent)' }} />
          <div className="min-w-0">
            <div className="text-xs font-semibold leading-tight" style={{ color: 'var(--sync-ink-muted)' }}>
              {t.home.wind}
            </div>
            <div className="text-sm sm:text-[0.9375rem] font-bold truncate leading-snug" style={{ color: 'var(--sync-ink)' }}>
              {windValue}
            </div>
          </div>
        </div>

        <div
          className="px-2.5 py-1.5 rounded-lg border flex items-center gap-2 min-w-0"
          style={{
            backgroundColor: 'var(--sync-surface-subtle)',
            borderColor: 'var(--sync-border)',
          }}
        >
          <Eye className="w-5 h-5 shrink-0 hidden @min-[28rem]:block narrow:hidden" style={{ color: 'var(--sync-accent)' }} />
          <div className="min-w-0">
            <div className="text-xs font-semibold leading-tight" style={{ color: 'var(--sync-ink-muted)' }}>
              {t.home.visibility}
            </div>
            <div className="text-sm sm:text-[0.9375rem] font-bold truncate leading-snug" style={{ color: 'var(--sync-ink)' }}>
              {visibilityValue}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Forecast Card: Rain/Snow Precipitation 8h Chart OR Hourly Outlook */}
      <div
        className="flex-auto shrink-0 rounded-xl border p-2 flex flex-col gap-1.5 low:hidden"
        style={{
          backgroundColor: 'var(--sync-surface-subtle)',
          borderColor: 'var(--sync-border)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-1.5 shrink-0">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            {hasSnowInTimeline ? (
              <Snowflake className="w-4 h-4 shrink-0" style={{ color: '#38bdf8' }} />
            ) : (
              <Droplets className="w-4 h-4 shrink-0" style={{ color: 'var(--sync-accent)' }} />
            )}
            <span className="text-xs sm:text-sm font-bold truncate" style={{ color: 'var(--sync-ink)' }}>
              {stripMode === 'rain' ? rainSummary : t.home.upcoming2h}
            </span>
          </div>

          <div
            className="flex items-center p-0.5 rounded-lg border shrink-0"
            style={{
              backgroundColor: 'var(--sync-surface)',
              borderColor: 'var(--sync-border)',
            }}
          >
            <button
              type="button"
              onClick={() => setStripMode('rain')}
              className="sync-press px-2 py-0.5 rounded text-xs font-bold whitespace-nowrap"
              style={{
                backgroundColor: stripMode === 'rain' ? 'var(--sync-accent)' : 'transparent',
                color: stripMode === 'rain' ? 'var(--sync-on-color)' : 'var(--sync-ink-muted)',
              }}
            >
              {t.home.rainAndTemp}
            </button>
            <button
              type="button"
              onClick={() => setStripMode('hourly')}
              className="sync-press px-2 py-0.5 rounded text-xs font-bold whitespace-nowrap"
              style={{
                backgroundColor: stripMode === 'hourly' ? 'var(--sync-accent)' : 'transparent',
                color: stripMode === 'hourly' ? 'var(--sync-on-color)' : 'var(--sync-ink-muted)',
              }}
            >
              {t.home.hourly}
            </button>
          </div>
        </div>

        {stripMode === 'rain' ? (
          /* 8-Hour Visual Rain & Snow Precipitation Bars + Temperature Line Curve */
          <RainTempChart
            timeline={rainTimeline}
            units={settings.units}
            formatWeatherTemp={formatWeatherTemp}
            loading={weatherLoading}
            compact
            adaptiveColor={settings.adaptiveTempLine}
          />
        ) : (
          /* 2-Hour Temperature & Precipitation Outlook Cards */
          <div className="grid grid-cols-5 gap-1.5 flex-1 min-h-[7rem]">
            {hourlySlots.length > 0
              ? hourlySlots.map((slot) => {
                  const slotWmo = describeWmoCode(slot.weatherCode, slot.isDay, lang);
                  const hasSnow = (slot.snowfallCm ?? 0) >= 0.05;
                  return (
                    <div
                      key={slot.timeIso}
                      className="py-1.5 px-1 rounded-lg border flex flex-col items-center justify-center gap-0.5 text-center"
                      style={{
                        backgroundColor: 'var(--sync-surface)',
                        borderColor: 'var(--sync-border)',
                      }}
                    >
                      <span className="text-xs font-bold" style={{ color: 'var(--sync-ink-muted)' }}>
                        {slot.label}
                      </span>
                      <WeatherGlyph
                        iconKey={slotWmo.iconKey}
                        className="w-6 h-6"
                        style={{ color: hasSnow ? '#38bdf8' : 'var(--sync-accent)' }}
                      />
                      <span
                        className="text-base sm:text-lg font-bold tabular-nums leading-tight"
                        style={{ color: 'var(--sync-ink)' }}
                      >
                        {formatWeatherTemp(slot.tempF)}
                      </span>
                      <span
                        className="text-xs font-semibold tabular-nums truncate max-w-full"
                        style={{
                          color: hasSnow
                            ? '#0284c7'
                            : slot.precipProb >= 30
                              ? 'var(--sync-accent)'
                              : 'var(--sync-ink-muted)',
                        }}
                      >
                        {hasSnow
                          ? formatSnowAmount(slot.snowfallCm, settings.units)
                          : slot.precipMm >= 0.1
                            ? formatPrecipAmount(slot.precipMm, settings.units)
                            : `${slot.precipProb}%`}
                      </span>
                    </div>
                  );
                })
              : Array.from({ length: 5 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="py-2 px-1 rounded-lg border flex flex-col items-center justify-center gap-1 text-center opacity-60"
                    style={{
                      backgroundColor: 'var(--sync-surface)',
                      borderColor: 'var(--sync-border)',
                    }}
                  >
                    <span className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                      {weatherLoading ? t.common.loading : '--'}
                    </span>
                    <span className="text-sm font-bold" style={{ color: 'var(--sync-ink)' }}>
                      --°
                    </span>
                  </div>
                ))}
          </div>
        )}
      </div>
      </div>
    </div>
  );
};
