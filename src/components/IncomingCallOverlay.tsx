import React from 'react';
import { Phone, PhoneIncoming, PhoneOff, X } from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';

export const IncomingCallOverlay: React.FC = () => {
  const { incomingCall, answerCall, rejectCall, dismissIncomingCall, t } = useLauncher();
  if (!incomingCall) return null;

  const title = incomingCall.name || incomingCall.phone || t.phone.unknownNumber;

  return (
    <div
      role="alertdialog"
      aria-label={t.phone.incomingCall}
      className="absolute inset-0 z-[70] flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.6)' }}
    >
      <div
        className="sync-my20-dialog relative w-full max-w-xl flex flex-col items-center gap-6 p-7 rounded-2xl border shadow-2xl"
        style={{
          backgroundColor: 'var(--sync-surface-raised)',
          borderColor: 'var(--sync-border-strong)',
        }}
      >
        <button
          type="button"
          onClick={dismissIncomingCall}
          aria-label={t.phone.hideCall}
          className="sync-press absolute top-3 right-3 flex items-center justify-center w-12 h-12 rounded-lg"
          style={{ color: 'var(--sync-ink-muted)' }}
        >
          <X className="w-6 h-6" />
        </button>
        <div className="flex flex-col items-center gap-2 text-center w-full px-10">
          <div
            className="flex items-center gap-2 text-sm font-semibold"
            style={{ color: 'var(--sync-success)' }}
          >
            <PhoneIncoming className="w-5 h-5" />
            <span>{t.phone.incomingCall}</span>
          </div>
          <div
            className="font-display text-3xl font-bold truncate max-w-full"
            style={{ color: 'var(--sync-ink)' }}
          >
            {title}
          </div>
          {incomingCall.phone && title !== incomingCall.phone && (
            <div className="text-base font-mono-tabular" style={{ color: 'var(--sync-ink-muted)' }}>
              {incomingCall.phone}
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 gap-4 w-full">
          <button
            type="button"
            onClick={rejectCall}
            className="sync-press flex items-center justify-center gap-3 min-h-[72px] rounded-xl text-lg font-bold text-white"
            style={{ backgroundColor: 'var(--sync-danger)' }}
          >
            <PhoneOff className="w-6 h-6" />
            <span>{t.phone.reject}</span>
          </button>
          <button
            type="button"
            onClick={answerCall}
            className="sync-press flex items-center justify-center gap-3 min-h-[72px] rounded-xl text-lg font-bold text-white"
            style={{ backgroundColor: 'var(--sync-success)' }}
          >
            <Phone className="w-6 h-6" />
            <span>{t.phone.answer}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
