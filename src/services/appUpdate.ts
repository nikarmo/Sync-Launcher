const LATEST_RELEASE_URL = 'https://api.github.com/repos/nikarmo/Sync-Launcher/releases/latest';

export interface AppUpdateInfo {
  version: string;
  apkUrl: string;
  sizeBytes: number;
}

/** Compares "1.10.0" style versions; anything after "-" or "+" is ignored. */
export function isNewerVersion(candidate: string, installed: string): boolean {
  const parse = (v: string) =>
    v
      .trim()
      .replace(/^v/i, '')
      .split(/[-+]/)[0]
      .split('.')
      .map((part) => Number.parseInt(part, 10) || 0);
  const a = parse(candidate);
  const b = parse(installed);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if (diff !== 0) return diff > 0;
  }
  return false;
}

/** The latest published release when it is newer; null when up to date. Rejects without internet. */
export async function checkForUpdate(installedVersion: string): Promise<AppUpdateInfo | null> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 15000);
  const res = await fetch(LATEST_RELEASE_URL, {
    headers: { Accept: 'application/vnd.github+json' },
    signal: controller.signal,
  }).finally(() => window.clearTimeout(timeoutId));
  if (res.status === 404) return null; // Nothing has been released yet
  if (!res.ok) throw new Error(`GitHub HTTP ${res.status}`);
  const release = (await res.json()) as {
    tag_name?: string;
    assets?: Array<{ name: string; browser_download_url: string; size: number }>;
  };
  const apk = release.assets?.find((asset) => asset.name.endsWith('.apk'));
  if (!release.tag_name || !apk || !isNewerVersion(release.tag_name, installedVersion)) return null;
  return {
    version: release.tag_name.replace(/^v/i, ''),
    apkUrl: apk.browser_download_url,
    sizeBytes: apk.size,
  };
}
