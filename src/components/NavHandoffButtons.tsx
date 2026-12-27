import React from 'react';
import { PictureInPicture2 } from 'lucide-react';
import { MapDestination } from '../types/launcher';
import { NAV_PACKAGES, tryLaunchYanosikNative } from '../utils/navHandoff';

interface NavHandoffButtonsProps {
  yanosikUrl: string;
  wazeUrl: string;
  googleMapsUrl: string;
  mapsLabel: string;
  activeDestination: MapDestination | null;
  variant: 'home' | 'nav-bar';
  /** Set while floating windows are on; returns false when the app is not installed */
  openInWindow?: (packageName: string, uri: string) => boolean;
  /** Icons only, for the half-width map */
  compact?: boolean;
  /** Adds a switch for floating windows at the end of the strip */
  windowSwitch?: { enabled: boolean; label: string; onToggle: () => void };
}

const YanosikIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    {/* Stylized Yanosik red road-alert badge with crisp white Y */}
    <rect x="2" y="2" width="20" height="20" rx="5.5" fill="#e02424" />
    <path
      d="M7.5 7.2L12 13.1L16.5 7.2"
      stroke="#ffffff"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M12 13.1V17.4"
      stroke="#ffffff"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
  </svg>
);

const WazeIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    {/* Minimalist Waze navigator silhouette */}
    <path
      d="M12.6 4.2C8.3 4.2 5.3 7.1 5.3 10.9C5.3 12.1 5.1 13.1 4.2 13.6C3.7 13.9 3.8 14.6 4.3 14.9C5.6 15.6 7.3 16.3 9.2 16.6H15.4C18.2 16.2 20.1 13.8 20.1 10.8C20.1 7 17 4.2 12.6 4.2Z"
      fill="#33ccff"
    />
    <circle cx="10.4" cy="9.9" r="1.15" fill="#0f172a" />
    <circle cx="15.2" cy="9.9" r="1.15" fill="#0f172a" />
    <path
      d="M10.3 12.7C11.2 13.7 14.2 13.7 15.1 12.7"
      stroke="#0f172a"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <circle cx="9.2" cy="18.2" r="1.75" fill="#0284c7" />
    <circle cx="15.4" cy="18.2" r="1.75" fill="#0284c7" />
  </svg>
);

const GoogleMapsIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    {/* Iconic multi-tone Maps pin */}
    <path
      d="M12 2.5C7.9 2.5 4.8 5.6 4.8 9.6C4.8 14.5 10.3 19.7 11.6 21.1C11.8 21.4 12.2 21.4 12.4 21.1C13.7 19.7 19.2 14.5 19.2 9.6C19.2 5.6 16.1 2.5 12 2.5Z"
      fill="#34a853"
    />
    <path
      d="M12 2.5C7.9 2.5 4.8 5.6 4.8 9.6C4.8 11.4 5.5 13.2 6.6 14.8L12 9.5V2.5Z"
      fill="#ea4335"
    />
    <path
      d="M12 2.5V9.5L17.4 14.8C18.5 13.2 19.2 11.4 19.2 9.6C19.2 5.6 16.1 2.5 12 2.5Z"
      fill="#4285f4"
    />
    <path
      d="M6.6 14.8C8 16.8 9.9 18.8 11.1 20.4L15.1 12.5L12 9.5L6.6 14.8Z"
      fill="#fbbc04"
    />
    <circle cx="12" cy="9.5" r="2.8" fill="#ffffff" />
  </svg>
);

export const NavHandoffButtons: React.FC<NavHandoffButtonsProps> = ({
  yanosikUrl,
  wazeUrl,
  googleMapsUrl,
  mapsLabel,
  activeDestination,
  variant,
  openInWindow,
  windowSwitch,
  compact = false,
}) => {
  const isHome = variant === 'home';

  const items: Array<{
    id: 'yanosik' | 'waze' | 'maps';
    label: string;
    href: string;
    Icon: React.FC<{ className?: string }>;
    onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  }> = [
    {
      id: 'yanosik',
      label: 'Yanosik',
      href: yanosikUrl,
      Icon: YanosikIcon,
      onClick: (e) => {
        if (tryLaunchYanosikNative(activeDestination)) {
          e.preventDefault();
        }
      },
    },
    {
      id: 'waze',
      label: 'Waze',
      href: wazeUrl,
      Icon: WazeIcon,
    },
    {
      id: 'maps',
      label: mapsLabel,
      href: googleMapsUrl,
      Icon: GoogleMapsIcon,
    },
  ];

  // Unified OEM floating segmented strip for Home mini-map & Navigation map bar
  const heightClass = isHome ? 'min-h-[2.5rem] min-w-[2.5rem] px-2.5 text-xs' : 'min-h-[44px] px-3 text-xs sm:text-sm';
  const iconClass = isHome ? 'w-[17px] h-[17px] shrink-0' : 'w-[18px] h-[18px] shrink-0';
  const firstRadius = isHome ? 'rounded-l-lg' : 'rounded-l-xl';
  const lastRadius = isHome ? 'rounded-r-lg' : 'rounded-r-xl';

  return (
    <div
      className="inline-flex items-stretch shadow-md"
      role="group"
      aria-label="External navigation apps"
    >
      {items.map(({ id, label, href, Icon, onClick }, idx) => {
        const edgeClass =
          idx === 0
            ? firstRadius
            : idx === items.length - 1 && !windowSwitch
              ? `${lastRadius} -ml-px`
              : 'rounded-none -ml-px';
        return (
          <a
            key={id}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              // Without a route the apps open as they were left, with no map link
              if (openInWindow?.(NAV_PACKAGES[id], activeDestination ? href : '')) {
                e.preventDefault();
                return;
              }
              onClick?.(e);
            }}
            className={`sync-press flex items-center justify-center gap-1.5 border font-semibold whitespace-nowrap backdrop-blur-md ${heightClass} ${edgeClass}`}
            style={{
              backgroundColor: 'var(--sync-surface-raised)',
              borderColor: 'var(--sync-border-strong)',
              color: 'var(--sync-ink)',
            }}
          >
            <Icon className={iconClass} />
            <span className={compact ? 'sr-only' : isHome ? 'sr-only @min-[33rem]:not-sr-only' : ''}>{label}</span>
          </a>
        );
      })}
      {windowSwitch && (
        <button
          type="button"
          onClick={windowSwitch.onToggle}
          aria-pressed={windowSwitch.enabled}
          aria-label={windowSwitch.label}
          title={windowSwitch.label}
          className={`sync-press flex items-center justify-center border -ml-px ${heightClass} ${lastRadius}`}
          style={{
            backgroundColor: windowSwitch.enabled ? 'var(--sync-accent)' : 'var(--sync-surface-raised)',
            borderColor: windowSwitch.enabled ? 'var(--sync-accent)' : 'var(--sync-border-strong)',
            color: windowSwitch.enabled ? 'var(--sync-accent-ink)' : 'var(--sync-ink-muted)',
          }}
        >
          <PictureInPicture2 className={iconClass} />
        </button>
      )}
    </div>
  );
};
