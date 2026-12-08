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

`tests/firestore.rules.test.mjs` checks 32 allow/deny cases against the Firestore emulator (see the comment at its top for how to run it).
