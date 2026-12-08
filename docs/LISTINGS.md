# Real game listings

`src/listings.ts` holds a hand-picked set of real pickups and leagues around Los Angeles, Austin and Miami, taken from public pages
(Volo Sports, Meetup). Each one links to the organizer's sign-up page, and the app's **Sign up ↗** button
opens it. GoodGame doesn't take sign-ups or payments for these.

- Listings show up for everyone, with or without Demo mode.
- One-off sessions drop off an hour after they start. `weekly: true` ones roll forward each week
  (until `until`, if set). Leagues (`closes`) stay up until registration closes.
- Leave `have`/`cap` out when the organizer doesn't show a roster; the app then shows the price and source
  instead of spots left.

To refresh: check the organizer pages, edit `LISTINGS`, and ship with an EAS update or a new build.
Players hosting their own games on GoodGame will replace most of this list over time.

Each listing's `start` carries its city's UTC offset (e.g. `-06:00` for Austin), and the app shows times in that
city's zone. Set `m` for listings outside LA. Claremont's listings are the nearest public pickups (Rancho Cucamonga, Fontana); games hosted there fill it.
