/** The app in a floating window, remembered between screens: Android does not tell what is open. */

export interface OpenAppWindow {
  packageName: string;
  /** Its edges, as shares of the screen width. Android does not move a window that is open. */
  left: number;
  right: number;
}

interface NextApp {
  packageName: string;
  uri: string;
}

/** Until then the launcher may not be covered yet */
const OPENING_MS = 3000;

let current: OpenAppWindow | null = null;
let openedAt = 0;
let covered = false;
let next: NextApp | null = null;

window.addEventListener('sync3-android-covered', (e) => {
  covered = (e as CustomEvent<{ covered: boolean }>).detail.covered;
  if (!covered && performance.now() - openedAt > OPENING_MS) current = null;
});
window.addEventListener('sync3-android-app-window', (e) => {
  if (!(e as CustomEvent<{ windowed: boolean }>).detail.windowed) current = null;
});

export const isLauncherCovered = () => covered;

export function rememberAppWindow(packageName: string, target: Element) {
  const { left, right } = target.getBoundingClientRect();
  current = { packageName, left: left / window.innerWidth, right: right / window.innerWidth };
  openedAt = performance.now();
}

export function forgetAppWindow() {
  current = null;
}

/** Null also when the window was closed or is hidden behind the launcher */
export const findOpenAppWindow = () => (covered ? current : null);

/** Leaves an app for the navigation screen to open beside the window */
export function openNextBeside(app: NextApp) {
  next = app;
}

export function takeNextApp(): NextApp | null {
  const app = next;
  next = null;
  return app;
}
