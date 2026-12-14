// node --test (type stripping, Node >= 22.18). Excluded from the app's tsc program.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { VIEW_PATHS, followsInApp, pathOfView, viewOfPath } from './viewAddress.ts';
import { RAIL_VIEWS } from './rail.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const press = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, defaultPrevented: false };

test('2.C6: each view and settings has an address of its own, named as the rail names it', () => {
  assert.deepEqual(VIEW_PATHS, { home: '/', movies: '/movies', series: '/shows', watchlist: '/watchlist', zap: '/zap', settings: '/settings' });
  for (const v of RAIL_VIEWS) assert.equal(pathOfView(v.id), v.id === 'home' ? '/' : `/${v.name}`);
  // No two views share one.
  assert.equal(new Set(Object.values(VIEW_PATHS)).size, 6);
});

test('2.C6: an address names its view, with a slash at its end or not; another names none', () => {
  assert.equal(viewOfPath('/movies'), 'movies');
  assert.equal(viewOfPath('/shows/'), 'series');
  assert.equal(viewOfPath('/settings'), 'settings');
  assert.equal(viewOfPath('/'), 'home');
  assert.equal(viewOfPath('/series'), null);
  assert.equal(viewOfPath('/i/demo-sintel'), null);
  assert.equal(viewOfPath('/search'), null);
  assert.equal(pathOfView('search'), null);
  assert.equal(pathOfView(''), null);
});

test('2.C6: a reload on a view opens it: the app routes each address to its view in the shell', () => {
  const app = read('../App.tsx');
  assert.match(app, /const view = viewOfPath\(path\);\s+if \(view && view !== 'home'\) return <ChinoApp initialSection=\{view\} \/>;/);
  // Choosing a view pushes its address, so back returns to the one before.
  const shell = read('../components/chino/ChinoApp.tsx');
  assert.match(shell, /const to = pathOfView\(s\);/);
  // Its entry says it was reached from the app (inAppEntry), so a screen's
  // back arrow steps back to the one before (settings on a phone, 2.C5).
  assert.match(shell, /window\.history\.pushState\(inAppEntry\(\), '', toApp\(to\)\)/);
});

test("2.C6: the rail's items are links to their views' addresses; a plain press opens the view in place", () => {
  const rail = read('../components/chino/ChinoSidebar.tsx');
  assert.doesNotMatch(rail, /<button/);
  assert.equal(rail.match(/\{\.\.\.linkTo\(/g)?.length, 3);
  assert.match(rail, /href: toApp\(VIEW_PATHS\[view\]\)/);
  assert.equal(followsInApp(press), true);
  // A new tab: the browser's.
  assert.equal(followsInApp({ ...press, metaKey: true }), false);
  assert.equal(followsInApp({ ...press, ctrlKey: true }), false);
  assert.equal(followsInApp({ ...press, button: 1 }), false);
  assert.equal(followsInApp({ ...press, defaultPrevented: true }), false);
});
