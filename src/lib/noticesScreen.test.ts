// node --test (type stripping, Node >= 22.18). Excluded from the app's tsc program.
//
// The notifications on a phone (docs/chino, notifications 15.4; 15.C6): a
// screen of its own where the screen's short side is 600 px or less, held
// either way; the panel under the bell on a computer (15.3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isNoticesStep, noticesAsScreen, noticesStep, withoutNoticesStep } from './noticesScreen.ts';

const source = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('15.C6: a screen of its own on a phone, held either way; the panel on a computer and a tablet', () => {
  // A phone upright and sideways.
  assert.equal(noticesAsScreen(390, 844), true);
  assert.equal(noticesAsScreen(844, 390), true);
  assert.equal(noticesAsScreen(360, 780), true);
  assert.equal(noticesAsScreen(780, 360), true);
  // The short side at 600 px is still a phone's; past it, not.
  assert.equal(noticesAsScreen(600, 960), true);
  assert.equal(noticesAsScreen(601, 962), false);
  // A tablet and a computer keep the panel.
  assert.equal(noticesAsScreen(768, 1024), false);
  assert.equal(noticesAsScreen(1400, 900), false);
  assert.equal(noticesAsScreen(1280, 800), false);
});

test("the screen is a step in the browser's history at the page's address: back closes it", () => {
  const page = { 'chino:from-app': true };
  const step = noticesStep(page);
  assert.equal(isNoticesStep(step), true);
  // The page's own state is kept under the mark, and given back without it.
  assert.equal(step['chino:from-app'], true);
  assert.deepEqual(withoutNoticesStep(step), page);
  assert.equal(isNoticesStep(page), false);
  assert.equal(isNoticesStep(null), false);
  assert.deepEqual(noticesStep(null), { 'chino:notifications': true });
  assert.equal(withoutNoticesStep(null), null);
});

test('15.4: on a phone the bell opens the screen - the back arrow, "notifications" and mark all read in place of the bar, the tabs staying', () => {
  const bell = source('../components/NoticesBell.tsx');
  // The bell: the screen where the device is a phone, else the panel.
  assert.match(bell, /return noticesAsScreen\(window\.screen\.width, window\.screen\.height\);/);
  assert.match(bell, /if \(asScreen\) \{\s*if \(screen\) closeScreen\(\);\s*else openScreen\(\);\s*return;\s*\}/);
  assert.match(bell, /\{open && !asScreen \? \(/);
  // Opening adds the step and asks the server again, as the panel does.
  assert.match(bell, /window\.history\.pushState\(noticesStep\(window\.history\.state\), ''\);\s*openedHere\.current = true;\s*setScreen\(true\);\s*refresh\(\);/);
  // Its back arrow takes the step back.
  assert.match(bell, /if \(openedHere\.current\) \{[\s\S]*?window\.history\.back\(\);/);
  // One list for the bell, the panel and the screen.
  assert.match(bell, /export function NoticesProvider[\s\S]*?const notices = useNotices\(\);/);
  assert.equal(bell.match(/useNotices\(\)/g)?.length, 1);
  const shell = source('../components/chino/ChinoApp.tsx');
  assert.match(
    shell,
    /<ScreenBar onBack=\{closeNotices\}>\s*<h1 className=\{SCREEN_BAR\.name\}>\{NOTIFICATION_WORDS\.name\}<\/h1>\s*<NoticesBarEnd \/>\s*<\/ScreenBar>/,
  );
  assert.match(shell, /if \(onNotices\) return <NoticesScreen \/>;/);
  // The tabs stay, none of them current while the screen shows.
  assert.match(shell, /const shownView = onNotices \? NO_VIEW : activeSection;/);
  assert.match(shell, /<ChinoMobileNav activeSection=\{shownView\} onSectionChange=\{changeSection\} \/>/);
  // A tab chosen leaves the screen.
  assert.match(shell, /const changeSection = \(s: string\) => \{[\s\S]*?leaveScreen\(\);/);
  // The frame holds the one list.
  assert.match(shell, /<NoticesProvider>\s*<Frame \{\.\.\.props\} \/>\s*<\/NoticesProvider>/);
});
