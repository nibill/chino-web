// The computer's rail (docs/chino, the frame, figure 2.6 and section 2.3;
// change 2.C2): the five views as icons alone, settings at its foot, the
// mark ">c" at its top. Their names, lowercase, are their tooltips and what a
// screen reader says (2.8); the rail is a navigation named "views"; the
// current view keeps its blue icon on the lighter square and gets a blue bar
// on the square's left edge, so it never shows by colour alone.
//
// Pure: rail.test.ts runs it under node --test.

/** The rail's views, in their order, each with its name (2.8). `id` is the
 *  view's. */
export const RAIL_VIEWS = [
  { id: 'home', name: 'home' },
  { id: 'movies', name: 'movies' },
  { id: 'series', name: 'shows' },
  { id: 'watchlist', name: 'watchlist' },
  { id: 'zap', name: 'zap' },
] as const;

/** The rail's words (2.8). */
export const RAIL_WORDS = {
  /** The rail, for screen readers. */
  rail: 'views',
  /** The gear at its foot. */
  settings: 'settings',
  /** The mark ">c": its tooltip and its name for screen readers. */
  mark: 'chino, home',
} as const;

/** The look of an item, current or not: the current one's icon blue on the
 *  lighter square, with a blue bar on the square's left edge. */
export const RAIL_LOOK = {
  current: 'relative bg-chino-surface text-chino-accent before:absolute before:left-0 before:inset-y-0 before:w-0.5 before:bg-chino-accent',
  other: 'text-chino-muted hover:bg-chino-surface hover:text-white',
  /** The mark: the design system's chevron in blue, and the c of chino. */
  chevron: 'w-4 h-4 text-chino-accent',
  c: 'font-mono font-bold text-lg leading-none text-chino-text',
} as const;

/** An item's look, by whether it is the current view. */
export function railLook(current: boolean): string {
  return current ? RAIL_LOOK.current : RAIL_LOOK.other;
}
