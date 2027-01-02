import React from 'react';
import { LayoutGrid, PictureInPicture2, X } from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { AndroidAppItem } from '../types/launcher';
import { AppShortcutIcon } from './AppShortcutIcon';

interface FavoriteAppsPopupProps {
  /** An app window is open beside the map */
  split: boolean;
  windowsAvailable: boolean;
  windowsEnabled: boolean;
  onToggleWindows: () => void;
  onOpen: (app: AndroidAppItem) => void;
  onClose: () => void;
}

/** Apps pinned to Home, reachable from the full map. */
export const FavoriteAppsPopup: React.FC<FavoriteAppsPopupProps> = ({
  split,
  windowsAvailable,
  windowsEnabled,
  onToggleWindows,
  onOpen,
  onClose,
}) => {
  const { apps, settings, setActiveTab, t } = useLauncher();
  const { homeNames } = settings.appTiles;
  const homeFrames = settings.appTiles.homeFrames && !split;
  const tileClass = `sync-press flex flex-col items-center justify-center gap-1 py-1.5 px-1 min-h-[4.25rem] min-w-0 rounded-lg ${homeFrames ? 'border' : ''}`;
  const buttonStyle = {
    backgroundColor: 'var(--sync-surface-subtle)',
    borderColor: 'var(--sync-border)',
    color: 'var(--sync-ink)',
  };
  const tileStyle = homeFrames ? buttonStyle : { color: 'var(--sync-ink)' };

  return (
    <>
      <div className="absolute inset-0 z-20" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-label={t.home.favoriteApps}
        className="absolute left-2.5 bottom-[4rem] z-20 w-[24rem] max-w-[calc(100%-1.25rem)] max-h-[calc(100%-4.75rem)] flex flex-col gap-2 rounded-xl border p-2.5 shadow-xl"
        style={{
          backgroundColor: 'var(--sync-surface-raised)',
          borderColor: 'var(--sync-border-strong)',
        }}
      >
        <div className="flex items-center justify-between gap-2 shrink-0">
          <span className="text-sm font-bold truncate" style={{ color: 'var(--sync-ink)' }}>
            {t.home.favoriteApps}
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            {windowsAvailable && (
              <button
                type="button"
                onClick={onToggleWindows}
                aria-pressed={windowsEnabled}
                className="sync-press flex items-center gap-1.5 px-2.5 min-h-[2.5rem] rounded-lg border text-xs font-semibold whitespace-nowrap"
                style={{
                  backgroundColor: windowsEnabled ? 'var(--sync-accent)' : 'var(--sync-surface-subtle)',
                  borderColor: windowsEnabled ? 'var(--sync-accent)' : 'var(--sync-border)',
                  color: windowsEnabled ? 'var(--sync-accent-ink)' : 'var(--sync-ink-muted)',
                }}
              >
                <PictureInPicture2 className="w-4 h-4" />
                <span>{t.home.inWindow}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t.common.close}
              className="sync-press flex items-center justify-center w-10 min-h-[2.5rem] rounded-lg border"
              style={buttonStyle}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-1.5 min-h-0 overflow-y-auto overscroll-contain">
          {apps
            .filter((app) => app.pinnedToHome)
            .map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => {
                  onClose();
                  onOpen(app);
                }}
                aria-label={app.name}
                className={tileClass}
                style={tileStyle}
              >
                <AppShortcutIcon app={app} large={!homeNames} />
                {homeNames && <span className="text-xs font-semibold truncate max-w-full">{app.name}</span>}
              </button>
            ))}
          <button
            type="button"
            onClick={() => setActiveTab('apps')}
            aria-label={t.home.moreApps}
            className={tileClass}
            style={tileStyle}
          >
            <span className="flex items-center justify-center w-9 h-9">
              <LayoutGrid className="w-5 h-5" style={{ color: 'var(--sync-accent)' }} />
            </span>
            {homeNames && <span className="text-xs font-semibold truncate max-w-full">{t.home.moreApps}</span>}
          </button>
        </div>
      </div>
    </>
  );
};
