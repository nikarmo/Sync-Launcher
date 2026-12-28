import React, { useState } from 'react';
import { useLauncher } from '../context/LauncherContext';
import { getAppIcons, setAppIcon } from '../utils/androidBridge';

/** The icon of the launcher itself. Android keeps the choice, so it is not one of our settings. */
export const AppIconCard: React.FC = () => {
  const { t } = useLauncher();
  const [icons, setIcons] = useState(getAppIcons);

  if (icons.length === 0) return null;
  return (
    <div
      className="flex items-center justify-between gap-3 pt-4 border-t"
      style={{ borderColor: 'var(--sync-border)' }}
    >
      <div className="min-w-0">
        <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
          {t.settings.appIcon}
        </div>
        <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
          {t.settings.appIconDesc}
        </div>
      </div>
      <div className="sync-choice flex gap-1.5 shrink-0">
        {icons.map(({ id, selected, image }) => (
          <button
            key={id}
            type="button"
            aria-pressed={selected}
            onClick={() => {
              setAppIcon(id);
              setIcons(getAppIcons());
            }}
            className="sync-press w-20 py-1.5 rounded-lg border flex flex-col items-center gap-1 text-xs font-semibold"
            style={{
              backgroundColor: selected ? 'var(--sync-accent)' : 'var(--sync-surface-subtle)',
              borderColor: selected ? 'var(--sync-accent)' : 'var(--sync-border)',
              color: selected ? 'var(--sync-on-color)' : 'var(--sync-ink)',
            }}
          >
            <img src={image} alt="" className="w-10 h-10 rounded-xl" />
            {t.settings.appIcons[id]}
          </button>
        ))}
      </div>
    </div>
  );
};
