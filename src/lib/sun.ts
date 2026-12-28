import type { CloudForecast } from '../services/openMeteo';
import type { LatLng } from './geo';

const RAD = Math.PI / 180;
const J2000_MS = Date.UTC(2000, 0, 1, 12);

/** The upper edge of the sun touches the horizon, with the usual refraction */
const SUNSET_DEG = -0.833;
/** The end of civil twilight */
const DARK_BELOW_DEG = -6;
const FULL_LIGHT_ABOVE_DEG = 5;
/** A full cover lets through about 1/7 of the light, as much as a clear sky with the sun this much lower */
const OVERCAST_DEG = 3;
const HOUR_MS = 3600000;

/** Degrees above the horizon, good to a fraction of a degree. Needs no connection. */
export function sunAltitudeDeg({ lat, lng }: LatLng, timeMs: number): number {
  const days = (timeMs - J2000_MS) / 86400000;
  const anomaly = (357.529 + 0.98560028 * days) * RAD;
  const longitude =
    (280.459 + 0.98564736 * days + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * RAD;
  const tilt = 23.439 * RAD;
  const declination = Math.asin(Math.sin(tilt) * Math.sin(longitude));
  const ascension = Math.atan2(Math.cos(tilt) * Math.sin(longitude), Math.cos(longitude));
  const siderealTime = (280.46062 + 360.98564737 * days + lng) * RAD;
  const altitude = Math.asin(
    Math.sin(lat * RAD) * Math.sin(declination) +
      Math.cos(lat * RAD) * Math.cos(declination) * Math.cos(siderealTime - ascension)
  );
  return altitude / RAD;
}

/** Broken clouds take little light, a closed layer takes most of it. */
const dimmingDeg = (coverPercent: number) => OVERCAST_DEG * (coverPercent / 100) ** 3;

/**
 * How much lower the sun seems to be because of the clouds. Goes evenly from hour to hour, so a new
 * hour is never a jump; without a forecast for this time the sky counts as clear.
 */
export function cloudDimmingDeg(clouds: CloudForecast | undefined, timeMs: number): number {
  if (!clouds) return 0;
  const hours = (timeMs - clouds.fromMs) / HOUR_MS;
  const index = Math.floor(hours);
  const before = clouds.percent[index];
  const after = clouds.percent[index + 1];
  if (before === undefined || after === undefined) return 0;
  return dimmingDeg(before) + (dimmingDeg(after) - dimmingDeg(before)) * (hours - index);
}

export const isSunDown = (altitudeDeg: number) => altitudeDeg < SUNSET_DEG;

/** Screen brightness between the night and the day level, following the light outside. */
export function sunBrightness(altitudeDeg: number, night: number, day: number): number {
  const light = (altitudeDeg - DARK_BELOW_DEG) / (FULL_LIGHT_ABOVE_DEG - DARK_BELOW_DEG);
  return Math.round(night + (day - night) * Math.min(1, Math.max(0, light)));
}
