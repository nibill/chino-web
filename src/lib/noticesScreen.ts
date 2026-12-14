// Where the notifications show (docs/chino, notifications 15.3, 15.4; 15.C6):
// on a computer the panel under the bell, over the page; on a phone - a
// screen whose short side is 600 px or less, held either way - a screen of
// its own, with the back arrow and "notifications" in place of the bar, mark
// all read at its right, and the web's tabs.
//
// The spec gives the screen no address of its own, so it is a step in the
// browser's history at the page's address: opening it adds the step, and
// back - the screen's arrow or the browser's - takes it away and leaves the
// page as it was. A reload or forward onto that step shows the screen again.
//
// Pure: noticesScreen.test.ts runs it under node --test.

/** The longest short side a phone's screen has, in CSS px (15.C6). */
export const PHONE_SHORT_SIDE = 600;

/** Whether the notifications are a screen of their own on a screen this
 *  size, held either way; else the panel under the bell. */
export function noticesAsScreen(width: number, height: number): boolean {
  return Math.min(width, height) <= PHONE_SHORT_SIDE;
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

/** The page's own state, without the screen's mark. */
export function withoutNoticesStep(state: unknown): unknown {
  if (!isNoticesStep(state)) return state;
  const { [NOTICES_STEP]: _mark, ...own } = state as Record<string, unknown>;
  return own;
}
