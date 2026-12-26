import React, { useEffect, useState } from 'react';
import { ShareQrCode } from './ShareQrCode';
import { useLauncher } from '../context/LauncherContext';
import {
  allowSharePairing,
  forgetSharePhones,
  getShareReceiver,
  setShareCode,
  setShareReceiver,
} from '../utils/androidBridge';

const quietButton = {
  backgroundColor: 'var(--sync-surface-subtle)',
  borderColor: 'var(--sync-border)',
  color: 'var(--sync-ink)',
};

const SwitchRow: React.FC<{
  title: string;
  description: string;
  isOn: boolean;
  onChange: (on: boolean) => void;
}> = ({ title, description, isOn, onChange }) => {
  const { t } = useLauncher();
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
          {title}
        </div>
        <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
          {description}
        </div>
      </div>
      <button
        type="button"
        onClick={() => onChange(!isOn)}
        className="sync-press w-[9.5rem] shrink-0 px-3 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap text-center"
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
        {isOn ? t.common.enabled : t.common.disabled}
      </button>
    </div>
  );
};

/** Switch for links sent from a phone, and the phones allowed to send them. */
export const ShareReceiverCard: React.FC = () => {
  const { t } = useLauncher();
  const [receiver, setReceiver] = useState(getShareReceiver);
  const [qrShown, setQrShown] = useState(false);

  useEffect(() => {
    const update = () => setReceiver(getShareReceiver());
    window.addEventListener('sync3-android-share-state', update);
    return () => window.removeEventListener('sync3-android-share-state', update);
  }, []);

  if (!receiver) return null;
  const { state, phones, askForCode, waitsForPhone } = receiver;
  const isOn = state !== 'off';

  return (
    // As far from the edge as the text and buttons inside the framed rows of this screen
    <div className="flex flex-col gap-3 px-[calc(1rem+1px)]">
      <SwitchRow
        title={t.share.title}
        description={
          state === 'ready' && waitsForPhone ? t.share.waitsForPhone : t.share.states[state]
        }
        isOn={isOn}
        onChange={setShareReceiver}
      />
      {isOn && (
        <SwitchRow
          title={t.share.code}
          description={askForCode ? t.share.codeOn : t.share.codeOff}
          isOn={askForCode}
          onChange={setShareCode}
        />
      )}
      {isOn && askForCode && (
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
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
            {t.share.qrTitle}
          </div>
          <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
            {t.share.qrDesc}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setQrShown(true)}
          className="sync-press w-[9.5rem] shrink-0 px-2 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap text-center"
          style={quietButton}
        >
          {t.share.qrShow}
        </button>
      </div>
      {qrShown && <ShareQrCode onClose={() => setQrShown(false)} />}
    </div>
  );
};
