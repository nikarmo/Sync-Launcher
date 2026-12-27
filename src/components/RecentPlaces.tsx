import React, { useState } from 'react';
import { Check, History, Pencil, Trash2 } from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { renameRecentPlace, shownRecentPlaces } from '../lib/recentPlaces';
import type { MapDestination } from '../types/launcher';

/** Shown in the search until something is typed. */
export const RecentPlacesList: React.FC<{ onSelect: (dest: MapDestination) => void }> = ({
  onSelect,
}) => {
  const { settings, t } = useLauncher();
  const places = shownRecentPlaces(settings.recentPlaces, settings.savedPlaces);
  if (places.length === 0) {
    return (
      <div className="px-2 py-1.5 text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
        {t.nav.typeDestinationHint}
      </div>
    );
  }
  return (
    <div>
      <div className="px-2 pb-0.5 text-xs font-bold" style={{ color: 'var(--sync-ink-muted)' }}>
        {t.nav.recentPlaces}
      </div>
      <div className="flex flex-col divide-y divide-[var(--sync-border)]">
        {places.map((place) => (
          <button
            key={place.id}
            type="button"
            onClick={() => onSelect(place)}
            className="sync-press flex items-center gap-2.5 min-h-[48px] py-1.5 px-2 text-left"
          >
            <History className="w-5 h-5 shrink-0" style={{ color: 'var(--sync-accent)' }} />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold truncate" style={{ color: 'var(--sync-ink)' }}>
                {place.name}
              </div>
              {place.address && (
                <div className="text-xs truncate" style={{ color: 'var(--sync-ink-muted)' }}>
                  {place.address}
                </div>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

const iconButtonClass =
  'sync-press shrink-0 flex items-center justify-center w-11 h-11 rounded-lg border';
const buttonStyle = {
  backgroundColor: 'var(--sync-surface-subtle)',
  borderColor: 'var(--sync-border)',
  color: 'var(--sync-ink)',
};

/** Settings card: names, removing single places and the whole list. */
export const RecentPlacesCard: React.FC = () => {
  const { settings, updateSettings, t } = useLauncher();
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const places = shownRecentPlaces(settings.recentPlaces, settings.savedPlaces);

  const saveName = () => {
    if (!editing) return;
    updateSettings({
      recentPlaces: renameRecentPlace(settings.recentPlaces, editing.id, editing.name),
    });
    setEditing(null);
  };

  return (
    <div
      className="p-4 rounded-xl border flex flex-col gap-2"
      style={{ backgroundColor: 'var(--sync-surface-subtle)', borderColor: 'var(--sync-border)' }}
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-bold" style={{ color: 'var(--sync-ink)' }}>
            {t.nav.recentPlaces}
          </div>
          <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
            {places.length ? t.settings.recentPlacesDesc : t.settings.recentPlacesEmpty}
          </div>
        </div>
        {places.length > 0 && (
          <button
            type="button"
            onClick={() => {
              if (confirmClear) updateSettings({ recentPlaces: [] });
              setConfirmClear(!confirmClear);
            }}
            onBlur={() => setConfirmClear(false)}
            className="sync-press shrink-0 px-3 min-h-[44px] rounded-lg border text-xs font-semibold whitespace-nowrap"
            style={
              confirmClear
                ? { backgroundColor: 'var(--sync-danger)', borderColor: 'var(--sync-danger)', color: 'var(--sync-on-color)' }
                : buttonStyle
            }
          >
            {confirmClear ? t.settings.recentPlacesConfirm : t.settings.recentPlacesClear}
          </button>
        )}
      </div>

      {places.length > 0 && (
        <div className="flex flex-col divide-y divide-[var(--sync-border)]">
          {places.map((place) =>
            editing?.id === place.id ? (
              <form
                key={place.id}
                onSubmit={(e) => {
                  e.preventDefault();
                  saveName();
                }}
                className="flex items-center gap-2 py-1.5"
              >
                <input
                  type="text"
                  autoFocus
                  value={editing.name}
                  onChange={(e) => setEditing({ id: place.id, name: e.target.value })}
                  aria-label={t.settings.recentPlacesRename}
                  className="flex-1 min-w-0 min-h-[44px] px-3 rounded-lg border text-sm font-semibold focus:outline-none"
                  style={{
                    backgroundColor: 'var(--sync-surface)',
                    borderColor: 'var(--sync-accent)',
                    color: 'var(--sync-ink)',
                  }}
                />
                <button
                  type="submit"
                  aria-label={t.common.done}
                  className={iconButtonClass}
                  style={{
                    backgroundColor: 'var(--sync-accent)',
                    borderColor: 'var(--sync-accent)',
                    color: 'var(--sync-accent-ink)',
                  }}
                >
                  <Check className="w-5 h-5" />
                </button>
              </form>
            ) : (
              <div key={place.id} className="flex items-center gap-2 py-1.5">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold truncate" style={{ color: 'var(--sync-ink)' }}>
                    {place.name}
                  </div>
                  {place.address && (
                    <div className="text-xs truncate" style={{ color: 'var(--sync-ink-muted)' }}>
                      {place.address}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setEditing({ id: place.id, name: place.name })}
                  aria-label={`${t.settings.recentPlacesRename}: ${place.name}`}
                  className={iconButtonClass}
                  style={buttonStyle}
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateSettings({
                      recentPlaces: settings.recentPlaces.filter((other) => other.id !== place.id),
                    })
                  }
                  aria-label={`${t.settings.recentPlacesRemove}: ${place.name}`}
                  className={iconButtonClass}
                  style={{ ...buttonStyle, color: 'var(--sync-danger)' }}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
};
