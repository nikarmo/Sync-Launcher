import React, { useEffect, useRef } from 'react';
import { useLauncher } from '../context/LauncherContext';
import { DOCK_TAB_ORDER } from '../data/defaults';
import { DockTabId } from '../types/launcher';
import { SyncTabIcon } from './SyncIcons';

export const BottomDock: React.FC = () => {
  const { activeTab, setActiveTab, settings, t } = useLauncher();

  const visibleItems: DockTabId[] = DOCK_TAB_ORDER.filter(
    (id) => id === 'settings' || settings.visibleDockTabs[id] !== false
  );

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

  const useSlider = settings.dockSlideAnimation;
  const slideDurationMs = Math.max(140, Math.min(1000, Math.round(settings.dockSlideDurationMs || 280)));
  const fadeDurationMs = Math.max(100, Math.round(slideDurationMs * 0.64));
  const isMy20Icons = settings.iconStyle === 'sync34-my20';

  return (
    <nav
      aria-label="Primary head unit navigation"
      className="relative z-30 grid shrink-0 border-t overflow-visible h-[clamp(56px,3.9rem,70px)]"
      style={{
        gridTemplateColumns: `repeat(${visibleItems.length}, minmax(0, 1fr))`,
        background: 'var(--sync-dock-bg, var(--sync-bar))',
        borderColor: 'var(--sync-dock-top-border, var(--sync-border))',
        boxShadow: 'var(--sync-dock-inset, none)',
      }}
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
              width: `${100 / visibleItems.length}%`,
              transform: `translate3d(${displayIndex * 100}%, 0, 0)`,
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

      {visibleItems.map((id, idx) => {
        const isActive = activeTab === id;
        const hideLeftSeam =
          activeIndex >= 0 && (idx === activeIndex || idx === activeIndex + 1);
        const label = t.dock[id];
        return (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            aria-current={isActive ? 'page' : undefined}
            className={`sync-press relative ${
              !useSlider && isActive ? 'z-20' : 'z-10'
            } flex flex-col items-center justify-center h-full min-h-0 gap-0.5 px-1 focus-visible:outline-2 focus-visible:outline-offset-[-2px]`}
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
            <span className="flex items-center justify-center h-[clamp(22px,1.6rem,28px)] shrink-0">
              <SyncTabIcon
                name={id}
                iconStyle={settings.iconStyle}
                className={isMy20Icons ? 'w-[clamp(22px,1.6rem,28px)] h-[clamp(22px,1.6rem,28px)] shrink-0' : 'w-[clamp(18px,1.3rem,23px)] h-[clamp(18px,1.3rem,23px)] shrink-0'}
                active={isActive}
              />
            </span>
            <span className="text-[clamp(10px,0.72rem,13px)] font-semibold tracking-tight whitespace-nowrap truncate max-w-full leading-none">
              {label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
