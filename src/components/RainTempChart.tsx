import React, { useId } from 'react';
import { RainTimelinePoint, formatPrecipAmount, formatSnowAmount } from '../services/openMeteo';
import { UnitSystem } from '../types/launcher';

interface RainTempChartProps {
  timeline: RainTimelinePoint[];
  units: UnitSystem;
  formatWeatherTemp: (tempF: number) => string;
  loading?: boolean;
  compact?: boolean;
  adaptiveColor?: boolean;
}

function getTempLineColor(tempF: number, adaptive: boolean): string {
  if (!adaptive) return 'var(--sync-temp-line)';
  const tempC = ((tempF - 32) * 5) / 9;
  if (tempC <= 0.4) return 'var(--sync-cool)';
  if (tempC >= 25) return 'var(--sync-heat)';
  return 'var(--sync-temp-line)';
}

function getTempLabelColor(tempF: number, adaptive: boolean): string {
  if (!adaptive) return 'var(--sync-ink)';
  const tempC = ((tempF - 32) * 5) / 9;
  if (tempC <= 0.4) return 'var(--sync-cool)';
  if (tempC >= 25) return 'var(--sync-heat)';
  return 'var(--sync-ink)';
}

/**
 * Builds a smooth cubic Bezier SVG path through normalized (x, y) points in a 0..1000 x 0..100 coordinate space.
 */
function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = Math.max(8, Math.min(92, p1.y + (p2.y - p0.y) / 6));
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = Math.max(8, Math.min(92, p2.y - (p3.y - p1.y) / 6));

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export const RainTempChart: React.FC<RainTempChartProps> = ({
  timeline,
  units,
  formatWeatherTemp,
  loading = false,
  compact = false,
  adaptiveColor = true,
}) => {
  const gradId = useId().replace(/:/g, '');

  if (!timeline || timeline.length === 0) {
    return (
      <div className="flex-1 flex flex-col gap-1">
        <div className="grid grid-cols-8 shrink-0">
          {Array.from({ length: 8 }).map((_, idx) => (
            <span key={idx} className="text-center text-[10px] tabular-nums opacity-50" style={{ color: 'var(--sync-ink-muted)' }}>
              --°
            </span>
          ))}
        </div>
        <div
          className={`flex-1 ${compact ? 'min-h-[58px] short:min-h-[40px]' : 'min-h-[76px]'} w-full rounded-lg opacity-50`}
          style={{ backgroundColor: 'var(--sync-surface)' }}
        />
        <div className="grid grid-cols-8 shrink-0">
          {Array.from({ length: 8 }).map((_, idx) => (
            <span key={idx} className="text-center text-[9px] opacity-50" style={{ color: 'var(--sync-ink-muted)' }}>
              {loading ? '...' : '--'}
            </span>
          ))}
        </div>
      </div>
    );
  }

  const count = timeline.length;
  const maxBarVolume = Math.max(
    2.5,
    ...timeline.map((s) => Math.max(s.precipMm, (s.snowfallCm ?? 0) * 1.4))
  );

  // Plot curve against the displayed unit temperature so identical labels stay level
  const displayTemps = timeline.map((s) =>
    units === 'metric' ? Math.round(((s.tempF - 32) * 5) / 9) : Math.round(s.tempF)
  );
  const minTemp = Math.min(...displayTemps);
  const maxTemp = Math.max(...displayTemps);
  const rawSpan = maxTemp - minTemp;
  const minSpan = units === 'metric' ? 4 : 7;
  const effectiveSpan = Math.max(minSpan, rawSpan);
  const midTemp = (minTemp + maxTemp) / 2;

  const svgPoints = timeline.map((slot, idx) => {
    const xPct = ((idx + 0.5) / count) * 100;
    const t = displayTemps[idx];
    // Centered around 44% height; higher temps go toward top (18%), lower toward bottom (72%)
    const normOffset = rawSpan === 0 ? 0 : (t - midTemp) / effectiveSpan;
    const yPct = Math.max(18, Math.min(72, 44 - normOffset * 52));
    return {
      x: xPct * 10, // 0..1000 SVG space
      y: yPct,      // 0..100 SVG space
      xPct,
      yPct,
      lineColor: getTempLineColor(slot.tempF, adaptiveColor),
      labelColor: getTempLabelColor(slot.tempF, adaptiveColor),
      slot,
    };
  });

  const linePath = buildSmoothPath(svgPoints);
  const areaPath =
    svgPoints.length > 0
      ? `${linePath} L ${svgPoints[svgPoints.length - 1].x.toFixed(1)} 100 L ${svgPoints[0].x.toFixed(1)} 100 Z`
      : '';
  const dominantColor = svgPoints[0]?.lineColor ?? 'var(--sync-temp-line)';

  return (
    <div className="flex-1 flex flex-col gap-1">
      {/* Row 1: Temperature Readouts aligned to each hour column */}
      <div className="grid grid-cols-8 shrink-0">
        {svgPoints.map((pt) => (
          <div key={`temp-${pt.slot.timeIso}`} className="text-center min-w-0 px-0.5 leading-none">
            <span
              className={`${compact ? 'text-xs sm:text-sm' : 'text-[15px]'} font-bold tabular-nums leading-none`}
              style={{ color: pt.labelColor }}
            >
              {formatWeatherTemp(pt.slot.tempF)}
            </span>
          </div>
        ))}
      </div>

      {/* Row 2: Full-Height Combined Rain/Snow Bars + Temperature Curve Overlay */}
      <div
        className={`relative flex-1 ${compact ? 'min-h-[58px] short:min-h-[40px]' : 'min-h-[76px]'} w-full rounded-lg overflow-hidden`}
        style={{ backgroundColor: 'var(--sync-surface)' }}
      >
        {/* Subtle horizontal reference gridlines */}
        <div
          className="absolute inset-x-0 top-1/4 border-t border-dashed opacity-20 pointer-events-none"
          style={{ borderColor: 'var(--sync-border-strong)' }}
        />
        <div
          className="absolute inset-x-0 top-1/2 border-t border-dashed opacity-20 pointer-events-none"
          style={{ borderColor: 'var(--sync-border-strong)' }}
        />
        <div
          className="absolute inset-x-0 top-3/4 border-t border-dashed opacity-20 pointer-events-none"
          style={{ borderColor: 'var(--sync-border-strong)' }}
        />

        {/* Rain & Snow Precipitation Vertical Bars */}
        <div className="relative z-0 h-full grid grid-cols-8 items-end pb-0.5">
          {timeline.map((slot) => {
            const snowCm = slot.snowfallCm ?? 0;
            const isSnow = slot.precipType === 'snow';
            const isMixed = slot.precipType === 'mixed';
            const effectiveVol = Math.max(slot.precipMm, snowCm * 1.4);
            const hasPrecip = slot.precipMm >= 0.05 || snowCm >= 0.05;
            const volPct = (effectiveVol / maxBarVolume) * 100;
            const barHeightPct = hasPrecip
              ? Math.max(20, Math.min(92, volPct))
              : slot.precipProb > 0
                ? Math.max(8, Math.round(slot.precipProb * 0.42))
                : 4;
            const barBg = isMixed
              ? 'linear-gradient(to top, var(--sync-accent) 45%, #38bdf8 100%)'
              : isSnow
                ? '#38bdf8'
                : hasPrecip
                  ? slot.intensity === 'heavy'
                    ? '#2563eb'
                    : 'var(--sync-accent)'
                  : slot.precipProb >= 25
                    ? 'var(--sync-cool)'
                    : 'var(--sync-border-strong)';
            return (
              <div key={`bar-${slot.timeIso}`} className="h-full flex items-end justify-center px-1">
                <div
                  className="w-full max-w-[40px] rounded-t-sm transition-all duration-300"
                  style={{
                    height: `${barHeightPct}%`,
                    background: barBg,
                    opacity: hasPrecip ? (isSnow ? 0.92 : 0.88) : slot.precipProb > 0 ? 0.45 : 0.25,
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* Smooth Temperature Line Curve + Soft Tint (SVG) */}
        <svg
          viewBox="0 0 1000 100"
          preserveAspectRatio="none"
          className="absolute inset-0 z-10 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`tempStroke-${gradId}`} x1="0%" y1="0%" x2="100%" y2="0%">
              {svgPoints.map((pt) => (
                <stop key={`st-${pt.slot.timeIso}`} offset={`${pt.xPct.toFixed(1)}%`} stopColor={pt.lineColor} />
              ))}
            </linearGradient>
            <linearGradient id={`tempArea-${gradId}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={dominantColor} stopOpacity="0.10" />
              <stop offset="100%" stopColor={dominantColor} stopOpacity="0" />
            </linearGradient>
          </defs>
          {areaPath && <path d={areaPath} fill={`url(#tempArea-${gradId})`} />}
          {/* Subtle halo so the temperature curve stays crisp over rain bars */}
          <path
            d={linePath}
            fill="none"
            stroke="var(--sync-surface)"
            strokeWidth={5.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            opacity={0.8}
          />
          <path
            d={linePath}
            fill="none"
            stroke={`url(#tempStroke-${gradId})`}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {/* Perfectly Circular Temperature Point Nodes */}
        <div className="absolute inset-0 z-20 pointer-events-none">
          {svgPoints.map((pt) => (
            <div
              key={`dot-${pt.slot.timeIso}`}
              className="absolute w-2.5 h-2.5 rounded-full -translate-x-1/2 -translate-y-1/2 border-2"
              style={{
                left: `${pt.xPct}%`,
                top: `${pt.yPct}%`,
                backgroundColor: pt.lineColor,
                borderColor: 'var(--sync-surface)',
              }}
            />
          ))}
        </div>
      </div>

      {/* Row 3: Rain / Snow Amount or Chance + Time Labels (sized for 7" screen) */}
      <div className="grid grid-cols-8 shrink-0">
        {timeline.map((slot) => {
          const snowCm = slot.snowfallCm ?? 0;
          const isSnowOrMixed = slot.precipType === 'snow' || slot.precipType === 'mixed';
          const hasSnow = snowCm >= 0.05;
          const hasRain = slot.precipMm >= 0.05;
          const amountLabel = hasSnow
            ? compact
              ? units === 'metric'
                ? `${snowCm.toFixed(1)}cm`
                : `${(snowCm / 2.54).toFixed(1)}"`
              : formatSnowAmount(snowCm, units)
            : hasRain
              ? compact
                ? units === 'metric'
                  ? `${slot.precipMm.toFixed(1)}mm`
                  : `${(slot.precipMm / 25.4).toFixed(2)}"`
                : formatPrecipAmount(slot.precipMm, units)
              : `${slot.precipProb}%`;

          return (
            <div key={`lbl-${slot.timeIso}`} className="flex flex-col items-center min-w-0 px-0.5 leading-tight gap-0.5">
              <span
                className="text-[11px] sm:text-xs font-bold tabular-nums truncate max-w-full leading-tight"
                style={{
                  color: isSnowOrMixed
                    ? '#0284c7'
                    : hasRain
                      ? 'var(--sync-accent)'
                      : 'var(--sync-ink-muted)',
                }}
              >
                {amountLabel}
              </span>
              <span
                className="text-[10px] sm:text-xs font-semibold truncate max-w-full leading-tight"
                style={{ color: 'var(--sync-ink-muted)' }}
              >
                {slot.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
