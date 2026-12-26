import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import qrcode from 'qrcode-generator';
import { useLauncher } from '../context/LauncherContext';
import { openShareWebPage } from '../utils/androidBridge';

/** Empty edge that cameras need around the code, in its squares */
const MARGIN = 4;

function qrPath(text: string): { path: string; size: number } {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const count = qr.getModuleCount();
  let path = '';
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.isDark(row, col)) path += `M${col + MARGIN} ${row + MARGIN}h1v1h-1z`;
    }
  }
  return { path, size: count + 2 * MARGIN };
}

/** The radio's page for phones without this app, as a code to scan. */
export const ShareQrCode: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t } = useLauncher();
  const [url] = useState(openShareWebPage);
  const qr = useMemo(() => (url ? qrPath(url) : null), [url]);

  useEffect(() => {
    window.addEventListener('sync3-android-shared-link', onClose);
    return () => window.removeEventListener('sync3-android-shared-link', onClose);
  }, [onClose]);

  return createPortal(
    <div
      role="dialog"
      aria-label={t.share.qrTitle}
      className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-black/60"
      onClick={onClose}
    >
      <div
        className="max-w-xl rounded-xl border p-4 flex items-center gap-5"
        style={{
          backgroundColor: 'var(--sync-surface-raised)',
          borderColor: 'var(--sync-border-strong)',
        }}
      >
        {qr && (
          <svg
            viewBox={`0 0 ${qr.size} ${qr.size}`}
            className="w-[min(16rem,70vh)] aspect-square shrink-0 rounded-lg bg-white"
            shapeRendering="crispEdges"
          >
            <path d={qr.path} fill="#000" />
          </svg>
        )}
        <div className="min-w-0">
          <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
            {t.share.qrTitle}
          </div>
          <div className="text-sm mt-1" style={{ color: 'var(--sync-ink-muted)' }}>
            {qr ? t.share.qrHint : t.share.qrNoNetwork}
          </div>
          {qr && (
            <div className="text-xs mt-2 break-all" style={{ color: 'var(--sync-ink-muted)' }}>
              {url}
            </div>
          )}
          <button
            type="button"
            onClick={onClose}
            className="sync-press mt-4 px-5 min-h-[44px] rounded-lg border text-sm font-semibold"
            style={{
              backgroundColor: 'var(--sync-surface-subtle)',
              borderColor: 'var(--sync-border)',
              color: 'var(--sync-ink)',
            }}
          >
            {t.share.dismiss}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
