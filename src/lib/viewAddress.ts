// An address for every view (docs/chino, the frame, section 2.3; change
// 2.C6): home, movies, shows, watchlist, zap and settings each have one of
// their own, so a reload, a link or the browser's back brings the person to
// it. The rail's items are links to them. The paths are the views' names,
// as the rail says them (2.8); home is the app's root.
//
// Pure: viewAddress.test.ts runs it under node --test.

/** Each view's path, its base taken off. `series` is the view of shows. */
export const VIEW_PATHS = {
  home: '/',
  movies: '/movies',
  series: '/shows',
  watchlist: '/watchlist',
  zap: '/zap',
  settings: '/settings',
} as const;

export type View = keyof typeof VIEW_PATHS;

/** The view a path names, a slash at its end or not; null for any other
 *  path. */
export function viewOfPath(path: string): View | null {
  const p = path.length > 1 ? path.replace(/\/+$/, '') : path;
  for (const [view, at] of Object.entries(VIEW_PATHS)) if (at === p) return view as View;
  return null;
}

/** A view's path; null for a section that has none of its own (search,
 *  which keeps its own address with its words, or an addon's page). */
export function pathOfView(view: string): string | null {
  return Object.prototype.hasOwnProperty.call(VIEW_PATHS, view) ? VIEW_PATHS[view as View] : null;
}

/** A press on a link the app follows itself: a plain one with the main
 *  button. With a modifier, or another button, the browser opens the
 *  address as it would - in a new tab, a new window. */
export function followsInApp(e: { button: number; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean; defaultPrevented: boolean }): boolean {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && !e.defaultPrevented;
}
