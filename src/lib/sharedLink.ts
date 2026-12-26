export interface SharedLink {
  url: string;
  title: string;
  /** Name of the phone that sent it */
  phone: string;
}

/** Sound and navigation. Anything else may be a video or a page to read, so it waits for a stop. */
const FINE_WHILE_DRIVING = [
  'open.spotify.com',
  'spotify.link',
  'music.youtube.com',
  'podcasts.apple.com',
  'music.apple.com',
  'soundcloud.com',
  'deezer.com',
  'tidal.com',
  'pca.st',
  'pocketcasts.com',
  'overcast.fm',
  'castbox.fm',
  'audioteka.com',
  'maps.app.goo.gl',
  'maps.google.com',
  'waze.com',
];

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function isFineWhileDriving(url: string): boolean {
  const host = hostOf(url);
  return FINE_WHILE_DRIVING.some((known) => host === known || host.endsWith(`.${known}`));
}

export function sharedLinkLabel({ title, url }: SharedLink): string {
  return title.trim() || hostOf(url);
}
