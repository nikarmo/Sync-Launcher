import { AndroidAppItem, BuiltinAppModule } from '../types/launcher';
import type { NativeAndroidAppInfo } from '../utils/androidBridge';

export type CatalogAppEntry = Omit<AndroidAppItem, 'id' | 'pinnedToHome'>;

export const POPULAR_ANDROID_APPS: CatalogAppEntry[] = [
  // Navigation
  {
    name: 'Google Maps',
    packageName: 'com.google.android.apps.maps',
    category: 'Navigation',
    accentColor: '#15803d',
    iconKey: 'navigation',
    module: 'nav',
  },
  {
    name: 'Waze Nav',
    packageName: 'com.waze',
    category: 'Navigation',
    accentColor: '#0284c7',
    iconKey: 'navigation',
    module: 'nav',
  },
  {
    name: 'Yanosik',
    packageName: 'pl.neptis.yanosik.mobi.android',
    category: 'Navigation',
    accentColor: '#dc2626',
    iconKey: 'navigation',
    module: 'nav',
  },
  {
    name: 'Sygic GPS Navigation',
    packageName: 'com.sygic.aura',
    category: 'Navigation',
    accentColor: '#0369a1',
    iconKey: 'navigation',
    module: 'nav',
  },
  {
    name: 'TomTom AmiGO',
    packageName: 'com.tomtom.speedcams.android.map',
    category: 'Navigation',
    accentColor: '#0f766e',
    iconKey: 'navigation',
    module: 'nav',
  },
  {
    name: 'PlugShare EV',
    packageName: 'com.xatori.Plugshare',
    category: 'Navigation',
    accentColor: '#16a34a',
    iconKey: 'navigation',
    module: 'nav',
  },
  {
    name: 'A Better Routeplanner',
    packageName: 'com.iternio.abrpapp',
    category: 'Navigation',
    accentColor: '#2563eb',
    iconKey: 'navigation',
    module: 'nav',
  },
  {
    name: 'Radarbot Speed Cams',
    packageName: 'com.vialsoft.radarbot_free',
    category: 'Navigation',
    accentColor: '#dc2626',
    iconKey: 'navigation',
    module: 'nav',
  },
  {
    name: 'Weather Radar',
    packageName: 'com.weather.automotive',
    category: 'Navigation',
    accentColor: '#0369a1',
    iconKey: 'cloud',
    module: 'weather',
  },

  // Media
  {
    name: 'Spotify',
    packageName: 'com.spotify.music',
    category: 'Media',
    accentColor: '#16803c',
    iconKey: 'music',
    module: 'audio-spotify',
  },
  {
    name: 'YouTube Music',
    packageName: 'com.google.android.apps.youtube.music',
    category: 'Media',
    accentColor: '#dc2626',
    iconKey: 'music',
    module: 'audio-spotify',
  },
  {
    name: 'Apple Music',
    packageName: 'com.apple.android.music',
    category: 'Media',
    accentColor: '#e11d48',
    iconKey: 'music',
    module: 'audio-spotify',
  },
  {
    name: 'Amazon Music',
    packageName: 'com.amazon.mp3',
    category: 'Media',
    accentColor: '#0284c7',
    iconKey: 'music',
    module: 'audio-spotify',
  },
  {
    name: 'Poweramp',
    packageName: 'com.maxmpz.audioplayer',
    category: 'Media',
    accentColor: '#ea580c',
    iconKey: 'music',
    module: 'audio-spotify',
  },
  {
    name: 'TuneIn Radio',
    packageName: 'tunein.player',
    category: 'Media',
    accentColor: '#0d9488',
    iconKey: 'radio',
    module: 'audio-fm',
  },
  {
    name: 'Audible',
    packageName: 'com.audible.application',
    category: 'Media',
    accentColor: '#d97706',
    iconKey: 'music',
    module: 'audio-spotify',
  },
  {
    name: 'Pocket Casts',
    packageName: 'au.com.shiftyjelly.pocketcasts',
    category: 'Media',
    accentColor: '#ef4444',
    iconKey: 'radio',
    module: 'audio-spotify',
  },
  {
    name: 'VLC Media Player',
    packageName: 'org.videolan.vlc',
    category: 'Media',
    accentColor: '#ea580c',
    iconKey: 'video',
    module: 'audio-spotify',
  },
  {
    name: 'FM / DAB+ Tuner',
    packageName: 'com.android.car.radio',
    category: 'Media',
    accentColor: '#4338ca',
    iconKey: 'radio',
    module: 'audio-fm',
  },
  {
    name: 'BT Audio',
    packageName: 'com.android.car.btmusic',
    category: 'Media',
    accentColor: '#0f766e',
    iconKey: 'bluetooth',
    module: 'audio-bt',
  },
  {
    name: 'DSP Equalizer',
    packageName: 'com.headunit.dsp',
    category: 'Media',
    accentColor: '#1d4ed8',
    iconKey: 'sliders',
    module: 'equalizer',
  },

  // Vehicle
  {
    name: 'Torque OBD2',
    packageName: 'org.prowl.torque',
    category: 'Vehicle',
    accentColor: '#c2410c',
    iconKey: 'gauge',
    module: 'obd2',
  },
  {
    name: 'Car Scanner ELM OBD2',
    packageName: 'com.ovz.carscanner',
    category: 'Vehicle',
    accentColor: '#0284c7',
    iconKey: 'gauge',
    module: 'obd2',
  },
  {
    name: 'OBD Fusion',
    packageName: 'OCTech.Mobile.Applications.OBDLink',
    category: 'Vehicle',
    accentColor: '#b45309',
    iconKey: 'gauge',
    module: 'obd2',
  },
  {
    name: 'DVR Dashcam',
    packageName: 'com.android.car.dvr',
    category: 'Vehicle',
    accentColor: '#b91c1c',
    iconKey: 'video',
    module: 'dashcam',
  },
  {
    name: 'TPMS Monitor',
    packageName: 'com.android.car.tpms',
    category: 'Vehicle',
    accentColor: '#0f766e',
    iconKey: 'gauge',
    module: 'obd2',
  },

  // System
  {
    name: 'CarLink / Auto',
    packageName: 'com.zlink.wireless',
    category: 'System',
    accentColor: '#105dab',
    iconKey: 'smartphone',
    module: 'zlink',
  },
  {
    name: 'Headunit Reloaded',
    packageName: 'gb.xxy.hr',
    category: 'System',
    accentColor: '#1d4ed8',
    iconKey: 'smartphone',
    module: 'zlink',
  },
  {
    name: 'Chrome Browser',
    packageName: 'com.android.chrome',
    category: 'System',
    accentColor: '#2563eb',
    iconKey: 'smartphone',
    module: 'settings',
  },
  {
    name: 'Fuel & Trip Calc',
    packageName: 'com.android.car.calc',
    category: 'System',
    accentColor: '#475569',
    iconKey: 'calculator',
    module: 'calculator',
  },
  {
    name: 'Head Unit Setup',
    packageName: 'com.android.settings',
    category: 'System',
    accentColor: '#1e3a5f',
    iconKey: 'settings',
    module: 'settings',
  },
];

const CATALOG_BY_PACKAGE = new Map<string, CatalogAppEntry>(
  POPULAR_ANDROID_APPS.map((entry) => [entry.packageName.toLowerCase(), entry])
);

export function classifyNativeAndroidApp(name: string, packageName: string): CatalogAppEntry {
  const known = CATALOG_BY_PACKAGE.get(packageName.toLowerCase());
  if (known) {
    return { ...known, name: name.trim() || known.name };
  }

  const hay = `${name} ${packageName}`.toLowerCase();

  if (
    /maps|waze|yanosik|navi|gps|sygic|tomtom|here|osmand|radar|plugshare|abrp|route/.test(hay)
  ) {
    return {
      name,
      packageName,
      category: 'Navigation',
      accentColor: '#0284c7',
      iconKey: 'navigation',
      module: 'nav',
    };
  }

  if (/weather|meteo|forecast|rain/.test(hay)) {
    return {
      name,
      packageName,
      category: 'Navigation',
      accentColor: '#0369a1',
      iconKey: 'cloud',
      module: 'weather',
    };
  }

  if (/radio|dab|fm|tuner|sirius|tunein/.test(hay)) {
    return {
      name,
      packageName,
      category: 'Media',
      accentColor: '#4338ca',
      iconKey: 'radio',
      module: 'audio-fm',
    };
  }

  if (/dsp|equalizer|eq|sound|viper/.test(hay)) {
    return {
      name,
      packageName,
      category: 'Media',
      accentColor: '#1d4ed8',
      iconKey: 'sliders',
      module: 'equalizer',
    };
  }

  if (
    /spotify|music|audio|podcast|audible|pandora|tidal|deezer|soundcloud|vlc|plex|youtube|poweramp|player/.test(
      hay
    )
  ) {
    return {
      name,
      packageName,
      category: 'Media',
      accentColor: '#16803c',
      iconKey: 'music',
      module: 'audio-spotify',
    };
  }

  if (/bt|bluetooth/.test(hay)) {
    return {
      name,
      packageName,
      category: 'Media',
      accentColor: '#0f766e',
      iconKey: 'bluetooth',
      module: 'audio-bt',
    };
  }

  if (/dvr|dashcam|video|cam/.test(hay)) {
    return {
      name,
      packageName,
      category: 'Vehicle',
      accentColor: '#b91c1c',
      iconKey: 'video',
      module: 'dashcam',
    };
  }

  if (/torque|obd|car|tpms|canbus|vehicle|gauge|diag/.test(hay)) {
    return {
      name,
      packageName,
      category: 'Vehicle',
      accentColor: '#c2410c',
      iconKey: 'gauge',
      module: 'obd2',
    };
  }

  if (/zlink|carlink|carplay|auto|headunit/.test(hay)) {
    return {
      name,
      packageName,
      category: 'System',
      accentColor: '#105dab',
      iconKey: 'smartphone',
      module: 'zlink',
    };
  }

  if (/calc/.test(hay)) {
    return {
      name,
      packageName,
      category: 'System',
      accentColor: '#475569',
      iconKey: 'calculator',
      module: 'calculator',
    };
  }

  if (/setting|config|setup/.test(hay)) {
    return {
      name,
      packageName,
      category: 'System',
      accentColor: '#1e3a5f',
      iconKey: 'settings',
      module: 'settings',
    };
  }

  const fallbackModule: BuiltinAppModule = 'settings';
  return {
    name,
    packageName,
    category: 'System',
    accentColor: '#1e3a5f',
    iconKey: 'smartphone',
    module: fallbackModule,
  };
}

// Head units ship these under vendor names, so a default tile looks for whatever is installed
const FM_RADIO_PACKAGE =
  /^com\.(android|qf|syu|fyt|tw|microntek|hct|ts|xyauto|mediatek|caf|navimods|goodocom)\..*(radio|\.fm)/i;
const REAL_APP_PATTERNS: Partial<Record<BuiltinAppModule, RegExp>> = {
  dashcam: /dvr|dashcam|carcam/i,
  obd2: /torque|obd|carscanner|elm327/i,
  'audio-fm': FM_RADIO_PACKAGE,
};

/** The tuner app of the head unit. Internet radio apps (RMF FM, TuneIn) do not count. */
export function findFmRadioApp(installed: NativeAndroidAppInfo[]): NativeAndroidAppInfo | null {
  return installed.find((app) => FM_RADIO_PACKAGE.test(app.packageName)) ?? null;
}

/** Android Auto or CarPlay for the car screen. Google's own Android Auto is the phone's side of it. */
const PROJECTION_PACKAGE = /zlink|zjinnova|tlink5|carlink|carplay|speedplay|^gb\.xxy\.hr$/i;
const PROJECTION_NAME = /z-?link|car ?play|android ?auto/i;

export function findProjectionApp(installed: NativeAndroidAppInfo[]): NativeAndroidAppInfo | null {
  const candidates = installed.filter((app) => !app.packageName.startsWith('com.google.'));
  return (
    candidates.find((app) => PROJECTION_PACKAGE.test(app.packageName)) ??
    candidates.find((app) => PROJECTION_NAME.test(app.name)) ??
    null
  );
}

/** The app of an audio source, also under the names of its modified versions. */
const SOURCE_APPS = {
  spotify: /^com\.spotify\.(music|lite)$/i,
  youtube: /\.youtube$/i,
  ytmusic: /\.youtube\.music$/i,
};

export function findSourcePackages(
  source: keyof typeof SOURCE_APPS,
  installed: NativeAndroidAppInfo[]
): string[] {
  return installed.map((app) => app.packageName).filter((pkg) => SOURCE_APPS[source].test(pkg));
}

export const isYoutube = (pkg: string) =>
  SOURCE_APPS.youtube.test(pkg) || SOURCE_APPS.ytmusic.test(pkg);

/** Tiles that do something real on this head unit: installed apps and the launcher's own tools. */
const NAVIGATION_PACKAGES = new Set(
  POPULAR_ANDROID_APPS.filter((app) => app.category === 'Navigation').map((app) => app.packageName)
);

export const isNavigationApp = (packageName: string) => NAVIGATION_PACKAGES.has(packageName);

/**
 * Whether an app goes to the half beside the window `open` instead of replacing it. A navigation
 * goes beside any other app, also another navigation. With both halves taken it replaces the app
 * of its own sort, so that music stays next to a new navigation.
 */
export function opensBeside(packageName: string, open: string, otherHalf: string | null): boolean {
  const navigation = isNavigationApp(packageName);
  if (packageName === open) return false;
  if (!otherHalf) return navigation || isNavigationApp(open);
  return (
    packageName === otherHalf ||
    isNavigationApp(otherHalf) === navigation ||
    isNavigationApp(open) !== navigation
  );
}

export function realAppTiles(
  tiles: AndroidAppItem[],
  installed: NativeAndroidAppInfo[],
  hasDspApp: boolean
): AndroidAppItem[] {
  const findInstalled = (pkg: string) =>
    installed.find((app) => app.packageName.toLowerCase() === pkg.toLowerCase());
  const used = new Set(tiles.map((tile) => tile.packageName.toLowerCase()));
  const result: AndroidAppItem[] = [];
  for (const tile of tiles) {
    const own = findInstalled(tile.packageName);
    if (own) {
      // The name Android shows, in the driver's language
      result.push({ ...tile, name: own.name });
      continue;
    }
    if (
      tile.module === 'weather' ||
      tile.module === 'calculator' ||
      tile.module === 'phone-qr' ||
      (tile.module === 'equalizer' && hasDspApp)
    ) {
      result.push(tile);
      continue;
    }
    const pattern = REAL_APP_PATTERNS[tile.module];
    const real =
      pattern &&
      installed.find(
        (app) => pattern.test(app.packageName) && !used.has(app.packageName.toLowerCase())
      );
    if (real) {
      used.add(real.packageName.toLowerCase());
      result.push({ ...tile, name: real.name, packageName: real.packageName });
    }
  }
  return result;
}
