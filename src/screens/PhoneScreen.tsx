import React, { useMemo, useState } from 'react';
import {
  Bluetooth,
  Clock,
  Delete,
  ExternalLink,
  Grid3X3,
  Mic,
  MicOff,
  Pause,
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneMissed,
  PhoneOff,
  PhoneOutgoing,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Star,
  Users,
  Volume2,
} from 'lucide-react';
import { phoneBatteryText } from '../lib/phoneBattery';
import { useLauncher } from '../context/LauncherContext';
import { CallTimer } from '../components/CallTimer';

type PhoneTab = 'keypad' | 'recents' | 'contacts' | 'favorites' | 'devices';

const DIAL_KEYS: Array<{ digit: string; letters: string }> = [
  { digit: '1', letters: '' },
  { digit: '2', letters: 'ABC' },
  { digit: '3', letters: 'DEF' },
  { digit: '4', letters: 'GHI' },
  { digit: '5', letters: 'JKL' },
  { digit: '6', letters: 'MNO' },
  { digit: '7', letters: 'PQRS' },
  { digit: '8', letters: 'TUV' },
  { digit: '9', letters: 'WXYZ' },
  { digit: '*', letters: '' },
  { digit: '0', letters: '+' },
  { digit: '#', letters: '' },
];

const AccessPrompt: React.FC<{ text: string; action: string; onAllow: () => void }> = ({
  text,
  action,
  onAllow,
}) => (
  <div
    className="flex-1 flex flex-col items-center justify-center gap-4 low:gap-2 p-6 low:p-3 low:[&>svg]:hidden rounded-xl border text-center"
    style={{ backgroundColor: 'var(--sync-surface-subtle)', borderColor: 'var(--sync-border)' }}
  >
    <ShieldCheck className="w-9 h-9" style={{ color: 'var(--sync-accent)' }} />
    <div className="text-sm sm:text-base font-semibold max-w-md" style={{ color: 'var(--sync-ink)' }}>
      {text}
    </div>
    <button
      type="button"
      onClick={onAllow}
      className="sync-press px-6 min-h-[52px] rounded-lg text-base font-semibold text-white"
      style={{ backgroundColor: 'var(--sync-accent)' }}
    >
      {action}
    </button>
  </div>
);

export const PhoneScreen: React.FC = () => {
  const {
    isAndroidApk,
    phonePermissions,
    syncNativePhoneData,
    requestAndroidPhonePermissions,
    openAndroidBluetoothSettings,
    openAndroidPhoneApp,
    devices,
    connectedDevice,
    connectDevice,
    contacts,
    toggleFavoriteContact,
    recents,
    activeCall,
    startCall,
    endCall,
    toggleCallFlag,
    transferCallToPhoneSpeaker,
    settings,
    updateSettings,
    playClickTone,
    t,
  } = useLauncher();

  const [subTab, setSubTab] = useState<PhoneTab>('keypad');
  const [dialBuffer, setDialBuffer] = useState<string>('');
  const [contactSearch, setContactSearch] = useState<string>('');
  const [switchSentToast, setSwitchSentToast] = useState<boolean>(false);

  const handleManualSpeakerSwitch = () => {
    transferCallToPhoneSpeaker();
    setSwitchSentToast(true);
    window.setTimeout(() => setSwitchSentToast(false), 2000);
  };

  const filteredContacts = useMemo(() => {
    const base = subTab === 'favorites' ? contacts.filter((c) => c.favorite) : contacts;
    const q = contactSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (c) => c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q)
    );
  }, [contacts, subTab, contactSearch]);

  const tabs: Array<{ id: PhoneTab; label: string; Icon: React.FC<{ className?: string }> }> = [
    { id: 'keypad', label: t.phone.keypad, Icon: Grid3X3 },
    { id: 'recents', label: t.phone.recents, Icon: Clock },
    { id: 'contacts', label: t.phone.contacts, Icon: Users },
    { id: 'favorites', label: t.phone.favorites, Icon: Star },
    { id: 'devices', label: t.phone.devices, Icon: Bluetooth },
  ];

  return (
    <div className="h-full w-full p-1.5 flex flex-col sm:flex-row gap-1.5 overflow-hidden">
      {/* Left Rail */}
      <aside className="sync-panel sync-my20-list sm:w-[clamp(9.75rem,15.5vw,10.25rem)] shrink-0 rounded-xl p-1.5 flex sm:flex-col gap-1.5 overflow-x-auto sm:overflow-y-auto">
        {tabs.map(({ id, label, Icon }) => {
          const active = subTab === id && !activeCall;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className="sync-press flex items-center justify-center sm:justify-start gap-2 px-2.5 min-h-[clamp(38px,2.45rem,46px)] rounded-lg border text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 min-w-0"
              style={{
                backgroundColor: active ? 'var(--sync-accent)' : 'var(--sync-surface-subtle)',
                borderColor: active ? 'var(--sync-accent)' : 'var(--sync-border)',
                color: active ? 'var(--sync-on-color)' : 'var(--sync-ink)',
              }}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}

        {/* Quick 1-tap Auto-Speaker Toggle (BT Mic -> Phone Speaker) */}
        <button
          type="button"
          onClick={() =>
            updateSettings({ autoSwitchCallToSpeaker: !settings.autoSwitchCallToSpeaker })
          }
          title={t.phone.autoSpeakerDesc}
          className="sync-press flex items-center justify-center sm:justify-between low:hidden gap-1.5 px-2.5 min-h-[clamp(38px,2.45rem,46px)] rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 sm:mt-1 min-w-0"
          style={{
            backgroundColor: settings.autoSwitchCallToSpeaker
              ? 'var(--sync-accent)'
              : 'var(--sync-surface-subtle)',
            borderColor: settings.autoSwitchCallToSpeaker
              ? 'var(--sync-accent)'
              : 'var(--sync-border)',
            color: settings.autoSwitchCallToSpeaker ? 'var(--sync-on-color)' : 'var(--sync-ink)',
          }}
        >
          <Volume2 className="w-4 h-4 shrink-0" />
          <span className="flex-1 min-w-0 text-left leading-tight py-1">
            <span className="block truncate">{t.phone.autoSpeakerShort}</span>
            <span className="block opacity-90">
              {settings.autoSwitchCallToSpeaker ? t.common.on : t.common.off}
            </span>
          </span>
        </button>

        {connectedDevice && (
          <div
            className="hidden sm:flex short:hidden flex-col mt-auto pt-2 px-2 border-t text-xs"
            style={{ borderColor: 'var(--sync-border)', color: 'var(--sync-ink-muted)' }}
          >
            <span className="font-semibold truncate" style={{ color: 'var(--sync-ink)' }}>
              {connectedDevice.name}
            </span>
            {(connectedDevice.battery >= 0 || connectedDevice.signal >= 0) && (
              <span className="tabular-nums mt-0.5">
                {[
                  connectedDevice.signal >= 0
                    ? `${t.common.signal} ${connectedDevice.signal}/4`
                    : null,
                  connectedDevice.battery >= 0
                    ? `${t.common.battery} ${phoneBatteryText(connectedDevice)}`
                    : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            )}
          </div>
        )}
      </aside>

      {/* Main Panel */}
      <section className="sync-panel flex-1 rounded-xl p-3 sm:p-4 low:p-3 flex flex-col min-w-0 min-h-0 overflow-y-auto overscroll-contain touch-pan-y">
        {activeCall ? (
          /* ACTIVE IN-CALL CONSOLE */
          <div className="min-h-full flex flex-col items-center justify-between py-2 low:py-0 gap-4 low:gap-2">
            <div className="flex flex-col items-center text-center gap-1.5">
              <div
                className="short:hidden w-16 h-16 rounded-full flex items-center justify-center font-display text-xl font-bold text-white"
                style={{ backgroundColor: 'var(--sync-accent)' }}
              >
                {activeCall.name
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold" style={{ color: 'var(--sync-ink)' }}>
                {activeCall.name}
              </h2>
              <div className="text-sm" style={{ color: 'var(--sync-ink-muted)' }}>
                {activeCall.phone} ·{' '}
                <span
                  className="font-mono-tabular font-semibold"
                  style={{ color: activeCall.onHold ? 'var(--sync-heat)' : 'var(--sync-success)' }}
                >
                  {activeCall.onHold ? t.phone.onHold : <CallTimer startedAt={activeCall.startedAt} />}
                </span>
              </div>
            </div>

            <div className={`grid gap-3 w-full max-w-md ${isAndroidApk ? 'grid-cols-1' : 'grid-cols-3'}`}>
              {/* The launcher cannot mute or hold a real call, so in the car these stay hidden */}
              {!isAndroidApk && (
                <>
                  <button
                    type="button"
                    onClick={() => toggleCallFlag('muted')}
                    className="sync-press flex flex-col items-center justify-center gap-1.5 min-h-[76px] rounded-xl border text-xs font-semibold"
                    style={{
                      backgroundColor: activeCall.muted
                        ? 'var(--sync-accent)'
                        : 'var(--sync-surface-subtle)',
                      borderColor: activeCall.muted ? 'var(--sync-accent)' : 'var(--sync-border)',
                      color: activeCall.muted ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                    }}
                  >
                    {activeCall.muted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                    <span>{activeCall.muted ? t.phone.muted : t.phone.mute}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleCallFlag('onHold')}
                    className="sync-press flex flex-col items-center justify-center gap-1.5 min-h-[76px] rounded-xl border text-xs font-semibold"
                    style={{
                      backgroundColor: activeCall.onHold
                        ? 'var(--sync-accent)'
                        : 'var(--sync-surface-subtle)',
                      borderColor: activeCall.onHold ? 'var(--sync-accent)' : 'var(--sync-border)',
                      color: activeCall.onHold ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                    }}
                  >
                    <Pause className="w-5 h-5" />
                    <span>{activeCall.onHold ? t.phone.resume : t.phone.hold}</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => toggleCallFlag('privacyHandset')}
                className="sync-press flex flex-col low:flex-row items-center justify-center gap-1.5 min-h-[76px] low:min-h-[48px] rounded-xl border text-xs font-semibold"
                style={{
                  backgroundColor: activeCall.privacyHandset
                    ? 'var(--sync-accent)'
                    : 'var(--sync-surface-subtle)',
                  borderColor: activeCall.privacyHandset
                    ? 'var(--sync-accent)'
                    : 'var(--sync-border)',
                  color: activeCall.privacyHandset ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                }}
              >
                <Smartphone className="w-5 h-5" />
                <span>{activeCall.privacyHandset ? t.phone.handset : t.phone.privacy}</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full max-w-md">
              <button
                type="button"
                onClick={openAndroidPhoneApp}
                className="sync-press flex items-center justify-center gap-2 w-full min-h-[54px] rounded-xl border text-sm font-semibold whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--sync-surface-subtle)',
                  borderColor: 'var(--sync-border)',
                  color: 'var(--sync-ink)',
                }}
              >
                <PhoneCall className="w-4 h-4" style={{ color: 'var(--sync-accent)' }} />
                <span>{t.phone.openPhoneApp}</span>
              </button>

              <button
                type="button"
                onClick={endCall}
                className="sync-press flex items-center justify-center gap-2.5 w-full min-h-[54px] rounded-xl text-base font-bold text-white whitespace-nowrap"
                style={{ backgroundColor: 'var(--sync-danger)' }}
              >
                <PhoneOff className="w-5 h-5" />
                <span>{t.phone.endCall}</span>
              </button>
            </div>
          </div>
        ) : subTab === 'keypad' ? (
          /* SYNC 3 DIAL PAD */
          <div className="min-h-full grid grid-cols-1 half:grid-rows-[auto_1fr] md:grid-cols-12 gap-3 half:gap-2 sm:gap-4 items-center">
            <div className="md:col-span-5 flex flex-col half:flex-row gap-2.5">
              <div
                className="min-h-[54px] half:min-h-[50px] half:flex-1 min-w-0 px-3.5 rounded-xl border flex items-center justify-between gap-2"
                style={{
                  backgroundColor: 'var(--sync-surface-subtle)',
                  borderColor: 'var(--sync-border)',
                }}
              >
                <span
                  className="font-mono-tabular text-xl sm:text-2xl font-bold truncate"
                  style={{ color: 'var(--sync-ink)' }}
                >
                  {dialBuffer || t.phone.enterNumber}
                </span>
                {dialBuffer && (
                  <button
                    type="button"
                    onClick={() => {
                      playClickTone();
                      setDialBuffer((b) => b.slice(0, -1));
                    }}
                    aria-label="Backspace"
                    className="sync-press flex items-center justify-center w-10 h-10 rounded-lg shrink-0"
                    style={{ color: 'var(--sync-ink-muted)' }}
                  >
                    <Delete className="w-5 h-5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                disabled={!dialBuffer}
                onClick={() => {
                  const matched = contacts.find(
                    (c) => c.phone.replace(/\D/g, '') === dialBuffer.replace(/\D/g, '')
                  );
                  startCall(matched?.name ?? dialBuffer, dialBuffer);
                  setDialBuffer('');
                }}
                className="sync-pill sync-press flex items-center justify-center gap-2 min-h-[50px] half:px-4 rounded-xl text-base font-bold text-white disabled:opacity-45"
                style={{ backgroundColor: 'var(--sync-success)' }}
              >
                <Phone className="w-5 h-5" />
                <span>{t.phone.call}</span>
              </button>

              <div className="hidden md:block pt-1">
                <div className="text-xs font-semibold mb-1.5" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.phone.quickDialFavorites}
                </div>
                <div className="flex flex-col gap-1.5">
                  {contacts
                    .filter((c) => c.favorite)
                    .slice(0, 3)
                    .map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => startCall(c.name, c.phone)}
                        className="sync-press flex items-center justify-between px-3 min-h-[42px] rounded-lg border text-left"
                        style={{
                          backgroundColor: 'var(--sync-surface-subtle)',
                          borderColor: 'var(--sync-border)',
                        }}
                      >
                        <span className="text-sm font-semibold truncate" style={{ color: 'var(--sync-ink)' }}>
                          {c.name}
                        </span>
                        <PhoneCall className="w-4 h-4 shrink-0" style={{ color: 'var(--sync-accent)' }} />
                      </button>
                    ))}
                </div>
              </div>
            </div>

            <div className="md:col-span-7 md:self-stretch md:auto-rows-fr half:self-stretch half:auto-rows-fr grid grid-cols-3 gap-2 max-w-md md:max-w-xl w-full mx-auto">
              {DIAL_KEYS.map(({ digit, letters }) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => {
                    playClickTone();
                    if (dialBuffer.length < 15) setDialBuffer((b) => b + digit);
                  }}
                  className="sync-press flex flex-col items-center justify-center min-h-[clamp(44px,3.1rem,56px)] half:min-h-[42px] rounded-xl border"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                    color: 'var(--sync-ink)',
                  }}
                >
                  <span className="font-display text-xl sm:text-2xl font-bold leading-none">{digit}</span>
                  {letters && (
                    <span
                      className="text-xs font-semibold tracking-widest mt-0.5"
                      style={{ color: 'var(--sync-ink-muted)' }}
                    >
                      {letters}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        ) : subTab === 'recents' ? (
          <div className="flex flex-col gap-2.5 h-full">
            <div className="flex items-center justify-between gap-2 flex-wrap shrink-0">
              <h2 className="font-display text-lg font-bold" style={{ color: 'var(--sync-title, var(--sync-ink))' }}>
                {t.phone.recentCalls}
              </h2>
              {isAndroidApk && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      playClickTone();
                      syncNativePhoneData();
                    }}
                    className="sync-press flex items-center gap-1.5 px-3 min-h-[38px] rounded-lg border text-xs font-semibold whitespace-nowrap"
                    style={{
                      backgroundColor: 'var(--sync-surface-subtle)',
                      borderColor: 'var(--sync-border)',
                      color: 'var(--sync-ink)',
                    }}
                  >
                    <RefreshCw className="w-3.5 h-3.5" style={{ color: 'var(--sync-accent)' }} />
                    <span>{t.common.sync}</span>
                  </button>
                  <button
                    type="button"
                    onClick={openAndroidPhoneApp}
                    className="sync-press flex items-center gap-1.5 px-3 min-h-[38px] rounded-lg border text-xs font-semibold whitespace-nowrap"
                    style={{
                      backgroundColor: 'var(--sync-surface-subtle)',
                      borderColor: 'var(--sync-border)',
                      color: 'var(--sync-ink)',
                    }}
                  >
                    <ExternalLink className="w-3.5 h-3.5" style={{ color: 'var(--sync-accent)' }} />
                    <span>{t.phone.btPhoneApp}</span>
                  </button>
                </div>
              )}
            </div>

            {isAndroidApk && !phonePermissions.callLog && recents.length > 0 && (
              <div
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border shrink-0"
                style={{
                  backgroundColor: 'var(--sync-accent-soft)',
                  borderColor: 'var(--sync-accent)',
                }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <ShieldCheck className="w-5 h-5 shrink-0" style={{ color: 'var(--sync-accent)' }} />
                  <span className="text-xs sm:text-sm font-medium" style={{ color: 'var(--sync-ink)' }}>
                    {t.phone.allowCallLogBanner}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={requestAndroidPhonePermissions}
                  className="sync-press px-3.5 min-h-[38px] rounded-lg text-xs font-semibold text-white whitespace-nowrap shrink-0"
                  style={{ backgroundColor: 'var(--sync-accent)' }}
                >
                  {t.common.allowAccess}
                </button>
              </div>
            )}

            <div className="flex flex-col gap-2 overflow-y-auto flex-1">
              {isAndroidApk && !phonePermissions.callLog && recents.length === 0 ? (
                <AccessPrompt
                  text={t.phone.allowCallLogBanner}
                  action={t.common.allowAccess}
                  onAllow={requestAndroidPhonePermissions}
                />
              ) : recents.length === 0 ? (
                <div
                  className="flex-1 flex flex-col items-center justify-center gap-3 low:gap-2 p-6 low:p-3 low:[&>svg]:hidden rounded-xl border text-center"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                  }}
                >
                  <Clock className="w-8 h-8" style={{ color: 'var(--sync-ink-muted)' }} />
                  <div className="text-sm font-semibold" style={{ color: 'var(--sync-ink)' }}>
                    {t.phone.noRecentCalls}
                  </div>
                  <div className="text-xs max-w-md" style={{ color: 'var(--sync-ink-muted)' }}>
                    {t.phone.noRecentCallsHint}
                  </div>
                  {isAndroidApk && (
                    <button
                      type="button"
                      onClick={openAndroidPhoneApp}
                      className="sync-press flex items-center gap-2 px-4 min-h-[42px] rounded-lg text-xs font-semibold text-white"
                      style={{ backgroundColor: 'var(--sync-accent)' }}
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>{t.phone.openHeadUnitBtPhone}</span>
                    </button>
                  )}
                </div>
              ) : (
                recents.map((rec) => (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => startCall(rec.name, rec.phone)}
                    className="sync-press flex items-center justify-between gap-3 px-4 min-h-[60px] rounded-xl border text-left shrink-0"
                    style={{
                      backgroundColor: 'var(--sync-surface-subtle)',
                      borderColor: 'var(--sync-border)',
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {rec.type === 'missed' ? (
                        <PhoneMissed className="w-5 h-5 shrink-0" style={{ color: 'var(--sync-danger)' }} />
                      ) : rec.type === 'incoming' ? (
                        <PhoneIncoming className="w-5 h-5 shrink-0" style={{ color: 'var(--sync-success)' }} />
                      ) : (
                        <PhoneOutgoing className="w-5 h-5 shrink-0" style={{ color: 'var(--sync-accent)' }} />
                      )}
                      <div className="min-w-0">
                        <div
                          className="text-base font-semibold truncate"
                          style={{
                            color: rec.type === 'missed' ? 'var(--sync-danger)' : 'var(--sync-ink)',
                          }}
                        >
                          {rec.name}
                        </div>
                        <div className="text-xs font-mono-tabular" style={{ color: 'var(--sync-ink-muted)' }}>
                          {rec.phone}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-semibold whitespace-nowrap" style={{ color: 'var(--sync-ink-muted)' }}>
                      {rec.timeLabel}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        ) : subTab === 'devices' ? (
          <div className="flex flex-col gap-3 h-full">
            <div className="flex items-center justify-between gap-2 flex-wrap shrink-0">
              <h2 className="font-display text-lg font-bold" style={{ color: 'var(--sync-title, var(--sync-ink))' }}>
                {t.phone.pairedBtPhones}
              </h2>
              {isAndroidApk && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      playClickTone();
                      syncNativePhoneData();
                    }}
                    className="sync-press flex items-center gap-1.5 px-3 min-h-[38px] rounded-lg border text-xs font-semibold whitespace-nowrap"
                    style={{
                      backgroundColor: 'var(--sync-surface-subtle)',
                      borderColor: 'var(--sync-border)',
                      color: 'var(--sync-ink)',
                    }}
                  >
                    <RefreshCw className="w-3.5 h-3.5" style={{ color: 'var(--sync-accent)' }} />
                    <span>{t.common.sync}</span>
                  </button>
                  <button
                    type="button"
                    onClick={openAndroidBluetoothSettings}
                    className="sync-press flex items-center gap-1.5 px-3 min-h-[38px] rounded-lg text-xs font-semibold text-white whitespace-nowrap"
                    style={{ backgroundColor: 'var(--sync-accent)' }}
                  >
                    <Bluetooth className="w-3.5 h-3.5" />
                    <span>{t.phone.btSettings}</span>
                  </button>
                </div>
              )}
            </div>

            {isAndroidApk && !phonePermissions.bluetooth && (
              <div
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border shrink-0"
                style={{
                  backgroundColor: 'var(--sync-accent-soft)',
                  borderColor: 'var(--sync-accent)',
                }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <ShieldCheck className="w-5 h-5 shrink-0" style={{ color: 'var(--sync-accent)' }} />
                  <span className="text-xs sm:text-sm font-medium" style={{ color: 'var(--sync-ink)' }}>
                    {t.phone.allowBtBanner}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={requestAndroidPhonePermissions}
                  className="sync-press px-3.5 min-h-[38px] rounded-lg text-xs font-semibold text-white whitespace-nowrap shrink-0"
                  style={{ backgroundColor: 'var(--sync-accent)' }}
                >
                  {t.common.allowAccess}
                </button>
              </div>
            )}

            {/* Call Audio Auto-Switch Card (Car BT Mic -> Phone Speaker) */}
            <div
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-xl border shrink-0"
              style={{
                backgroundColor: settings.autoSwitchCallToSpeaker
                  ? 'var(--sync-accent-soft)'
                  : 'var(--sync-surface-subtle)',
                borderColor: settings.autoSwitchCallToSpeaker
                  ? 'var(--sync-accent)'
                  : 'var(--sync-border)',
              }}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <Volume2
                  className="w-5 h-5 mt-0.5 shrink-0"
                  style={{ color: 'var(--sync-accent)' }}
                />
                <div className="min-w-0">
                  <div className="text-sm font-bold" style={{ color: 'var(--sync-ink)' }}>
                    {t.phone.autoSpeakerTitle}
                  </div>
                  <div className="text-xs leading-snug mt-0.5" style={{ color: 'var(--sync-ink-muted)' }}>
                    {t.phone.autoSpeakerDesc}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    updateSettings({
                      autoSwitchCallToSpeaker: !settings.autoSwitchCallToSpeaker,
                    })
                  }
                  className="sync-press px-3.5 min-h-[42px] rounded-lg border text-xs font-bold whitespace-nowrap"
                  style={{
                    backgroundColor: settings.autoSwitchCallToSpeaker
                      ? 'var(--sync-accent)'
                      : 'var(--sync-surface)',
                    borderColor: settings.autoSwitchCallToSpeaker
                      ? 'var(--sync-accent)'
                      : 'var(--sync-border)',
                    color: settings.autoSwitchCallToSpeaker ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                  }}
                >
                  {settings.autoSwitchCallToSpeaker ? t.common.on : t.common.off}
                </button>
                <button
                  type="button"
                  onClick={handleManualSpeakerSwitch}
                  className="sync-press px-3.5 min-h-[42px] rounded-lg border text-xs font-semibold whitespace-nowrap"
                  style={{
                    backgroundColor: switchSentToast
                      ? 'var(--sync-success)'
                      : 'var(--sync-surface)',
                    borderColor: switchSentToast ? 'var(--sync-success)' : 'var(--sync-border)',
                    color: switchSentToast ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                  }}
                >
                  {switchSentToast ? t.phone.switchedToPhone : t.phone.switchToPhoneNow}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 overflow-y-auto flex-1">
              {devices.length === 0 ? (
                <div
                  className="flex-1 flex flex-col items-center justify-center gap-3 low:gap-2 p-6 low:p-3 low:[&>svg]:hidden rounded-xl border text-center"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                  }}
                >
                  <Bluetooth className="w-8 h-8" style={{ color: 'var(--sync-ink-muted)' }} />
                  <div className="text-sm font-semibold" style={{ color: 'var(--sync-ink)' }}>
                    {t.phone.noPairedBt}
                  </div>
                  <div className="text-xs max-w-md" style={{ color: 'var(--sync-ink-muted)' }}>
                    {t.phone.noPairedBtHint}
                  </div>
                  {isAndroidApk && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={openAndroidBluetoothSettings}
                        className="sync-press px-4 min-h-[42px] rounded-lg text-xs font-semibold text-white"
                        style={{ backgroundColor: 'var(--sync-accent)' }}
                      >
                        {t.phone.openBtSettings}
                      </button>
                      <button
                        type="button"
                        onClick={openAndroidPhoneApp}
                        className="sync-press px-4 min-h-[42px] rounded-lg border text-xs font-semibold"
                        style={{
                          backgroundColor: 'var(--sync-surface)',
                          borderColor: 'var(--sync-border)',
                          color: 'var(--sync-ink)',
                        }}
                      >
                        {t.phone.btPhoneApp}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                devices.map((dev) => (
                  <div
                    key={dev.id}
                    className="flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl border shrink-0"
                    style={{
                      backgroundColor: 'var(--sync-surface-subtle)',
                      borderColor: dev.connected ? 'var(--sync-accent)' : 'var(--sync-border)',
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Smartphone className="w-6 h-6 shrink-0" style={{ color: 'var(--sync-accent)' }} />
                      <div className="min-w-0">
                        <div className="text-base font-bold truncate" style={{ color: 'var(--sync-ink)' }}>
                          {dev.name}
                        </div>
                        <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                          {dev.connected ? t.phone.connectedPhoneMedia : t.phone.pairedStandby}
                          {dev.signal >= 0 ? ` · ${t.common.signal} ${dev.signal}/4` : ''}
                          {dev.battery >= 0 ? ` · ${t.common.battery} ${phoneBatteryText(dev)}` : ''}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => connectDevice(dev.id)}
                      className="sync-press px-4 min-h-[44px] rounded-lg text-xs font-semibold whitespace-nowrap"
                      style={{
                        backgroundColor: isAndroidApk
                          ? 'var(--sync-accent)'
                          : dev.connected
                          ? 'var(--sync-danger)'
                          : 'var(--sync-accent)',
                        color: 'var(--sync-on-color)',
                      }}
                    >
                      {isAndroidApk ? t.phone.btSettings : dev.connected ? t.common.disconnect : t.common.connect}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          /* CONTACTS / FAVORITES */
          <div className="flex flex-col gap-2.5 h-full">
            <div className="flex items-center justify-between gap-2 flex-wrap shrink-0">
              <h2 className="font-display text-lg font-bold" style={{ color: 'var(--sync-title, var(--sync-ink))' }}>
                {subTab === 'favorites' ? t.phone.favoriteContacts : t.phone.phonebook}
              </h2>
              <div className="flex items-center gap-1.5">
                {isAndroidApk && (
                  <button
                    type="button"
                    onClick={() => {
                      playClickTone();
                      syncNativePhoneData();
                    }}
                    title={t.common.sync}
                    className="sync-press flex items-center gap-1.5 px-3 min-h-[40px] rounded-lg border text-xs font-semibold whitespace-nowrap"
                    style={{
                      backgroundColor: 'var(--sync-surface-subtle)',
                      borderColor: 'var(--sync-border)',
                      color: 'var(--sync-ink)',
                    }}
                  >
                    <RefreshCw className="w-3.5 h-3.5" style={{ color: 'var(--sync-accent)' }} />
                    <span>{t.common.sync}</span>
                  </button>
                )}
                <input
                  type="text"
                  value={contactSearch}
                  onChange={(e) => setContactSearch(e.target.value)}
                  placeholder={t.phone.filterContacts}
                  className="w-44 sm:w-56 min-h-[40px] px-3 rounded-lg border text-sm focus:outline-none"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                    color: 'var(--sync-ink)',
                  }}
                />
              </div>
            </div>

            {isAndroidApk && !phonePermissions.contacts && contacts.length > 0 && (
              <div
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border shrink-0"
                style={{
                  backgroundColor: 'var(--sync-accent-soft)',
                  borderColor: 'var(--sync-accent)',
                }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <ShieldCheck className="w-5 h-5 shrink-0" style={{ color: 'var(--sync-accent)' }} />
                  <span className="text-xs sm:text-sm font-medium" style={{ color: 'var(--sync-ink)' }}>
                    {t.phone.allowContactsBanner}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={requestAndroidPhonePermissions}
                  className="sync-press px-3.5 min-h-[38px] rounded-lg text-xs font-semibold text-white whitespace-nowrap shrink-0"
                  style={{ backgroundColor: 'var(--sync-accent)' }}
                >
                  {t.common.allowAccess}
                </button>
              </div>
            )}

            <div className="flex flex-col gap-2 overflow-y-auto flex-1">
              {isAndroidApk && !phonePermissions.contacts && contacts.length === 0 ? (
                <AccessPrompt
                  text={t.phone.allowContactsBanner}
                  action={t.common.allowAccess}
                  onAllow={requestAndroidPhonePermissions}
                />
              ) : filteredContacts.length === 0 ? (
                <div
                  className="flex-1 flex flex-col items-center justify-center gap-3 low:gap-2 p-6 low:p-3 low:[&>svg]:hidden rounded-xl border text-center"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                  }}
                >
                  <Users className="w-8 h-8" style={{ color: 'var(--sync-ink-muted)' }} />
                  <div className="text-sm font-semibold" style={{ color: 'var(--sync-ink)' }}>
                    {subTab === 'favorites'
                      ? t.phone.noFavoritesYet
                      : contactSearch
                      ? t.phone.noMatchingContacts
                      : t.phone.noContactsFound}
                  </div>
                  <div className="text-xs max-w-md" style={{ color: 'var(--sync-ink-muted)' }}>
                    {subTab === 'favorites'
                      ? t.phone.noFavoritesHint
                      : t.phone.noContactsHint}
                  </div>
                </div>
              ) : (
                filteredContacts.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-3 px-4 min-h-[60px] rounded-xl border shrink-0"
                    style={{
                      backgroundColor: 'var(--sync-surface-subtle)',
                      borderColor: 'var(--sync-border)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => startCall(c.name, c.phone)}
                      className="flex-1 flex items-center gap-3 text-left min-w-0 py-2"
                    >
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0"
                        style={{ backgroundColor: 'var(--sync-accent)' }}
                      >
                        {(c.name[0] || '#').toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="text-base font-semibold truncate" style={{ color: 'var(--sync-ink)' }}>
                          {c.name}
                        </div>
                        <div className="text-xs font-mono-tabular" style={{ color: 'var(--sync-ink-muted)' }}>
                          {c.label} · {c.phone}
                        </div>
                      </div>
                    </button>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleFavoriteContact(c.id)}
                        aria-label={c.favorite ? 'Remove favorite' : 'Add favorite'}
                        className="sync-press flex items-center justify-center w-11 h-11 rounded-lg"
                        style={{ color: c.favorite ? '#d97706' : 'var(--sync-ink-subtle)' }}
                      >
                        <Star className="w-5 h-5" fill={c.favorite ? '#d97706' : 'none'} />
                      </button>
                      <button
                        type="button"
                        onClick={() => startCall(c.name, c.phone)}
                        aria-label={`Call ${c.name}`}
                        className="sync-press flex items-center justify-center w-11 h-11 rounded-lg text-white"
                        style={{ backgroundColor: 'var(--sync-success)' }}
                      >
                        <Phone className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
