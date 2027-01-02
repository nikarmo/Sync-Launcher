/** Finds covers for queued songs: music apps hand over only the titles of what plays next. */

export interface CoverQuery {
  title: string;
  artist: string;
}

const CACHE_KEY = 'sync3_queue_covers_v1';
const CACHE_LIMIT = 300;

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ł/gi, 'l')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/** "Song (feat. X) - Remastered 2011" → "Song" */
const plainTitle = (title: string) =>
  title
    .replace(/\s*[([](feat|ft|with|remaster|deluxe|live|bonus)\b[^)\]]*[)\]]/gi, '')
    .replace(/\s+-\s+.*(remaster|version|edit|mix|live|mono|stereo).*$/i, '')
    .trim() || title;

const firstArtist = (artist: string) => artist.split(/,|•|;/)[0].trim();

export const coverKey = ({ title, artist }: CoverQuery) =>
  `${normalize(firstArtist(artist))}|${normalize(title)}`;

export function coverSearchUrl(query: CoverQuery): string {
  const text = `${firstArtist(query.artist)} ${plainTitle(query.title)}`.trim();
  return `https://api.deezer.com/search?limit=8&q=${encodeURIComponent(text)}`;
}

/** Cover address, '' when the catalogue has none, null when the answer is unusable (try again later). */
export function parseCoverSearch(body: string | undefined, query: CoverQuery): string | null {
  if (!body) return null;
  let data: unknown;
  try {
    data = (JSON.parse(body) as { data?: unknown }).data;
  } catch {
    return null;
  }
  if (!Array.isArray(data)) return null;

  const artist = normalize(firstArtist(query.artist));
  const title = normalize(plainTitle(query.title));
  const songs = data
    .map((item) => ({
      title: normalize(plainTitle(String(item?.title ?? ''))),
      artist: normalize(String(item?.artist?.name ?? '')),
      cover: String(item?.album?.cover_medium ?? ''),
    }))
    .filter(
      (song) =>
        song.cover.startsWith('https://') &&
        song.artist &&
        (song.artist.includes(artist) || artist.includes(song.artist))
    );
  // A different song by the same artist would show a wrong cover
  const match =
    songs.find((song) => song.title === title) ??
    songs.find((song) => song.title && (song.title.startsWith(title) || title.startsWith(song.title)));
  return match?.cover ?? '';
}

/** The same cover in a size for the big picture */
export const largeCover = (url: string) => url.replace('/250x250-', '/500x500-');

export function loadCoverCache(): Record<string, string> {
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE_KEY) ?? '{}');
    return saved && typeof saved === 'object' ? saved : {};
  } catch {
    return {};
  }
}

export function saveCoverCache(covers: Record<string, string>): void {
  try {
    const recent = Object.entries(covers).slice(-CACHE_LIMIT);
    localStorage.setItem(CACHE_KEY, JSON.stringify(Object.fromEntries(recent)));
  } catch {
    // Covers will simply be looked up again
  }
}
