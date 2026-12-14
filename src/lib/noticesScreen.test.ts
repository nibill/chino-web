// node --test (type stripping, Node >= 22.18). Excluded from the app's tsc program.
//
// The notifications on a phone (docs/chino, notifications 15.4; 15.C6): a
// screen of its own where the web shows the phone's frame, the panel under
// the bell where it shows the computer's (15.3). The screen is a step in the
// browser's history; these tests drive it on a history that behaves as the
// browser's does - entries, back, forward, reload, another page loaded and
// left - and look at what each step shows.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MARK_GAP, markAllReadFits, COMPUTER_FRAME_FROM, PHONE_FRAME_QUERY, isNoticesStep, noticesAsScreen, noticesHistory, noticesStep, type NoticesHistory } from './noticesScreen.ts';
import { SCREEN_BAR } from './phoneFrame.ts';

interface Entry {
  url: string;
  state: unknown;
  /** The document the entry belongs to: a page load makes a new one. */
  doc: number;
}

/**
 * A tab's history, as the browser keeps it, with the app in it: each page
 * load starts the app again (a new NoticesHistory), and each popstate goes to
 * the app as App gets it - the page mounted again, unless only the screen
 * came or went.
 */
class Tab {
  entries: Entry[] = [];
  at = -1;
  docs = 0;
  /** How often the page was mounted: on a load, and on a popstate that
   *  mounts it again. */
  mounts = 0;
  app!: NoticesHistory;

  constructor(url: string) {
    this.load({ url, state: null, doc: ++this.docs }, true);
  }

  get entry(): Entry {
    return this.entries[this.at];
  }

  readonly history = {
    get state(): unknown {
      return tab().entry.state;
    },
    pushState: (state: unknown) => this.push(this.entry.url, state),
    back: () => this.go(-1),
  };

  push(url: string, state: unknown) {
    this.entries.splice(this.at + 1);
    this.entries.push({ url, state, doc: this.entry.doc });
    this.at++;
  }

  /** A page load at a new address: another document, as a title's page. */
  assign(url: string) {
    this.entries.splice(this.at + 1);
    this.load({ url, state: null, doc: ++this.docs }, true);
  }

  reload() {
    this.start();
  }

  go(delta: number) {
    const to = this.at + delta;
    if (to < 0 || to >= this.entries.length) return;
    const from = this.entry.doc;
    this.at = to;
    if (this.entry.doc !== from) this.start();
    else if (!this.app.popped()) this.mounts++;
  }

  private load(entry: Entry, add: boolean) {
    if (add) {
      this.entries.push(entry);
      this.at = this.entries.length - 1;
    }
    this.start();
  }

  private start() {
    current = this;
    this.app = noticesHistory(this.history, () => this.entry.url);
    this.mounts++;
  }

  /** The screen shows. */
  get screen(): boolean {
    return this.app.isOpen();
  }

  /** A step that shows nothing new: two entries side by side at the same
   *  address, the screen on neither or on both. */
  deadSteps(): number[] {
    const dead: number[] = [];
    for (let i = 1; i < this.entries.length; i++) {
      const [a, b] = [this.entries[i - 1], this.entries[i]];
      if (a.url === b.url && isNoticesStep(a.state) === isNoticesStep(b.state)) dead.push(i);
    }
    return dead;
  }

  /** A tab chosen, as the frame chooses it (ChinoApp's changeSection). */
  choose(url: string) {
    this.app.viewChosen(url === this.entry.url, () => this.push(url, { 'chino:from-app': true }));
  }
}

let current: Tab;
const tab = () => current;

/** Opened from a view: home, then movies, the screen's page. */
function onMovies(): Tab {
  const t = new Tab('/');
  t.choose('/movies');
  return t;
}

/** After the screen closed: the page shows, no step is dead, and back goes
 *  on to the page before it. */
function closedOnto(t: Tab, url: string) {
  assert.equal(t.screen, false);
  assert.equal(t.entry.url, url);
  assert.deepEqual(t.deadSteps(), [], JSON.stringify(t.entries));
  const at = t.at;
  t.go(-1);
  assert.notEqual(t.at, at, 'back moves');
  assert.ok(t.entry.url !== url || isNoticesStep(t.entry.state), `back shows something new: ${t.entry.url}`);
}

test('15.C6: the bell opens the screen; its back arrow is one step back, to the page as it was', () => {
  const t = onMovies();
  const mounted = t.mounts;
  t.app.open();
  assert.equal(t.screen, true);
  // The bell pressed again on the step: still one step.
  t.app.open();
  assert.equal(t.entries.filter((e) => isNoticesStep(e.state)).length, 1);
  t.app.close();
  // Only the screen went: the page under it is not mounted again.
  assert.equal(t.mounts, mounted);
  closedOnto(t, '/movies');
});

test("the browser's back and forward: the screen goes and comes, the page stays; the arrow then closes it", () => {
  const t = onMovies();
  t.app.open();
  const mounted = t.mounts;
  t.go(-1);
  assert.equal(t.screen, false);
  t.go(1);
  assert.equal(t.screen, true);
  assert.equal(t.mounts, mounted);
  t.app.close();
  closedOnto(t, '/movies');
});

test('a reload on the screen shows it again; the arrow then closes it, with no dead step', () => {
  const t = onMovies();
  t.app.open();
  t.reload();
  assert.equal(t.screen, true);
  t.app.close();
  closedOnto(t, '/movies');
});

test("a title opened from a notification, then back: the screen again; the arrow then closes it", () => {
  const t = onMovies();
  t.app.open();
  t.assign('/i/demo-sintel');
  assert.equal(t.screen, false);
  t.go(-1);
  assert.equal(t.screen, true);
  t.app.close();
  closedOnto(t, '/movies');
});

test("the tab of the page under the screen closes it, one step back, with no dead step", () => {
  const t = onMovies();
  t.app.open();
  t.choose('/movies');
  closedOnto(t, '/movies');
});

test('another tab from the screen: its page on top, and back comes to the screen, the arrow then to the page', () => {
  const t = onMovies();
  t.app.open();
  t.choose('/series');
  assert.equal(t.screen, false);
  assert.equal(t.entry.url, '/series');
  t.go(-1);
  assert.equal(t.screen, true);
  assert.equal(t.entry.url, '/movies');
  t.app.close();
  closedOnto(t, '/movies');
});

test('a page loaded at its address, the bell its first press: the arrow goes back to that page', () => {
  const t = new Tab('/movies');
  t.app.open();
  t.app.close();
  assert.equal(t.screen, false);
  assert.equal(t.entry.url, '/movies');
  assert.deepEqual(t.deadSteps(), []);
});

test('a step back to another address mounts that page; one that only takes the screen away does not', () => {
  const t = onMovies();
  const mounted = t.mounts;
  t.go(-1);
  assert.equal(t.entry.url, '/');
  assert.equal(t.mounts, mounted + 1);
  t.go(1);
  t.app.open();
  const before = t.mounts;
  t.go(-1);
  assert.equal(t.mounts, before);
});

test("15.C6, 2.4.1: the screen where the web shows the phone's frame, the panel where it shows the computer's, by the window's width", () => {
  // The frame's breakpoint: settings' screen bar shows below it.
  assert.equal(COMPUTER_FRAME_FROM, 768);
  assert.ok(SCREEN_BAR.bar.split(/\s+/).includes('md:hidden'));
  assert.equal(PHONE_FRAME_QUERY, '(max-width: 767px)');
  // A phone upright, a narrow window on a computer: the phone's frame.
  for (const w of [320, 360, 390, 600, 767]) assert.equal(noticesAsScreen(w), true, String(w));
  // A phone held sideways, a tablet, a computer: the computer's frame and
  // its panel, until 2.C4 gives a phone held sideways the phone's frame.
  for (const w of [768, 844, 1024, 1280, 1400]) assert.equal(noticesAsScreen(w), false, String(w));
});

test("the step keeps the page's own state under its mark", () => {
  const step = noticesStep({ 'chino:from-app': true });
  assert.equal(isNoticesStep(step), true);
  assert.equal(step['chino:from-app'], true);
  assert.equal(isNoticesStep({ 'chino:from-app': true }), false);
  assert.equal(isNoticesStep(null), false);
  assert.deepEqual(noticesStep(null), { 'chino:notifications': true });
});

test('15.C6: mark all read stands beside the heading while it fits there, measured, else under the bar', () => {
  // At 360 with the text as set: 16 px left after the button (the shots).
  assert.equal(markAllReadFits(135 + 16 + MARK_GAP, 135), true);
  // At 320: the bar's gap exactly.
  assert.equal(markAllReadFits(135 + MARK_GAP, 135), true);
  assert.equal(markAllReadFits(135 + MARK_GAP - 0.4, 135), true);
  // The text at 200 %: the button is twice as wide as the room.
  assert.equal(markAllReadFits(120, 250), false);
  assert.equal(markAllReadFits(135 + MARK_GAP - 1, 135), false);
  // Overflowing already: no room at all.
  assert.equal(markAllReadFits(-40, 135), false);
});
