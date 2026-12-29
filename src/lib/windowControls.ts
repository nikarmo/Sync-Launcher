import { useLayoutEffect, useRef, useSyncExternalStore } from 'react';

type Side = 'left' | 'right';

/** What the bottom bar can do with the open app windows. */
export interface WindowControls {
  /** Which halves of the screen have a window */
  left: boolean;
  right: boolean;
  swap: () => void;
  close: (side: Side) => void;
  /** The only window takes the whole width between the bars */
  wide: boolean;
  /** Missing while there are two windows */
  toggleWide?: () => void;
}

let current: WindowControls | null = null;
const listeners = new Set<() => void>();

function publish(controls: WindowControls | null) {
  current = controls;
  listeners.forEach((listener) => listener());
}

/** The screen on show offers its windows to the bottom bar. */
export function useOfferWindowControls({ left, right, wide, ...actions }: WindowControls) {
  const actionsRef = useRef(actions);
  actionsRef.current = actions;
  const canWiden = actions.toggleWide !== undefined;
  useLayoutEffect(() => {
    if (!left && !right) return;
    publish({
      left,
      right,
      swap: () => actionsRef.current.swap(),
      close: (side) => actionsRef.current.close(side),
      wide,
      toggleWide: canWiden ? () => actionsRef.current.toggleWide?.() : undefined,
    });
    return () => publish(null);
  }, [left, right, wide, canWiden]);
}

export const useWindowControls = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current
  );
