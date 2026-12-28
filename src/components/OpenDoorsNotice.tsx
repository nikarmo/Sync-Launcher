import React, { useEffect, useState } from 'react';
import { useLauncher } from '../context/LauncherContext';

type DoorName = 'frontLeft' | 'frontRight' | 'rearLeft' | 'rearRight' | 'trunk';

/** Bits of the car's message and how each door looks when open, on the car seen from above */
const DOORS: { bit: number; name: DoorName; path: string }[] = [
  { bit: 0x40, name: 'frontLeft', path: 'M31 58 L9 76' },
  { bit: 0x80, name: 'frontRight', path: 'M79 58 L101 76' },
  { bit: 0x10, name: 'rearLeft', path: 'M31 88 L9 106' },
  { bit: 0x20, name: 'rearRight', path: 'M79 88 L101 106' },
  { bit: 0x08, name: 'trunk', path: 'M36 146 H74' },
];

/** Shows which doors are open for as long as they are; a tap hides it until something changes. */
export const OpenDoorsNotice: React.FC = () => {
  const { settings, t } = useLauncher();
  const [doors, setDoors] = useState(() => window.Sync3Android?.getCarDoors?.() ?? 0);
  const [hidden, setHidden] = useState(false);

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
      <svg viewBox="0 0 110 156" className="h-40 low:h-28 w-auto shrink-0" fill="none" aria-hidden="true">
        <g stroke="var(--sync-ink-muted)" strokeWidth="2.5" strokeLinejoin="round">
          <path
            d="M55 8 C70 8 78 14 79 28 V126 C78 137 71 141 55 141 C39 141 32 137 31 126 V28 C32 14 40 8 55 8 Z"
            fill="var(--sync-surface-subtle)"
          />
          <path d="M37 54 C48 46 62 46 73 54 L69 68 C60 64 50 64 41 68 Z" />
          <path d="M41 114 C50 118 60 118 69 114 L72 126 C61 131 49 131 38 126 Z" />
        </g>
        {open.map(({ name, path }) => (
          <path key={name} d={path} stroke="var(--sync-heat)" strokeWidth="6" strokeLinecap="round" />
        ))}
      </svg>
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
