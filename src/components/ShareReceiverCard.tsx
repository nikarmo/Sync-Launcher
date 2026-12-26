import React, { useEffect, useState } from 'react';
import { useLauncher } from '../context/LauncherContext';
import {
  allowSharePairing,
  forgetSharePhones,
  getShareReceiver,
  setShareReceiver,
} from '../utils/androidBridge';

const quietButton = {
  backgroundColor: 'var(--sync-surface-subtle)',
  borderColor: 'var(--sync-border)',
  color: 'var(--sync-ink)',
};

/** Switch for links sent from a phone, and the phones allowed to send them. */
export const ShareReceiverCard: React.FC = () => {
  const { t } = useLauncher();
  const [receiver, setReceiver] = useState(getShareReceiver);

  useEffect(() => {
    const update = () => setReceiver(getShareReceiver());
    window.addEventListener('sync3-android-share-state', update);
    return () => window.removeEventListener('sync3-android-share-state', update);
  }, []);

  if (!receiver) return null;
  const { state, phones } = receiver;
  const isOn = state !== 'off';

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
            {t.share.title}
          </div>
          <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
            {t.share.states[state]}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShareReceiver(!isOn)}
          className="sync-press w-[124px] shrink-0 px-3 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap text-center"
          style={
            isOn
              ? {
                  backgroundColor: 'var(--sync-accent)',
                  borderColor: 'var(--sync-accent)',
                  color: '#ffffff',
                }
              : quietButton
          }
        >
          {isOn ? t.common.on : t.common.off}
        </button>
      </div>
      {isOn && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={allowSharePairing}
            className="sync-press px-4 min-h-[44px] rounded-lg border text-sm font-semibold"
            style={quietButton}
          >
            {t.share.addPhone}
          </button>
          {phones > 0 && (
            <button
              type="button"
              onClick={forgetSharePhones}
              className="sync-press px-4 min-h-[44px] rounded-lg border text-sm font-semibold"
              style={quietButton}
            >
              {t.share.forgetPhones} ({phones})
            </button>
          )}
        </div>
      )}
    </div>
  );
};
