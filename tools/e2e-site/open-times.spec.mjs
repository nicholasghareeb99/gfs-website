// The booking page lists only the open visit times, and always leaves a way to ask for another one.
// Made-up hours, bookings and customers. The real server function answers from a mocked database.
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { test, expect } from '@playwright/test';
import { addDays, forgetOpenTimes, officeToday, weekdayOf } from '../../netlify/lib/open-times.mjs';
import { mockSite } from './mocks.mjs';

const HOURS = ['9:00 AM', '10:00 AM', '1:00 PM', '3:00 PM'];
const WINDOWS = ['Morning (8 am - 12 pm)', 'Afternoon (12 - 5 pm)', 'Evening (5 - 6 pm)'];
const availability = Object.fromEntries(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => [d, { enabled: i < 5, slots: HOURS }]));
const today = officeToday(new Date());
const workdays = Array.from({ length: 20 }, (_, i) => addDays(today, i + 1)).filter(d => !['Sat', 'Sun'].includes(weekdayOf(d)));
const [first, second, third] = workdays;
const schedule = () => ({ settings: { availability, blockedDates: [second], bookedSlots: { [first]: ['9:00 AM'] } }, bookings: [{ date: first, time: '1:00 PM', name: 'Other Customer' }] });
const texts = select => select.locator('option').evaluateAll(all => all.map(o => o.value).filter(Boolean));
const shots = process.env.GFS_BOOKING_SHOTS;
async function picture(page, info, name) {
  if (!shots) return;
  await mkdir(shots, { recursive: true });
  await page.locator('#bk-date').evaluate(el => scrollTo(0, el.getBoundingClientRect().top + scrollY - 190));
  await page.screenshot({ path: join(shots, info.project.name + '-' + name + '.png'), scale: 'css' });
}
async function open(page) {
  await page.goto('/quote/book/');
  return { day: page.locator('#bk-date'), time: page.locator('#bk-time'), other: page.locator('#bk-other'), form: page.locator('form[data-booking-form]') };
}
async function fillCustomer(form) {
  await form.locator('[name=name]').fill('Test Customer');
  await form.locator('[name=phone]').fill('(419) 555-0142');
  await form.locator('label').filter({ hasText: 'Text me' }).click();
  await expect(form.locator('[name=contactMethod][value=Text]')).toBeChecked();
  await form.locator('[name=address]').fill('1 Main St, Toledo, OH');
}

test('only open days and hours are listed, and a sent request takes its hour away', async ({ page, context }, info) => {
  const world = await mockSite(context, { schedule: schedule() });
  const { day, time, other, form } = await open(page);
  await expect(day).toHaveJSProperty('tagName', 'SELECT');
  const days = await texts(day);
  expect(days[0]).toBe(first);
  expect(days).not.toContain(second);
  expect(days).toContain(third);
  expect(days.some(d => ['Sat', 'Sun'].includes(weekdayOf(d)))).toBe(false);
  await day.selectOption(first);
  expect(await texts(time)).toEqual(['10:00 AM', '3:00 PM']);
  for (const control of [day, time, other]) expect((await control.boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await time.selectOption('10:00 AM');
  await picture(page, info, 'open');
  await fillCustomer(form);
  await form.locator('button[type=submit]').click();
  await expect(form.locator('.form-success')).toContainText('to confirm the visit');
  expect(world.deliveries[0].data).toMatchObject({ date: first, time: '10:00 AM' });
  forgetOpenTimes();   // a minute later
  const next = await open(page);
  await expect(next.day).toHaveJSProperty('tagName', 'SELECT');
  await next.day.selectOption(first);
  expect(await texts(next.time)).toEqual(['3:00 PM']);
  expect(world.unexpected).toEqual([]);
});

test('another day or time can always be asked for', async ({ page, context }, info) => {
  const world = await mockSite(context, { schedule: schedule() });
  const { day, time, other, form } = await open(page);
  await expect(other).toHaveText('Ask for another day or time');
  await other.click();
  await expect(day).toHaveAttribute('type', 'date');
  expect(await texts(time)).toEqual(WINDOWS);
  await expect(page.locator('#bk-date-note')).toHaveText('We usually measure Monday-Friday.');
  const sunday = Array.from({ length: 8 }, (_, i) => addDays(today, i + 1)).find(d => weekdayOf(d) === 'Sun');
  await day.fill(sunday);
  await expect(page.locator('#bk-date-note')).toHaveText('We usually measure Monday-Friday. You can still ask for this Sunday.');
  expect(await day.evaluate(el => el.validity.valid)).toBe(true);
  await day.fill(second);
  await time.selectOption(WINDOWS[1]);
  await picture(page, info, 'other');
  await fillCustomer(form);
  await form.locator('button[type=submit]').click();
  await expect(form.locator('.form-success')).toHaveClass(/show/);
  expect(world.deliveries[0].data).toMatchObject({ date: second, time: WINDOWS[1] });
  await expect(other).toHaveText('Show the open times');
  await other.click();
  await expect(day).toHaveJSProperty('tagName', 'SELECT');
});

test('two customers want the same hour: the second request still goes through', async ({ page, context }, info) => {
  await page.clock.install();
  const world = await mockSite(context, { schedule: schedule() });
  const { day, time, form } = await open(page);
  await expect(day).toHaveJSProperty('tagName', 'SELECT');
  await day.selectOption(first);
  await time.selectOption('3:00 PM');
  world.schedule.bookings.push({ date: first, time: '3:00 PM', name: 'Other Customer' });
  forgetOpenTimes();
  await page.clock.fastForward(61_000);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.locator('#bk-slot-note')).toHaveText('3:00 PM may be taken by now. You can still send your request, or pick another time.');
  await expect(time).toHaveValue('3:00 PM');
  await picture(page, info, 'same-hour');
  await fillCustomer(form);
  await form.locator('button[type=submit]').click();
  await expect(form.locator('.form-success')).toHaveClass(/show/);
  expect(world.deliveries[0].data).toMatchObject({ date: first, time: '3:00 PM' });
});

for (const [name, set] of [
  ['the hours were never saved', world => { world.schedule.settings = { bookedSlots: {}, syncedAt: 'x' }; }],
  ['the hours cannot be read', world => { world.schedule.hoursStatus = 500; }],
  ['everything is taken', world => { world.schedule.settings.availability = Object.fromEntries(Object.keys(availability).map(d => [d, { enabled: false, slots: [] }])); }],
  ['the server has no answer', world => { world.priceStatus = 503; }],
]) {
  test('today\'s three parts of the day when ' + name, async ({ page, context }, info) => {
    const world = await mockSite(context, { schedule: schedule() });
    set(world);
    const answered = page.waitForResponse('**/.netlify/functions/ballpark-price');
    const { day, time, other } = await open(page);
    await answered;
    await expect(day).toHaveAttribute('type', 'date');
    await expect(day).toHaveAttribute('min', addDays(today, 1));
    expect(await texts(time)).toEqual(WINDOWS);
    await expect(other).toHaveCount(0);
    await expect(page.locator('#bk-date-note')).toHaveText('Pick the day you would like us to come.');
    if (name === 'the hours cannot be read') await picture(page, info, 'fallback');
  });
}

for (const [what, act] of [['has the focus', day => day.focus()], ['has a value', day => day.fill(third).then(() => day.blur())]]) {
  test('a late answer leaves the date field alone when it ' + what, async ({ page, context }) => {
    const world = await mockSite(context, { schedule: schedule() });
    world.responseDelay = 2500;
    const answered = page.waitForResponse('**/.netlify/functions/ballpark-price');
    const { day, time, other } = await open(page);
    await act(day);
    await answered;
    await page.waitForTimeout(300);
    await expect(day).toHaveAttribute('type', 'date');
    expect(await texts(time)).toEqual(WINDOWS);
    await expect(other).toHaveCount(0);
  });
}

test('a device in another part of the world shows the same Toledo days', async ({ browser }) => {
  for (const timezoneId of ['Pacific/Auckland', 'Pacific/Honolulu']) {
    const context = await browser.newContext({ timezoneId });
    await mockSite(context, { schedule: schedule() });
    const page = await context.newPage();
    const { day, time } = await open(page);
    await expect(day).toHaveJSProperty('tagName', 'SELECT');
    expect((await texts(day))[0]).toBe(first);
    await expect(day.locator('option[value="' + first + '"]')).toHaveText(new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' }).format(new Date(first + 'T12:00:00Z')));
    await day.selectOption(first);
    expect(await texts(time)).toEqual(['10:00 AM', '3:00 PM']);
    await context.close();
  }
});

const starts = ['9:00 AM','10:00 AM','11:00 AM','12:00 PM','1:00 PM','2:00 PM','3:00 PM','4:00 PM','5:00 PM'];
for (const source of ['full', 'hours-only']) {
  test('saved weekdays, one-hour starts and honest availability with ' + source, async ({page,context}, info) => {
    const week = Object.fromEntries(['Mon','Tue','Wed','Thu','Fri'].map(d => [d, {enabled:true, slots:starts}]));
    await mockSite(context, {schedule:{
      settings:{availability:week, blockedDates:[first], bookedSlots:{[second]:starts}},
      bookings:[{date:workdays[3],time:'1:00 PM'}], searchStatus:source === 'full' ? 200 : 403
    }});
    const response = page.waitForResponse('**/.netlify/functions/ballpark-price');
    const {day,time,other} = await open(page);
    expect((await response).headers()['x-open-times']).toBe(source);
    await expect(day).toHaveJSProperty('tagName','SELECT');
    expect((await texts(day))[0]).toBe(third);
    await day.selectOption(third);
    expect(await texts(time)).toEqual(starts);
    await time.selectOption('5:00 PM');
    await picture(page, info, source);
    await day.selectOption(workdays[3]);
    expect(await texts(time)).toEqual(source === 'full' ? starts.filter(t => t !== '1:00 PM') : starts);
    const note = page.locator('#bk-slot-note');
    if (source === 'hours-only') {
      await expect(note).toContainText('may already be taken');
      await expect(page.locator('#bk-date-note')).not.toContainText('open');
      await other.click();
      await expect(other).not.toContainText('open');
      await page.reload();
      await day.selectOption(third);
      await expect(note).toContainText('may already be taken');
    } else await expect(note).toContainText('open');
    await expect(time).toHaveAttribute('aria-describedby','bk-slot-note');
  });
}

test('a slow response leaves a usable request and does not replace a preference', async ({page,context}) => {
  await mockSite(context, {schedule:schedule(), responseDelay:6800});
  const {day,time} = await open(page);
  await day.fill(first);
  await time.selectOption(WINDOWS[1]);
  await page.waitForTimeout(7000);
  await expect(day).toHaveValue(first);
  await expect(time).toHaveValue(WINDOWS[1]);
  await expect(page.locator('#bk-slot-note')).toContainText('preference');
});

test('coming back after the last openings disappear never advertises the old list', async ({page,context}) => {
  await page.clock.install();
  const world = await mockSite(context, {schedule:schedule()});
  const {day,time} = await open(page);
  await expect(day).toHaveJSProperty('tagName','SELECT');
  await day.selectOption(first);
  await time.selectOption('3:00 PM');
  world.schedule.settings.blockedDates = Array.from({length:90}, (_,i) => addDays(today, i+1));
  forgetOpenTimes();
  await page.clock.fastForward(61000);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.locator('#bk-slot-note')).toContainText('may be taken');
  expect(await texts(day)).toEqual([first]);
  expect(await texts(time)).toEqual(['3:00 PM']);
  await expect(time).toHaveValue('3:00 PM');
});
