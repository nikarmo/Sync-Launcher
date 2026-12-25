import React, { useEffect, useState } from 'react';
import { useLauncher } from '../context/LauncherContext';
import { getAppWindowSupport, openNativeDeveloperOptions } from '../utils/androidBridge';

const buttonStyle = {
  backgroundColor: 'var(--sync-surface-subtle)',
  borderColor: 'var(--sync-border)',
  color: 'var(--sync-ink)',
};

/** Shown after Android opened an app full screen although a floating window was asked for. */
export const AppWindowNotice: React.FC = () => {
  const { t } = useLauncher();
  const [refused, setRefused] = useState(false);

  useEffect(() => {
    const onResult = (e: Event) =>
      setRefused(!(e as CustomEvent<{ windowed: boolean }>).detail.windowed);
    window.addEventListener('sync3-android-app-window', onResult);
    return () => window.removeEventListener('sync3-android-app-window', onResult);
  }, []);

  if (!refused) return null;

  return (
    <div
      role="status"
      className="absolute inset-x-2.5 top-1/2 -translate-y-1/2 z-30 max-w-lg mx-auto rounded-xl border p-3 shadow-lg"
      style={{
        backgroundColor: 'var(--sync-surface-raised)',
        borderColor: 'var(--sync-border-strong)',
      }}
    >
      <div className="text-sm font-bold" style={{ color: 'var(--sync-ink)' }}>
        {t.home.windowNotSupported}
      </div>
      <div className="text-xs mt-1" style={{ color: 'var(--sync-ink-muted)' }}>
        {t.home.windowNotSupportedHint}
      </div>
      <div className="text-xs mt-1" style={{ color: 'var(--sync-ink-muted)' }}>
        {getAppWindowSupport()}
      </div>
      <div className="flex gap-2 mt-2">
        <button
          type="button"
          onClick={openNativeDeveloperOptions}
          className="sync-press flex-1 min-h-[2.5rem] rounded-lg border text-xs font-semibold"
          style={buttonStyle}
        >
          {t.home.developerOptions}
        </button>
        <button
          type="button"
          onClick={() => setRefused(false)}
          className="sync-press flex-1 min-h-[2.5rem] rounded-lg border text-xs font-semibold"
          style={buttonStyle}
        >
          OK
        </button>
      </div>
    </div>
  );
};
