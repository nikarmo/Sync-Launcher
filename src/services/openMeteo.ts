import { AppLanguage, UnitSystem } from '../types/launcher';

export type WeatherIconKey =
  | 'sun'
  | 'moon'
  | 'partly-cloudy'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'storm';

export interface WmoDescription {
  label: string;
  roadHint: string;
  iconKey: WeatherIconKey;
}

export type PrecipType = 'none' | 'rain' | 'snow' | 'mixed';

export interface HourlyWeatherPoint {
  timeIso: string;
  label: string;
  tempF: number;
  precipProb: number;
  precipMm: number;
  snowfallCm: number;
  weatherCode: number;
  isDay: boolean;
}

export interface RainTimelinePoint {
  timeIso: string;
  label: string;
  tempF: number;
  precipMm: number;
  snowfallCm: number;
  precipProb: number;
  precipType: PrecipType;
  intensity: 'none' | 'light' | 'moderate' | 'heavy';
}

export interface DailyWeatherPoint {
  dateIso: string;
  dayLabel: string;
  highF: number;
  lowF: number;
  precipProbMax: number;
  precipSumMm: number;
  snowfallSumCm: number;
  weatherCode: number;
}

/** Low and middle clouds hour by hour; high ones hardly take any light. */
export interface CloudForecast {
  fromMs: number;
  percent: number[];
}

export interface LiveWeatherData {
  locationName: string;
  lat: number;
  lng: number;
  updatedAt: number;
  current: {
    tempF: number;
    feelsLikeF: number;
    humidityPct: number;
    windMph: number;
    windDirDeg: number;
    windCompass: string;
    weatherCode: number;
    isDay: boolean;
    visibilityMeters: number | null;
    precipProbNow: number;
    precipMmNow: number;
    snowfallCmNow: number;
  };
  hourly: HourlyWeatherPoint[];
  rainTimeline: RainTimelinePoint[];
  daily: DailyWeatherPoint[];
  sunriseIso: string | null;
  sunsetIso: string | null;
  /** Missing in a forecast saved by an older version */
  clouds?: CloudForecast;
}

export interface OpenMeteoCityResult {
  id: number;
  name: string;
  admin1?: string;
  country?: string;
  latitude: number;
  longitude: number;
}

export function degreesToCompass(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const normalized = ((deg % 360) + 360) % 360;
  return dirs[Math.round(normalized / 45) % 8];
}

export function classifyRainIntensity(mmPerHour: number): 'none' | 'light' | 'moderate' | 'heavy' {
  if (mmPerHour <= 0.05) return 'none';
  if (mmPerHour < 2.5) return 'light';
  if (mmPerHour < 7.6) return 'moderate';
  return 'heavy';
}

export function formatPrecipAmount(mm: number, units: UnitSystem, includePerHour = false): string {
  const safeMm = Math.max(0, Number.isFinite(mm) ? mm : 0);
  const suffix = includePerHour ? '/h' : '';
  if (units === 'metric') {
    if (safeMm === 0) return `0 mm${suffix}`;
    return `${safeMm < 10 ? safeMm.toFixed(1) : Math.round(safeMm)} mm${suffix}`;
  }
  const inches = safeMm / 25.4;
  if (inches < 0.005) return `0.00 in${suffix}`;
  return `${inches.toFixed(2)} in${suffix}`;
}

export function formatSnowAmount(cm: number, units: UnitSystem, includePerHour = false): string {
  const safeCm = Math.max(0, Number.isFinite(cm) ? cm : 0);
  const suffix = includePerHour ? '/h' : '';
  if (units === 'metric') {
    if (safeCm === 0) return `0 cm${suffix}`;
    return `${safeCm < 10 ? safeCm.toFixed(1) : Math.round(safeCm)} cm${suffix}`;
  }
  const inches = safeCm / 2.54;
  if (inches < 0.05) return `0.0 in${suffix}`;
  return `${inches.toFixed(1)} in${suffix}`;
}

export function describeRainSummary(
  timeline: RainTimelinePoint[],
  units: UnitSystem,
  lang: AppLanguage = 'pl'
): string {
  const isPl = lang === 'pl';
  if (!timeline || timeline.length === 0) {
    return isPl ? 'Prognoza opadów niedostępna' : 'Precipitation forecast unavailable';
  }
  const wetSlots = timeline.filter(
    (s) => s.precipMm >= 0.1 || s.snowfallCm >= 0.05 || s.precipProb >= 40
  );
  if (wetSlots.length === 0) {
    const maxProb = Math.max(...timeline.map((s) => s.precipProb));
    if (isPl) {
      return maxProb > 0
        ? `Sucho przez kolejne ${timeline.length}h · maks. ${maxProb}% szans`
        : `Brak opadów przez kolejne ${timeline.length} godzin`;
    }
    return maxProb > 0
      ? `Dry for the next ${timeline.length}h · max ${maxProb}% chance`
      : `No precipitation expected for the next ${timeline.length} hours`;
  }

  const hasSnow = timeline.some((s) => s.precipType === 'snow');
  const hasMixed = timeline.some((s) => s.precipType === 'mixed');
  const isSnowDominant = hasSnow || hasMixed;

  const peak = timeline.reduce((best, cur) => {
    const curScore = Math.max(cur.precipMm, cur.snowfallCm * 1.4);
    const bestScore = Math.max(best.precipMm, best.snowfallCm * 1.4);
    return curScore > bestScore || (curScore === bestScore && cur.precipProb > best.precipProb)
      ? cur
      : best;
  });

  const peakStr =
    peak.snowfallCm >= 0.05
      ? formatSnowAmount(peak.snowfallCm, units, true)
      : formatPrecipAmount(peak.precipMm, units, true);

  const nowWet = timeline[0].precipMm >= 0.1 || timeline[0].snowfallCm >= 0.05;
  if (nowWet) {
    const clearing = timeline
      .slice(1)
      .find((s) => s.precipMm < 0.1 && s.snowfallCm < 0.05 && s.precipProb < 35);
    const nowIsSnow = timeline[0].precipType === 'snow';
    const nowIsMixed = timeline[0].precipType === 'mixed';
    const rateStr =
      timeline[0].snowfallCm >= 0.05
        ? formatSnowAmount(timeline[0].snowfallCm, units, true)
        : formatPrecipAmount(timeline[0].precipMm, units, true);
    const nowWord = isPl
      ? nowIsMixed
        ? 'Deszcz ze śniegiem teraz'
        : nowIsSnow
          ? 'Śnieg teraz'
          : 'Opady teraz'
      : nowIsMixed
        ? 'Sleet / mix now'
        : nowIsSnow
          ? 'Snow now'
          : 'Rain now';
    if (clearing) {
      return isPl
        ? `${nowWord} (${rateStr}) · słabnie ok. ${clearing.label}`
        : `${nowWord} (${rateStr}) · easing near ${clearing.label}`;
    }
    return isPl
      ? `${nowIsSnow ? 'Śnieg utrzymuje się' : 'Opady utrzymują się'} · maks. ${peakStr} o ${peak.label}`
      : `${nowIsSnow ? 'Snow continuing' : 'Precipitation continuing'} · peak ${peakStr} at ${peak.label}`;
  }

  const firstWet = wetSlots[0];
  const isFirstNow = firstWet === timeline[0];
  const whenStrPl = isFirstNow ? 'teraz' : `ok. ${firstWet.label}`;
  const whenStrEn = isFirstNow ? 'now' : `around ${firstWet.label}`;
  const noun = isPl
    ? hasMixed
      ? 'Deszcz ze śniegiem'
      : hasSnow
        ? 'Śnieg'
        : 'Deszcz'
    : hasMixed
      ? 'Sleet / mix'
      : hasSnow
        ? 'Snow'
        : 'Rain';

  if (peak.precipMm >= 0.1 || peak.snowfallCm >= 0.05) {
    return isPl
      ? `${noun} ${whenStrPl} · maks. ${peakStr} (${peak.precipProb}%)`
      : `${noun} ${whenStrEn} · peak ${peakStr} (${peak.precipProb}%)`;
  }
  return isPl
    ? `${isSnowDominant ? 'Możliwy śnieg' : 'Możliwy deszcz'} ${whenStrPl} · do ${peak.precipProb}%`
    : `${isSnowDominant ? 'Chance of snow' : 'Chance of rain'} ${isFirstNow ? 'now' : `near ${firstWet.label}`} · up to ${peak.precipProb}%`;
}

export function describeWmoCode(code: number, isDay = true, lang: AppLanguage = 'pl'): WmoDescription {
  const isPl = lang === 'pl';
  if (code === 0) {
    return {
      label: isPl ? (isDay ? 'Bezchmurnie' : 'Pogodna noc') : isDay ? 'Clear Sky' : 'Clear Night',
      roadHint: isPl ? 'Suche drogi' : 'Dry Roads',
      iconKey: isDay ? 'sun' : 'moon',
    };
  }
  if (code === 1 || code === 2) {
    return {
      label: isPl
        ? code === 1
          ? 'Przeważnie pogodnie'
          : 'Częściowe zachmurzenie'
        : code === 1
          ? 'Mostly Clear'
          : 'Partly Cloudy',
      roadHint: isPl ? 'Dobra widoczność' : 'Good Visibility',
      iconKey: 'partly-cloudy',
    };
  }
  if (code === 3) {
    return {
      label: isPl ? 'Pochmurno' : 'Overcast',
      roadHint: isPl ? 'Suche drogi' : 'Dry Roads',
      iconKey: 'cloudy',
    };
  }
  if (code === 45 || code === 48) {
    return {
      label: isPl ? (code === 48 ? 'Marznąca mgła' : 'Mgła') : code === 48 ? 'Freezing Fog' : 'Fog',
      roadHint: isPl ? 'Słaba widoczność · Mgła' : 'Low Visibility · Fog',
      iconKey: 'fog',
    };
  }
  if (code >= 51 && code <= 57) {
    return {
      label: isPl
        ? code >= 56
          ? 'Marznąca mżawka'
          : 'Mżawka'
        : code >= 56
          ? 'Freezing Drizzle'
          : 'Drizzle',
      roadHint: isPl
        ? code >= 56
          ? 'Uwaga · Oblodzenie'
          : 'Wilgotna nawierzchnia'
        : code >= 56
          ? 'Icy Caution'
          : 'Damp Roads',
      iconKey: 'drizzle',
    };
  }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    const heavy = code === 65 || code === 82;
    const freezing = code === 66 || code === 67;
    return {
      label: isPl
        ? freezing
          ? 'Marznący deszcz'
          : heavy
            ? 'Silny deszcz'
            : 'Deszcz'
        : freezing
          ? 'Freezing Rain'
          : heavy
            ? 'Heavy Rain'
            : 'Rain',
      roadHint: isPl
        ? freezing
          ? 'Ślisko · Gołoledź'
          : heavy
            ? 'Mokro · Ryzyko aquaplaningu'
            : 'Mokra nawierzchnia'
        : freezing
          ? 'Icy Roads · Caution'
          : heavy
            ? 'Wet · Hydroplane Risk'
            : 'Wet Roads',
      iconKey: 'rain',
    };
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return {
      label: isPl
        ? code === 75 || code === 86
          ? 'Intensywny śnieg'
          : 'Śnieg'
        : code === 75 || code === 86
          ? 'Heavy Snow'
          : 'Snow',
      roadHint: isPl ? 'Ślisko · Śnieg/Lód' : 'Slippery · Snow/Ice',
      iconKey: 'snow',
    };
  }
  if (code >= 95 && code <= 99) {
    return {
      label: isPl
        ? code >= 96
          ? 'Burza z gradem'
          : 'Burza'
        : code >= 96
          ? 'Thunderstorm & Hail'
          : 'Thunderstorm',
      roadHint: isPl ? 'Uwaga · Burza' : 'Storm Caution',
      iconKey: 'storm',
    };
  }
  return {
    label: isPl ? 'Zmienna pogoda' : 'Variable',
    roadHint: isPl ? 'Sprawdź warunki na drodze' : 'Check Road Conditions',
    iconKey: 'partly-cloudy',
  };
}

export function formatWind(mph: number, compass: string, units: UnitSystem): string {
  if (units === 'metric') {
    return `${Math.round(mph * 1.60934)} km/h ${compass}`;
  }
  return `${Math.round(mph)} mph ${compass}`;
}

export function formatVisibility(
  meters: number | null,
  units: UnitSystem,
  lang: AppLanguage = 'pl'
): string {
  const clearWord = lang === 'pl' ? 'Dobra' : 'Clear';
  if (meters == null || !Number.isFinite(meters)) {
    return units === 'metric' ? `16 km · ${clearWord}` : `10 mi ${clearWord}`;
  }
  if (units === 'metric') {
    const km = meters / 1000;
    return km >= 10 ? `${Math.round(km)} km` : `${km.toFixed(1)} km`;
  }
  const mi = meters / 1609.344;
  return mi >= 9.5 ? `${Math.round(mi)} mi` : `${mi.toFixed(1)} mi`;
}

function formatHourLabel(iso: string, clock24h: boolean, lang: AppLanguage): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso.slice(11, 16);
  return dt.toLocaleTimeString(lang === 'pl' ? 'pl-PL' : 'en-US', {
    hour: clock24h ? '2-digit' : 'numeric',
    minute: clock24h ? '2-digit' : undefined,
    hour12: !clock24h,
  });
}

function formatDayLabel(isoDate: string, index: number, lang: AppLanguage): string {
  if (index === 0) return lang === 'pl' ? 'Dziś' : 'Today';
  const dt = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(dt.getTime())) return isoDate;
  const raw = dt.toLocaleDateString(lang === 'pl' ? 'pl-PL' : 'en-US', { weekday: 'long' });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

/**
 * Fetches live current, hourly, 8-hour rain precipitation timeline, and 5-day forecast from Open-Meteo.
 */
export async function fetchOpenMeteoWeather(
  lat: number,
  lng: number,
  locationName: string,
  clock24h = false,
  lang: AppLanguage = 'pl'
): Promise<LiveWeatherData> {
  const params = new URLSearchParams({
    latitude: lat.toFixed(4),
    longitude: lng.toFixed(4),
    current:
      'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,rain,snowfall,weather_code,wind_speed_10m,wind_direction_10m,is_day',
    hourly:
      'temperature_2m,precipitation_probability,precipitation,rain,snowfall,weather_code,visibility,is_day,cloud_cover_low,cloud_cover_mid',
    daily:
      'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,snowfall_sum,sunrise,sunset',
    temperature_unit: 'fahrenheit',
    wind_speed_unit: 'mph',
    timezone: 'auto',
    forecast_days: '5',
  });

  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
  if (!res.ok) {
    throw new Error(`Open-Meteo HTTP ${res.status}`);
  }

  const data = await res.json();
  const cur = data?.current;
  const hourlyRaw = data?.hourly;
  const dailyRaw = data?.daily;

  if (!cur || typeof cur.temperature_2m !== 'number') {
    throw new Error('Invalid weather response from Open-Meteo');
  }

  const hourlyTimes: string[] = Array.isArray(hourlyRaw?.time) ? hourlyRaw.time : [];
  const currentTimeStr: string = typeof cur.time === 'string' ? cur.time : '';
  const currentHourPrefix = currentTimeStr.slice(0, 13);

  let startIdx = hourlyTimes.findIndex((t) => t.startsWith(currentHourPrefix));
  if (startIdx < 0) startIdx = 0;

  const visVal = hourlyRaw?.visibility?.[startIdx];
  const visibilityMeters = typeof visVal === 'number' ? visVal : null;
  const precipNowVal = hourlyRaw?.precipitation_probability?.[startIdx];
  const precipProbNow = typeof precipNowVal === 'number' ? Math.round(precipNowVal) : 0;
  const precipMmNow = Math.max(
    Number(cur.precipitation ?? 0),
    Number(cur.rain ?? 0),
    Number(hourlyRaw?.precipitation?.[startIdx] ?? 0)
  );
  const snowfallCmNow = Math.max(
    Number(cur.snowfall ?? 0),
    Number(hourlyRaw?.snowfall?.[startIdx] ?? 0)
  );

  // Build 5 upcoming slots spaced every 2 hours starting from current hour
  const hourly: HourlyWeatherPoint[] = [];
  for (let step = 0; step < 5; step++) {
    const idx = startIdx + step * 2;
    if (idx >= hourlyTimes.length) break;
    const precipMm = Math.max(
      Number(hourlyRaw?.precipitation?.[idx] ?? 0),
      Number(hourlyRaw?.rain?.[idx] ?? 0)
    );
    const snowfallCm = Number(hourlyRaw?.snowfall?.[idx] ?? 0);
    hourly.push({
      timeIso: hourlyTimes[idx],
      label: step === 0 ? (lang === 'pl' ? 'Teraz' : 'Now') : formatHourLabel(hourlyTimes[idx], clock24h, lang),
      tempF: Math.round(Number(hourlyRaw?.temperature_2m?.[idx] ?? cur.temperature_2m)),
      precipProb: Math.round(Number(hourlyRaw?.precipitation_probability?.[idx] ?? 0)),
      precipMm: Number(precipMm.toFixed(2)),
      snowfallCm: Number(snowfallCm.toFixed(2)),
      weatherCode: Number(hourlyRaw?.weather_code?.[idx] ?? cur.weather_code ?? 0),
      isDay: Number(hourlyRaw?.is_day?.[idx] ?? cur.is_day ?? 1) === 1,
    });
  }

  // Build 8 consecutive hourly rain/snow precipitation bars starting from current hour
  const rainTimeline: RainTimelinePoint[] = [];
  for (let step = 0; step < 8; step++) {
    const idx = startIdx + step;
    if (idx >= hourlyTimes.length) break;
    const rainMm = Number(hourlyRaw?.rain?.[idx] ?? 0);
    const precipMm = Math.max(Number(hourlyRaw?.precipitation?.[idx] ?? 0), rainMm);
    const snowfallCm = Number(hourlyRaw?.snowfall?.[idx] ?? 0);
    const wmoCode = Number(hourlyRaw?.weather_code?.[idx] ?? cur.weather_code ?? 0);
    const isSnowCode = (wmoCode >= 71 && wmoCode <= 77) || wmoCode === 85 || wmoCode === 86;
    const precipProb = Math.round(Number(hourlyRaw?.precipitation_probability?.[idx] ?? 0));

    let precipType: PrecipType = 'none';
    if (snowfallCm >= 0.05 && rainMm >= 0.1) {
      precipType = 'mixed';
    } else if (snowfallCm >= 0.05 || (isSnowCode && precipMm >= 0.05)) {
      precipType = 'snow';
    } else if (precipMm >= 0.05) {
      precipType = 'rain';
    }

    rainTimeline.push({
      timeIso: hourlyTimes[idx],
      label: step === 0 ? (lang === 'pl' ? 'Teraz' : 'Now') : formatHourLabel(hourlyTimes[idx], clock24h, lang),
      tempF: Math.round(Number(hourlyRaw?.temperature_2m?.[idx] ?? cur.temperature_2m)),
      precipMm: Number(precipMm.toFixed(2)),
      snowfallCm: Number(snowfallCm.toFixed(2)),
      precipProb,
      precipType,
      intensity: classifyRainIntensity(Math.max(precipMm, snowfallCm * 1.4)),
    });
  }

  const dailyDates: string[] = Array.isArray(dailyRaw?.time) ? dailyRaw.time : [];
  const daily: DailyWeatherPoint[] = dailyDates.slice(0, 5).map((dateIso, i) => ({
    dateIso,
    dayLabel: formatDayLabel(dateIso, i, lang),
    highF: Math.round(Number(dailyRaw?.temperature_2m_max?.[i] ?? cur.temperature_2m)),
    lowF: Math.round(Number(dailyRaw?.temperature_2m_min?.[i] ?? cur.temperature_2m)),
    precipProbMax: Math.round(Number(dailyRaw?.precipitation_probability_max?.[i] ?? 0)),
    precipSumMm: Number(Number(dailyRaw?.precipitation_sum?.[i] ?? 0).toFixed(1)),
    snowfallSumCm: Number(Number(dailyRaw?.snowfall_sum?.[i] ?? 0).toFixed(1)),
    weatherCode: Number(dailyRaw?.weather_code?.[i] ?? cur.weather_code ?? 0),
  }));

  // The hours are local to the place, without an offset
  const cloudsFromMs =
    Date.parse(`${hourlyTimes[startIdx]}Z`) - Number(data?.utc_offset_seconds ?? 0) * 1000;
  const cloudPercent = hourlyTimes.slice(startIdx, startIdx + 25).map((_, i) =>
    Math.max(
      Number(hourlyRaw?.cloud_cover_low?.[startIdx + i] ?? 0),
      Number(hourlyRaw?.cloud_cover_mid?.[startIdx + i] ?? 0)
    )
  );

  const windDirDeg = Number(cur.wind_direction_10m ?? 0);

  return {
    locationName,
    lat,
    lng,
    updatedAt: Date.now(),
    current: {
      tempF: Math.round(Number(cur.temperature_2m)),
      feelsLikeF: Math.round(Number(cur.apparent_temperature ?? cur.temperature_2m)),
      humidityPct: Math.round(Number(cur.relative_humidity_2m ?? 0)),
      windMph: Number(cur.wind_speed_10m ?? 0),
      windDirDeg,
      windCompass: degreesToCompass(windDirDeg),
      weatherCode: Number(cur.weather_code ?? 0),
      isDay: Number(cur.is_day ?? 1) === 1,
      visibilityMeters,
      precipProbNow,
      precipMmNow: Number(precipMmNow.toFixed(2)),
      snowfallCmNow: Number(snowfallCmNow.toFixed(2)),
    },
    hourly,
    rainTimeline,
    daily,
    sunriseIso: typeof dailyRaw?.sunrise?.[0] === 'string' ? dailyRaw.sunrise[0] : null,
    sunsetIso: typeof dailyRaw?.sunset?.[0] === 'string' ? dailyRaw.sunset[0] : null,
    clouds: Number.isFinite(cloudsFromMs)
      ? { fromMs: cloudsFromMs, percent: cloudPercent }
      : undefined,
  };
}

/**
 * Searches cities via Open-Meteo's free keyless Geocoding API.
 */
export async function searchOpenMeteoCities(
  query: string,
  lang: AppLanguage = 'pl'
): Promise<OpenMeteoCityResult[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const params = new URLSearchParams({
    name: q,
    count: '5',
    language: lang,
    format: 'json',
  });
  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`);
  if (!res.ok) {
    throw new Error(`Open-Meteo Geocoding HTTP ${res.status}`);
  }
  const data = await res.json();
  if (!Array.isArray(data?.results)) return [];
  return data.results.map((r: Record<string, unknown>) => ({
    id: Number(r.id ?? 0),
    name: String(r.name ?? ''),
    admin1: typeof r.admin1 === 'string' ? r.admin1 : undefined,
    country: typeof r.country === 'string' ? r.country : undefined,
    latitude: Number(r.latitude ?? 0),
    longitude: Number(r.longitude ?? 0),
  }));
}
