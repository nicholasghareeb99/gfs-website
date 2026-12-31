// Which visit times are open. This is the one place with that rule: the booking page asks for it now, a phone
// assistant can ask for the same answer later (POST {"openTimes":true} to the ballpark-price function).
//
// It only reads. The hours, the blocked dates and the taken hours come from the staff app
// (settings/bookingAvailability: Schedule > Booking Availability Settings), and the hours other customers asked for
// come from the website bookings that the office has not handled yet. What goes out is days and times, nothing else:
//   [{ date: '2027-01-05', times: ['9:00 AM', '1:00 PM'] }, ...]
//
// Days and times are Toledo days and times, written as text. No device clock or time zone is used on them, so they
// are the same everywhere and on the days the clock changes.
export const OFFICE_ZONE = 'America/New_York';
export const FIRST_DAY = 1;   // tomorrow: nobody can ask for a visit today
export const LAST_DAY = 90;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MAX_BOOKINGS = 500;

const zoneDay = new Intl.DateTimeFormat('en-CA', { timeZone: OFFICE_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' });
export const officeToday = now => zoneDay.format(now);
export function addDays(day, count) {
  const date = new Date(day + 'T12:00:00Z');
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}
export const weekdayOf = day => WEEKDAYS[new Date(day + 'T12:00:00Z').getUTCDay()];

// '9:00 AM' or '14:00' -> minutes after midnight. Anything else, such as "Morning (8 am - 12 pm)", is not one hour: null.
export function minutesOf(time) {
  const match = /^\s*(\d{1,2}):([0-5]\d)\s*(AM|PM)?\s*$/i.exec(String(time ?? ''));
  if (!match) return null;
  const hour = Number(match[1]), half = match[3]?.toUpperCase();
  if (half ? hour < 1 || hour > 12 : hour > 23) return null;
  return (half ? hour % 12 + (half === 'PM' ? 12 : 0) : hour) * 60 + Number(match[2]);
}
const label = minutes => (Math.floor(minutes / 60) % 12 || 12) + ':' + String(minutes % 60).padStart(2, '0') + (minutes < 720 ? ' AM' : ' PM');
const list = value => Array.isArray(value) ? value : [];

// The staff app marks a booking "converted" when it becomes a job (its schedule then holds the hour, also after a
// move) and "lost" when the office drops it. A deleted booking is simply gone. All others still wait for the office.
const handled = /^(?:converted|lost|dead|spam|archived|declined|cancell?ed)$/i;
export const stillAsked = booking => !handled.test(String(booking?.status ?? '').trim());

function savedWeek(settings) {
  const week = settings?.availability;
  return week && typeof week === 'object' && WEEKDAYS.some(day => Array.isArray(week[day]?.slots)) ? week : null;
}
// The weekdays the office goes out on, Monday first: ['Mon', 'Tue', ...]. null: no hours saved.
export function visitWeekdays(settings) {
  const week = savedWeek(settings);
  return week && [...WEEKDAYS.slice(1), 'Sun'].filter(day => week[day]?.enabled && list(week[day].slots).some(time => minutesOf(time) !== null));
}
// null: the office never saved its hours, so there is nothing to offer by the hour.
export function openTimes(settings, bookings = [], now = new Date()) {
  const week = savedWeek(settings);
  if (!week) return null;
  const blocked = new Set(list(settings.blockedDates));
  const asked = new Map();
  for (const booking of bookings) {
    const at = minutesOf(booking?.time || booking?.timeSlot);
    if (at === null || !stillAsked(booking)) continue;
    const day = String(booking.date ?? '').slice(0, 10);
    asked.set(day, (asked.get(day) || new Set()).add(at));
  }
  const today = officeToday(now), days = [];
  for (let ahead = FIRST_DAY; ahead <= LAST_DAY; ahead++) {
    const date = addDays(today, ahead), hours = week[weekdayOf(date)];
    if (!hours?.enabled || blocked.has(date)) continue;
    const taken = new Set(list(settings.bookedSlots?.[date]).map(minutesOf));
    const times = [...new Set(list(hours.slots).map(minutesOf))]
      .filter(at => at !== null && !taken.has(at) && !asked.get(date)?.has(at))
      .sort((a, b) => a - b).map(label);
    if (times.length) days.push({ date, times });
  }
  return days;
}

// ---- reading the two records --------------------------------------------------------------------------------------
function plain(value) {
  if (!value || typeof value !== 'object') return undefined;
  if ('mapValue' in value) return fields(value.mapValue.fields);
  if ('arrayValue' in value) return list(value.arrayValue.values).map(plain);
  if ('integerValue' in value) return Number(value.integerValue);
  for (const kind of ['stringValue', 'booleanValue', 'doubleValue', 'timestampValue']) if (kind in value) return value[kind];
  return undefined;
}
const fields = map => Object.fromEntries(Object.entries(map || {}).map(([key, value]) => [key, plain(value)]));

const READ_MS = 4000;
async function readHours(fetcher, base, headers) {
  const mask = ['availability', 'blockedDates', 'bookedSlots'].map(name => 'mask.fieldPaths=' + name).join('&');
  const response = await fetcher(base + '/settings/bookingAvailability?' + mask, { headers, signal: AbortSignal.timeout(READ_MS) });
  if (response.status === 404) return null;
  if (!response.ok) throw Error('Could not read the visit hours (HTTP ' + response.status + ')');
  return fields((await response.json()).fields);
}
// Only the day, the time and the status of each booking are asked for. Names and addresses never leave the database.
async function readBookings(fetcher, base, headers, today) {
  const response = await fetcher(base + ':runQuery', {
    method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(READ_MS),
    body: JSON.stringify({ structuredQuery: {
      select: { fields: ['date', 'time', 'timeSlot', 'status'].map(fieldPath => ({ fieldPath })) },
      from: [{ collectionId: 'bookings' }],
      where: { fieldFilter: { field: { fieldPath: 'date' }, op: 'GREATER_THAN_OR_EQUAL', value: { stringValue: today } } },
      orderBy: [{ field: { fieldPath: 'date' }, direction: 'ASCENDING' }],
      limit: MAX_BOOKINGS,
    } }),
  });
  if (!response.ok) throw Error('HTTP ' + response.status);
  return list(await response.json()).filter(row => row.document).map(row => fields(row.document.fields));
}

// The answer is kept for a minute, so many visitors cost one read.
const KEEP_MS = 60_000;
let kept = null;
export function forgetOpenTimes() { kept = null; callers.clear(); }

// {weekdays, days, source}. weekdays and days are null when the hours were never saved. source is for whoever checks the website:
//   'full'       hours, schedule and website bookings were read
//   'hours-only' the website bookings could not be read, so an hour that was just asked for can still be listed
//   'not-set'    no hours saved
// Throws when the hours cannot be read.
export async function readOpenTimes({ fetcher, project, token, now = new Date() }) {
  if (!kept || kept.project !== project || now - kept.at >= KEEP_MS || now < kept.at) {
    const base = 'https://firestore.googleapis.com/v1/projects/' + project + '/databases/(default)/documents';
    const headers = { Authorization: 'Bearer ' + token };
    const [settings, bookings] = await Promise.all([
      readHours(fetcher, base, headers),
      readBookings(fetcher, base, headers, officeToday(now)).catch(error => {
        console.warn('Open times: website bookings could not be read (' + (error?.message || 'no answer') + '). Hours that were just asked for may still be listed.' +
          (error?.message === 'HTTP 403' ? ' The website key needs the right datastore.entities.list.' : ''));
        return null;
      }),
    ]);
    kept = { project, at: +now, settings, bookings };
  }
  const days = openTimes(kept.settings, kept.bookings || [], now);
  return { weekdays: visitWeekdays(kept.settings), days, source: days === null ? 'not-set' : kept.bookings ? 'full' : 'hours-only' };
}

// A small limit for each caller. It lives in the running function only: it stops a loop, not a determined person.
const callers = new Map();
const CALLS_A_MINUTE = 20;
export function tooManyCalls(caller, nowMs) {
  for (const [key, row] of callers) if (nowMs - row.at >= 60_000) callers.delete(key);
  if (callers.size > 5000) callers.clear();
  const row = callers.get(caller) || { at: nowMs, count: 0 };
  row.count++;
  callers.set(caller, row);
  return row.count > CALLS_A_MINUTE;
}
