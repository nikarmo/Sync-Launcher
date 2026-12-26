import { useCallback, useEffect, useRef, useState } from 'react';
import { CarPosition, matchRoad } from '../services/speedLimit';
import { createTunnelWatch, findTunnels } from '../services/tunnel';
import { DEMO_ROADS, DEMO_SPEED_MS, demoFixAt } from '../services/tunnelDemo';

export type TunnelDemoStage = 'approach' | 'tunnel' | 'silent' | 'exit';

export interface TunnelDemo {
  car: CarPosition;
  inTunnel: boolean;
  stage: TunnelDemoStage;
}

/** A made-up drive through a real tunnel, recognised by the same code as on the road. */
export function useTunnelDemo(onEnd: () => void) {
  const [demo, setDemo] = useState<TunnelDemo | null>(null);
  const finishRef = useRef<(() => void) | null>(null);
  const onEndRef = useRef(onEnd);
  onEndRef.current = onEnd;

  const stop = useCallback(() => {
    finishRef.current?.();
    finishRef.current = null;
    setDemo(null);
  }, []);

  const start = useCallback(() => {
    stop();
    const tunnels = findTunnels(DEMO_ROADS);
    let second = 0;
    let roadId: number | null = null;
    let current: TunnelDemo | null = null;
    const update = (change: Partial<TunnelDemo>) => {
      current = { ...(current as TunnelDemo), ...change };
      setDemo(current);
    };
    const watch = createTunnelWatch((inTunnel) => {
      update({ inTunnel, stage: inTunnel ? 'tunnel' : 'exit' });
    });
    const tick = () => {
      const fix = demoFixAt(second++);
      if (fix === 'over') {
        stop();
        onEndRef.current();
      } else if (fix === 'silent') {
        update({ stage: 'silent' });
      } else {
        update(current ? { car: fix } : { car: fix, inTunnel: false, stage: 'approach' });
        roadId = matchRoad(DEMO_ROADS, fix, roadId)?.roadId ?? null;
        watch.onSignal();
        watch.onPlace({ roads: DEMO_ROADS, tunnels, car: fix, roadId, speedMs: DEMO_SPEED_MS });
      }
    };
    const timer = window.setInterval(tick, 1000);
    finishRef.current = () => {
      window.clearInterval(timer);
      watch.stop();
    };
    tick();
  }, [stop]);

  useEffect(() => () => finishRef.current?.(), []);
  return { demo, start, stop };
}
