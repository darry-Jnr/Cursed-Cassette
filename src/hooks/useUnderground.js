import { useCallback, useSyncExternalStore } from 'react';
import { getSnapshot, publishTape, subscribe, unpublishTape } from '../utils/underground';
import { getProfile } from '../utils/profile';

// React view of The Underground store plus the local user's profile.
export function useUnderground() {
  const snap = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const profile = getProfile();

  const publish = useCallback((tape) => publishTape(tape, profile), [profile]);
  const unpublish = useCallback((entryId) => unpublishTape(entryId, profile), [profile]);

  return {
    listings: snap.listings,
    creators: snap.creators,
    publishedSourceIds: snap.publishedSourceIds,
    profile,
    publish,
    unpublish,
  };
}
