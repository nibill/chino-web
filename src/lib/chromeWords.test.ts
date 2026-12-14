// node --test (type stripping, Node >= 22.18). Excluded from the app's tsc program.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BROWSE_GRID,
  BROWSE_HEADING,
  BROWSE_HEADINGS,
  DETAILS_BODY,
  DETAILS_BODY_START,
  DETAILS_DISCLOSURE,
  detailsBody,
  HOME_ROWS,
  KIND_BADGE,
  kindWord,
  PAGE_HEADING,
  QUIET_BUTTON,
  SECTION_HEADING,
  SEE_ALL,
  SEE_ALL_LOOK,
  SETTINGS_HINTS,
  SETTINGS_WORDS,
  START_PLAYBACK,
  START_PLAYBACK_BUTTON,
  UNMUTE,
  UNMUTE_LOOK,
  WATCHLIST_WORDS,
} from './chromeWords.ts';

const classes = (look: string) => look.split(/\s+/);

test("Settings' chrome in the mono face, lowercase: the heading, the sections' titles, reset to defaults, report a bug", () => {
  assert.deepEqual(SETTINGS_WORDS, {
    heading: 'settings',
    binge: 'binge watching',
    audio: 'audio',
    subtitles: 'subtitles',
    feedback: 'feedback',
    reportBug: 'report a bug',
    addons: 'addons',
    reset: 'reset to defaults',
  });
  for (const w of Object.values(SETTINGS_WORDS)) assert.equal(w, w.toLowerCase(), w);
  for (const look of [PAGE_HEADING, SECTION_HEADING, QUIET_BUTTON]) assert.ok(classes(look).includes('font-mono'), look);
});

test("the auto-skip hint says what it skips in the player's word, the intro, and never series or session", () => {
  const hint = SETTINGS_HINTS.autoSkipIntro;
  assert.equal(hint, 'Skips the intro on every episode after the first one you watch in a row.');
  assert.doesNotMatch(hint, /series|session|title sequence|click|\btap\b|automatically/i);
  // The player's button skips the intro: one word for it.
  const player = readFileSync(new URL('../components/PlayerPage.tsx', import.meta.url), 'utf8');
  assert.match(player, /'Skip Intro'/);
  // Capitals only where the sentence starts.
  assert.deepEqual(hint.match(/[A-Z]/g), ['S']);
  const settings = readFileSync(new URL('../components/sections/SettingsPage.tsx', import.meta.url), 'utf8');
  assert.match(settings, /label="Auto-skip intros"\s+help=\{SETTINGS_HINTS\.autoSkipIntro\}/);
});

test('the auto-play hint names the up next card as it reads, in sentence case, and asks no one to click', () => {
  const hint = SETTINGS_HINTS.autoPlayNext;
  assert.equal(hint, 'Starts the next episode when the credits roll. Off, the up next card waits until you play it.');
  assert.doesNotMatch(hint, /click|\btap\b|automatically/i);
  assert.doesNotMatch(hint, /Next Episode|Up Next/);
  // Capitals only where a sentence starts.
  assert.deepEqual(hint.match(/[A-Z]/g), ['S', 'O']);
  for (const m of hint.matchAll(/[A-Z]/g)) assert.ok(m.index === 0 || hint.slice(m.index - 2, m.index) === '. ', hint.slice(m.index));
  // The card it names: "Up next", its button "Play now".
  const player = readFileSync(new URL('../components/PlayerPage.tsx', import.meta.url), 'utf8');
  assert.match(player, />Up next</);
  assert.match(player, /Play now \{autoNextSec/);
  const settings = readFileSync(new URL('../components/sections/SettingsPage.tsx', import.meta.url), 'utf8');
  assert.match(settings, /help=\{SETTINGS_HINTS\.autoPlayNext\}/);
  // No hint or subtitle on the page asks to click.
  for (const m of settings.matchAll(/(?:help|subtitle)="([^"]*)"/g)) assert.doesNotMatch(m[1], /\bclick/i, m[1]);
});

test("the Watchlist page's heading and new list in the mono face, lowercase", () => {
  assert.equal(WATCHLIST_WORDS.heading, 'watchlist');
  assert.equal(WATCHLIST_WORDS.newList, 'new list');
  for (const w of Object.values(WATCHLIST_WORDS)) assert.equal(w, w.toLowerCase(), w);
});

test('the start button says "play" in the mono face, solid - never "click", on no see-through wash', () => {
  assert.equal(START_PLAYBACK, 'play');
  assert.doesNotMatch(START_PLAYBACK, /click|tap/i);
  const look = classes(START_PLAYBACK_BUTTON);
  assert.ok(look.includes('font-mono'));
  assert.ok(look.includes('bg-chino-accent'));
  // A solid fill: no opacity on it.
  for (const c of look) assert.doesNotMatch(c, /^bg-.*\/\d+$|^bg-black/, c);
});

test('"unmute" says what fits every device, in the mono face - never "Tap to unmute"', () => {
  assert.equal(UNMUTE, 'unmute');
  assert.doesNotMatch(UNMUTE, /tap|click|press/i);
  assert.ok(classes(UNMUTE_LOOK).includes('font-mono'));
  // The player's and the Zap card's say it the same way, nothing else.
  for (const file of ['../components/PlayerPage.tsx', '../components/zap/ZapCard.tsx']) {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.doesNotMatch(source, />\s*Tap to unmute\s*</i, file);
    assert.match(source, /\{UNMUTE\}/, file);
    assert.match(source, /\$\{UNMUTE_LOOK\}/, file);
  }
});

test("a title's kind in the grid's word - a show, a movie - in a badge: mono, lowercase as written, on a solid panel", () => {
  assert.equal(kindWord('series'), 'show');
  assert.equal(kindWord('Series'), 'show');
  assert.equal(kindWord('movie'), 'movie');
  // Another kind as the catalogue names it, lowercase.
  assert.equal(kindWord('music'), 'music');
  const look = classes(KIND_BADGE);
  assert.ok(look.includes('font-mono'));
  assert.ok(look.includes('whitespace-nowrap'));
  // Never capitalised by CSS.
  for (const c of look) assert.doesNotMatch(c, /^(uppercase|capitalize)$/, c);
  // A thin frame on a slightly lighter panel, solid: no see-through fill.
  assert.ok(look.includes('border') && look.includes('bg-chino-surface-2'));
  for (const c of look) assert.doesNotMatch(c, /^bg-.*\/\d+$|^bg-(white|black)/, c);
  const detail = readFileSync(new URL('../components/DetailPage.tsx', import.meta.url), 'utf8');
  assert.match(detail, /className=\{KIND_BADGE\}>\{kindWord\(data\.type\)\}/);
  assert.doesNotMatch(detail, /uppercase/);
});

test('"see all" is one word on every row, lowercase in the mono face - never "See All" beside "See all"', () => {
  assert.equal(SEE_ALL, 'see all');
  assert.ok(classes(SEE_ALL_LOOK).includes('font-mono'));
  for (const file of ['../components/MediaRow.tsx', '../components/sections/WatchlistSection.tsx']) {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.doesNotMatch(source, />\s*See [Aa]ll\s*</, file);
    assert.doesNotMatch(source, /`See [Aa]ll/, file);
  }
});

test("4.C15, 8.C3: see all is only the row's last card - nothing beside the row's name, on home and on the watchlist", () => {
  const row = readFileSync(new URL('../components/MediaRow.tsx', import.meta.url), 'utf8');
  // One see all in the row: the card at its end, as tall as a poster.
  assert.equal(row.match(/\{SEE_ALL\}<\/span>/g)?.length, 1);
  assert.equal(row.match(/onClick=\{onSeeAll\}/g)?.length, 1);
  const card = row.slice(row.indexOf('{finite && onSeeAll && items.length > 0 ? ('));
  assert.match(card, /^\{finite && onSeeAll && items\.length > 0 \? \(\s*<button[\s\S]*?aspect-\[2\/3\][\s\S]*?\{SEE_ALL\}<\/span>/);
  // The row's head holds its name alone.
  const head = row.slice(row.indexOf("<div className={part ? 'flex items-center justify-between"), row.indexOf('<div className="relative">'));
  assert.ok(head.length > 0);
  assert.doesNotMatch(head, /onSeeAll|SEE_ALL/);
  // The watchlist's rows draw no see all of their own: their last card is
  // the row's, and an empty row has none.
  const watchlist = readFileSync(new URL('../components/sections/WatchlistSection.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(watchlist, /SEE_ALL/);
});

test("4.C10: home's rows by the names of 4.9, lowercase, in the mono face", () => {
  assert.deepEqual(Object.values(HOME_ROWS), [
    'continue watching',
    'next up',
    'recently added movies',
    'recently added shows',
    'top rated',
  ]);
  const home = readFileSync(new URL('../components/sections/HomeSection.tsx', import.meta.url), 'utf8');
  // Each row takes its name from there, in that order, and no other.
  const names = [...home.matchAll(/<MediaRow\s+title=\{HOME_ROWS\.(\w+)\}/g)].map((m) => m[1]);
  assert.deepEqual(names, Object.keys(HOME_ROWS));
  assert.doesNotMatch(home, /<MediaRow\s+title="/);
  // A row's heading is in the mono face, written as its words are: never
  // capitalised by CSS.
  const media = readFileSync(new URL('../components/MediaRow.tsx', import.meta.url), 'utf8');
  const look = media.match(/export const ROW_HEADING = '([^']*)'/)?.[1] ?? '';
  assert.ok(classes(look).includes('font-mono'), look);
  for (const c of classes(look)) assert.doesNotMatch(c, /^(uppercase|capitalize)$/, c);
  assert.match(media, /<h2 className=\{ROW_HEADING\}>\{title\}<\/h2>/);
});

test("5.C6: movies and shows are headed \"movies\" and \"shows\", lowercase; their heading's size and weight as before (2.C18 open)", () => {
  assert.deepEqual(BROWSE_HEADINGS, { movie: 'movies', series: 'shows' });
  // 36 px and bold in the mono face, as the phone app and the TV app have
  // it, until 2.C18 decides every page heading's size and weight.
  const look = classes(BROWSE_HEADING);
  for (const c of ['font-mono', 'text-4xl', 'font-bold']) assert.ok(look.includes(c), c);
  for (const c of look) assert.doesNotMatch(c, /^(uppercase|capitalize|font-semibold)$|^md:text-/, c);
  for (const [file, kind] of [['MoviesSection.tsx', 'movie'], ['SeriesSection.tsx', 'series']] as const) {
    const source = readFileSync(new URL(`../components/sections/${file}`, import.meta.url), 'utf8');
    assert.match(source, new RegExp(`<h1 className=\\{BROWSE_HEADING\\}>\\{BROWSE_HEADINGS\\.${kind}\\}</h1>`), file);
    assert.doesNotMatch(source, />(Movies|Shows)</, file);
  }
});

test('5.C10: three posters to a line on a phone held upright, as many as fit at 190 px from 640 px', () => {
  const look = classes(BROWSE_GRID);
  assert.ok(look.includes('grid'));
  assert.ok(look.includes('grid-cols-3'), BROWSE_GRID);
  assert.ok(!look.includes('grid-cols-2'), BROWSE_GRID);
  assert.ok(look.includes('sm:grid-cols-[repeat(auto-fill,minmax(190px,1fr))]'), BROWSE_GRID);
  for (const file of ['MoviesSection.tsx', 'SeriesSection.tsx']) {
    const source = readFileSync(new URL(`../components/sections/${file}`, import.meta.url), 'utf8');
    assert.match(source, /<div className=\{BROWSE_GRID\}>/, file);
    assert.doesNotMatch(source, /grid-cols-/, file);
  }
});

test('square, as every frame in the design system: no rounded corners on the chrome', () => {
  for (const look of [PAGE_HEADING, SECTION_HEADING, QUIET_BUTTON, START_PLAYBACK_BUTTON]) {
    for (const c of classes(look)) assert.doesNotMatch(c, /^rounded/, c);
    // Tokens only: no see-through white washes.
    for (const c of classes(look)) assert.doesNotMatch(c, /white\/\d+/, c);
  }
});

test("the bug dialog's frame, fields and buttons are square: no rounded-xl, rounded-lg, rounded-md", () => {
  const source = readFileSync(new URL('../components/BugReportDialog.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /\brounded(-[a-z0-9]+)?\b/);
});

test('opening "details" never moves the centred block: what it opens takes no room of its own', () => {
  const body = DETAILS_BODY.split(/\s+/);
  assert.ok(body.includes('absolute') && body.includes('top-full'));
  // Centred under its summary, never wider than the screen leaves.
  assert.ok(body.includes('left-1/2') && body.includes('-translate-x-1/2'));
  assert.ok(body.some((c) => c.startsWith('max-w-[')));
  // The disclosure is what it is placed against, in the muted grey.
  assert.ok(DETAILS_DISCLOSURE.split(/\s+/).includes('relative'));
  assert.ok(DETAILS_DISCLOSURE.split(/\s+/).includes('text-chino-muted'));
  assert.equal(detailsBody('center'), DETAILS_BODY);
});

test('in a column aligned at the start, "details" opens from its left edge, in the flow - never centred on the summary and cut off', () => {
  assert.equal(detailsBody('start'), DETAILS_BODY_START);
  const body = classes(DETAILS_BODY_START);
  for (const c of ['absolute', 'left-1/2', '-translate-x-1/2', 'w-max', 'text-center']) assert.ok(!body.includes(c), c);
  assert.ok(body.includes('font-mono') && body.includes('mt-1'));
  // The search page's failure is such a column: it asks for the start.
  const search = readFileSync(new URL('../components/SearchPage.tsx', import.meta.url), 'utf8');
  assert.match(search, /flex flex-col items-start/);
  assert.match(search, /<FailureDetails [^>]*align="start"/);
  // The centred screens keep the default, the body centred on its summary.
  for (const file of ['CouldntLoad.tsx', 'StatusPage.tsx']) {
    const source = readFileSync(new URL(`../components/${file}`, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /<FailureDetails [^>]*align="start"/, file);
  }
});
