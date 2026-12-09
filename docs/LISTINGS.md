# Real game listings

GoodGame shows real pickups and leagues from other sites next to games players host. Each one links to the
organizer's sign-up page, and the app's **Sign up ↗** button opens it. GoodGame doesn't take sign-ups or
payments for these.

## Where they come from

1. **Daily refresh (main source).** `scripts/refresh-listings` runs every morning on GitHub Actions
   (`.github/workflows/refresh-listings.yml`, 12:00 UTC). For Los Angeles, Claremont, San Francisco, Austin and Miami it:
   - finds upcoming pickups and leagues on **Volo** (pickups and leagues pages) and **Meetup** (searches for
     pickup soccer, pickup basketball, volleyball and pickleball, then each event's page for the venue);
   - saves them to Firestore `listings/{id}`, which the app reads live, so no new app build is needed;
   - deletes listings that are over (an hour after they start; leagues once sign-ups close) and hosted games
     (`games/`) that ended more than a day ago.
   If a site fails one day, the run only skips adding from it; nothing already saved is wiped.
2. **Bundled list (fallback).** `src/listings.ts` has a hand-picked list. The app shows those too, except where a
   fresh listing has the same sign-up link, so the app isn't empty before the first refresh or when offline.

Cities, search words and distance limits are at the top of `scripts/refresh-listings/sources.mjs`.

## One-time setup

1. Firebase console › Project settings (gear) › **Service accounts** › **Generate new private key**. A JSON file
   downloads. Keep it private.
2. GitHub › the Goodgame-app repo › Settings › Secrets and variables › Actions › **New repository secret**.
   Name: `FIREBASE_SERVICE_ACCOUNT`. Value: paste the whole JSON file. Save.
3. GitHub › Actions › **Refresh game listings** › **Run workflow** to fill it right away. After that it runs daily.
4. Publish `firestore.rules` again (it adds read access to `listings`).

## Run it by hand

```sh
cd scripts/refresh-listings && npm install
node index.mjs --dry-run                              # prints what it would save
FIREBASE_SERVICE_ACCOUNT="$(cat key.json)" node index.mjs
```
