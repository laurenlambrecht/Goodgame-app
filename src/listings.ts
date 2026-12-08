import { Game, Sport } from './data';

// Real games and leagues around LA, picked by hand from public listings (Volo Sports, Meetup).
// Players sign up on the organizer's own site: the Join button opens `url`.
// Times are Pacific. Checked 2026-12-08; listings drop off on their own once they're over.
type Listing = {
  id: string;
  sport: Sport;
  title: string;
  place: string;
  lat: number;
  lng: number;
  // First (or only) session, Pacific time.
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
];

const DAY = 86400000;
const WEEK = 7 * DAY;
const MO = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

// Pacific wall-clock parts of a moment. Listings are LA-only, so a fixed zone keeps labels right
// whatever zone the phone is in.
function pacific(t: number) {
  let p: Intl.DateTimeFormatPart[];
  try {
    p = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(new Date(t));
  } catch {
    // No time zone support: fall back to the phone's own zone.
    const d = new Date(t);
    const h = d.getHours();
    p = [
      { type: 'year', value: String(d.getFullYear()) },
      { type: 'month', value: String(d.getMonth() + 1) },
      { type: 'day', value: String(d.getDate()) },
      { type: 'weekday', value: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()] },
      { type: 'hour', value: String(h % 12 || 12) },
      { type: 'minute', value: String(d.getMinutes()).padStart(2, '0') },
      { type: 'dayPeriod', value: h < 12 ? 'AM' : 'PM' },
    ];
  }
  const v = (k: string) => p.find((x) => x.type === k)?.value ?? '';
  return {
    ymd: Date.UTC(+v('year'), +v('month') - 1, +v('day')),
    month: +v('month') - 1,
    day: +v('day'),
    weekday: v('weekday').slice(0, 3).toUpperCase(),
    time: `${v('hour')}${v('minute') === '00' ? '' : ':' + v('minute')}${v('dayPeriod')}`,
  };
}

function short(t: number) {
  const a = pacific(t);
  return `${MO[a.month][0]}${MO[a.month].slice(1).toLowerCase()} ${a.day}`;
}

function dayLabel(t: number, now: number) {
  const a = pacific(t);
  const days = Math.round((a.ymd - pacific(now).ymd) / DAY);
  if (days === 0) return 'TODAY';
  if (days === 1) return 'TMRW';
  if (days < 7) return a.weekday;
  return `${MO[a.month]} ${a.day}`;
}

// Listings still worth showing at `now`, as games, soonest first.
export function realGames(now = Date.now()): Game[] {
  const out: (Game & { at: number })[] = [];
  for (const l of LISTINGS) {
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
    out.push({
      id: l.id,
      sport: l.sport,
      title: l.title,
      place: l.place,
      m: 'LA',
      lat: l.lat,
      lng: l.lng,
      day: dayLabel(at, now),
      time: pacific(at).time,
      level: l.closes ? `${l.level} · sign up by ${short(Date.parse(l.closes))}` : l.level,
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
