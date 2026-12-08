// Labels for when a game happens: "TODAY", "TMRW", "SAT", "JAN 24" and "7:30PM".

export const DAY = 86400000;
export const WEEK = 7 * DAY;
const MO = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const WD = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

type Parts = { ymd: number; month: number; day: number; weekday: string; time: string };

// Wall-clock parts of a moment in `timeZone`, or in the phone's own zone when it's left out.
export function parts(t: number, timeZone?: string): Parts {
  if (timeZone) {
    try {
      const p = new Intl.DateTimeFormat('en-US', {
        timeZone,
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        weekday: 'short',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }).formatToParts(new Date(t));
      const v = (k: string) => p.find((x) => x.type === k)?.value ?? '';
      return {
        ymd: Date.UTC(+v('year'), +v('month') - 1, +v('day')),
        month: +v('month') - 1,
        day: +v('day'),
        weekday: v('weekday').slice(0, 3).toUpperCase(),
        time: `${v('hour')}${v('minute') === '00' ? '' : ':' + v('minute')}${v('dayPeriod').toUpperCase()}`,
      };
    } catch {
      // No time zone support: fall through to the phone's own zone.
    }
  }
  const d = new Date(t);
  const h = d.getHours();
  const m = d.getMinutes();
  return {
    ymd: Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()),
    month: d.getMonth(),
    day: d.getDate(),
    weekday: WD[d.getDay()],
    time: `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''}${h < 12 ? 'AM' : 'PM'}`,
  };
}

export function dayLabel(t: number, now: number, timeZone?: string) {
  const a = parts(t, timeZone);
  const days = Math.round((a.ymd - parts(now, timeZone).ymd) / DAY);
  if (days === 0) return 'TODAY';
  if (days === 1) return 'TMRW';
  if (days > 1 && days < 7) return a.weekday;
  return `${MO[a.month]} ${a.day}`;
}

// "Jan 21"
export function shortDate(t: number, timeZone?: string) {
  const a = parts(t, timeZone);
  return `${MO[a.month][0]}${MO[a.month].slice(1).toLowerCase()} ${a.day}`;
}
