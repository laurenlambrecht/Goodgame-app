# Shipping GoodGame to the App Store

Path: Expo EAS Build (cloud build + signing) → EAS Submit → TestFlight → App Store review.
No Xcode project needed; `ios/` is generated at build time.

## What's already set up in this repo

- `app.json`: bundle id `com.laurenlambrecht.goodgame` (the old `com.goodgame.app` is generic and likely taken), Android package to match, `ios.config.usesNonExemptEncryption: false` (no export-compliance prompt; the app only uses standard HTTPS).
- `eas.json`: `development`, `preview`, `production` profiles. Build numbers are managed remotely by EAS (`appVersionSource: remote`, `autoIncrement` on production). Bump `expo.version` in `app.json` for each new App Store version.
- `assets/`: stand-in GoodGame icon (replaces the default Expo template icon, which Apple rejects as placeholder art). Swap in a designed 1024×1024 PNG, no transparency, before the public release.
- `npm run build:ios` / `npm run submit:ios` shortcuts.

## One-time steps (Lauren)

1. **Apple Developer Program**: enroll at https://developer.apple.com/programs/enroll/ ($99/yr, individual or organization; organizations need a D-U-N-S number and take longer). Approval can take 1–2 days.
2. **Expo account**: sign up at https://expo.dev/signup (free tier is enough to start).
3. **App Store Connect app record**: https://appstoreconnect.apple.com → Apps → + → New App.
   - Platform iOS, name "GoodGame" (if taken, try e.g. "GoodGame: Pickup Sports"), bundle id `com.laurenlambrecht.goodgame`, SKU `goodgame-ios`.
   - Optional: `eas submit` can create this record for you on the first run. Afterwards you can pin its numeric Apple ID as `submit.production.ios.ascAppId` in `eas.json`.
4. From `~/Desktop/GoodGame/goodgame-app` on the Mac:
   ```bash
   git pull && npm install
   npx eas-cli@latest login
   npx eas-cli@latest init          # links the project to your Expo account (adds extra.eas.projectId to app.json)
   npm run build:ios                # first run: sign in with Apple ID, let EAS create certificates + provisioning profile
   npm run submit:ios               # uploads the build to App Store Connect / TestFlight
   ```
5. In App Store Connect → TestFlight, add yourself as an internal tester and install via the TestFlight app.

## Listing metadata to prepare

| Field | Notes |
|---|---|
| Subtitle (30 chars) | e.g. "Pickup games near you" |
| Description, keywords, promo text | |
| Screenshots | 6.9" iPhone (1320×2868) required; 6.5" optional. Take from the Simulator (Cmd+S). |
| Support URL | Required. A simple page or Notion/Carrd link is fine. |
| Privacy Policy URL | Required for all apps. |
| Category | Sports (primary), Social Networking (secondary) |
| Age rating questionnaire | Likely 4+ with no user-generated content today; becomes 12+/needs moderation once real chat/profiles exist. |
| App Privacy ("nutrition label") | Today: **Data Not Collected** (no accounts, no analytics, no location permission). Must be updated once a backend, accounts, location or payments are added. |
| Review notes | Explain what the reviewer should tap; provide a demo login once accounts exist. |

## App Review: user-generated content (guideline 1.2)

GoodGame has chat, player profiles and player-hosted games, so Apple requires all four of these. They're in the app:

- **Terms agreement**: the sign-up screen says that creating an account means agreeing to the Terms of Use (zero tolerance for objectionable content) and Privacy Policy, with links.
- **Filtering**: `src/social/filter.ts` (the `obscenity` word list) blocks slurs and explicit words in chat messages, profile names and bios, chat titles and hosted games.
- **Reporting**: press and hold a chat message, tap a player in a chat's player list, press and hold a friend or search result, or tap "Report this game" on a hosted game. Reports go to `reports` in Firestore (readable only in the Firebase console).
- **Blocking**: same places, plus "Block host" on a hosted game. Blocked players' messages, games and search results are hidden and any friendship is removed. Profile > Settings lists blocked players with Unblock.

**Lauren's job after launch:** check Firebase console > Firestore > `reports` at least once a day, and act within 24 hours (delete the message or game, or disable the account in Authentication). Apple expects that response time.

Links to Help & contact, Terms of Use and Privacy Policy are in Profile > Settings. They live on the website; change `SITE` in `src/legal.ts` when it moves to its own domain.

Whenever `firestore.rules` changes, republish it in the Firebase console.

## Payments

There's no payment in the app. Real listings link out to the organizer (Volo, Meetup) to sign up and pay; that's a real-world service, so no In-App Purchase is needed (guideline 3.1.3(e)). The sample games in Demo mode use "Save my spot" with no money copy, so nothing looks like a simulated payment.
