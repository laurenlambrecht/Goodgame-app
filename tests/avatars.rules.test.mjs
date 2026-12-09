// Profile picture rules tests. Run like firestore.rules.test.mjs.
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import fs from 'node:fs';
const env = await initializeTestEnvironment({ projectId: 'gg-test2', firestore: { rules: fs.readFileSync(process.argv[2] ?? './firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
const db = (u) => env.authenticatedContext(u).firestore();
let f = 0; const t = async (n, p) => { try { await p; console.log('ok  ', n); } catch (e) { f++; console.log('FAIL', n, e.message); } };
const jpg = 'data:image/jpeg;base64,' + 'A'.repeat(40000);
await t('alice saves photo', assertSucceeds(db('alice').doc('avatars/alice').set({ data: jpg, updatedAt: Date.now() })));
await t('bob reads alice photo', assertSucceeds(db('bob').doc('avatars/alice').get()));
await t('signed out cannot read', assertFails(env.unauthenticatedContext().firestore().doc('avatars/alice').get()));
await t('bob cannot set alice photo', assertFails(db('bob').doc('avatars/alice').set({ data: jpg, updatedAt: 1 })));
await t('not an image rejected', assertFails(db('alice').doc('avatars/alice').set({ data: 'hello', updatedAt: 1 })));
await t('too big rejected', assertFails(db('alice').doc('avatars/alice').set({ data: 'data:image/jpeg;base64,' + 'A'.repeat(400000), updatedAt: 1 })));
await t('extra fields rejected', assertFails(db('alice').doc('avatars/alice').set({ data: jpg, updatedAt: 1, x: 1 })));
await t('alice removes photo', assertSucceeds(db('alice').doc('avatars/alice').delete()));
console.log(f ? `${f} failed` : 'all passed'); await env.cleanup(); process.exit(f ? 1 : 0);
