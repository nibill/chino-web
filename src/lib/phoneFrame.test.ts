// node --test (type stripping, Node >= 22.18). Excluded from the app's tsc program.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  AVATAR_SIZE,
  PHONE_LOOK,
  PHONE_TABS,
  PRODUCT_NAME,
  SEARCH_WORDS,
  currentTab,
  phoneSearchStep,
  searchOpenAtStart,
} from './phoneFrame.ts';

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
