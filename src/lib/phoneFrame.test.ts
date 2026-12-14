// node --test (type stripping, Node >= 22.18). Excluded from the app's tsc program.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  AVATAR_SIZE,
  PHONE_LOOK,
  PHONE_TABS,
  PRODUCT_NAME,
  SCREEN_BAR,
  SEARCH_WORDS,
  currentTab,
  phoneSearchStep,
  searchOpenAtStart,
} from './phoneFrame.ts';
import { backStep, inAppEntry, markedEntry, type PageEntry } from './addonPages.ts';
import { SETTINGS_WORDS } from './chromeWords.ts';

const classes = (look: string) => look.split(/\s+/);
const remOf = (look: string, prefix: string) => Number(classes(look).find((c) => c.startsWith(prefix))?.match(/([\d.]+)rem/)?.[1]);

test('2.C3: five tabs, zap the fifth, named for a screen reader as 2.8 has them; no settings', () => {
  assert.deepEqual(PHONE_TABS.map((t) => t.name), ['home', 'movies', 'shows', 'watchlist', 'zap']);
  assert.deepEqual(PHONE_TABS.map((t) => t.id), ['home', 'movies', 'series', 'watchlist', 'zap']);
  assert.ok(!PHONE_TABS.some((t) => (t.id as string) === 'settings'));
});

test("2.C3: the current tab is blue, with a blue bar on its top edge; none while settings, search or an addon's page shows", () => {
  for (const t of PHONE_TABS) assert.equal(currentTab(t.id), t.id);
  assert.equal(currentTab('settings'), null);
  assert.equal(currentTab('search'), null);
  assert.equal(currentTab(''), null);
  const look = classes(PHONE_LOOK.tabCurrent);
  for (const c of ['text-chino-accent', 'before:absolute', 'before:top-0', 'before:inset-x-0', 'before:h-0.5', 'before:bg-chino-accent']) assert.ok(look.includes(c), c);
  assert.ok(!classes(PHONE_LOOK.tabOther).includes('text-chino-accent'));
});

test('2.C3: the bar and the tabs 56 px high on a phone, the avatar 28 px, all touched on 48 px', () => {
  // The bar's and the tabs' heights are the stylesheet's, below 768 px:
  // CSS variables the header, the tabs, an addon's page bar and zap's
  // height all read, so there is no rule in src/lib to test instead.
  const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');
  const phone = css.match(/@media not all and \(min-width: 768px\) \{[\s\S]*?\n  \}/)?.[0] ?? '';
  assert.match(phone, /--chino-header: calc\(3\.5rem \+ var\(--chino-safe-top\)\)/);
  assert.match(phone, /--chino-bottom-bar: calc\(3\.5rem \+ var\(--chino-safe-bottom\)\)/);
  assert.equal(AVATAR_SIZE.phone, 28);
  assert.equal(AVATAR_SIZE.computer, 36);
  for (const look of [PHONE_LOOK.touch]) {
    assert.equal(remOf(look, 'min-w-['), 3);
    assert.equal(remOf(look, 'min-h-['), 3);
  }
  assert.equal(remOf(PHONE_LOOK.tab, 'min-h-['), 3);
  assert.equal(remOf(PHONE_LOOK.product, 'min-h-['), 3);
});

test('2.C3: chino, led by the chevron in blue; the search an icon named "search"', () => {
  assert.equal(PRODUCT_NAME, 'chino');
  assert.ok(classes(PHONE_LOOK.chevron).includes('text-chino-accent'));
  assert.ok(classes(PHONE_LOOK.product).includes('font-mono'));
  assert.equal(SEARCH_WORDS.open, 'search');
  assert.equal(SEARCH_WORDS.close, 'close search');
});

test('2.C3: the search icon opens the field, the focus in it', () => {
  for (const onSearchPage of [false, true]) {
    assert.deepEqual(phoneSearchStep('icon', onSearchPage), { open: true, empty: false, leave: false, focus: 'field' });
  }
});

test('2.C3: on another page the back arrow closes the field and empties it, the focus back on the search icon', () => {
  assert.deepEqual(phoneSearchStep('back', false), { open: false, empty: true, leave: false, focus: 'icon' });
});

test("2.C3: on the search's page the back arrow closes the search and the page returns as it was (9.4.1, 9.6.2)", () => {
  assert.deepEqual(phoneSearchStep('back', true), { open: false, empty: false, leave: true, focus: null });
});

test('2.C3: a tab chosen closes the search and empties the field, the focus left on the tab, on any page (9.6.2)', () => {
  for (const onSearchPage of [false, true]) {
    assert.deepEqual(phoneSearchStep('tab', onSearchPage), { open: false, empty: true, leave: false, focus: null });
  }
});

test("2.C3: the field is open from the start only on the search's page, with its words", () => {
  assert.equal(searchOpenAtStart(true, 'sin'), true);
  assert.equal(searchOpenAtStart(true, '  '), false);
  assert.equal(searchOpenAtStart(false, 'sin'), false);
  assert.equal(searchOpenAtStart(false, ''), false);
});

test('2.C5: settings on a phone - the back arrow and "settings" in place of the bar, the tabs stay; a computer keeps the bar', () => {
  // The bar: below md alone, the bar's height, the back arrow on 48 px named
  // "back", the screen's name in the mono face.
  const bar = classes(SCREEN_BAR.bar);
  for (const c of ['md:hidden', 'h-[var(--chino-header)]']) assert.ok(bar.includes(c), c);
  for (const c of ['w-12', 'h-12']) assert.ok(classes(SCREEN_BAR.backButton).includes(c), c);
  assert.equal(SCREEN_BAR.back, 'back');
  assert.ok(classes(SCREEN_BAR.name).includes('font-mono'));
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
  const shell = read('../components/chino/ChinoApp.tsx');
  // On settings the frame's header is there from md on only, and the bar
  // says "settings"; its back arrow leaves the way settings was reached.
  assert.match(shell, /const onSettings = !onPage && activeSection === 'settings';/);
  assert.match(shell, /<ScreenBar onBack=\{leavePage\}>\s*<h1 className=\{SCREEN_BAR\.name\}>\{SETTINGS_WORDS\.heading\}<\/h1>\s*<\/ScreenBar>/);
  assert.match(shell, /\{screenBar \? \(\s*<>[\s\S]*?<div className="hidden md:block">\s*<Header [\s\S]*?\/>\s*<\/div>\s*\{screenBar\}/);
  assert.match(shell, /if \(onSettings\) markEntry\(\);/);
  // The tabs stay.
  assert.match(shell, /<ChinoMobileNav activeSection=\{activeSection\} onSectionChange=\{changeSection\} \/>/);
  assert.equal(SETTINGS_WORDS.heading, 'settings');
  // The page's own heading is the computer's.
  const page = read('../components/sections/SettingsPage.tsx');
  assert.match(page, /<h1 className=\{`hidden md:block \$\{PAGE_HEADING\}`\}>\{SETTINGS_WORDS\.heading\}<\/h1>/);
  // An addon's page has the same bar.
  assert.match(read('../components/addons/AddonPage.tsx'), /<ScreenBar onBack=\{leave\}>/);
});

test('2.C5: back from settings opened in the app goes one step back; opened from elsewhere, home', () => {
  const entry = (state: unknown, more: Partial<PageEntry> = {}): PageEntry => ({
    state,
    referrer: '',
    here: 'https://media.example.org/settings',
    base: '',
    loadedAt: '/movies',
    navigation: 'navigate',
    entries: 3,
    ...more,
  });
  // A view the app pushes says it was reached from the app.
  assert.equal(backStep(entry(inAppEntry())), 'back');
  assert.equal(markedEntry(entry(inAppEntry())), null);
  // Settings loaded at its own address, from nowhere: home.
  assert.equal(backStep(entry(null, { loadedAt: '/settings', entries: 1 })), 'home');
});
