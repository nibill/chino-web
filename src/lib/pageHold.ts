// The page under the notifications' screen stays mounted (lib/noticesScreen.ts),
// out of reach: what plays on it must not go on playing out of sight, where
// the person can neither see it nor stop it (docs/chino, notifications 15.4;
// 15.C6). While the screen shows, the page is held: what played is paused,
// and when the screen closes exactly that plays on, from where it stopped.
// What the person had paused before stays paused.

/** A video or audio element, as far as the hold uses it. */
export interface HoldableMedia {
  readonly paused: boolean;
  readonly ended: boolean;
  /** False once it has left the page: it is not played again. */
  readonly isConnected?: boolean;
  /** How much it knows: below HAVE_METADATA its position is not yet its
   *  own (a start still under way reads 0). */
  readonly readyState?: number;
  currentTime: number;
  pause(): void;
  play(): Promise<void> | void;
}

/** One element the hold paused, and where: null while it had no metadata,
 *  so its own seek on the metadata holds. */
export interface HeldMedia {
  media: HoldableMedia;
  at: number | null;
}

/** HTMLMediaElement.HAVE_METADATA. */
export const HAVE_METADATA = 1;

/** Where the element stands, once it knows; else null. */
export function positionOf(m: HoldableMedia): number | null {
  return (m.readyState ?? HAVE_METADATA) >= HAVE_METADATA ? m.currentTime : null;
}

/** A start cut short - a new load, a pause, the source taken away - is no
 *  refusal: whatever cut it decides. Only the browser's autoplay rule
 *  (NotAllowedError) refuses. */
export function isInterruption(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { name?: unknown }).name === 'AbortError';
}

/** An element that holds itself, as zap's cards do (they keep their own
 *  state: the sound, the time watched), carries this attribute and is left
 *  to it. */
export const HOLDS_ITSELF = 'data-holds-itself';

/** The page's media the hold pauses: every video and audio, but those that
 *  hold themselves. */
export const HELD_MEDIA_SELECTOR = `video:not([${HOLDS_ITSELF}]), audio:not([${HOLDS_ITSELF}])`;

/** Pause what plays among `media`; return those, each with its position. One
 *  paused or ended before is not touched, so it is not played on later. */
export function holdMedia(media: Iterable<HoldableMedia>): HeldMedia[] {
  const held: HeldMedia[] = [];
  for (const m of media) {
    if (m.paused || m.ended) continue;
    held.push({ media: m, at: positionOf(m) });
    m.pause();
  }
  return held;
}

/** Play on what `holdMedia` paused, from where it stopped. One that is no
 *  longer paused (something else played it) or has left the page is left
 *  alone. A play the browser refuses (its autoplay rule) never throws:
 *  `refused` is told, by default the element is left paused, its own play
 *  control showing. */
export function releaseMedia(
  held: readonly HeldMedia[],
  refused: (media: HoldableMedia) => void = (m) => m.pause(),
): void {
  for (const { media, at } of held) {
    if (!media.paused || media.isConnected === false) continue;
    try {
      if (at !== null && Math.abs(media.currentTime - at) > 0.25) media.currentTime = at;
      const started = media.play();
      if (started && typeof started.catch === 'function') {
        started.catch((err: unknown) => {
          if (!isInterruption(err)) refused(media);
        });
      }
    } catch {
      refused(media);
    }
  }
}

type Listener = (held: boolean) => void;

/** Whether the page is held, for the parts that hold themselves (zap). */
export interface PageHold {
  readonly held: boolean;
  set(held: boolean): void;
  subscribe(listener: Listener): () => void;
}

export function pageHoldStore(): PageHold {
  let held = false;
  const listeners = new Set<Listener>();
  return {
    get held() {
      return held;
    },
    set(next) {
      if (next === held) return;
      held = next;
      for (const l of [...listeners]) l(held);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** The app's one hold: set by the frame as the notifications' screen opens
 *  and closes. */
export const pageHold: PageHold = pageHoldStore();

/** A span of time that leaves out the time held: zap counts how long a
 *  card was watched, and the time behind the screen is not watching. */
export interface HeldClock {
  /** ms since `start`, less the time held. */
  elapsed(): number;
  hold(): void;
  release(): void;
}

export function heldClock(now: () => number, heldAtStart = false): HeldClock {
  const start = now();
  let heldSince: number | null = heldAtStart ? start : null;
  let heldTotal = 0;
  return {
    elapsed() {
      const t = now();
      return t - start - heldTotal - (heldSince === null ? 0 : t - heldSince);
    },
    hold() {
      if (heldSince === null) heldSince = now();
    },
    release() {
      if (heldSince === null) return;
      heldTotal += now() - heldSince;
      heldSince = null;
    },
  };
}
