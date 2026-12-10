// Firestore security rules tests. Run from a scratch folder with the emulator:
//   npm i firebase-tools @firebase/rules-unit-testing firebase@12
//   npx firebase emulators:exec --only firestore --project gg-test "node firestore.rules.test.mjs path/to/firestore.rules"
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import fs from 'node:fs';
import firebase from 'firebase/compat/app';
const FV = firebase.firestore.FieldValue;
const env = await initializeTestEnvironment({ projectId: 'gg-test', firestore: { rules: fs.readFileSync(process.argv[2], 'utf8'), host: '127.0.0.1', port: 8080 } });
const db = (u) => env.authenticatedContext(u).firestore();
const anon = env.unauthenticatedContext().firestore();
let pass = 0, fail = 0;
const t = async (name, p) => { try { await p; pass++; console.log('ok  ', name); } catch (e) { fail++; console.log('FAIL', name, e.message); } };
const prof = (u) => ({ displayName: u, username: u, usernameLower: u, metro: 'LA', sports: [], color: '#fff', bio: '' });
const claim = (u, name = u) => { const d = db(u); const b = d.batch(); b.set(d.doc(`usernames/${name}`), { uid: u }); b.set(d.doc(`users/${u}`), { ...prof(u), username: name, usernameLower: name }); return b.commit(); };

await t('alice sets up profile', assertSucceeds(claim('alice')));
await t('bob sets up profile', assertSucceeds(claim('bob')));
await t('carol sets up profile', assertSucceeds(claim('carol')));
await t('bob cannot take @alice', assertFails(claim('bob', 'alice')));
await t('signed-out cannot read profiles', assertFails(anon.doc('users/alice').get()));
await t('bob cannot edit alice', assertFails(db('bob').doc('users/alice').set(prof('x'))));
await t('search by username', assertSucceeds(db('bob').collection('users').where('usernameLower', '>=', 'al').where('usernameLower', '<=', 'al').get()));

const fr = { members: ['alice', 'bob'], requester: 'alice', status: 'pending', people: { alice: {}, bob: {} } };
await t('read missing friendship', assertSucceeds(db('alice').doc('friendships/alice_bob').get()));
await t('alice cannot fake bob request', assertFails(db('alice').doc('friendships/alice_bob').set({ ...fr, requester: 'bob' })));
await t('alice cannot create accepted', assertFails(db('alice').doc('friendships/alice_bob').set({ ...fr, status: 'accepted' })));
await t('alice sends request', assertSucceeds(db('alice').doc('friendships/alice_bob').set(fr)));
await t('alice cannot accept own', assertFails(db('alice').doc('friendships/alice_bob').update({ status: 'accepted' })));
await t('carol cannot read', assertFails(db('carol').doc('friendships/alice_bob').get()));
await t('bob accepts', assertSucceeds(db('bob').doc('friendships/alice_bob').update({ status: 'accepted' })));
await t('bob lists friendships', assertSucceeds(db('bob').collection('friendships').where('members', 'array-contains', 'bob').get()));
await t('bob updates own people entry', assertSucceeds(db('bob').doc('friendships/alice_bob').update({ 'people.bob': { name: 'B' } })));
await t('bob cannot rewrite alice entry', assertFails(db('bob').doc('friendships/alice_bob').update({ 'people.alice': { name: 'x' } })));

const g = { title: 'Thu hoops', sport: 'Basketball', place: 'Venice', schedule: 'Thu', createdBy: 'alice', members: ['alice', 'bob'], people: {}, lastMessage: '' };
await t('alice creates group', assertSucceeds(db('alice').doc('groups/g1').set(g)));
await t('bob lists groups', assertSucceeds(db('bob').collection('groups').where('members', 'array-contains', 'bob').get()));
await t('carol cannot read group', assertFails(db('carol').doc('groups/g1').get()));
await t('bob sends message', assertSucceeds(db('bob').collection('groups/g1/messages').add({ uid: 'bob', name: 'bob', text: 'in', createdAt: FV.serverTimestamp() })));
await t('bob cannot spoof alice', assertFails(db('bob').collection('groups/g1/messages').add({ uid: 'alice', name: 'a', text: 'x' })));
await t('carol cannot post', assertFails(db('carol').collection('groups/g1/messages').add({ uid: 'carol', name: 'c', text: 'x' })));
await t('carol cannot read messages', assertFails(db('carol').collection('groups/g1/messages').get()));
await t('alice reads messages', assertSucceeds(db('alice').collection('groups/g1/messages').orderBy('createdAt').get()));
await t('bob updates lastMessage', assertSucceeds(db('bob').doc('groups/g1').update({ lastMessage: 'bob: in', lastAt: FV.serverTimestamp() })));
await t('bob cannot rename', assertFails(db('bob').doc('groups/g1').update({ title: 'x' })));
await t('alice adds carol', assertSucceeds(db('alice').doc('groups/g1').update({ members: FV.arrayUnion('carol'), 'people.carol': { name: 'c' } })));
await t('carol now posts', assertSucceeds(db('carol').collection('groups/g1/messages').add({ uid: 'carol', name: 'c', text: 'hi' })));
await t('carol leaves', assertSucceeds(db('carol').doc('groups/g1').update({ members: FV.arrayRemove('carol'), 'people.carol': FV.delete() })));
await t('bob unfriends', assertSucceeds(db('bob').doc('friendships/alice_bob').delete()));
// Hosted games
const TS = firebase.firestore.Timestamp;
const soon = () => TS.fromMillis(Date.now() + 86400000);
const game = (host, extra = {}) => ({ title: 'Fri 5v5', sport: 'Basketball', place: 'Rec center', notes: '', level: 'All levels', price: '', m: 'LA', lat: 34, lng: -118.4,
  start: soon(), cap: 3, host, hostName: host, players: [host], people: { [host]: { name: host } }, status: 'open', createdAt: FV.serverTimestamp(), ...extra });
await t('alice hosts a game', assertSucceeds(db('alice').doc('games/h1').set(game('alice'))));
await t('signed-out cannot read games', assertFails(anon.doc('games/h1').get()));
await t('bob lists upcoming games', assertSucceeds(db('bob').collection('games').where('start', '>=', TS.now()).orderBy('start').get()));
await t('bob cannot host as alice', assertFails(db('bob').doc('games/h2').set(game('alice'))));
await t('cannot host in the past', assertFails(db('alice').doc('games/h2').set(game('alice', { start: TS.fromMillis(Date.now() - 60000) }))));
await t('cannot host 90 days out', assertFails(db('alice').doc('games/h2').set(game('alice', { start: TS.fromMillis(Date.now() + 90 * 86400000) }))));
await t('cannot host with a roster', assertFails(db('alice').doc('games/h2').set(game('alice', { players: ['alice', 'bob'] }))));
await t('cannot host 100 players', assertFails(db('alice').doc('games/h2').set(game('alice', { cap: 100 }))));
await t('bob joins', assertSucceeds(db('bob').doc('games/h1').update({ players: FV.arrayUnion('bob'), 'people.bob': { name: 'b' } })));
await t('bob cannot add carol', assertFails(db('bob').doc('games/h1').update({ players: FV.arrayUnion('carol') })));
await t('bob cannot rename', assertFails(db('bob').doc('games/h1').update({ title: 'x' })));
await t('bob cannot kick alice', assertFails(db('bob').doc('games/h1').update({ players: FV.arrayRemove('alice') })));
await claim('dave'); await claim('erin');
await t('dave joins (3/3)', assertSucceeds(db('dave').doc('games/h1').update({ players: FV.arrayUnion('dave'), 'people.dave': { name: 'd' } })));
await t('erin cannot join a full game', assertFails(db('erin').doc('games/h1').update({ players: FV.arrayUnion('erin'), 'people.erin': { name: 'e' } })));
await t('dave leaves', assertSucceeds(db('dave').doc('games/h1').update({ players: FV.arrayRemove('dave'), 'people.dave': FV.delete() })));
await t('alice edits the notes', assertSucceeds(db('alice').doc('games/h1').update({ notes: 'Bring a dark shirt' })));
await t('alice cannot kick bob', assertFails(db('alice').doc('games/h1').update({ players: ['alice'] })));
await t('alice cancels', assertSucceeds(db('alice').doc('games/h1').update({ status: 'cancelled' })));
await t('erin cannot join a cancelled game', assertFails(db('erin').doc('games/h1').update({ players: FV.arrayUnion('erin'), 'people.erin': { name: 'e' } })));
await t('bob cannot delete', assertFails(db('bob').doc('games/h1').delete()));
await t('bob reports a game', assertSucceeds(db('bob').collection('reports').add({ gameId: 'h1', by: 'bob', reason: 'spam' })));
await t('bob cannot report as alice', assertFails(db('bob').collection('reports').add({ gameId: 'h1', by: 'alice', reason: 'x' })));
await t('bob cannot read reports', assertFails(db('bob').collection('reports').get()));
await t('bob reports a message', assertSucceeds(db('bob').collection('reports').add({ by: 'bob', kind: 'message', groupId: 'g1', messageId: 'm1', userId: 'alice', text: 'rude', reason: 'Harassment or hate', createdAt: FV.serverTimestamp() })));
await t('bob reports a player', assertSucceeds(db('bob').collection('reports').add({ by: 'bob', kind: 'user', userId: 'alice', reason: 'Spam or scam' })));
await t('report needs a target', assertFails(db('bob').collection('reports').add({ by: 'bob', kind: 'user', reason: 'x' })));
await t('report rejects extra fields', assertFails(db('bob').collection('reports').add({ by: 'bob', userId: 'alice', reason: 'x', status: 'closed' })));
await t('report rejects unknown kind', assertFails(db('bob').collection('reports').add({ by: 'bob', kind: 'other', userId: 'alice', reason: 'x' })));

const card = { uid: 'alice', name: 'alice', username: 'alice', color: '#fff' };
await t('bob blocks alice', assertSucceeds(db('bob').doc('blocks/bob').set({ uids: FV.arrayUnion('alice'), people: FV.arrayUnion(card), updatedAt: FV.serverTimestamp() }, { merge: true })));
await t('bob reads his blocks', assertSucceeds(db('bob').doc('blocks/bob').get()));
await t('alice cannot see bob blocks', assertFails(db('alice').doc('blocks/bob').get()));
await t('alice cannot write bob blocks', assertFails(db('alice').doc('blocks/bob').set({ uids: [] })));
await t('bob unblocks alice', assertSucceeds(db('bob').doc('blocks/bob').set({ uids: FV.arrayRemove('alice'), people: FV.arrayRemove(card) }, { merge: true })));
await t('blocks rejects extra fields', assertFails(db('bob').doc('blocks/bob').set({ uids: [], people: [], note: 'x' })));
await t('bob deletes his blocks', assertSucceeds(db('bob').doc('blocks/bob').delete()));
await t('alice deletes her game', assertSucceeds(db('alice').doc('games/h1').delete()));

await t('bob reads listings', assertSucceeds(db('bob').collection('listings').where('start', '>=', TS.now()).get()));
await t('signed-out cannot read listings', assertFails(anon.collection('listings').get()));
await t('players cannot write listings', assertFails(db('bob').doc('listings/x').set({ title: 'fake' })));
const d = db('carol'); const b = d.batch(); b.delete(d.doc('users/carol')); b.delete(d.doc('usernames/carol'));
await t('carol deletes account data', assertSucceeds(b.commit()));
console.log(`\n${pass} passed, ${fail} failed`);
await env.cleanup();
process.exit(fail ? 1 : 0);
