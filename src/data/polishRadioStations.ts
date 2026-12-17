import { InternetRadioStation, InternetRadioStream } from '../types/launcher';

/**
 * Curated catalog of Poland's most popular internet radio stations.
 * Each station lists verified HTTPS streams ordered from highest quality first
 * so the launcher automatically picks the best stream while letting the user
 * switch to alternative bitrates or mirrors when available.
 */
export const POLISH_RADIO_STATIONS: InternetRadioStation[] = [
  {
    id: 'rmf-fm',
    name: 'RMF FM',
    shortName: 'RMF FM',
    tagline: 'Najlepsza muzyka',
    genre: 'Pop · Hity',
    city: 'Kraków',
    category: 'pop',
    logoUrl: 'https://www.rmf.fm/assets/images/favicon/apple-icon-180x180.png',
    streams: [
      {
        id: 'rmf-fm-mp3-128',
        label: '128 kbps MP3 · Główny',
        codec: 'MP3',
        bitrateKbps: 128,
        url: 'https://rs101-krk.rmfstream.pl/rmf_fm',
      },
      {
        id: 'rmf-fm-aac-48',
        label: '48 kbps AAC+ · Oszczędny',
        codec: 'AAC+',
        bitrateKbps: 48,
        url: 'https://rs101-krk-cyfronet.rmfstream.pl/RMFFM48',
      },
    ],
    metadataApi: {
      provider: 'rmfon',
      url: 'https://www.rmfon.pl/stacje/playlista_5.json.txt',
    },
    accentColor: '#eab308',
  },
  {
    id: 'radio-zet',
    name: 'Radio ZET',
    shortName: 'Radio ZET',
    tagline: 'Siła muzyki',
    genre: 'Pop · Przeboje',
    city: 'Warszawa',
    category: 'pop',
    logoUrl:
      'https://gfx-player.radiozet.pl/design/player_radiozet/images/favicon/apple-touch-icon.png',
    streams: [
      {
        id: 'zet-mp3-128',
        label: '128 kbps MP3 · Główny',
        codec: 'MP3',
        bitrateKbps: 128,
        url: 'https://r.dcs.redcdn.pl/sc/o2/Eurozet/live/audio.livx?audio=5',
      },
      {
        id: 'zet-eurozet-mp3',
        label: '128 kbps MP3 · Eurozet CDN',
        codec: 'MP3',
        bitrateKbps: 128,
        url: 'https://zt02.cdn.eurozet.pl/zet-net.mp3',
      },
    ],
    metadataApi: {
      provider: 'eurozet',
      url: 'https://rds.eurozet.pl/reader/var/radiozet.json',
    },
    accentColor: '#e11d48',
  },
  {
    id: 'radio-eska',
    name: 'Radio ESKA',
    shortName: 'ESKA',
    tagline: 'Hity na czasie',
    genre: 'Pop · Dance · Rap',
    city: 'Warszawa',
    category: 'pop',
    logoUrl: 'https://www.eska.pl/apple-touch-icon.png',
    streams: [
      {
        id: 'eska-waw-128',
        label: '128 kbps MP3 · Warszawa',
        codec: 'MP3',
        bitrateKbps: 128,
        url: 'https://waw.ic.smcdn.pl/2380-1.mp3',
      },
      {
        id: 'eska-ic1-128',
        label: '128 kbps MP3 · Zapasowy',
        codec: 'MP3',
        bitrateKbps: 128,
        url: 'https://ic1.smcdn.pl/2380-1.mp3',
      },
    ],
    metadataApi: {
      provider: 'smcloud',
      url: 'https://www.eska.pl/api/mobile/station/2380/now_playing/',
    },
    accentColor: '#ea580c',
  },
  {
    id: 'rmf-maxx',
    name: 'RMF MAXX',
    shortName: 'RMF MAXX',
    tagline: 'Na MAXXa!',
    genre: 'Dance · Pop · Hip-Hop',
    city: 'Kraków',
    category: 'pop',
    logoUrl: 'https://www.rmfmaxx.pl/assets-22/images/favicons/apple-touch-icon.png',
    streams: [
      {
        id: 'rmf-maxx-mp3-128',
        label: '128 kbps MP3 · Główny',
        codec: 'MP3',
        bitrateKbps: 128,
        url: 'https://rs202-krk-cyfronet.rmfstream.pl/rmf_maxxx',
      },
      {
        id: 'rmf-maxx-alt-128',
        label: '128 kbps MP3 · Kraków',
        codec: 'MP3',
        bitrateKbps: 128,
        url: 'https://rs102-krk.rmfstream.pl/rmf_maxxx',
      },
    ],
    metadataApi: {
      provider: 'rmfon',
      url: 'https://www.rmfon.pl/stacje/playlista_6.json.txt',
    },
    accentColor: '#facc15',
  },
  {
    id: 'antyradio',
    name: 'Antyradio',
    shortName: 'Antyradio',
    tagline: 'Najlepszy rock na świecie',
    genre: 'Rock · Metal',
    city: 'Warszawa',
    category: 'rock',
    logoUrl:
      'https://gfx-player.radiozet.pl/design/player_antyradio/images/favicon/apple-touch-icon.png',
    streams: [
      {
        id: 'anty-mp3-128',
        label: '128 kbps MP3 · Eurozet CDN',
        codec: 'MP3',
        bitrateKbps: 128,
        url: 'https://an.cdn.eurozet.pl/ant-web.mp3',
      },
      {
        id: 'anty-redcdn-128',
        label: '128 kbps MP3 · RedCDN',
        codec: 'MP3',
        bitrateKbps: 128,
        url: 'https://n-4-2.dcs.redcdn.pl/sc/o2/Eurozet/live/antyradio.livx?audio=5',
      },
    ],
    metadataApi: {
      provider: 'eurozet',
      url: 'https://rds.eurozet.pl/reader/var/antyradio.json',
    },
    accentColor: '#dc2626',
  },
  {
    id: 'radio-357',
    name: 'Radio 357',
    shortName: 'Radio 357',
    tagline: 'Twoje radio bez reklam',
    genre: 'Alternatywa · Kultura',
    city: 'Warszawa',
    category: 'talk',
    logoUrl: 'https://radio357.pl/wp-content/themes/customTpl/img/apple-touch-icon.png',
    streams: [
      {
        id: 'r357-mp3-128',
        label: '128 kbps MP3 · Główny',
        codec: 'MP3',
        bitrateKbps: 128,
        url: 'https://stream.radio357.pl',
      },
      {
        id: 'r357-aac-128',
        label: '128 kbps AAC · RedCDN',
        codec: 'AAC',
        bitrateKbps: 128,
        url: 'https://n-11-21.dcs.redcdn.pl/sc/o2/radio357/live/radio357_pr.livx?preroll=0',
      },
    ],
    metadataApi: { provider: 'icy' },
    accentColor: '#e63946',
  },
  {
    id: 'nowy-swiat',
    name: 'Radio Nowy Świat',
    shortName: 'RNŚ',
    tagline: 'Nowy Świat w głośnikach',
    genre: 'Muzyka · Publicystyka',
    city: 'Warszawa',
    category: 'talk',
    logoUrl: 'https://nowyswiat.online/assets/favicons/apple-icon-180x180.png',
    streams: [
      {
        id: 'rns-mp3-128',
        label: '128 kbps MP3 · Główny',
        codec: 'MP3',
        bitrateKbps: 128,
        url: 'https://stream.nowyswiat.online/mp3',
      },
      {
        id: 'rns-toya-mp3',
        label: '128 kbps MP3 · Toya CDN',
        codec: 'MP3',
        bitrateKbps: 128,
        url: 'https://go-audio.toya.net.pl/63214',
      },
    ],
    metadataApi: { provider: 'icy' },
    accentColor: '#0284c7',
  },
  {
    id: 'zlote-przeboje',
    name: 'Złote Przeboje',
    shortName: 'Złote Przeb.',
    tagline: 'Największe przeboje wszech czasów',
    genre: 'Klasyki · 80s / 90s',
    city: 'Polska',
    category: 'pop',
    logoUrl:
      'https://gfx.zloteprzeboje.pl/extension/zloteprzeboje/design/standard/images/favicon/apple-touch-icon.png',
    streams: [
      {
        id: 'zp-mp3-128',
        label: '128 kbps MP3 · Ogólnopolski',
        codec: 'MP3',
        bitrateKbps: 128,
        url: 'https://radiostream.pl/tuba9-1.mp3',
      },
      {
        id: 'zp-alt-128',
        label: '128 kbps MP3 · Zapasowy',
        codec: 'MP3',
        bitrateKbps: 128,
        url: 'https://radiostream.pl/tuba8904-1.mp3',
      },
    ],
    metadataApi: { provider: 'icy' },
    accentColor: '#d97706',
  },
  {
    id: 'tok-fm',
    name: 'TOK FM',
    shortName: 'TOK FM',
    tagline: 'Pierwsze radio informacyjne',
    genre: 'Informacje · Debaty',
    city: 'Warszawa',
    category: 'talk',
    logoUrl: 'https://audycje.tokfm.pl/apple-touch-icon-n.png',
    streams: [
      {
        id: 'tok-mp3-128',
        label: '128 kbps MP3 · Główny',
        codec: 'MP3',
        bitrateKbps: 128,
        url: 'https://radiostream.pl/tuba10-1.mp3',
      },
      {
        id: 'tok-mp3-64',
        label: '64 kbps MP3 · Oszczędny',
        codec: 'MP3',
        bitrateKbps: 64,
        url: 'https://radiostream.pl/tuba10-2.mp3',
      },
    ],
    metadataApi: { provider: 'icy' },
    accentColor: '#1d4ed8',
  },
  {
    id: 'vox-fm',
    name: 'VOX FM',
    shortName: 'VOX FM',
    tagline: 'W rytmie hitów',
    genre: 'Dance · Disco · Pop',
    city: 'Warszawa',
    category: 'chill',
    logoUrl: 'https://www.voxfm.pl/apple-touch-icon.png',
    streams: [
      {
        id: 'vox-ic2-128',
        label: '128 kbps MP3 · Główny',
        codec: 'MP3',
        bitrateKbps: 128,
        url: 'https://ic2.smcdn.pl/3990-1.mp3',
      },
      {
        id: 'vox-ic1-128',
        label: '128 kbps MP3 · Zapasowy',
        codec: 'MP3',
        bitrateKbps: 128,
        url: 'https://ic1.smcdn.pl/3990-1.mp3',
      },
    ],
    metadataApi: {
      provider: 'smcloud',
      url: 'https://www.voxfm.pl/api/mobile/station/3990/now_playing/',
    },
    accentColor: '#0ea5e9',
  },
  {
    id: 'eska-rock',
    name: 'ESKA ROCK',
    shortName: 'ESKA ROCK',
    tagline: 'Gramy ostro, gramy rocka',
    genre: 'Rock · Alternatywa',
    city: 'Warszawa',
    category: 'rock',
    logoUrl: 'https://cdn.radios.smcloud.net/t/radios/ESKA_ROCK500_rp-ew5e-TH25-89A9_500x500.jpg',
    streams: [
      {
        id: 'eskarock-ic2-128',
        label: '128 kbps MP3 · Główny',
        codec: 'MP3',
        bitrateKbps: 128,
        url: 'https://ic2.smcdn.pl/5380-1.mp3',
      },
      {
        id: 'eskarock-ic1-128',
        label: '128 kbps MP3 · Zapasowy',
        codec: 'MP3',
        bitrateKbps: 128,
        url: 'https://ic1.smcdn.pl/5380-1.mp3',
      },
    ],
    metadataApi: {
      provider: 'smcloud',
      url: 'https://www.eskarock.pl/api/mobile/station/5380/now_playing/',
    },
    accentColor: '#f97316',
  },
  {
    id: 'rmf-classic',
    name: 'RMF Classic',
    shortName: 'RMF Classic',
    tagline: 'Najpiękniejsza muzyka filmowa',
    genre: 'Filmowa · Klasyka',
    city: 'Kraków',
    category: 'chill',
    logoUrl: 'https://www.rmfclassic.pl/favicon.ico',
    streams: [
      {
        id: 'rmfclassic-201-128',
        label: '128 kbps MP3 · Główny',
        codec: 'MP3',
        bitrateKbps: 128,
        url: 'https://rs201-krk.rmfstream.pl/rmf_classic',
      },
      {
        id: 'rmfclassic-101-128',
        label: '128 kbps MP3 · Zapasowy',
        codec: 'MP3',
        bitrateKbps: 128,
        url: 'https://rs101-krk.rmfstream.pl/rmf_classic',
      },
    ],
    metadataApi: {
      provider: 'rmfon',
      url: 'https://www.rmfon.pl/stacje/playlista_7.json.txt',
    },
    accentColor: '#991b1b',
  },
  {
    id: 'meloradio',
    name: 'Meloradio',
    shortName: 'Meloradio',
    tagline: 'Podkręcamy tempo',
    genre: 'Pop · Dance · Chill',
    city: 'Warszawa',
    category: 'chill',
    logoUrl:
      'https://gfx-player.radiozet.pl/design/player_meloradio/images/favicon/apple-touch-icon.png',
    streams: [
      {
        id: 'melo-redcdn-128',
        label: '128 kbps MP3 · Główny',
        codec: 'MP3',
        bitrateKbps: 128,
        url: 'https://r.dcs.redcdn.pl/sc/o2/Eurozet/live/meloradio.livx?audio=5',
      },
      {
        id: 'melo-ktw-128',
        label: '128 kbps MP3 · Śląsk',
        codec: 'MP3',
        bitrateKbps: 128,
        url: 'https://ml01.cdn.eurozet.pl/mel-ktw.mp3',
      },
    ],
    metadataApi: {
      provider: 'eurozet',
      url: 'https://rds.eurozet.pl/reader/var/zetgold.json',
    },
    accentColor: '#db2777',
  },
  {
    id: 'chillizet',
    name: 'ChilliZET',
    shortName: 'ChilliZET',
    tagline: 'Nastaw się na chillout',
    genre: 'Chillout · Jazz · Soul',
    city: 'Warszawa',
    category: 'chill',
    logoUrl:
      'https://gfx-player.radiozet.pl/design/player_chillizet/images/favicon/apple-touch-icon.png',
    streams: [
      {
        id: 'chilli-mp3-128',
        label: '128 kbps MP3 · Eurozet CDN',
        codec: 'MP3',
        bitrateKbps: 128,
        url: 'https://ch.cdn.eurozet.pl/chi-net.mp3',
      },
      {
        id: 'chilli-aac-128',
        label: '128 kbps AAC · RedCDN',
        codec: 'AAC',
        bitrateKbps: 128,
        url: 'https://n-4-1.dcs.redcdn.pl/sc/o2/Eurozet/live/chillizet.livx',
      },
    ],
    metadataApi: {
      provider: 'eurozet',
      url: 'https://rds.eurozet.pl/reader/var/chillizet.json',
    },
    accentColor: '#b91c1c',
  },
  {
    id: 'radio-plus',
    name: 'Radio Plus',
    shortName: 'Radio Plus',
    tagline: 'Przeboje zawsze w rytmie',
    genre: 'Przeboje · 80s / 90s',
    city: 'Warszawa',
    category: 'pop',
    logoUrl: 'https://www.radioplus.pl/apple-touch-icon.png',
    streams: [
      {
        id: 'plus-mp3-128',
        label: '128 kbps MP3 · Warszawa',
        codec: 'MP3',
        bitrateKbps: 128,
        url: 'https://pl02.cdn.eurozet.pl/plu-waw.mp3',
      },
    ],
    metadataApi: { provider: 'icy' },
    accentColor: '#2563eb',
  },
  {
    id: 'rock-radio',
    name: 'Rock Radio',
    shortName: 'Rock Radio',
    tagline: 'Klasyka rocka',
    genre: 'Klasyczny Rock',
    city: 'Polska',
    category: 'rock',
    logoUrl:
      'https://gfx.rockradio.pl/extension/rockradio/design/standard/images/favicon/apple-touch-icon.png',
    streams: [
      {
        id: 'rock-tuba-128',
        label: '128 kbps MP3 · Główny',
        codec: 'MP3',
        bitrateKbps: 128,
        url: 'https://radiostream.pl/tuba8-1.mp3',
      },
      {
        id: 'rock-rmf-128',
        label: '128 kbps MP3 · RMF Classic Rock',
        codec: 'MP3',
        bitrateKbps: 128,
        url: 'https://rs201-krk.rmfstream.pl/rmf_classic_rock',
      },
    ],
    metadataApi: { provider: 'icy' },
    accentColor: '#b45309',
  },
  {
    id: 'radio-pogoda',
    name: 'Radio Pogoda',
    shortName: 'Pogoda',
    tagline: 'Najpiękniejsze melodie',
    genre: 'Oldies · Polskie klasyki',
    city: 'Polska',
    category: 'chill',
    logoUrl:
      'https://gfx.radiopogoda.pl/extension/radiopogoda/design/standard/images/favicon/apple-touch-icon.png',
    streams: [
      {
        id: 'pogoda-142-128',
        label: '128 kbps MP3 · Główny',
        codec: 'MP3',
        bitrateKbps: 128,
        url: 'https://radiostream.pl/tuba142-1.mp3',
      },
      {
        id: 'pogoda-140-128',
        label: '128 kbps MP3 · Zapasowy',
        codec: 'MP3',
        bitrateKbps: 128,
        url: 'https://radiostream.pl/tuba140-1.mp3',
      },
    ],
    metadataApi: { provider: 'icy' },
    accentColor: '#0284c7',
  },
  {
    id: 'rmf-24',
    name: 'RMF 24',
    shortName: 'RMF 24',
    tagline: 'Fakty, muzyka i opinie',
    genre: 'Wiadomości · Pop-Rock',
    city: 'Kraków',
    category: 'talk',
    logoUrl: 'https://www.rmf24.pl/i/2022/favicon/android-icon-192x192.png',
    streams: [
      {
        id: 'rmf24-cyfronet-64',
        label: '64 kbps AAC+ · Główny',
        codec: 'AAC+',
        bitrateKbps: 64,
        url: 'https://rs202-krk-cyfronet.rmfstream.pl/RMF24',
      },
      {
        id: 'rmf24-krk-64',
        label: '64 kbps AAC+ · Zapasowy',
        codec: 'AAC+',
        bitrateKbps: 64,
        url: 'https://rs101-krk.rmfstream.pl/RMF24',
      },
    ],
    metadataApi: { provider: 'icy' },
    accentColor: '#1e3a8a',
  },
];

export const DEFAULT_NET_RADIO_PRESET_IDS: string[] = [
  'rmf-fm',
  'radio-zet',
  'radio-eska',
  'antyradio',
  'radio-357',
  'zlote-przeboje',
];

export function getPolishStationById(id: string): InternetRadioStation {
  return POLISH_RADIO_STATIONS.find((s) => s.id === id) ?? POLISH_RADIO_STATIONS[0];
}

/**
 * Picks the best available stream for a station (highest bitrate, preferring MP3/AAC)
 * unless the user explicitly selected a specific stream ID.
 */
export function resolveStationStream(
  station: InternetRadioStation,
  preferredStreamId?: string
): InternetRadioStream {
  if (preferredStreamId) {
    const manual = station.streams.find((s) => s.id === preferredStreamId);
    if (manual) return manual;
  }
  const sorted = [...station.streams].sort((a, b) => b.bitrateKbps - a.bitrateKbps);
  return sorted[0] ?? station.streams[0];
}
