import React from 'react';
import {
  Fan,
  LayoutGrid,
  Music2,
  Navigation,
  Phone,
  Settings,
} from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { TabId } from '../types/launcher';

interface DockItem {
  id: TabId;
  label: string;
  Icon: React.FC<{ className?: string; strokeWidth?: number }>;
}

const DOCK_ITEMS: DockItem[] = [
  { id: 'audio', label: 'Audio', Icon: Music2 },
  { id: 'climate', label: 'Climate', Icon: Fan },
  { id: 'phone', label: 'Phone', Icon: Phone },
  { id: 'nav', label: 'Navigation', Icon: Navigation },
  { id: 'apps', label: 'Apps', Icon: LayoutGrid },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

export const BottomDock: React.FC = () => {
  const { activeTab, setActiveTab } = useLauncher();

  return (
    <nav
      aria-label="Primary head unit navigation"
      className="relative z-30 grid grid-cols-6 h-[64px] shrink-0 border-t"
      style={{
        backgroundColor: 'var(--sync-bar)',
        borderColor: 'var(--sync-border)',
      }}
    >
      {DOCK_ITEMS.map(({ id, label, Icon }, idx) => {
        const isActive = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            aria-current={isActive ? 'page' : undefined}
            className="sync-press relative flex flex-col items-center justify-center gap-0.5 min-h-[56px] px-1 focus-visible:outline-2 focus-visible:outline-offset-[-2px]"
            style={{
              backgroundColor: isActive ? 'var(--sync-accent)' : 'transparent',
              color: isActive ? 'var(--sync-accent-ink)' : 'var(--sync-ink)',
              borderLeft: idx > 0 ? '1px solid var(--sync-border)' : undefined,
            }}
          >
            {/* Classic Sync 3 top highlight strip on active dock tab */}
            {isActive && (
              <span
                aria-hidden="true"
                className="absolute top-0 left-0 right-0 h-[3px] bg-white/75"
              />
            )}
            <Icon
              className="w-[22px] h-[22px] shrink-0"
              strokeWidth={isActive ? 2.2 : 1.85}
            />
            <span className="text-[11px] sm:text-[12px] font-semibold tracking-tight whitespace-nowrap truncate max-w-full">
              {label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
