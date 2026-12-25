import L from 'leaflet';

const CACHE_NAME = 'sync3-map-tiles-v1';
const FRESH_FOR_MS = 14 * 24 * 60 * 60 * 1000;
/** Roughly 50 MB; enough for the everyday area at the zoom levels used while driving. */
const MAX_TILES = 3500;
const SAVED_AT_HEADER = 'x-sync3-saved-at';

let savedSinceTrim = 0;

async function openTileCache(): Promise<Cache | null> {
  try {
    return typeof caches === 'undefined' ? null : await caches.open(CACHE_NAME);
  } catch {
    return null;
  }
}

async function trimOldest(cache: Cache): Promise<void> {
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_TILES)).map((k) => cache.delete(k)));
}

async function saveTile(cache: Cache, key: string, blob: Blob): Promise<void> {
  try {
    await cache.put(
      key,
      new Response(blob, {
        headers: { 'content-type': blob.type, [SAVED_AT_HEADER]: String(Date.now()) },
      })
    );
    savedSinceTrim += 1;
    if (savedSinceTrim >= 100) {
      savedSinceTrim = 0;
      await trimOldest(cache);
    }
  } catch {
    // Storage full: the map still works, only without offline copies
  }
}

/** Saved copy when recent, otherwise the network, otherwise any saved copy however old. */
export async function loadTile(url: string, key: string, signal?: AbortSignal): Promise<Blob> {
  const cache = await openTileCache();
  const saved = await cache?.match(key);
  const age = Date.now() - Number(saved?.headers.get(SAVED_AT_HEADER) ?? 0);
  if (saved && age < FRESH_FOR_MS) return saved.blob();
  try {
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(`Tile HTTP ${res.status}`);
    const blob = await res.blob();
    if (cache) void saveTile(cache, key, blob);
    return blob;
  } catch (err) {
    if (saved && !signal?.aborted) return saved.blob();
    throw err;
  }
}

/** Map layer that keeps every tile it has shown, so known areas also work without internet. */
class OfflineTileLayer extends L.TileLayer {
  private requests = new Map<HTMLElement, AbortController>();

  override onAdd(map: L.Map): this {
    this.on('tileunload', this.cancelTile, this);
    super.onAdd(map);
    return this;
  }

  override onRemove(map: L.Map): this {
    super.onRemove(map);
    this.requests.forEach((request) => request.abort());
    this.requests.clear();
    this.off('tileunload', this.cancelTile, this);
    return this;
  }

  private cancelTile(event: L.TileEvent): void {
    this.requests.get(event.tile)?.abort();
    this.requests.delete(event.tile);
  }

  override createTile(coords: L.Coords, done: L.DoneCallback): HTMLElement {
    const tile = document.createElement('img');
    tile.alt = '';
    const url = this.getTileUrl(coords);
    // Map servers a / b / c / d hold the same picture, so save it only once
    const key = url.replace(/^https:\/\/[a-d]\.basemaps/, 'https://basemaps');
    const request = new AbortController();
    this.requests.set(tile, request);
    loadTile(url, key, request.signal)
      .then((blob) => {
        const objectUrl = URL.createObjectURL(blob);
        tile.onload = () => {
          URL.revokeObjectURL(objectUrl);
          done(undefined, tile);
        };
        tile.onerror = () => {
          URL.revokeObjectURL(objectUrl);
          done(new Error('Unreadable tile'), tile);
        };
        tile.src = objectUrl;
      })
      .catch((err: Error) => {
        if (!request.signal.aborted) done(err, tile);
      })
      .finally(() => this.requests.delete(tile));
    return tile;
  }
}

export function createOfflineTileLayer(url: string, options: L.TileLayerOptions): L.TileLayer {
  return new OfflineTileLayer(url, options);
}
