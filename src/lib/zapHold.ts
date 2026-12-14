// A zap card's playing while the page is held (lib/pageHold.ts): zap plays
// with sound by default, so behind the notifications' screen its card is
// paused, its time watched stops counting, and a start asked for meanwhile
// (a card still tuning) waits. When the screen closes the card plays on
// from where it stopped, with the sound as it was; one that was not
// playing stays as it was.

import type { HoldableMedia } from './pageHold.ts';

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
  /** The card stops being fed (it left the screen): nothing waits. */
  reset(): void;
}

export function zapHold(deps: ZapHoldDeps): ZapHold {
  let held = false;
  let resume: { at: number | null } | null = null;

  const play = () => {
    const v = deps.video();
    if (!v) return;
    const onRefused = () => {
      // A pause for the hold also ends a start under way: that is no refusal.
      if (held) return;
      // Zap's rule for a start the browser refuses with sound: muted, with
      // the way back to sound. Refused muted too, it stays paused.
      if (!v.muted) {
        v.muted = true;
        deps.soundRefused();
        tryPlay(v, () => v.pause());
      } else {
        v.pause();
      }
    };
    tryPlay(v, onRefused);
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
        resume = { at: v.currentTime };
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
    },
  };
}

function tryPlay(v: HoldableMedia, refused: () => void) {
  try {
    const started = v.play();
    if (started && typeof started.catch === 'function') started.catch(refused);
  } catch {
    refused();
  }
}
