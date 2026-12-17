import { useCallback } from 'react';
import { useAuth } from 'react-oidc-context';
import { postMark, viewerZone, type MarkOutcome } from '../lib/markDay';

/**
 * Returns `toggle(itemId, watched, day?)`, the mutator that flips the
 * server-side watched_history row for the current user. Unlike
 * useWatchlist/useLikes, this hook does NOT keep a flat id set —
 * per-item watched state already arrives stamped on the catalogue
 * payload (`watched_at`), so consumers seed local state from that and
 * just call this hook to push the change.
 *
 * Marking may be given the day it was watched ("YYYY-MM-DD", 16.C30); with
 * none it is Today, as it always was. It answers 'future' when the server
 * refused the day as later than today, else 'marked'. Taking a mark off asks
 * nothing.
 *
 * Broadcasts a `chino:flag-changed` event with kind="watched" so
 * other surfaces (Continue Watching, Recently added) can refetch if
 * they care. Network errors are swallowed — the optimistic UI flip
 * stays; a stale view will resolve on the next page load.
 */
export function useWatchedToggle() {
  const auth = useAuth();
  return useCallback(
    async (itemId: string, watched: boolean, day: string | null = null): Promise<MarkOutcome> => {
      const token = auth.user?.access_token;
      if (!token || !itemId) return 'marked';
      let outcome: MarkOutcome = 'marked';
      if (watched) {
        outcome = await postMark(fetch, token, itemId, day, viewerZone());
      } else {
        try {
          await fetch(`/api/v1/me/items/${encodeURIComponent(itemId)}/watched`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
          });
        } catch {
          // Swallow — caller handles UI optimism.
        }
      }
      if (outcome === 'future') return outcome;
      window.dispatchEvent(new CustomEvent('chino:flag-changed', { detail: { kind: 'watched' } }));
      return outcome;
    },
    [auth.user?.access_token],
  );
}
