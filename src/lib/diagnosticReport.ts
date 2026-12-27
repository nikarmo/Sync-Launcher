import { LauncherSettings } from '../types/launcher';
import { APP_VERSION_INFO } from './appVersion';

/** Joins the sections that have any content, with the app version and time on top. */
export function formatDiagnosticReport(sections: Array<[title: string, text: string]>): string {
  const body = sections
    .filter(([, text]) => text.trim())
    .map(([title, text]) => `=== ${title} ===\n${text.trim()}`);
  return [`Sync Launcher ${APP_VERSION_INFO.label}, ${new Date().toLocaleString()}`, ...body].join('\n\n');
}

/** What the page got to draw on, next to the real screen that the system scan reports. */
export function describeLauncherScreen(
  scalePercent: number,
  { uiScale, barHeight }: Pick<LauncherSettings, 'uiScale' | 'barHeight'>
): string {
  const { innerWidth, innerHeight, devicePixelRatio, visualViewport, navigator } = window;
  const webView = /Chrome\/([\d.]+)/.exec(navigator.userAgent)?.[1] ?? '?';
  return [
    `Page: ${innerWidth}x${innerHeight}, pixel ratio ${devicePixelRatio.toFixed(3)}, zoom ${(visualViewport?.scale ?? 1).toFixed(3)}`,
    `Interface scale: ${scalePercent}% (${uiScale === 'auto' ? 'auto' : 'manual'}), bars: ${barHeight}`,
    `WebView: ${webView}`,
  ].join('\n');
}
