// A zap card's playing while the page is held (lib/pageHold.ts): zap plays
// with sound by default, so behind the notifications' screen its card is
// paused, its time watched stops counting, and a start asked for meanwhile
// (a card still tuning) waits. When the screen closes the card plays on
// from where it stopped, with the sound as it was; one that was not
// playing stays as it was.
//
// Every start is its own: a newer start, or the card leaving the screen,
// makes an older one's answer count for nothing. A start cut short (a new
// load, a pause) is no refusal; only the browser's autoplay rule refuses.

import { positionOf, type HoldableMedia } from './pageHold.ts';

export interface ZapVideo extends HoldableMedia {
  muted: boolean;
}

export interface ZapHoldDeps {
  /** The card's video, once it is in the page. */
  video: () => ZapVideo | null;
  /** The browser refused the sound: the card goes on muted and offers the
   *  way back to sound (ZapCard's unmute chip). */
  soundRefused: () => void;
}

export interface ZapHold {
  readonly held: boolean;
  /** Start the card playing - or, while held, once the hold ends. */
  start(): void;
  hold(): void;
  release(): void;
  /** The card stops being fed (its source changes, it left the screen):
   *  nothing waits, and a start under way no longer counts. */
  reset(): void;
  /** The unmute chip pressed: the card plays with sound. A press lets the
   *  browser play sound. */
  unmute(): void;
}

export function zapHold(deps: ZapHoldDeps): ZapHold {
  let held = false;
  let resume: { at: number | null } | null = null;
  // The start that counts; an older one's answer is let fall.
  let current = 0;

  const play = () => {
    const v = deps.video();
    if (!v) return;
    const mine = ++current;
    const counts = () => mine === current && !held;
    tryPlay(v, (err) => {
      if (!counts() || !isRefusal(err)) return;
      // Zap's rule for a start the browser refuses with sound: muted, with
      // the way back to sound. Refused muted too, it stays as the browser
      // left it, paused, and nothing is thrown.
      if (v.muted) return;
      v.muted = true;
      deps.soundRefused();
      tryPlay(v, () => undefined);
    });
  };

  return {
    get held() {
      return held;
    },
    start() {
      if (held) {
        resume = { at: null };
        return;
      }
      play();
    },
    hold() {
      if (held) return;
      held = true;
      const v = deps.video();
      if (v && !v.paused && !v.ended) {
        // A start still under way has no position of its own yet: none is
        // kept, and the card's seek on its metadata places it.
        resume = { at: positionOf(v) };
        v.pause();
      }
    },
    release() {
      if (!held) return;
      held = false;
      const r = resume;
      resume = null;
      if (!r) return;
      const v = deps.video();
      if (!v || !v.paused) return;
      if (r.at !== null && Math.abs(v.currentTime - r.at) > 0.25) v.currentTime = r.at;
      play();
    },
    reset() {
      resume = null;
      current++;
    },
    unmute() {
      const v = deps.video();
      if (!v) return;
      v.muted = false;
      if (v.paused && !held) play();
    },
  };
}

/** Zap's sound, the session's (ZapSection), not a card's: muted or not, and
 *  whether it is muted because the browser refused sound. */
export interface ZapSound {
  muted: boolean;
  refused: boolean;
}

export const ZAP_SOUND_START: ZapSound = { muted: false, refused: false };

/** The browser refused sound on a card: the session goes muted, and stays
 *  so until the person unmutes. */
export function soundWasRefused(): ZapSound {
  return { muted: true, refused: true };
}

/** The person pressed unmute: sound on every card after it, no chip. */
export function soundUnmuted(): ZapSound {
  return { muted: false, refused: false };
}

/** The unmute chip: zap has no mute button, so while the session is muted
 *  because sound was refused, the card on show offers the way back to
 *  sound - every card, until the person unmutes. */
export function unmuteChipShows(sound: ZapSound, active: boolean): boolean {
  return active && sound.muted && sound.refused;
}

/** The autoplay rule's refusal; anything else leaves the card alone. */
function isRefusal(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { name?: unknown }).name === 'NotAllowedError';
}

function tryPlay(v: HoldableMedia, failed: (err: unknown) => void) {
  try {
    const started = v.play();
    if (started && typeof started.catch === 'function') started.catch(failed);
  } catch (err) {
    failed(err);
  }
}
