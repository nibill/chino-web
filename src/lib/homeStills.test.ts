// node --test (type stripping, Node >= 22.18). Excluded from the app's tsc program.
//
// Home's continue watching and next up (docs/chino, home 4.6.2, 4.9; 4.C11):
// 16:9 stills, the time left, "24 min left", "S01E03 · 24 min left".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { continueLine, stillOf, timeLeftText } from './homeStills.ts';

test('the time left: rounded up to the minute, so under a minute is "1 min left"', () => {
  assert.equal(timeLeftText(1770, 1800), '1 min left');
  assert.equal(timeLeftText(1799, 1800), '1 min left');
  assert.equal(timeLeftText(1740, 1800), '1 min left');
  assert.equal(timeLeftText(1739, 1800), '2 min left');
});

test('the time left in minutes: "24 min left"', () => {
  assert.equal(timeLeftText(1020, 2460), '24 min left');
  assert.equal(timeLeftText(0, 59 * 60), '59 min left');
});

test('the time left past an hour, as a length is written: "1 h 12 min left", "2 h left"', () => {
  assert.equal(timeLeftText(0, 60 * 60), '1 h left');
  assert.equal(timeLeftText(600, 600 + 72 * 60), '1 h 12 min left');
  assert.equal(timeLeftText(30, 30 + 119 * 60 + 1), '2 h left');
  assert.equal(timeLeftText(0, 2 * 3600 + 5 * 60), '2 h 5 min left');
});

test('finished, or no length to count from: no time left', () => {
  assert.equal(timeLeftText(1800, 1800), '');
  assert.equal(timeLeftText(1900, 1800), '');
  assert.equal(timeLeftText(300, 0), '');
});

test('a continue watching card: "24 min left", an episode "S01E03 · 24 min left"', () => {
  assert.equal(continueLine({ type: 'movie', position_sec: 1020, duration_sec: 2460 }), '24 min left');
  assert.equal(
    continueLine({ type: 'episode', season_number: 1, episode_number: 3, position_sec: 1020, duration_sec: 2460 }),
    'S01E03 · 24 min left',
  );
  // A file of two episodes keeps its code.
  assert.equal(
    continueLine({ type: 'episode', season_number: 3, episode_number: 18, episodeEnd: 19, position_sec: 0, duration_sec: 600 }),
    'S03E18–19 · 10 min left',
  );
});

test("the still: an episode's still or a title's backdrop; without one the poster whole, never stretched; without either the placeholder", () => {
  assert.deepEqual(stillOf({ backdrop_url: '/b.jpg', poster_url: '/p.jpg' }), { src: '/b.jpg', fit: 'cover' });
  assert.deepEqual(stillOf({ poster_url: '/p.jpg' }), { src: '/p.jpg', fit: 'contain' });
  assert.deepEqual(stillOf({ backdrop_url: '', poster_url: '' }), { src: '', fit: 'cover' });
  assert.deepEqual(stillOf({}), { src: '', fit: 'cover' });
});

test('4.C11: continue watching and next up are rows of 16:9 stills; the other rows keep their posters', () => {
  const home = readFileSync(new URL('../components/sections/HomeSection.tsx', import.meta.url), 'utf8');
  const rows = [...home.matchAll(/<MediaRow\s+title=\{HOME_ROWS\.(\w+)\}([\s\S]*?)\/>/g)].map((m) => [m[1], /\bstills\b/.test(m[2])]);
  assert.deepEqual(Object.fromEntries(rows), {
    continueWatching: true,
    nextUp: true,
    recentMovies: false,
    recentShows: false,
    topRated: false,
  });
  // The card: the still and how it fills the frame, the time left under the
  // name in continue watching; no year or rating.
  assert.match(home, /image: picture\.src,\s*still: picture\.fit,\s*caption: it\.up_next \? undefined : continueLine\(it\),/);
  const cw = home.slice(home.indexOf('function cwToCard'), home.indexOf('interface HomeSectionProps'));
  assert.doesNotMatch(cw, /year:|rating:/);
  const card = readFileSync(new URL('../components/MediaCard.tsx', import.meta.url), 'utf8');
  assert.match(card, /\$\{still \? 'aspect-video bg-chino-bg-2' : 'aspect-\[2\/3\]'\}/);
  assert.match(card, /still === 'contain' \? 'object-contain' : 'object-cover'/);
});
