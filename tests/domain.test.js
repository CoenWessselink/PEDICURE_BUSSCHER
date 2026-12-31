import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import {
  DEFAULT_SETTINGS, addDays, amsterdamParts, availableIntervals, calculateInvoiceLines,
  calculateSlots, closureMatches, csvCell, ensureSeed, handleDomain, localInstant,
  mergeIntervals, subtractIntervals, validateService, validateSettings
} from '../server/domain.js';

const schema = readFileSync(new URL('../server/schema.sql', import.meta.url), 'utf8');
class LocalD1 {
  constructor() { this.sqlite = new DatabaseSync(':memory:'); this.sqlite.exec(schema); }
  prepare(sql) {
    const owner = this;
    return {
      sql, values: [], bind(...values) { this.values = values; return this; },
      async first() { return owner.sqlite.prepare(sql).get(...this.values) || null; },
      async all() { return { results: owner.sqlite.prepare(sql).all(...this.values), success: true }; },
      async run() { return this.execute(); },
      execute() { const meta = owner.sqlite.prepare(sql).run(...this.values); return { success: true, meta: { changes: Number(meta.changes), last_row_id: Number(meta.lastInsertRowid) } }; }
    };
  }
  async batch(statements) {
    this.sqlite.exec('BEGIN IMMEDIATE');
    try { const result = statements.map(s => s.execute()); this.sqlite.exec('COMMIT'); return result; }
    catch (error) { this.sqlite.exec('ROLLBACK'); throw error; }
  }
}
const owner = { id: 'test-owner' };
function api(env, path, method = 'GET', data, admin = true) {
  const request = new Request(`https://practice.test${path}`, { method, headers: { 'Content-Type': 'application/json' }, ...(data === undefined ? {} : { body: JSON.stringify(data) }) });
  return handleDomain(request, env, admin ? owner : null).then(async response => ({ status: response.status, data: await response.json() }));
}
async function practice({ enable = true, tax = 'unknown' } = {}) {
  const env = { DB: new LocalD1() };
  const { data: settings } = await api(env, '/api/admin/settings');
  const result = await api(env, '/api/admin/settings', 'PUT', {
    ...settings, bookingEnabled: enable, scheduleConfirmed: true, existingAgendaConfirmed: true,
    taxMode: tax, practice: { ...settings.practice, kvk: '12345678', vatId: tax === 'vat' ? 'NL123456789B01' : '' },
    weeklyHours: Array.from({ length: 7 }, (_, weekday) => ({ weekday, enabled: true, blocks: [{ start: '09:00', end: '17:00' }] }))
  });
  assert.equal(result.status, 200, JSON.stringify(result.data));
  const { data: config } = await api(env, '/api/public/config', 'GET', undefined, false);
  return { env, settings: result.data, services: config.services, date: addDays(amsterdamParts().date, 7) };
}
const booking = (serviceId, date, time = '10:00', key = crypto.randomUUID(), name = 'Testklant') => ({ serviceId, date, startTime: time, client: { name, email: `${name.replace(/\s/g, '').toLowerCase()}@example.test`, phone: '0612345678' }, idempotencyKey: key });

test('Amsterdam calendar uses actual winter/summer offsets and rejects missing spring times', () => {
  assert.equal(new Date(localInstant('2026-01-15', '10:00')).toISOString(), '2026-01-15T09:00:00.000Z');
  assert.equal(new Date(localInstant('2026-07-15', '10:00')).toISOString(), '2026-07-15T08:00:00.000Z');
  assert.equal(localInstant('2026-03-29', '02:30'), null);
  assert.equal(new Date(localInstant('2026-10-25', '02:30')).toISOString(), '2026-10-25T00:30:00.000Z');
  assert.equal(amsterdamParts(new Date('2026-07-14T22:30:00Z')).date, '2026-07-15');
});

test('closed intervals beat extra openings and fortnightly rules stay anchored', () => {
  const settings = { ...DEFAULT_SETTINGS, weeklyHours: Array.from({ length: 7 }, (_, weekday) => ({ weekday, enabled: false, blocks: [] })) };
  const closures = [
    { kind: 'extra', dateFrom: '2026-12-07', dateTo: '2026-12-07', repeat: 'none', startTime: '09:00', endTime: '17:00' },
    { kind: 'closed', dateFrom: '2026-12-07', dateTo: null, repeat: 'fortnightly', weekday: 1, startTime: '12:00', endTime: '14:00' }
  ];
  assert.deepEqual(availableIntervals(settings, closures, '2026-12-07'), [[540, 720], [840, 1020]]);
  assert.equal(closureMatches(closures[1], '2026-12-14'), false);
  assert.equal(closureMatches(closures[1], '2026-12-21'), true);
  assert.deepEqual(subtractIntervals([[0, 100]], [[20, 40], [30, 50], [70, 120]]), [[0, 20], [50, 70]]);
  assert.deepEqual(mergeIntervals([[30, 60], [0, 30], [80, 90]]), [[0, 60], [80, 90]]);
});

test('availability includes buffer, pauses and occupied intervals', () => {
  const date = '2026-12-08', settings = { ...DEFAULT_SETTINGS, leadMinutes: 0, advanceDays: 90 };
  const service = { durationMinutes: 45, bufferMinutes: 15 };
  const result = calculateSlots({ settings, service, date, now: Date.parse('2026-12-07T08:00:00Z'), appointments: [{ date, startTime: '10:00', endTime: '10:45', bufferMinutes: 15, status: 'scheduled' }] });
  assert.ok(result.some(s => s.time === '09:00'));
  assert.ok(!result.some(s => s.time === '09:15' || s.time === '10:45' || s.time === '11:15' || s.time === '12:00' || s.time === '16:15'));
  assert.ok(result.some(s => s.time === '11:00' && s.endTime === '11:45'));
  assert.ok(result.some(s => s.time === '13:00'));
});

test('online start date enforces 1 February with only Monday and Wednesday, without an invented lunch break', () => {
  const settings = { ...DEFAULT_SETTINGS, bookingStartDate: '2027-02-01', weeklyHours: Array.from({ length: 7 }, (_, weekday) => ({ weekday, enabled: [1, 3].includes(weekday), blocks: [1, 3].includes(weekday) ? [{ start: '08:30', end: '16:00' }] : [] })) };
  const service = { durationMinutes: 45, bufferMinutes: 0 }, now = Date.parse('2026-12-05T12:00:00Z');
  const slots = (date, overrides = {}) => calculateSlots({ settings: { ...settings, ...overrides }, service, date, now });
  assert.deepEqual(slots('2027-01-27'), [], 'a working Wednesday before the start date must remain closed online');
  assert.ok(slots('2027-01-27', { bookingStartDate: '' }).length, 'an empty start date retains the existing calendar behavior');
  const monday = slots('2027-02-01');
  assert.equal(monday[0].time, '08:30'); assert.equal(monday.at(-1).time, '15:15'); assert.equal(monday.at(-1).endTime, '16:00');
  assert.ok(monday.some(slot => slot.time === '12:00'), 'the confirmed workday has one continuous block');
  assert.deepEqual(slots('2027-02-02'), [], 'Tuesday is not a confirmed working day');
  assert.ok(slots('2027-02-03').length, 'Wednesday after the start date is available');
});

test('online start date is optional for legacy settings and rejects malformed dates', () => {
  const legacy = { ...DEFAULT_SETTINGS }; delete legacy.bookingStartDate;
  assert.equal(validateSettings({}, legacy).bookingStartDate, '');
  assert.equal(validateSettings({ bookingStartDate: '2027-02-01' }).bookingStartDate, '2027-02-01');
  assert.equal(validateSettings({ bookingStartDate: '' }, { ...DEFAULT_SETTINGS, bookingStartDate: '2027-02-01' }).bookingStartDate, '');
  for (const date of ['2027-02-30', '01-02-2027', 'not-a-date', 20270201]) assert.throws(() => validateSettings({ bookingStartDate: date }), /Eerste online afspraakdatum/);
});

test('review and schedule gates reject unverified publication', () => {
  assert.throws(() => validateSettings({ ...DEFAULT_SETTINGS, bookingEnabled: true }), /werkrooster/);
  assert.throws(() => validateService({ name: 'Deel', durationMinutes: 20, priceCents: 2750, needsReview: true, onlineBookable: true }), /Bevestig eerst/);
  assert.throws(() => validateSettings({ ...DEFAULT_SETTINGS, weeklyHours: Array(7).fill({ weekday: 1, enabled: false, blocks: [] }) }), /Elke weekdag/);
});

test('consumer prices split VAT in cents and CSV neutralizes spreadsheet formulas', () => {
  assert.deepEqual(calculateInvoiceLines([{ description: 'Behandeling', quantity: 1, unitPriceCents: 4000 }], 'vat', 21), { lines: [{ description: 'Behandeling', quantity: 1, unitPriceCents: 4000, totalCents: 4000, subtotalCents: 3306, taxCents: 694 }], totalCents: 4000, taxCents: 694, subtotalCents: 3306 });
  assert.equal(calculateInvoiceLines([{ description: 'Behandeling', quantity: 1, unitPriceCents: 4000 }], 'kor', 21).taxCents, 0);
  assert.equal(csvCell('=HYPERLINK("bad")'), '"\'=HYPERLINK(""bad"")"');
  assert.equal(csvCell(-100), '"-100"');
});

test('real SQLite transactions prevent overlaps between different starting times and replay bookings', async () => {
  const { env, services, date } = await practice();
  const requestA = booking(services[0].id, date, '10:00');
  const requestB = booking(services[1].id, date, '10:15', crypto.randomUUID(), 'Tweede klant');
  const results = await Promise.all([api(env, '/api/public/bookings', 'POST', requestA, false), api(env, '/api/public/bookings', 'POST', requestB, false)]);
  assert.deepEqual(results.map(r => r.status).sort(), [201, 409]);
  const winner = results[0].status === 201 ? 0 : 1, successfulRequest = winner === 0 ? requestA : requestB;
  const replay = await api(env, '/api/public/bookings', 'POST', successfulRequest, false);
  assert.equal(replay.status, 200);
  assert.equal(replay.data.appointment.id, results[winner].data.appointment.id);
  assert.equal(replay.data.manageToken, results[winner].data.manageToken);
  const changed = await api(env, '/api/public/bookings', 'POST', { ...successfulRequest, startTime: '14:00' }, false);
  assert.equal(changed.status, 409);
  assert.equal(changed.data.code, 'IDEMPOTENCY_CONFLICT');
  assert.equal(env.DB.sqlite.prepare('SELECT COUNT(*) AS n FROM appointments').get().n, 1);
  assert.equal(env.DB.sqlite.prepare('SELECT COUNT(*) AS n FROM clients').get().n, 1, 'losing batch must roll back its new client too');
  assert.equal(env.DB.sqlite.prepare('SELECT COUNT(*) AS n FROM outbox').get().n, 1);
});

test('online start date blocks booking and moves but preserves existing appointments, cancellation and admin history', async () => {
  const { env, services, date } = await practice();
  const booked = await api(env, '/api/public/bookings', 'POST', booking(services[0].id, date), false);
  assert.equal(booked.status, 201);
  const oldSettings = (await api(env, '/api/admin/settings')).data, start = addDays(date, 7);
  assert.equal((await api(env, '/api/admin/settings', 'PUT', { ...oldSettings, bookingStartDate: start })).status, 200);
  assert.equal((await api(env, '/api/public/config', 'GET', undefined, false)).data.bookingStartDate, start);
  const rejected = await api(env, '/api/public/bookings', 'POST', booking(services[0].id, date, '14:00'), false);
  assert.equal(rejected.status, 409); assert.equal(rejected.data.code, 'BEFORE_BOOKING_START');
  const noOpMove = await api(env, '/api/public/appointment', 'PATCH', { token: booked.data.manageToken, action: 'move', date, startTime: '10:00' }, false);
  assert.equal(noOpMove.status, 409); assert.equal(noOpMove.data.code, 'BEFORE_BOOKING_START');
  const unchanged = (await api(env, `/api/public/appointment?token=${booked.data.manageToken}`, 'GET', undefined, false)).data.appointment;
  assert.equal(unchanged.date, date); assert.equal(unchanged.status, 'scheduled');
  const clientId = env.DB.sqlite.prepare('SELECT client_id FROM appointments WHERE id=?').get(booked.data.appointment.id).client_id;
  const admin = await api(env, '/api/admin/appointments', 'POST', { clientId, serviceId: services[0].id, date, startTime: '14:00' });
  assert.equal(admin.status, 201, 'the online date boundary must not block staff recording existing appointments');
  const cancelled = await api(env, '/api/public/appointment', 'PATCH', { token: booked.data.manageToken, action: 'cancel' }, false);
  assert.equal(cancelled.status, 200); assert.equal(cancelled.data.appointment.status, 'cancelled');
});

test('new closures preserve appointments; rescheduling atomically frees original occupancy', async () => {
  const { env, services, date } = await practice();
  const booked = await api(env, '/api/public/bookings', 'POST', booking(services[0].id, date), false);
  assert.equal(booked.status, 201);
  const closure = await api(env, '/api/admin/closures', 'POST', { kind: 'closed', dateFrom: date, startTime: '09:00', endTime: '12:00', repeat: 'none', label: 'Privé' });
  assert.equal(closure.status, 201);
  assert.equal(closure.data.conflicts.length, 1);
  const before = await api(env, `/api/public/appointment?token=${booked.data.manageToken}`, 'GET', undefined, false);
  assert.equal(before.data.appointment.status, 'scheduled');
  const extra = await api(env, '/api/admin/closures', 'POST', { kind: 'extra', dateFrom: date, startTime: '09:00', endTime: '12:00', repeat: 'none' });
  assert.ok(extra.data.warnings.length);
  const blocked = await api(env, '/api/public/bookings', 'POST', booking(services[1].id, date, '09:00'), false);
  assert.equal(blocked.status, 409);
  env.DB.sqlite.prepare("UPDATE appointments SET reminder_sent_at='2026-01-01T10:00:00Z' WHERE id=?").run(booked.data.appointment.id);
  env.DB.sqlite.prepare("INSERT INTO outbox(id,kind,to_email,payload_json,status,created_at) VALUES('old-reminder','appointment_reminder','test@example.test',?,'pending',?)").run(JSON.stringify({ appointmentId: booked.data.appointment.id, date, startTime: '10:00' }), new Date().toISOString());
  const moved = await api(env, '/api/public/appointment', 'PATCH', { token: booked.data.manageToken, action: 'move', date, startTime: '14:00' }, false);
  assert.equal(moved.status, 200, JSON.stringify(moved.data));
  assert.equal(env.DB.sqlite.prepare('SELECT COUNT(*) AS n FROM appointment_occupancy WHERE date=? AND minute BETWEEN 600 AND 659').get(date).n, 0);
  assert.equal(env.DB.sqlite.prepare('SELECT COUNT(*) AS n FROM appointment_occupancy WHERE date=? AND minute BETWEEN 840 AND 899').get(date).n, 60);
  assert.equal(env.DB.sqlite.prepare("SELECT status FROM outbox WHERE id='old-reminder'").get().status, 'cancelled');
  assert.equal(env.DB.sqlite.prepare('SELECT reminder_sent_at FROM appointments WHERE id=?').get(booked.data.appointment.id).reminder_sent_at, null);
  const changedPayload = JSON.parse(env.DB.sqlite.prepare("SELECT payload_json FROM outbox WHERE kind='appointment_changed' AND status='pending'").get().payload_json);
  assert.equal(changedPayload.startTime, '14:00');
  assert.equal(changedPayload.revision, 1);
  const cancelled = await api(env, '/api/public/appointment', 'PATCH', { token: booked.data.manageToken, action: 'cancel' }, false);
  assert.equal(cancelled.status, 200);
  assert.equal(env.DB.sqlite.prepare('SELECT COUNT(*) AS n FROM appointment_occupancy').get().n, 0);
});

test('invoice snapshots, numbering, concurrent payments and full credits preserve accounting', async () => {
  const { env, services, date } = await practice();
  const booked = await api(env, '/api/public/bookings', 'POST', booking(services[0].id, date), false);
  const created = await api(env, '/api/admin/invoices', 'POST', { appointmentId: booked.data.appointment.id });
  assert.equal(created.status, 201);
  const id = created.data.invoice.id;
  const blocked = await api(env, `/api/admin/invoices/${id}/finalize`, 'POST', {});
  assert.equal(blocked.status, 409);
  assert.equal(blocked.data.code, 'TAX_NOT_CONFIGURED');
  let settings = (await api(env, '/api/admin/settings')).data;
  assert.equal((await api(env, '/api/admin/settings', 'PUT', { ...settings, taxMode: 'vat', practice: { ...settings.practice, vatId: 'NL123456789B01' } })).status, 200);
  const finalized = await Promise.all([api(env, `/api/admin/invoices/${id}/finalize`, 'POST', {}), api(env, `/api/admin/invoices/${id}/finalize`, 'POST', {})]);
  assert.ok(finalized.every(r => r.status === 200), JSON.stringify(finalized));
  assert.equal(finalized[0].data.invoice.number, finalized[1].data.invoice.number);
  assert.ok(finalized[0].data.invoice.number.endsWith('00001'));
  const snapshot = finalized[0].data.invoice.practiceSnapshot.name;
  settings = (await api(env, '/api/admin/settings')).data;
  await api(env, '/api/admin/settings', 'PUT', { ...settings, practice: { ...settings.practice, name: 'Nieuwe praktijknaam' } });
  assert.equal((await api(env, `/api/admin/invoices/${id}`)).data.invoice.practiceSnapshot.name, snapshot);
  assert.equal((await api(env, `/api/admin/invoices/${id}`, 'PATCH', { notes: 'Wijziging' })).status, 409);
  assert.throws(() => env.DB.sqlite.prepare('UPDATE invoices SET total_cents=1 WHERE id=?').run(id), /immutable/);
  assert.equal((await api(env, `/api/admin/invoices/${id}/payments`, 'POST', { amountCents: 1000, method: 'pin' })).status, 201);
  const paymentRace = await Promise.all([api(env, `/api/admin/invoices/${id}/payments`, 'POST', { amountCents: 2000, method: 'bank' }), api(env, `/api/admin/invoices/${id}/payments`, 'POST', { amountCents: 2000, method: 'cash' })]);
  assert.deepEqual(paymentRace.map(r => r.status).sort(), [201, 409]);
  assert.equal((await api(env, `/api/admin/invoices/${id}`)).data.invoice.paidCents, 3000);
  const credit = await api(env, `/api/admin/invoices/${id}/credit`, 'POST', { reason: 'Volledige correctie' });
  assert.equal(credit.status, 201, JSON.stringify(credit.data));
  assert.equal(credit.data.invoice.totalCents, -4250);
  assert.equal(credit.data.invoice.outstandingCents, -3000);
  assert.ok(credit.data.invoice.number.endsWith('00002'), 'duplicate finalize must not consume a number');
  assert.equal((await api(env, `/api/admin/invoices/${id}`)).data.invoice.outstandingCents, 0);
  assert.equal((await api(env, `/api/admin/invoices/${credit.data.invoice.id}/payments`, 'POST', { amountCents: -3001, method: 'bank' })).status, 409);
  const refund = await api(env, `/api/admin/invoices/${credit.data.invoice.id}/payments`, 'POST', { amountCents: -3000, method: 'bank' });
  assert.equal(refund.status, 201, JSON.stringify(refund.data));
  assert.equal(refund.data.invoice.outstandingCents, 0);
  const summary = await api(env, '/api/admin/overview');
  assert.equal(summary.data.invoicedCents, 0);
  assert.equal(summary.data.receivedCents, 0);
  assert.equal(summary.data.outstandingCents, 0);
});

test('imports validate the entire request, retain historical hours, and report duplicates', async () => {
  const { env, services, date } = await practice();
  const invalid = await api(env, '/api/admin/import/clients', 'POST', { rows: [{ name: 'Geldig', email: 'geldig@example.test' }, { name: '', email: 'ongeldig' }] });
  assert.equal(invalid.status, 400);
  assert.equal(env.DB.sqlite.prepare('SELECT COUNT(*) AS n FROM clients').get().n, 0);
  const row = { clientName: 'Importklant', email: 'import@example.test', phone: '0612345678', serviceId: services[1].id, date, startTime: '07:00', durationMinutes: 45, priceCents: 4000 };
  const overlap = await api(env, '/api/admin/import/appointments', 'POST', { rows: [row, { ...row, startTime: '07:15' }] });
  assert.equal(overlap.status, 400);
  assert.equal(env.DB.sqlite.prepare('SELECT COUNT(*) AS n FROM appointments').get().n, 0);
  const imported = await api(env, '/api/admin/import/appointments', 'POST', { rows: [row] });
  assert.equal(imported.status, 201, JSON.stringify(imported.data));
  assert.equal(imported.data.imported, 1);
  assert.equal(imported.data.warnings.length, 1);
  const repeated = await api(env, '/api/admin/import/appointments', 'POST', { rows: [row] });
  assert.equal(repeated.data.imported, 0);
  assert.equal(repeated.data.duplicates.length, 1);
  assert.equal(env.DB.sqlite.prepare('SELECT COUNT(*) AS n FROM outbox').get().n, 0, 'imports do not send unexpected messages');
});

test('standard invoice over EUR 100 requires complete recipient details; exactly EUR 100 remains simple', async () => {
  const { env } = await practice({ tax: 'vat' });
  const client = (await api(env, '/api/admin/clients', 'POST', { name: 'Test klantnaam', email: 'invoice-limit@example.test' })).data.item;
  const makeDraft = async amount => (await api(env, '/api/admin/invoices', 'POST', { clientId: client.id, lines: [{ description: 'Testbehandeling', quantity: 1, unitPriceCents: amount }] })).data.invoice;
  const small = await makeDraft(10000);
  const smallFinal = await api(env, `/api/admin/invoices/${small.id}/finalize`, 'POST', {});
  assert.equal(smallFinal.status, 200, JSON.stringify(smallFinal.data));
  assert.equal(smallFinal.data.invoice.totalCents, 10000);
  assert.equal(smallFinal.data.invoice.clientSnapshot.address, '');
  const standard = await makeDraft(10001);
  let blocked = await api(env, `/api/admin/invoices/${standard.id}/finalize`, 'POST', {});
  assert.equal(blocked.status, 409); assert.equal(blocked.data.code, 'CLIENT_INVOICE_DETAILS_MISSING');
  assert.match(blocked.data.error, /klantkaart/); assert.equal(blocked.data.clientId, client.id);
  assert.equal((await api(env, `/api/admin/invoices/${standard.id}`)).data.invoice.number, null);
  await api(env, `/api/admin/clients/${client.id}`, 'PATCH', { address: 'Teststraat 1' });
  blocked = await api(env, `/api/admin/invoices/${standard.id}/finalize`, 'POST', {});
  assert.equal(blocked.status, 409); assert.deepEqual(blocked.data.missingFields, ['postalCode', 'city']);
  await api(env, `/api/admin/clients/${client.id}`, 'PATCH', { postalCode: '1234 AB', city: 'Testplaats' });
  const final = await api(env, `/api/admin/invoices/${standard.id}/finalize`, 'POST', {});
  assert.equal(final.status, 200, JSON.stringify(final.data)); assert.ok(final.data.invoice.number.endsWith('00002'));
  assert.equal(final.data.invoice.clientSnapshot.address, 'Teststraat 1');
  assert.equal(final.data.invoice.clientSnapshot.city, 'Testplaats');
});

test('public endpoints never expose admin records and stale replay keys cannot double-book', async () => {
  const { env, services, date } = await practice();
  assert.equal((await api(env, '/api/admin/clients', 'GET', undefined, false)).status, 401);
  const input = booking(services[0].id, date), result = await api(env, '/api/public/bookings', 'POST', input, false);
  env.DB.sqlite.prepare("UPDATE booking_requests SET expires_at='2000-01-01T00:00:00.000Z'").run();
  const expired = await api(env, '/api/public/bookings', 'POST', input, false);
  assert.equal(expired.status, 409);
  assert.equal(expired.data.code, 'ALREADY_BOOKED');
  assert.equal(env.DB.sqlite.prepare('SELECT response_json FROM booking_requests').get().response_json, '{}');
  const detail = await api(env, `/api/public/appointment?token=${result.data.manageToken}`, 'GET', undefined, false);
  assert.equal(detail.status, 200);
  assert.equal(detail.data.appointment.clientId, undefined);
  assert.equal(detail.data.appointment.clientEmail, undefined);
  assert.equal(detail.data.appointment.notes, undefined);
});

test('reassigning an appointment immediately revokes the former customer link, including a recipient without email', async () => {
  const { env, services, date } = await practice();
  const request = booking(services[0].id, date), booked = (await api(env, '/api/public/bookings', 'POST', request, false)).data;
  const other = (await api(env, '/api/admin/clients', 'POST', { name: 'Andere klant', email: 'other@example.test', phone: '0622222222' })).data.item;
  const reassigned = await api(env, `/api/admin/appointments/${booked.appointment.id}`, 'PATCH', { clientId: other.id });
  assert.equal(reassigned.status, 200);
  assert.equal((await api(env, `/api/public/appointment?token=${booked.manageToken}`, 'GET', undefined, false)).status, 404);
  assert.equal((await api(env, '/api/public/appointment', 'PATCH', { token: booked.manageToken, action: 'cancel' }, false)).status, 404);
  assert.equal((await api(env, '/api/public/bookings', 'POST', request, false)).data.code, 'ALREADY_BOOKED');
  const oldMail = env.DB.sqlite.prepare("SELECT status FROM outbox WHERE kind='appointment_confirmation'").get();
  assert.equal(oldMail.status, 'cancelled');
  const nextMail = env.DB.sqlite.prepare("SELECT to_email,payload_json FROM outbox WHERE kind='appointment_changed' AND status='pending'").get(), payload = JSON.parse(nextMail.payload_json);
  assert.equal(nextMail.to_email, other.email); assert.equal(payload.clientId, other.id);
  assert.equal((await api(env, `/api/public/appointment?token=${payload.manageToken}`, 'GET', undefined, false)).data.appointment.clientName, other.name);
  const noEmail = (await api(env, '/api/admin/clients', 'POST', { name: 'Klant zonder email', phone: '0633333333' })).data.item;
  assert.equal((await api(env, `/api/admin/appointments/${booked.appointment.id}`, 'PATCH', { clientId: noEmail.id })).status, 200);
  assert.equal((await api(env, `/api/public/appointment?token=${payload.manageToken}`, 'GET', undefined, false)).status, 404);
  assert.equal(env.DB.sqlite.prepare("SELECT COUNT(*) AS n FROM outbox WHERE status='pending'").get().n, 0);
  assert.equal(env.DB.sqlite.prepare('SELECT COUNT(*) AS n FROM appointment_occupancy').get().n, services[0].durationMinutes);
});

test('correcting client contacts updates future active appointments and safely renews email links without changing history', async () => {
  const { env, services, date } = await practice({ tax: 'kor' });
  const booked = (await api(env, '/api/public/bookings', 'POST', booking(services[0].id, date), false)).data;
  const record = env.DB.sqlite.prepare('SELECT * FROM appointments WHERE id=?').get(booked.appointment.id);
  const completed = (await api(env, '/api/admin/appointments', 'POST', { clientId: record.client_id, serviceId: services[1].id, date: addDays(date, 1), startTime: '10:00' })).data.appointment;
  await api(env, `/api/admin/appointments/${completed.id}`, 'PATCH', { status: 'completed' });
  const invoice = (await api(env, '/api/admin/invoices', 'POST', { appointmentId: completed.id })).data.invoice;
  assert.equal((await api(env, `/api/admin/invoices/${invoice.id}/finalize`, 'POST', {})).status, 200);
  const past = (await api(env, '/api/admin/import/appointments', 'POST', { rows: [{ clientName: record.client_name, email: record.client_email, phone: record.client_phone, serviceId: services[0].id, date: addDays(amsterdamParts().date, -1), startTime: '10:00', durationMinutes: 60, priceCents: 4250 }] })).data.items[0];
  env.DB.sqlite.prepare("UPDATE appointments SET reminder_sent_at='2026-01-01T10:00:00Z' WHERE id=?").run(record.id);
  const saved = await api(env, `/api/admin/clients/${record.client_id}`, 'PATCH', { name: 'Gecorrigeerde naam', email: 'correct@example.test', phone: '0644444444' });
  assert.equal(saved.status, 200, JSON.stringify(saved.data)); assert.equal(saved.data.updatedAppointments, 1); assert.equal(saved.data.reissuedInvitations, 1);
  const current = env.DB.sqlite.prepare('SELECT * FROM appointments WHERE id=?').get(record.id);
  assert.equal(current.client_email, 'correct@example.test'); assert.equal(current.client_name, 'Gecorrigeerde naam'); assert.equal(current.client_phone, '0644444444'); assert.equal(current.reminder_sent_at, null);
  assert.equal(current.date, record.date); assert.equal(current.start_minute, record.start_minute); assert.equal(current.price_cents, record.price_cents);
  assert.equal((await api(env, `/api/public/appointment?token=${booked.manageToken}`, 'GET', undefined, false)).status, 404);
  for (const id of [completed.id, past.id]) assert.equal(env.DB.sqlite.prepare('SELECT client_email FROM appointments WHERE id=?').get(id).client_email, record.client_email);
  assert.equal((await api(env, `/api/admin/invoices/${invoice.id}`)).data.invoice.clientSnapshot.email, record.client_email);
  const activeMail = env.DB.sqlite.prepare("SELECT to_email,payload_json FROM outbox WHERE status='pending' AND kind='appointment_changed'").get(), token = JSON.parse(activeMail.payload_json).manageToken;
  assert.equal(activeMail.to_email, 'correct@example.test'); assert.equal((await api(env, `/api/public/appointment?token=${token}`, 'GET', undefined, false)).status, 200);
  assert.equal((await api(env, `/api/admin/clients/${record.client_id}`, 'PATCH', { phone: '0655555555' })).status, 200);
  assert.equal((await api(env, `/api/public/appointment?token=${token}`, 'GET', undefined, false)).status, 200, 'a phone correction does not invalidate a current email link');
});

test('linked drafts require explicit review after appointment changes and cannot finalize a cancelled treatment', async () => {
  const { env, services, date } = await practice({ tax: 'kor' });
  const booked = (await api(env, '/api/public/bookings', 'POST', booking(services[0].id, date), false)).data;
  const draft = (await api(env, '/api/admin/invoices', 'POST', { appointmentId: booked.appointment.id })).data.invoice;
  const other = (await api(env, '/api/admin/clients', 'POST', { name: 'Nieuwe factuurklant', email: 'billing@example.test' })).data.item;
  await api(env, `/api/admin/appointments/${booked.appointment.id}`, 'PATCH', { clientId: other.id, priceCents: 5000 });
  const blocked = await api(env, `/api/admin/invoices/${draft.id}/finalize`, 'POST', {});
  assert.equal(blocked.status, 409); assert.equal(blocked.data.code, 'APPOINTMENT_DRAFT_CHANGED'); assert.ok(blocked.data.changedFields.includes('clientId')); assert.ok(blocked.data.changedFields.includes('priceCents'));
  const unchanged = (await api(env, `/api/admin/invoices/${draft.id}`)).data;
  assert.equal(unchanged.invoice.number, null); assert.equal(unchanged.invoice.totalCents, 4250); assert.equal(unchanged.lines[0].unitPriceCents, 4250);
  assert.equal((await api(env, `/api/admin/invoices/${draft.id}`, 'PATCH', { clientId: other.id, lines: [{ description: 'Bewust gecontroleerde behandeling', quantity: 1, unitPriceCents: 5000 }] })).status, 200);
  await api(env, `/api/admin/appointments/${booked.appointment.id}`, 'PATCH', { status: 'completed', notes: 'Alleen praktische wijziging' });
  const finalized = await api(env, `/api/admin/invoices/${draft.id}/finalize`, 'POST', {});
  assert.equal(finalized.status, 200); assert.equal(finalized.data.invoice.totalCents, 5000); assert.equal(finalized.data.invoice.clientId, other.id); assert.ok(finalized.data.invoice.number.endsWith('00001'));
  const cancelled = (await api(env, '/api/admin/appointments', 'POST', { clientId: other.id, serviceId: services[0].id, date, startTime: '13:00' })).data.appointment;
  const cancelledDraft = (await api(env, '/api/admin/invoices', 'POST', { appointmentId: cancelled.id })).data.invoice;
  await api(env, `/api/admin/appointments/${cancelled.id}`, 'PATCH', { status: 'cancelled' });
  const cancelledFinal = await api(env, `/api/admin/invoices/${cancelledDraft.id}/finalize`, 'POST', {});
  assert.equal(cancelledFinal.status, 409); assert.equal(cancelledFinal.data.code, 'APPOINTMENT_NOT_BILLABLE');
  const legacy = (await api(env, '/api/admin/appointments', 'POST', { clientId: other.id, serviceId: services[0].id, date, startTime: '15:00' })).data.appointment;
  const legacyDraft = (await api(env, '/api/admin/invoices', 'POST', { appointmentId: legacy.id })).data.invoice;
  env.DB.sqlite.prepare('DELETE FROM invoice_appointment_bases WHERE invoice_id=?').run(legacyDraft.id);
  assert.equal((await api(env, `/api/admin/invoices/${legacyDraft.id}/finalize`, 'POST', {})).data.code, 'APPOINTMENT_DRAFT_CHANGED');
  assert.equal((await api(env, `/api/admin/invoices/${legacyDraft.id}`, 'PATCH', { notes: 'Gecontroleerd bestaand concept' })).status, 200);
  const legacyFinal = await api(env, `/api/admin/invoices/${legacyDraft.id}/finalize`, 'POST', {});
  assert.equal(legacyFinal.status, 200); assert.ok(legacyFinal.data.invoice.number.endsWith('00002'));
});

test('appointment import rejects missing original duration or price without substituting current service defaults', async () => {
  const { env, services, date } = await practice();
  const source = { clientName: 'Bronklant', email: 'source@example.test', phone: '0612345678', serviceId: services[0].id, date, startTime: '10:00' };
  const invalid = await api(env, '/api/admin/import/appointments', 'POST', { rows: [{ ...source, priceCents: 4250 }, { ...source, startTime: '13:00', durationMinutes: 60 }] });
  assert.equal(invalid.status, 400); assert.equal(invalid.data.errors.length, 2);
  assert.equal(env.DB.sqlite.prepare('SELECT COUNT(*) AS n FROM appointments').get().n, 0);
  assert.equal(env.DB.sqlite.prepare('SELECT COUNT(*) AS n FROM clients').get().n, 0);
});

test('a new worker serving an existing practice can load prices without writes', async () => {
  const { env, services } = await practice();
  const DB = Object.create(env.DB);
  const inactive = { ...services[1], active: false, priceCents: 3399 };
  DB.sqlite.prepare('UPDATE services SET data_json=? WHERE id=?').run(JSON.stringify(inactive), inactive.id);
  let writes = 0;
  DB.batch = async () => { writes++; throw new Error('unexpected write'); };
  const config = await api({ DB }, '/api/public/config', 'GET', undefined, false);
  assert.equal(writes, 0);
  assert.equal(config.status, 200);
  assert.equal(config.data.bookingEnabled, true);
  assert.ok(!config.data.services.some(s => s.id === inactive.id));
  assert.equal(config.data.services.length, services.length - 1);
});

test('one interrupted startup cannot poison a concurrent request for prices', async () => {
  const DB = new LocalD1();
  const write = DB.batch.bind(DB);
  let attempts = 0;
  DB.batch = async statements => {
    if (++attempts === 1) throw new Error('interrupted');
    return write(statements);
  };
  const [first, second] = await Promise.allSettled([ensureSeed({ DB }), ensureSeed({ DB })]);
  assert.equal(first.status, 'rejected');
  assert.match(first.reason.message, /interrupted/);
  assert.equal(second.status, 'fulfilled');
  await ensureSeed({ DB });
  assert.equal(attempts, 2);
  assert.equal(DB.sqlite.prepare('SELECT COUNT(*) AS n FROM services').get().n, 3);
});

test('cold start restores only missing defaults and preserves edited prices', async () => {
  const { env, services } = await practice();
  const DB = Object.create(env.DB);
  const modified = { ...services[0], priceCents: 5678 };
  DB.sqlite.prepare('UPDATE services SET data_json=? WHERE id=?').run(JSON.stringify(modified), modified.id);
  DB.sqlite.prepare('DELETE FROM services WHERE id=?').run(services[1].id);
  await ensureSeed({ DB });
  const result = await api({ DB }, '/api/public/config', 'GET', undefined, false);
  assert.equal(result.status, 200);
  assert.equal(result.data.services.length, 3);
  assert.equal(result.data.services.find(s => s.id === modified.id).priceCents, 5678);
  assert.equal(result.data.bookingEnabled, true);
});
