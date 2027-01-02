import React from 'react';
import {
  Bluetooth,
  Calculator,
  Camera,
  CloudSun,
  Gauge,
  Music2,
  Navigation,
  QrCode,
  Radio,
  Settings,
  Sliders,
  Smartphone,
  Video,
} from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { AndroidAppItem } from '../types/launcher';

function renderShortcutIcon(key: string) {
  const cls = 'w-5 h-5';
  switch (key) {
    case 'navigation':
      return <Navigation className={cls} />;
    case 'music':
      return <Music2 className={cls} />;
    case 'gauge':
      return <Gauge className={cls} />;
    case 'sliders':
      return <Sliders className={cls} />;
    case 'video':
      return <Video className={cls} />;
    case 'cloud':
      return <CloudSun className={cls} />;
    case 'radio':
      return <Radio className={cls} />;
    case 'camera':
      return <Camera className={cls} />;
    case 'bluetooth':
      return <Bluetooth className={cls} />;
    case 'calculator':
      return <Calculator className={cls} />;
    case 'qr':
      return <QrCode className={cls} />;
    case 'settings':
      return <Settings className={cls} />;
    default:
      return <Smartphone className={cls} />;
  }
}

/** The app's own icon, or a coloured symbol when Android gives none. */
export const AppShortcutIcon: React.FC<{ app: AndroidAppItem; large?: boolean }> = ({ app, large = false }) => {
  const { getAppIconUrl } = useLauncher();
  const nativeIcon = getAppIconUrl(app.packageName);
  const size = large ? 'w-12 h-12' : 'w-9 h-9';
  return nativeIcon ? (
    <img src={nativeIcon} alt="" className={`${size} rounded-md object-contain`} />
  ) : (
    <span
      className={`flex items-center justify-center ${size} rounded-md text-white`}
      style={{ backgroundColor: app.accentColor }}
    >
      {renderShortcutIcon(app.iconKey)}
    </span>
  );
};
