import React, { useEffect, useState } from 'react';
import { useLauncher } from '../context/LauncherContext';
import { SETTINGS_BUTTON_WIDTH } from './UpdateBanner';
import { isDefaultLauncher, requestDefaultLauncher } from '../utils/androidBridge';

/** Whether the Home key and the start of the radio open this launcher, and the way to change it. */
export const DefaultLauncherCard: React.FC = () => {
  const { t } = useLauncher();
  const [isDefault, setIsDefault] = useState(isDefaultLauncher);

  useEffect(() => {
    // Android asks in its own window, so the answer is known once the launcher is back in front
    const check = () => setIsDefault(isDefaultLauncher());
    window.addEventListener('sync3-android-window-focus', check);
    document.addEventListener('visibilitychange', check);
    return () => {
      window.removeEventListener('sync3-android-window-focus', check);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);

  if (isDefault === null) return null;
  return (
    <div className="max-w-2xl mx-auto mb-5 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
          {t.system.defaultTitle}
        </div>
        <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
          {isDefault ? t.system.defaultOn : t.system.defaultOff}
        </div>
      </div>
      <button
        type="button"
        onClick={requestDefaultLauncher}
        className={`sync-press px-4 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap ${SETTINGS_BUTTON_WIDTH}`}
        style={{
          backgroundColor: isDefault ? 'var(--sync-surface-subtle)' : 'var(--sync-accent)',
          borderColor: isDefault ? 'var(--sync-border)' : 'var(--sync-accent)',
          color: isDefault ? 'var(--sync-ink)' : 'var(--sync-on-color)',
        }}
      >
        {isDefault ? t.system.defaultChange : t.system.defaultSet}
      </button>
    </div>
  );
};
