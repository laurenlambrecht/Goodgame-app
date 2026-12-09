# Profiles, friends and game chats (Firebase)

GoodGame uses Firebase for accounts and social features:

- **Firebase Authentication** (email + password) for sign-up and sign-in.
- **Cloud Firestore** for profiles, friendships and group chats, with live updates.

Until `src/lib/firebaseConfig.ts` has a real `apiKey`, all of this stays off and the app opens straight to the game screens like before. The Crew tab then shows a "not connected yet" card.

## One-time setup

1. In the [Firebase console](https://console.firebase.google.com/), create a project.
2. **Build › Authentication** › Get started › enable **Email/Password**.
3. **Build › Firestore Database** › Create database (production mode).
4. **Project settings › Your apps** › add a **Web app** and copy its `firebaseConfig` values into `src/lib/firebaseConfig.ts`.
5. **Firestore › Rules**: paste in `firestore.rules` from this repo and Publish (or run `npx firebase-tools deploy --only firestore:rules`).

The web config is not a secret: it only names the project. Who can read and write what is enforced by `firestore.rules`.

`@react-native-async-storage/async-storage` is a native module, so TestFlight needs a new EAS build after this change (Expo Go already includes it).

## How it works

| Firestore path | What it holds | Who can read / write |
| --- | --- | --- |
| `users/{uid}` | Profile: name, @username, home city, sports, color, bio | Any signed-in player reads; only the owner writes |
| `avatars/{uid}` | Profile picture: a 320×320 JPEG as a data URI (about 30 KB) | Any signed-in player reads; only the owner writes |
| `usernames/{name}` | `{ uid }`, so each @username is taken once | Owner claims or releases |
| `friendships/{uidA_uidB}` | `pending` request or `accepted` friendship, plus both players' names | Only the two players; only the one who was asked can accept |
| `groups/{id}` | A chat for a repeated game: title, sport, place, schedule, members | Members only; any member can add friends or leave |
| `groups/{id}/messages/{id}` | Chat messages | Members only; you can only post as yourself |

App flow: sign up › set up profile (step 2) › app. Profile › Edit changes the profile, signs out, or deletes the account (App Store rule 5.1.1(v) requires in-app deletion when you can sign up). The new **Crew** tab has friend search by @username, friend requests, the friend list, and game chats.

## Known limits (v1)

- No push notifications for new messages or friend requests yet (needs `expo-notifications` and a Cloud Function).
- Chat shows the latest 200 messages.
- No blocking or reporting yet. App Store guideline 1.2 expects a way to report and block users in apps with user-generated content before public release.
- Any chat member can add their friends; there are no chat admins.

## Testing the rules

`tests/firestore.rules.test.mjs` checks 59 allow/deny cases against the Firestore emulator (see the comment at its top for how to run it).

## Hosted games

Players tap **＋ Host** on Play to post a one-off game: name, sport, a pin on the map, day and start time, level,
player cap (2–40), and optional cost and notes. It's saved to `games/{id}` and shows up for every signed-in player
on the map and in the list, next to the real listings from `src/listings.ts`.

- **Join / leave** happen in the app. The rules let a player add or remove only themselves, and never past the cap.
- **The host** sees "Hosting" on their game and can cancel it (status `cancelled`, so it drops off for everyone).
  The host can't remove players.
- **Limits**: games must start in the future and within 60 days. Hosted games show until two hours after they start.
- **Reports**: "Report this game" on a game's card writes to `reports/`. Only you can read those, in the Firebase
  console. To take a game down, delete it there.
- After changing `firestore.rules`, publish it again (Firebase console > Firestore Database > Rules).

Not built yet: a per-player daily limit on hosting, recurring games, and an automatic group chat for each game.

## Profile pictures

Pictures are picked with `expo-image-picker` (library or camera, cropped square), shrunk to 320×320 with `expo-image-manipulator`, and saved in Firestore at `avatars/{uid}`. They are not in Firebase Storage because new Firebase projects need the paid Blaze plan to use Storage (since Feb 2026), and this keeps the project on the free Spark plan. If the app grows to many thousands of players, moving pictures to Storage on Blaze would be cheaper on Firestore reads.

## Sign in with email or @username

The sign-in screen takes an email or a username. Emails go straight to Firebase Auth. A username goes to the `usernameLogin` Cloud Function (`functions/index.js`), which privately looks up the account's email, checks the password with Firebase Auth, and returns the email only if the password is right. The app then signs in with that email. This way nobody can find a player's email from their public @username. After 10 wrong passwords for one username in 15 minutes, it pauses tries for that username (`loginThrottle/{username}`, which clients can't read or write).

Cloud Functions need the Blaze (pay-as-you-go) plan. At GoodGame's size this stays inside the free monthly quota; set a budget alert in Google Cloud Billing to be safe.

Deploy (once, from the repo folder on the Mac):

```
npx firebase-tools login
cd functions && npm install && cd ..
npx firebase-tools deploy --only functions,firestore:rules --project goodgame-2f883
```

Until the function is deployed, signing in with a username shows "Signing in with a username isn’t available right now. Use your email instead." Email sign-in keeps working.
