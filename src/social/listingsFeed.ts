import { collection, onSnapshot, query, Timestamp, where } from 'firebase/firestore';
import { MetroKey, Sport } from '../data';
import { fb } from '../lib/firebase';
import { Listing } from '../listings';

// listings/{id}: real games the daily refresh (scripts/refresh-listings) finds on Volo and Meetup.
// Only that script writes here; the app just reads.
export function watchListings(cb: (l: Listing[]) => void) {
  const since = Timestamp.fromMillis(Date.now() - 3600000);
  return onSnapshot(
    query(collection(fb().db, 'listings'), where('start', '>=', since)),
    (s) =>
      cb(
        s.docs.map((d) => {
          const x = d.data();
          return {
            id: d.id,
            m: x.m as MetroKey,
            sport: x.sport as Sport,
            title: x.title,
            place: x.place,
            lat: x.lat,
            lng: x.lng,
            start: (x.start as Timestamp).toDate().toISOString(),
            closes: x.closes ? (x.closes as Timestamp).toDate().toISOString() : undefined,
            level: x.level ?? 'All levels',
            price: x.price ?? '',
            source: x.source,
            url: x.url,
            have: x.have ?? undefined,
            cap: x.cap ?? undefined,
          };
        }),
      ),
    () => cb([]),
  );
}
