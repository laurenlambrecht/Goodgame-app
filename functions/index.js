// Sign in with @username + password, without making emails public.
// The app calls this with a username and password. We look up the account's email privately,
// check the password with Firebase Auth, and only then return the email so the app can sign in
// with it. Someone without the right password learns nothing, not even whether the username exists.
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue, Timestamp } = require('firebase-admin/firestore');

initializeApp();

// The app's public web API key (same value as in src/lib/firebaseConfig.ts).
const WEB_API_KEY = process.env.WEB_API_KEY || 'AIzaSyB8izS_h2s9qDzb9AjOlLRGhd7FWZKd0Fo';
const MAX_FAILS = 10; // per username, per 15 minutes
const WINDOW_MS = 15 * 60 * 1000;
const NOPE = 'Wrong username or password.';

exports.usernameLogin = onCall({ region: 'us-central1', maxInstances: 5 }, async (req) => {
  const username = String(req.data?.username ?? '').trim().replace(/^@/, '').toLowerCase();
  const password = String(req.data?.password ?? '');
  if (!/^[a-z0-9_.]{3,20}$/.test(username) || !password) throw new HttpsError('invalid-argument', NOPE);

  const db = getFirestore();
  const throttle = db.doc(`loginThrottle/${username}`);
  const t = (await throttle.get()).data();
  const recent = t && t.since && Date.now() - t.since.toMillis() < WINDOW_MS;
  if (recent && t.fails >= MAX_FAILS) throw new HttpsError('resource-exhausted', 'Too many tries. Wait 15 minutes and try again.');

  const fail = async () => {
    await throttle.set(recent ? { fails: FieldValue.increment(1) } : { fails: 1, since: Timestamp.now() }, { merge: true });
    throw new HttpsError('permission-denied', NOPE);
  };

  const name = (await db.doc(`usernames/${username}`).get()).data();
  if (!name?.uid) return fail();
  let email;
  try {
    email = (await getAuth().getUser(name.uid)).email;
  } catch {
    return fail();
  }
  if (!email) return fail();

  const emu = process.env.FIREBASE_AUTH_EMULATOR_HOST; // set when testing locally
  const base = emu ? `http://${emu}/identitytoolkit.googleapis.com` : 'https://identitytoolkit.googleapis.com';
  const r = await fetch(`${base}/v1/accounts:signInWithPassword?key=${WEB_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: false }),
  });
  if (!r.ok) {
    const msg = (await r.json().catch(() => ({})))?.error?.message ?? '';
    if (msg.startsWith('TOO_MANY_ATTEMPTS')) throw new HttpsError('resource-exhausted', 'Too many tries. Wait a few minutes and try again.');
    return fail();
  }
  if (recent) await throttle.delete();
  return { email };
});
