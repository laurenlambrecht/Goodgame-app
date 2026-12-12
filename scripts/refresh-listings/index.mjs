// Daily refresh of GoodGame's real game listings.
//
// 1. Finds upcoming pickups and leagues on Volo and Meetup for each city in sources.mjs.
// 2. Saves them to Firestore `listings/{id}` (the app reads these; no new app build needed).
// 3. Deletes listings that are over, and hosted games (`games/`) that ended more than a day ago.
//
// Runs on GitHub Actions (.github/workflows/refresh-listings.yml). Locally:
//   cd scripts/refresh-listings && npm install
//   FIREBASE_SERVICE_ACCOUNT="$(cat key.json)" node index.mjs            # writes
//   node index.mjs --dry-run                                               # just prints what it found
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { CITIES, meetup, volo } from './sources.mjs';

const dry = process.argv.includes('--dry-run');
const HOUR = 3600000;

async function find() {
  const all = new Map();
  for (const city of CITIES) {
    const results = await Promise.allSettled([volo(city), meetup(city)]);
    for (const [i, r] of results.entries()) {
      const src = i ? 'Meetup' : 'Volo';
      if (r.status === 'rejected') {
        console.warn(`${city.name} ${src} failed: ${r.reason?.message ?? r.reason}`);
        continue;
      }
      const bySport = Object.entries(r.value.reduce((m, l) => ({ ...m, [l.sport]: (m[l.sport] ?? 0) + 1 }), {}));
      console.log(`${city.name} ${src}: ${r.value.length} (${bySport.map(([k, n]) => `${k} ${n}`).join(', ')})`);
      for (const l of r.value) all.set(l.id, l);
    }
  }
  const now = Date.now();
  // Keep what's still ahead: sessions that haven't started an hour ago, leagues still taking sign-ups.
  return [...all.values()].filter((l) => (l.closes ? Date.parse(l.closes) > now : Date.parse(l.start) > now - HOUR));
}

function toDoc(l) {
  const { id, start, closes, ...rest } = l;
  const doc = { ...rest, start: Timestamp.fromDate(new Date(start)), updatedAt: Timestamp.now() };
  if (closes) doc.closes = Timestamp.fromDate(new Date(closes));
  for (const k of Object.keys(doc)) if (doc[k] === undefined) delete doc[k];
  return doc;
}

async function main() {
  const found = await find();
  console.log(`Found ${found.length} upcoming listings.`);
  if (dry) {
    for (const l of found.sort((a, b) => a.start.localeCompare(b.start))) console.log(`${l.m}\t${l.start}\t${l.sport}\t${l.title} @ ${l.place}\t${l.url}`);
    return;
  }
  if (process.env.FIRESTORE_EMULATOR_HOST) initializeApp({ projectId: process.env.GCLOUD_PROJECT ?? 'gg-test' });
  else if (process.env.FIREBASE_SERVICE_ACCOUNT) initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
  else throw new Error('Set FIREBASE_SERVICE_ACCOUNT to the Firebase service account JSON.');
  const db = getFirestore();

  // A source can fail on a given day (site change, rate limit). Only add and update then; never wipe a city.
  let writer = db.bulkWriter();
  for (const l of found) writer.set(db.collection('listings').doc(l.id), toDoc(l), { merge: true });
  await writer.close();

  const now = Date.now();
  const old = await db.collection('listings').where('start', '<', Timestamp.fromMillis(now - HOUR)).get();
  const doneGames = await db.collection('games').where('start', '<', Timestamp.fromMillis(now - 24 * HOUR)).get();
  writer = db.bulkWriter();
  let removed = 0;
  for (const d of old.docs) {
    const closes = d.get('closes');
    // A league that hasn't started yet stays while sign-ups are open.
    if (closes && closes.toMillis() > now) continue;
    writer.delete(d.ref);
    removed++;
  }
  for (const d of doneGames.docs) writer.delete(d.ref);
  // Leagues whose sign-ups closed, even before they start.
  const closed = await db.collection('listings').where('closes', '<', Timestamp.fromMillis(now)).get();
  for (const d of closed.docs) writer.delete(d.ref);
  await writer.close();
  console.log(`Saved ${found.length}, removed ${removed + closed.size} past listings and ${doneGames.size} finished hosted games.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
