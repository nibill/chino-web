// The page held under the notifications' screen (15.C6): what plays pauses
// and plays on, what was paused stays paused, zap's card holds itself, and a
// play the browser refuses throws nothing and shows nothing as playing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HELD_MEDIA_SELECTOR, HOLDS_ITSELF, heldClock, holdMedia, pageHoldStore, releaseMedia } from './pageHold.ts';
import { ZAP_SOUND_START, soundUnmuted, soundWasRefused, unmuteChipShows, zapHold, type ZapSound } from './zapHold.ts';

/** A media element as the browser runs it, with its autoplay rule: `allow`
 *  says whether a play() now is let through. */
class Media {
  paused = true;
  ended = false;
  muted = false;
  isConnected = true;
  currentTime = 0;
  readyState = 4;
  plays = 0;
  pauses = 0;
  allow: (m: Media) => boolean = () => true;
  play(): Promise<void> {
    this.plays++;
    if (!this.allow(this)) return Promise.reject(new DOMException('not allowed', 'NotAllowedError'));
    this.paused = false;
    return Promise.resolve();
  }
  pause() {
    this.pauses++;
    this.paused = true;
  }
  /** Time passing while it plays. */
  tick(s: number) {
    if (!this.paused) this.currentTime += s;
  }
}

const settle = () => new Promise((r) => setTimeout(r, 0));

test('15.C6: what plays is paused as the screen opens and plays on from there as it closes', async () => {
  const film = new Media();
  await film.play();
  film.tick(42);
  const held = holdMedia([film]);
  assert.equal(film.paused, true);
  film.currentTime = 50; // a seek behind the screen (a stream catching up)
  releaseMedia(held);
  await settle();
  assert.equal(film.paused, false);
  assert.equal(film.currentTime, 42);
});

test('15.C6: one the person had paused, or that had ended, stays as it was', async () => {
  const paused = new Media();
  paused.currentTime = 10;
  const ended = new Media();
  ended.ended = true;
  const playing = new Media();
  await playing.play();
  const held = holdMedia([paused, ended, playing]);
  assert.deepEqual(held.map((h) => h.media), [playing]);
  releaseMedia(held);
  await settle();
  assert.equal(paused.paused, true);
  assert.equal(paused.plays, 0);
  assert.equal(ended.plays, 0);
  assert.equal(playing.paused, false);
});

test('15.C6: a resume the browser refuses throws nothing and leaves the element paused', async () => {
  const film = new Media();
  await film.play();
  const held = holdMedia([film]);
  film.allow = () => false;
  assert.doesNotThrow(() => releaseMedia(held));
  await settle();
  assert.equal(film.paused, true);
  // One whose play() throws outright, as old browsers do.
  const old = new Media();
  await old.play();
  const heldOld = holdMedia([old]);
  old.play = () => {
    throw new Error('refused');
  };
  assert.doesNotThrow(() => releaseMedia(heldOld));
  assert.equal(old.paused, true);
});

test('15.C6: one that left the page meanwhile is not played again', async () => {
  const film = new Media();
  await film.play();
  const held = holdMedia([film]);
  film.isConnected = false;
  releaseMedia(held);
  await settle();
  assert.equal(film.paused, true);
});

test("15.C6: the page's pass leaves zap's videos to zap", () => {
  assert.equal(HELD_MEDIA_SELECTOR, `video:not([${HOLDS_ITSELF}]), audio:not([${HOLDS_ITSELF}])`);
  const card = readFileSync(new URL('../components/zap/ZapCard.tsx', import.meta.url), 'utf8');
  assert.match(card, /ref=\{videoRef\}\s*\{\.\.\.\{ \[HOLDS_ITSELF\]: '' \}\}/);
  assert.doesNotMatch(card, /v\.play\(\)/, 'every start of a zap card goes through its hold');
});

/** A zap card: its video and the state the card shows. */
function zapCard() {
  const video = new Media();
  const shown = { muted: false, unmuteChip: false };
  const hold = zapHold({
    video: () => video,
    soundRefused: () => {
      shown.muted = true;
      shown.unmuteChip = true;
    },
  });
  return { video, shown, hold };
}

test('15.C6: zap - the playing card pauses on open and plays on with its sound on close', async () => {
  const { video, shown, hold } = zapCard();
  hold.start();
  await settle();
  video.tick(30);
  hold.hold();
  assert.equal(video.paused, true);
  assert.equal(video.muted, false);
  video.tick(5);
  hold.release();
  await settle();
  assert.equal(video.paused, false);
  assert.equal(video.currentTime, 30);
  assert.equal(video.muted, false);
  assert.deepEqual(shown, { muted: false, unmuteChip: false });
});

test('15.C6: zap - a card still tuning as the screen opens waits for it to close', async () => {
  const { video, hold } = zapCard();
  hold.hold();
  hold.start(); // the stream's start comes while the screen shows
  await settle();
  assert.equal(video.paused, true);
  assert.equal(video.plays, 0);
  hold.release();
  await settle();
  assert.equal(video.paused, false);
});

test('15.C6: zap - a card that was not playing stays paused on close', async () => {
  const { video, hold } = zapCard();
  hold.hold();
  hold.release();
  await settle();
  assert.equal(video.plays, 0);
  assert.equal(video.paused, true);
  // And a card that left the screen meanwhile is not started.
  const other = zapCard();
  other.hold.start();
  await settle();
  other.hold.hold();
  other.hold.reset();
  other.hold.release();
  await settle();
  assert.equal(other.video.paused, true);
});

test('15.C6: zap - the pause for the hold is no refusal: the sound stays on', async () => {
  const { video, shown, hold } = zapCard();
  // A start under way that the hold's pause ends (the browser rejects it).
  let reject: (e: unknown) => void = () => undefined;
  video.play = function () {
    this.plays++;
    this.paused = false;
    return new Promise<void>((_, r) => {
      reject = r;
    });
  };
  hold.start();
  hold.hold();
  reject(new DOMException('interrupted by pause', 'AbortError'));
  await settle();
  assert.equal(video.muted, false);
  assert.deepEqual(shown, { muted: false, unmuteChip: false });
});

test('15.C6: zap - a resume refused with sound goes on muted with the unmute chip; refused muted too, it stays paused', async () => {
  const { video, shown, hold } = zapCard();
  hold.start();
  await settle();
  hold.hold();
  video.allow = (m) => m.muted; // the browser's rule: no sound without a gesture
  hold.release();
  await settle();
  assert.equal(video.paused, false);
  assert.equal(video.muted, true);
  assert.deepEqual(shown, { muted: true, unmuteChip: true });

  const second = zapCard();
  second.hold.start();
  await settle();
  second.hold.hold();
  second.video.allow = () => false;
  assert.doesNotThrow(() => second.hold.release());
  await settle();
  assert.equal(second.video.paused, true);
});

test('15.C6: zap - the time behind the screen is not counted as watched', () => {
  let now = 0;
  const clock = heldClock(() => now);
  now = 10_000;
  clock.hold();
  now = 70_000;
  assert.equal(clock.elapsed(), 10_000);
  clock.release();
  now = 75_000;
  assert.equal(clock.elapsed(), 15_000);
  // A card that became the one shown while the screen already showed.
  const late = heldClock(() => now, true);
  now = 80_000;
  assert.equal(late.elapsed(), 0);
});

test('15.C6: the hold tells its listeners once per change', () => {
  const hold = pageHoldStore();
  const seen: boolean[] = [];
  const stop = hold.subscribe((h) => seen.push(h));
  hold.set(true);
  hold.set(true);
  hold.set(false);
  stop();
  hold.set(true);
  assert.deepEqual(seen, [true, false]);
  assert.equal(hold.held, true);
});

/** A start the browser has not answered yet: play() as a browser runs it -
 *  paused is false at once, and the promise settles later. */
function pendingStarts(video: Media) {
  const starts: { resolve: () => void; reject: (name: string) => void }[] = [];
  video.play = function () {
    this.plays++;
    this.paused = false;
    return new Promise<void>((resolve, reject) => {
      starts.push({ resolve, reject: (name) => reject(new DOMException(name, name)) });
    });
  };
  return starts;
}

test('15.C6: zap - a card still starting as the screen opens plays on from its zap point, not from 0:00', async () => {
  const { video, hold } = zapCard();
  const starts = pendingStarts(video);
  video.readyState = 0; // no metadata yet: its position reads 0
  hold.start();
  hold.hold(); // the screen opens while the start is under way
  assert.equal(video.paused, true);
  starts[0].reject('AbortError'); // the hold's pause cuts it short
  // Behind the screen the metadata arrive and the card seeks to its point.
  video.readyState = 1;
  video.currentTime = 20;
  hold.release();
  await settle();
  assert.equal(video.currentTime, 20);
  assert.equal(video.paused, false);
  assert.equal(video.muted, false);
});

test("15.C6: the page's media without metadata is not sent back to 0:00 either", async () => {
  const film = new Media();
  pendingStarts(film);
  film.readyState = 0;
  void film.play();
  const held = holdMedia([film]);
  assert.equal(held[0].at, null);
  film.readyState = 1;
  film.currentTime = 12;
  releaseMedia(held);
  assert.equal(film.currentTime, 12);
});

test('zap: an older start cut short counts for nothing - the newer one plays, nothing muted or paused', async () => {
  for (const muted of [true, false]) {
    const { video, shown, hold } = zapCard();
    video.muted = muted;
    shown.muted = muted;
    const starts = pendingStarts(video);
    hold.start(); // A: the card's first source
    hold.reset(); // its source changes (the point re-rolled on mount)
    hold.start(); // B
    starts[1].resolve();
    starts[0].reject('AbortError'); // A's answer comes last
    await settle();
    assert.equal(video.paused, false, `muted ${muted}: B plays`);
    assert.equal(video.pauses, 0);
    assert.equal(video.muted, muted);
    assert.deepEqual(shown, { muted, unmuteChip: false });
  }
});

test('zap: a start cut short with sound on is no refusal - nothing is muted, no chip', async () => {
  const { video, shown, hold } = zapCard();
  const starts = pendingStarts(video);
  hold.start();
  starts[0].reject('AbortError');
  await settle();
  assert.equal(video.muted, false);
  assert.deepEqual(shown, { muted: false, unmuteChip: false });
  assert.equal(video.pauses, 0);
});

test('zap: refused with sound - muted, the chip, and it plays; refused muted - it stays paused, nothing thrown', async () => {
  const loud = zapCard();
  loud.video.allow = (m) => m.muted;
  loud.hold.start();
  await settle();
  assert.equal(loud.video.paused, false);
  assert.equal(loud.video.muted, true);
  assert.deepEqual(loud.shown, { muted: true, unmuteChip: true });

  const quiet = zapCard();
  quiet.video.muted = true;
  quiet.video.allow = () => false;
  assert.doesNotThrow(() => quiet.hold.start());
  await settle();
  assert.equal(quiet.video.paused, true);
  assert.equal(quiet.video.plays, 1);
  assert.deepEqual(quiet.shown, { muted: false, unmuteChip: false });
});

test('zap: a refusal that answers after the card left the screen does nothing', async () => {
  const { video, shown, hold } = zapCard();
  const starts = pendingStarts(video);
  hold.start();
  hold.reset();
  starts[0].reject('NotAllowedError');
  await settle();
  assert.equal(video.muted, false);
  assert.deepEqual(shown, { muted: false, unmuteChip: false });
});

/** A zap session: the session's sound, five cards, the card on show. The
 *  browser refuses sound until a press, when `refuses` is set. */
function zapSession(refuses: boolean) {
  let sound: ZapSound = ZAP_SOUND_START;
  let pressed = false;
  const cards = [0, 1, 2, 3, 4].map(() => {
    const video = new Media();
    video.allow = (m) => m.muted || !refuses || pressed;
    const hold = zapHold({ video: () => video, soundRefused: () => (sound = soundWasRefused()) });
    return { video, hold };
  });
  let active = -1;
  const show = async (i: number) => {
    if (active >= 0) {
      cards[active].hold.reset();
      cards[active].video.pause();
    }
    active = i;
    // ZapCard: the session's sound on the video, then its start.
    cards[i].video.muted = sound.muted;
    cards[i].hold.start();
    await settle();
  };
  const chips = () => cards.map((_, i) => unmuteChipShows(sound, i === active));
  const press = async () => {
    pressed = true;
    sound = soundUnmuted();
    cards[active].hold.unmute();
    await settle();
  };
  return { cards, show, chips, press, sound: () => sound };
}

test('zap: refused sound - the card on show offers unmute, every card, until it is pressed', async () => {
  const z = zapSession(true);
  await z.show(0);
  assert.deepEqual(z.chips(), [true, false, false, false, false]);
  assert.equal(z.cards[0].video.paused, false);
  for (const i of [1, 2]) {
    await z.show(i);
    assert.equal(z.cards[i].video.paused, false, `card ${i + 1} plays`);
    assert.equal(z.cards[i].video.muted, true);
    assert.deepEqual(z.chips(), [0, 1, 2, 3, 4].map((j) => j === i), `chip on card ${i + 1} only`);
  }
  await z.press(); // on card 3
  assert.equal(z.cards[2].video.muted, false);
  assert.equal(z.cards[2].video.paused, false);
  assert.deepEqual(z.chips(), [false, false, false, false, false]);
  await z.show(3);
  assert.equal(z.cards[3].video.muted, false);
  assert.equal(z.cards[3].video.paused, false);
  assert.deepEqual(z.chips(), [false, false, false, false, false]);
});

test('zap: a session never refused shows no chip anywhere', async () => {
  const z = zapSession(false);
  for (const i of [0, 1, 2, 3, 4]) {
    await z.show(i);
    assert.equal(z.cards[i].video.muted, false);
    assert.equal(z.cards[i].video.paused, false);
    assert.ok(z.chips().every((c) => !c));
  }
  assert.deepEqual(z.sound(), ZAP_SOUND_START);
});

test('zap: unmute on a card the browser left paused plays it with sound', async () => {
  const { video, hold } = zapCard();
  video.muted = true;
  hold.unmute();
  await settle();
  assert.equal(video.muted, false);
  assert.equal(video.paused, false);
});
