import { isAppWindowOpen } from '../utils/androidBridge';

/** The app in a floating window, remembered between screens. */

export interface OpenAppWindow {
  packageName: string;
}

interface NextApp {
  packageName: string;
  uri: string;
}

/** Until then the launcher may not be covered yet */
const OPENING_MS = 3000;
/** A tap on the launcher hides the window behind it; for so long the driver still means it as open */
const HIDDEN_MS = 30_000;

let current: OpenAppWindow | null = null;
let openedAt = 0;
let covered = false;
let coveredAt = -Infinity;
let next: NextApp | null = null;
/** The app in the window over the map */
let overMap: string | null = null;

/** Lowers the bottom bar while a window is open. At once, so that the window's place can be measured. */
export function setWindowedLayout(windowed: boolean) {
  document.documentElement.toggleAttribute('data-windowed', windowed);
}

export const isWindowedLayout = () => document.documentElement.hasAttribute('data-windowed');

/** Tells which app's window the driver closed. Not for apps that insist on a window of their own. */
export function onAppWindowClosed(listener: (packageName: string) => void): () => void {
  const onClosed = (e: Event) =>
    listener((e as CustomEvent<{ packageName: string }>).detail.packageName);
  window.addEventListener('sync3-android-window-closed', onClosed);
  return () => window.removeEventListener('sync3-android-window-closed', onClosed);
}

/**
 * Tells when a full-screen app hides the launcher and when the launcher is back. `byDriver` is false
 * when the app covered it by itself, right after it was opened in a window.
 */
export function onLauncherVisible(listener: (visible: boolean, byDriver: boolean) => void): () => void {
  const onVisible = (e: Event) => {
    const { visible, byDriver } = (e as CustomEvent<{ visible: boolean; byDriver: boolean }>).detail;
    listener(visible, byDriver);
  };
  window.addEventListener('sync3-android-visible', onVisible);
  return () => window.removeEventListener('sync3-android-visible', onVisible);
}

window.addEventListener('sync3-android-covered', (e) => {
  covered = (e as CustomEvent<{ covered: boolean }>).detail.covered;
  if (covered) coveredAt = performance.now();
  else if (current && performance.now() - openedAt > OPENING_MS && !isAppWindowOpen(current.packageName)) {
    current = null;
  }
});
window.addEventListener('sync3-android-app-window', (e) => {
  if (!(e as CustomEvent<{ windowed: boolean }>).detail.windowed) current = null;
});
onAppWindowClosed((packageName) => {
  if (current?.packageName === packageName) current = null;
});

export const isLauncherCovered = () => covered;

export function rememberAppWindow(packageName: string) {
  current = { packageName };
  openedAt = performance.now();
}

export function forgetAppWindow() {
  current = null;
}

/** Null also when the window was closed or has been hidden behind the launcher for long */
export const findOpenAppWindow = () =>
  covered || performance.now() - coveredAt < HIDDEN_MS ? current : null;

export function rememberWindowOverMap(packageName: string | null) {
  overMap = packageName;
}

/** Null also when the window was closed on another screen */
export const findWindowOverMap = () => (overMap && isAppWindowOpen(overMap) ? overMap : null);

/** Leaves an app for the navigation screen to open beside the window, even a hidden one */
export function openNextBeside(app: NextApp, open: string) {
  current = { packageName: open };
  coveredAt = performance.now();
  next = app;
}

export function takeNextApp(): NextApp | null {
  const app = next;
  next = null;
  return app;
}
