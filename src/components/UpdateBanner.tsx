import React from 'react';
import { Download } from 'lucide-react';
import { useAppUpdate, useUpdateCheckOnOpen } from '../context/AppUpdateContext';
import { useLauncher } from '../context/LauncherContext';
import { TranslationBundle } from '../i18n/translations';
import { APP_VERSION_INFO } from '../lib/appVersion';
import { NativeUpdateState } from '../utils/androidBridge';

function describeProgress(progress: NativeUpdateState, t: TranslationBundle): string {
  switch (progress.state) {
    case 'downloading':
      return `${t.system.downloading} ${progress.percent}%`;
    case 'installing':
      return t.system.installing;
    case 'needs-permission':
      return t.system.needsPermission;
    case 'not-newer':
      return t.system.notNewer;
    case 'error':
      return t.system.updateFailed;
  }
}

const InstallButton: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { progress, install } = useAppUpdate();
  const { t } = useLauncher();
  return (
    <button
      type="button"
      onClick={install}
      disabled={progress?.state === 'downloading'}
      className={`sync-press flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-lg border text-sm font-semibold text-white whitespace-nowrap disabled:opacity-50 ${className}`}
      style={{ backgroundColor: 'var(--sync-accent)', borderColor: 'var(--sync-accent)' }}
    >
      <Download className="w-4 h-4" />
      <span>{t.system.install}</span>
    </button>
  );
};

/** Shown under the top bar when a newer build is out, until installed or postponed. */
export const UpdateBanner: React.FC = () => {
  const { update, dismissed, progress, dismiss } = useAppUpdate();
  const { t } = useLauncher();
  if (!update || dismissed) return null;
  return (
    <div
      className="flex items-center justify-between gap-3 px-4 py-1.5 border-b shrink-0"
      style={{ backgroundColor: 'var(--sync-surface-raised)', borderColor: 'var(--sync-border)' }}
    >
      <span className="text-sm font-semibold min-w-0" style={{ color: 'var(--sync-ink)' }}>
        {progress ? describeProgress(progress, t) : `${t.system.available} ${update.version}`}
      </span>
      <div className="flex items-center gap-2 shrink-0">
        <InstallButton />
        <button
          type="button"
          onClick={dismiss}
          className="sync-press px-4 min-h-[44px] rounded-lg text-sm font-semibold whitespace-nowrap"
          style={{ color: 'var(--sync-ink-muted)' }}
        >
          {t.system.later}
        </button>
      </div>
    </div>
  );
};

/** One width for the buttons under each other in Settings, whatever they say. */
export const SETTINGS_BUTTON_WIDTH = 'w-[12.5rem] shrink-0';

/** Version and manual check in Settings. */
export const UpdateCard: React.FC = () => {
  const { update, check, progress, checkNow } = useAppUpdate();
  useUpdateCheckOnOpen();
  const { isAndroidApk, t } = useLauncher();

  let status = '';
  if (!isAndroidApk) status = t.system.browserOnly;
  else if (progress) status = describeProgress(progress, t);
  else if (update) status = `${t.system.available} ${update.version}`;
  else if (check === 'checking') status = t.system.checking;
  else if (check === 'failed') status = t.system.checkFailed;
  else if (check === 'done') status = t.system.upToDate;

  return (
    <div className="max-w-2xl mx-auto mb-5 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
          {t.system.updateTitle}
        </div>
        <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
          {t.system.installedVersion}: {APP_VERSION_INFO.label}
          {status && ` · ${status}`}
        </div>
      </div>
      {isAndroidApk &&
        (update ? (
          <InstallButton className={SETTINGS_BUTTON_WIDTH} />
        ) : (
          <button
            type="button"
            onClick={() => void checkNow()}
            disabled={check === 'checking'}
            className={`sync-press px-4 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap disabled:opacity-50 ${SETTINGS_BUTTON_WIDTH}`}
            style={{
              backgroundColor: 'var(--sync-surface-subtle)',
              borderColor: 'var(--sync-border)',
              color: 'var(--sync-ink)',
            }}
          >
            {t.system.checkNow}
          </button>
        ))}
    </div>
  );
};
