import { describe, expect, it } from 'vitest';
import { coverKey, coverSearchUrl, parseCoverSearch } from './coverLookup';

const song = (title: string, artist: string, cover: string) => ({
  title,
  artist: { name: artist },
  album: { cover_medium: `https://cdn/${cover}.jpg` },
});
const body = (...data: unknown[]) => JSON.stringify({ data });

describe('coverSearchUrl', () => {
  it('searches by the first artist and the plain title', () => {
    expect(coverSearchUrl({ title: 'Far Behind (feat. X) - Remastered 2011', artist: 'Nils Hoffmann, Panama' })).toBe(
      'https://api.deezer.com/search?limit=8&q=Nils%20Hoffmann%20Far%20Behind'
    );
  });
});

describe('parseCoverSearch', () => {
  const query = { title: 'Mope', artist: 'Anderholm' };

  it('prefers the exact title by the same artist', () => {
    const answer = body(
      song('Mope', 'Bloodhound Gang', 'wrong'),
      song('Mope (Extended)', 'Anderholm', 'extended'),
      song('Mope', 'Anderholm', 'right')
    );
    expect(parseCoverSearch(answer, query)).toBe('https://cdn/right.jpg');
  });

  it('ignores case and Polish letters', () => {
    const answer = body(song('ZOŁZA', 'Świetliki', 'pl'));
    expect(parseCoverSearch(answer, { title: 'Zolza', artist: 'swietliki' })).toBe('https://cdn/pl.jpg');
  });

  it('shows no cover rather than one of another song', () => {
    expect(parseCoverSearch(body(song('Other', 'Anderholm', 'x')), query)).toBe('');
    expect(parseCoverSearch(body(), query)).toBe('');
  });

  it('asks to try again when there was no usable answer', () => {
    expect(parseCoverSearch('', query)).toBeNull();
    expect(parseCoverSearch('<html>', query)).toBeNull();
    expect(parseCoverSearch('{"error":{"code":4}}', query)).toBeNull();
  });
});

describe('coverKey', () => {
  it('is the same for spelling variants', () => {
    expect(coverKey({ title: 'Far Behind', artist: 'Nils Hoffmann, Panama' })).toBe(
      coverKey({ title: 'far behind', artist: 'Nils Hoffmann' })
    );
  });
});
