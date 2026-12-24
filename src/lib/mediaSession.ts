import type { NativeMediaSession } from '../utils/androidBridge';

/** True when nothing but the playback position changed, so the UI need not re-render. */
export function isSameMediaSession(a: NativeMediaSession | null, b: NativeMediaSession): boolean {
  if (!a) return false;
  const { positionSec: _posA, queue: queueA, ...restA } = a;
  const { positionSec: _posB, queue: queueB, ...restB } = b;
  const keys = Object.keys(restB) as (keyof typeof restB)[];
  if (keys.some((k) => restA[k] !== restB[k])) return false;
  return (
    queueA.length === queueB.length &&
    queueA.every((item, i) => {
      const other = queueB[i];
      return (
        item.queueId === other.queueId &&
        item.title === other.title &&
        item.artist === other.artist &&
        item.album === other.album &&
        item.artworkUrl === other.artworkUrl
      );
    })
  );
}
