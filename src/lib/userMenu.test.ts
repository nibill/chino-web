// node --test (type stripping, Node >= 22.18). Excluded from the app's tsc program.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { USER_MENU_LOOK, USER_MENU_WORDS, userMenuGroups, whoIsSignedIn } from './userMenu.ts';
import { menuMove } from './actionMenu.ts';

const header = () => readFileSync(new URL('../components/Header.tsx', import.meta.url), 'utf8');
const classes = (look: string) => look.split(/\s+/);
const rem = (look: string, prefix: string) => {
  const m = classes(look).find((c) => c.startsWith(prefix));
  return m ? Number(m.match(/([\d.]+)rem/)?.[1]) : NaN;
};

test('2.C1: the menu says account, settings and sign out, in the words of 2.8', () => {
  assert.deepEqual(USER_MENU_WORDS, { account: 'account', settings: 'settings', signOut: 'sign out' });
});

test('2.C1: account and settings, then the pages in a group of their own, then sign out apart under a rule', () => {
  assert.deepEqual(userMenuGroups(0), [[{ kind: 'account' }, { kind: 'settings' }], [{ kind: 'signOut' }]]);
  assert.deepEqual(userMenuGroups(2), [
    [{ kind: 'account' }, { kind: 'settings' }],
    [{ kind: 'page', page: 0 }, { kind: 'page', page: 1 }],
    [{ kind: 'signOut' }],
  ]);
  // Sign out is in a group of its own, under a rule, with pages or without.
  for (const n of [0, 1, 4]) {
    const groups = userMenuGroups(n);
    assert.deepEqual(groups.at(-1), [{ kind: 'signOut' }], String(n));
  }
  // Every group has its rule; the menu draws them all from the groups.
  assert.ok(classes(USER_MENU_LOOK.group).includes('border-t'));
  const source = header();
  assert.match(source, /groups\.map\(\(group, g\) =>/);
  assert.match(source, /className=\{USER_MENU_LOOK\.group\}/);
});

test("2.C1: who is signed in: the name and, quieter, the email address - not said twice", () => {
  assert.deepEqual(whoIsSignedIn({ name: 'Alex Urban', email: 'alex@example.org' }), { name: 'Alex Urban', email: 'alex@example.org' });
  assert.deepEqual(whoIsSignedIn({ email: 'alex@example.org' }), { name: 'alex@example.org', email: '' });
  assert.deepEqual(whoIsSignedIn({ preferred_username: 'alex' }), { name: 'alex', email: '' });
  assert.deepEqual(whoIsSignedIn(undefined), { name: '', email: '' });
  assert.ok(classes(USER_MENU_LOOK.email).includes('text-chino-muted'));
  assert.ok(classes(USER_MENU_LOOK.name).includes('text-chino-fg'));
  const source = header();
  assert.match(source, /\{who\.name\}/);
  assert.match(source, /\{who\.email\}/);
});

test("2.C1: the keys: arrows go round, Esc back to the avatar, Tab on", () => {
  // account, settings, two pages, sign out.
  const n = userMenuGroups(2).flat().length;
  assert.equal(n, 5);
  assert.deepEqual(menuMove('ArrowDown', 4, n), { focus: 0 });
  assert.deepEqual(menuMove('ArrowUp', 0, n), { focus: 4 });
  assert.deepEqual(menuMove('Escape', 2, n), { close: 'back' });
  // The menu counts its items from the groups, so the keys reach settings.
  const source = header();
  assert.match(source, /groups\.reduce\(\(n, g\) => n \+ g\.length, 0\)/);
  assert.match(source, /menuMove\(e\.key, accountAt, accountCount\)/);
});

test('2.C1: a click outside it or on the avatar that leaves the focus nowhere puts it back on the avatar', () => {
  const source = header();
  assert.match(source, /if \(!at \|\| at === document\.body\) accountTrigger\.current\?\.focus\(\);/);
  assert.match(source, /if \(!\(e\.target as Element\)\.closest\?\.\(FOCUSABLE\)\) \{\s*e\.preventDefault\(\);\s*accountTrigger\.current\?\.focus\(\);/);
});

test("2.C1: settings opens the rail's settings view, which stays at the rail's foot", () => {
  const app = readFileSync(new URL('../components/chino/ChinoApp.tsx', import.meta.url), 'utf8');
  assert.equal(app.match(/<Header onSettings=\{\(\) => changeSection\('settings'\)\} \/>/g)?.length, 2);
  const rail = readFileSync(new URL('../components/chino/ChinoSidebar.tsx', import.meta.url), 'utf8');
  assert.match(rail, /onSectionChange\('settings'\)/);
});

test("2.C1: the phone's sizes: at least 248 px wide (the design system: 192), up to 20 rem, items a finger high, in rem", () => {
  assert.equal(rem(USER_MENU_LOOK.sheet, 'min-w-['), 15.5);
  assert.ok(15.5 * 16 >= 192);
  assert.equal(rem(USER_MENU_LOOK.sheet, 'max-w-['), 20);
  assert.equal(rem(USER_MENU_LOOK.item, 'min-h-['), 3);
  // As high as the room under the bar, and it scrolls.
  assert.ok(classes(USER_MENU_LOOK.sheet).includes('overflow-y-auto'));
  assert.ok(classes(USER_MENU_LOOK.sheet).some((c) => c.startsWith('max-h-[') && c.includes('--chino-header')));
  // Square, as the design system's menu: no rounded corners anywhere in it.
  for (const look of Object.values(USER_MENU_LOOK)) for (const c of classes(look)) assert.doesNotMatch(c, /rounded/, c);
  assert.doesNotMatch(header().match(/role="menu"[\s\S]*?<\/header>/)?.[0] ?? '', /rounded/);
  // No size in px but the icons' and the sheet's frame.
  for (const look of Object.values(USER_MENU_LOOK)) for (const c of classes(look)) assert.doesNotMatch(c, /\d+px/, c);
});

test("2.C1: account is a person, as the phone app draws it; settings a gear; sign out an arrow leaving", () => {
  const source = header();
  assert.match(source, /import \{ Search, LogOut, Settings, User \} from 'lucide-react';/);
  assert.match(source, /<User className=\{USER_MENU_LOOK\.icon\} aria-hidden \/>\s*\{USER_MENU_WORDS\.account\}/);
  assert.match(source, /<Settings className=\{USER_MENU_LOOK\.icon\} aria-hidden \/>\s*\{USER_MENU_WORDS\.settings\}/);
  assert.match(source, /<LogOut className=\{USER_MENU_LOOK\.icon\} aria-hidden \/>\s*\{USER_MENU_WORDS\.signOut\}/);
});

test("2.C1: an addon's name wraps at the item's end, where the phone wraps it, never cut off", () => {
  for (const look of [USER_MENU_LOOK.pageTitle, USER_MENU_LOOK.pageAddon]) {
    assert.ok(classes(look).includes('break-words'), look);
    assert.ok(!classes(look).includes('truncate'), look);
  }
  assert.ok(classes(USER_MENU_LOOK.pageAddon).includes('text-chino-muted'));
  assert.ok(classes(USER_MENU_LOOK.pageAddon).includes('ml-auto'));
  // The title up to five eighths, the name the rest, so nothing reaches
  // past the menu's edge.
  assert.ok(classes(USER_MENU_LOOK.pageTitle).includes('max-w-[62.5%]'));
  assert.ok(classes(USER_MENU_LOOK.pageAddon).includes('flex-1'));
  assert.ok(classes(USER_MENU_LOOK.pageAddon).includes('min-w-0'));
  assert.ok(classes(USER_MENU_LOOK.item).includes('font-mono'));
});
