// Whether a fading picture (components/FadeImage.tsx) shows yet, as the
// browser's events and the element come in. The picture is drawn at opacity 0
// until it has loaded, then fades in; one that can't load gives way to the
// placeholder where the call site asks for one.
//
// A picture the browser already holds can load before React has run the
// component's effects. So nothing here is reset after the fact: only a `src`
// that really changed starts over, and that happens while rendering, before
// the element gets the new address and so before any of its events. And a
// picture that is already complete when the element is there counts as
// loaded, so a load that came before anyone listened is not lost.

export interface FadeState {
  /** The address the state is for. */
  src: string | undefined;
  /** It loaded, or failed: the fade has run either way. */
  loaded: boolean;
  /** It failed for good: the placeholder, where one is asked for. */
  errored: boolean;
}

export function fadeStart(src: string | undefined): FadeState {
  return { src, loaded: false, errored: false };
}

/** The component renders with `src`: a new address starts over, the same one
 *  keeps what is known about it. */
export function fadeOnSrc(state: FadeState, src: string | undefined): FadeState {
  return state.src === src ? state : fadeStart(src);
}

export function fadeOnLoad(state: FadeState): FadeState {
  return { ...state, loaded: true, errored: false };
}

/** It failed. `swapped`: the call site's own onError put another address on
 *  the element (a still to a poster), whose load is under way - no
 *  placeholder over it. */
export function fadeOnError(state: FadeState, swapped: boolean): FadeState {
  return { ...state, loaded: true, errored: state.errored || !swapped };
}

/** What the element says once it is there, before the browser paints. */
export interface ElementSeen {
  complete: boolean;
  naturalWidth: number;
}

/** The element is there. Complete with a width of its own: it has loaded,
 *  whether or not its load was heard. Complete with none: it is broken, and
 *  its error is asked for again (`retry`), so the call site's onError and the
 *  placeholder run as for any failure. Not complete: its events will come. */
export function fadeOnSeen(state: FadeState, el: ElementSeen): { state: FadeState; retry: boolean } {
  if (!state.src || !el.complete || state.errored) return { state, retry: false };
  if (el.naturalWidth > 0) return { state: state.loaded ? state : fadeOnLoad(state), retry: false };
  return { state, retry: !state.loaded };
}

export function fadeShowsPlaceholder(state: FadeState, fallbackTitle: string | undefined): boolean {
  return fallbackTitle !== undefined && (state.errored || !state.src);
}
