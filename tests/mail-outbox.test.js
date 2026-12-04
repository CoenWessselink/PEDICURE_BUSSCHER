import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { inflateSync } from 'node:zlib';
import { PDFDocument, PDFName, PDFRawStream } from 'pdf-lib';
import { handleDomain, getInvoiceDetail, addDays, amsterdamParts } from '../server/domain.js';
import { dispatchOutbox, handleMail, queueReminders } from '../server/mail.js';

class LocalD1 {
  constructor() { this.sqlite = new DatabaseSync(':memory:'); for (const file of ['../server/schema.sql', '../server/auth-schema.sql']) this.sqlite.exec(readFileSync(new URL(file, import.meta.url), 'utf8')); }
  prepare(sql) {
    const owner = this;
    return { values: [], bind(...values) { this.values = values; return this; },
      async first() { return owner.sqlite.prepare(sql).get(...this.values) || null; },
      async all() { return { results: owner.sqlite.prepare(sql).all(...this.values) }; },
      execute() { const meta = owner.sqlite.prepare(sql).run(...this.values); return { success: true, meta: { changes: Number(meta.changes) } }; },
      async run() { return this.execute(); }
    };
  }
  async batch(statements) { this.sqlite.exec('BEGIN'); try { const result = statements.map(s => s.execute()); this.sqlite.exec('COMMIT'); return result; } catch (error) { this.sqlite.exec('ROLLBACK'); throw error; } }
}
const user = { id: 'outbox-test-owner' };
const request = (path, method = 'GET', data) => new Request(`https://outbox.example.test${path}`, { method, headers: { 'Content-Type': 'application/json' }, ...(data === undefined ? {} : { body: JSON.stringify(data) }) });
async function domain(env, path, method = 'GET', data, admin = true) { const result = await handleDomain(request(path, method, data), env, admin ? user : null); return { status: result.status, data: await result.json() }; }
async function mail(env, path, method = 'GET', data) { const result = await handleMail(request(path, method, data), env, user); return { status: result.status, data: await result.json() }; }
async function fixture(t, mode = 'accepted') {
  const calls = [];
  const env = { DB: new LocalD1(), MAILER_READY: 'true', PUBLIC_ORIGIN: 'https://outbox.example.test', MAILER: { async fetch(req) {
    calls.push(await req.json());
    if (mode === 'throw') throw new TypeError('Simulated transport interruption');
    if (mode === 'unknown') return Response.json({ status: 'unknown', retryable: false, error: 'Outcome uncertain' }, { status: 502 });
    return Response.json({ status: 'accepted', id: `test-provider-${calls.length}` });
  } } };
  t.after(() => env.DB.sqlite.close());
  const initial = (await domain(env, '/api/admin/settings')).data;
  const settings = { ...initial, bookingEnabled: true, scheduleConfirmed: true, existingAgendaConfirmed: true, taxMode: 'kor', reminderHours: 168,
    practice: { name: 'Isolated Test Practice', address: 'Teststreet 1', postalCode: '1234 AB', city: 'Testtown', email: 'owner@example.test', phone: '0612345678', kvk: '12345678', vatId: '', iban: '' },
    weeklyHours: Array.from({ length: 7 }, (_, weekday) => ({ weekday, enabled: true, blocks: [{ start: '09:00', end: '17:00' }] }))
  };
  assert.equal((await domain(env, '/api/admin/settings', 'PUT', settings)).status, 200);
  const services = (await domain(env, '/api/admin/services')).data.items;
  const booking = await domain(env, '/api/public/bookings', 'POST', { serviceId: services[0].id, date: addDays(amsterdamParts().date, 1), startTime: '10:00', client: { name: 'FrozenName', email: 'original@example.test', phone: '0612345678' }, idempotencyKey: crypto.randomUUID() }, false);
  assert.equal(booking.status, 201);
  const appointment = env.DB.sqlite.prepare('SELECT * FROM appointments WHERE id=?').get(booking.data.appointment.id);
  return { env, calls, appointment, booking: booking.data, services };
}
async function invoiceFor(env, appointment) {
  const draft = (await domain(env, '/api/admin/invoices', 'POST', { appointmentId: appointment.id })).data.invoice;
  const final = await domain(env, `/api/admin/invoices/${draft.id}/finalize`, 'POST', {});
  assert.equal(final.status, 200, JSON.stringify(final.data)); return final.data.invoice;
}
async function pdfContents(base64) {
  const pdf = await PDFDocument.load(Buffer.from(base64, 'base64'));
  const content = [];
  for (const [, object] of pdf.context.enumerateIndirectObjects()) {
    if (!(object instanceof PDFRawStream)) continue;
    const bytes = object.getContents();
    try { content.push(Buffer.from(object.dict.get(PDFName.of('Filter'))?.toString() === '/FlateDecode' ? inflateSync(bytes) : bytes).toString('latin1')); } catch {}
  }
  return content.join('\n');
}

test('outbox rejects obsolete recipient and bearer token before contacting any mail provider', async t => {
  const { env, calls, appointment, booking } = await fixture(t);
  const old = env.DB.sqlite.prepare("SELECT * FROM outbox WHERE kind='appointment_confirmation'").get();
  assert.equal((await domain(env, `/api/admin/clients/${appointment.client_id}`, 'PATCH', { email: 'correct@example.test' })).status, 200);
  const insert = env.DB.sqlite.prepare('INSERT INTO outbox(id,kind,to_email,payload_json,status,created_at) VALUES(?,?,?,?,?,?)');
  insert.run('obsolete-recipient', old.kind, old.to_email, old.payload_json, 'pending', new Date().toISOString());
  insert.run('obsolete-token', old.kind, 'correct@example.test', old.payload_json, 'pending', new Date().toISOString());
  const result = await dispatchOutbox(env);
  assert.equal(result.sent, 1); assert.equal(calls.length, 1); assert.deepEqual(calls[0].to, ['correct@example.test']);
  assert.ok(!JSON.stringify(calls[0]).includes(booking.manageToken));
  for (const id of [old.id, 'obsolete-recipient', 'obsolete-token']) assert.equal(env.DB.sqlite.prepare('SELECT status FROM outbox WHERE id=?').get(id).status, 'cancelled');
});

for (const mode of ['unknown', 'throw']) test(`native ${mode} result becomes uncertain and cannot be resent by cron or retry action`, async t => {
  const { env, calls } = await fixture(t, mode);
  const first = await dispatchOutbox(env); assert.equal(first.failed, 1); assert.equal(calls.length, 1);
  const row = env.DB.sqlite.prepare('SELECT * FROM outbox').get();
  assert.equal(row.status, 'failed'); assert.equal(row.attempts, 5); assert.match(row.error, /^\[STATUS_ONBEKEND\]/); assert.equal(row.next_attempt_at, null);
  const list = await mail(env, '/api/admin/outbox');
  assert.equal(list.data.items[0].deliveryUncertain, true); assert.equal(list.data.items[0].retryable, false);
  assert.equal((await dispatchOutbox(env)).sent, 0); assert.equal(calls.length, 1);
  assert.equal((await mail(env, `/api/admin/outbox/${row.id}/retry`, 'POST', {})).status, 409); assert.equal(calls.length, 1);
});

test('an expired native sending lease becomes uncertain without a duplicate provider call', async t => {
  const { env, calls } = await fixture(t);
  env.DB.sqlite.prepare("UPDATE outbox SET status='sending',attempts=1,next_attempt_at=?").run(new Date(Date.now() - 600000).toISOString());
  const result = await dispatchOutbox(env); assert.equal(result.sent, 0); assert.equal(calls.length, 0);
  const row = env.DB.sqlite.prepare('SELECT status,attempts,error FROM outbox').get(); assert.equal(row.status, 'failed'); assert.equal(row.attempts, 5); assert.match(row.error, /^\[STATUS_ONBEKEND\]/);
  await dispatchOutbox(env); assert.equal(calls.length, 0);
});

test('invoice delivery uses the current client address while the attached PDF retains the final snapshot', async t => {
  const { env, calls, appointment } = await fixture(t);
  await domain(env, `/api/admin/appointments/${appointment.id}`, 'PATCH', { status: 'completed' });
  const invoice = await invoiceFor(env, appointment);
  await domain(env, `/api/admin/clients/${appointment.client_id}`, 'PATCH', { name: 'CurrentName', email: 'billing-correct@example.test' });
  const result = await mail(env, `/api/admin/invoices/${invoice.id}/send`, 'POST', {});
  assert.equal(result.status, 200, JSON.stringify(result.data));
  const invoiceMail = calls.find(call => call.attachments?.length);
  assert.ok(invoiceMail); assert.deepEqual(invoiceMail.to, ['billing-correct@example.test']);
  const detail = await getInvoiceDetail(env, invoice.id);
  assert.equal(detail.invoice.clientSnapshot.name, 'FrozenName'); assert.equal(detail.invoice.clientSnapshot.email, 'original@example.test');
  const content = await pdfContents(invoiceMail.attachments[0].content);
  assert.ok(content.includes(Buffer.from('FrozenName').toString('hex').toUpperCase()), 'PDF must contain the immutable original customer name');
  assert.ok(!content.includes(Buffer.from('CurrentName').toString('hex').toUpperCase()), 'current customer changes must not rewrite a final PDF snapshot');
});

test('an invoice with uncertain delivery cannot bypass the retry block through a fresh send action', async t => {
  const { env, calls, appointment } = await fixture(t, 'unknown');
  await domain(env, `/api/admin/appointments/${appointment.id}`, 'PATCH', { status: 'completed' });
  const invoice = await invoiceFor(env, appointment);
  await mail(env, `/api/admin/invoices/${invoice.id}/send`, 'POST', {});
  const attempted = calls.length;
  const repeated = await mail(env, `/api/admin/invoices/${invoice.id}/send`, 'POST', {});
  assert.equal(repeated.status, 409, 'a new send must not create another provider key while the prior outcome is unknown');
  assert.equal(calls.length, attempted);
  assert.equal(env.DB.sqlite.prepare("SELECT COUNT(*) AS n FROM outbox WHERE kind='invoice'").get().n, 1);
});

test('a contact correction permits a fresh reminder to the corrected address', async t => {
  const { env, calls, appointment } = await fixture(t);
  await dispatchOutbox(env);
  await queueReminders(env); await dispatchOutbox(env);
  const first = calls.filter(call => call.subject.startsWith('Herinnering'));
  assert.equal(first.length, 1); assert.deepEqual(first[0].to, ['original@example.test']);
  await domain(env, `/api/admin/clients/${appointment.client_id}`, 'PATCH', { email: 'reminder-correct@example.test' });
  await queueReminders(env); await dispatchOutbox(env);
  const reminders = calls.filter(call => call.subject.startsWith('Herinnering'));
  assert.equal(reminders.length, 2); assert.deepEqual(reminders[1].to, ['reminder-correct@example.test']);
  assert.notEqual(reminders[0].idempotencyKey, reminders[1].idempotencyKey);
  await queueReminders(env); await dispatchOutbox(env);
  assert.equal(calls.filter(call => call.subject.startsWith('Herinnering')).length, 2);
});

test('concurrent invoice send requests reserve one outbox row and make one provider call', async t => {
  const { env, calls, appointment } = await fixture(t);
  await domain(env, `/api/admin/appointments/${appointment.id}`, 'PATCH', { status: 'completed' });
  const invoice = await invoiceFor(env, appointment);
  const results = await Promise.all([
    mail(env, `/api/admin/invoices/${invoice.id}/send`, 'POST', {}),
    mail(env, `/api/admin/invoices/${invoice.id}/send`, 'POST', {})
  ]);
  assert.ok(results.every(result => result.status === 200), JSON.stringify(results));
  assert.equal(results[0].data.id, results[1].data.id);
  assert.equal(env.DB.sqlite.prepare("SELECT COUNT(*) AS n FROM outbox WHERE kind='invoice'").get().n, 1);
  assert.equal(calls.filter(call => call.attachments?.length).length, 1);
});

test('reconciliation as not sent requires provider confirmation and never automatically retries', async t => {
  const { env, calls } = await fixture(t, 'unknown');
  await dispatchOutbox(env);
  const row = env.DB.sqlite.prepare('SELECT * FROM outbox').get();
  const path = `/api/admin/outbox/${row.id}`;
  assert.equal((await mail(env, `${path}/reconcile`, 'POST', { outcome: 'not_sent', note: 'Gecontroleerd in providerlog' })).status, 400);
  const reconciled = await mail(env, `${path}/reconcile`, 'POST', { outcome: 'not_sent', providerChecked: true, note: 'Gecontroleerd in providerlog' });
  assert.equal(reconciled.status, 200); assert.equal(reconciled.data.retryable, true);
  assert.equal(env.DB.sqlite.prepare('SELECT attempts FROM outbox WHERE id=?').get(row.id).attempts, 5);
  await dispatchOutbox(env); assert.equal(calls.length, 1, 'reconciliation is not a send instruction');
  env.MAILER.fetch = async req => { calls.push(await req.json()); return Response.json({ status: 'accepted', id: 'checked-retry-provider-id' }); };
  assert.equal((await mail(env, `${path}/retry`, 'POST', {})).status, 200); assert.equal(calls.length, 2);
  assert.equal(env.DB.sqlite.prepare('SELECT status FROM outbox WHERE id=?').get(row.id).status, 'sent');
  assert.equal((await mail(env, `${path}/retry`, 'POST', {})).status, 409);
  assert.equal(env.DB.sqlite.prepare("SELECT COUNT(*) AS n FROM audit_events WHERE action='mail_status_reconciled'").get().n, 1);
});

test('reconciliation as accepted records receipt, removes bearer data and blocks future retries', async t => {
  const { env, calls } = await fixture(t, 'unknown');
  await dispatchOutbox(env);
  const row = env.DB.sqlite.prepare('SELECT * FROM outbox').get();
  const response = await mail(env, `/api/admin/outbox/${row.id}/reconcile`, 'POST', { outcome: 'accepted', providerChecked: true, note: 'Gecontroleerd in providerlog: ontvangen' });
  assert.equal(response.status, 200); assert.equal(response.data.status, 'sent'); assert.equal(response.data.retryable, false);
  const saved = env.DB.sqlite.prepare('SELECT * FROM outbox WHERE id=?').get(row.id);
  assert.equal(saved.status, 'sent'); assert.ok(saved.sent_at); assert.equal(JSON.parse(saved.payload_json).manageToken, undefined);
  assert.equal((await mail(env, `/api/admin/outbox/${row.id}/retry`, 'POST', {})).status, 409);
  await dispatchOutbox(env); assert.equal(calls.length, 1);
});

test('an old uncertain Resend retry is stopped before an expired idempotency window can duplicate mail', async t => {
  const { env, calls } = await fixture(t);
  env.MAILER_READY = 'false'; env.RESEND_API_KEY = 'test-key-not-used'; env.MAIL_FROM = 'test@example.test';
  env.DB.sqlite.prepare("UPDATE outbox SET status='failed',attempts=1,error='[ONTVANGST_NIET_BEVESTIGD] Temporary network failure',created_at=?,next_attempt_at=?").run(new Date(Date.now() - 48 * 3600000).toISOString(), new Date(Date.now() - 3600000).toISOString());
  const originalFetch = globalThis.fetch; let unexpectedFetch = 0;
  globalThis.fetch = async () => { unexpectedFetch++; throw new Error('External fetch is forbidden in this test'); };
  t.after(() => { globalThis.fetch = originalFetch; });
  await dispatchOutbox(env);
  assert.equal(unexpectedFetch, 0); assert.equal(calls.length, 0);
  const row = env.DB.sqlite.prepare('SELECT status,attempts,error FROM outbox').get(); assert.equal(row.status, 'failed'); assert.equal(row.attempts, 5); assert.match(row.error, /^\[STATUS_ONBEKEND\]/);
});
