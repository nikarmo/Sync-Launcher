import React from 'react';
import {
  CloudRain,
  CloudSun,
  Droplets,
  Eye,
  Sun,
  Wind,
} from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';

export const HomeWeatherPanel: React.FC = () => {
  const { settings, nav, formatTemp, setActiveAppModal } = useLauncher();

  const isMetric = settings.units === 'metric';
  const windValue = isMetric ? '14 km/h SW' : '9 mph SW';
  const visibilityValue = isMetric ? '16 km Clear' : '10 mi Clear';
  const feelsLikeF = settings.outsideTempF - 1;

  const locationLabel = nav.gpsCoords
    ? `GPS ${nav.gpsCoords.lat.toFixed(2)}, ${nav.gpsCoords.lon.toFixed(2)}`
    : 'Dearborn Metro';

  const hourlyForecast = [
    { time: 'Now', tempF: settings.outsideTempF, cond: 'Partly Cloudy', Icon: CloudSun },
    { time: '+2h', tempF: settings.outsideTempF + 2, cond: 'Sunny', Icon: Sun },
    { time: '+4h', tempF: settings.outsideTempF + 1, cond: 'Clear', Icon: Sun },
    { time: '+6h', tempF: settings.outsideTempF - 4, cond: 'Showers', Icon: CloudRain },
    { time: 'Tom', tempF: settings.outsideTempF + 5, cond: 'Sunny', Icon: Sun },
  ];

  return (
    <div
      className="h-full w-full p-3 sm:p-4 flex flex-col justify-between gap-2.5"
      style={{ backgroundColor: 'var(--sync-surface)' }}
    >
      {/* Top Row: Location & Condition label (leaves room on right for Navi/Weather toggle) */}
      <div className="flex items-center justify-between pr-[170px] min-h-[38px]">
        <div className="min-w-0">
          <div
            className="text-[11px] font-semibold uppercase tracking-wider truncate"
            style={{ color: 'var(--sync-ink-muted)' }}
          >
            Road Weather
          </div>
          <div
            className="text-sm sm:text-base font-bold truncate"
            style={{ color: 'var(--sync-ink)' }}
          >
            {locationLabel}
          </div>
        </div>
      </div>

      {/* Hero Temperature & Road Conditions Row */}
      <div
        className="flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl border"
        style={{
          backgroundColor: 'var(--sync-surface-subtle)',
          borderColor: 'var(--sync-border)',
        }}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className="flex items-center justify-center w-14 h-14 rounded-xl shrink-0"
            style={{ backgroundColor: 'var(--sync-accent-soft)' }}
          >
            <CloudSun className="w-9 h-9" style={{ color: 'var(--sync-accent)' }} />
          </div>
          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              <span
                className="font-display text-4xl sm:text-5xl font-bold leading-none tabular-nums"
                style={{ color: 'var(--sync-ink)' }}
              >
                {formatTemp(settings.outsideTempF)}
              </span>
              <span
                className="text-xs font-semibold tabular-nums"
                style={{ color: 'var(--sync-ink-muted)' }}
              >
                Feels {formatTemp(feelsLikeF)}
              </span>
            </div>
            <div
              className="text-xs sm:text-sm font-semibold mt-1 truncate"
              style={{ color: 'var(--sync-ink-muted)' }}
            >
              Partly Cloudy · Dry Roads
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveAppModal('weather')}
          className="sync-press shrink-0 px-3 min-h-[40px] rounded-lg border text-xs font-semibold whitespace-nowrap"
          style={{
            backgroundColor: 'var(--sync-surface-raised)',
            borderColor: 'var(--sync-border)',
            color: 'var(--sync-accent)',
          }}
        >
          5-Day Radar
        </button>
      </div>

      {/* Driving Metrics Strip (Visibility, Wind, Humidity) */}
      <div className="grid grid-cols-3 gap-2">
        <div
          className="px-2.5 py-2 rounded-lg border flex items-center gap-2 min-w-0"
          style={{
            backgroundColor: 'var(--sync-surface-subtle)',
            borderColor: 'var(--sync-border)',
          }}
        >
          <Eye className="w-4 h-4 shrink-0" style={{ color: 'var(--sync-accent)' }} />
          <div className="min-w-0">
            <div className="text-[10px] font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
              Visibility
            </div>
            <div className="text-xs font-bold truncate" style={{ color: 'var(--sync-ink)' }}>
              {visibilityValue}
            </div>
          </div>
        </div>

        <div
          className="px-2.5 py-2 rounded-lg border flex items-center gap-2 min-w-0"
          style={{
            backgroundColor: 'var(--sync-surface-subtle)',
            borderColor: 'var(--sync-border)',
          }}
        >
          <Wind className="w-4 h-4 shrink-0" style={{ color: 'var(--sync-accent)' }} />
          <div className="min-w-0">
            <div className="text-[10px] font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
              Wind
            </div>
            <div className="text-xs font-bold truncate" style={{ color: 'var(--sync-ink)' }}>
              {windValue}
            </div>
          </div>
        </div>

        <div
          className="px-2.5 py-2 rounded-lg border flex items-center gap-2 min-w-0"
          style={{
            backgroundColor: 'var(--sync-surface-subtle)',
            borderColor: 'var(--sync-border)',
          }}
        >
          <Droplets className="w-4 h-4 shrink-0" style={{ color: 'var(--sync-accent)' }} />
          <div className="min-w-0">
            <div className="text-[10px] font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
              Precip
            </div>
            <div className="text-xs font-bold truncate" style={{ color: 'var(--sync-ink)' }}>
              10% · 48% RH
            </div>
          </div>
        </div>
      </div>

      {/* Compact Outlook Row (Fits cleanly inside 1024x600 without scrolling) */}
      <div className="grid grid-cols-5 gap-1.5">
        {hourlyForecast.map(({ time, tempF, cond, Icon }) => (
          <div
            key={time}
            className="py-2 px-1 rounded-lg border flex flex-col items-center justify-center gap-1 text-center"
            style={{
              backgroundColor: 'var(--sync-surface-subtle)',
              borderColor: 'var(--sync-border)',
            }}
          >
            <span className="text-[10px] font-bold" style={{ color: 'var(--sync-ink-muted)' }}>
              {time}
            </span>
            <Icon className="w-5 h-5" style={{ color: 'var(--sync-accent)' }} />
            <span
              className="text-xs sm:text-sm font-bold tabular-nums"
              style={{ color: 'var(--sync-ink)' }}
            >
              {formatTemp(tempF)}
            </span>
            <span
              className="text-[9px] truncate max-w-full hidden sm:block"
              style={{ color: 'var(--sync-ink-muted)' }}
            >
              {cond}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
