import { describe, expect, it } from 'vitest';
import { isFineWhileDriving, sharedLinkLabel } from './sharedLink';

describe('isFineWhileDriving', () => {
  it('lets sound and navigation through', () => {
    expect(isFineWhileDriving('https://open.spotify.com/episode/1?si=2')).toBe(true);
    expect(isFineWhileDriving('https://music.youtube.com/watch?v=1')).toBe(true);
    expect(isFineWhileDriving('https://www.deezer.com/pl/episode/1')).toBe(true);
    expect(isFineWhileDriving('https://maps.app.goo.gl/abc')).toBe(true);
  });

  it('holds back videos, unknown pages and look-alikes', () => {
    expect(isFineWhileDriving('https://youtu.be/abc')).toBe(false);
    expect(isFineWhileDriving('https://www.youtube.com/watch?v=1')).toBe(false);
    expect(isFineWhileDriving('https://example.com/open.spotify.com')).toBe(false);
    expect(isFineWhileDriving('https://notwaze.com/x')).toBe(false);
    expect(isFineWhileDriving('not a link')).toBe(false);
  });
});

it('names a link by its title, or by the site', () => {
  expect(sharedLinkLabel({ url: 'https://www.youtube.com/watch', title: ' ', phone: '' })).toBe('youtube.com');
  expect(sharedLinkLabel({ url: 'https://youtu.be/a', title: 'Film', phone: '' })).toBe('Film');
});
