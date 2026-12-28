import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { APP_VERSION_INFO } from '../lib/appVersion';
import { AppUpdateInfo, checkForUpdate } from '../services/appUpdate';
import { isRunningInAndroidApk, NativeUpdateState } from '../utils/androidBridge';

const CHECK_EVERY_MS = 24 * 60 * 60 * 1000;
const RETRY_AFTER_MS = 10 * 60 * 1000;
const DISMISSED_KEY = 'sync3_update_dismissed_v1';

interface AppUpdateValue {
  update: AppUpdateInfo | null;
  check: 'idle' | 'checking' | 'done' | 'failed';
  progress: NativeUpdateState | null;
  /** The driver chose "Later" for this version; it stays available in Settings. */
  dismissed: boolean;
  checkNow: () => Promise<boolean>;
  install: () => void;
  dismiss: () => void;
}

const AppUpdateContext = createContext<AppUpdateValue | null>(null);

export const AppUpdateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [update, setUpdate] = useState<AppUpdateInfo | null>(null);
  const [check, setCheck] = useState<AppUpdateValue['check']>('idle');
  const [progress, setProgress] = useState<NativeUpdateState | null>(null);
  const [dismissedVersion, setDismissedVersion] = useState(() => localStorage.getItem(DISMISSED_KEY));

  const runningRef = useRef<Promise<boolean> | null>(null);
  const checkNow = useCallback(() => {
    const run = async () => {
      setCheck('checking');
      try {
        setUpdate(await checkForUpdate(APP_VERSION_INFO.buildNumber));
        setCheck('done');
        return true;
      } catch {
        setCheck('failed');
        return false;
      } finally {
        runningRef.current = null;
      }
    };
    runningRef.current ??= run();
    return runningRef.current;
  }, []);

  useEffect(() => {
    if (!isRunningInAndroidApk()) return;
    let timer: number;
    const run = async () => {
      const ok = await checkNow();
      timer = window.setTimeout(run, ok ? CHECK_EVERY_MS : RETRY_AFTER_MS);
    };
    timer = window.setTimeout(run, 30 * 1000);
    const onProgress = (e: Event) => setProgress((e as CustomEvent<NativeUpdateState>).detail);
    window.addEventListener('sync3-android-update', onProgress);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('sync3-android-update', onProgress);
    };
  }, [checkNow]);

  const install = useCallback(() => {
    if (!update) return;
    setProgress({ state: 'downloading', percent: 0 });
    window.Sync3Android?.installUpdate?.(update.apkUrl);
  }, [update]);

  const dismiss = useCallback(() => {
    if (!update) return;
    setDismissedVersion(update.version);
    localStorage.setItem(DISMISSED_KEY, update.version);
  }, [update]);

  const dismissed = update !== null && update.version === dismissedVersion;
  const value = useMemo(
    () => ({ update, check, progress, dismissed, checkNow, install, dismiss }),
    [update, check, progress, dismissed, checkNow, install, dismiss]
  );
  return <AppUpdateContext.Provider value={value}>{children}</AppUpdateContext.Provider>;
};

/** Looks for a new version each time the screen that calls it opens. */
export function useUpdateCheckOnOpen(): void {
  const { checkNow } = useAppUpdate();
  useEffect(() => {
    if (isRunningInAndroidApk()) void checkNow();
  }, [checkNow]);
}

export function useAppUpdate(): AppUpdateValue {
  const value = useContext(AppUpdateContext);
  if (!value) throw new Error('useAppUpdate must be used within AppUpdateProvider');
  return value;
}
