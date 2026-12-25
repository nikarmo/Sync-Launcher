const MAX_PER_SESSION = 40;
const seen = new Set<string>();

function describe(error: unknown): string {
  if (error instanceof Error) return error.stack || `${error.name}: ${error.message}`;
  return String(error);
}

/** Saves an interface error to the log file on the head unit. Repeats are written once. */
export function logError(source: string, error: unknown): void {
  const text = `${source}: ${describe(error)}`;
  if (seen.size >= MAX_PER_SESSION || seen.has(text)) return;
  seen.add(text);
  try {
    window.Sync3Android?.logError?.(text.slice(0, 4000));
  } catch {
    // Browser preview has no log file
  }
}

export function installErrorLogging(): void {
  window.addEventListener('error', (event: ErrorEvent) => {
    // Without a message this is a picture or stream that failed to load
    if (event.message && !event.message.startsWith('ResizeObserver loop')) {
      logError('window', event.error ?? `${event.message} (${event.filename}:${event.lineno})`);
    }
  });
  window.addEventListener('unhandledrejection', (event) => logError('promise', event.reason));
}
