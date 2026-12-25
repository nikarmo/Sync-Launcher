import { useEffect, useState } from 'react';
import {
  coverKey,
  CoverQuery,
  coverSearchUrl,
  loadCoverCache,
  parseCoverSearch,
  saveCoverCache,
} from '../lib/coverLookup';
import { fetchNativeRadioMetadata, NativeMediaQueueItem } from '../utils/androidBridge';

const RETRY_MS = 60_000;

/** Covers for queue items that came without one. Returns the address, or '' while there is none. */
export function useQueueCovers(queue: NativeMediaQueueItem[]): (item: CoverQuery) => string {
  const [covers, setCovers] = useState(loadCoverCache);
  const [retry, setRetry] = useState(0);
  const wanted = queue
    .filter((item) => !item.artworkUrl && item.title && item.artist)
    .map(({ title, artist }) => ({ title, artist }));
  const wantedKey = JSON.stringify(wanted);

  useEffect(() => {
    let cancelled = false;
    let retryTimer: number | undefined;
    const lookUp = async () => {
      const known = loadCoverCache();
      for (const query of JSON.parse(wantedKey) as CoverQuery[]) {
        const key = coverKey(query);
        if (key in known) continue;
        // One at a time: a car connection is slow and the first songs matter most
        const answer = await fetchNativeRadioMetadata('', coverSearchUrl(query));
        if (cancelled) return;
        const cover = parseCoverSearch(answer?.apiBody, query);
        if (cover === null) {
          retryTimer = window.setTimeout(() => setRetry((n) => n + 1), RETRY_MS);
          return;
        }
        known[key] = cover;
        saveCoverCache(known);
        setCovers({ ...known });
      }
    };
    void lookUp();
    return () => {
      cancelled = true;
      window.clearTimeout(retryTimer);
    };
  }, [wantedKey, retry]);

  return (item) => covers[coverKey(item)] ?? '';
}
