// node --test (type stripping, Node >= 22.18). Excluded from the app's tsc program.
//
// The countdown before auto-skip (docs/chino, settings 16.4.2; 16.C4): a
// select of 1 s to 15 s, 3 s at first. A value stored before - by the slider,
// an older version or by hand - keeps its meaning where it is in range, is
// read as the nearest end where it isn't, and stays stored as it was until
// the person picks another countdown.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const store = new Map<string, string>();
const events: string[] = [];
(globalThis as Record<string, unknown>).window = {
  localStorage: {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => void store.set(k, String(v)),
    removeItem: (k: string) => void store.delete(k),
  },
  dispatchEvent: (e: { type: string }) => events.push(e.type),
};
(globalThis as Record<string, unknown>).CustomEvent ??= class {
  type: string;
  constructor(type: string) {
    this.type = type;
  }
};

const { COUNTDOWN_CHOICES, DEFAULT_SETTINGS, countdownSeconds, countdownText, loadSettings, saveSettings } = await import('./settings.ts');

const KEY = 'chino:settings:v1';
const stored = () => JSON.parse(store.get(KEY) ?? 'null');
const keep = (countdownSec: unknown, more: Record<string, unknown> = {}) =>
  store.set(KEY, JSON.stringify({ binge: { enabled: true, autoSkipIntro: true, autoPlayNext: false, countdownSec }, ...more }));

beforeEach(() => {
  store.clear();
  events.length = 0;
});

test('16.4.2: the choices are 1 s to 15 s, 3 s at first', () => {
  assert.deepEqual(COUNTDOWN_CHOICES, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
  assert.deepEqual(COUNTDOWN_CHOICES.map(countdownText).slice(0, 3), ['1 s', '2 s', '3 s']);
  assert.equal(countdownText(15), '15 s');
  assert.equal(DEFAULT_SETTINGS.binge.countdownSec, 3);
  assert.equal(loadSettings().binge.countdownSec, 3);
});

test('a countdown stored in range keeps its meaning', () => {
  for (const n of [1, 3, 7, 15]) {
    keep(n);
    assert.equal(loadSettings().binge.countdownSec, n);
  }
});

test('a countdown stored outside 1 to 15 is read as the nearest end, and reading writes nothing', () => {
  for (const [kept, read] of [[20, 15], [0, 1], [-4, 1], [2.6, 3], ['7', 7], ['soon', 3], [null, 3]] as const) {
    keep(kept);
    const before = store.get(KEY);
    assert.equal(loadSettings().binge.countdownSec, read, String(kept));
    assert.equal(countdownSeconds(kept), read, String(kept));
    // Nothing written by the read.
    assert.equal(store.get(KEY), before, String(kept));
    assert.deepEqual(events, []);
  }
});

test('changing another setting leaves a countdown stored outside 1 to 15 as it was', () => {
  keep(20);
  const shown = loadSettings();
  assert.equal(shown.binge.countdownSec, 15);
  saveSettings({ ...shown, binge: { ...shown.binge, autoPlayNext: true } });
  assert.equal(stored().binge.countdownSec, 20);
  assert.equal(stored().binge.autoPlayNext, true);
  // Still read as 15.
  assert.equal(loadSettings().binge.countdownSec, 15);
});

test('picking a countdown stores it', () => {
  keep(20);
  const shown = loadSettings();
  saveSettings({ ...shown, binge: { ...shown.binge, countdownSec: 5 } });
  assert.equal(stored().binge.countdownSec, 5);
  assert.equal(loadSettings().binge.countdownSec, 5);
  // And in range, a choice is kept as picked.
  saveSettings({ ...DEFAULT_SETTINGS, binge: { ...DEFAULT_SETTINGS.binge, countdownSec: 12 } });
  assert.equal(stored().binge.countdownSec, 12);
});
