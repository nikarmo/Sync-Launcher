import React from 'react';
import {
  Bluetooth,
  Home,
  Moon,
  PhoneCall,
  Signal,
  Sun,
  Volume2,
  VolumeX,
  Wifi,
} from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';

export const TopStatusBar: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    now,
    isDark,
    settings,
    updateSettings,
    climate,
    connectedDevice,
    activeCall,
    volume,
    muted,
    adjustVolume,
    formatTemp,
    setCalmScreen,
  } = useLauncher();

  const timeString = now.toLocaleTimeString([], {
    hour: settings.clock24h ? '2-digit' : 'numeric',
    minute: '2-digit',
    hour12: !settings.clock24h,
  });

  const handleThemeQuickToggle = () => {
    updateSettings({ themeMode: isDark ? 'day' : 'night' });
  };

  return (
    <header
      className="relative z-30 flex items-center justify-between h-[48px] px-2.5 sm:px-3.5 shrink-0 border-b"
      style={{
        backgroundColor: 'var(--sync-bar)',
        borderColor: 'var(--sync-border)',
      }}
    >
      {/* Left Zone: Sync 3 Home button + Driver Temp + Outside Temp */}
      <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          aria-label="Home screen"
          className={`sync-press flex items-center justify-center min-w-[44px] min-h-[38px] rounded-lg border ${
            activeTab === 'home'
              ? 'text-white border-transparent'
              : 'hover:opacity-90'
          }`}
          style={{
            backgroundColor: activeTab === 'home' ? 'var(--sync-accent)' : 'var(--sync-surface)',
            borderColor: activeTab === 'home' ? 'var(--sync-accent)' : 'var(--sync-border)',
            color: activeTab === 'home' ? 'var(--sync-accent-ink)' : 'var(--sync-accent)',
          }}
        >
          <Home className="w-5 h-5" strokeWidth={2.2} />
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('climate')}
          aria-label="Driver climate temperature"
          className="sync-press flex items-center gap-1 min-h-[40px] px-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 whitespace-nowrap shrink-0"
        >
          <span
            className="text-lg font-semibold tabular-nums"
            style={{ color: climate.power ? 'var(--sync-ink)' : 'var(--sync-ink-subtle)' }}
          >
            {climate.power ? formatTemp(climate.driverTempF) : 'OFF'}
          </span>
        </button>

        <div
          className="hidden sm:flex items-center gap-1 text-xs sm:text-sm whitespace-nowrap shrink-0"
          style={{ color: 'var(--sync-ink-muted)' }}
        >
          <span>Ext</span>
          <span className="font-semibold tabular-nums" style={{ color: 'var(--sync-ink)' }}>
            {formatTemp(settings.outsideTempF)}
          </span>
        </div>
      </div>

      {/* Center Zone: Iconic Sync 3 Centered Clock & Active Call Banner */}
      <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-3">
        {activeCall ? (
          <button
            type="button"
            onClick={() => setActiveTab('phone')}
            className="sync-press flex items-center gap-2 px-3 min-h-[36px] rounded-lg text-xs sm:text-sm font-semibold text-white whitespace-nowrap"
            style={{ backgroundColor: 'var(--sync-success)' }}
          >
            <PhoneCall className="w-4 h-4" />
            <span className="max-w-[130px] truncate">{activeCall.name}</span>
            <span className="tabular-nums opacity-90">{timeString}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCalmScreen(true)}
            title="Tap clock for Calm Screen"
            className="sync-press px-3.5 min-h-[40px] rounded-lg hover:bg-black/5 dark:hover:bg-white/5 flex items-center justify-center"
          >
            <span
              className="font-display text-xl font-semibold tracking-tight tabular-nums whitespace-nowrap"
              style={{ color: 'var(--sync-ink)' }}
            >
              {timeString}
            </span>
          </button>
        )}
      </div>

      {/* Right Zone: Connectivity + Volume + Day/Night + Passenger Temp */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        {connectedDevice && (
          <button
            type="button"
            onClick={() => setActiveTab('phone')}
            title={`Connected: ${connectedDevice.name}`}
            className="hidden md:flex items-center gap-1.5 min-h-[40px] px-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 whitespace-nowrap"
            style={{ color: 'var(--sync-ink-muted)' }}
          >
            <Bluetooth className="w-4 h-4" style={{ color: 'var(--sync-accent)' }} />
            <span className="text-xs font-medium max-w-[96px] truncate">{connectedDevice.name}</span>
            <Signal className="w-4 h-4 ml-0.5" />
          </button>
        )}

        {settings.wifiConnected && (
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            aria-label="Wi-Fi status"
            className="hidden sm:flex items-center justify-center min-w-[38px] min-h-[40px] rounded-lg hover:bg-black/5 dark:hover:bg-white/5"
            style={{ color: 'var(--sync-ink-muted)' }}
          >
            <Wifi className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={() => adjustVolume(0)}
          aria-label="Volume control"
          className="sync-press flex items-center gap-1 min-w-[40px] min-h-[40px] px-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 whitespace-nowrap"
          style={{ color: muted ? 'var(--sync-danger)' : 'var(--sync-ink)' }}
        >
          {muted || volume === 0 ? (
            <VolumeX className="w-4 h-4" />
          ) : (
            <Volume2 className="w-4 h-4" />
          )}
          <span className="hidden sm:inline text-xs font-semibold tabular-nums w-5 text-left">
            {muted ? '0' : volume}
          </span>
        </button>

        <button
          type="button"
          onClick={handleThemeQuickToggle}
          aria-label={isDark ? 'Switch to Day mode' : 'Switch to Night mode'}
          className="sync-press flex items-center justify-center min-w-[40px] min-h-[40px] rounded-lg hover:bg-black/5 dark:hover:bg-white/5"
          style={{ color: 'var(--sync-ink-muted)' }}
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('climate')}
          aria-label="Passenger climate temperature"
          className="sync-press flex items-center min-h-[40px] px-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 whitespace-nowrap"
        >
          <span
            className="text-lg font-semibold tabular-nums"
            style={{ color: climate.power ? 'var(--sync-ink)' : 'var(--sync-ink-subtle)' }}
          >
            {climate.power ? formatTemp(climate.passengerTempF) : 'OFF'}
          </span>
        </button>
      </div>
    </header>
  );
};
