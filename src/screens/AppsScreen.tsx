import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDownAZ,
  Bluetooth,
  Calculator,
  Camera,
  Check,
  CloudSun,
  Columns2,
  Gauge,
  Maximize,
  Music2,
  Navigation,
  Pin,
  Plus,
  QrCode,
  Radio,
  RectangleHorizontal,
  RefreshCw,
  Search,
  Settings,
  Sliders,
  Smartphone,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { AndroidAppItem } from '../types/launcher';
import { PHONE_QR_APP } from '../data/defaults';
import {
  CatalogAppEntry,
  classifyNativeAndroidApp,
  POPULAR_ANDROID_APPS,
} from '../data/appCatalog';
import { AppWindowNotice } from '../components/AppWindowNotice';
import { useDragToSort } from '../hooks/useDragToSort';
import { useWindowSplit } from '../components/WindowSplit';

function renderAppIcon(key: string, sizeClass = 'w-7 h-7') {
  switch (key) {
    case 'navigation':
      return <Navigation className={sizeClass} />;
    case 'music':
      return <Music2 className={sizeClass} />;
    case 'gauge':
      return <Gauge className={sizeClass} />;
    case 'sliders':
      return <Sliders className={sizeClass} />;
    case 'video':
      return <Video className={sizeClass} />;
    case 'cloud':
      return <CloudSun className={sizeClass} />;
    case 'radio':
      return <Radio className={sizeClass} />;
    case 'camera':
      return <Camera className={sizeClass} />;
    case 'bluetooth':
      return <Bluetooth className={sizeClass} />;
    case 'calculator':
      return <Calculator className={sizeClass} />;
    case 'qr':
      return <QrCode className={sizeClass} />;
    case 'settings':
      return <Settings className={sizeClass} />;
    default:
      return <Smartphone className={sizeClass} />;
  }
}

const CATEGORIES: Array<'All' | AndroidAppItem['category']> = [
  'All',
  'Navigation',
  'Media',
  'Vehicle',
  'System',
];

const OPEN_AS = [
  ['full', Maximize],
  ['wide', RectangleHorizontal],
  ['half', Columns2],
] as const;

export const AppsScreen: React.FC = () => {
  const {
    apps,
    isAndroidApk,
    installedNativeApps,
    getAppIconUrl,
    refreshInstalledApps,
    togglePinApp,
    addAppFromList,
    removeApp,
    moveApp,
    sortApps,
    playClickTone,
    settings,
    updateSettings,
    t,
  } = useLauncher();

  const [editMode, setEditMode] = useState<boolean>(false);

  const { split, appWindow, openAppTile } = useWindowSplit();
  // Editing needs the frames for its buttons, and the names to know what is removed
  const showFrames = (settings.appTiles.menuFrames && !split) || editMode;
  const showNames = settings.appTiles.menuNames || editMode;
  const gridColumns = split
    ? editMode // The buttons on both sides of the icon need the room
      ? 'grid-cols-2'
      : 'grid-cols-4'
    : showFrames
      ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'
      : 'grid-cols-4 sm:grid-cols-5 md:grid-cols-6';
  const tileHeight = !showFrames ? 'min-h-[84px]' : split ? 'min-h-[88px]' : 'min-h-[112px]';
  const iconSize = showNames
    ? 'w-[min(3rem,8vh)] h-[min(3rem,8vh)] low:w-10 low:h-10'
    : 'w-14 h-14 low:w-12 low:h-12';

  const areaRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const sorting = useDragToSort(editMode, areaRef, listRef, moveApp);
  const draggedApp = apps.find((app) => app.id === sorting.draggedId);

  const [category, setCategory] = useState<'All' | AndroidAppItem['category']>('All');
  const [addModalOpen, setAddModalOpen] = useState<boolean>(false);
  const [pickerSearch, setPickerSearch] = useState<string>('');
  const [pickerCategory, setPickerCategory] = useState<'All' | AndroidAppItem['category']>('All');

  const filteredApps = useMemo(() => {
    if (category === 'All') return apps;
    return apps.filter((a) => a.category === category);
  }, [apps, category]);

  // Map existing apps by packageName so the picker shows instant Added / Add state
  const addedByPackage = useMemo(() => {
    const map = new Map<string, AndroidAppItem>();
    for (const app of apps) {
      map.set(app.packageName.toLowerCase(), app);
    }
    return map;
  }, [apps]);

  // Build selectable app list:
  // On Android APK -> real installed head-unit apps (plus any curated built-in modules)
  // On Web Preview -> curated popular car & Android apps list
  const availableAppList = useMemo<CatalogAppEntry[]>(() => {
    if (isAndroidApk && installedNativeApps.length > 0) {
      const seen = new Set<string>();
      // The launcher's own tile, so it can be put back after removing
      const { id: _id, pinnedToHome: _pinned, ...qrTile } = PHONE_QR_APP;
      const list: CatalogAppEntry[] = [{ ...qrTile, name: t.apps.qrTool }];
      for (const nativeApp of installedNativeApps) {
        const key = nativeApp.packageName.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        list.push(classifyNativeAndroidApp(nativeApp.name, nativeApp.packageName));
      }
      return list;
    }
    return POPULAR_ANDROID_APPS;
  }, [isAndroidApk, installedNativeApps, t]);

  const filteredPickerApps = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return availableAppList.filter((entry) => {
      if (pickerCategory !== 'All' && entry.category !== pickerCategory) return false;
      if (!q) return true;
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q)
      );
    });
  }, [availableAppList, pickerCategory, pickerSearch]);

  const handleOpenPicker = () => {
    playClickTone();
    if (isAndroidApk) {
      refreshInstalledApps();
    }
    setPickerSearch('');
    setPickerCategory('All');
    setAddModalOpen(true);
  };

  const handleToggleAppInMenu = (entry: CatalogAppEntry) => {
    const existing = addedByPackage.get(entry.packageName.toLowerCase());
    if (existing) {
      removeApp(existing.id);
    } else {
      addAppFromList(entry);
    }
  };

  const appIcon = (app: AndroidAppItem) => {
    const nativeIcon = getAppIconUrl(app.packageName);
    return nativeIcon ? (
      <img
        src={nativeIcon}
        alt={app.name}
        draggable={false}
        className={`${iconSize} rounded-xl object-contain pointer-events-none ${showFrames ? 'shadow-sm' : ''}`}
      />
    ) : (
      <div
        className={`${iconSize} rounded-xl flex items-center justify-center text-white shadow-sm`}
        style={{ backgroundColor: app.accentColor }}
      >
        {renderAppIcon(app.iconKey)}
      </div>
    );
  };

  return (
    <div ref={areaRef} className="relative h-full w-full p-1.5 flex flex-col gap-3 low:gap-2 overflow-hidden">
      <AppWindowNotice />
      {/* Toolbar: Filter Tabs + Edit/Pin + Add App from List */}
      <div className="@container shrink-0">
        <div className="flex flex-wrap items-stretch justify-between gap-2">
          <div
            className="flex items-stretch gap-0.5 p-0.5 rounded-xl border overflow-x-auto max-w-full"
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
                    color: active ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                  }}
                >
                  {t.apps.categories[cat]}
                </button>
              );
            })}
          </div>

          <div className="ml-auto flex items-stretch gap-2">
            {/* With a window open, apps go to windows anyway */}
            {appWindow.available && !split && !editMode && (
              <div
                className="flex items-stretch gap-0.5 p-0.5 rounded-xl border"
                style={{ backgroundColor: 'var(--sync-surface)', borderColor: 'var(--sync-border)' }}
              >
                {OPEN_AS.map(([mode, Icon]) => {
                  const active = settings.appsOpenAs === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => updateSettings({ appsOpenAs: mode })}
                      aria-pressed={active}
                      aria-label={t.apps.openAs[mode]}
                      title={t.apps.openAs[mode]}
                      className="sync-press flex items-center justify-center w-10 min-h-[40px] rounded-lg"
                      style={{
                        backgroundColor: active ? 'var(--sync-accent)' : 'transparent',
                        color: active ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                      }}
                    >
                      <Icon className="w-5 h-5" />
                    </button>
                  );
                })}
              </div>
            )}
            {editMode && (
              <button
                type="button"
                onClick={sortApps}
                aria-label={t.apps.sortByName}
                title={t.apps.sortByName}
                className="sync-press flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-xl border text-xs sm:text-sm font-semibold whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--sync-surface)',
                  borderColor: 'var(--sync-border)',
                  color: 'var(--sync-ink)',
                }}
              >
                <ArrowDownAZ className="w-4 h-4" />
                <span>A–Z</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setEditMode((v) => !v)}
              aria-label={editMode ? t.common.done : t.apps.editApps}
              className="sync-press flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-xl border text-xs sm:text-sm font-semibold whitespace-nowrap"
              style={{
                backgroundColor: editMode ? 'var(--sync-accent)' : 'var(--sync-surface)',
                borderColor: editMode ? 'var(--sync-accent)' : 'var(--sync-border)',
                color: editMode ? 'var(--sync-on-color)' : 'var(--sync-ink)',
              }}
            >
              {editMode ? <Check className="w-4 h-4" /> : <Pin className="w-4 h-4" />}
              {/* Everything fits in one row without it */}
              <span className={split ? '' : '@max-[56rem]:hidden'}>{editMode ? t.common.done : t.apps.editApps}</span>
            </button>

            <button
              type="button"
              onClick={handleOpenPicker}
              className="sync-press flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold text-white whitespace-nowrap"
              style={{ backgroundColor: 'var(--sync-accent)' }}
            >
              <Plus className="w-4 h-4" />
              <span>{t.apps.addApp}</span>
            </button>
          </div>
        </div>
        {editMode && (
          <p className="mt-1.5 px-1 text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
            {t.apps.dragToSort}
          </p>
        )}
      </div>

      {/* Sync 3 Large Android App Tile Grid */}
      <div ref={listRef} className="flex-1 overflow-y-auto">
        {filteredApps.length === 0 ? (
          <div
            className="h-full flex flex-col items-center justify-center gap-3 rounded-xl border p-6 text-center"
            style={{
              backgroundColor: 'var(--sync-surface)',
              borderColor: 'var(--sync-border)',
            }}
          >
            <Smartphone className="w-8 h-8" style={{ color: 'var(--sync-ink-muted)' }} />
            <div className="text-sm font-semibold" style={{ color: 'var(--sync-ink)' }}>
              {t.apps.noAppsInCategory}
            </div>
            <button
              type="button"
              onClick={handleOpenPicker}
              className="sync-press flex items-center gap-1.5 px-4 min-h-[42px] rounded-lg text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--sync-accent)' }}
            >
              <Plus className="w-4 h-4" />
              <span>{t.apps.addFromList}</span>
            </button>
          </div>
        ) : (
          <div
            className={`grid gap-2.5 low:gap-2 ${gridColumns}`}
          >
            {filteredApps.map((app) => (
              <div
                key={app.id}
                data-sort-id={app.id}
                className={`relative rounded-xl flex flex-col items-center justify-center gap-2 ${showFrames ? 'sync-panel p-2 low:p-1.5 low:min-h-[88px]' : 'p-1 low:min-h-[72px]'} ${tileHeight} ${app.id === sorting.draggedId ? 'opacity-30' : ''}`}
              >
                {editMode ? (
                  <div className="absolute top-1.5 inset-x-1.5 flex items-center justify-between pointer-events-none">
                    <button
                      type="button"
                      onClick={() => togglePinApp(app.id)}
                      aria-label={app.pinnedToHome ? 'Unpin from Home' : 'Pin to Home'}
                      className="sync-press pointer-events-auto flex items-center justify-center w-8 h-8 rounded-lg border"
                      style={{
                        backgroundColor: app.pinnedToHome
                          ? 'var(--sync-accent)'
                          : 'var(--sync-surface-subtle)',
                        borderColor: app.pinnedToHome ? 'var(--sync-accent)' : 'var(--sync-border)',
                        color: app.pinnedToHome ? 'var(--sync-on-color)' : 'var(--sync-ink-muted)',
                      }}
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeApp(app.id)}
                      aria-label={`Remove ${app.name}`}
                      className="sync-press pointer-events-auto flex items-center justify-center w-8 h-8 rounded-lg text-white"
                      style={{ backgroundColor: 'var(--sync-danger)' }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  showFrames && app.pinnedToHome && (
                    <span
                      role="img"
                      aria-label={t.apps.pinned}
                      title={t.apps.pinned}
                      className="absolute top-2.5 right-2.5"
                      style={{ color: 'var(--sync-accent)' }}
                    >
                      <Pin className="w-4 h-4" />
                    </span>
                  )
                )}

                <button
                  type="button"
                  onPointerDown={(e) => sorting.onPointerDown(e, app.id)}
                  onContextMenu={(e) => e.preventDefault()}
                  onClick={() => {
                    if (sorting.ignoresClick.current) return;
                    if (editMode) togglePinApp(app.id);
                    else openAppTile(app);
                  }}
                  className="sync-press w-full flex flex-col items-center justify-center gap-1.5 low:gap-1 text-center"
                >
                  {appIcon(app)}
                  {showNames && (
                    <div className="min-w-0 w-full">
                      <div
                        className="font-display text-sm font-bold truncate"
                        style={{ color: 'var(--sync-ink)' }}
                      >
                        {app.name}
                      </div>
                      <div
                        className={`text-xs font-medium truncate mt-0.5 low:hidden ${split || !showFrames ? 'hidden' : ''}`}
                        style={{ color: 'var(--sync-ink-subtle)' }}
                      >
                        {t.apps.categories[app.category]}
                      </div>
                    </div>
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {draggedApp && (
        <div ref={sorting.ghost} className="absolute left-0 top-0 z-30 pointer-events-none">
          {/* Above the finger, which would cover it */}
          <div className="-translate-x-1/2 -translate-y-3/4 scale-125 drop-shadow-xl">{appIcon(draggedApp)}</div>
        </div>
      )}

      {/* Add Apps from List Picker Modal */}
      {addModalOpen && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/65 p-2.5 sm:p-3">
          <div
            className="w-full h-full max-w-3xl max-h-[calc(100%-0.5rem)] rounded-2xl border p-3 sm:p-4 shadow-2xl flex flex-col gap-2.5 sm:gap-3 overflow-hidden"
            style={{
              backgroundColor: 'var(--sync-surface-raised)',
              borderColor: 'var(--sync-border-strong)',
            }}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 shrink-0">
              <div>
                <h3 className="font-display text-base sm:text-lg font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {isAndroidApk && installedNativeApps.length > 0
                    ? t.apps.addInstalledTitle
                    : t.apps.addAppsTitle}
                </h3>
                {!split && (
                    <p className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                    {t.apps.pickerSubtitle}
                  </p>
                  )}
              </div>

              <div className="flex items-center gap-1.5">
                {isAndroidApk && (
                  <button
                    type="button"
                    aria-label={t.common.refresh}
                    onClick={() => {
                      playClickTone();
                      refreshInstalledApps();
                    }}
                    className="sync-press flex items-center gap-1.5 px-3 min-h-[38px] rounded-lg border text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--sync-surface-subtle)',
                      borderColor: 'var(--sync-border)',
                      color: 'var(--sync-ink)',
                    }}
                  >
                    <RefreshCw className="w-3.5 h-3.5" style={{ color: 'var(--sync-accent)' }} />
                    {!split && <span>{t.common.refresh}</span>}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  aria-label={t.common.close}
                  className="sync-press flex items-center gap-1.5 px-3.5 min-h-[38px] rounded-lg text-xs font-semibold text-white"
                  style={{ backgroundColor: 'var(--sync-accent)' }}
                >
                  <span>{t.common.done}</span>
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Search + Category Filter Row */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="relative flex-1 min-w-[180px]">
                <Search
                  className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--sync-ink-muted)' }}
                />
                <input
                  type="text"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder={t.apps.searchApps}
                  className="w-full min-h-[40px] pl-9 pr-3 rounded-lg border text-sm focus:outline-none"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                    color: 'var(--sync-ink)',
                  }}
                />
              </div>

              <div className={`flex items-center gap-1 overflow-x-auto ${split ? 'hidden' : ''}`}>
                {CATEGORIES.map((cat) => {
                  const active = pickerCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setPickerCategory(cat)}
                      className="sync-press px-2.5 min-h-[38px] rounded-lg border text-xs font-semibold whitespace-nowrap"
                      style={{
                        backgroundColor: active
                          ? 'var(--sync-accent)'
                          : 'var(--sync-surface-subtle)',
                        borderColor: active ? 'var(--sync-accent)' : 'var(--sync-border)',
                        color: active ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                      }}
                    >
                      {t.apps.categories[cat]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scrollable 2-Column App Selection List */}
            <div className="flex-1 overflow-y-auto">
              {filteredPickerApps.length === 0 ? (
                <div
                  className="h-full flex flex-col items-center justify-center gap-2 text-center py-8"
                  style={{ color: 'var(--sync-ink-muted)' }}
                >
                  <Smartphone className="w-7 h-7" />
                  <span className="text-sm font-medium">{t.apps.noMatchingApps}</span>
                </div>
              ) : (
                <div className={`grid grid-cols-1 gap-2 ${split ? '' : 'sm:grid-cols-2'}`}>
                  {filteredPickerApps.map((entry) => {
                    const isAdded = addedByPackage.has(entry.packageName.toLowerCase());
                    return (
                      <button
                        key={entry.packageName}
                        type="button"
                        onClick={() => handleToggleAppInMenu(entry)}
                        className="sync-press flex items-center justify-between gap-3 px-3 py-2.5 min-h-[58px] rounded-xl border text-left"
                        style={{
                          backgroundColor: isAdded
                            ? 'var(--sync-accent-soft)'
                            : 'var(--sync-surface-subtle)',
                          borderColor: isAdded ? 'var(--sync-accent)' : 'var(--sync-border)',
                        }}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {(() => {
                            const nativeIcon = getAppIconUrl(entry.packageName);
                            return nativeIcon ? (
                              <img
                                src={nativeIcon}
                                alt={entry.name}
                                className="w-10 h-10 rounded-lg object-contain shrink-0"
                              />
                            ) : (
                              <div
                                className="w-10 h-10 rounded-lg flex items-center justify-center text-white shrink-0"
                                style={{ backgroundColor: entry.accentColor }}
                              >
                                {renderAppIcon(entry.iconKey, 'w-5 h-5')}
                              </div>
                            );
                          })()}
                          <div className="min-w-0">
                            <div
                              className="font-display text-sm font-bold truncate"
                              style={{ color: 'var(--sync-ink)' }}
                            >
                              {entry.name}
                            </div>
                            <div
                              className="text-xs font-medium truncate"
                              style={{ color: 'var(--sync-ink-muted)' }}
                            >
                              {t.apps.categories[entry.category]}
                            </div>
                          </div>
                        </div>

                        <span
                          className="flex items-center gap-1 px-2.5 min-h-[32px] rounded-lg text-xs font-semibold whitespace-nowrap shrink-0"
                          style={{
                            backgroundColor: isAdded
                              ? 'var(--sync-accent)'
                              : 'var(--sync-surface-raised)',
                            color: isAdded ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                            border: isAdded ? 'none' : '1px solid var(--sync-border)',
                          }}
                        >
                          {isAdded ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>{t.apps.added}</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" />
                              <span>{t.apps.add}</span>
                            </>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
