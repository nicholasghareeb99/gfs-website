// The open visit times: the rule, and the question the booking page asks the server. Made-up data, no network.
import assert from 'node:assert/strict';
import test from 'node:test';
import { handle, resetCaches } from '../netlify/functions/ballpark-price.mjs';
import { addDays, forgetOpenTimes, minutesOf, officeToday, openTimes, stillAsked, tooManyCalls, visitWeekdays } from '../netlify/lib/open-times.mjs';
import { fakeSchedule, priceFunctionEnv, read } from './helpers.mjs';

const now = new Date('2027-01-04T15:00:00Z');                 // Monday, 10 AM in Toledo
const HOURS = ['9:00 AM', '10:00 AM', '1:00 PM'];
const week = (changes = {}) => ({ ...Object.fromEntries(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => [d, { enabled: i < 5, slots: HOURS }])), ...changes });
const on = (days, date) => days.find(d => d.date === date)?.times;

test('his weekdays and hours, from tomorrow to 90 days ahead', () => {
  const days = openTimes({ availability: week() }, [], now);
  assert.deepEqual(days[0], { date: '2027-01-05', times: HOURS });
  assert.equal(on(days, '2027-01-04'), undefined, 'not today');
  assert.equal(on(days, '2027-01-09'), undefined, 'Saturday is off in the settings');
  assert.equal(on(days, '2027-01-10'), undefined, 'Sunday is off in the settings');
  assert.equal(days.at(-1).date, '2027-04-02', 'the last weekday inside 90 days');
  assert.ok(days.every(d => d.date <= '2027-04-04'));
  const saturday = openTimes({ availability: week({ Sat: { enabled: true, slots: ['8:00 AM'] } }) }, [], now);
  assert.deepEqual(on(saturday, '2027-01-09'), ['8:00 AM'], 'his settings decide, no weekday is fixed here');
});

test('blocked dates and taken hours are left out, a full day is not listed', () => {
  const days = openTimes({ availability: week(), blockedDates: ['2027-01-06'],
    bookedSlots: { '2027-01-05': ['9:00 AM'], '2027-01-07': [...HOURS, '4:00 PM'], '2027-01-08': ['Morning (8 am - 12 pm)'] } }, [], now);
  assert.deepEqual(on(days, '2027-01-05'), ['10:00 AM', '1:00 PM']);
  assert.equal(on(days, '2027-01-06'), undefined);
  assert.equal(on(days, '2027-01-07'), undefined);
  assert.deepEqual(on(days, '2027-01-08'), HOURS, 'a part of the day holds no hour');
});

test('an open website request holds its one hour, and gives it back when the office is done with it', () => {
  const ask = status => on(openTimes({ availability: week() }, [{ date: '2027-01-05', time: '10:00 AM', status }], now), '2027-01-05');
  for (const status of [undefined, '', 'new', 'contacted', 'quoted']) assert.deepEqual(ask(status), ['9:00 AM', '1:00 PM'], String(status));
  for (const status of ['lost', 'converted', 'Cancelled', 'canceled', 'Declined', 'archived']) {
    assert.equal(stillAsked({ status }), false);
    assert.deepEqual(ask(status), HOURS, status);
  }
  const none = openTimes({ availability: week() }, [{ date: '2027-01-05', time: 'Morning (8 am - 12 pm)' }, { date: '2027-01-05', time: '6:00 AM' }, { date: '2027-01-05' }, null], now);
  assert.deepEqual(on(none, '2027-01-05'), HOURS, 'a window or an hour he does not offer holds nothing');
});

test('a visit the office moved holds its new hour only', () => {
  const settings = { availability: week(), bookedSlots: { '2027-01-06': ['1:00 PM'] } };
  const days = openTimes(settings, [{ date: '2027-01-05', time: '9:00 AM', status: 'converted' }], now);
  assert.deepEqual(on(days, '2027-01-05'), HOURS);
  assert.deepEqual(on(days, '2027-01-06'), ['9:00 AM', '10:00 AM']);
});

test('never saved is not the same as nothing open', () => {
  for (const settings of [null, undefined, {}, { bookedSlots: { '2027-01-05': ['9:00 AM'] }, syncedAt: 'x' }, { availability: {} }, { availability: 'x' }]) {
    assert.equal(openTimes(settings, [], now), null);
  }
  const off = Object.fromEntries(Object.keys(week()).map(d => [d, { enabled: false, slots: HOURS }]));
  assert.deepEqual(openTimes({ availability: off }, [], now), []);
});

test('Toledo days on every clock, also around the clock change', () => {
  assert.equal(officeToday(new Date('2027-01-05T04:30:00Z')), '2027-01-04', 'late evening in Toledo is still that day');
  assert.equal(officeToday(new Date('2027-01-05T05:30:00Z')), '2027-01-05');
  assert.equal(openTimes({ availability: week() }, [], new Date('2027-01-05T04:30:00Z'))[0].date, '2027-01-05');
  // Clocks go forward on Sunday Mar 14, 2027 and back on Sunday Nov 7, 2027. Monday follows with its normal hours.
  for (const [saturday, monday] of [['2027-03-13', '2027-03-15'], ['2027-11-06', '2027-11-08']]) {
    for (const clock of ['T04:59:00Z', 'T05:01:00Z', 'T12:00:00Z', 'T23:59:00Z']) {
      const days = openTimes({ availability: week() }, [], new Date(saturday + clock));
      assert.deepEqual(on(days, monday), HOURS);
      assert.equal(new Set(days.map(d => d.date)).size, days.length, 'no day twice');
    }
    assert.equal(addDays(saturday, 2), monday);
  }
});

test('the weekdays he goes out on', () => {
  assert.equal(visitWeekdays({ bookedSlots: {} }), null);
  assert.deepEqual(visitWeekdays({ availability: week({ Sat: { enabled: true, slots: ['8:00 AM'] }, Tue: { enabled: true, slots: [] }, Wed: { enabled: false, slots: HOURS } }) }), ['Mon', 'Thu', 'Fri', 'Sat']);
});

test('older fields beside the hours and an old sync time change nothing', () => {
  const old = { startTime: '08:00', endTime: '17:00', slotDuration: 60, maxPerDay: 1, availableDays: { Sat: true }, syncedAt: '2026-12-08T12:00:00.000Z', blockedDates: [] };
  assert.deepEqual(openTimes({ ...old, availability: week(), bookedSlots: { '2027-01-05': ['9:00 AM'] } }, [], now),
    openTimes({ availability: week(), bookedSlots: { '2027-01-05': ['9:00 AM'] } }, [], now));
});

test('hours are read as written', () => {
  assert.deepEqual(['12:00 AM', '8:00 AM', '12:00 PM', '1:30 pm', '09:00 AM', '14:00', '09:00'].map(minutesOf), [0, 480, 720, 810, 540, 840, 540]);
  for (const bad of ['', null, '24:00', '13:00 PM', '0:30 AM', 'Evening (5 - 6 pm)', '9 AM']) assert.equal(minutesOf(bad), null);
  const odd = openTimes({ availability: week({ Tue: { enabled: true, slots: ['1:00 PM', '9:00 AM', '9:00 AM', '', 7] } }) }, [], now);
  assert.deepEqual(on(odd, '2027-01-05'), ['9:00 AM', '1:00 PM'], 'in order, once each');
});

// ---- the question to the server ----
const env = priceFunctionEnv();
const ask = (world, { headers = {}, body = { openTimes: true }, at = now } = {}) => handle(new Request('https://ghareebfence.com/.netlify/functions/ballpark-price', {
  method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body),
}), { env, fetcher: world.fetcher, now: Math.floor(at / 1000) });
const fresh = () => { resetCaches(); forgetOpenTimes(); };

test('the answer holds days and times, nothing else', async () => {
  fresh();
  const world = fakeSchedule({
    settings: { availability: week(), blockedDates: ['2027-01-06'], bookedSlots: { '2027-01-05': ['9:00 AM'] }, note: 'PRIVATE' },
    bookings: [{ date: '2027-01-05', time: '10:00 AM', name: 'Test Customer', phone: '4195550142', address: '1 Main St', notes: 'PRIVATE' }, { date: '2026-12-01', time: '1:00 PM' }],
  });
  const response = await ask(world), text = await response.text(), answer = JSON.parse(text);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('x-open-times'), 'full');
  assert.deepEqual(Object.keys(answer), ['hoursSet', 'weekdays', 'days']);
  assert.deepEqual(answer.weekdays, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], 'the days named on the page come from the same settings');
  assert.equal(answer.hoursSet, true);
  assert.deepEqual(answer.days[0], { date: '2027-01-05', times: ['1:00 PM'] });
  assert.ok(answer.days.every(d => Object.keys(d).join() === 'date,times'));
  assert.doesNotMatch(text, /Test Customer|419555|Main St|PRIVATE/);
  assert.equal(world.calls.filter(c => c.method === 'POST' && !/oauth2|:runQuery$/.test(c.url)).length, 0, 'nothing is written');
  const query = JSON.parse(world.calls.find(c => c.url.endsWith(':runQuery')).body).structuredQuery;
  assert.deepEqual(query.select.fields.map(f => f.fieldPath), ['date', 'time', 'timeSlot', 'status'], 'no name, phone or address is even read');
  assert.equal(query.where.fieldFilter.value.stringValue, '2027-01-04');
});

test('one read serves everyone for a minute, then it is read again', async () => {
  fresh();
  const world = fakeSchedule({ settings: { availability: week() } });
  await ask(world); await ask(world, { at: new Date(+now + 30_000) });
  assert.equal(world.calls.filter(c => c.url.includes('bookingAvailability')).length, 1);
  world.bookings = [{ date: '2027-01-05', time: '9:00 AM' }];
  const later = await (await ask(world, { at: new Date(+now + 61_000) })).json();
  assert.deepEqual(later.days[0].times, ['10:00 AM', '1:00 PM'], 'the booked hour is gone with the staff app closed');
});

test('when only the website requests cannot be read, his hours still count', async t => {
  const warned = t.mock.method(console, 'warn', () => {});
  for (const searchStatus of [403, 500]) {
    fresh();
    const response = await ask(fakeSchedule({ settings: { availability: week(), bookedSlots: { '2027-01-05': ['9:00 AM'] } }, bookings: [{ date: '2027-01-05', time: '10:00 AM' }], searchStatus }));
    assert.equal(response.headers.get('x-open-times'), 'hours-only');
    assert.deepEqual((await response.json()).days[0].times, ['10:00 AM', '1:00 PM']);
  }
  assert.match(warned.mock.calls[0].arguments[0], /HTTP 403.*datastore\.entities\.list/);
  assert.match(warned.mock.calls[1].arguments[0], /HTTP 500/);
});

test('no saved hours, and hours that cannot be read', async t => {
  t.mock.method(console, 'error', () => {});
  for (const settings of [undefined, { bookedSlots: {}, syncedAt: 'x' }]) {
    fresh();
    const response = await ask(fakeSchedule({ settings }));
    assert.equal(response.headers.get('x-open-times'), 'not-set');
    assert.deepEqual(await response.json(), { hoursSet: false, weekdays: [], days: [] });
  }
  for (const hoursStatus of [403, 500]) {
    fresh();
    const response = await ask(fakeSchedule({ settings: { availability: week() }, hoursStatus }));
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { error: 'Open times are unavailable right now.' });
  }
});

test('the question is exact, from this site only, and limited for each caller', async () => {
  fresh();
  const world = fakeSchedule({ settings: { availability: week() } });
  assert.equal((await ask(world, { body: { openTimes: true, receipt: 'x' } })).status, 400);
  assert.equal((await ask(world, { headers: { origin: 'https://elsewhere.example' } })).status, 403);
  assert.equal(world.calls.length, 0);
  const from = ip => ask(world, { headers: { 'x-nf-client-connection-ip': ip } });
  for (let i = 0; i < 20; i++) assert.equal((await from('192.0.2.1')).status, 200);
  const stopped = await from('192.0.2.1');
  assert.equal(stopped.status, 429);
  assert.equal(stopped.headers.get('retry-after'), '60');
  assert.equal((await from('192.0.2.2')).status, 200, 'another caller is not held up');
  assert.equal(tooManyCalls('192.0.2.1', +now + 61_000), false, 'a minute later it is open again');
});

test('the page never calls a request a booked visit, and keeps the three parts of the day', () => {
  const script = read('public/assets/js/availability.js');
  assert.match(script, /Morning \(8 am - 12 pm\)/);
  assert.doesNotMatch(script, /availableSlots|Your visit is (?:booked|confirmed)/i);
  assert.doesNotMatch(script + read('public/quote/book/index.html'), /We (?:usually )?measure Monday/, 'the days are never fixed text');
  assert.match(read('public/quote/book/index.html'), /This is a visit request\. Our team will contact you to confirm the date and time\./);
});

test('switching visit modes restores each time without moving it to another day', async () => {
  const { runInNewContext } = await import('node:vm');
  const fields = {};
  function element() {
    return {
      value: '', style: {}, setCustomValidity() {}, setAttribute() {}, focus() {}, remove() {},
      addEventListener(type, fn) { this[type] = fn; },
      replaceWith(next) { fields[this.id] = next; },
      replaceChildren() { this.value = ''; },
      appendChild() {},
      parentElement: { after(button) { fields[button.id] = button; } },
    };
  }
  for (const id of ['bk-date', 'bk-time']) fields[id] = { ...element(), id, name: id.slice(3) };
  const document = { createElement: element, getElementById: id => fields[id], addEventListener() {} };
  const days = [{date:'2099-01-05',times:['10:00 AM']},{date:'2099-01-06',times:['11:00 AM']}];
  const sessionStorage = { getItem: () => JSON.stringify({at:Date.now(),answer:{hoursSet:true,days}}) };
  runInNewContext(read('public/assets/js/availability.js'), {document, sessionStorage});
  await new Promise(resolve => setImmediate(resolve));
  const swap = fields['bk-other'], time = fields['bk-time'];
  fields['bk-date'].value = days[0].date;
  fields['bk-date'].change();
  time.value = '10:00 AM';
  swap.click();
  assert.equal(time.value, '');
  time.value = 'Morning (8 am - 12 pm)';
  swap.click();
  assert.equal(time.value, '10:00 AM');
  fields['bk-date'].value = days[1].date;
  fields['bk-date'].change();
  assert.equal(time.value, '');
  swap.click();
  assert.equal(time.value, 'Morning (8 am - 12 pm)');
  swap.click();
  assert.equal(time.value, '');
});

test('late in Toledo, skip today, a blocked holiday, the weekend and a full Monday', () => {
  const starts = ['9:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM'];
  const availability = Object.fromEntries(['Mon','Tue','Wed','Thu','Fri'].map(day => [day, {enabled:true, slots:starts}]));
  const settings = {availability, blockedDates:['2027-01-01'], bookedSlots:{'2027-01-04':starts}};
  const late = new Date('2027-01-01T04:55:00Z'); // Thursday, 11:55 PM in Toledo
  assert.equal(officeToday(late), '2026-12-31');
  assert.deepEqual(openTimes(settings, [], late)[0], {date:'2027-01-05', times:starts});
  availability.Tue.slots = ['11:30 AM'];
  assert.deepEqual(openTimes(settings, [], late)[0].times, ['11:30 AM']);
});
