import React, { useEffect, useState } from 'react';
import { useLauncher } from '../context/LauncherContext';
import { useHeadlights } from '../lib/headlights';
import { CarFromAbove } from './CarFromAbove';

type DoorName = 'frontLeft' | 'frontRight' | 'rearLeft' | 'rearRight' | 'trunk' | 'hood';

/** Bits of the car's message */
const DOORS: { bit: number; name: DoorName }[] = [
  { bit: 0x40, name: 'frontLeft' },
  { bit: 0x80, name: 'frontRight' },
  { bit: 0x10, name: 'rearLeft' },
  { bit: 0x20, name: 'rearRight' },
  { bit: 0x08, name: 'trunk' },
  { bit: 0x04, name: 'hood' },
];

/** Shows which doors are open for as long as they are; a tap hides it until something changes. */
export const OpenDoorsNotice: React.FC = () => {
  const { settings, t, isDark } = useLauncher();
  const [doors, setDoors] = useState(() => window.Sync3Android?.getCarDoors?.() ?? 0);
  const [hidden, setHidden] = useState(false);
  const lights = useHeadlights();

  useEffect(() => {
    const onDoors = (e: Event) => {
      setDoors((e as CustomEvent<number>).detail);
      setHidden(false);
    };
    window.addEventListener('sync3-android-car-doors', onDoors);
    return () => window.removeEventListener('sync3-android-car-doors', onDoors);
  }, []);

  const open = DOORS.filter(({ bit }) => doors & bit);
  if (!settings.doorsPopup || hidden || open.length === 0) return null;

  return (
    <button
      type="button"
      onClick={() => setHidden(true)}
      className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-40 flex items-center gap-5 rounded-xl border px-6 py-4 shadow-lg text-left"
      style={{
        backgroundColor: 'var(--sync-surface-raised)',
        borderColor: 'var(--sync-border-strong)',
      }}
    >
      <CarFromAbove doors={doors} lights={lights === true} isDark={isDark} />
      <span className="flex flex-col gap-1.5 whitespace-nowrap">
        <span className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
          {t.doors.open}
        </span>
        {open.map(({ name }) => (
          <span key={name} className="text-sm" style={{ color: 'var(--sync-ink-muted)' }}>
            {t.doors[name]}
          </span>
        ))}
      </span>
    </button>
  );
};
