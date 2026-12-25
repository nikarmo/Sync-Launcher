// Published from main by .github/workflows/deploy-download-page.yml
const DOWNLOAD_PAGE_URL = 'https://nikarmo.github.io/Sync-Launcher/';
/** build-apk.yml sets versionCode to 100 + build number */
const VERSION_CODE_OFFSET = 100;

export interface AppUpdateInfo {
  version: string;
  apkUrl: string;
}

/** The latest build from main when it is newer; null when up to date. Rejects without internet. */
export async function checkForUpdate(installedBuild: string): Promise<AppUpdateInfo | null> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 15000);
  const res = await fetch(`${DOWNLOAD_PAGE_URL}version.json`, {
    cache: 'no-store',
    signal: controller.signal,
  }).finally(() => window.clearTimeout(timeoutId));
  if (!res.ok) throw new Error(`Update check HTTP ${res.status}`);
  const latest = (await res.json()) as { versionCode?: number; versionName?: string; apk?: string };
  if (!latest.versionCode || !latest.versionName || !latest.apk) throw new Error('Invalid version.json');
  // A local "dev" build counts as older than anything published
  const installedCode = VERSION_CODE_OFFSET + (Number.parseInt(installedBuild, 10) || 0);
  if (latest.versionCode <= installedCode) return null;
  return { version: latest.versionName, apkUrl: DOWNLOAD_PAGE_URL + latest.apk };
}
