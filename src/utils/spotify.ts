/**
 * Spotify ID hygiene — FE-03 P0-3 class fix.
 *
 * Spotify artist/track IDs are base62 strings of exactly 22 characters
 * (e.g. "3TVXtAsR1Inumwj472S9r4"). Our internal DB primary keys are UUIDs
 * (36 chars, hyphenated). When an internal UUID leaks into an embed/oembed URL,
 * Spotify serves its own 404 *inside the iframe* — which fires `onLoad`, not
 * `onError`, so the broken frame renders instead of hiding.
 *
 * Validate the shape before building any external Spotify URL: a UUID (or any
 * non-conforming value) fails this guard and the caller hides gracefully. This
 * fixes the whole class, not a single artist — independent of the backend
 * backfill of spotify_artist_id (BE-10).
 */
const SPOTIFY_ID_RE = /^[0-9A-Za-z]{22}$/;

export function isValidSpotifyId(id: string | null | undefined): id is string {
  return typeof id === 'string' && SPOTIFY_ID_RE.test(id);
}
