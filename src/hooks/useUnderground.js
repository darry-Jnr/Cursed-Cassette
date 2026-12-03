import { useCallback, useSyncExternalStore } from 'react';
import { getSnapshot, publishTape, subscribe, unpublishTape } from '../utils/underground';
import { getProfile, setProfileName, subscribeProfile } from '../utils/profile';

// React view of The Underground store plus the local user's profile.
export function useUnderground() {
  const snap = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const profile = useSyncExternalStore(subscribeProfile, getProfile, getProfile);

  // Read the profile at call time, so a name set a moment ago is the one that gets published
  const publish = useCallback((tape) => publishTape(tape, getProfile()), []);
  const unpublish = useCallback((entryId) => unpublishTape(entryId, getProfile()), []);

  return {
    listings: snap.listings,
    creators: snap.creators,
    publishedSourceIds: snap.publishedSourceIds,
    profile,
    publish,
    unpublish,
    setArtistName: setProfileName,
  };
}
