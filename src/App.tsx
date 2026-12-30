/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { LauncherProvider, useLauncher } from './context/LauncherContext';
import { ScreenshotButton } from './components/ScreenshotButton';
import { TopStatusBar } from './components/TopStatusBar';
import { BottomDock } from './components/BottomDock';
import {
  CalmScreenOverlay,
  VolumeRingOverlay,
} from './components/Overlays';
import { IncomingCallOverlay } from './components/IncomingCallOverlay';
import { SharedFromPhone } from './components/SharedFromPhone';
import { HeadlightsReminder } from './components/Headlights';
import { ClimatePopup } from './components/ClimatePopup';
import { OpenDoorsNotice } from './components/OpenDoorsNotice';
import { UpdateBanner } from './components/UpdateBanner';
import { AppUpdateProvider } from './context/AppUpdateContext';
import { RouteGuideProvider } from './context/RouteGuideContext';
import { AppModuleModal } from './components/AppModuleModal';
import { GOOGLE_MAPS_API_KEY } from './lib/mapsKey';
import { androidBarHeight } from './utils/androidBridge';
import { barHeights } from './lib/screenScale';
import { isGmpQuotaExceeded } from './utils/navHandoff';
import { HomeScreen } from './screens/HomeScreen';
import { AudioScreen } from './screens/AudioScreen';
import { ClimateScreen } from './screens/ClimateScreen';
import { PhoneScreen } from './screens/PhoneScreen';
import { NavigationScreen } from './screens/NavigationScreen';
import { AppsScreen } from './screens/AppsScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { WindowSplit } from './components/WindowSplit';
import { DiagnosticsPanel } from './components/DiagnosticsPanel';

const HeadUnitShell: React.FC<{ quotaExceeded: boolean; onDismissQuota: () => void }> = ({
  quotaExceeded,
  onDismissQuota,
}) => {
  const { activeTab, settings, updateSettings, effectiveBrightness, isAndroidApk, t } = useLauncher();
  const usePreviewFrame = settings.preview1024x600 && !isAndroidApk;

  const [previewScale, setPreviewScale] = useState<number>(1);

  useEffect(() => {
    if (!usePreviewFrame) {
      setPreviewScale(1);
      return;
    }
    const updateScale = () => {
      const pad = 16;
      const availW = Math.max(320, window.innerWidth - pad);
      const availH = Math.max(240, window.innerHeight - pad);
      const next = Math.min(1, availW / 1024, availH / 600);
      setPreviewScale(Number(next.toFixed(4)));
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [usePreviewFrame]);

  const renderScreen = () => {
    switch (activeTab) {
      case 'home':
        return <HomeScreen />;
      case 'audio':
        return <AudioScreen />;
      case 'climate':
        return <ClimateScreen />;
      case 'phone':
        return <PhoneScreen />;
      case 'apps':
        return <AppsScreen />;
      case 'settings':
        return <SettingsScreen />;
      case 'diagnostics':
        return (
          <div className="h-full w-full p-3 sm:p-4 overflow-hidden">
            <section className="sync-panel h-full rounded-xl p-4 sm:p-6 overflow-y-auto">
              <DiagnosticsPanel />
            </section>
          </div>
        );
    }
  };

  // Preview-only dimmer overlay (on real Android APK hardware backlight controls 0-100% directly)
  const dimOpacity = isAndroidApk ? 0 : Math.max(0, (100 - effectiveBrightness) / 100) * 0.48;
  const showQuotaBanner = quotaExceeded && settings.mapProvider === 'google';

  const screenHeight = usePreviewFrame ? '600px' : '100vh';
  const bars = barHeights(settings.barHeight, screenHeight);
  const lowDock = barHeights('low', screenHeight).dock;

  const shellContent = (
    <div
      data-hide-top-bar={settings.hideTopBarBesideWindow ? '' : undefined}
      className={`sync-shell relative flex flex-col overflow-hidden ${
        usePreviewFrame
          ? 'w-[1024px] h-[600px] shrink-0 rounded-xl border border-zinc-800 shadow-2xl'
          : 'h-screen w-screen'
      }`}
      style={{
        background: 'var(--sync-canvas-bg, var(--sync-canvas))',
        transform: usePreviewFrame && previewScale < 1 ? `scale(${previewScale})` : undefined,
        transformOrigin: 'center center',
        '--top-full': bars.top,
        '--android-bar': `${androidBarHeight()}px`,
        '--dock-full': bars.dock,
        '--dock-low': lowDock,
        '--content-h': `calc(${screenHeight} - var(--top-bar-h) - var(--dock-h))`,
      } as React.CSSProperties}
    >
      {showQuotaBanner && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-3 py-2 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm flex flex-wrap items-center justify-center gap-2.5">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
          <button
            type="button"
            onClick={() => {
              updateSettings({ mapProvider: 'osm' });
              onDismissQuota();
            }}
            className="text-xs font-bold px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white shrink-0"
          >
            {t.settings.switchToOsm}
          </button>
          <button
            type="button"
            onClick={onDismissQuota}
            className="text-xs font-bold px-2 py-1 rounded bg-amber-200/80 hover:bg-amber-300/80 text-amber-950 shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      <TopStatusBar />
      <UpdateBanner />
      <SharedFromPhone />

      <main className="relative flex-1 min-h-0 w-full overflow-hidden">
        {activeTab === 'nav' ? <NavigationScreen /> : <WindowSplit key={activeTab}>{renderScreen()}</WindowSplit>}
        <AppModuleModal />
        <ClimatePopup />
        <OpenDoorsNotice />
        <HeadlightsReminder />
      </main>

      <BottomDock />

      <VolumeRingOverlay />
      <CalmScreenOverlay />
      <IncomingCallOverlay />
      {isAndroidApk && settings.screenshotButton && <ScreenshotButton />}

      {/* Backlight Dimmer Layer */}
      {dimOpacity > 0.01 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[60] bg-black transition-opacity duration-150"
          style={{ opacity: dimOpacity }}
        />
      )}
    </div>
  );

  if (usePreviewFrame) {
    return (
      <div className="h-screen w-screen bg-black flex items-center justify-center overflow-hidden">
        {shellContent}
      </div>
    );
  }

  return shellContent;
};

const MapProviderGate: React.FC<{ quotaExceeded: boolean; onDismissQuota: () => void }> = ({
  quotaExceeded,
  onDismissQuota,
}) => {
  const { settings, lang } = useLauncher();
  const shell = <HeadUnitShell quotaExceeded={quotaExceeded} onDismissQuota={onDismissQuota} />;

  if (settings.mapProvider === 'google' && GOOGLE_MAPS_API_KEY && !quotaExceeded) {
    return (
      <APIProvider
        apiKey={GOOGLE_MAPS_API_KEY}
        language={lang === 'pl' ? 'pl' : 'en'}
        region={lang === 'pl' ? 'PL' : 'US'}
      >
        {shell}
      </APIProvider>
    );
  }

  return shell;
};

export default function App() {
  const [quotaExceeded, setQuotaExceeded] = useState<boolean>(() => isGmpQuotaExceeded());

  useEffect(() => {
    const onQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  // Auto-hide scrollbars: show subtly only while actively scrolling, hide 700ms after idle
  useEffect(() => {
    const timers = new WeakMap<HTMLElement, number>();
    const onScroll = (e: Event) => {
      const target = e.target;
      if (!(target instanceof HTMLElement)) return;
      target.classList.add('sync-scrolling');
      const prev = timers.get(target);
      if (prev !== undefined) {
        window.clearTimeout(prev);
      }
      const next = window.setTimeout(() => {
        target.classList.remove('sync-scrolling');
        timers.delete(target);
      }, 700);
      timers.set(target, next);
    };
    window.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll, { capture: true });
    };
  }, []);

  return (
    <LauncherProvider>
      <AppUpdateProvider>
        <RouteGuideProvider>
          <MapProviderGate
            quotaExceeded={quotaExceeded}
            onDismissQuota={() => setQuotaExceeded(false)}
          />
        </RouteGuideProvider>
      </AppUpdateProvider>
    </LauncherProvider>
  );
}
