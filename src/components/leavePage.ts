// Leaving a page of the app the way it was reached (lib/addonPages.ts,
// "back"): one step back where the entry before it is a page of the app,
// else home in place of the page's entry. Shared by an addon's page and the
// search's page on a phone (2.C3, the back arrow).

import { backStep, markedEntry, type PageEntry } from '../lib/addonPages';
import { BASE_NOSLASH, toApp } from '../lib/basepath';

/** The address the document was loaded at. */
const LOADED_AT = window.location.pathname;

/** What the page's entry says of the way it was reached. */
export function pageEntry(): PageEntry {
  return {
    state: window.history.state,
    referrer: document.referrer,
    here: window.location.href,
    base: BASE_NOSLASH,
    loadedAt: LOADED_AT,
    navigation: (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type ?? null,
    entries: window.history.length,
  };
}

/** Keeps in the page's entry how it was reached, the first time it shows,
 *  before anything on it can leave. */
export function markEntry(): void {
  const marked = markedEntry(pageEntry());
  if (marked) window.history.replaceState(marked, '');
}

/** One step back, where the entry before the page's is a page of the app;
 *  else home in place of the page's entry. */
export function leavePage(): void {
  if (backStep(pageEntry()) === 'back') window.history.back();
  else window.location.replace(toApp('/'));
}
