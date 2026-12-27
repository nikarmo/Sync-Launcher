import React, { useEffect, useRef, useState } from 'react';
import { useLauncher, useNav } from '../context/LauncherContext';
import { isFineWhileDriving, SharedLink, sharedLinkLabel } from '../lib/sharedLink';
import { answerSharePairing, openLink } from '../utils/androidBridge';

interface Pairing {
  name: string;
  code: string;
}

const quietButton = {
  backgroundColor: 'var(--sync-surface-subtle)',
  borderColor: 'var(--sync-border)',
  color: 'var(--sync-ink)',
};
const accentButton = {
  backgroundColor: 'var(--sync-accent)',
  borderColor: 'var(--sync-accent)',
  color: 'var(--sync-on-color)',
};

/** Links sent from a phone, and the question whether a new phone may send them. */
export const SharedFromPhone: React.FC = () => {
  const { t } = useLauncher();
  const { nav } = useNav();
  const isMoving = nav.speedMph > 0;
  const isMovingRef = useRef(isMoving);
  isMovingRef.current = isMoving;

  const [pairing, setPairing] = useState<Pairing | null>(null);
  const [link, setLink] = useState<SharedLink | null>(null);
  const [failed, setFailed] = useState(false);

  const open = (shared: SharedLink) => {
    const opened = openLink(shared.url);
    setFailed(!opened);
    setLink(opened ? null : shared);
  };

  useEffect(() => {
    const onPairing = (e: Event) => setPairing((e as CustomEvent<Pairing | null>).detail);
    const onLink = (e: Event) => {
      const shared = (e as CustomEvent<SharedLink>).detail;
      const mayOpen = !isMovingRef.current || isFineWhileDriving(shared.url);
      // With Waze or another app in front, the link waits instead of covering it
      if (mayOpen && !document.hidden) {
        open(shared);
      } else {
        setFailed(false);
        setLink(shared);
      }
    };
    window.addEventListener('sync3-android-share-pairing', onPairing);
    window.addEventListener('sync3-android-shared-link', onLink);
    return () => {
      window.removeEventListener('sync3-android-share-pairing', onPairing);
      window.removeEventListener('sync3-android-shared-link', onLink);
    };
  }, []);

  const mustWait = link !== null && isMoving && !isFineWhileDriving(link.url);

  return (
    <>
      {link && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 px-4 py-1.5 border-b shrink-0"
          style={{ backgroundColor: 'var(--sync-surface-raised)', borderColor: 'var(--sync-border)' }}
        >
          <div className="min-w-0">
            <div className="text-sm font-semibold truncate" style={{ color: 'var(--sync-ink)' }}>
              {sharedLinkLabel(link)}
            </div>
            <div className="text-xs truncate" style={{ color: 'var(--sync-ink-muted)' }}>
              {failed
                ? t.share.noApp
                : mustWait
                  ? t.share.waitForStop
                  : `${t.share.from} ${link.phone}`.trim()}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => open(link)}
              disabled={mustWait}
              className="sync-press px-4 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap disabled:opacity-50"
              style={accentButton}
            >
              {t.share.open}
            </button>
            <button
              type="button"
              onClick={() => setLink(null)}
              className="sync-press px-4 min-h-[44px] rounded-lg text-sm font-semibold whitespace-nowrap"
              style={{ color: 'var(--sync-ink-muted)' }}
            >
              {t.share.dismiss}
            </button>
          </div>
        </div>
      )}

      {pairing && (
        <div
          role="dialog"
          aria-label={t.share.pairTitle}
          className="absolute inset-0 z-[65] flex items-center justify-center p-4 bg-black/60"
        >
          <div
            className="w-full max-w-md rounded-xl border p-5 text-center"
            style={{
              backgroundColor: 'var(--sync-surface-raised)',
              borderColor: 'var(--sync-border-strong)',
            }}
          >
            <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
              {t.share.pairTitle} {pairing.name}?
            </div>
            <div
              className="font-display text-4xl font-bold tracking-widest my-3"
              style={{ color: 'var(--sync-accent)' }}
            >
              {pairing.code}
            </div>
            <div className="text-sm" style={{ color: 'var(--sync-ink-muted)' }}>
              {t.share.pairHint}
            </div>
            <div className="flex gap-3 mt-4">
              <button
                type="button"
                onClick={() => answerSharePairing(true)}
                className="sync-press flex-1 min-h-[3rem] rounded-lg border text-sm font-semibold"
                style={accentButton}
              >
                {t.share.pairAccept}
              </button>
              <button
                type="button"
                onClick={() => answerSharePairing(false)}
                className="sync-press flex-1 min-h-[3rem] rounded-lg border text-sm font-semibold"
                style={quietButton}
              >
                {t.share.pairReject}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
