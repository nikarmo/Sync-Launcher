import React, { RefObject, useEffect, useRef, useState } from 'react';

const HOLD_MS = 300;
/** A finger that moves sooner scrolls the list */
const STILL_PX = 10;
const EDGE_PX = 44;
const SCROLL_PX = 7;

/**
 * Moves tiles by holding and dragging them. Tiles carry their id in `data-sort-id`, `list` is the
 * part that scrolls, and the element in `ghost` follows the finger inside `area`.
 */
export function useDragToSort(
  enabled: boolean,
  area: RefObject<HTMLElement | null>,
  list: RefObject<HTMLElement | null>,
  onMove: (id: string, placeOfId: string) => void
) {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  /** The drag ends with a click on the tile, which means nothing */
  const ignoresClick = useRef(false);
  const stop = useRef<() => void>(() => undefined);
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;

  useEffect(() => {
    if (!enabled) return;
    // Has to be there before the touch starts, or the browser scrolls without asking
    const target = list.current;
    const keepStill = (event: TouchEvent) => {
      if (isDragging.current && event.cancelable) event.preventDefault();
    };
    target?.addEventListener('touchmove', keepStill, { passive: false });
    return () => {
      target?.removeEventListener('touchmove', keepStill);
      stop.current();
    };
  }, [enabled]);

  const onPointerDown = (event: React.PointerEvent, id: string) => {
    ignoresClick.current = false;
    if (!enabled || event.button !== 0 || !event.isPrimary) return;
    stop.current();
    const { pointerId } = event;
    const start = { x: event.clientX, y: event.clientY };
    let { x, y } = start;
    let frame = 0;
    let lastPlace: string | null = null;

    const follow = () => {
      const areaBox = area.current?.getBoundingClientRect();
      const listBox = list.current?.getBoundingClientRect();
      if (areaBox && ghost.current) {
        ghost.current.style.translate = `${x - areaBox.left}px ${y - areaBox.top}px`;
      }
      if (listBox && y < listBox.top + EDGE_PX) list.current?.scrollBy(0, -SCROLL_PX);
      else if (listBox && y > listBox.bottom - EDGE_PX) list.current?.scrollBy(0, SCROLL_PX);
      const tile = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-sort-id]');
      const place = tile?.dataset.sortId ?? null;
      // Until the list is drawn again the same tile is still under the finger
      if (place && place !== id && place !== lastPlace) onMoveRef.current(id, place);
      lastPlace = place;
      frame = requestAnimationFrame(follow);
    };
    const hold = window.setTimeout(() => {
      isDragging.current = true;
      ignoresClick.current = true;
      setDraggedId(id);
      frame = requestAnimationFrame(follow);
    }, HOLD_MS);
    const onPointerMove = (moved: PointerEvent) => {
      if (moved.pointerId !== pointerId) return;
      x = moved.clientX;
      y = moved.clientY;
      if (!isDragging.current && Math.hypot(x - start.x, y - start.y) > STILL_PX) end();
    };
    const onPointerEnd = (ended: PointerEvent) => {
      if (ended.pointerId === pointerId) end();
    };
    const end = () => {
      window.clearTimeout(hold);
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerEnd);
      window.removeEventListener('pointercancel', onPointerEnd);
      isDragging.current = false;
      stop.current = () => undefined;
      setDraggedId(null);
    };
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerEnd);
    window.addEventListener('pointercancel', onPointerEnd);
    stop.current = end;
  };

  return { draggedId, ghost, onPointerDown, ignoresClick };
}
