// Online demo: no live feed; the app's bundled real listings are shown.
import { Listing } from '../listings';

export function watchListings(cb: (l: Listing[]) => void) {
  cb([]);
  return () => {};
}
