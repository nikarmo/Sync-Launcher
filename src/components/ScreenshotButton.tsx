import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, X } from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { takeNativeScreenshot } from '../utils/androidBridge';

const DRAG_THRESHOLD_PX = 8;
const RESULT_MS = 1200;
const HIDE_MS = 150;

type Stage = 'ready' | 'taking' | 'saved' | 'failed';

/** Floating button for checking the screens on a real head unit. It is not in the pictures. */
export const ScreenshotButton: React.FC = () => {
  const { activeTab, t } = useLauncher();
  const [stage, setStage] = useState<Stage>('ready');
  const [position, setPosition] = useState(() => ({ x: 12, y: window.innerHeight * 0.45 }));
  const dragRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const wasDraggedRef = useRef(false);

  useEffect(() => {
    if (stage === 'taking') {
      let cancelled = false;
      // The screen must be drawn without this button before it is copied
      const id = window.setTimeout(async () => {
        const saved = await takeNativeScreenshot(activeTab);
        if (!cancelled) setStage(saved ? 'saved' : 'failed');
      }, HIDE_MS);
      return () => {
        cancelled = true;
        window.clearTimeout(id);
      };
    }
    if (stage === 'ready') return;
    const id = window.setTimeout(() => setStage('ready'), RESULT_MS);
    return () => window.clearTimeout(id);
    // The tab matters only at the moment of the tap
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  const Icon = stage === 'saved' ? Check : stage === 'failed' ? X : Camera;

  return (
    <button
      type="button"
      aria-label={t.settings.screenshotTake}
      // Keeps the focus, and so the keyboard, where it was
      onMouseDown={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        dragRef.current = { x: e.clientX - position.x, y: e.clientY - position.y, moved: false };
      }}
      onPointerMove={(e) => {
        const drag = dragRef.current;
        if (!drag) return;
        const x = e.clientX - drag.x;
        const y = e.clientY - drag.y;
        if (!drag.moved && Math.hypot(x - position.x, y - position.y) < DRAG_THRESHOLD_PX) return;
        drag.moved = true;
        const { offsetWidth, offsetHeight } = e.currentTarget;
        setPosition({
          x: Math.max(0, Math.min(window.innerWidth - offsetWidth, x)),
          y: Math.max(0, Math.min(window.innerHeight - offsetHeight, y)),
        });
      }}
      onPointerUp={() => {
        wasDraggedRef.current = Boolean(dragRef.current?.moved);
        dragRef.current = null;
      }}
      onPointerCancel={() => {
        dragRef.current = null;
      }}
      onClick={() => {
        if (!wasDraggedRef.current && stage !== 'taking') setStage('taking');
        wasDraggedRef.current = false;
      }}
      className={`fixed z-[90] w-14 h-14 rounded-full border-2 border-white/80 shadow-lg flex items-center justify-center text-white touch-none ${
        stage === 'taking' ? 'invisible' : ''
      }`}
      style={{
        left: position.x,
        top: position.y,
        backgroundColor:
          stage === 'saved'
            ? 'var(--sync-success)'
            : stage === 'failed'
              ? 'var(--sync-danger)'
              : 'rgba(15, 23, 42, 0.78)',
      }}
    >
      <Icon className="w-6 h-6" />
    </button>
  );
};
