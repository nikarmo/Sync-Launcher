import React, { useMemo, useState } from 'react';
import {
  Bluetooth,
  Calculator,
  Camera,
  CloudSun,
  Gauge,
  Music2,
  Navigation,
  Pin,
  Plus,
  Radio,
  Settings,
  Sliders,
  Smartphone,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { AndroidAppItem, BuiltinAppModule } from '../types/launcher';

function renderAppIcon(key: string) {
  const cls = 'w-7 h-7';
  switch (key) {
    case 'navigation':
      return <Navigation className={cls} />;
    case 'music':
      return <Music2 className={cls} />;
    case 'gauge':
      return <Gauge className={cls} />;
    case 'sliders':
      return <Sliders className={cls} />;
    case 'video':
      return <Video className={cls} />;
    case 'cloud':
      return <CloudSun className={cls} />;
    case 'radio':
      return <Radio className={cls} />;
    case 'camera':
      return <Camera className={cls} />;
    case 'bluetooth':
      return <Bluetooth className={cls} />;
    case 'calculator':
      return <Calculator className={cls} />;
    case 'settings':
      return <Settings className={cls} />;
    default:
      return <Smartphone className={cls} />;
  }
}

const CATEGORIES: Array<'All' | AndroidAppItem['category']> = [
  'All',
  'Navigation',
  'Media',
  'Vehicle',
  'System',
];

export const AppsScreen: React.FC = () => {
  const { apps, launchAndroidApp, togglePinApp, addCustomApp, removeApp } = useLauncher();

  const [category, setCategory] = useState<'All' | AndroidAppItem['category']>('All');
  const [editMode, setEditMode] = useState<boolean>(false);
  const [addModalOpen, setAddModalOpen] = useState<boolean>(false);
  const [newName, setNewName] = useState<string>('');
  const [newPackage, setNewPackage] = useState<string>('com.google.android.apps.maps');
  const [newCategory, setNewCategory] = useState<AndroidAppItem['category']>('Navigation');
  const [newModule, setNewModule] = useState<BuiltinAppModule>('nav');

  const filteredApps = useMemo(() => {
    if (category === 'All') return apps;
    return apps.filter((a) => a.category === category);
  }, [apps, category]);

  const handleCreateShortcut = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addCustomApp(newName, newPackage, newCategory, newModule);
    setNewName('');
    setNewPackage('com.android.custom.app');
    setAddModalOpen(false);
  };

  return (
    <div className="h-full w-full p-3 sm:p-4 flex flex-col gap-3 overflow-hidden">
      {/* Toolbar: Filter Tabs + Customize Home + Add Android Shortcut */}
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div
          className="flex items-center gap-1 p-1 rounded-xl border overflow-x-auto"
          style={{
            backgroundColor: 'var(--sync-surface)',
            borderColor: 'var(--sync-border)',
          }}
        >
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className="sync-press px-3.5 min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap"
                style={{
                  backgroundColor: active ? 'var(--sync-accent)' : 'transparent',
                  color: active ? '#ffffff' : 'var(--sync-ink)',
                }}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEditMode((v) => !v)}
            className="sync-press flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-xl border text-xs sm:text-sm font-semibold whitespace-nowrap"
            style={{
              backgroundColor: editMode ? 'var(--sync-accent)' : 'var(--sync-surface)',
              borderColor: editMode ? 'var(--sync-accent)' : 'var(--sync-border)',
              color: editMode ? '#ffffff' : 'var(--sync-ink)',
            }}
          >
            <Pin className="w-4 h-4" />
            <span>{editMode ? 'Done Pinning' : 'Pin to Home'}</span>
          </button>

          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="sync-press flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold text-white whitespace-nowrap"
            style={{ backgroundColor: 'var(--sync-accent)' }}
          >
            <Plus className="w-4 h-4" />
            <span>Add App</span>
          </button>
        </div>
      </div>

      {/* Sync 3 Large Android App Tile Grid */}
      <div className="flex-1 overflow-y-auto pr-0.5">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
          {filteredApps.map((app) => (
            <div
              key={app.id}
              className="sync-panel relative rounded-xl p-3 flex flex-col items-center justify-center gap-2 min-h-[112px]"
            >
              {editMode ? (
                <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => togglePinApp(app.id)}
                    aria-label={app.pinnedToHome ? 'Unpin from Home' : 'Pin to Home'}
                    className="sync-press flex items-center justify-center w-8 h-8 rounded-lg border"
                    style={{
                      backgroundColor: app.pinnedToHome
                        ? 'var(--sync-accent)'
                        : 'var(--sync-surface-subtle)',
                      borderColor: app.pinnedToHome ? 'var(--sync-accent)' : 'var(--sync-border)',
                      color: app.pinnedToHome ? '#ffffff' : 'var(--sync-ink-muted)',
                    }}
                  >
                    <Pin className="w-3.5 h-3.5" />
                  </button>
                  {app.id.startsWith('custom-') && (
                    <button
                      type="button"
                      onClick={() => removeApp(app.id)}
                      aria-label="Remove custom app"
                      className="sync-press flex items-center justify-center w-8 h-8 rounded-lg text-white"
                      style={{ backgroundColor: 'var(--sync-danger)' }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ) : (
                app.pinnedToHome && (
                  <span
                    className="absolute top-2 right-2.5 text-[10px] font-semibold"
                    style={{ color: 'var(--sync-accent)' }}
                  >
                    Pinned
                  </span>
                )
              )}

              <button
                type="button"
                onClick={() => (editMode ? togglePinApp(app.id) : launchAndroidApp(app))}
                className="sync-press w-full flex flex-col items-center justify-center gap-2 text-center"
              >
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-sm"
                  style={{ backgroundColor: app.accentColor }}
                >
                  {renderAppIcon(app.iconKey)}
                </div>
                <div className="min-w-0 w-full">
                  <div
                    className="font-display text-sm font-bold truncate"
                    style={{ color: 'var(--sync-ink)' }}
                  >
                    {app.name}
                  </div>
                  <div
                    className="text-[10px] font-mono-tabular truncate mt-0.5"
                    style={{ color: 'var(--sync-ink-subtle)' }}
                  >
                    {app.packageName}
                  </div>
                </div>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Add Custom Android App Shortcut Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <form
            onSubmit={handleCreateShortcut}
            className="w-full max-w-md rounded-2xl border p-5 shadow-2xl flex flex-col gap-4"
            style={{
              backgroundColor: 'var(--sync-surface-raised)',
              borderColor: 'var(--sync-border-strong)',
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold" style={{ color: 'var(--sync-ink)' }}>
                Add Android App Shortcut
              </h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                aria-label="Close modal"
                className="w-10 h-10 flex items-center justify-center rounded-lg"
                style={{ color: 'var(--sync-ink-muted)' }}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <label className="flex flex-col gap-1 text-xs font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
                App Display Name
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Google Maps"
                  className="min-h-[44px] px-3 rounded-lg border text-sm font-normal"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                    color: 'var(--sync-ink)',
                  }}
                />
              </label>

              <label className="flex flex-col gap-1 text-xs font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
                Android Package Intent
                <input
                  type="text"
                  value={newPackage}
                  onChange={(e) => setNewPackage(e.target.value)}
                  placeholder="com.example.app"
                  className="min-h-[44px] px-3 rounded-lg border text-sm font-mono-tabular font-normal"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                    color: 'var(--sync-ink)',
                  }}
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-xs font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
                  Category
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as AndroidAppItem['category'])}
                    className="min-h-[44px] px-3 rounded-lg border text-sm font-normal"
                    style={{
                      backgroundColor: 'var(--sync-surface-subtle)',
                      borderColor: 'var(--sync-border)',
                      color: 'var(--sync-ink)',
                    }}
                  >
                    <option value="Navigation">Navigation</option>
                    <option value="Media">Media</option>
                    <option value="Vehicle">Vehicle</option>
                    <option value="System">System</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1 text-xs font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
                  Action Target
                  <select
                    value={newModule}
                    onChange={(e) => setNewModule(e.target.value as BuiltinAppModule)}
                    className="min-h-[44px] px-3 rounded-lg border text-sm font-normal"
                    style={{
                      backgroundColor: 'var(--sync-surface-subtle)',
                      borderColor: 'var(--sync-border)',
                      color: 'var(--sync-ink)',
                    }}
                  >
                    <option value="nav">Navigation Map</option>
                    <option value="audio-spotify">Media Player</option>
                    <option value="obd2">OBD2 Gauges</option>
                    <option value="equalizer">DSP Equalizer</option>
                    <option value="zlink">CarLink Projection</option>
                    <option value="weather">Weather Radar</option>
                  </select>
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="sync-press px-4 min-h-[44px] rounded-lg border text-sm font-semibold"
                style={{
                  backgroundColor: 'var(--sync-surface-subtle)',
                  borderColor: 'var(--sync-border)',
                  color: 'var(--sync-ink)',
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="sync-press px-5 min-h-[44px] rounded-lg text-sm font-semibold text-white"
                style={{ backgroundColor: 'var(--sync-accent)' }}
              >
                Add Shortcut
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
