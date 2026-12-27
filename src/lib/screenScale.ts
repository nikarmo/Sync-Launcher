import { BarHeight } from '../types/launcher';

export const MIN_UI_SCALE = 80;
export const MAX_UI_SCALE = 160;

/** Only met when a WebView ignores the page width that index.html asks for */
const MAX_AUTO_SCALE = 240;

/** What reads well from the driver's seat on a 1024×600 head unit */
const HEAD_UNIT_SCALE = 135;

/**
 * Head units come with many resolutions and made-up densities, yet nearly all are 7-10 inch.
 * Sizing by the share of the screen makes the interface look the same on each of them.
 */
export function autoUiScale(width: number, height: number): number {
  const scale = Math.round(HEAD_UNIT_SCALE * Math.min(width / 1024, height / 600));
  return Math.max(100, Math.min(MAX_AUTO_SCALE, scale));
}

/** Shares of the screen height; `sync` was measured on a photo of a real Sync 3.4 */
const BAR_SHARES: Record<BarHeight, { top: number; dock: number }> = {
  low: { top: 0.095, dock: 0.12 },
  medium: { top: 0.11, dock: 0.15 },
  sync: { top: 0.128, dock: 0.18 },
};

const MIN_TOP_PX = 44;
const MIN_DOCK_PX = 56;

/** Below this many rem between the bars the screens switch to their tighter layout */
const SHORT_LAYOUT_REM = 25;

/** Pixels alone say little: a large interface scale and tall bars also use up the height */
export function isShortLayout(height: number, scalePercent: number, size: BarHeight): boolean {
  const { top, dock } = BAR_SHARES[size];
  const content = height - Math.max(MIN_TOP_PX, height * top) - Math.max(MIN_DOCK_PX, height * dock);
  return content / ((16 * scalePercent) / 100) < SHORT_LAYOUT_REM;
}

/** CSS lengths, so the bars also shrink while the keyboard takes a part of the screen */
export function barHeights(size: BarHeight, screenHeight: string): { top: string; dock: string } {
  const { top, dock } = BAR_SHARES[size];
  return {
    top: `max(${MIN_TOP_PX}px, calc(${screenHeight} * ${top}))`,
    dock: `max(${MIN_DOCK_PX}px, calc(${screenHeight} * ${dock}))`,
  };
}
