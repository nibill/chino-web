// Home's continue watching and next up (docs/chino, home 4.6.2; 4.C11):
// stills, 16:9, in place of posters. continue watching says the time left,
// "24 min left", an episode with its code first, "S01E03 · 24 min left";
// next up says the episode's code and name under its show's name. The other
// rows keep their posters. Pure: homeStills.test.ts runs it under node --test.

import { episodeCode } from './episodeFiles.ts';

/** A card's place in a row of stills: 16:9, wider than a poster's. */
export const STILL_CARD_WIDTH = 'shrink-0 w-56 sm:w-64 md:w-72 lg:w-80';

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
 * A card's still, from what the server already gives: an episode's still
 * and a title's backdrop both come as its `backdrop_url`. Where a title has
 * neither, the spec says nothing: its poster shows whole inside the frame,
 * never stretched or cut to 16:9, and with no poster either the frame shows
 * the design system's artwork placeholder (src '').
 */
export function stillOf(item: { backdrop_url?: string; poster_url?: string }): StillPicture {
  if (item.backdrop_url) return { src: item.backdrop_url, fit: 'cover' };
  if (item.poster_url) return { src: item.poster_url, fit: 'contain' };
  return { src: '', fit: 'cover' };
}
