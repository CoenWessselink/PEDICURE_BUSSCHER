/** Full compiled Worker + workerd + D1 integration. No live accounts or mail. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import { Miniflare, Log, LogLevel, convertV4MiniflareOptions } from 'miniflare';
import { PDFDocument } from 'pdf-lib';
import { addDays, amsterdamParts } from '../server/domain.js';

function migrationStatements(source) {
  const statements = []; let buffer = '', trigger = false;
  for (const rawLine of source.split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('--')) continue;
    if (/^CREATE TRIGGER/i.test(line)) trigger = true;
    buffer += line + '\n';
    if (line.endsWith(';') && (!trigger || /END;$/.test(line))) {
      statements.push(buffer.trim()); buffer = ''; trigger = false;
    }
  }
  assert.equal(buffer.trim(), '', 'migration parser must consume every statement');
  return statements;
}

test('compiled Cloudflare Worker: authentication, booking races, administration and invoice PDF', { timeout: 120000 }, async t => {
  const setupToken = 'runtime-test-activation-only-do-not-use-live';
  const origin = 'https://practice-runtime.example';
  const mf = new Miniflare(convertV4MiniflareOptions({
    modules: true, scriptPath: 'dist/_worker.js', compatibilityDate: '2026-12-01',
    d1Databases: { DB: `runtime-${randomUUID()}` },
    assets: { directory: 'dist', binding: 'ASSETS', run_worker_first: true, routerConfig: { has_user_worker: true } },
    bindings: { APP_ENV: 'test', SETUP_TOKEN_HASH: createHash('sha256').update(setupToken).digest('hex'), SETUP_EXPIRES_AT: new Date(Date.now() + 3600000).toISOString() },
    log: new Log(LogLevel.ERROR)
  }));
  t.after(() => mf.dispose());
  const db = await mf.getD1Database('DB');
  for (const name of ['server/schema.sql', 'server/auth-schema.sql']) {
    for (const sql of migrationStatements(await readFile(name, 'utf8'))) await db.prepare(sql).run();
  }
  let cookie = '';
  const raw = (path, method = 'GET', data, opts = {}) => {
    const headers = { ...(method !== 'GET' ? { 'Content-Type': 'application/json', Origin: origin } : {}), ...(opts.public ? {} : cookie ? { Cookie: cookie } : {}), ...opts.headers };
    if (headers.Origin === null) delete headers.Origin;
    return mf.dispatchFetch(`${origin}${path}`, { method, headers, ...(data === undefined ? {} : { body: JSON.stringify(data) }) });
  };
  const call = async (...args) => { const response = await raw(...args), text = await response.text(); let data; try { data = JSON.parse(text); } catch { throw new Error(`Non-JSON ${response.status} for ${args[0]}: ${text.slice(0, 1500)}`); } return { status: response.status, headers: response.headers, data }; };
  let services, date, booked, clientId, invoiceId, invoiceNumber;

  await t.test('one-time owner setup, secure cookie and same-origin protection', async () => {
    const before = await call('/api/auth/session');
    assert.equal(before.status, 200); assert.equal(before.data.needsSetup, true); assert.equal(before.data.authenticated, false);
    assert.equal(before.data.recoveryAvailable, false, 'no mail provider means no recovery delivery promise');
    const unauthorized = await call('/api/admin/clients');
    assert.equal(unauthorized.status, 401); assert.equal(unauthorized.data.items, undefined);
    assert.match(unauthorized.headers.get('cache-control'), /no-store/);
    assert.equal((await call('/api/auth/setup', 'POST', { token: 'wrong', name: 'Test eigenaar', email: 'owner@example.test', password: 'Only-Testing-Password-123!' })).status, 403);
    const setup = await call('/api/auth/setup', 'POST', { token: setupToken, name: 'Test eigenaar', email: 'owner@example.test', password: 'Only-Testing-Password-123!' });
    assert.equal(setup.status, 200, JSON.stringify(setup.data));
    const setCookie = setup.headers.get('set-cookie');
    assert.match(setCookie, /^__Host-jb_session=/); assert.match(setCookie, /HttpOnly/); assert.match(setCookie, /Secure/); assert.match(setCookie, /SameSite=Strict/);
    cookie = setCookie.split(';')[0];
    assert.equal((await call('/api/auth/session')).data.authenticated, true);
    assert.equal((await call('/api/auth/setup', 'POST', { token: setupToken, name: 'Andere eigenaar', email: 'second@example.test', password: 'Only-Testing-Password-123!' })).status, 409);
    assert.equal((await call('/api/admin/clients', 'POST', { name: 'Must not exist' }, { headers: { Origin: 'https://attacker.example' } })).status, 403);
    assert.equal((await call('/api/admin/clients', 'POST', { name: 'Must not exist' }, { headers: { Origin: null } })).status, 403);
    assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM clients').first()).n, 0);
  });

  await t.test('publication gates, verified settings and actual availability', async () => {
    const config = await call('/api/public/config', 'GET', undefined, { public: true });
    assert.equal(config.data.bookingEnabled, false); services = config.data.services;
    assert.equal(services.find(s => s.needsReview).onlineBookable, false);
    date = addDays(amsterdamParts().date, 8);
    assert.equal((await call(`/api/public/availability?serviceId=${services[0].id}&from=${date}`, 'GET', undefined, { public: true })).status, 409);
    const settings = (await call('/api/admin/settings')).data;
    assert.equal((await call('/api/admin/settings', 'PUT', { ...settings, bookingEnabled: true })).status, 409);
    const saved = await call('/api/admin/settings', 'PUT', {
      ...settings, bookingEnabled: true, scheduleConfirmed: true, existingAgendaConfirmed: true,
      practice: { name: 'Testpraktijk — uitsluitend lokale test', address: 'Teststraat 1', postalCode: '1234 AB', city: 'Testplaats', email: 'owner@example.test', phone: '0612345678', kvk: '12345678', vatId: '', iban: '' },
      weeklyHours: Array.from({ length: 7 }, (_, weekday) => ({ weekday, enabled: true, blocks: [{ start: '09:00', end: '17:00' }] }))
    });
    assert.equal(saved.status, 200, JSON.stringify(saved.data));
    const availability = await call(`/api/public/availability?serviceId=${services[0].id}&from=${date}&days=1`, 'GET', undefined, { public: true });
    assert.equal(availability.status, 200); assert.ok(availability.data.days[0].slots.some(s => s.time === '10:00'));
  });

  await t.test('Worker rejects malformed JSON, null objects and request bodies above one megabyte', async () => {
    const invalid = await mf.dispatchFetch(`${origin}/api/admin/clients`, { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', Cookie: cookie }, body: '{invalid-json' });
    assert.equal(invalid.status, 400); assert.ok((await invalid.json()).error);
    const nullBody = await call('/api/admin/clients', 'POST', null);
    assert.equal(nullBody.status, 400); assert.ok(nullBody.data.error);
    const oversized = await mf.dispatchFetch(`${origin}/api/admin/clients`, { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', Cookie: cookie }, body: JSON.stringify({ name: 'é'.repeat(550000) }) });
    assert.equal(oversized.status, 413); assert.ok((await oversized.json()).error);
    assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM clients').first()).n, 0);
  });

  await t.test('D1 concurrent overlapping bookings and persisted idempotency', async () => {
    const requests = [
      { serviceId: services[0].id, date, startTime: '10:00', client: { name: 'Runtime eerste klant', email: 'first@example.test', phone: '0612345678' }, idempotencyKey: randomUUID() },
      { serviceId: services[1].id, date, startTime: '10:15', client: { name: 'Runtime tweede klant', email: 'second@example.test', phone: '0687654321' }, idempotencyKey: randomUUID() }
    ];
    const result = await Promise.all(requests.map(body => call('/api/public/bookings', 'POST', body, { public: true })));
    assert.deepEqual(result.map(r => r.status).sort(), [201, 409], JSON.stringify(result));
    const winner = result.findIndex(r => r.status === 201); booked = result[winner].data;
    assert.equal(booked.emailStatus, 'not_configured', 'test environment must never claim to send mail');
    const replay = await call('/api/public/bookings', 'POST', requests[winner], { public: true });
    assert.equal(replay.status, 200); assert.equal(replay.data.appointment.id, booked.appointment.id); assert.equal(replay.data.manageToken, booked.manageToken);
    assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM appointments').first()).n, 1);
    assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM clients').first()).n, 1);
    const record = await db.prepare('SELECT client_id FROM appointments WHERE id=?').bind(booked.appointment.id).first(); clientId = record.client_id;
    const publicDetail = await call(`/api/public/appointment?token=${booked.manageToken}`, 'GET', undefined, { public: true });
    assert.equal(publicDetail.data.appointment.clientId, undefined); assert.equal(publicDetail.data.appointment.notes, undefined); assert.equal(publicDetail.data.appointment.clientEmail, undefined);
    assert.equal((await call('/api/admin/clients', 'GET', undefined, { public: true })).status, 401);
  });

  await t.test('closure conflicts preserve bookings; move/cancel respects actual occupied minutes', async () => {
    const closed = await call('/api/admin/closures', 'POST', { kind: 'closed', dateFrom: date, repeat: 'weekly', weekday: new Date(`${date}T00:00:00Z`).getUTCDay(), startTime: '09:00', endTime: '12:00', label: 'Test vrije ochtend' });
    assert.equal(closed.status, 201); assert.equal(closed.data.conflicts.length, 1);
    assert.equal((await db.prepare('SELECT status FROM appointments WHERE id=?').bind(booked.appointment.id).first()).status, 'scheduled');
    const manual = await call('/api/admin/appointments', 'POST', { clientId, serviceId: services[1].id, date, startTime: '09:00' });
    assert.equal(manual.status, 409);
    const moved = await call('/api/public/appointment', 'PATCH', { token: booked.manageToken, action: 'move', date, startTime: '14:00' }, { public: true });
    assert.equal(moved.status, 200, JSON.stringify(moved.data));
    assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM appointment_occupancy WHERE date=? AND minute>=540 AND minute<720').bind(date).first()).n, 0);
    assert.ok((await db.prepare('SELECT COUNT(*) AS n FROM appointment_occupancy WHERE date=? AND minute>=840').bind(date).first()).n > 0);
    const stale = await db.prepare("SELECT status FROM outbox WHERE kind='appointment_confirmation'").first(); assert.equal(stale.status, 'cancelled');
    const completed = await call(`/api/admin/appointments/${booked.appointment.id}`, 'PATCH', { status: 'completed' });
    assert.equal(completed.status, 200, JSON.stringify(completed.data));
  });

  await t.test('draft/final invoice, payment ceiling, immutable snapshots and PDF from compiled Worker', async () => {
    const created = await call('/api/admin/invoices', 'POST', { appointmentId: booked.appointment.id });
    assert.equal(created.status, 201, JSON.stringify(created.data)); invoiceId = created.data.invoice.id;
    assert.equal((await call(`/api/admin/invoices/${invoiceId}/finalize`, 'POST', {})).status, 409);
    const settings = (await call('/api/admin/settings')).data;
    assert.equal((await call('/api/admin/settings', 'PUT', { ...settings, taxMode: 'kor' })).status, 200);
    const final = await call(`/api/admin/invoices/${invoiceId}/finalize`, 'POST', {});
    assert.equal(final.status, 200, JSON.stringify(final.data)); invoiceNumber = final.data.invoice.number;
    assert.ok(invoiceNumber.endsWith('00001')); assert.equal(final.data.invoice.taxCents, 0);
    assert.equal(final.data.invoice.practiceSnapshot.name, 'Testpraktijk — uitsluitend lokale test');
    assert.equal((await call(`/api/admin/invoices/${invoiceId}`, 'PATCH', { notes: 'Verboden wijziging' })).status, 409);
    const amount = final.data.invoice.totalCents;
    assert.equal((await call(`/api/admin/invoices/${invoiceId}/payments`, 'POST', { amountCents: amount + 1, method: 'cash' })).status, 409);
    assert.equal((await call(`/api/admin/invoices/${invoiceId}/payments`, 'POST', { amountCents: amount, method: 'pin' })).status, 201);
    const pdfResponse = await raw(`/api/admin/invoices/${invoiceId}/pdf`);
    assert.equal(pdfResponse.status, 200); assert.match(pdfResponse.headers.get('content-type'), /application\/pdf/);
    const pdfBytes = new Uint8Array(await pdfResponse.arrayBuffer()); assert.ok(pdfBytes.length > 2000);
    assert.equal(new TextDecoder().decode(pdfBytes.slice(0, 5)), '%PDF-');
    const pdf = await PDFDocument.load(pdfBytes); assert.ok(pdf.getPageCount() >= 1); assert.ok(pdf.getTitle().includes(invoiceNumber));
    const credit = await call(`/api/admin/invoices/${invoiceId}/credit`, 'POST', { reason: 'Correctie voor uitsluitend lokale test' });
    assert.equal(credit.status, 201, JSON.stringify(credit.data)); assert.equal(credit.data.invoice.creditOfNumber, invoiceNumber); assert.equal(credit.data.invoice.outstandingCents, -amount);
    assert.equal((await call(`/api/admin/invoices/${credit.data.invoice.id}/payments`, 'POST', { amountCents: -amount, method: 'bank' })).status, 201);
    const summary = await call('/api/admin/overview'); assert.equal(summary.data.outstandingCents, 0); assert.equal(summary.data.receivedCents, 0);
    assert.equal((await raw('/api/admin/export?type=invoices')).status, 200);
    const backup = await call('/api/admin/backup'); assert.ok(backup.data.tables.invoices.length === 2); assert.equal(backup.data.tables.auth_users, undefined);
  });

  await t.test('password change revokes old sessions; logout removes access', async () => {
    const oldCookie = cookie;
    const changed = await call('/api/auth/password', 'POST', { currentPassword: 'Only-Testing-Password-123!', newPassword: 'Another-Testing-Password-456!' });
    assert.equal(changed.status, 200, JSON.stringify(changed.data)); cookie = changed.headers.get('set-cookie').split(';')[0];
    assert.notEqual(cookie, oldCookie);
    const revoked = await call('/api/auth/session', 'GET', undefined, { headers: { Cookie: oldCookie } }); assert.equal(revoked.data.authenticated, false);
    assert.equal((await call('/api/auth/logout', 'POST', {})).status, 200);
    assert.equal((await call('/api/admin/clients')).status, 401);
    assert.equal((await call('/api/auth/login', 'POST', { email: 'owner@example.test', password: 'Only-Testing-Password-123!' }, { public: true })).status, 401);
    assert.equal((await call('/api/auth/login', 'POST', { email: 'owner@example.test', password: 'Another-Testing-Password-456!' }, { public: true })).status, 200);
  });
});
