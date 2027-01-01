/* Open visit times on the booking page (quote/book/).
 *
 * The page asks the website's own server which visit times are open and lists only those days and hours. The server
 * works them out from the hours in the staff app (netlify/lib/open-times.mjs); this file only shows the answer.
 *
 * A customer can always send a request: "Ask for another day or time" goes back to a date and a part of the day, and
 * that is also what the page shows when the server has no answer or the office has not saved its hours.
 * Nothing here is a booked visit. The office confirms every one.
 */
(function () {
  'use strict';

  const URL_TIMES = '/.netlify/functions/ballpark-price';
  const KEPT = 'gfs-open-times-v1';
  const KEEP_MS = 60 * 1000;      // ask the server at most once a minute
  const WAIT_MS = 6000;
  const ZONE = 'America/New_York';
  const DEFAULT_TIMES = [
    'Morning (8 am - 12 pm)',
    'Afternoon (12 - 5 pm)',
    'Evening (5 - 6 pm)',
  ];

  let dateField = document.getElementById('bk-date');
  const timeSelect = document.getElementById('bk-time');
  const slotNote = document.getElementById('bk-slot-note');
  const dateNote = document.getElementById('bk-date-note');
  if (!dateField || !timeSelect) return;   // not on the booking page

  const form = dateField.form;
  const dateInput = dateField;             // the plain date field, put back for "another day or time"
  let days = null;                         // [{date, times}] while the open times are on the page
  let weekdays = null;                     // the weekdays he goes out on, from the same settings; null = not known
  let checkedBookings = false;            // hours-only cannot rule out other requests
  let askOther = false;
  let asked = 0;                           // when the server was last asked
  let sent = false;

  // The server may return a cached list for a minute. Remember only the
  // requested hours in this tab, never contact details or a reservation.
  const requestedKey = 'gfs-requested-hours-v1';
  const requested = new Set();
  try {
    const saved = JSON.parse(sessionStorage.getItem(requestedKey) || '[]');
    if (Array.isArray(saved)) for (const value of saved) requested.add(value);
  } catch {}
  document.addEventListener('gfs-visit-requested', ({detail}) => {
    if (!detail || !/^\d{4}-\d{2}-\d{2}$/.test(detail.date) || !/^\d{1,2}:\d{2} [AP]M$/.test(detail.time)) return;
    requested.add(detail.date + ' ' + detail.time);
    try { sessionStorage.setItem(requestedKey, JSON.stringify([...requested].slice(-30))); } catch {}
    if (!askOther && days && daySelect.value === detail.date) fillTimes();
  });

  // Days are text such as 2027-01-05 and mean that day in Toledo, whatever the clock of this device says.
  function toledoToday() {
    return new Intl.DateTimeFormat('en-CA', { timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  }
  function addDays(day, count) {
    const d = new Date(day + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() + count);
    return d.toISOString().slice(0, 10);
  }
  const say = (day, options) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...options }).format(new Date(day + 'T12:00:00Z'));
  const dayName = day => say(day, { weekday: 'short', month: 'short', day: 'numeric' });
  function note(el, text, color) { if (el) { el.textContent = text; el.style.color = color || 'var(--galv)'; } }
  function option(value, text) { const o = document.createElement('option'); o.value = value; o.textContent = text; return o; }

  // ---- A date and a part of the day: asking for any time -----------------------------------------------------------
  // "Monday-Friday" for days in a row, "Tuesday, Thursday and Saturday" otherwise.
  const ORDER = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  function inWords(list) {
    const at = ORDER.map((d, i) => i).filter(i => list.includes(ORDER[i])), names = at.map(i => LONG[i]);
    if (at.length > 2 && at[at.length - 1] - at[0] === at.length - 1) return names[0] + '-' + names[names.length - 1];
    return names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
  }
  function validateDate() {
    const picked = dateInput.value ? (new Date(dateInput.value + 'T12:00:00Z').getUTCDay() + 6) % 7 : -1;
    if (weekdays) {
      // His own days are known. Another day can still be asked for: a request is never refused.
      const away = picked >= 0 && !weekdays.includes(ORDER[picked]);
      dateInput.setCustomValidity('');
      note(dateNote, 'We usually measure ' + inWords(weekdays) + '.' + (away ? ' You can still ask for this ' + LONG[picked] + '.' : ''));
      return;
    }
    const sunday = picked === 6;
    dateInput.setCustomValidity(sunday ? 'We are closed on Sundays. Please pick another day.' : '');
    if (sunday) note(dateNote, 'We are closed on Sundays. Please pick another day.', 'var(--stop)');
    else note(dateNote, 'Pick the day you would like us to come.');
  }
  function showWindows() {
    if (dateField !== dateInput) { dateField.replaceWith(dateInput); dateField = dateInput; }
    const before = timeSelect.value;
    timeSelect.replaceChildren(option('', 'Select a time'), ...DEFAULT_TIMES.map(t => option(t, t.split(' (')[0])));
    if (DEFAULT_TIMES.includes(before)) timeSelect.value = before;
    validateDate();
    note(slotNote, "Choose a preference. We'll call to confirm a day and time.");
  }

  // ---- Only the open days and hours --------------------------------------------------------------------------------
  const daySelect = document.createElement('select');
  daySelect.id = dateInput.id;
  daySelect.name = dateInput.name;
  daySelect.className = 'form-select';
  daySelect.required = true;
  daySelect.setAttribute('aria-describedby', 'bk-date-note');

  function fillDays() {
    const before = daySelect.value;
    daySelect.replaceChildren(option('', 'Select a day'));
    let group = null, month = '';
    const listed = days.some(d => d.date === before) || !before ? days : [...days, { date: before, times: [] }].sort((a, b) => a.date < b.date ? -1 : 1);
    for (const day of listed) {
      if (day.date.slice(0, 7) !== month) {
        month = day.date.slice(0, 7);
        group = document.createElement('optgroup');
        group.label = say(day.date, { month: 'long', year: 'numeric' });
        daySelect.appendChild(group);
      }
      group.appendChild(option(day.date, dayName(day.date)));
    }
    daySelect.value = before;
  }
  function fillTimes() {
    const before = timeSelect.value, day = daySelect.value;
    const open = days.find(d => d.date === day)?.times || [];
    const askedFor = open.filter(t => requested.has(day + ' ' + t));
    timeSelect.replaceChildren(option('', day ? 'Select a time' : 'Select a day first'), ...open.map(t => {
      if (!askedFor.includes(t)) return option(t, t);
      const hour = option(t, t + ' — requested');
      hour.disabled = true;
      return hour;
    }));
    timeSelect.value = open.includes(before) ? before : '';
    if (askedFor.length) {
      note(slotNote, 'You requested ' + askedFor.join(', ') + '. We’ll confirm the visit with you.');
    } else if (!checkedBookings) {
      note(slotNote, "Some times may already be taken. We'll call to confirm your visit.");
    } else {
      note(slotNote, day ? 'These times are open. We confirm the visit with you before we come.' : 'Pick a day to see its open times.');
    }
  }
  // The hour this customer picked left the list while the page was open. It stays picked: they can
  // send it, and the office sorts it out with both.
  function keepPicked(day, time) {
    if (!day || !time || (days.find(d => d.date === day)?.times || []).includes(time)) return;
    timeSelect.appendChild(option(time, time));
    timeSelect.value = time;
    note(slotNote, time + ' may be taken by now. You can still send your request, or pick another time.', 'var(--stop)');
  }
  function showOpenTimes() {
    if (dateField !== daySelect) {
      dateInput.setCustomValidity('');
      dateField.replaceWith(daySelect);
      dateField = daySelect;
    }
    const day = daySelect.value, time = timeSelect.value;
    fillDays();
    fillTimes();
    keepPicked(day, time);
    note(dateNote, !days.length ? 'We kept your preferred day.' :
      checkedBookings ? 'Only days with open times are listed.' : 'Pick a day to request a visit.');
  }

  // ---- Another day or time -----------------------------------------------------------------------------------------
  const swap = document.createElement('button');
  swap.type = 'button';
  swap.id = 'bk-other';
  swap.className = 'btn btn-outline';
  swap.style.cssText = 'grid-column:1/-1;min-height:44px;justify-self:start;';
  swap.setAttribute('data-gfs-protected', '');
  // The date controls are separate, but both modes share one time field.
  // Remember each value only on this page, never across projects or visits.
  let openHour = '', preferredWindow = '';
  swap.addEventListener('click', () => {
    if (askOther) preferredWindow = timeSelect.value;
    else openHour = timeSelect.value;
    askOther = !askOther;
    timeSelect.value = '';
    draw();
    if (askOther) timeSelect.value = preferredWindow;
    else if (openHour) {
      timeSelect.value = openHour;
      keepPicked(daySelect.value, openHour);
    }
    dateField.focus();
  });

  function returnLabel() {
    if (!days.length) return 'Show my preference';
    return checkedBookings ? 'Show the open times' : 'Show visit times';
  }
  function draw() {
    if (!days || askOther) showWindows(); else showOpenTimes();
    if (!days) { swap.remove(); return; }
    swap.textContent = askOther ? returnLabel() : 'Ask for another day or time';
    const cell = timeSelect.parentElement;
    if (swap.previousElementSibling !== cell) cell.after(swap);
  }

  // ---- Asking the server -------------------------------------------------------------------------------------------
  // {days, weekdays}; days is null when there is nothing to list.
  function clean(answer, source) {
    if (!answer || answer.hoursSet !== true || !Array.isArray(answer.days)) return null;
    const today = toledoToday(), known = ORDER.filter(d => Array.isArray(answer.weekdays) && answer.weekdays.includes(d));
    const good = answer.days.filter(d => d && /^\d{4}-\d{2}-\d{2}$/.test(d.date) && d.date > today && Array.isArray(d.times))
      .map(d => ({ date: d.date, times: d.times.filter(t => typeof t === 'string' && /^\d{1,2}:\d{2} [AP]M$/.test(t)) }))
      .filter(d => d.times.length);
    return { checkedBookings: source === 'full', days: good.length ? good : null, weekdays: known.length ? known : null };
  }
  function readKept() {
    try {
      const row = JSON.parse(sessionStorage.getItem(KEPT) || 'null');
      return row && Date.now() - row.at >= 0 && Date.now() - row.at < KEEP_MS ? row : null;
    } catch (e) { return null; }
  }
  function forget() { try { sessionStorage.removeItem(KEPT); } catch (e) {} }
  async function ask() {
    const kept = readKept();
    if (kept) { asked = kept.at; return clean(kept.answer, kept.source); }
    asked = Date.now();
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), WAIT_MS);
    try {
      const response = await fetch(URL_TIMES, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"openTimes":true}', signal: stop.signal,
      });
      if (!response.ok) return null;
      const answer = await response.json();
      const source = response.headers.get('X-Open-Times');
      try { sessionStorage.setItem(KEPT, JSON.stringify({ at: asked, answer, source })); } catch (e) {}
      return clean(answer, source);
    } catch (e) {
      return null;   // offline, too slow, or not there: the page keeps the three parts of the day
    } finally { clearTimeout(timer); }
  }

  async function first() {
    const answer = await ask();
    // Someone who is in the day or time field already, or picked one while we were asking, keeps what they see.
    if (!answer || sent || dateInput.value || timeSelect.value || [dateInput, timeSelect].includes(document.activeElement)) return;
    checkedBookings = answer.checkedBookings;
    days = answer.days;
    weekdays = answer.weekdays;
    draw();
  }
  // Coming back to the page after a while: the list may have changed.
  async function again() {
    if (!days || sent || document.visibilityState === 'hidden' || Date.now() - asked < KEEP_MS) return;
    const answer = await ask();
    if (sent) return;
    checkedBookings = answer?.checkedBookings === true;
    weekdays = answer?.weekdays || null;
    // Never leave a stale list marked open. An empty list keeps just their
    // choice, so it can still be sent as a request or changed to a window.
    days = answer?.days || (daySelect.value ? [] : null);
    if (!askOther) draw();
    else if (!days) { askOther = false; swap.remove(); }
    else swap.textContent = returnLabel();
  }

  function init() {
    const today = toledoToday();
    dateInput.min = addDays(today, 1);
    dateInput.max = addDays(today, 90);
    showWindows();
    dateInput.addEventListener('change', validateDate);
    dateInput.addEventListener('input', validateDate);
    daySelect.addEventListener('change', fillTimes);
    document.addEventListener('visibilitychange', again);
    // Their own request takes the hour, so the list is not refreshed under it, and the next visit asks again.
    form?.addEventListener('submit', () => { if (form.checkValidity()) { sent = true; forget(); } });
    first();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
