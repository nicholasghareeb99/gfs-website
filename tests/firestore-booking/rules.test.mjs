import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { before, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import vm from 'node:vm';
import { deliverIntake, firestoreFields } from '../../netlify/functions/submission-created.mjs';
import { declaredForms, loadLeads, read } from '../helpers.mjs';

const project = 'demo-gfs-booking-slots';
const host = '127.0.0.1:8183';
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, host, 'Run against the local booking emulator only.');
const origin = 'http://' + host;
const database = '/v1/projects/' + project + '/databases/(default)';
const documents = database + '/documents';
const nextDay = new Date();
nextDay.setDate(nextDay.getDate() + 1);
if (nextDay.getDay() === 0) nextDay.setDate(nextDay.getDate() + 1);
const date = [nextDay.getFullYear(), String(nextDay.getMonth() + 1).padStart(2, '0'),
  String(nextDay.getDate()).padStart(2, '0')].join('-');
const morning = 'Morning (8 am - 12 pm)';
const openSlot = { date, time: morning, booked: false };
const active = { schemaVersion: 1, revision: 1, status: 'active', role: 'office' };
const admin = 'Bearer owner';

function emulatorToken(uid, provider = 'password') {
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  return 'Bearer ' + encode({ alg: 'none', typ: 'JWT' }) + '.' + encode({
    sub: uid, aud: project, iss: 'https://securetoken.google.com/' + project,
    iat: now, exp: now + 3600, firebase: { sign_in_provider: provider },
  }) + '.';
}
const office = emulatorToken('test-office');
const owner = emulatorToken('test-owner', 'google.com');

async function call(path, { method = 'GET', auth, json } = {}) {
  const headers = {};
  if (auth) headers.Authorization = auth;
  if (json !== undefined) headers['Content-Type'] = 'application/json';
  return fetch(origin + path, {
    method, headers, body: json === undefined ? undefined : JSON.stringify(json),
    redirect: 'error', signal: AbortSignal.timeout(10000),
  });
}
async function expectStatus(request, status) {
  const response = await request;
  const result = await response.json();
  assert.equal(response.status, status, JSON.stringify(result));
  if (status === 403) assert.equal(result.error.status, 'PERMISSION_DENIED');
  return result;
}
function write(path, values, auth, query = '') {
  const fields = { ...firestoreFields(values) };
  for (const [key, value] of Object.entries(values)) {
    if (typeof value === 'boolean') fields[key] = { booleanValue: value };
    if (Number.isInteger(value)) fields[key] = { integerValue: String(value) };
  }
  return call(documents + path + query, { method: 'PATCH', auth, json: { fields } });
}

before(async () => {
  const [fixture, slotMatch] = await Promise.all([
    readFile(new URL('./fixture.rules', import.meta.url), 'utf8'),
    readFile(new URL('../../firebase/review/booking-slots.rules', import.meta.url), 'utf8'),
  ]);
  const response = await call('/emulator/v1/projects/' + project + ':securityRules', {
    method: 'PUT', json: { rules: { files: [{
      name: 'firestore.rules', content: fixture.replace('// BOOKING SLOT MATCH', slotMatch),
    }] } },
  });
  assert.ok(response.ok, await response.text());
  await Promise.all([
    ['test-office', active], ['test-owner', { ...active, role: 'owner' }],
    ['test-revoked', { ...active, status: 'revoked' }], ['test-crew', { ...active, role: 'crew' }],
  ].map(([uid, staff]) => expectStatus(write('/staff/' + uid, staff, admin), 200)));
  await Promise.all([
    expectStatus(write('/availableSlots/test-open', openSlot, admin), 200),
    expectStatus(write('/availableSlots/test-taken', { ...openSlot, time: 'Afternoon', booked: true }, admin), 200),
  ]);
});

test('the public booking picker can list slots and offer a published opening', async () => {
  const dateInput = { value: date, addEventListener() {} };
  const options = [];
  const timeSelect = {
    value: '', appendChild(option) { options.push(option); },
    set innerHTML(_value) { options.length = 0; },
  };
  let availabilityRead;
  const window = { GFS_DB: { collection(name) {
    assert.equal(name, 'availableSlots');
    return { get() {
      availabilityRead = expectStatus(call(documents + '/availableSlots'), 200).then(({ documents: slots }) => ({
        empty: slots.length === 0,
        forEach(fn) {
          slots.forEach(({ name: path, fields }) => fn({
            id: path.split('/').at(-1),
            data: () => ({ date: fields.date.stringValue, time: fields.time.stringValue, booked: fields.booked.booleanValue }),
          }));
        },
      }));
      return availabilityRead;
    } };
  } } };
  vm.runInNewContext(read('public/assets/js/availability.js'), {
    window, console: { log() {} },
    document: {
      readyState: 'complete',
      getElementById: id => ({ 'bk-date': dateInput, 'bk-time': timeSelect })[id],
      createElement: () => ({ dataset: {} }),
    },
  });
  assert.ok(availabilityRead, 'the picker requested Firestore availability');
  await availabilityRead;
  await setImmediate(); // The page paints after its availability promise resumes.
  assert.deepEqual(options.map(option => option.value), [morning]);
  await expectStatus(call(documents + '/availableSlots/test-open'), 200);
});

test('active staff manage booked flags while other clients cannot write slots', async () => {
  const updateBooked = '?updateMask.fieldPaths=booked&currentDocument.exists=true';
  for (const auth of [undefined, emulatorToken('test-office', 'anonymous'), emulatorToken('test-nonstaff'),
    emulatorToken('test-revoked'), emulatorToken('test-crew')]) {
    await expectStatus(write('/availableSlots/test-open', { booked: true }, auth, updateBooked), 403);
    await expectStatus(write('/availableSlots/test-taken', { booked: false }, auth, updateBooked), 403);
    await expectStatus(write('/availableSlots/test-new', openSlot, auth), 403);
    await expectStatus(call(documents + '/availableSlots/test-open', { method: 'DELETE', auth }), 403);
  }
  await expectStatus(write('/availableSlots/test-managed', openSlot, office), 200);
  await expectStatus(write('/availableSlots/test-managed', { booked: true }, office, updateBooked), 200);
  await expectStatus(write('/availableSlots/test-managed', { booked: false }, owner, updateBooked), 200);
  await expectStatus(write('/availableSlots/test-managed', { booked: 'yes' }, owner, updateBooked), 403);
  await expectStatus(write('/availableSlots/test-managed', {}, owner, updateBooked), 403);
  await expectStatus(write('/availableSlots/test-managed', { ...openSlot, time: 'Changed' }, office), 403);
  await expectStatus(call(documents + '/availableSlots/test-managed', { method: 'DELETE', auth: owner }), 200);
});

test('the website sends a booking request to Netlify and the intake writes only the office receipt', async () => {
  const { leads, sent } = loadLeads({ pathname: '/quote/book/' });
  const result = await leads.submitBooking({
    name: 'Test Customer', phone: '(419) 555-0142', address: '1 Main St, Toledo, OH',
    contactMethod: 'Call', date, time: morning,
  });
  assert.equal(result.ok, true, JSON.stringify(result));
  assert.equal(sent.length, 1);
  const [{ url, fields }] = sent;
  assert.equal(url, '/_netlify-forms.html');
  assert.equal(fields['form-name'], 'gfs-booking');
  const declared = new Set(declaredForms()['gfs-booking']);
  const data = Object.fromEntries(Object.entries(fields).filter(([name]) => declared.has(name)));
  const intake = await deliverIntake(data, {
    project,
    async fetcher(url, { method, headers, body }) {
      const target = new URL(url);
      assert.equal(target.origin, 'https://firestore.googleapis.com');
      assert.equal(target.pathname, documents + '/bookings');
      assert.equal(method, 'POST');
      assert.deepEqual(headers, { 'Content-Type': 'application/json' });
      return call(target.pathname + target.search, { method, json: JSON.parse(body) });
    },
  });
  assert.deepEqual(intake, { id: result.id, duplicate: false });
  const receipt = '/bookings/' + intake.id;
  await expectStatus(call(documents + receipt), 403);
  const { fields: saved } = await expectStatus(call(documents + receipt, { auth: office }), 200);
  assert.equal(saved.date.stringValue, date);
  assert.equal(saved.time.stringValue, morning);
  await expectStatus(write(receipt, { status: 'confirmed' }, office, '?updateMask.fieldPaths=status'), 200);
  const { fields: slot } = await expectStatus(call(documents + '/availableSlots/test-open'), 200);
  assert.equal(slot.booked.booleanValue, false);
});

test('the representative staff job and private schedule paths retain their access', async () => {
  await expectStatus(write('/settings/bookingAvailability', { enabled: true }, office), 200);
  await expectStatus(call(documents + '/settings/bookingAvailability', { auth: owner }), 200);
  await expectStatus(call(documents + '/settings/bookingAvailability'), 403);
  await expectStatus(write('/jobs/test-estimate', { status: 'draft' }, owner), 200);
  await expectStatus(call(documents + '/jobs/test-estimate', { auth: office }), 200);
  await expectStatus(call(documents + '/jobs/test-estimate'), 403);
  await expectStatus(write('/_access/test-private', { scope: 'portal' }, office), 403);
});
