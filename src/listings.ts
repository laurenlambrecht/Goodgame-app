import { Game, MetroKey, Sport } from './data';
import { dayLabel, parts, shortDate, WEEK } from './when';

// Time zone each city's listings are written in.
const TZ: Partial<Record<MetroKey, string>> = { ATX: 'America/Chicago', CHI: 'America/Chicago', MIA: 'America/New_York' };
const tzOf = (m: MetroKey) => TZ[m] ?? 'America/Los_Angeles';

// Real games and leagues around LA, Claremont, Austin and Miami, picked by hand from public listings (Volo Sports, Meetup).
// Players sign up on the organizer's own site: the Join button opens `url`.
// Times carry their city's UTC offset. Checked 2026-12-08; listings drop off on their own once they're over.
export type Listing = {
  id: string;
  // City; Los Angeles when left out.
  m?: MetroKey;
  sport: Sport;
  title: string;
  place: string;
  lat: number;
  lng: number;
  // First (or only) session, with its UTC offset.
  start: string;
  // Repeats every week from `start` until `until` (if given).
  weekly?: boolean;
  until?: string;
  // For leagues: when registration closes. Shown until then.
  closes?: string;
  level: string;
  price: string;
  source: string;
  url: string;
  // Spots taken / total when the organizer shows them. Leave out when unknown.
  have?: number;
  cap?: number;
};

const VOLO_PICKUP = 'https://www.volosports.com/d/';
const VOLO_LEAGUE = 'https://www.volosports.com/program/';

const BGC_SM = { place: 'Boys & Girls Club Santa Monica', lat: 34.0202, lng: -118.4887 };
const EMERSON = { place: 'Emerson Community Charter, Westwood', lat: 34.0526, lng: -118.4348 };
const SMC = { place: 'Santa Monica College', lat: 34.0167, lng: -118.4718 };
const BGC_HOLLY = { place: 'Boys & Girls Club Hollywood', lat: 34.0857, lng: -118.3297 };
const HOLLY_HS = { place: 'Hollywood High School', lat: 34.0989, lng: -118.3385 };

export const LISTINGS: Listing[] = [
  // Volo pickups: show up and play, $6–11 a person.
  { id: 'volo-vb-sm-1208', sport: 'Volleyball', title: 'Volleyball 6v6 Pickup', ...BGC_SM, start: '2026-12-08T20:30:00-08:00', level: 'All levels', price: '$6', source: 'Volo', url: VOLO_PICKUP + '552bb7d0-f1fd-495d-a3f9-5a39b70e46eb', have: 14, cap: 16 },
  { id: 'volo-pb-sm-1209', sport: 'Pickleball', title: 'Pickleball 2v2 Pickup', place: 'Pickle Pop, Santa Monica', lat: 34.0159, lng: -118.4964, start: '2026-12-09T19:30:00-08:00', level: 'All levels', price: '$6', source: 'Volo', url: VOLO_PICKUP + '634ffdf2-59cf-4883-b0e0-b31f6ad5c93b', have: 1, cap: 6 },
  { id: 'volo-soc-smc-1213', sport: 'Soccer', title: 'Soccer 8v8 Pickup', ...SMC, start: '2026-12-13T14:00:00-08:00', level: 'All levels', price: '$6', source: 'Volo', url: VOLO_PICKUP + '7a25cc9d-e85a-494c-a2ea-fa75b5266dfd', have: 2, cap: 20 },
  { id: 'volo-vb-emr-1214', sport: 'Volleyball', title: 'Volleyball 6v6 Pickup', ...EMERSON, start: '2026-12-14T20:00:00-08:00', level: 'All levels', price: '$11', source: 'Volo', url: VOLO_PICKUP + 'fd954574-4ef0-4cb6-ae7e-53745b0ef526', have: 11, cap: 36 },
  { id: 'volo-soc-jams-1214', sport: 'Soccer', title: 'Coed 7v7 Soccer Pickup', place: 'John Adams Middle School, Santa Monica', lat: 34.0128, lng: -118.4776, start: '2026-12-14T21:00:00-08:00', level: 'All levels', price: '$6', source: 'Volo', url: VOLO_PICKUP + '151e9751-8f94-4388-b5ed-b1c2d3475391', have: 0, cap: 24 },
  { id: 'volo-vb-sm-1215', sport: 'Volleyball', title: 'Volleyball 6v6 Pickup', ...BGC_SM, start: '2026-12-15T19:00:00-08:00', level: 'All levels', price: '$6', source: 'Volo', url: VOLO_PICKUP + '3995b169-be55-40ce-8461-bedf95024586', have: 3, cap: 16 },
  { id: 'volo-bb-emr-1215', sport: 'Basketball', title: '5v5 Basketball Pickup', ...EMERSON, start: '2026-12-15T20:00:00-08:00', level: 'All levels', price: '$11', source: 'Volo', url: VOLO_PICKUP + '2d5a2ad1-67e2-4317-a055-0b6880d6b341', have: 7, cap: 15 },
  { id: 'volo-vb-emr-1217', sport: 'Volleyball', title: 'Volleyball 6v6 Pickup', ...EMERSON, start: '2026-12-17T20:00:00-08:00', level: 'All levels', price: '$11', source: 'Volo', url: VOLO_PICKUP + '13ee235a-6c4f-4575-bae1-43a1e6c2a0f4', have: 2, cap: 16 },
  { id: 'volo-bb-emr-0112', sport: 'Basketball', title: '5v5 Basketball Pickup', ...EMERSON, start: '2027-01-12T20:00:00-08:00', level: 'All levels', price: '$11', source: 'Volo', url: VOLO_PICKUP + '3398a2be-dde9-4135-b5e4-1761f5b7b449', have: 2, cap: 15 },

  // Meetup pickup soccer.
  { id: 'mu-playa-vista-sat', sport: 'Soccer', title: 'Saturday Turf Pickup', place: 'Bluff Creek Field, Playa Vista', lat: 33.9752, lng: -118.4224, start: '2026-12-12T08:30:00-08:00', weekly: true, until: '2026-12-28T00:00:00-08:00', level: 'Intermediate–advanced', price: '$15', source: 'Meetup', url: 'https://www.meetup.com/playa-vista-soccer-pickup/events/317539766/' },
  { id: 'mu-futbol-sat-1212', sport: 'Soccer', title: '11v11 Fútbol Pickup', place: 'Sherman Oaks Park', lat: 34.153, lng: -118.444, start: '2026-12-12T06:30:00-08:00', level: 'All levels', price: 'Pay on Venmo/Zelle', source: 'Meetup', url: 'https://www.meetup.com/futbol-pickup/events/317626094/', cap: 24 },
  { id: 'mu-futbol-sun-1213', sport: 'Soccer', title: '11v11 Fútbol Pickup', place: 'Sherman Oaks Park', lat: 34.153, lng: -118.444, start: '2026-12-13T06:30:00-08:00', level: 'All levels', price: '$8', source: 'Meetup', url: 'https://www.meetup.com/futbol-pickup/events/317728251/', cap: 24 },
  // The organizer asks players to sign up on their own site, not Meetup.
  { id: 'cc7v7-mon', sport: 'Soccer', title: 'Monday Night 7v7 Coed', place: 'Culver City High School', lat: 34.0021, lng: -118.4015, start: '2026-12-14T19:30:00-08:00', weekly: true, level: 'All levels', price: '$12', source: 'soccer7v7.com', url: 'https://www.soccer7v7.com' },

  // Volo winter leagues (season starts late January; early-bird price until Dec 12).
  { id: 'volo-lg-bb-holly-sun', sport: 'Basketball', title: 'Basketball League · 8 wks', ...BGC_HOLLY, start: '2027-01-24T18:00:00-08:00', closes: '2027-01-21T23:59:00-08:00', level: 'All levels · 5v5', price: '$95/player', source: 'Volo', url: VOLO_LEAGUE + 'c4d4017d-4f12-4de5-b0f9-5de32a2aa57a' },
  { id: 'volo-lg-bb-cc-mon', sport: 'Basketball', title: 'Coed Basketball League · 10 wks', place: 'Veterans Memorial Bldg, Culver City', lat: 34.0148, lng: -118.4021, start: '2027-01-25T18:00:00-08:00', closes: '2027-01-21T23:59:00-08:00', level: 'All levels · 5v5', price: '$122/player', source: 'Volo', url: VOLO_LEAGUE + '0a302bf0-68c3-4617-9457-4389c02b78bc' },
  { id: 'volo-lg-soc-smc-sun', sport: 'Soccer', title: 'Coed Soccer League · 9 wks', ...SMC, start: '2027-01-24T14:00:00-08:00', closes: '2027-01-21T23:59:00-08:00', level: 'Rec & intermediate · 8v8', price: '$122/player', source: 'Volo', url: VOLO_LEAGUE + 'c92d2f88-34ac-47a7-b38b-9cd170122ac5' },
  { id: 'volo-lg-soc-holly-mon', sport: 'Soccer', title: 'Coed Turf Soccer League · 9 wks', ...HOLLY_HS, start: '2027-01-25T19:00:00-08:00', closes: '2027-01-21T23:59:00-08:00', level: 'All levels · 7v7', price: '$112/player', source: 'Volo', url: VOLO_LEAGUE + '50e7469a-c064-4158-b5fe-f6620f3edb42' },
  { id: 'volo-lg-vb-emr-wed', sport: 'Volleyball', title: 'Indoor Volleyball League · 8 wks', ...EMERSON, start: '2027-01-27T20:00:00-08:00', closes: '2027-01-21T23:59:00-08:00', level: 'All levels · 6v6', price: '$90/player', source: 'Volo', url: VOLO_LEAGUE + '1b313374-97e4-48c1-a90e-454dcb306be2' },
  { id: 'volo-lg-bvb-ov-sat', sport: 'Volleyball', title: 'Beach Volleyball League · 8 wks', place: 'Ocean View Beach, Santa Monica', lat: 34.0035, lng: -118.4893, start: '2027-01-23T13:00:00-08:00', closes: '2027-01-21T23:59:00-08:00', level: 'All levels · 4v4', price: '$95/player', source: 'Volo', url: VOLO_LEAGUE + '5d4370d9-96f7-43c5-a932-6154102feda7' },
  { id: 'volo-lg-bvb-pier-mon', sport: 'Volleyball', title: 'Beach Volleyball League · 8 wks', place: 'Pier Courts, Santa Monica', lat: 34.0088, lng: -118.4975, start: '2027-01-25T19:00:00-08:00', closes: '2027-01-21T23:59:00-08:00', level: 'All levels · 4v4', price: '$95/player', source: 'Volo', url: VOLO_LEAGUE + '5f92da43-c998-486b-aa21-65933b94bcda' },
  // Austin (Meetup)
  { id: 'mu-atx-lakeline-sat', m: 'ATX', sport: 'Soccer', title: '11v11 Saturday Pickup', place: 'Lakeline Park, Cedar Park', lat: 30.488, lng: -97.806, start: '2026-12-12T15:00:00-06:00', weekly: true, level: 'All levels', price: '$3', source: 'Meetup', url: 'https://www.meetup.com/north-austin-soccer/events/317245654/' },
  { id: 'mu-atx-trailhead-thu', m: 'ATX', sport: 'Soccer', title: 'NW Austin Pickup Soccer', place: 'Trailhead Park, Canyon Creek', lat: 30.429, lng: -97.838, start: '2026-12-10T18:30:00-06:00', weekly: true, level: 'All levels', price: 'Free', source: 'Meetup', url: 'https://www.meetup.com/austin-outdoor-soccer-meetup-group/events/317521040/' },
  { id: 'mu-atx-trailhead-mon', m: 'ATX', sport: 'Soccer', title: 'NW Austin Pickup Soccer', place: 'Trailhead Park, Canyon Creek', lat: 30.429, lng: -97.838, start: '2026-12-14T18:30:00-06:00', weekly: true, level: 'All levels', price: 'Free', source: 'Meetup', url: 'https://www.meetup.com/austin-outdoor-soccer-meetup-group/events/317521040/' },
  { id: 'mu-atx-scofield-sun', m: 'ATX', sport: 'Volleyball', title: 'Beach Volleyball 101', place: 'Scofield Farms Park, N Austin', lat: 30.433, lng: -97.68, start: '2026-12-13T14:00:00-06:00', weekly: true, until: '2027-01-31T23:59:00-06:00', level: 'Beginners welcome', price: 'Free', source: 'Meetup', url: 'https://www.meetup.com/i-love-austin-but-i-need-some-f-g-friends/events/317556683/' },

  // Miami (Volo pickups and Meetup)
  { id: 'volo-mia-pb-1209', m: 'MIA', sport: 'Pickleball', title: 'Pickleball Pickup', place: 'Regency Padel, Coral Gables', lat: 25.782, lng: -80.263, start: '2026-12-09T19:00:00-05:00', level: 'All levels', price: '$5', source: 'Volo', url: VOLO_PICKUP + '7daaf2f7-3bfc-4fab-a505-ef1ed666f69e', have: 0, cap: 12 },
  { id: 'volo-mia-vb-1213', m: 'MIA', sport: 'Volleyball', title: 'Beach Volleyball Pickup', place: 'Flow Beach Courts, Brickell', lat: 25.7678, lng: -80.1965, start: '2026-12-13T10:00:00-05:00', level: 'All levels', price: 'Free', source: 'Volo', url: VOLO_PICKUP + '260709f9-07ae-478d-a3d2-883e803867b0', have: 0, cap: 18 },
  { id: 'volo-mia-vb-1214', m: 'MIA', sport: 'Volleyball', title: 'Beach Volleyball 4v4 Pickup', place: 'Flow Beach Courts, Brickell', lat: 25.7678, lng: -80.1965, start: '2026-12-14T18:30:00-05:00', level: 'All levels', price: '$5', source: 'Volo', url: VOLO_PICKUP + '658b5204-ee37-4e9d-a790-86c099579eed', have: 0, cap: 12 },
  { id: 'volo-mia-pb-1215', m: 'MIA', sport: 'Pickleball', title: 'Pickleball Pickup', place: 'Regency Padel, Coral Gables', lat: 25.782, lng: -80.263, start: '2026-12-15T19:00:00-05:00', level: 'All levels', price: '$5', source: 'Volo', url: VOLO_PICKUP + '202a5bb8-6666-4b1f-a2d7-bfa4f5772c2d', have: 0, cap: 12 },
  { id: 'volo-mia-pb-1216', m: 'MIA', sport: 'Pickleball', title: 'Pickleball Pickup', place: 'Regency Padel, Coral Gables', lat: 25.782, lng: -80.263, start: '2026-12-16T19:00:00-05:00', level: 'All levels', price: '$5', source: 'Volo', url: VOLO_PICKUP + 'b4306306-9566-4a99-afd5-ce367a53b027', have: 0, cap: 12 },
  { id: 'volo-mia-pb-1217', m: 'MIA', sport: 'Pickleball', title: 'Pickleball Pickup', place: 'Regency Padel, Coral Gables', lat: 25.782, lng: -80.263, start: '2026-12-17T19:00:00-05:00', level: 'All levels', price: '$5', source: 'Volo', url: VOLO_PICKUP + 'c40835c3-394a-4823-b753-d1679b41e3a8', have: 0, cap: 12 },
  // Runs most nights (Sun–Fri); listed for Tue, Thu and Sun to keep the list short.
  ...[8, 10, 12].map((d) => ({ id: `mu-mia-somi-${d}`, m: 'MIA' as MetroKey, sport: 'Soccer' as Sport, title: '5v5 Pickup Soccer', place: 'SomiSoccer at Elks Lodge, South Miami', lat: 25.7016, lng: -80.2963, start: `2026-12-${String(d + (d === 12 ? 1 : 0)).padStart(2, '0')}T21:00:00-05:00`, weekly: true, level: 'All levels · turf shoes', price: '$10', source: 'Meetup', url: 'https://www.meetup.com/meetup-group-himpvfnq/events/317492022/' })),
  // More LA pickups (Meetup)
  { id: 'mu-pezo-ktown-sat', sport: 'Soccer', title: 'Coed Pickup Soccer', place: 'Koreatown', lat: 34.0597, lng: -118.3009, start: '2026-12-12T17:20:00-08:00', weekly: true, level: 'All levels', price: '$12', source: 'Meetup', url: 'https://www.meetup.com/pezo-pickup-soccer-central-losangeles/events/317545496/', cap: 20 },
  { id: 'mu-pezo-torrance-thu', sport: 'Soccer', title: 'Coed Pickup Soccer', place: 'Torrance', lat: 33.8359, lng: -118.3406, start: '2026-12-10T19:50:00-08:00', weekly: true, level: 'All levels', price: '$10', source: 'Meetup', url: 'https://www.meetup.com/south-bay-co-ed-pickup-soccer-pezo/events/317523149/', cap: 18 },
  { id: 'mu-noho-vb-1210', sport: 'Volleyball', title: 'Thursday Grass Volleyball', place: 'Griffith-Riverside Park, Los Feliz', lat: 34.1167, lng: -118.2703, start: '2026-12-10T16:00:00-08:00', level: 'All levels', price: 'Free', source: 'Meetup', url: 'https://www.meetup.com/nohovolleyball/events/317728128/' },
  { id: 'mu-sorrento-bvb-1212', sport: 'Volleyball', title: 'Saturday Beach Volleyball', place: 'Sorrento Beach, Santa Monica', lat: 34.0215, lng: -118.5106, start: '2026-12-12T08:00:00-08:00', level: 'Intermediate', price: 'Free', source: 'Meetup', url: 'https://www.meetup.com/saturday-santa-monica-sorrento-beach-volleyball/events/317271479/' },
  { id: 'mu-redondo-bvb-1213', sport: 'Volleyball', title: 'Beach Volleyball for Beginners', place: 'Avenue H, Redondo Beach', lat: 33.8203, lng: -118.3905, start: '2026-12-13T13:00:00-08:00', level: 'Beginner–intermediate', price: '$5 no-flake deposit', source: 'Meetup', url: 'https://www.meetup.com/ave-g-redondo-beach-volleyball/events/317557671/', cap: 16 },
  { id: 'mu-mb-bvb-fri', sport: 'Volleyball', title: 'Friday Morning Beach Volleyball', place: '4th St Courts, Manhattan Beach', lat: 33.8793, lng: -118.4091, start: '2026-12-11T09:00:00-08:00', weekly: true, until: '2027-01-01T23:59:00-08:00', level: 'Intermediate+', price: 'Free', source: 'Meetup', url: 'https://www.meetup.com/beachvolleyball-fridaymornings-manhattanbeach/events/317527727/' },

  // Near Claremont (Inland Empire)
  { id: 'mu-rc-vb-tue', m: 'CLA', sport: 'Volleyball', title: 'Coed Pickup Volleyball', place: 'Rancho Cucamonga', lat: 34.1041, lng: -117.5669, start: '2026-12-08T19:00:00-08:00', weekly: true, level: 'All levels', price: 'See Meetup', source: 'Meetup', url: 'https://www.meetup.com/co-ed-outdoor-volleyball-group/events/317632145/', cap: 10 },
  { id: 'mu-rc-vb-thu', m: 'CLA', sport: 'Volleyball', title: 'Coed Pickup Volleyball', place: 'Rancho Cucamonga', lat: 34.1041, lng: -117.5669, start: '2026-12-10T19:00:00-08:00', weekly: true, level: 'All levels', price: 'See Meetup', source: 'Meetup', url: 'https://www.meetup.com/co-ed-outdoor-volleyball-group/events/317703563/', cap: 6 },
  { id: 'mu-fontana-soc-sat', m: 'CLA', sport: 'Soccer', title: 'Saturday Coed Soccer', place: 'Rosena Park East, Fontana', lat: 34.1441, lng: -117.4712, start: '2026-12-12T07:15:00-08:00', weekly: true, level: 'Beginners & up', price: 'Free', source: 'Meetup', url: 'https://www.meetup.com/fontanasoccer/events/317539860/' },

  // More Miami and Austin
  { id: 'mu-mia-ksp-wed', m: 'MIA', sport: 'Soccer', title: 'Coed 7v7 Soccer', place: 'Kendall Soccer Park', lat: 25.6922, lng: -80.4018, start: '2026-12-09T20:00:00-05:00', weekly: true, until: '2026-12-30T23:59:00-05:00', level: 'All levels', price: '$15.50', source: 'Meetup', url: 'https://www.meetup.com/miami-international-coed-soccer-meetup/events/316949738/' },
  { id: 'mu-mia-musclebeach-1212', m: 'MIA', sport: 'Volleyball', title: 'Beach Volleyball, Beginner Friendly', place: 'Muscle Beach, South Beach', lat: 25.7792, lng: -80.1314, start: '2026-12-12T09:10:00-05:00', level: 'Beginners welcome', price: 'Free', source: 'Meetup', url: 'https://www.meetup.com/miami-beach-beach-volleyball-beginner-friendly/events/317633913/' },
  { id: 'mu-atx-pickleland-1211', m: 'ATX', sport: 'Pickleball', title: 'Afrobeats Pickleball Night', place: 'Pickleland, Pflugerville', lat: 30.4905, lng: -97.5545, start: '2026-12-11T20:00:00-06:00', level: 'All levels', price: '$15', source: 'Meetup', url: 'https://www.meetup.com/north-austin-pickleball-community-at-pickleland/events/317537529/' },
];

// Listings still worth showing at `now`, as games, soonest first. `fresh` are the listings the daily refresh
// stored in Firestore; bundled ones are kept only when no fresh listing has the same sign-up link.
export function realGames(now = Date.now(), fresh: Listing[] = []): Game[] {
  const out: (Game & { at: number })[] = [];
  const freshUrls = new Set(fresh.map((l) => l.url));
  const all = [...fresh, ...LISTINGS.filter((l) => !freshUrls.has(l.url))];
  for (const l of all) {
    let at = Date.parse(l.start);
    if (l.closes) {
      // Leagues stay up until sign-ups close.
      if (now > Date.parse(l.closes)) continue;
    } else {
      // A session drops off an hour after it starts; weekly ones roll on to the next week.
      if (l.weekly) while (at + 3600000 < now) at += WEEK;
      if (at + 3600000 < now) continue;
      if (l.until && at > Date.parse(l.until)) continue;
    }
    const m = l.m ?? 'LA';
    const LA = tzOf(m);
    out.push({
      id: l.id,
      sport: l.sport,
      title: l.title,
      place: l.place,
      m,
      lat: l.lat,
      lng: l.lng,
      day: dayLabel(at, now, LA),
      time: parts(at, LA).time,
      level: l.closes ? `${l.level} · sign up by ${shortDate(Date.parse(l.closes), LA)}` : l.level,
      have: l.have ?? 0,
      cap: l.cap ?? 0,
      url: l.url,
      source: l.source,
      price: l.price,
      at,
    });
  }
  return out.sort((a, b) => a.at - b.at).map(({ at: _at, ...g }) => g);
}
