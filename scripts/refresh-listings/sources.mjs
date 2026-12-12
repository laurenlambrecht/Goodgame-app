// Finds real upcoming pickup games and leagues on Volo Sports and Meetup.
// Each finder returns listings shaped like src/listings.ts `Listing`, plus `start`/`closes` as ISO strings.

export const CITIES = [
  { m: 'LA', name: 'Los Angeles', tz: 'America/Los_Angeles', center: [34.03, -118.35], radiusKm: 45, volo: 'los-angeles', meetup: ['us--ca--Los Angeles'] },
  { m: 'CLA', name: 'Claremont', tz: 'America/Los_Angeles', center: [34.1, -117.71], radiusKm: 30, meetup: ['us--ca--Claremont', 'us--ca--Pomona', 'us--ca--Rancho Cucamonga'] },
  { m: 'SF', name: 'San Francisco', tz: 'America/Los_Angeles', center: [37.77, -122.33], radiusKm: 30, volo: 'san-francisco', meetup: ['us--ca--San Francisco', 'us--ca--Oakland'] },
  { m: 'ATX', name: 'Austin', tz: 'America/Chicago', center: [30.33, -97.75], radiusKm: 40, meetup: ['us--tx--Austin'] },
  { m: 'MIA', name: 'Miami', tz: 'America/New_York', center: [25.77, -80.25], radiusKm: 35, volo: 'miami', meetup: ['us--fl--Miami'] },
];

const SPORTS = [
  ['Pickleball', /pickleball/i],
  ['Tennis', /(?<!table )tennis/i],
  ['Volleyball', /volley|vball/i],
  ['Basketball', /basketball|hoops|\bbball\b/i],
  ['Soccer', /soccer|f[uú]tbol|futsal|\b\d{1,2}\s?v\s?\d{1,2}\b.*(field|turf)/i],
];
// Titles that aren't a game adults can just sign up for.
const SKIP = /youth|kids|\bu\d{1,2}\b|ages? \d|camp|clinic|workshop|lesson|training session|virtual|online|subscription|orientation|tryout|watch party|viewing|table tennis|ping.?pong|kayak|walking soccer|(?<!tennis )singles(?! (tennis|match|play|ladder))|mixer|dating|tinder/i;

export const sportOf = (text) => SPORTS.find(([, re]) => re.test(text))?.[0] ?? null;
export const skip = (text) => SKIP.test(text);

function km([a, b], [c, d]) {
  const r = Math.PI / 180;
  const x = Math.sin(((c - a) * r) / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
}
export const nearCity = (city, lat, lng) => typeof lat === 'number' && typeof lng === 'number' && km(city.center, [lat, lng]) <= city.radiusKm;

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36';
async function get(url) {
  const r = await fetch(url, { headers: { 'user-agent': UA, accept: 'text/html' } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.text();
}

// ---------- Volo ----------

// Volo's discover pages embed their data as escaped JSON. Pull out every object that starts with {"_id":
function voloObjects(html) {
  const s = html.replace(/\\"/g, '"');
  const out = [];
  let i = 0;
  while ((i = s.indexOf('{"_id":"', i)) !== -1) {
    let depth = 0;
    let inStr = false;
    let j = i;
    for (; j < s.length; j++) {
      const c = s[j];
      if (inStr) {
        if (c === '\\') j++;
        else if (c === '"') inStr = false;
      } else if (c === '"') inStr = true;
      else if (c === '{') depth++;
      else if (c === '}' && --depth === 0) break;
    }
    try {
      out.push(JSON.parse(s.slice(i, j + 1)));
    } catch {
      // Not a clean object; skip it.
    }
    i += 8;
  }
  return out;
}

// The UTC moment when it's `hhmm` ("19:00") on the local calendar day of `iso` in time zone `tz`.
export function atLocalTime(iso, hhmm, tz) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
  const p = (t) => Object.fromEntries(f.formatToParts(new Date(t)).map((x) => [x.type, +x.value]));
  const d = p(Date.parse(iso));
  const [h, mi] = hhmm.split(':').map(Number);
  const wall = Date.UTC(d.year, d.month - 1, d.day, h, mi);
  // Shift by the zone's offset at that moment (twice, in case it lands across a DST change).
  let t = wall;
  for (let k = 0; k < 2; k++) {
    const q = p(t);
    t += wall - Date.UTC(q.year, q.month - 1, q.day, q.hour, q.minute);
  }
  return new Date(t).toISOString();
}

const fmt = (f) => (f && /^\d+v\d+$/i.test(f) ? f : '');
const dollars = (cents) => (cents == null ? '' : cents === 0 ? 'Free' : `$${Math.round(cents / 100)}`);
const shortPlace = (v) => [v.shorthand_name, v.neighborhoodByNeighborhoodId?.name].filter(Boolean).join(', ');

export function parseVoloPickups(html, city) {
  const out = [];
  for (const o of voloObjects(html)) {
    const l = o.league;
    const v = l?.venueByVenue;
    if (!o.event_start_date || !l || l.program_type !== 'PICKUP' || !v) continue;
    const sport = sportOf(l.sportBySport?.name ?? l.display_name ?? '');
    if (!sport || !nearCity(city, v.latitude, v.longitude)) continue;
    const reg = l.registrationByRegistration ?? {};
    out.push({
      id: `volo-${o._id}`,
      m: city.m,
      sport,
      title: `${sport}${fmt(l.format_type) ? ' ' + fmt(l.format_type) : ''} Pickup`,
      place: shortPlace(v),
      lat: v.latitude,
      lng: v.longitude,
      start: new Date(o.event_start_date).toISOString(),
      level: 'All levels',
      price: dollars(l.discover_current_phase_non_member_price_with_fees_cents),
      source: 'Volo',
      url: `https://www.volosports.com/d/${o._id}`,
      ...(reg.max_registration_size ? { have: l.registrants_aggregate?.aggregate?.count ?? 0, cap: reg.max_registration_size } : {}),
    });
  }
  return out;
}

export function parseVoloLeagues(html, city) {
  const out = [];
  for (const l of voloObjects(html)) {
    const v = l.venueByVenue;
    const reg = l.registrationByRegistration ?? {};
    if (l.program_type !== 'LEAGUE' || !l.start_date || !v || !reg.registration_close_date) continue;
    const sport = sportOf(l.sportBySport?.name ?? '');
    if (!sport || !nearCity(city, v.latitude, v.longitude)) continue;
    out.push({
      id: `volo-${l._id}`,
      m: city.m,
      sport,
      title: `${l.gender === 'coed' ? 'Coed ' : ''}${sport} League${l.num_weeks_estimate ? ` · ${l.num_weeks_estimate} wks` : ''}`,
      place: shortPlace(v),
      lat: v.latitude,
      lng: v.longitude,
      start: l.start_time_estimate ? atLocalTime(l.start_date, l.start_time_estimate, city.tz) : new Date(l.start_date).toISOString(),
      closes: new Date(reg.registration_close_date).toISOString(),
      level: `All levels${fmt(l.format_type) ? ' · ' + fmt(l.format_type) : ''}`,
      price: `${dollars(l.discover_current_phase_non_member_price_with_fees_cents)}/player`,
      source: 'Volo',
      url: `https://www.volosports.com/program/${l._id}`,
    });
  }
  return out;
}

export async function volo(city) {
  if (!city.volo) return [];
  const base = `https://www.volosports.com/discover/${city.volo}`;
  const [p, l] = await Promise.all([get(`${base}?category=daily-sports&programType=pickup`), get(`${base}?category=leagues`)]);
  return [...parseVoloPickups(p, city), ...parseVoloLeagues(l, city)];
}

// ---------- Meetup ----------

function apollo(html) {
  const m = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/);
  if (!m) return {};
  return JSON.parse(m[1])?.props?.pageProps?.__APOLLO_STATE__ ?? {};
}

// Event links from a Meetup search page that look like games in one of our sports.
export function parseMeetupFind(html) {
  return Object.values(apollo(html))
    .filter((e) => e?.__typename === 'Event' && e.eventUrl && e.eventType !== 'ONLINE' && sportOf(e.title) && !skip(e.title))
    .map((e) => ({ url: e.eventUrl.split('?')[0], title: e.title }));
}

// One Meetup event page → a listing, or null when it has no venue or is outside the city.
export function parseMeetupEvent(html, url, city) {
  const st = apollo(html);
  const id = url.match(/events\/(\d+)/)?.[1];
  const e = Object.values(st).find((x) => x?.__typename === 'Event' && x.eventUrl?.includes(`/events/${id}`));
  const v = Object.values(st).find((x) => x?.__typename === 'Venue');
  if (!e || !v || !e.dateTime) return null;
  const lng = v.lng ?? v.lon;
  const sport = sportOf(e.title);
  if (!sport || skip(e.title) || !nearCity(city, v.lat, lng)) return null;
  const fee = e.feeSettings?.amount;
  const title = e.title.replace(/[\p{Extended_Pictographic}️‍]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 40);
  return {
    id: `mu-${id}`,
    m: city.m,
    sport,
    title,
    place: [v.name, v.city].filter((x, i, a) => x && a.indexOf(x) === i).join(', ').slice(0, 60),
    lat: v.lat,
    lng,
    start: new Date(e.dateTime).toISOString(),
    level: /beginner/i.test(e.title) ? 'Beginners welcome' : /advanced|high.level|competitive/i.test(e.title) ? 'Advanced' : 'All levels',
    price: fee ? `$${fee}` : '',
    source: 'Meetup',
    url,
    ...(e.maxTickets ? { have: e.going?.totalCount ?? 0, cap: e.maxTickets } : {}),
  };
}

const KEYWORDS = ['pickup soccer', 'pickup basketball', 'volleyball', 'pickleball open play', 'tennis'];

export async function meetup(city, maxEvents = 40) {
  // One list per keyword, then take from each in turn, so the last keyword isn't crowded out by the cap.
  const seen = new Set();
  const byKey = KEYWORDS.map(() => []);
  for (const loc of city.meetup ?? []) {
    for (const [ki, k] of KEYWORDS.entries()) {
      try {
        const html = await get(`https://www.meetup.com/find/?keywords=${encodeURIComponent(k)}&location=${encodeURIComponent(loc)}&source=EVENTS`);
        for (const e of parseMeetupFind(html)) if (!seen.has(e.url)) (seen.add(e.url), byKey[ki].push(e));
      } catch (err) {
        console.warn(`meetup search failed (${city.name}, ${k}): ${err.message}`);
      }
    }
  }
  const out = [];
  const picked = [];
  for (let i = 0; picked.length < maxEvents && byKey.some((l) => i < l.length); i++) for (const l of byKey) if (l[i] && picked.length < maxEvents) picked.push(l[i]);
  for (const { url } of picked) {
    try {
      const l = parseMeetupEvent(await get(url), url, city);
      if (l) out.push(l);
    } catch (err) {
      console.warn(`meetup event failed: ${err.message}`);
    }
  }
  return out;
}
