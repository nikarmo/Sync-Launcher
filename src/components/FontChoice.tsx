import React from 'react';
import { useLauncher } from '../context/LauncherContext';
import { UiFont } from '../types/launcher';

const FONTS: UiFont[] = ['sync', 'google', 'roboto'];

export const FontChoice: React.FC<{ setting: 'uiFont' | 'topBarFont' }> = ({ setting }) => {
  const { t, settings, updateSettings } = useLauncher();
  const names: Record<UiFont, string> = {
    sync: t.settings.fontSync,
    google: 'Google Sans',
    roboto: 'Roboto',
  };

  return (
    <div
      className="flex flex-col gap-3 pt-3 border-t"
      style={{ borderColor: 'var(--sync-border)' }}
    >
      <div>
        <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
          {t.settings[setting]}
        </div>
        <div className="text-xs mt-0.5" style={{ color: 'var(--sync-ink-muted)' }}>
          {t.settings[`${setting}Desc`]}
        </div>
      </div>
      <div className="sync-choice grid grid-cols-3 gap-1.5">
        {FONTS.map((font) => {
          const active = settings[setting] === font;
          return (
            <button
              key={font}
              type="button"
              data-font={font}
              aria-pressed={active}
              onClick={() => updateSettings({ [setting]: font })}
              className="sync-press px-2 min-h-[3.5rem] rounded-lg border flex flex-col items-center justify-center text-sm font-semibold whitespace-nowrap"
              style={{
                backgroundColor: active ? 'var(--sync-accent)' : 'var(--sync-surface-subtle)',
                borderColor: active ? 'var(--sync-accent)' : 'var(--sync-border)',
                color: active ? 'var(--sync-on-color)' : 'var(--sync-ink)',
              }}
            >
              {names[font]}
              <span className="font-display text-xs font-medium opacity-80">12:45 · 90 km/h</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
