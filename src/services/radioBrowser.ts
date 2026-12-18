import { InternetRadioCategory, InternetRadioStation } from '../types/launcher';

interface RadioBrowserRawStation {
  stationuuid: string;
  name: string;
  url: string;
  url_resolved: string;
  favicon: string;
  tags: string;
  country: string;
  countrycode: string;
  state: string;
  codec: string;
  bitrate: number;
  votes: number;
  lastcheckok: number;
}

const RADIO_BROWSER_MIRRORS = [
  'https://de1.api.radio-browser.info',
  'https://fi1.api.radio-browser.info',
  'https://at1.api.radio-browser.info',
];

function inferCategory(tags: string): InternetRadioCategory {
  const lower = tags.toLowerCase();
  if (lower.includes('rock') || lower.includes('metal') || lower.includes('punk')) return 'rock';
  if (
    lower.includes('news') ||
    lower.includes('talk') ||
    lower.includes('info') ||
    lower.includes('speech')
  ) {
    return 'talk';
  }
  if (
    lower.includes('jazz') ||
    lower.includes('chill') ||
    lower.includes('lounge') ||
    lower.includes('classic') ||
    lower.includes('ambient')
  ) {
    return 'chill';
  }
  return 'pop';
}

function pickAccentColor(seed: string): string {
  const palette = [
    '#105dab',
    '#0284c7',
    '#ea580c',
    '#dc2626',
    '#d97706',
    '#16a34a',
    '#7c3aed',
    '#db2777',
    '#0d9488',
  ];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return palette[Math.abs(hash) % palette.length];
}

function normalizeCodec(raw: string): string {
  const upper = (raw || '').trim().toUpperCase();
  if (!upper) return 'MP3';
  if (upper.includes('AAC')) return 'AAC';
  if (upper.includes('OGG')) return 'OGG';
  if (upper.includes('FLAC')) return 'FLAC';
  if (upper.includes('MP3') || upper.includes('MPEG')) return 'MP3';
  return upper.slice(0, 6);
}

/**
 * Searches the public Radio Browser directory for verified HTTPS internet radio streams,
 * grouping duplicates by station name and sorting highest bitrate first.
 */
export async function searchRadioBrowserStations(
  query: string,
  limit = 24
): Promise<InternetRadioStation[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const params = new URLSearchParams({
    name: trimmed,
    hidebroken: 'true',
    order: 'votes',
    reverse: 'true',
    limit: String(Math.max(limit * 2, 40)),
  });

  let rawList: RadioBrowserRawStation[] | null = null;

  for (const base of RADIO_BROWSER_MIRRORS) {
    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 6500);
      const res = await fetch(`${base}/json/stations/search?${params.toString()}`, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      window.clearTimeout(timeoutId);
      if (res.ok) {
        const data = (await res.json()) as RadioBrowserRawStation[];
        if (Array.isArray(data)) {
          rawList = data;
          break;
        }
      }
    } catch {
      // Try next mirror
    }
  }

  if (!rawList) return [];

  const grouped = new Map<string, InternetRadioStation>();

  for (const item of rawList) {
    const streamUrl = (item.url_resolved || item.url || '').trim();
    if (!streamUrl.startsWith('https://')) continue;
    if (item.lastcheckok === 0) continue;
    // Skip HLS playlists that HTML5 Audio on Chromium doesn't decode natively
    if (/\.m3u8(\?|$)/i.test(streamUrl)) continue;

    const cleanName = (item.name || '').trim().replace(/\s+/g, ' ');
    if (!cleanName) continue;

    const key = cleanName.toLowerCase();
    const codec = normalizeCodec(item.codec);
    const bitrate = Number.isFinite(item.bitrate) && item.bitrate > 0 ? Math.round(item.bitrate) : 128;
    const streamEntry = {
      id: `rb-s-${item.stationuuid.slice(0, 12)}`,
      label: `${bitrate} kbps ${codec}`,
      codec,
      bitrateKbps: bitrate,
      url: streamUrl,
    };

    const existing = grouped.get(key);
    if (existing) {
      if (!existing.streams.some((s) => s.url === streamUrl) && existing.streams.length < 4) {
        existing.streams.push(streamEntry);
        existing.streams.sort((a, b) => b.bitrateKbps - a.bitrateKbps);
      }
      if (!existing.logoUrl && item.favicon && item.favicon.startsWith('https://')) {
        existing.logoUrl = item.favicon.trim();
      }
      continue;
    }

    const tagsArr = (item.tags || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 2);
    const genreLabel =
      tagsArr.length > 0
        ? tagsArr.map((t) => t.charAt(0).toUpperCase() + t.slice(1)).join(' · ')
        : 'Radio online';
    const cityLabel = (item.state || item.country || 'Online').trim();
    const logoUrl =
      item.favicon && item.favicon.startsWith('https://') ? item.favicon.trim() : '';

    grouped.set(key, {
      id: `custom-rb-${item.stationuuid.slice(0, 12)}`,
      name: cleanName,
      shortName: cleanName.length > 14 ? `${cleanName.slice(0, 13)}…` : cleanName,
      tagline: item.country || 'Radio Browser',
      genre: genreLabel,
      city: cityLabel,
      category: inferCategory(item.tags || ''),
      logoUrl,
      streams: [streamEntry],
      metadataApi: { provider: 'icy' },
      accentColor: pickAccentColor(cleanName),
      isCustom: true,
    });

    if (grouped.size >= limit) break;
  }

  return Array.from(grouped.values());
}
