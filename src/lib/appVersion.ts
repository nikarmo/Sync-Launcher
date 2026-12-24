declare const __APP_VERSION__: string;
declare const __APP_BUILD__: string;
declare const __APP_BUILD_DATE__: string;
declare const __APP_IS_RELEASE_TAG__: boolean;

export interface AppVersionInfo {
  /** Base SemVer version without leading "v", e.g. "1.0.0" */
  version: string;
  /** GitHub Actions run_number (e.g. "15") or "dev" locally */
  buildNumber: string;
  /** ISO-8601 UTC build timestamp */
  buildDate: string;
  /** True when built from a v* release tag */
  isReleaseTag: boolean;
  /** Formatted label: v1.4.2 (tag), v1.4.2+b15 (CI branch), or v1.4.2+dev (local) */
  label: string;
}

const rawVersion =
  typeof __APP_VERSION__ === 'string' && __APP_VERSION__.trim()
    ? __APP_VERSION__.trim().replace(/^v/i, '')
    : '1.0.0';

const rawBuild =
  typeof __APP_BUILD__ === 'string' && __APP_BUILD__.trim() ? __APP_BUILD__.trim() : 'dev';

const rawBuildDate =
  typeof __APP_BUILD_DATE__ === 'string' && __APP_BUILD_DATE__.trim()
    ? __APP_BUILD_DATE__.trim()
    : new Date().toISOString();

const isReleaseTag = typeof __APP_IS_RELEASE_TAG__ === 'boolean' ? __APP_IS_RELEASE_TAG__ : false;

const label = isReleaseTag
  ? `v${rawVersion}`
  : rawBuild === 'dev'
    ? `v${rawVersion}+dev`
    : `v${rawVersion}+b${rawBuild}`;

export const APP_VERSION_INFO: AppVersionInfo = {
  version: rawVersion,
  buildNumber: rawBuild,
  buildDate: rawBuildDate,
  isReleaseTag,
  label,
};

export function formatBuildDate(isoDate: string, lang: 'pl' | 'en' = 'pl'): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat(lang === 'pl' ? 'pl-PL' : 'en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed);
}
