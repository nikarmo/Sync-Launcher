import React, { useEffect, useRef } from 'react';
import { ArrowLeftRight, Columns2, LucideIcon, Maximize2, X } from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { DockTabId } from '../types/launcher';
import { useWindowControls } from '../lib/windowControls';
import { SyncTabIcon, tabIcon } from './SyncIcons';

/** Stands among the tabs while an app window is open. */
const WindowButton: React.FC<{ label: string; Icon: LucideIcon; onClick: () => void }> = ({
  label,
  Icon,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    title={label}
    className="sync-press relative z-10 flex items-center justify-center h-full min-h-0 focus-visible:outline-2 focus-visible:outline-offset-[-2px]"
    style={{ color: 'var(--sync-dock-ink, var(--sync-ink))', background: 'rgba(127, 160, 200, 0.22)' }}
  >
    <Icon className="w-[calc(var(--dock-full)*0.32)] h-[calc(var(--dock-full)*0.32)]" strokeWidth={2.2} />
  </button>
);

export const BottomDock: React.FC = () => {
  const { activeTab, setActiveTab, openDockTab, settings, availableDockTabs, t } = useLauncher();

  const windows = useWindowControls();
  const visibleItems: ('home' | DockTabId)[] = availableDockTabs.filter(
    (id) => id === 'settings' || settings.visibleDockTabs[id] !== false
  );
  // Its button is in the top bar otherwise
  if (windows && settings.hideTopBarBesideWindow) visibleItems.unshift('home');

  const activeIndex = visibleItems.indexOf(activeTab as DockTabId);
  const prevVisibleRef = useRef<boolean>(activeIndex >= 0);
  const lastIndexRef = useRef<number>(activeIndex >= 0 ? activeIndex : 0);

  const clampedLastIndex = Math.min(lastIndexRef.current, Math.max(0, visibleItems.length - 1));
  const displayIndex = activeIndex >= 0 ? activeIndex : clampedLastIndex;
  const shouldSlide = activeIndex >= 0 && prevVisibleRef.current;

  useEffect(() => {
    if (activeIndex >= 0) {
      lastIndexRef.current = activeIndex;
    } else if (lastIndexRef.current >= visibleItems.length) {
      lastIndexRef.current = Math.max(0, visibleItems.length - 1);
    }
    prevVisibleRef.current = activeIndex >= 0;
  }, [activeIndex, visibleItems.length]);

  // Each app is closed right below it. The sides are swapped below the line between them, always in
  // the same place, so that a second tap does not land on a tab.
  const swapAt = !windows
    ? visibleItems.length
    : windows.left && !windows.right
      ? Math.floor(visibleItems.length / 2)
      : Math.ceil(visibleItems.length / 2);
  const canSwap = windows !== null && !windows.wide;
  const controlsPerWindow = windows?.toggleWide ? 2 : 1;
  const leftControls = windows?.left ? controlsPerWindow : 0;
  const rightControls = windows?.right ? controlsPerWindow : 0;
  const tabWidth = (controls: number, tabs: number) =>
    `calc((50vw - ${controls + (canSwap ? 0.5 : 0)} * var(--dock-control)) / ${Math.max(1, tabs)})`;
  const sliderStyle: React.CSSProperties = !windows
    ? { width: `${100 / visibleItems.length}%`, transform: `translate3d(${displayIndex * 100}%, 0, 0)` }
    : displayIndex < swapAt
      ? {
          width: 'var(--dock-tab-left)',
          transform: `translate3d(calc(${displayIndex * 100}% + ${leftControls} * var(--dock-control)), 0, 0)`,
        }
      : {
          width: 'var(--dock-tab-right)',
          transform: `translate3d(calc(${(displayIndex - swapAt) * 100}% + 50vw + ${canSwap ? 0.5 : 0} * var(--dock-control)), 0, 0)`,
        };

  const useSlider = settings.dockSlideAnimation;
  const slideDurationMs = Math.max(140, Math.min(1000, Math.round(settings.dockSlideDurationMs || 280)));
  const fadeDurationMs = Math.max(100, Math.round(slideDurationMs * 0.64));
  const isMy20Icons = settings.iconStyle === 'sync34-my20' || settings.iconStyle === 'sync-car';

  const widthButton = windows?.toggleWide && (
    <WindowButton
      label={windows.wide ? t.nav.halfWindow : t.nav.wideWindow}
      Icon={windows.wide ? Columns2 : Maximize2}
      onClick={windows.toggleWide}
    />
  );

  return (
    <nav
      aria-label="Primary head unit navigation"
      className="sync-dock relative z-30 grid shrink-0 border-t overflow-visible h-[var(--dock-h)]"
      style={{
        // The label grows with the bar as long as the longest one fits its tab
        '--dock-label': `min(calc(var(--dock-h) * 0.215), calc(100vw / ${visibleItems.length} * 0.13))`,
        '--dock-control': 'max(4rem, 7vw)',
        '--dock-tab-left': tabWidth(leftControls, swapAt),
        '--dock-tab-right': tabWidth(rightControls, visibleItems.length - swapAt),
        gridTemplateColumns: windows
          ? [
              leftControls > 0 && `repeat(${leftControls}, var(--dock-control))`,
              swapAt > 0 && `repeat(${swapAt}, var(--dock-tab-left))`,
              canSwap && 'var(--dock-control)',
              swapAt < visibleItems.length && `repeat(${visibleItems.length - swapAt}, var(--dock-tab-right))`,
              rightControls > 0 && `repeat(${rightControls}, var(--dock-control))`,
            ]
              .filter(Boolean)
              .join(' ')
          : `repeat(${visibleItems.length}, minmax(0, 1fr))`,
        background: 'var(--sync-dock-bg, var(--sync-bar))',
        borderColor: 'var(--sync-dock-top-border, var(--sync-border))',
        boxShadow: 'var(--sync-dock-inset, none)',
      } as React.CSSProperties}
    >
      {/* Optional Ford Sync 3.4 smoothly sliding active highlight bar */}
      {useSlider && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 left-0 z-[5] ${
            shouldSlide ? 'sync-dock-slider' : 'sync-dock-slider-instant'
          }`}
          style={
            {
              ...sliderStyle,
              opacity: activeIndex >= 0 ? 1 : 0,
              background: 'var(--sync-dock-active-bg, var(--sync-accent))',
              '--sync-dock-slide-duration': `${slideDurationMs}ms`,
              '--sync-dock-fade-duration': `${fadeDurationMs}ms`,
            } as React.CSSProperties
          }
        >
          {/* Soft dark vertical side shadows cast onto adjacent dock tabs */}
          <span
            className="pointer-events-none absolute inset-y-0 right-full w-[22px]"
            style={{
              background: 'var(--sync-dock-side-shadow-left, none)',
            }}
          />
          <span
            className="pointer-events-none absolute inset-y-0 left-full w-[22px]"
            style={{
              background: 'var(--sync-dock-side-shadow-right, none)',
            }}
          />
          {/* Soft upward ambient light bloom above the active MY20 tab */}
          <span
            className="pointer-events-none absolute bottom-full -left-3 -right-3 h-[30px]"
            style={{
              background: 'var(--sync-dock-upward-glow, none)',
            }}
          />
          <span
            className="absolute top-0 left-0 right-0 h-[2px]"
            style={{
              background: 'var(--sync-dock-glow, rgba(255, 255, 255, 0.78))',
              boxShadow: 'var(--sync-dock-glow-shadow, none)',
            }}
          />
        </div>
      )}

      {windows?.left && <WindowButton label={t.nav.closeAppWindow} Icon={X} onClick={() => windows.close('left')} />}
      {windows?.left && widthButton}

      {visibleItems.map((id, idx) => {
        const isActive = activeTab === id;
        const hideLeftSeam =
          activeIndex >= 0 && (idx === activeIndex || idx === activeIndex + 1);
        const icon = tabIcon(id, settings.projectionKind);
        const label = t.dock[icon];
        return (
          <React.Fragment key={id}>
            {canSwap && idx === swapAt && (
              <WindowButton label={t.nav.swapSides} Icon={ArrowLeftRight} onClick={windows.swap} />
            )}
            <button
              type="button"
              // A window over the whole width hides the screen under it
              onClick={() => (windows?.wide && isActive ? windows.toggleWide?.() : id === 'home' ? setActiveTab(id) : openDockTab(id))}
              aria-label={label}
              aria-current={isActive ? 'page' : undefined}
              className={`sync-press relative ${
                !useSlider && isActive ? 'z-20' : 'z-10'
              } flex flex-col items-center justify-center h-full min-h-0 gap-[calc(var(--dock-h)*0.035)] px-1 focus-visible:outline-2 focus-visible:outline-offset-[-2px]`}
              style={{
                background:
                  !useSlider && isActive
                    ? 'var(--sync-dock-active-bg, var(--sync-accent))'
                    : 'transparent',
                color: isActive
                  ? 'var(--sync-dock-active-ink, var(--sync-accent-ink))'
                  : 'var(--sync-dock-ink, var(--sync-ink))',
                borderLeft:
                  idx > 0
                    ? `1px solid ${
                        hideLeftSeam
                          ? 'transparent'
                          : 'var(--sync-dock-border, var(--sync-border))'
                      }`
                    : undefined,
              }}
            >
              {/* Static Sync 3 top highlight strip, upward ambient bloom & side cast shadows when sliding is turned off */}
              {!useSlider && isActive && (
                <>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-full w-[22px]"
                    style={{
                      background: 'var(--sync-dock-side-shadow-left, none)',
                    }}
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-full w-[22px]"
                    style={{
                      background: 'var(--sync-dock-side-shadow-right, none)',
                    }}
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-full -left-3 -right-3 h-[30px]"
                    style={{
                      background: 'var(--sync-dock-upward-glow, none)',
                    }}
                  />
                  <span
                    aria-hidden="true"
                    className="absolute top-0 left-0 right-0 h-[2px]"
                    style={{
                      background: 'var(--sync-dock-glow, rgba(255, 255, 255, 0.78))',
                      boxShadow: 'var(--sync-dock-glow-shadow, none)',
                    }}
                  />
                </>
              )}
              <span className="flex items-center justify-center h-[calc(var(--dock-h)*0.38)] windowed:h-auto shrink-0">
                <SyncTabIcon
                  name={icon}
                  iconStyle={settings.iconStyle}
                  className={`shrink-0 ${isMy20Icons ? 'w-[calc(var(--dock-full)*0.38)] h-[calc(var(--dock-full)*0.38)]' : 'w-[calc(var(--dock-full)*0.32)] h-[calc(var(--dock-full)*0.32)]'}`}
                  active={isActive}
                />
              </span>
              <span className="text-[length:var(--dock-label)] windowed:hidden font-semibold tracking-tight whitespace-nowrap truncate max-w-full leading-tight">
                {label}
              </span>
            </button>
          </React.Fragment>
        );
      })}

      {windows?.right && widthButton}
      {windows?.right && (
        <WindowButton label={t.nav.closeAppWindow} Icon={X} onClick={() => windows.close('right')} />
      )}
    </nav>
  );
};
