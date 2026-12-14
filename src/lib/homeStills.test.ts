// node --test (type stripping, Node >= 22.18). Excluded from the app's tsc program.
//
// Home's continue watching and next up (docs/chino, home 4.6.2, 4.9; 4.C11):
// 16:9 stills, the time left, "24 min left", "S01E03 · 24 min left".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STILL_CARD_WIDTH, continueLine, nextUpLine, stillAfter, stillOf, stillPictures, timeLeftText } from './homeStills.ts';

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

test('next up: the episode\'s code and name, "S01E02 · Gran Dillama"', () => {
  assert.equal(nextUpLine({ season_number: 1, episode_number: 2, title: 'Gran Dillama' }), 'S01E02 · Gran Dillama');
  assert.equal(nextUpLine({ season_number: 1, episode_number: 2 }), 'S01E02');
  assert.equal(nextUpLine({ title: 'Gran Dillama' }), 'Gran Dillama');
});

test("the still: an episode's still or a title's backdrop; where it has none or it doesn't load, the poster whole; then the placeholder", () => {
  const both = { backdrop_url: '/b.jpg', poster_url: '/p.jpg' };
  // Tried in order, each one that fails giving way to the next.
  const tried = [stillOf(both)];
  for (;;) {
    const next = stillAfter(stillPictures(both), tried[tried.length - 1].src);
    tried.push(next);
    if (!next.src) break;
  }
  assert.deepEqual(tried, [
    { src: '/b.jpg', fit: 'cover' },
    { src: '/p.jpg', fit: 'contain' },
    { src: '', fit: 'cover' },
  ]);
  // No backdrop: the poster whole, never stretched; nothing: the placeholder.
  assert.deepEqual(stillOf({ poster_url: '/p.jpg' }), { src: '/p.jpg', fit: 'contain' });
  assert.deepEqual(stillAfter(stillPictures({ poster_url: '/p.jpg' }), '/p.jpg'), { src: '', fit: 'cover' });
  assert.deepEqual(stillOf({ backdrop_url: '', poster_url: '' }), { src: '', fit: 'cover' });
  assert.deepEqual(stillOf({}), { src: '', fit: 'cover' });
  // A picture not of the card's never loops back to its first.
  assert.deepEqual(stillAfter(stillPictures(both), '/other.jpg'), { src: '', fit: 'cover' });
});

test('4.5: a still card is 224 px wide at every width, as figure 4.5 draws it at 1280', () => {
  // Tailwind's w-56 is 14rem, 224 px; no width of its own at any breakpoint.
  assert.deepEqual(STILL_CARD_WIDTH.split(/\s+/), ['shrink-0', 'w-56']);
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
  // Both rows' lines alike, under the name; no year or rating.
  assert.match(home, /stills: stillPictures\(it\),\s*caption: it\.up_next \? nextUpLine\(it\) : continueLine\(it\),/);
  const cw = home.slice(home.indexOf('function cwToCard'), home.indexOf('interface HomeSectionProps'));
  assert.doesNotMatch(cw, /year:|rating:/);
  const card = readFileSync(new URL('../components/MediaCard.tsx', import.meta.url), 'utf8');
  assert.match(card, /\$\{still \? 'aspect-video bg-chino-bg-2' : 'aspect-\[2\/3\]'\}/);
  // The line in the mono face, muted, as tall as the year's line beside it
  // (20 px) when it says nothing.
  assert.match(card, /<div className="mt-1 min-h-5 font-mono text-\[0\.8125rem\] leading-5 text-chino-muted truncate">\{caption\}<\/div>/);
  // A picture that doesn't load gives way to the next.
  assert.match(card, /const next = stillAfter\(stills, picture\.src\);/);
});
