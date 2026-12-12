// node --test (type stripping, Node >= 22.18). Excluded from the app's tsc program.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AVATAR_SIZE, PHONE_LOOK, PHONE_TABS, PRODUCT_NAME, SEARCH_WORDS, currentTab } from './phoneFrame.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const classes = (look: string) => look.split(/\s+/);
const remOf = (look: string, prefix: string) => Number(classes(look).find((c) => c.startsWith(prefix))?.match(/([\d.]+)rem/)?.[1]);

test('2.C3: five tabs, zap the fifth, named for a screen reader as 2.8 has them; no settings', () => {
  assert.deepEqual(PHONE_TABS.map((t) => t.name), ['home', 'movies', 'shows', 'watchlist', 'zap']);
  assert.deepEqual(PHONE_TABS.map((t) => t.id), ['home', 'movies', 'series', 'watchlist', 'zap']);
  const nav = read('../components/chino/ChinoMobileNav.tsx');
  assert.doesNotMatch(nav, /'settings'|\bSettings\b/);
  assert.match(nav, /PHONE_TABS\.map/);
  assert.match(nav, /aria-label=\{tab\.name\}/);
  // Icons alone: nothing written under them.
  assert.doesNotMatch(nav, /\{tab\.name\}<\//);
});

test('2.C3: the current tab is blue, with a blue bar on its top edge; none while settings or an addon\'s page shows', () => {
  assert.equal(currentTab('movies'), 'movies');
  assert.equal(currentTab('settings'), null);
  assert.equal(currentTab('search'), null);
  assert.equal(currentTab(''), null);
  const look = classes(PHONE_LOOK.tabCurrent);
  for (const c of ['text-chino-accent', 'before:absolute', 'before:top-0', 'before:inset-x-0', 'before:h-0.5', 'before:bg-chino-accent']) assert.ok(look.includes(c), c);
  assert.ok(!classes(PHONE_LOOK.tabOther).includes('text-chino-accent'));
  const nav = read('../components/chino/ChinoMobileNav.tsx');
  assert.match(nav, /aria-current=\{isActive \? 'page' : undefined\}/);
});

test('2.C3: the bar and the tabs 56 px high on a phone, the avatar 28 px, all touched on 48 px', () => {
  const css = read('../index.css');
  const phone = css.match(/@media not all and \(min-width: 768px\) \{[\s\S]*?\n  \}/)?.[0] ?? '';
  assert.match(phone, /--chino-header: calc\(3\.5rem \+ var\(--chino-safe-top\)\)/);
  assert.match(phone, /--chino-bottom-bar: calc\(3\.5rem \+ var\(--chino-safe-bottom\)\)/);
  assert.equal(AVATAR_SIZE.phone, 28);
  assert.equal(remOf(PHONE_LOOK.touch, 'min-w-['), 3);
  assert.equal(remOf(PHONE_LOOK.touch, 'min-h-['), 3);
  assert.equal(remOf(PHONE_LOOK.tab, 'min-h-['), 3);
  assert.equal(remOf(PHONE_LOOK.product, 'min-h-['), 3);
  const header = read('../components/Header.tsx');
  assert.match(header, /<Avatar size=\{AVATAR_SIZE\.phone\} className="md:hidden" \/>/);
  // The search icon, the back arrow and the avatar on 48 px; the bell its 36
  // and 6 px around it.
  assert.equal(header.match(/\$\{PHONE_LOOK\.touch\}/g)?.length, 3);
  const bell = read('../components/NoticesBell.tsx');
  assert.match(bell, /p-2 [^"]*before:absolute before:-inset-1\.5 md:before:hidden/);
  assert.match(bell, /className="relative mx-1\.5 md:mx-0"/);
});

test('2.C3: chino led by the chevron leads home; the search is an icon named "search" that opens the field across the bar', () => {
  assert.equal(PRODUCT_NAME, 'chino');
  assert.equal(SEARCH_WORDS.open, 'search');
  const header = read('../components/Header.tsx');
  assert.match(header, /<ChevronRight className=\{PHONE_LOOK\.chevron\}[^>]*\/>\s*\{PRODUCT_NAME\}/);
  assert.match(header, /onClick=\{onHome\} className=\{`md:hidden \$\{PHONE_LOOK\.product\}`\}/);
  assert.match(header, /onClick=\{openSearch\}\s+aria-label=\{SEARCH_WORDS\.open\}/);
  // Open, the field takes the bar; the rest of the bar gives way.
  assert.match(header, /\$\{searchOpen \? 'flex-1 mr-2' : 'hidden'\} md:mr-0 md:block/);
  assert.match(header, /\$\{searchOpen \? 'hidden md:flex' : 'flex'\}/);
  assert.match(header, /onClick=\{closeSearch\} aria-label=\{SEARCH_WORDS\.close\}/);
  const app = read('../components/chino/ChinoApp.tsx');
  assert.equal(app.match(/onHome=\{\(\) => changeSection\('home'\)\}/g)?.length, 2);
});
