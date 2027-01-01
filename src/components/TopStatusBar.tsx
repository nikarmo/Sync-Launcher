import React from 'react';
import {
  Moon,
  PhoneCall,
  Smartphone,
  Snowflake,
  Sun,
  WifiOff,
} from 'lucide-react';
import { phoneBatteryText } from '../lib/phoneBattery';
import { HeadlightsLamp } from './Headlights';
import { useAndroidBarOnTop } from '../hooks/useAndroidBarOnTop';
import { useLauncher, useClock, useNav } from '../context/LauncherContext';
import { cabinTempText } from '../lib/carData';
import { SpeakerIcon, soundLevelOf } from './SoundWaves';
import { SpeedLimitSign } from './SpeedLimitSign';
import { SyncTabIcon } from './SyncIcons';
import { isOverSpeedLimit } from '../services/speedLimit';
import { useWindowControls } from '../lib/windowControls';

const WifiSignalIcon: React.FC<{ level: number; className?: string }> = ({ level, className }) => {
  const clamped = Math.max(0, Math.min(4, level));
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Outer arc (level 4) */}
      <path d="M2 8.82a15 15 0 0 1 20 0" opacity={clamped >= 4 ? 1 : 0.25} />
      {/* Mid-outer arc (level 3) */}
      <path d="M5 12.859a10 10 0 0 1 14 0" opacity={clamped >= 3 ? 1 : 0.25} />
      {/* Inner arc (level 2) */}
      <path d="M8.5 16.429a5 5 0 0 1 7 0" opacity={clamped >= 2 ? 1 : 0.25} />
      {/* Base dot (level 1+) */}
      <circle cx="12" cy="20" r="1" fill="currentColor" stroke="none" opacity={clamped >= 1 ? 1 : 0.25} />
    </svg>
  );
};

const BLUETOOTH_LINE = 'M4.5 6.6 19.5 17.4';

/** Crossed out with a short line while no phone is connected */
const BluetoothIcon: React.FC<{ isConnected: boolean; className?: string }> = ({ isConnected, className }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    {!isConnected && (
      <>
        {/* Keeps the line apart from the sign under it */}
        <mask id="bluetooth-gap">
          <path d="M0 0H24V24H0Z" fill="#fff" stroke="none" />
          <path d={BLUETOOTH_LINE} stroke="#000" strokeWidth={5.4} />
        </mask>
        <path d={BLUETOOTH_LINE} />
      </>
    )}
    <path d="m7 7 10 10-5 5V2l5 5L7 17" mask={isConnected ? undefined : 'url(#bluetooth-gap)'} />
  </svg>
);

const CellSignalIcon: React.FC<{ level: number; className?: string }> = ({ level, className }) => {
  const clamped = Math.max(0, Math.min(4, level));
  return (
    <svg viewBox="0 0 20 16" fill="currentColor" className={className} aria-hidden="true">
      <rect x="1" y="11" width="3" height="4" rx="0.8" opacity={clamped >= 1 ? 1 : 0.25} />
      <rect x="6" y="8" width="3" height="7" rx="0.8" opacity={clamped >= 2 ? 1 : 0.25} />
      <rect x="11" y="5" width="3" height="10" rx="0.8" opacity={clamped >= 3 ? 1 : 0.25} />
      <rect x="16" y="2" width="3" height="13" rx="0.8" opacity={clamped >= 4 ? 1 : 0.25} />
    </svg>
  );
};

const PhoneBatteryIcon: React.FC<{ percent: number; className?: string }> = ({
  percent,
  className,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const fillWidth = Math.max(0.8, (clamped / 100) * 14);
  const fillColor =
    clamped <= 15 ? '#ef4444' : clamped <= 30 ? '#f59e0b' : 'currentColor';
  return (
    <svg viewBox="0 0 24 14" fill="none" className={className} aria-hidden="true">
      <rect
        x="1.25"
        y="1.75"
        width="18.5"
        height="10.5"
        rx="2.25"
        stroke="currentColor"
        strokeWidth="1.6"
        opacity="0.85"
      />
      <rect x="20.75" y="4.75" width="2" height="4.5" rx="0.9" fill="currentColor" opacity="0.7" />
      {clamped > 0 && (
        <rect x="3.5" y="3.9" width={fillWidth} height="6.2" rx="1.1" fill={fillColor} />
      )}
    </svg>
  );
};

const TopBarSpeedLimit: React.FC = () => {
  const { settings, t } = useLauncher();
  const { nav } = useNav();
  if (!nav.speedLimit) return null;
  return (
    <div className="flex-1 h-full flex items-center justify-center px-1 min-w-0">
      <SpeedLimitSign
        limitKmh={nav.speedLimit.limitKmh}
        units={settings.units}
        overspeed={isOverSpeedLimit(
          nav.speedMph,
          nav.speedLimit.limitKmh,
          settings.overspeedToleranceKmh
        )}
        size="xs"
        roadName={nav.speedLimit.roadName}
        titlePrefix={t.nav.speedLimit}
      />
    </div>
  );
};

export const TopStatusBar: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    isDark,
    toggleTheme,
    lang,
    t,
    settings,
    updateSettings,
    climate,
    carClimate,
    outsideTempF,
    weather,
    isAndroidApk,
    connectedDevice,
    isBluetoothOn,
    wifiStatus,
    cellularStatus,
    activeCall,
    volume,
    volumeMax,
    muted,
    toggleMute,
    formatTemp,
    formatWeatherTemp,
    setCalmScreen,
  } = useLauncher();
  const windows = useWindowControls();
  const androidBarOnTop = useAndroidBarOnTop();
  const now = useClock();
  // In the car only show cabin temperatures the car has actually reported
  const showDriverTemp =
    settings.showClimateTemps && (!isAndroidApk || carClimate?.driverTempC !== undefined || carClimate?.power === false);
  const showPassengerTemp =
    settings.showClimateTemps && (!isAndroidApk || carClimate?.passengerTempC !== undefined || carClimate?.power === false);

  /** With a SIM in the head unit the signal has its own button, for both */
  const showsSignalOfPhone = Boolean(connectedDevice && connectedDevice.signal >= 0 && !cellularStatus.hasSim);
  const phoneTitle = connectedDevice
    ? [
        connectedDevice.name,
        connectedDevice.signal >= 0 && `${t.common.signal} ${connectedDevice.signal}/4`,
        connectedDevice.battery >= 0 && `${t.common.battery} ${phoneBatteryText(connectedDevice)}`,
      ]
        .filter(Boolean)
        .join(' · ')
    : t.home.noPhoneConnected;

  const cabinTemp = (fromCarC: number | undefined, tempF: number) => {
    const isMetric = settings.units === 'metric';
    const text = !climate.power
      ? t.common.off
      : fromCarC === undefined
        ? formatTemp(tempF)
        : cabinTempText(fromCarC, isMetric, lang);
    return (
      // Always as wide as the widest number, so that nothing beside it moves
      <span className="grid justify-items-start">
        <span className="col-start-1 row-start-1 invisible" aria-hidden="true">
          {isMetric ? '28,5°' : '88°'}
        </span>
        <span className={`col-start-1 row-start-1 ${/\d/.test(text) ? '' : 'justify-self-center'}`}>{text}</span>
      </span>
    );
  };

  const timeString = now.toLocaleTimeString(lang === 'pl' ? 'pl-PL' : 'en-US', {
    hour: settings.clock24h ? '2-digit' : 'numeric',
    minute: '2-digit',
    hour12: !settings.clock24h,
  });

  const showPhoneSignal = connectedDevice !== null && settings.signalSource === 'phone';
  // Bluetooth tells how strong the phone's signal is at most, never the kind of network: the 5G is a fixed label
  const phoneSignal = connectedDevice?.signal ?? -1;
  const networkLabel = showPhoneSignal ? (phoneSignal === 0 ? '' : '5G') : cellularStatus.networkType;
  const signalLabel = showPhoneSignal
    ? `${t.common.signalOfPhone}: ${phoneSignal >= 0 ? `${phoneSignal}/4` : t.common.signalUnknown}`
    : `${t.common.signalOfRadio}: ${[cellularStatus.carrier, cellularStatus.networkType].filter(Boolean).join(' ')} ${cellularStatus.level}/4`;

  const isMy20Skin = settings.skin.startsWith('sync34-my20');
  const isPureBlackMy20 = settings.skin === 'sync34-my20-black';

  return (
    <header
      data-font={settings.topBarFont}
      className="relative z-30 flex items-center justify-between h-[var(--top-bar-h)] px-2 sm:px-3 shrink-0 border-b"
      style={{
        background: 'var(--sync-bar-bg, var(--sync-bar))',
        borderColor: 'var(--sync-border)',
      }}
    >
      {/* Left Half: Home + Driver Temp + Outside Temp + Centered Speed Limit Sign */}
      <div
        className={`flex-1 h-full flex items-center min-w-0 ${
          activeCall ? 'pr-[7rem]' : 'pr-[3rem]'
        }`}
      >
        <div className="flex items-center gap-1.5 sm:gap-3 h-full shrink-0">
          <button
            type="button"
            // A window over the whole width hides the home screen under it
            onClick={() => (windows?.wide && activeTab === 'home' ? windows.toggleWide?.() : setActiveTab('home'))}
            aria-label="Home screen"
            className={
              isMy20Skin
                ? 'sync-press relative -ml-2 sm:-ml-3 h-full w-[calc(var(--top-bar-h)*1.3)] flex items-center justify-center border-r hover:bg-black/5 dark:hover:bg-white/5'
                : `sync-press flex items-center justify-center min-w-[2.5rem] h-[clamp(34px,2.35rem,42px)] rounded-lg border ${
                    activeTab === 'home'
                      ? 'text-white border-transparent'
                      : 'hover:opacity-90'
                  }`
            }
            style={
              isMy20Skin
                ? {
                    // The line under it is enough to tell which screen is open
                    background: 'transparent',
                    borderColor: 'var(--sync-border)',
                    color: 'var(--sync-ink-muted)',
                  }
                : {
                    background:
                      activeTab === 'home'
                        ? 'var(--sync-accent-bg, var(--sync-accent))'
                        : 'var(--sync-surface)',
                    borderColor: activeTab === 'home' ? 'var(--sync-accent)' : 'var(--sync-border)',
                    color: activeTab === 'home' ? 'var(--sync-accent-ink)' : 'var(--sync-accent)',
                  }
            }
          >
            <SyncTabIcon
              name="home"
              iconStyle={settings.iconStyle}
              className={isMy20Skin ? 'w-[calc(var(--top-bar-h)*0.52)] h-[calc(var(--top-bar-h)*0.52)]' : 'w-[1.375rem] h-[1.375rem]'}
              active={activeTab === 'home'}
            />
            {isMy20Skin && activeTab === 'home' && (
              <span
                aria-hidden="true"
                className="sync-home-line pointer-events-none absolute bottom-0 left-0 right-0 h-[3px]"
                style={{
                  background: isDark
                    ? 'var(--sync-dock-glow, #52bfff)'
                    : 'var(--sync-accent)',
                  boxShadow: isDark
                    ? isPureBlackMy20
                      ? '0 -2px 10px rgba(255, 255, 255, 0.42)'
                      : '0 -2px 10px rgba(72, 184, 255, 0.72)'
                    : 'none',
                }}
              />
            )}
          </button>

          {showDriverTemp && (
            <button
              type="button"
              onClick={() => setActiveTab('climate')}
              aria-label="Driver climate temperature"
              className="sync-press flex items-center gap-1 h-full px-1.5 sm:px-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 whitespace-nowrap shrink-0"
            >
              <span
                className="sync-cabin-temp text-[clamp(1rem,1.2rem,1.3rem)] font-semibold tabular-nums"
                style={{ color: climate.power ? 'var(--sync-ink-muted)' : 'var(--sync-ink-subtle)' }}
              >
                {cabinTemp(carClimate?.driverTempC, climate.driverTempF)}
              </span>
            </button>
          )}

          {(() => {
            const outsideC = ((outsideTempF - 32) * 5) / 9;
            const feelsLikeF = settings.topBarFeelsLike ? weather?.current.feelsLikeF : undefined;
            const isIce = outsideC <= 0.4;
            const isFrost = outsideC <= 3.4;
            const frostColor = isIce ? 'var(--sync-danger)' : '#f59e0b';
            const frostTitle = isIce
              ? t.common.iceWarning
              : isFrost
                ? t.common.frostWarning
                : t.home.weather;
            return (
              <button
                type="button"
                onClick={() => updateSettings({ topBarFeelsLike: !settings.topBarFeelsLike })}
                title={frostTitle}
                className="sync-press hidden sm:flex items-center gap-1.5 min-h-[2.5rem] px-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 text-sm sm:text-[0.9375rem] whitespace-nowrap shrink-0"
                style={{ color: 'var(--sync-ink-muted)' }}
              >
                {isFrost && (
                  <Snowflake
                    className="w-[1.125rem] h-[1.125rem] shrink-0"
                    style={{ color: frostColor }}
                    aria-label={frostTitle}
                  />
                )}
                {/* Both names and both numbers take the same place, so that nothing moves with a change */}
                <span className="grid justify-items-end">
                  {[t.common.extTemp, t.common.feelsTemp].map((name, i) => (
                    <span
                      key={name}
                      className={`col-start-1 row-start-1 ${(feelsLikeF !== undefined) === (i === 1) ? '' : 'invisible'}`}
                    >
                      {name}
                    </span>
                  ))}
                </span>
                <span
                  className="grid justify-items-start text-base font-bold tabular-nums"
                  style={{ color: isIce ? 'var(--sync-danger)' : 'var(--sync-ink-muted)' }}
                >
                  {[outsideTempF, weather?.current.feelsLikeF ?? outsideTempF].map((tempF, i) => (
                    <span
                      key={i}
                      className={`col-start-1 row-start-1 ${(feelsLikeF !== undefined) === (i === 1) ? '' : 'invisible'}`}
                    >
                      {formatWeatherTemp(tempF)}
                    </span>
                  ))}
                </span>
              </button>
            );
          })()}
        </div>

        <HeadlightsLamp />

        {/* Mathematically centered in the gap between Outside Temp and Centered Clock */}
        {settings.speedLimitMode === 'topbar' && <TopBarSpeedLimit />}
      </div>

      {/* Center Zone: Iconic Sync 3 Centered Clock & Active Call Banner */}
      <div className="absolute left-1/2 -translate-x-1/2 h-full flex items-center gap-3">
        {activeCall ? (
          <button
            type="button"
            onClick={() => setActiveTab('phone')}
            className="sync-press flex items-center gap-2 px-3.5 min-h-[2.375rem] rounded-lg text-sm font-semibold text-white whitespace-nowrap"
            style={{ backgroundColor: 'var(--sync-success)' }}
          >
            <PhoneCall className="w-[1.125rem] h-[1.125rem]" />
            <span className="max-w-[8.75rem] truncate">{activeCall.name}</span>
            <span className="tabular-nums opacity-90">{timeString}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCalmScreen(true)}
            title={t.common.tapClockCalm}
            className="sync-press px-3 h-full rounded-lg hover:bg-black/5 dark:hover:bg-white/5 flex items-center justify-center"
          >
            <span
              className="font-display leading-none text-[length:calc(var(--top-bar-h)*0.46)] font-semibold tracking-tight tabular-nums whitespace-nowrap"
              // Slightly stronger than the icons beside it
              style={{ color: 'color-mix(in srgb, var(--sync-ink) 67%, var(--sync-ink-muted))' }}
            >
              {timeString}
            </span>
          </button>
        )}
      </div>

      {/* Right Half: Real Bluetooth Name/Battery + Real Wi-Fi Signal + Volume + Day/Night + Passenger Temp */}
      <div
        className={`@container flex-1 h-full flex items-center justify-end gap-1 sm:gap-1.5 min-w-0 ${
          activeCall ? 'pl-[7rem]' : 'pl-[3rem]'
        } ${androidBarOnTop ? 'invisible' : ''}`}
      >
        {connectedDevice && (
          <button
            type="button"
            onClick={() => setActiveTab('phone')}
            title={phoneTitle}
            className={`${
              activeCall
                ? 'hidden @min-[32rem]:flex'
                : connectedDevice.battery >= 0 || showsSignalOfPhone
                  ? 'flex'
                  : 'hidden @min-[26rem]:flex'
            } items-center gap-1.5 min-h-[2.5rem] px-0.5 shrink-0 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 whitespace-nowrap`}
            style={{ color: 'var(--sync-ink-muted)' }}
          >
            <span className="hidden @min-[26rem]:inline text-[0.8125rem] font-medium max-w-[5.75rem] truncate">
              {connectedDevice.name}
            </span>
            {showsSignalOfPhone && (
              <CellSignalIcon level={connectedDevice.signal} className="w-[1.0625rem] h-3.5 shrink-0" />
            )}
            {connectedDevice.battery >= 0 && (
              <span className="inline-flex items-center gap-1 text-[0.75rem] font-semibold tabular-nums">
                <PhoneBatteryIcon percent={connectedDevice.battery} className="w-5 h-3 shrink-0" />
                {!connectedDevice.batteryIsCoarse && <span>{connectedDevice.battery}%</span>}
              </span>
            )}
          </button>
        )}

        {cellularStatus.hasSim && (
          <button
            type="button"
            onClick={() => {
              if (connectedDevice) updateSettings({ signalSource: showPhoneSignal ? 'radio' : 'phone' });
              else setActiveTab('settings');
            }}
            title={signalLabel}
            aria-label={signalLabel}
            className="sync-press flex items-center justify-center gap-1 min-w-[2.625rem] min-h-[2.5rem] px-0.5 shrink-0 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 whitespace-nowrap"
            style={{ color: 'var(--sync-ink-muted)' }}
          >
            {showPhoneSignal && <Smartphone className="hidden @min-[26rem]:block w-[1.125rem] h-3.5 shrink-0" />}
            {networkLabel && (
              <span className="min-w-4 text-center text-[0.6875rem] font-bold leading-none">{networkLabel}</span>
            )}
            {(!showPhoneSignal || phoneSignal >= 0) && (
              <CellSignalIcon
                level={showPhoneSignal ? phoneSignal : cellularStatus.level}
                className="w-[1.125rem] h-4 shrink-0"
              />
            )}
          </button>
        )}

        {/* Right of all that comes and goes with the phone, so that it stays in place */}
        {(connectedDevice || isBluetoothOn) && (
          <button
            type="button"
            onClick={() => setActiveTab('phone')}
            title={phoneTitle}
            aria-label={phoneTitle}
            className="flex items-center justify-center min-w-[1.75rem] min-h-[2.5rem] shrink-0 rounded-lg hover:bg-black/5 dark:hover:bg-white/5"
            style={{ color: 'var(--sync-ink-muted)' }}
          >
            <BluetoothIcon isConnected={Boolean(connectedDevice)} className="w-[1.0625rem] h-[1.0625rem]" />
          </button>
        )}

        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          title={
            wifiStatus.connected
              ? `${wifiStatus.ssid || 'Wi-Fi'} · ${t.common.signal} ${wifiStatus.level}/4`
              : t.common.wifiDisconnected
          }
          aria-label={wifiStatus.connected ? `Wi-Fi signal ${wifiStatus.level} of 4` : 'Wi-Fi disconnected'}
          className="flex items-center justify-center min-w-[2.125rem] min-h-[2.5rem] shrink-0 rounded-lg hover:bg-black/5 dark:hover:bg-white/5"
          style={{ color: wifiStatus.connected ? 'var(--sync-ink-muted)' : 'var(--sync-ink-subtle)' }}
        >
          {wifiStatus.connected ? (
            <WifiSignalIcon level={wifiStatus.level} className="w-[1.125rem] h-[1.125rem]" />
          ) : (
            <WifiOff className="w-[1.125rem] h-[1.125rem] opacity-55" />
          )}
        </button>

        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? t.overlays.unmute : t.overlays.mute}
          title={muted ? t.overlays.unmute : t.overlays.mute}
          className="sync-press flex items-center justify-center sm:justify-start gap-1 min-w-[2.625rem] sm:w-[2.9rem] sm:pl-0.5 shrink-0 min-h-[2.5rem] rounded-lg hover:bg-black/5 dark:hover:bg-white/5 whitespace-nowrap"
          style={{ color: 'var(--sync-ink-muted)' }}
        >
          <SpeakerIcon level={soundLevelOf(volume, volumeMax, muted)} className="w-[1.34rem] h-[1.34rem] shrink-0" />
          {/* The cross says it all; the speaker and all beside it stay where they are */}
          {!muted && volume > 0 && (
            <span className="hidden sm:inline text-sm font-semibold tabular-nums min-w-[1.05rem] text-left">
              {volume}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to Day mode' : 'Switch to Night mode'}
          className="sync-press flex items-center justify-center min-w-[2.25rem] min-h-[2.5rem] shrink-0 rounded-lg hover:bg-black/5 dark:hover:bg-white/5"
          style={{ color: 'var(--sync-ink-muted)' }}
        >
          {isDark ? <Sun className="w-[1.125rem] h-[1.125rem]" /> : <Moon className="w-[1.125rem] h-[1.125rem]" />}
        </button>

        {showPassengerTemp && (
          <button
            type="button"
            onClick={() => setActiveTab('climate')}
            aria-label="Passenger climate temperature"
            className="sync-press flex items-center h-full px-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 whitespace-nowrap"
          >
            <span
              className="sync-cabin-temp text-[clamp(1rem,1.2rem,1.3rem)] font-semibold tabular-nums"
              style={{ color: climate.power ? 'var(--sync-ink-muted)' : 'var(--sync-ink-subtle)' }}
            >
              {cabinTemp(carClimate?.passengerTempC, climate.passengerTempF)}
            </span>
          </button>
        )}
      </div>
    </header>
  );
};
