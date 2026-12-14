// A fading picture is shown once it has loaded, however early its load came
// (zaentrum/chino-web#50); a new address starts over; a broken one ends at
// the placeholder.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fadeOnError, fadeOnLoad, fadeOnSeen, fadeOnSrc, fadeShowsPlaceholder, fadeStart, type FadeState } from './fadeImage.ts';

/** A picture the browser holds: complete, with a width of its own. */
const HELD = { complete: true, naturalWidth: 600 };
/** A broken picture: complete, with no width. */
const BROKEN = { complete: true, naturalWidth: 0 };
/** One still coming over the network. */
const COMING = { complete: false, naturalWidth: 0 };

/** The component as it runs: render with a src, the browser's events, the
 *  element seen after the commit. */
function picture(src: string, fallbackTitle?: string) {
  let state: FadeState = fadeStart(src);
  let retries = 0;
  return {
    render(next: string) {
      state = fadeOnSrc(state, next);
    },
    load() {
      state = fadeOnLoad(state);
    },
    error(swapped = false) {
      state = fadeOnError(state, swapped);
    },
    seen(el: { complete: boolean; naturalWidth: number }) {
      const r = fadeOnSeen(state, el);
      state = r.state;
      if (r.retry) retries++;
    },
    get shown() {
      return state.loaded && !fadeShowsPlaceholder(state, fallbackTitle);
    },
    get placeholder() {
      return fadeShowsPlaceholder(state, fallbackTitle);
    },
    get retries() {
      return retries;
    },
  };
}

test('#50: a held picture whose load comes before the effect is shown', () => {
  const p = picture('/poster-a.jpg', 'A title');
  p.load(); // the browser holds it: load before React's effects
  p.render('/poster-a.jpg'); // the component renders again: the same src
  assert.equal(p.shown, true, 'what its load said is kept');
  p.seen(HELD);
  assert.equal(p.shown, true);
});

test('#50: a held picture whose load nobody heard is shown when the element is seen', () => {
  const p = picture('/poster-a.jpg', 'A title');
  p.seen(HELD);
  assert.equal(p.shown, true);
});

test('#50: a picture over the network shows when its load comes, not before', () => {
  const p = picture('/poster-a.jpg', 'A title');
  p.seen(COMING);
  assert.equal(p.shown, false);
  p.load();
  assert.equal(p.shown, true);
});

test('#50: a changed src starts over - and shows, held or not', () => {
  const p = picture('/still-a.jpg');
  p.load();
  assert.equal(p.shown, true);
  // Over the network: hidden until its load.
  p.render('/still-b.jpg');
  assert.equal(p.shown, false);
  p.seen(COMING);
  p.load();
  assert.equal(p.shown, true);
  // Held already: its load may come before the element is seen, or not at all.
  p.render('/still-c.jpg');
  p.load();
  p.seen(HELD);
  assert.equal(p.shown, true);
  p.render('/still-d.jpg');
  p.seen(HELD);
  assert.equal(p.shown, true);
});

test('#50: a broken picture ends at the placeholder, however early its error came', () => {
  // Its error heard (before the element was seen, or after).
  const early = picture('/missing.jpg', 'A title');
  early.error();
  early.seen(BROKEN);
  assert.equal(early.placeholder, true);
  assert.equal(early.retries, 0);
  // Its error not heard: asked for again, once, and then it is the placeholder.
  const lost = picture('/missing.jpg', 'A title');
  lost.seen(BROKEN);
  assert.equal(lost.retries, 1);
  assert.equal(lost.placeholder, false);
  lost.error();
  assert.equal(lost.placeholder, true);
  // Without a fallback title: no placeholder, as before.
  const bare = picture('/missing.jpg');
  bare.error();
  assert.equal(bare.placeholder, false);
});

test("#50: a call site's retry that swaps the address is no failure - its new picture shows", () => {
  // EpisodesList: the still fails, its onError puts the poster on the element.
  const p = picture('/still.jpg', 'Episode');
  p.error(true);
  assert.equal(p.placeholder, false);
  p.seen(HELD); // the poster, held already
  p.load();
  assert.equal(p.shown, true);
  // MediaCard and ZapCard: the swap comes as a new src.
  const q = picture('/backdrop.jpg', 'A title');
  q.error(true);
  q.render('/poster.jpg');
  assert.equal(q.placeholder, false);
  q.seen(HELD);
  assert.equal(q.shown, true);
});

test('#50: no address is the placeholder, where one is asked for', () => {
  assert.equal(fadeShowsPlaceholder(fadeStart(undefined), 'A title'), true);
  assert.equal(fadeShowsPlaceholder(fadeStart(''), 'A title'), true);
  assert.equal(fadeShowsPlaceholder(fadeStart(''), undefined), false);
});

test('#50: FadeImage resets only on a new src, while rendering, and checks the element in a layout effect', () => {
  const code = readFileSync(new URL('../components/FadeImage.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(code, /useEffect\(/, 'no reset in an effect a fast load can come before');
  assert.match(code, /if \(held\.src !== src\) \{\s*fade = fadeOnSrc\(held, src\);/);
  assert.match(code, /useLayoutEffect\(\(\) => \{[\s\S]*fadeOnSeen\(fadeRef\.current, el\)/);
});
