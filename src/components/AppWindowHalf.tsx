import React from 'react';
import { LucideIcon } from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { AppShortcutIcon } from './AppShortcutIcon';

/**
 * Android takes touches up to 30 px around an app window as a grip that resizes it, so the
 * buttons over the map keep this far from it, on top of their 10 px margin. On other screens the
 * buttons are wide enough to lose their edge.
 */
export const WINDOW_GRIP_PX = 20;

/** A whole half of the screen between the two bars: head units have no room to spare. */
export const appWindowPlace = (side: 'left' | 'right', wide = false): React.CSSProperties => ({
  [side]: 0,
  top: 0,
  bottom: 0,
  width: wide ? '100%' : '50%',
});

interface AppWindowHalfProps {
  packageName: string;
  loading: boolean;
  wide: boolean;
  actions: { label: string; Icon: LucideIcon; onClick: () => void }[];
}

/** Lies under the app window; seen when Android hides the window behind the launcher. */
export const AppWindowHalf: React.FC<AppWindowHalfProps> = ({ packageName, loading, wide, actions }) => {
  const { apps, settings, t } = useLauncher();
  const app = apps.find((a) => a.packageName === packageName);
  return (
    <div
      className="absolute sync-panel p-4 flex flex-col items-center justify-center gap-3"
      style={appWindowPlace(settings.appWindowSide, wide)}
    >
      {loading ? (
        // No icons or buttons here: they would flash just before the app's own start screen
        <span className="text-sm font-semibold" style={{ color: 'var(--sync-ink-subtle)' }}>
          {t.nav.openingApp}
        </span>
      ) : (
        <>
          {app && (
            <div
              className="flex items-center gap-2.5 max-w-full text-base font-bold"
              style={{ color: 'var(--sync-ink)' }}
            >
              <AppShortcutIcon app={app} />
              <span className="truncate">{app.name}</span>
            </div>
          )}
          {actions.map(({ label, Icon, onClick }) => (
            <button
              key={label}
              type="button"
              onClick={onClick}
              className="sync-press w-full max-w-[16rem] flex items-center justify-center gap-2 px-3 min-h-[3rem] rounded-xl border text-sm font-semibold"
              style={{
                backgroundColor: 'var(--sync-surface-subtle)',
                borderColor: 'var(--sync-border)',
                color: 'var(--sync-ink)',
              }}
            >
              <Icon className="w-4 h-4" style={{ color: 'var(--sync-accent)' }} />
              <span>{label}</span>
            </button>
          ))}
        </>
      )}
    </div>
  );
};
