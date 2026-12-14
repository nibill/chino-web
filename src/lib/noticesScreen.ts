// Where the notifications show (docs/chino, notifications 15.3, 15.4; 15.C6):
// where the web shows the phone's frame - the tabs at the foot, below 768 px
// wide, as the frame and settings' screen bar decide it (2.4.1; 2.C4 not
// built) - a screen of its own, with the back arrow, "notifications" and
// mark all read in place of the bar, and the web's tabs; where it shows the
// computer's frame, the panel under the bell. The window decides, as it
// decides the frame.
//
// The spec gives the screen no address of its own, so it is a step in the
// browser's history at the page's address, always pushed on top of its
// page's own step. Closing it is always one step back, which lands on the
// page as it was; forward, a reload or a way back from another page onto the
// step shows the screen again. The page under the screen stays as it is:
// a step that only adds or takes away the screen mounts nothing again.
//
// Pure: noticesScreen.test.ts drives it on a history like the browser's.

/** The width from which the web shows the computer's frame, in CSS px: the
 *  frame's `md` (tailwind), where the tabs give way to the rail. */
export const COMPUTER_FRAME_FROM = 768;

/** The media query of the phone's frame. */
export const PHONE_FRAME_QUERY = `(max-width: ${COMPUTER_FRAME_FROM - 1}px)`;

/** Whether the notifications are a screen of their own in a window this
 *  wide: where the web shows the phone's frame; else the panel. */
export function noticesAsScreen(windowWidth: number): boolean {
  return windowWidth < COMPUTER_FRAME_FROM;
}

/** The mark the screen's step in the history carries. */
export const NOTICES_STEP = 'chino:notifications';

/** The history state of the screen's step: the page's own, marked. */
export function noticesStep(state: unknown): Record<string, unknown> {
  const own = state && typeof state === 'object' ? (state as Record<string, unknown>) : {};
  return { ...own, [NOTICES_STEP]: true };
}

/** Whether a history state is the screen's step. */
export function isNoticesStep(state: unknown): boolean {
  return !!state && typeof state === 'object' && (state as Record<string, unknown>)[NOTICES_STEP] === true;
}

/** What of the browser's history the screen uses. */
export interface StepHistory {
  readonly state: unknown;
  pushState(state: unknown, unused: string): void;
  back(): void;
}

/** The screen's steps in one document's history. */
export interface NoticesHistory {
  /** Whether the step shown is the screen's. */
  isOpen(): boolean;
  /** Opens the screen: its step, on top of the page's. Never two. */
  open(): void;
  /** Closes it: one step back, to the page's own step. */
  close(): void;
  /**
   * A view was chosen (a tab, the rail). `samePlace`: it is the view at the
   * address shown, so nothing is pushed for it. With the screen open, the
   * same view closes the screen - one step back - and another view is
   * pushed on top of the screen's step, so back comes to the screen again.
   * `push` pushes the view's own step.
   */
  viewChosen(samePlace: boolean, push: () => void): void;
  /** A step back or forward came: true where only the screen came or went,
   *  at the same address, so the page under it is to stay as it is. Called
   *  once for each popstate, by whoever mounts the pages (App). */
  popped(): boolean;
}

/**
 * The screen's steps over a history and the address shown (`where`: the
 * path and the query). One for each document: a reload, or a page load onto
 * the step, makes a new one.
 */
export function noticesHistory(history: StepHistory, where: () => string): NoticesHistory {
  let shown = { at: where(), step: isNoticesStep(history.state) };
  const note = () => {
    shown = { at: where(), step: isNoticesStep(history.state) };
  };
  const self: NoticesHistory = {
    isOpen: () => isNoticesStep(history.state),
    open() {
      if (isNoticesStep(history.state)) return;
      history.pushState(noticesStep(history.state), '');
      note();
    },
    close() {
      if (isNoticesStep(history.state)) history.back();
    },
    viewChosen(samePlace, push) {
      if (samePlace) {
        self.close();
        return;
      }
      push();
      note();
    },
    popped() {
      const was = shown;
      note();
      return was.at === shown.at && was.step !== shown.step;
    },
  };
  return self;
}

let current: NoticesHistory | null = null;

/** This document's screen steps, over the browser's history. */
export function browserNoticesHistory(): NoticesHistory {
  current ??= noticesHistory(window.history, () => window.location.pathname + window.location.search);
  return current;
}

/** The least room between the screen's heading and mark all read: the
 *  bar's gap (SCREEN_BAR.bar, gap-2). */
export const MARK_GAP = 8;

/** Whether mark all read fits in the bar beside the heading: `room` is what
 *  is left between the heading's end and the bar's inner edge, measured,
 *  `width` the button's. Where it does not (the browser's text set large),
 *  it stands on a line of its own under the bar, and the heading keeps the
 *  bar whole. Half a pixel of rounding is let through. */
export function markAllReadFits(room: number, width: number): boolean {
  return room + 0.5 >= MARK_GAP + width;
}
