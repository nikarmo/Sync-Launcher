import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Maximize2, PictureInPicture2 } from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { findProjectionApp } from '../data/appCatalog';
import { useAppWindow } from '../hooks/useAppWindow';
import { useOpenBesideWindow } from '../hooks/useOpenBesideWindow';
import { useReopenOnReturn } from '../hooks/useReopenOnReturn';
import { useSplitForAppWindow } from '../hooks/useSplitForAppWindow';
import { findOpenAppWindow } from '../lib/openAppWindow';
import { useOfferWindowControls } from '../lib/windowControls';
import { AndroidAppItem } from '../types/launcher';
import { closeAppWindow, hideOtherWindows, openAppInWindow } from '../utils/androidBridge';
import { AppWindowHalf, appWindowPlace } from './AppWindowHalf';

interface WindowSplitValue {
  /** The screen has only half of the width, beside an app window */
  split: boolean;
  /** Opens apps in the window */
  appWindow: ReturnType<typeof useAppWindow>;
  /** Opens an app the way chosen in Apps: full screen, or in a wide or a half window */
  openAppTile: (app: AndroidAppItem) => void;
}

const WindowSplitContext = createContext<WindowSplitValue | null>(null);

export const useWindowSplit = () => useContext(WindowSplitContext)!;

/**
 * Folds a screen to the half beside the open app window. A window opened on another screen moves
 * here. The navigation screen has a split of its own, with room for two windows.
 */
export const WindowSplit: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { settings, updateSettings, launchAndroidApp, installedNativeApps, t } = useLauncher();
  const [broughtWindow] = useState(findOpenAppWindow);
  const windowOnLeft = settings.appWindowSide === 'left';
  const windowAreaRef = useRef<HTMLDivElement>(null);
  const splitWindow = useSplitForAppWindow(settings.appWindowSide, broughtWindow?.packageName);
  const split = splitWindow.packageName !== null;
  const openBesideWindow = useOpenBesideWindow();
  const [wide, setWide] = useState(false);
  useEffect(() => {
    if (!split) setWide(false);
  }, [split]);
  const appWindow = useAppWindow(
    windowAreaRef,
    splitWindow.open,
    (packageName, uri) => openBesideWindow(splitWindow.packageName, packageName, uri),
    split
  );
  useEffect(() => {
    if (broughtWindow && windowAreaRef.current) {
      // The one over the map would cover this screen
      hideOtherWindows(broughtWindow.packageName);
      openAppInWindow(broughtWindow.packageName, windowAreaRef.current);
    }
  }, []);
  const showWindow = () => {
    if (splitWindow.packageName) appWindow.openPackage(splitWindow.packageName);
  };
  useReopenOnReturn(() => {
    if (!split) return;
    showWindow();
    splitWindow.hold();
  });
  // The bars change the place of the window
  const barsRef = useRef('');
  useEffect(() => {
    const bars = `${settings.hideTopBarBesideWindow} ${settings.barHeight}`;
    if (barsRef.current && barsRef.current !== bars) showWindow();
    barsRef.current = bars;
  }, [settings.hideTopBarBesideWindow, settings.barHeight]);
  const toggleWide = () => {
    flushSync(() => setWide(!wide));
    showWindow();
  };
  const openAppTile = (app: AndroidAppItem) => {
    if (split) return appWindow.openApp(app);
    // The equalizer looks up the head unit's own app, and Android Auto is made for the whole screen
    const isFullScreen =
      settings.appsOpenAs === 'full' ||
      app.module === 'equalizer' ||
      app.packageName === findProjectionApp(installedNativeApps)?.packageName;
    if (isFullScreen || !appWindow.available) return launchAndroidApp(app);
    flushSync(() => setWide(settings.appsOpenAs === 'wide'));
    if (appWindow.openPackage(app.packageName, '', true)) return;
    setWide(false);
    launchAndroidApp(app);
  };
  const swapSides = () => {
    flushSync(() => updateSettings({ appWindowSide: windowOnLeft ? 'right' : 'left' }));
    showWindow();
  };
  const closeWindow = () => {
    if (splitWindow.packageName) closeAppWindow(splitWindow.packageName);
    splitWindow.close();
  };
  useOfferWindowControls({
    left: split && windowOnLeft,
    right: split && !windowOnLeft,
    swap: swapSides,
    close: closeWindow,
    wide,
    toggleWide,
  });

  return (
    <WindowSplitContext.Provider value={{ split, appWindow, openAppTile }}>
      <div className="relative h-full w-full overflow-hidden">
        <div
          data-half={split ? '' : undefined}
          className={`relative h-full overflow-hidden ${split && windowOnLeft ? 'ml-auto' : ''}`}
          // The containment keeps windows of the screen itself in this half
          style={split ? { width: '50%', contain: 'layout' } : undefined}
        >
          {children}
        </div>
        <div
          ref={windowAreaRef}
          aria-hidden="true"
          className="absolute pointer-events-none"
          style={appWindowPlace(settings.appWindowSide, wide)}
        />
        {splitWindow.packageName && (
          <AppWindowHalf
            packageName={splitWindow.packageName}
            loading={splitWindow.loading}
            wide={wide}
            actions={[
              { label: t.nav.showAppWindow, Icon: PictureInPicture2, onClick: showWindow },
              { label: t.nav.fullScreen, Icon: Maximize2, onClick: closeWindow },
            ]}
          />
        )}
      </div>
    </WindowSplitContext.Provider>
  );
};
