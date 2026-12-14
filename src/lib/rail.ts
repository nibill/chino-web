// The computer's rail (docs/chino, the frame, figure 2.6 and section 2.3;
// change 2.C2): the five views as icons alone, settings at its foot, the
// mark ">c" at its top. Their names, lowercase, are their tooltips and what a
// screen reader says (2.8); the rail is a navigation named "views"; the
// current view has its icon in blue and a blue bar on the rail's rule, the
// line between the rail and the page, so it never shows by colour alone. The
// lighter square means the pointer rests on an item, and nothing else.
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

/** The look of an item, current or not: the current one's icon blue, with a
 *  blue bar over the rail's rule, 16 right of the item's square (the rule is
 *  the rail's last pixel, RAIL_RULE). The lighter square is the pointer's.
 *  In forced colours a background is taken away, so the bar is drawn in the
 *  system's highlight colour there, beside the rule, which is a border then. */
export const RAIL_LOOK = {
  current: 'relative text-chino-accent hover:bg-chino-surface before:absolute before:-right-4 before:inset-y-0 before:w-0.5 before:bg-chino-accent forced-colors:before:-right-[15px] forced-colors:before:bg-[Highlight]',
  other: 'text-chino-muted hover:bg-chino-surface hover:text-white',
  /** The mark: the design system's chevron in blue, and the c of chino. */
  chevron: 'w-4 h-4 text-chino-accent',
  c: 'font-mono font-bold text-lg leading-none text-chino-text',
} as const;

/** The rule between the rail and the page: the rail's last pixel, drawn as
 *  an inset shadow, not as a border, so the column is the rail's whole 80, an
 *  item has 16 on either side, and the current view's bar can lie over it.
 *  Forced colours drop a shadow, so the rule is a border there. */
export const RAIL_RULE = 'shadow-[inset_-1px_0_0_theme(colors.chino.border)] forced-colors:border-r forced-colors:border-[CanvasText]';

/** The keyboard's focus on the mark, a view or settings: the app's ring,
 *  around the item's own square. The browser's own outline would also go
 *  around the current view's bar, which lies outside the square. */
export const RAIL_FOCUS =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-chino-cyan focus-visible:ring-offset-2 focus-visible:ring-offset-chino-bg';

/** An item's look, by whether it is the current view. */
export function railLook(current: boolean): string {
  return current ? RAIL_LOOK.current : RAIL_LOOK.other;
}
