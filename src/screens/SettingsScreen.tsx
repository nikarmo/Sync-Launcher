import React, { useState } from 'react';
import {
  ArrowLeft,
  Bluetooth,
  Camera,
  Clock,
  Moon,
  Palette,
  RotateCcw,
  Sliders,
  Sun,
  Volume2,
  Wifi,
} from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { BootLogo, SkinVariant, ThemeMode } from '../types/launcher';

type SettingsSection =
  | null
  | 'display'
  | 'appearance'
  | 'clock'
  | 'audio'
  | 'connectivity'
  | 'vehicle';

export const SettingsScreen: React.FC = () => {
  const {
    settings,
    updateSettings,
    resetAllDefaults,
    setCalmScreen,
    setReverseCamOpen,
    setActiveTab,
    devices,
    connectDevice,
    sound,
    updateSound,
  } = useLauncher();

  const [section, setSection] = useState<SettingsSection>(null);
  const [confirmReset, setConfirmReset] = useState<boolean>(false);

  const tiles: Array<{
    id: Exclude<SettingsSection, null>;
    title: string;
    subtitle: string;
    Icon: React.FC<{ className?: string }>;
  }> = [
    {
      id: 'display',
      title: 'Display',
      subtitle: `${settings.themeMode === 'auto' ? 'Auto' : settings.themeMode === 'night' ? 'Night' : 'Day'} · ${settings.brightness}%`,
      Icon: Sun,
    },
    {
      id: 'appearance',
      title: 'Sync Theme',
      subtitle:
        settings.skin === 'sync34'
          ? 'Sync 3.4 Blue'
          : settings.skin === 'performance'
            ? 'Performance Red'
            : 'Warm Bronze',
      Icon: Palette,
    },
    {
      id: 'clock',
      title: 'Clock & Units',
      subtitle: `${settings.clock24h ? '24-Hour' : '12-Hour'} · ${settings.units === 'metric' ? 'km/h & °C' : 'mph & °F'}`,
      Icon: Clock,
    },
    {
      id: 'audio',
      title: 'Sound & Touch',
      subtitle: `Speed Comp ${sound.speedComp} · Beep ${settings.touchBeep ? 'On' : 'Off'}`,
      Icon: Volume2,
    },
    {
      id: 'connectivity',
      title: 'Bluetooth & Wi-Fi',
      subtitle: settings.wifiConnected ? settings.wifiSsid : 'Wi-Fi Off',
      Icon: Wifi,
    },
    {
      id: 'vehicle',
      title: 'Head Unit & Camera',
      subtitle: 'Rear Cam, SWC & Reset',
      Icon: Camera,
    },
  ];

  if (!section) {
    return (
      <div className="h-full w-full p-2.5 sm:p-3 overflow-y-auto">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-3 h-full">
          {tiles.map(({ id, title, subtitle, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSection(id)}
              className="sync-panel sync-press rounded-xl p-3.5 sm:p-4 flex flex-col items-center justify-center gap-2.5 text-center min-h-[128px]"
            >
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center text-white"
                style={{ backgroundColor: 'var(--sync-accent)' }}
              >
                <Icon className="w-6 h-6" />
              </div>
              <div>
                <div
                  className="font-display text-sm sm:text-base font-bold"
                  style={{ color: 'var(--sync-ink)' }}
                >
                  {title}
                </div>
                <div
                  className="text-xs font-medium mt-0.5 capitalize"
                  style={{ color: 'var(--sync-ink-muted)' }}
                >
                  {subtitle}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full p-3 sm:p-4 flex flex-col gap-3 overflow-hidden">
      <div className="flex items-center justify-between gap-3 shrink-0">
        <button
          type="button"
          onClick={() => {
            setSection(null);
            setConfirmReset(false);
          }}
          className="sync-press flex items-center gap-2 px-4 min-h-[44px] rounded-xl border text-sm font-semibold"
          style={{
            backgroundColor: 'var(--sync-surface)',
            borderColor: 'var(--sync-border)',
            color: 'var(--sync-ink)',
          }}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Settings</span>
        </button>
        <h2 className="font-display text-lg font-bold capitalize" style={{ color: 'var(--sync-ink)' }}>
          {tiles.find((t) => t.id === section)?.title}
        </h2>
        <div className="w-24 hidden sm:block" />
      </div>

      <section className="sync-panel flex-1 rounded-xl p-4 sm:p-6 overflow-y-auto">
        {section === 'display' && (
          <div className="max-w-2xl mx-auto flex flex-col gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  Display Mode
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  Choose Ford Sync 3 Day, Night, or Auto headlight schedule
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['day', 'night', 'auto'] as ThemeMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => updateSettings({ themeMode: mode })}
                    className="sync-press px-4 min-h-[44px] rounded-lg border text-sm font-semibold capitalize"
                    style={{
                      backgroundColor:
                        settings.themeMode === mode
                          ? 'var(--sync-accent)'
                          : 'var(--sync-surface-subtle)',
                      borderColor:
                        settings.themeMode === mode ? 'var(--sync-accent)' : 'var(--sync-border)',
                      color: settings.themeMode === mode ? '#ffffff' : 'var(--sync-ink)',
                    }}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  Backlight Brightness
                </span>
                <span className="font-mono-tabular text-sm font-bold" style={{ color: 'var(--sync-accent)' }}>
                  {settings.brightness}%
                </span>
              </div>
              <input
                type="range"
                min={35}
                max={100}
                value={settings.brightness}
                onChange={(e) => updateSettings({ brightness: Number(e.target.value) })}
                className="w-full accent-[#105dab]"
              />
            </div>

            <div
              className="flex items-center justify-between pt-3 border-t"
              style={{ borderColor: 'var(--sync-border)' }}
            >
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  7&quot; Head Unit Frame Preview (1024×600)
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  Lock display preview to exact 1024×600 on desktop monitors (keep off on head unit)
                </div>
              </div>
              <button
                type="button"
                onClick={() => updateSettings({ preview1024x600: !settings.preview1024x600 })}
                className="sync-press px-4 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap"
                style={{
                  backgroundColor: settings.preview1024x600
                    ? 'var(--sync-accent)'
                    : 'var(--sync-surface-subtle)',
                  borderColor: settings.preview1024x600
                    ? 'var(--sync-accent)'
                    : 'var(--sync-border)',
                  color: settings.preview1024x600 ? '#ffffff' : 'var(--sync-ink)',
                }}
              >
                {settings.preview1024x600 ? '1024×600 Box' : 'Full Screen'}
              </button>
            </div>

            <div
              className="flex items-center justify-between pt-3 border-t"
              style={{ borderColor: 'var(--sync-border)' }}
            >
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  Calm Screen
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  Minimal dark night-driving clock overlay
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCalmScreen(true)}
                className="sync-press flex items-center gap-2 px-4 min-h-[44px] rounded-lg text-sm font-semibold text-white whitespace-nowrap"
                style={{ backgroundColor: 'var(--sync-accent)' }}
              >
                <Moon className="w-4 h-4" />
                <span>Activate Calm Screen</span>
              </button>
            </div>
          </div>
        )}

        {section === 'appearance' && (
          <div className="max-w-2xl mx-auto flex flex-col gap-6">
            <div>
              <div className="text-base font-bold mb-2.5" style={{ color: 'var(--sync-ink)' }}>
                OEM Color Skin
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    { id: 'sync34', label: 'Sync 3.4 Blue', desc: 'Classic Ford Royal Cobalt', swatch: '#105dab' },
                    { id: 'performance', label: 'ST Performance', desc: 'Carbon Slate & Track Red', swatch: '#c8252b' },
                    { id: 'lincoln', label: 'Lincoln Bronze', desc: 'Warm Espresso & Copper', swatch: '#8e6132' },
                  ] as Array<{ id: SkinVariant; label: string; desc: string; swatch: string }>
                ).map((sk) => {
                  const active = settings.skin === sk.id;
                  return (
                    <button
                      key={sk.id}
                      type="button"
                      onClick={() => updateSettings({ skin: sk.id })}
                      className="sync-press p-4 rounded-xl border text-left flex flex-col gap-2"
                      style={{
                        backgroundColor: active
                          ? 'var(--sync-accent-soft)'
                          : 'var(--sync-surface-subtle)',
                        borderColor: active ? 'var(--sync-accent)' : 'var(--sync-border)',
                      }}
                    >
                      <span className="w-8 h-8 rounded-lg" style={{ backgroundColor: sk.swatch }} />
                      <div className="font-display text-sm font-bold" style={{ color: 'var(--sync-ink)' }}>
                        {sk.label}
                      </div>
                      <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                        {sk.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-base font-bold mb-2.5" style={{ color: 'var(--sync-ink)' }}>
                Head Unit Boot Splash Logo
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {(['oval', 'st', 'raptor', 'mustang', 'bronco', 'minimal'] as BootLogo[]).map(
                  (logo) => (
                    <button
                      key={logo}
                      type="button"
                      onClick={() => updateSettings({ bootLogo: logo })}
                      className="sync-press min-h-[46px] rounded-lg border text-xs font-bold uppercase"
                      style={{
                        backgroundColor:
                          settings.bootLogo === logo
                            ? 'var(--sync-accent)'
                            : 'var(--sync-surface-subtle)',
                        borderColor:
                          settings.bootLogo === logo ? 'var(--sync-accent)' : 'var(--sync-border)',
                        color: settings.bootLogo === logo ? '#ffffff' : 'var(--sync-ink)',
                      }}
                    >
                      {logo}
                    </button>
                  )
                )}
              </div>
            </div>
          </div>
        )}

        {section === 'clock' && (
          <div className="max-w-2xl mx-auto flex flex-col gap-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  Clock Format
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  Synced automatically with Android Head Unit GPS clock
                </div>
              </div>
              <div className="flex gap-1.5">
                {[false, true].map((is24) => (
                  <button
                    key={String(is24)}
                    type="button"
                    onClick={() => updateSettings({ clock24h: is24 })}
                    className="sync-press px-4 min-h-[44px] rounded-lg border text-sm font-semibold"
                    style={{
                      backgroundColor:
                        settings.clock24h === is24
                          ? 'var(--sync-accent)'
                          : 'var(--sync-surface-subtle)',
                      borderColor:
                        settings.clock24h === is24 ? 'var(--sync-accent)' : 'var(--sync-border)',
                      color: settings.clock24h === is24 ? '#ffffff' : 'var(--sync-ink)',
                    }}
                  >
                    {is24 ? '24-Hour' : '12-Hour'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  Measurement Units
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  Applies to Navigation speed, distance, OBD2, and Climate temperatures
                </div>
              </div>
              <div className="flex gap-1.5">
                {(
                  [
                    { id: 'imperial', label: 'Imperial (mph / °F)' },
                    { id: 'metric', label: 'Metric (km/h / °C)' },
                  ] as const
                ).map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => updateSettings({ units: id })}
                    className="sync-press px-4 min-h-[44px] rounded-lg border text-xs sm:text-sm font-semibold whitespace-nowrap"
                    style={{
                      backgroundColor:
                        settings.units === id ? 'var(--sync-accent)' : 'var(--sync-surface-subtle)',
                      borderColor:
                        settings.units === id ? 'var(--sync-accent)' : 'var(--sync-border)',
                      color: settings.units === id ? '#ffffff' : 'var(--sync-ink)',
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {section === 'audio' && (
          <div className="max-w-2xl mx-auto flex flex-col gap-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  Touchscreen Feedback Tone
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  Subtle Sync 3 chime when tapping buttons
                </div>
              </div>
              <button
                type="button"
                onClick={() => updateSettings({ touchBeep: !settings.touchBeep })}
                className="sync-press px-5 min-h-[44px] rounded-lg border text-sm font-semibold"
                style={{
                  backgroundColor: settings.touchBeep
                    ? 'var(--sync-accent)'
                    : 'var(--sync-surface-subtle)',
                  borderColor: settings.touchBeep ? 'var(--sync-accent)' : 'var(--sync-border)',
                  color: settings.touchBeep ? '#ffffff' : 'var(--sync-ink)',
                }}
              >
                {settings.touchBeep ? 'Enabled' : 'Disabled'}
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  Speed Compensated Volume
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  Automatically raises audio level at highway speed
                </div>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {(['off', 'low', 'medium', 'high'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => updateSound({ speedComp: lvl })}
                    className="sync-press px-3 min-h-[44px] rounded-lg border text-xs font-semibold capitalize"
                    style={{
                      backgroundColor:
                        sound.speedComp === lvl
                          ? 'var(--sync-accent)'
                          : 'var(--sync-surface-subtle)',
                      borderColor:
                        sound.speedComp === lvl ? 'var(--sync-accent)' : 'var(--sync-border)',
                      color: sound.speedComp === lvl ? '#ffffff' : 'var(--sync-ink)',
                    }}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('audio')}
              className="sync-press self-start flex items-center gap-2 px-4 min-h-[44px] rounded-lg text-sm font-semibold text-white"
              style={{ backgroundColor: 'var(--sync-accent)' }}
            >
              <Sliders className="w-4 h-4" />
              <span>Open Audio Tone &amp; Balance</span>
            </button>
          </div>
        )}

        {section === 'connectivity' && (
          <div className="max-w-2xl mx-auto flex flex-col gap-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  In-Vehicle Wi-Fi Hotspot
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  {settings.wifiConnected ? `Connected to ${settings.wifiSsid}` : 'Disconnected'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => updateSettings({ wifiConnected: !settings.wifiConnected })}
                className="sync-press px-5 min-h-[44px] rounded-lg border text-sm font-semibold"
                style={{
                  backgroundColor: settings.wifiConnected
                    ? 'var(--sync-accent)'
                    : 'var(--sync-surface-subtle)',
                  borderColor: settings.wifiConnected ? 'var(--sync-accent)' : 'var(--sync-border)',
                  color: settings.wifiConnected ? '#ffffff' : 'var(--sync-ink)',
                }}
              >
                {settings.wifiConnected ? 'Wi-Fi On' : 'Wi-Fi Off'}
              </button>
            </div>

            <div className="flex flex-col gap-2">
              <div className="text-sm font-bold flex items-center gap-2" style={{ color: 'var(--sync-ink)' }}>
                <Bluetooth className="w-4 h-4" style={{ color: 'var(--sync-accent)' }} />
                <span>Bluetooth Devices</span>
              </div>
              {devices.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between p-3.5 rounded-xl border"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: d.connected ? 'var(--sync-accent)' : 'var(--sync-border)',
                  }}
                >
                  <div>
                    <div className="text-sm font-bold" style={{ color: 'var(--sync-ink)' }}>
                      {d.name}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                      {d.connected ? 'Connected' : 'Paired'} · Battery {d.battery}%
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => connectDevice(d.id)}
                    className="sync-press px-4 min-h-[42px] rounded-lg text-xs font-semibold text-white"
                    style={{
                      backgroundColor: d.connected ? 'var(--sync-danger)' : 'var(--sync-accent)',
                    }}
                  >
                    {d.connected ? 'Disconnect' : 'Connect'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'vehicle' && (
          <div className="max-w-2xl mx-auto flex flex-col gap-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  Native Android Dialer Handoff
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  Send dialed numbers via tel: URI to Android&apos;s built-in phone dialer
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateSettings({ nativeDialerHandoff: !settings.nativeDialerHandoff })
                }
                className="sync-press px-5 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap"
                style={{
                  backgroundColor: settings.nativeDialerHandoff
                    ? 'var(--sync-accent)'
                    : 'var(--sync-surface-subtle)',
                  borderColor: settings.nativeDialerHandoff
                    ? 'var(--sync-accent)'
                    : 'var(--sync-border)',
                  color: settings.nativeDialerHandoff ? '#ffffff' : 'var(--sync-ink)',
                }}
              >
                {settings.nativeDialerHandoff ? 'Enabled' : 'Disabled'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  Reverse Camera Feed
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  Preview backup camera input with dynamic steering guide lines
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReverseCamOpen(true)}
                className="sync-press flex items-center gap-2 px-4 min-h-[44px] rounded-lg text-sm font-semibold text-white"
                style={{ backgroundColor: 'var(--sync-accent)' }}
              >
                <Camera className="w-4 h-4" />
                <span>Test Rear Camera</span>
              </button>
            </div>

            <div
              className="p-4 rounded-xl border flex flex-col gap-2"
              style={{
                backgroundColor: 'var(--sync-surface-subtle)',
                borderColor: 'var(--sync-border)',
              }}
            >
              <div className="text-sm font-bold" style={{ color: 'var(--sync-ink)' }}>
                CAN-Bus &amp; Steering Wheel Key Bindings
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                <span>Ctrl / Alt + Up: Volume Up</span>
                <span>Ctrl / Alt + Down: Volume Down</span>
                <span>Tap Top Clock: Calm Screen</span>
                <span>CAN Protocol: Ford MS-CAN Sync 3</span>
              </div>
            </div>

            <div
              className="flex items-center justify-between pt-4 border-t"
              style={{ borderColor: 'var(--sync-border)' }}
            >
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  Master Reset Launcher
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  Restore default presets, theme, climate, and Android shortcuts
                </div>
              </div>
              {confirmReset ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="sync-press px-3.5 min-h-[44px] rounded-lg border text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--sync-surface-subtle)',
                      borderColor: 'var(--sync-border)',
                      color: 'var(--sync-ink)',
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetAllDefaults();
                      setConfirmReset(false);
                    }}
                    className="sync-press px-4 min-h-[44px] rounded-lg text-xs font-semibold text-white"
                    style={{ backgroundColor: 'var(--sync-danger)' }}
                  >
                    Confirm Reset
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="sync-press flex items-center gap-2 px-4 min-h-[44px] rounded-lg border text-sm font-semibold"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-danger)',
                    color: 'var(--sync-danger)',
                  }}
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset Defaults</span>
                </button>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
