import { InternetRadioNowPlaying, InternetRadioStation } from '../types/launcher';
import { fetchNativeRadioMetadata, isRunningInAndroidApk } from '../utils/androidBridge';

const GENERIC_PLACEHOLDER_IMAGES = ['eurozet.jpg', 'default.jpg', 'no-cover'];

const NOISE_PATTERNS: RegExp[] = [
  /^stop_ad_break$/i,
  /^ad_break$/i,
  /pobierz apk[eę]/i,
  /słuchaj wszędzie/i,
  /dobrze rockuje/i,
  /^rmf\s*(fm|maxx|classic|24)?$/i,
  /^radio\s*(zet|eska|357|nowy świat|plus|pogoda|eskarock)$/i,
  /^radiokiss\s*\/\s*radiokiss$/i,
  /^radio pogoda\s*\/\s*radio pogoda$/i,
];

function isUsefulText(text: string): boolean {
  const cleaned = text.trim();
  if (cleaned.length < 2) return false;
  return !NOISE_PATTERNS.some((re) => re.test(cleaned));
}

function sanitizeCoverUrl(url?: string | null): string | undefined {
  if (!url || typeof url !== 'string') return undefined;
  const trimmed = url.trim();
  if (!trimmed.startsWith('https://')) return undefined;
  const lower = trimmed.toLowerCase();
  if (GENERIC_PLACEHOLDER_IMAGES.some((p) => lower.includes(p))) return undefined;
  return trimmed;
}

function parseRmfPlaylistJson(
  stationId: string,
  rawText: string
): InternetRadioNowPlaying | null {
  try {
    const arr = JSON.parse(rawText);
    if (!Array.isArray(arr) || arr.length === 0) return null;
    const current =
      arr.find((item) => Number(item?.order) === 0) ??
      arr.find((item) => Number(item?.order) === -1) ??
      arr[0];
    if (!current) return null;
    const title = String(current.title ?? '').trim();
    const artist = String(current.author ?? '').trim();
    if (!isUsefulText(title) && !isUsefulText(artist)) return null;
    const nextItem = arr.find((item) => Number(item?.order) === 1);
    const nextAuthor = String(nextItem?.author ?? '').trim();
    const nextTitle = String(nextItem?.title ?? '').trim();
    const nextTrack =
      nextAuthor && nextTitle ? `${nextAuthor} – ${nextTitle}` : nextTitle || undefined;

    return {
      stationId,
      title: title || artist,
      artist: title && artist ? artist : undefined,
      album: String(current.recordTitle ?? '').trim() || undefined,
      coverUrl: sanitizeCoverUrl(current.coverUrl || current.authorUrl),
      nextTrack,
      updatedAt: Date.now(),
    };
  } catch {
    return null;
  }
}

function parseEurozetRds(
  stationId: string,
  rawText: string
): InternetRadioNowPlaying | null {
  try {
    const trimmed = rawText.trim();
    if (!trimmed) return null;
    // Strip JSONP wrapper: rdsData({...})
    const jsonStr = trimmed
      .replace(/^rdsData\s*\(/, '')
      .replace(/\)\s*;?$/, '');
    const parsed = JSON.parse(jsonStr);
    const now = parsed?.now;
    if (!now) return null;
    const title = String(now.title ?? '').trim();
    const artist = String(now.artist ?? '').trim();
    if (!isUsefulText(title) && !isUsefulText(artist)) return null;
    return {
      stationId,
      title: title || artist,
      artist: title && artist ? artist : undefined,
      coverUrl: sanitizeCoverUrl(now.img),
      updatedAt: Date.now(),
    };
  } catch {
    return null;
  }
}

function parseSmcloudNowPlaying(
  stationId: string,
  rawText: string
): InternetRadioNowPlaying | null {
  try {
    const arr = JSON.parse(rawText);
    if (!Array.isArray(arr) || arr.length === 0) return null;
    const current = arr[0];
    if (!current) return null;
    const title = String(current.name ?? current.title ?? '').trim();
    const artistsArr: Array<{ name?: string }> = Array.isArray(current.artists)
      ? current.artists
      : [];
    const artist = artistsArr
      .map((a) => String(a?.name ?? '').trim())
      .filter(Boolean)
      .join(', ');
    if (!isUsefulText(title) && !isUsefulText(artist)) return null;
    return {
      stationId,
      title: title || artist,
      artist: title && artist ? artist : undefined,
      coverUrl: sanitizeCoverUrl(current.image || current.thumb),
      updatedAt: Date.now(),
    };
  } catch {
    return null;
  }
}

function parseIcyStreamTitle(
  stationId: string,
  streamTitle: string
): InternetRadioNowPlaying | null {
  let cleaned = streamTitle.trim();
  if (!cleaned) return null;
  // Strip station prefix like "VOX FM: Celine Dion - Happy Xmas"
  cleaned = cleaned.replace(/^(VOX FM|RMF FM|Radio ZET|ESKA|Antyradio)\s*:\s*/i, '').trim();
  if (!isUsefulText(cleaned)) return null;

  // Agora format: "LADY PANK / ZOSTAWCIE TITANICA"
  const slashParts = cleaned.split(/\s+\/\s+/);
  if (slashParts.length === 2 && slashParts[0].trim() && slashParts[1].trim()) {
    const a = slashParts[0].trim();
    const t = slashParts[1].trim();
    if (a.toLowerCase() === t.toLowerCase()) return null;
    return {
      stationId,
      artist: a,
      title: t,
      updatedAt: Date.now(),
    };
  }

  // Standard Icecast/Shoutcast format: "Artist - Title"
  const dashIdx = cleaned.indexOf(' - ');
  if (dashIdx > 0 && dashIdx < cleaned.length - 3) {
    const artist = cleaned.slice(0, dashIdx).trim();
    const title = cleaned.slice(dashIdx + 3).trim();
    if (isUsefulText(title) || isUsefulText(artist)) {
      return {
        stationId,
        artist,
        title,
        updatedAt: Date.now(),
      };
    }
  }

  // Fallback: show or broadcast title as-is
  return {
    stationId,
    title: cleaned,
    updatedAt: Date.now(),
  };
}

/**
 * Fetches live Now Playing track / show metadata for a Polish internet radio station.
 * Uses direct CORS-enabled official RDS APIs in browsers and enhances with native
 * Android HTTP + ICY stream metadata reads when running inside the APK.
 */
export async function fetchPolishStationNowPlaying(
  station: InternetRadioStation,
  activeStreamUrl: string
): Promise<InternetRadioNowPlaying | null> {
  const { provider, url } = station.metadataApi;

  // 1. Direct browser-accessible CORS endpoints (RMF & Eurozet)
  if ((provider === 'rmfon' || provider === 'eurozet') && url) {
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 4500);
      const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
      window.clearTimeout(timeout);
      if (res.ok) {
        const text = await res.text();
        const parsed =
          provider === 'rmfon'
            ? parseRmfPlaylistJson(station.id, text)
            : parseEurozetRds(station.id, text);
        if (parsed) return parsed;
      }
    } catch {
      // Fall through to native bridge if on Android APK
    }
  }

  // 2. Native Android APK bridge (bypasses browser CORS for ESKA/VOX/ESKA ROCK APIs and reads live ICY stream titles for Radio 357, RNŚ, Złote Przeboje, etc.)
  if (isRunningInAndroidApk()) {
    const apiUrl = provider === 'smcloud' || provider === 'rmfon' || provider === 'eurozet' ? url ?? '' : '';
    const nativeResult = await fetchNativeRadioMetadata(activeStreamUrl, apiUrl);
    if (nativeResult) {
      if (nativeResult.apiBody) {
        const fromApi =
          provider === 'smcloud'
            ? parseSmcloudNowPlaying(station.id, nativeResult.apiBody)
            : provider === 'rmfon'
              ? parseRmfPlaylistJson(station.id, nativeResult.apiBody)
              : provider === 'eurozet'
                ? parseEurozetRds(station.id, nativeResult.apiBody)
                : null;
        if (fromApi) return fromApi;
      }
      if (nativeResult.icyTitle) {
        const fromIcy = parseIcyStreamTitle(station.id, nativeResult.icyTitle);
        if (fromIcy) return fromIcy;
      }
    }
  }

  return null;
}
