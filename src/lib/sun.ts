import type { LatLng } from './geo';

const RAD = Math.PI / 180;
const J2000_MS = Date.UTC(2000, 0, 1, 12);

/** The upper edge of the sun touches the horizon, with the usual refraction */
const SUNSET_DEG = -0.833;
/** The end of civil twilight */
const DARK_BELOW_DEG = -6;
const FULL_LIGHT_ABOVE_DEG = 5;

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

export const isSunDown = (altitudeDeg: number) => altitudeDeg < SUNSET_DEG;

/** Screen brightness between the night and the day level, following the light outside. */
export function sunBrightness(altitudeDeg: number, night: number, day: number): number {
  const light = (altitudeDeg - DARK_BELOW_DEG) / (FULL_LIGHT_ABOVE_DEG - DARK_BELOW_DEG);
  return Math.round(night + (day - night) * Math.min(1, Math.max(0, light)));
}
