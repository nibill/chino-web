// Home's continue watching and next up (docs/chino, home 4.6.2; 4.C11):
// stills, 16:9, in place of posters. continue watching says the time left,
// "24 min left", an episode with its code first, "S01E03 · 24 min left";
// next up says the episode's code and name under its show's name. The other
// rows keep their posters. Pure: homeStills.test.ts runs it under node --test.

import { episodeCode } from './episodeFiles.ts';

/** A card's place in a row of stills: 16:9, 224 px wide at every width, as
 *  figure 4.5 draws them at 1280 (about 222 px, 16 px apart) - one card and
 *  part of the next on a phone (4.4.1) - so turning a phone keeps their
 *  size (4.4.3). */
export const STILL_CARD_WIDTH = 'shrink-0 w-56';

/**
 * The time left, rounded up to the minute so the last half minute is
 * "1 min left" (title actions 6.7.2), and past an hour as a length is
 * written (6.8.1): "1 h 12 min left", "2 h left". '' where there is no
 * length to count from, or nothing left: a finished title says none.
 */
export function timeLeftText(positionSec: number, durationSec: number): string {
  if (!(durationSec > 0)) return '';
  const left = durationSec - Math.max(0, positionSec || 0);
  if (!(left > 0)) return '';
  const minutes = Math.ceil(left / 60);
  if (minutes < 60) return `${minutes} min left`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest > 0 ? `${hours} h ${rest} min left` : `${hours} h left`;
}

/** What a next up card says under its show's name: the episode's code and
 *  name, "S01E02 · Gran Dillama"; the code alone where it has no name. */
export function nextUpLine(entry: { season_number?: number; episode_number?: number; episodeEnd?: number; title?: string }): string {
  const code =
    entry.season_number != null && entry.episode_number != null
      ? episodeCode(entry.season_number, entry.episode_number, entry.episodeEnd)
      : '';
  return [code, entry.title ?? ''].filter(Boolean).join(' · ');
}

/** What a continue watching card says under its name: the time left, an
 *  episode's code first. */
export function continueLine(entry: {
  type: string;
  season_number?: number;
  episode_number?: number;
  episodeEnd?: number;
  position_sec: number;
  duration_sec: number;
}): string {
  const left = timeLeftText(entry.position_sec, entry.duration_sec);
  const code =
    entry.type === 'episode' && entry.season_number != null && entry.episode_number != null
      ? episodeCode(entry.season_number, entry.episode_number, entry.episodeEnd)
      : '';
  return [code, left].filter(Boolean).join(' · ');
}

/** The picture a still card shows, and how it fills its 16:9 frame. */
export interface StillPicture {
  src: string;
  fit: 'cover' | 'contain';
}

/**
 * The pictures a still card tries, in order, from what the server already
 * gives: an episode's still or a title's backdrop, both its `backdrop_url`,
 * filling the frame; then - where a title has neither, or it doesn't load -
 * its poster whole inside the frame, never stretched or cut to 16:9 (the
 * spec says nothing for that case). Empty: the frame shows the design
 * system's artwork placeholder.
 */
export function stillPictures(item: { backdrop_url?: string; poster_url?: string }): StillPicture[] {
  const pictures: StillPicture[] = [];
  if (item.backdrop_url) pictures.push({ src: item.backdrop_url, fit: 'cover' });
  if (item.poster_url) pictures.push({ src: item.poster_url, fit: 'contain' });
  return pictures;
}

/** The first picture to try (stillPictures); src '' for the placeholder. */
export function stillOf(item: { backdrop_url?: string; poster_url?: string }): StillPicture {
  return stillPictures(item)[0] ?? { src: '', fit: 'cover' };
}

/** The picture after `failed`, where it didn't load: the next one, else the
 *  placeholder (src ''). */
export function stillAfter(pictures: readonly StillPicture[], failed: string): StillPicture {
  const at = pictures.findIndex((p) => p.src === failed);
  return (at >= 0 ? pictures[at + 1] : undefined) ?? { src: '', fit: 'cover' };
}
