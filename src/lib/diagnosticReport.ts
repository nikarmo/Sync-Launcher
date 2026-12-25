import { APP_VERSION_INFO } from './appVersion';

/** Joins the sections that have any content, with the app version and time on top. */
export function formatDiagnosticReport(sections: Array<[title: string, text: string]>): string {
  const body = sections
    .filter(([, text]) => text.trim())
    .map(([title, text]) => `=== ${title} ===\n${text.trim()}`);
  return [`Sync 3 Launcher ${APP_VERSION_INFO.label}, ${new Date().toLocaleString()}`, ...body].join('\n\n');
}
