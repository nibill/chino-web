// node --test (type stripping, Node >= 22.18). Excluded from the app's tsc program.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RAIL_FOCUS, RAIL_LOOK, RAIL_RULE, RAIL_VIEWS, RAIL_WORDS, railLook } from './rail.ts';

const rail = () => readFileSync(new URL('../components/chino/ChinoSidebar.tsx', import.meta.url), 'utf8');
const classes = (look: string) => look.split(/\s+/);

test('2.C2: the names lowercase, as tooltips and for screen readers: home, movies, shows, watchlist, zap, settings', () => {
  assert.deepEqual(RAIL_VIEWS.map((v) => v.name), ['home', 'movies', 'shows', 'watchlist', 'zap']);
  assert.deepEqual(RAIL_VIEWS.map((v) => v.id), ['home', 'movies', 'series', 'watchlist', 'zap']);
  assert.equal(RAIL_WORDS.settings, 'settings');
  const source = rail();
  assert.match(source, /aria-label=\{item\.name\}\s+title=\{item\.name\}/);
  assert.match(source, /aria-label=\{RAIL_WORDS\.settings\}\s+title=\{RAIL_WORDS\.settings\}/);
  // Nothing capitalised is left: "Home" to "Settings".
  assert.doesNotMatch(source, /(?:label|title)[:=] ?['"](?:Home|Movies|Shows|Watchlist|Zap|Settings)['"]/);
});

test('2.C2: the rail is a navigation named "views"', () => {
  assert.equal(RAIL_WORDS.rail, 'views');
  assert.match(rail(), /<nav\s+ref=\{navRef\}\s+aria-label=\{RAIL_WORDS\.rail\}/);
});

test('2.C2: the current view has its icon in blue and a blue bar on the rail\'s rule, and no lighter square of its own', () => {
  const current = classes(railLook(true));
  for (const c of ['text-chino-accent', 'relative', 'before:absolute', 'before:-right-4', 'before:inset-y-0', 'before:w-0.5', 'before:bg-chino-accent']) {
    assert.ok(current.includes(c), c);
  }
  // The lighter square is the pointer's: at rest the current view has none,
  // and its bar is no longer inside the square's left edge.
  assert.ok(!current.includes('bg-chino-surface'));
  assert.ok(current.includes('hover:bg-chino-surface'));
  assert.ok(classes(railLook(false)).includes('hover:bg-chino-surface'));
  assert.ok(!current.some((c) => /^before:(left|-left)-/.test(c)));
  for (const c of classes(railLook(false))) assert.doesNotMatch(c, /accent/, c);
  const source = rail();
  // The rule is the rail's last pixel and no border: the column is the
  // rail's whole 80, so the bar, 16 right of a 48 square that starts at 16,
  // lies over the rule (78 to 80).
  assert.ok(classes(RAIL_RULE).includes('shadow-[inset_-1px_0_0_theme(colors.chino.border)]'));
  assert.ok(!classes(RAIL_RULE).includes('border-r'));
  assert.match(source, /<aside className=\{`w-20 bg-chino-bg \$\{RAIL_RULE\} flex-col h-full hidden md:flex`\}>/);
  assert.doesNotMatch(source, /<aside[^>]*border-r/);
  assert.match(source, /className="flex-1 min-h-0 overflow-y-auto px-4 pt-4 /);
  assert.match(source, /<div className="shrink-0 p-4">/);
  // The views and settings alike; told to screen readers as the current page.
  assert.match(source, /className=\{`\$\{cellBase\} \$\{railLook\(isActive\)\}`\}/);
  assert.match(source, /className=\{`\$\{cellBase\} \$\{railLook\(activeSection === 'settings'\)\}`\}/);
  assert.equal(source.match(/aria-current=\{[^}]*'page' : undefined\}/g)?.length, 2);
});

test('2.C2: the keyboard\'s focus rings the item\'s square, not the bar beside it', () => {
  // The browser's own outline (auto) goes around the item and its bar; the
  // app's ring is a shadow on the item's box, and the outline that stays is
  // the transparent one forced colours make visible.
  const focus = classes(RAIL_FOCUS);
  for (const c of ['focus:outline-none', 'focus-visible:ring-2', 'focus-visible:ring-chino-cyan', 'focus-visible:ring-offset-2', 'focus-visible:ring-offset-chino-bg']) {
    assert.ok(focus.includes(c), c);
  }
  // The mark, the views and settings all take it, through the one cell shape.
  const source = rail();
  assert.match(source, /const cellBase =\s+`[^`]*\$\{RAIL_FOCUS\}`;/);
  assert.equal(source.match(/className=\{`\$\{cellBase\} /g)?.length, 3);
  // The ring needs 4 px around the square (2 of gap, 2 of ring), also where
  // the views' column scrolls, on a phone held sideways: 4 px of room under
  // the last view, and a view scrolled into sight stops 4 px from the
  // column's edge, whether the browser's focus or the app scrolled it.
  assert.match(source, /className="flex-1 min-h-0 overflow-y-auto px-4 pt-4 pb-1 scroll-py-1 space-y-2 /);
});

test('2.C2: in forced colours the rule is a border and the current view\'s bar the highlight colour', () => {
  // Forced colours drop shadows and take backgrounds away: without these the
  // rail has no rule and the current view no mark of its own.
  const rule = classes(RAIL_RULE);
  assert.ok(rule.includes('forced-colors:border-r'));
  assert.ok(rule.includes('forced-colors:border-[CanvasText]'));
  const current = classes(railLook(true));
  assert.ok(current.includes('forced-colors:before:bg-[Highlight]'));
  // The border takes the column's last pixel there, so the bar lies beside it.
  assert.ok(current.includes('forced-colors:before:-right-[15px]'));
  for (const c of classes(railLook(false))) assert.doesNotMatch(c, /forced-colors/, c);
});

test('2.C2: the mark ">c", drawn with the chevron, leads home; its tooltip and name "chino, home"', () => {
  assert.equal(RAIL_WORDS.mark, 'chino, home');
  const source = rail();
  assert.match(source, /\{\.\.\.linkTo\('home'\)\}\s+title=\{RAIL_WORDS\.mark\}\s+aria-label=\{RAIL_WORDS\.mark\}/);
  assert.match(source, /<ChevronRight className=\{RAIL_LOOK\.chevron\}[^>]*\/>\s*<span className=\{RAIL_LOOK\.c\} aria-hidden="true">c<\/span>/);
  assert.doesNotMatch(source, /Chino — Home|alt="Chino"/);
  assert.ok(classes(RAIL_LOOK.chevron).includes('text-chino-accent'));
  assert.ok(classes(RAIL_LOOK.c).includes('font-mono'));
});
