import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Maximize2, PictureInPicture2 } from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { useAppWindow } from '../hooks/useAppWindow';
import { useOpenBesideWindow } from '../hooks/useOpenBesideWindow';
import { useSplitForAppWindow } from '../hooks/useSplitForAppWindow';
import { useSwapButton } from '../hooks/useSwapButton';
import { findOpenAppWindow } from '../lib/openAppWindow';
import { hideOtherWindows, openAppInWindow } from '../utils/androidBridge';
import { AppWindowHalf, appWindowPlace, WINDOW_GRIP_PX } from './AppWindowHalf';
import { SwapSidesButton } from './SwapSidesButton';

interface WindowSplitValue {
  /** The screen has only half of the width, beside an app window */
  split: boolean;
  /** Opens apps in the window */
  appWindow: ReturnType<typeof useAppWindow>;
}

const WindowSplitContext = createContext<WindowSplitValue | null>(null);

export const useWindowSplit = () => useContext(WindowSplitContext)!;

/**
 * Folds a screen to the half beside the open app window. A window opened on another screen moves
 * here. The navigation screen has a split of its own, with room for two windows.
 */
export const WindowSplit: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { settings, updateSettings, t } = useLauncher();
  const [broughtWindow] = useState(findOpenAppWindow);
  const windowOnLeft = settings.appWindowSide === 'left';
  const windowAreaRef = useRef<HTMLDivElement>(null);
  const splitWindow = useSplitForAppWindow(settings.appWindowSide, broughtWindow?.packageName);
  const split = splitWindow.packageName !== null;
  const openBesideWindow = useOpenBesideWindow();
  const appWindow = useAppWindow(windowAreaRef, splitWindow.open, (packageName, uri) =>
    openBesideWindow(splitWindow.packageName, packageName, uri)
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
  const swapSides = () => {
    flushSync(() => updateSettings({ appWindowSide: windowOnLeft ? 'right' : 'left' }));
    showWindow();
  };
  const swapFloats = useSwapButton(split ? settings.appWindowSide : null, swapSides);

  return (
    <WindowSplitContext.Provider value={{ split, appWindow }}>
      <div className="relative h-full w-full overflow-hidden">
        <div
          data-half={split ? '' : undefined}
          className={`relative h-full overflow-hidden ${split && windowOnLeft ? 'ml-auto' : ''}`}
          // The containment keeps windows of the screen itself in this half
          style={
            split
              ? { width: '50%', contain: 'layout', [windowOnLeft ? 'paddingLeft' : 'paddingRight']: WINDOW_GRIP_PX }
              : undefined
          }
        >
          {children}
          {/* Not in the top bar: Android puts its own bar over it while a window is open */}
          {split && !swapFloats && (
            <SwapSidesButton
              onClick={swapSides}
              className={`absolute bottom-2.5 z-10 w-14 h-14 rounded-full shadow-lg ${windowOnLeft ? 'left-8' : 'right-8'}`}
              iconClass="w-6 h-6"
            />
          )}
        </div>
        <div
          ref={windowAreaRef}
          aria-hidden="true"
          className="absolute pointer-events-none"
          style={appWindowPlace(settings.appWindowSide)}
        />
        {splitWindow.packageName && (
          <AppWindowHalf
            packageName={splitWindow.packageName}
            loading={splitWindow.loading}
            actions={[
              { label: t.nav.showAppWindow, Icon: PictureInPicture2, onClick: showWindow },
              { label: t.nav.fullScreen, Icon: Maximize2, onClick: splitWindow.close },
            ]}
          />
        )}
      </div>
    </WindowSplitContext.Provider>
  );
};
