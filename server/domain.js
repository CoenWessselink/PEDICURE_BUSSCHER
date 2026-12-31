/** Persistent practice domain. Every booking occupies individual minutes in D1;
 * availability shown in the browser is advisory, the transaction is decisive. */
const TZ = 'Europe/Amsterdam';
const ACTIVE = new Set(['scheduled', 'arrived', 'completed']);
const STATUSES = new Set([...ACTIVE, 'cancelled', 'no_show']);
const DAY_MS = 86400000;
const MAX_ROWS = 200;
// Keep only successful initialization. D1 work belongs to the calling request.
const initialized = new WeakSet();
const formatter = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });

export class DomainError extends Error {
  constructor(message, status = 400, code = 'VALIDATION', details) { super(message); this.status = status; this.code = code; this.details = details; }
}
const fail = (message, status, code, details) => { throw new DomainError(message, status, code, details); };
const response = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const uid = () => crypto.randomUUID();
const timestamp = () => new Date().toISOString();
const parse = (s, fallback = null) => { try { return JSON.parse(s); } catch { return fallback; } };
const stmt = (env, sql, ...values) => env.DB.prepare(sql).bind(...values);
async function rows(env, sql, ...values) { const result = await stmt(env, sql, ...values).all(); return result.results || []; }
async function one(env, sql, ...values) { return stmt(env, sql, ...values).first(); }
const string = (value, label, max = 250, required = false) => {
  if (value == null) value = '';
  if (typeof value !== 'string') fail(`${label} moet tekst zijn.`);
  const result = value.trim();
  if (result.length > max || (required && !result)) fail(`${label} ontbreekt of is te lang.`);
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(result)) fail(`${label} bevat ongeldige tekens.`);
  return result;
};
const integer = (value, label, min = 0, max = 100000000) => {
  if (!Number.isSafeInteger(value) || value < min || value > max) fail(`${label} moet een heel getal tussen ${min} en ${max} zijn.`);
  return value;
};
const bool = (value, label) => { if (typeof value !== 'boolean') fail(`${label} moet ja of nee zijn.`); return value; };
const emailValue = (value, required = false) => {
  const email = string(value, 'E-mailadres', 254, required).toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('Vul een geldig e-mailadres in.');
  return email;
};
const phoneKey = value => String(value || '').replace(/[^\d+]/g, '');
const clientKey = c => `${c.name.trim().toLocaleLowerCase('nl')}|${c.email.toLowerCase()}|${phoneKey(c.phone)}`;
const isConstraint = error => /constraint|unique|mutation_guards|SQLITE_CONSTRAINT/i.test(String(error?.message || error));
async function body(request) {
  const raw = await request.text();
  if (raw.length > 1000000) fail('Dit verzoek is te groot.', 413, 'TOO_LARGE');
  const value = parse(raw);
  if (!value || Array.isArray(value) || typeof value !== 'object') fail('Ongeldige JSON-invoer.');
  return value;
}
async function digest(value) { return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))), b => b.toString(16).padStart(2, '0')).join(''); }
const newToken = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, '0')).join('');
const safeToken = value => { if (typeof value !== 'string' || !/^[a-f0-9]{64}$/.test(value)) fail('Deze afspraaklink is ongeldig.', 404, 'NOT_FOUND'); return value; };

export function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const n = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(n) && new Date(n).toISOString().slice(0, 10) === value && value >= '2000-01-01' && value <= '2100-12-31';
}
function dateValue(value, label = 'Datum') { if (!validDate(value)) fail(`${label} is ongeldig.`); return value; }
export function timeToMinute(value, allowEnd = false) {
  if (allowEnd && value === '24:00') return 1440;
  if (typeof value !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) fail('Tijd moet HH:mm zijn.');
  return Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
}
export const minuteToTime = minute => `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
export const addDays = (date, amount) => new Date(Date.parse(`${date}T00:00:00Z`) + amount * DAY_MS).toISOString().slice(0, 10);
export const weekdayOf = date => new Date(`${date}T00:00:00Z`).getUTCDay();
export function amsterdamParts(instant = new Date()) {
  const parts = Object.fromEntries(formatter.formatToParts(instant).filter(p => p.type !== 'literal').map(p => [p.type, p.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}`, second: Number(parts.second) };
}
/** Returns the first occurrence of an ambiguous autumn time; spring gaps are null. */
export function localInstant(date, time) {
  if (!validDate(date)) return null;
  const minute = timeToMinute(time);
  const target = Date.parse(`${date}T00:00:00Z`) + minute * 60000;
  let guess = target;
  for (let n = 0; n < 4; n++) {
    const p = amsterdamParts(new Date(guess));
    const wall = Date.parse(`${p.date}T${p.time}:00Z`);
    const delta = target - wall;
    if (!delta) break;
    guess += delta;
  }
  const matches = [guess - 3600000, guess, guess + 3600000].filter(t => { const p = amsterdamParts(new Date(t)); return p.date === date && p.time === time; });
  return matches.length ? Math.min(...matches) : null;
}
function safeLocalDuration(date, startMinute, length) {
  const endMinute = startMinute + length;
  if (endMinute > 1440) return false;
  const start = localInstant(date, minuteToTime(startMinute));
  const end = endMinute === 1440 ? localInstant(addDays(date, 1), '00:00') : localInstant(date, minuteToTime(endMinute));
  return start != null && end != null && end - start === length * 60000;
}
export function mergeIntervals(intervals) {
  const result = [];
  for (const [start, end] of intervals.filter(i => i[1] > i[0]).sort((a, b) => a[0] - b[0])) {
    const previous = result.at(-1);
    if (previous && start <= previous[1]) previous[1] = Math.max(previous[1], end);
    else result.push([start, end]);
  }
  return result;
}
export function subtractIntervals(open, closed) {
  let intervals = mergeIntervals(open);
  for (const [a, b] of mergeIntervals(closed)) {
    intervals = intervals.flatMap(([s, e]) => b <= s || a >= e ? [[s, e]] : [[s, Math.min(a, e)], [Math.max(b, s), e]].filter(([x, y]) => y > x));
  }
  return intervals;
}
export function closureMatches(closure, date) {
  if (date < closure.dateFrom || (closure.dateTo && date > closure.dateTo)) return false;
  if (closure.repeat === 'none') return date <= (closure.dateTo || closure.dateFrom);
  const weekday = closure.weekday ?? weekdayOf(closure.dateFrom);
  if (weekdayOf(date) !== weekday) return false;
  if (closure.repeat === 'weekly') return true;
  const first = addDays(closure.dateFrom, (weekday - weekdayOf(closure.dateFrom) + 7) % 7);
  return date >= first && Math.round((Date.parse(date) - Date.parse(first)) / DAY_MS) % 14 === 0;
}
export function availableIntervals(settings, closures, date) {
  const week = settings.weeklyHours.find(day => day.weekday === weekdayOf(date));
  const open = week?.enabled ? week.blocks.map(block => [timeToMinute(block.start), timeToMinute(block.end, true)]) : [];
  const closed = [];
  for (const closure of closures) if (closureMatches(closure, date)) {
    const interval = [closure.startTime == null ? 0 : timeToMinute(closure.startTime), closure.endTime == null ? 1440 : timeToMinute(closure.endTime, true)];
    (closure.kind === 'extra' ? open : closed).push(interval);
  }
  return subtractIntervals(open, closed);
}
export function calculateSlots({ settings, service, closures = [], appointments = [], date, now = Date.now(), stepMinutes = 15 }) {
  const currentDate = amsterdamParts(new Date(now)).date;
  if (date < currentDate || (settings.bookingStartDate && date < settings.bookingStartDate) || date > addDays(currentDate, settings.advanceDays)) return [];
  const occupied = appointments.filter(a => a.date === date && ACTIVE.has(a.status)).map(a => [timeToMinute(a.startTime), timeToMinute(a.endTime, true) + a.bufferMinutes]);
  const intervals = subtractIntervals(availableIntervals(settings, closures, date), occupied);
  const length = service.durationMinutes + service.bufferMinutes;
  const slots = [];
  for (const [start, end] of intervals) for (let minute = Math.ceil(start / stepMinutes) * stepMinutes; minute + length <= end; minute += stepMinutes) {
    const instant = localInstant(date, minuteToTime(minute));
    if (instant == null || instant < now + settings.leadMinutes * 60000 || !safeLocalDuration(date, minute, length)) continue;
    slots.push({ time: minuteToTime(minute), endTime: minuteToTime(minute + service.durationMinutes) });
  }
  return slots;
}

export const DEFAULT_SETTINGS = {
  practice: { name: 'Joanne Busscher Pedicure', address: 'Veldovenweg 17', postalCode: '7621 GR', city: 'Borne', phone: '06-54331250', email: 'joannebusscher@live.nl', kvk: '', vatId: '', iban: '' },
  weeklyHours: Array.from({ length: 7 }, (_, weekday) => ({ weekday, enabled: [2, 3, 4].includes(weekday), blocks: [2, 3, 4].includes(weekday) ? [{ start: '09:00', end: '12:00' }, { start: '13:00', end: '17:00' }] : [] })),
  bookingEnabled: false, scheduleConfirmed: false, existingAgendaConfirmed: false, bookingStartDate: '',
  bookingNotice: 'Online afspraken maken wordt voorbereid. Bel gerust voor een afspraak.',
  cancelHours: 24, leadMinutes: 120, advanceDays: 90, invoicePrefix: 'JB', invoiceNextNumber: 1,
  paymentTermDays: 14, taxMode: 'unknown', vatRate: 21, reminderHours: 24, sendReminders: true
};
const DEFAULT_SERVICES = [
  { id: '063448f8-bb54-4cfb-a10a-000000000001', name: 'Eerste afspraak / intake', description: 'Een eerste afspraak met intake en pedicurebehandeling.', durationMinutes: 60, bufferMinutes: 0, priceCents: 4250, active: true, onlineBookable: true, firstVisit: true, needsReview: false, sortOrder: 1 },
  { id: '063448f8-bb54-4cfb-a10a-000000000002', name: 'Pedicurebehandeling', description: 'Een vervolgafspraak voor pedicurebehandeling.', durationMinutes: 45, bufferMinutes: 0, priceCents: 4000, active: true, onlineBookable: true, firstVisit: false, needsReview: false, sortOrder: 2 },
  { id: '063448f8-bb54-4cfb-a10a-000000000003', name: 'Deelbehandeling', description: 'Een gerichte behandeling voor één onderdeel van de voetverzorging. Neem contact op voor een passend moment.', durationMinutes: 20, bufferMinutes: 0, priceCents: 2750, active: true, onlineBookable: false, firstVisit: false, needsReview: true, sortOrder: 3 }
];
export async function ensureSeed(env) {
  if (!env.DB) fail('De praktijkdatabase is nog niet aangesloten.', 503, 'DATABASE_UNAVAILABLE');
  if (initialized.has(env.DB)) return;
  const ids = DEFAULT_SERVICES.map(service => service.id);
  const ready = await one(env,
    `SELECT 1 AS ready FROM practice_settings WHERE id=1
      AND (SELECT COUNT(*) FROM services WHERE id IN (${ids.map(() => '?').join(',')})) = ?`,
    ...ids, ids.length);
  if (!ready) {
    const now = timestamp();
    await env.DB.batch([
      stmt(env, 'INSERT OR IGNORE INTO practice_settings(id,data_json,updated_at) VALUES(1,?,?)', JSON.stringify(DEFAULT_SETTINGS), now),
      ...DEFAULT_SERVICES.map(service => stmt(env, 'INSERT OR IGNORE INTO services(id,data_json,created_at,updated_at) VALUES(?,?,?,?)', service.id, JSON.stringify(service), now, now))
    ]);
  }
  initialized.add(env.DB);
}
async function settingsOf(env) {
  const row = await one(env, 'SELECT data_json,revision FROM practice_settings WHERE id=1');
  const settings = parse(row?.data_json, DEFAULT_SETTINGS);
  const scope = `${settings.invoicePrefix}:${amsterdamParts().date.slice(0, 4)}`;
  const sequence = await one(env, 'SELECT next_number FROM invoice_sequences WHERE scope=?', scope);
  return { ...settings, bookingStartDate: settings.bookingStartDate ?? '', version: row?.revision || 0, invoiceNextNumber: Math.max(settings.invoiceNextNumber, sequence?.next_number || 1) };
}
async function servicesOf(env) { return (await rows(env, 'SELECT data_json FROM services')).map(r => parse(r.data_json)).filter(Boolean).sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)); }
async function serviceOf(env, id) { const r = await one(env, 'SELECT data_json FROM services WHERE id=?', string(id, 'Behandeling', 80, true)); if (!r) fail('Behandeling niet gevonden.', 404, 'NOT_FOUND'); return parse(r.data_json); }
const mapClient = r => r && ({ id: r.id, name: r.name, email: r.email, phone: r.phone, address: r.address, postalCode: r.postal_code, city: r.city, notes: r.notes, archived: !!r.archived, createdAt: r.created_at, updatedAt: r.updated_at });
async function clientOf(env, id) { const r = await one(env, 'SELECT * FROM clients WHERE id=?', string(id, 'Klant', 80, true)); if (!r) fail('Klant niet gevonden.', 404, 'NOT_FOUND'); return mapClient(r); }
const mapAppointment = r => r && ({ id: r.id, clientId: r.client_id, clientName: r.client_name, clientEmail: r.client_email, clientPhone: r.client_phone, serviceId: r.service_id, serviceName: r.service_name, date: r.date, startTime: minuteToTime(r.start_minute), endTime: minuteToTime(r.end_minute), durationMinutes: r.duration_minutes, bufferMinutes: r.buffer_minutes, priceCents: r.price_cents, status: r.status, notes: r.notes, source: r.source, createdAt: r.created_at, updatedAt: r.updated_at, revision: r.revision });
export async function getAppointmentRecord(env, id) { const r = await one(env, 'SELECT * FROM appointments WHERE id=?', id); if (!r) fail('Afspraak niet gevonden.', 404, 'NOT_FOUND'); return mapAppointment(r); }
const publicAppointment = a => ({ id: a.id, serviceId: a.serviceId, serviceName: a.serviceName, clientName: a.clientName, date: a.date, startTime: a.startTime, endTime: a.endTime, durationMinutes: a.durationMinutes, priceCents: a.priceCents, status: a.status });
const mapClosure = r => ({ id: r.id, kind: r.kind, dateFrom: r.date_from, dateTo: r.date_to, startTime: r.start_minute == null ? null : minuteToTime(r.start_minute), endTime: r.end_minute == null ? null : minuteToTime(r.end_minute), repeat: r.repeat_rule, weekday: r.weekday, label: r.label, createdAt: r.created_at });
async function closuresOf(env) { return (await rows(env, 'SELECT * FROM closures ORDER BY date_from,created_at')).map(mapClosure); }
const audit = (env, user, action, entityId, metadata = {}) => stmt(env, 'INSERT INTO audit_events(id,actor_id,action,entity_id,metadata_json,created_at) VALUES(?,?,?,?,?,?)', uid(), user?.id || user?.email || 'public', action, entityId, JSON.stringify(metadata), timestamp());
function guardStatements(env) { const id = uid(); return { check: stmt(env, 'INSERT INTO mutation_guards(id,valid) VALUES(?,CASE WHEN changes()=1 THEN 1 ELSE 0 END)', id), clear: stmt(env, 'DELETE FROM mutation_guards WHERE id=?', id) }; }
function occupancyInsert(env, a) { return stmt(env, 'WITH RECURSIVE m(n) AS (SELECT ? UNION ALL SELECT n+1 FROM m WHERE n+1<?) INSERT INTO appointment_occupancy(date,minute,appointment_id) SELECT ?,n,? FROM m', timeToMinute(a.startTime), timeToMinute(a.endTime, true) + a.bufferMinutes, a.date, a.id); }
function clientInsert(env, c) { return stmt(env, 'INSERT INTO clients(id,name,email,phone,address,postal_code,city,notes,archived,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)', c.id, c.name, c.email, c.phone, c.address, c.postalCode, c.city, c.notes, c.archived ? 1 : 0, c.createdAt, c.updatedAt); }
function appointmentInsert(env, a, tokenHash = null) { return stmt(env, 'INSERT INTO appointments(id,client_id,service_id,client_name,client_email,client_phone,service_name,date,start_minute,end_minute,occupied_end_minute,duration_minutes,buffer_minutes,price_cents,status,notes,source,manage_token_hash,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', a.id, a.clientId, a.serviceId, a.clientName, a.clientEmail, a.clientPhone, a.serviceName, a.date, timeToMinute(a.startTime), timeToMinute(a.endTime, true), timeToMinute(a.endTime, true) + a.bufferMinutes, a.durationMinutes, a.bufferMinutes, a.priceCents, a.status, a.notes, a.source, tokenHash, a.createdAt, a.updatedAt); }
function notification(env, kind, a, settings, manageToken) {
  if (!a.clientEmail) return null;
  return stmt(env, 'INSERT INTO outbox(id,kind,to_email,payload_json,status,created_at) VALUES(?,?,?,?,?,?)', uid(), kind, a.clientEmail, JSON.stringify({ appointmentId: a.id, clientId: a.clientId, date: a.date, startTime: a.startTime, status: a.status, revision: a.revision || 0, appointmentRevision: a.revision || 0, appointment: publicAppointment(a), practice: settings.practice, manageToken: manageToken || undefined, cancelHours: settings.cancelHours }), 'pending', timestamp());
}
const cleanStatements = list => list.filter(Boolean);
function cancelAppointmentMail(env, id) { return stmt(env, "UPDATE outbox SET status='cancelled',error='Dit bericht is vervallen door een wijziging van de afspraak of contactgegevens.',next_attempt_at=NULL WHERE status IN ('pending','failed') AND kind IN ('appointment_confirmation','appointment_changed','appointment_cancelled','appointment_reminder') AND json_extract(payload_json,'$.appointmentId')=?", id); }
function expireBookingReplay(env, id) { return stmt(env, "UPDATE booking_requests SET response_json='{}',expires_at=? WHERE appointment_id=?", new Date(Date.now() - 1).toISOString(), id); }

function calendarGuard(env, settings) {
  const guard = guardStatements(env);
  return [stmt(env, 'UPDATE practice_settings SET revision=revision WHERE id=1 AND revision=?', settings.version), guard.check, guard.clear];
}
function validateClient(input, old = {}) {
  const now = timestamp();
  return {
    id: old.id || uid(), name: string(input.name ?? old.name, 'Naam', 150, true),
    email: emailValue(input.email ?? old.email), phone: string(input.phone ?? old.phone, 'Telefoonnummer', 40),
    address: string(input.address ?? old.address, 'Adres', 200), postalCode: string(input.postalCode ?? old.postalCode, 'Postcode', 20),
    city: string(input.city ?? old.city, 'Plaats', 100), notes: string(input.notes ?? old.notes, 'Praktische notities', 4000),
    archived: input.archived == null ? !!old.archived : bool(input.archived, 'Gearchiveerd'), createdAt: old.createdAt || now, updatedAt: now
  };
}
async function updateClient(env, id, input, user) {
  const old = await clientOf(env, id), client = validateClient(input, old), settings = await settingsOf(env);
  const contactChanged = ['name', 'email', 'phone'].some(key => client[key] !== old[key]), emailChanged = client.email !== old.email;
  const nowLocal = amsterdamParts(), currentMinute = timeToMinute(nowLocal.time);
  const futurePredicate = "client_id=? AND status IN ('scheduled','arrived') AND (date>? OR (date=? AND start_minute>=?))";
  const futureValues = [id, nowLocal.date, nowLocal.date, currentMinute];
  const appointments = contactChanged ? (await rows(env, `SELECT * FROM appointments WHERE ${futurePredicate}`, ...futureValues)).map(mapAppointment) : [];
  const clientGuard = guardStatements(env), statements = [
    ...calendarGuard(env, settings),
    stmt(env, 'UPDATE clients SET name=?,email=?,phone=?,address=?,postal_code=?,city=?,notes=?,archived=?,updated_at=? WHERE id=? AND updated_at=? AND name=? AND email=? AND phone=?', client.name, client.email, client.phone, client.address, client.postalCode, client.city, client.notes, client.archived ? 1 : 0, client.updatedAt, client.id, old.updatedAt, old.name, old.email, old.phone),
    clientGuard.check, clientGuard.clear
  ];
  if (contactChanged) {
    // Detect a new booking that committed after the affected appointments were read.
    // After this transaction the calendar version rejects bookings read beforehand.
    const countId = uid();
    statements.push(stmt(env, `INSERT INTO mutation_guards(id,valid) VALUES(?,CASE WHEN (SELECT COUNT(*) FROM appointments WHERE ${futurePredicate})=? THEN 1 ELSE 0 END)`, countId, ...futureValues, appointments.length), stmt(env, 'DELETE FROM mutation_guards WHERE id=?', countId), stmt(env, 'UPDATE practice_settings SET revision=revision+1 WHERE id=1'));
  }
  let reissuedInvitations = 0;
  for (const appointment of appointments) {
    const token = emailChanged ? newToken() : null, tokenHash = token ? await digest(token) : null;
    const guard = guardStatements(env);
    statements.push(stmt(env, 'UPDATE appointments SET client_name=?,client_email=?,client_phone=?,manage_token_hash=COALESCE(?,manage_token_hash),reminder_sent_at=CASE WHEN ?=1 THEN NULL ELSE reminder_sent_at END,revision=revision+1,updated_at=? WHERE id=? AND client_id=? AND revision=?', client.name, client.email, client.phone, tokenHash, emailChanged ? 1 : 0, timestamp(), appointment.id, id, appointment.revision), guard.check, guard.clear);
    if (emailChanged) {
      statements.push(cancelAppointmentMail(env, appointment.id), expireBookingReplay(env, appointment.id));
      const notice = notification(env, 'appointment_changed', { ...appointment, clientName: client.name, clientEmail: client.email, clientPhone: client.phone, revision: appointment.revision + 1 }, settings, token);
      if (notice) { statements.push(notice); reissuedInvitations++; }
    }
  }
  statements.push(audit(env, user, 'client.update', client.id, { affectedAppointments: appointments.length, renewedLinks: emailChanged ? appointments.length : 0 }));
  try { await env.DB.batch(statements); }
  catch (error) { if (isConstraint(error)) fail('De klant of een gekoppelde afspraak is inmiddels gewijzigd. Herlaad de klantkaart en probeer opnieuw.', 409, 'CLIENT_CONFLICT'); throw error; }
  return response({ item: client, client, updatedAppointments: appointments.length, reissuedInvitations });
}
export function validateService(input, old = {}) {
  const service = {
    id: old.id || uid(), name: string(input.name ?? old.name, 'Behandelnaam', 150, true),
    description: string(input.description ?? old.description, 'Omschrijving', 1500),
    durationMinutes: integer(input.durationMinutes ?? old.durationMinutes, 'Behandelduur', 5, 600),
    bufferMinutes: integer(input.bufferMinutes ?? old.bufferMinutes ?? 0, 'Buffertijd', 0, 180),
    priceCents: integer(input.priceCents ?? old.priceCents, 'Prijs in centen', 0, 10000000),
    active: bool(input.active ?? old.active ?? true, 'Actief'), onlineBookable: bool(input.onlineBookable ?? old.onlineBookable ?? false, 'Online boekbaar'),
    firstVisit: bool(input.firstVisit ?? old.firstVisit ?? false, 'Eerste afspraak'), needsReview: bool(input.needsReview ?? old.needsReview ?? false, 'Nog te controleren'),
    sortOrder: integer(input.sortOrder ?? old.sortOrder ?? 0, 'Volgorde', 0, 10000)
  };
  if (service.onlineBookable && service.needsReview) fail('Bevestig eerst de juiste prijs en behandelduur voordat deze behandeling online boekbaar wordt.');
  return service;
}
export function validateSettings(input, old = DEFAULT_SETTINGS) {
  const incoming = { ...old, ...input, practice: { ...old.practice, ...input.practice } };
  const p = incoming.practice;
  const settings = { practice: {
    name: string(p.name, 'Praktijknaam', 150, true), address: string(p.address, 'Praktijkadres', 200), postalCode: string(p.postalCode, 'Postcode', 20), city: string(p.city, 'Plaats', 100),
    phone: string(p.phone, 'Telefoonnummer', 40), email: emailValue(p.email, true), kvk: string(p.kvk, 'KvK-nummer', 30), vatId: string(p.vatId, 'Btw-identificatienummer', 40), iban: string(p.iban, 'IBAN', 40).replace(/\s/g, '').toUpperCase()
  } };
  if (!Array.isArray(incoming.weeklyHours) || incoming.weeklyHours.length !== 7) fail('Het werkrooster moet alle zeven weekdagen bevatten.');
  const weekdays = new Set();
  settings.weeklyHours = incoming.weeklyHours.map(day => {
    const weekday = integer(day.weekday, 'Weekdag', 0, 6);
    if (weekdays.has(weekday)) fail('Elke weekdag mag maar één keer in het werkrooster staan.');
    weekdays.add(weekday);
    const enabled = bool(day.enabled, 'Werkdag');
    if (!Array.isArray(day.blocks) || day.blocks.length > 10) fail('Gebruik maximaal tien werkblokken per dag.');
    const blocks = day.blocks.map(block => {
      const start = timeToMinute(block.start), end = timeToMinute(block.end, true);
      if (end <= start) fail('Een werkblok moet op dezelfde dag eindigen na de begintijd.');
      return { start: minuteToTime(start), end: minuteToTime(end) };
    }).sort((a, b) => a.start.localeCompare(b.start));
    for (let i = 1; i < blocks.length; i++) if (timeToMinute(blocks[i].start) < timeToMinute(blocks[i - 1].end, true)) fail('Werkblokken op dezelfde dag mogen niet overlappen.');
    if (enabled && !blocks.length) fail('Voeg werktijden toe aan iedere ingeschakelde werkdag.');
    return { weekday, enabled, blocks };
  }).sort((a, b) => a.weekday - b.weekday);
  for (const key of ['bookingEnabled', 'scheduleConfirmed', 'existingAgendaConfirmed', 'sendReminders']) settings[key] = bool(incoming[key], key);
  settings.bookingStartDate = string(incoming.bookingStartDate ?? '', 'Eerste online afspraakdatum', 10);
  if (settings.bookingStartDate) dateValue(settings.bookingStartDate, 'Eerste online afspraakdatum');
  settings.bookingNotice = string(incoming.bookingNotice, 'Boekingsmelding', 1000);
  settings.cancelHours = integer(incoming.cancelHours, 'Wijzigingstermijn', 0, 720);
  settings.leadMinutes = integer(incoming.leadMinutes, 'Minimale voorbereidingstijd', 0, 43200);
  settings.advanceDays = integer(incoming.advanceDays, 'Boekingshorizon', 1, 730);
  settings.paymentTermDays = integer(incoming.paymentTermDays, 'Betaaltermijn', 0, 90);
  settings.reminderHours = integer(incoming.reminderHours, 'Herinneringstermijn', 1, 168);
  settings.invoiceNextNumber = integer(incoming.invoiceNextNumber, 'Volgend factuurnummer', 1, 999999999);
  settings.invoicePrefix = string(incoming.invoicePrefix, 'Factuurvoorvoegsel', 16, true).toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9_-]*$/.test(settings.invoicePrefix)) fail('Het factuurvoorvoegsel mag alleen letters, cijfers, - en _ bevatten.');
  if (!['unknown', 'vat', 'kor', 'exempt'].includes(incoming.taxMode)) fail('Kies een geldige btw-instelling.');
  settings.taxMode = incoming.taxMode;
  if (typeof incoming.vatRate !== 'number' || !Number.isFinite(incoming.vatRate) || incoming.vatRate < 0 || incoming.vatRate > 100) fail('Het btw-percentage is ongeldig.');
  settings.vatRate = incoming.vatRate;
  if (settings.bookingEnabled && (!settings.scheduleConfirmed || !settings.existingAgendaConfirmed)) fail('Bevestig eerst het werkrooster en de volledige overname van de bestaande agenda.', 409, 'BOOKING_NOT_READY');
  return settings;
}
function validateClosure(input) {
  if (!['closed', 'extra'].includes(input.kind)) fail('Kies vrij/blokkeren of extra open.');
  const dateFrom = dateValue(input.dateFrom);
  const repeat = input.repeat || 'none';
  if (!['none', 'weekly', 'fortnightly'].includes(repeat)) fail('Deze herhaling wordt niet ondersteund.');
  const dateTo = input.dateTo ? dateValue(input.dateTo, 'Einddatum') : (repeat === 'none' ? dateFrom : null);
  if (dateTo && dateTo < dateFrom) fail('De einddatum ligt voor de begindatum.');
  let startTime = null, endTime = null;
  if (input.startTime != null && input.startTime !== '') {
    const start = timeToMinute(input.startTime), end = timeToMinute(input.endTime, true);
    if (end <= start) fail('De eindtijd moet na de begintijd liggen.');
    startTime = minuteToTime(start); endTime = minuteToTime(end);
  } else if (input.endTime != null && input.endTime !== '') fail('Vul zowel begin- als eindtijd in, of kies de hele dag.');
  return { id: uid(), kind: input.kind, dateFrom, dateTo, startTime, endTime, repeat, weekday: repeat === 'none' ? null : integer(input.weekday ?? weekdayOf(dateFrom), 'Weekdag', 0, 6), label: string(input.label, 'Omschrijving', 200), createdAt: timestamp() };
}
function overlapWithClosure(a, closure) {
  return closure.kind === 'closed' && ACTIVE.has(a.status) && closureMatches(closure, a.date) && timeToMinute(a.startTime) < (closure.endTime == null ? 1440 : timeToMinute(closure.endTime, true)) && timeToMinute(a.endTime, true) + a.bufferMinutes > (closure.startTime == null ? 0 : timeToMinute(closure.startTime));
}
function requireBookable(settings, service) {
  if (!settings.bookingEnabled || !settings.scheduleConfirmed || !settings.existingAgendaConfirmed) fail(settings.bookingNotice || 'Online boeken is nog niet beschikbaar. Bel voor een afspraak.', 409, 'BOOKING_DISABLED');
  if (!service.active || !service.onlineBookable || service.needsReview) fail('Deze behandeling kan op dit moment niet online worden geboekt.', 409, 'SERVICE_UNAVAILABLE');
}
function requirePublicStartDate(settings, date) {
  if (settings.bookingStartDate && date < settings.bookingStartDate) {
    const start = settings.bookingStartDate.split('-').reverse().join('-');
    fail(`Online afspraken zijn mogelijk vanaf ${start}. Kies een datum vanaf die dag.`, 409, 'BEFORE_BOOKING_START');
  }
}
async function validateAppointmentTime(env, settings, a, { isPublic = false, skipId = null, allowPast = false } = {}) {
  dateValue(a.date);
  if (isPublic) requirePublicStartDate(settings, a.date);
  const start = timeToMinute(a.startTime), occupiedEnd = start + a.durationMinutes + a.bufferMinutes;
  if (occupiedEnd > 1440) fail('De behandeling en buffertijd moeten binnen één dag passen.');
  const instant = localInstant(a.date, a.startTime);
  if (instant == null) fail('Dit tijdstip bestaat niet door de overgang naar de zomertijd.');
  if (!safeLocalDuration(a.date, start, a.durationMinutes + a.bufferMinutes)) fail('Deze afspraak kruist de zomer-/wintertijdwisseling. Kies een ander tijdvak.');
  if (!allowPast && instant < Date.now() + (isPublic ? settings.leadMinutes * 60000 : 0)) fail('Kies een later tijdstip.', 409, 'TIME_PASSED');
  if (isPublic && a.date > addDays(amsterdamParts().date, settings.advanceDays)) fail('Deze datum ligt buiten de boekingsperiode.');
  const closures = await closuresOf(env);
  if (!availableIntervals(settings, closures, a.date).some(([s, e]) => start >= s && occupiedEnd <= e)) fail('Dit tijdstip valt buiten de beschikbare werktijden of in een vrij/blokkeermoment.', 409, 'CLOSED');
  const conflict = await one(env, 'SELECT appointment_id FROM appointment_occupancy WHERE date=? AND minute>=? AND minute<? AND appointment_id!=? LIMIT 1', a.date, start, occupiedEnd, skipId || '');
  if (conflict) fail('Dit tijdstip is inmiddels bezet. Kies een ander moment.', 409, 'SLOT_TAKEN');
}
function makeAppointment(client, service, input, source, old = null) {
  const durationMinutes = integer(input.durationMinutes ?? old?.durationMinutes ?? service.durationMinutes, 'Behandelduur', 5, 600);
  const bufferMinutes = integer(input.bufferMinutes ?? old?.bufferMinutes ?? service.bufferMinutes, 'Buffertijd', 0, 180);
  const date = dateValue(input.date ?? old?.date), startTime = minuteToTime(timeToMinute(input.startTime ?? old?.startTime));
  const end = timeToMinute(startTime) + durationMinutes;
  if (end + bufferMinutes > 1440) fail('De afspraak past niet binnen één kalenderdag.');
  const status = input.status ?? old?.status ?? 'scheduled';
  if (!STATUSES.has(status)) fail('Deze afspraakstatus bestaat niet.');
  const now = timestamp();
  return { id: old?.id || uid(), clientId: client.id, clientName: client.name, clientEmail: client.email, clientPhone: client.phone, serviceId: service.id, serviceName: service.name, date, startTime, endTime: minuteToTime(end), durationMinutes, bufferMinutes, priceCents: integer(input.priceCents ?? old?.priceCents ?? service.priceCents, 'Afspraakprijs', 0, 10000000), status, notes: string(input.notes ?? old?.notes, 'Praktische notities', 4000), source: old?.source || source, createdAt: old?.createdAt || now, updatedAt: now, revision: old?.revision || 0 };
}

async function replayBooking(env, key, fingerprint) {
  const existing = await one(env, 'SELECT * FROM booking_requests WHERE idempotency_key=?', key);
  if (!existing) return null;
  if (existing.fingerprint !== fingerprint) fail('Deze boekingssleutel is al voor een andere aanvraag gebruikt.', 409, 'IDEMPOTENCY_CONFLICT');
  if (existing.expires_at < timestamp()) {
    await stmt(env, "UPDATE booking_requests SET response_json='{}' WHERE idempotency_key=?", key).run();
    fail('Deze boeking is al verwerkt. Gebruik de afspraakbevestiging of neem contact op met de praktijk.', 409, 'ALREADY_BOOKED');
  }
  return parse(existing.response_json);
}
async function createBooking(env, input) {
  if (input.website) fail('De aanvraag kon niet worden verwerkt.');
  const idempotencyKey = string(input.idempotencyKey, 'Boekingssleutel', 128, true);
  if (idempotencyKey.length < 16 || !/^[a-zA-Z0-9_-]+$/.test(idempotencyKey)) fail('De boekingssleutel is ongeldig. Herlaad het formulier.');
  const person = validateClient({ name: input.client?.name, email: emailValue(input.client?.email, true), phone: string(input.client?.phone, 'Telefoonnummer', 40, true) });
  const normalized = { serviceId: string(input.serviceId, 'Behandeling', 80, true), date: dateValue(input.date), startTime: minuteToTime(timeToMinute(input.startTime)), client: { name: person.name, email: person.email, phone: person.phone } };
  const fingerprint = await digest(JSON.stringify(normalized));
  const replay = await replayBooking(env, idempotencyKey, fingerprint);
  if (replay) return response(replay);
  const settings = await settingsOf(env), service = await serviceOf(env, normalized.serviceId);
  requireBookable(settings, service);
  const candidates = (await rows(env, 'SELECT * FROM clients WHERE lower(email)=?', person.email)).map(mapClient).filter(c => !c.archived && clientKey(c) === clientKey(person));
  const client = candidates.length === 1 ? candidates[0] : person;
  const appointment = makeAppointment(client, service, normalized, 'online');
  await validateAppointmentTime(env, settings, appointment, { isPublic: true });
  const manageToken = newToken(), tokenHash = await digest(manageToken);
  const result = { appointment: publicAppointment(appointment), manageToken, emailStatus: 'queued' };
  try {
    await env.DB.batch(cleanStatements([
      ...calendarGuard(env, settings),
      client === person ? clientInsert(env, client) : null,
      appointmentInsert(env, appointment, tokenHash), occupancyInsert(env, appointment),
      stmt(env, 'INSERT INTO booking_requests(idempotency_key,fingerprint,appointment_id,response_json,created_at,expires_at) VALUES(?,?,?,?,?,?)', idempotencyKey, fingerprint, appointment.id, JSON.stringify(result), timestamp(), new Date(Date.now() + DAY_MS).toISOString()),
      notification(env, 'appointment_confirmation', appointment, settings, manageToken), audit(env, null, 'appointment.create', appointment.id, { source: 'online' })
    ]));
  } catch (error) {
    if (isConstraint(error)) {
      const repeated = await replayBooking(env, idempotencyKey, fingerprint);
      if (repeated) return response(repeated);
      fail('De beschikbaarheid is gewijzigd. Kies een vrij tijdstip en probeer opnieuw.', 409, 'SLOT_TAKEN');
    }
    throw error;
  }
  return response(result, 201);
}
async function tokenAppointment(env, token) {
  const row = await one(env, 'SELECT * FROM appointments WHERE manage_token_hash=?', await digest(safeToken(token)));
  if (!row) fail('Deze afspraaklink is ongeldig of vervangen.', 404, 'NOT_FOUND');
  return mapAppointment(row);
}
function mayChange(appointment, settings) {
  const instant = localInstant(appointment.date, appointment.startTime);
  return appointment.status === 'scheduled' && instant != null && instant - settings.cancelHours * 3600000 > Date.now();
}
async function updateAppointment(env, id, input, user, publicToken = null) {
  const old = await getAppointmentRecord(env, id), settings = await settingsOf(env);
  const serviceChanged = input.serviceId != null && input.serviceId !== old.serviceId;
  const service = await serviceOf(env, input.serviceId || old.serviceId);
  const client = await clientOf(env, input.clientId || old.clientId);
  if (client.archived && (input.clientId || input.date || input.startTime)) fail('Deze klant is gearchiveerd. Activeer de klant eerst.');
  const updatedInput = { ...input };
  if (serviceChanged) {
    if (!service.active || service.needsReview) fail('Deze behandeling is niet vrijgegeven.');
    updatedInput.durationMinutes ??= service.durationMinutes;
    updatedInput.bufferMinutes ??= service.bufferMinutes;
    updatedInput.priceCents ??= service.priceCents;
  }
  const appointment = makeAppointment(client, service, updatedInput, old.source, old);
  if (!serviceChanged) appointment.serviceName = old.serviceName;
  const moved = appointment.date !== old.date || appointment.startTime !== old.startTime || appointment.durationMinutes !== old.durationMinutes || appointment.bufferMinutes !== old.bufferMinutes;
  const identityChanged = appointment.clientId !== old.clientId || appointment.clientEmail !== old.clientEmail;
  const reactivated = ACTIVE.has(appointment.status) && !ACTIVE.has(old.status);
  if (moved || reactivated) {
    if (ACTIVE.has(appointment.status)) await validateAppointmentTime(env, settings, appointment, { skipId: old.id, isPublic: !!publicToken });
  }
  const linkedInvoice = await one(env, "SELECT id FROM invoices WHERE appointment_id=? AND status!='draft' LIMIT 1", id);
  if (linkedInvoice && (appointment.clientId !== old.clientId || appointment.serviceId !== old.serviceId || appointment.priceCents !== old.priceCents)) fail('Bij deze afspraak hoort een definitieve factuur. Corrigeer financiële wijzigingen via een creditfactuur.', 409, 'INVOICED_APPOINTMENT');
  const cancelled = appointment.status === 'cancelled' && old.status !== 'cancelled';
  const identityNotice = identityChanged && ['scheduled', 'arrived'].includes(appointment.status) && localInstant(appointment.date, appointment.startTime) >= Date.now();
  const shouldNotify = (moved || cancelled || reactivated || identityNotice) && appointment.clientEmail;
  // A former customer's bearer link must stop working even if the new customer
  // has no email address, or the appointment has already been completed.
  const token = identityChanged ? newToken() : shouldNotify ? (publicToken || newToken()) : null;
  const tokenHash = token ? await digest(token) : null;
  const guard = guardStatements(env);
  try {
    await env.DB.batch(cleanStatements([
      ...calendarGuard(env, settings),
      stmt(env, 'UPDATE appointments SET client_id=?,service_id=?,client_name=?,client_email=?,client_phone=?,service_name=?,date=?,start_minute=?,end_minute=?,occupied_end_minute=?,duration_minutes=?,buffer_minutes=?,price_cents=?,status=?,notes=?,manage_token_hash=COALESCE(?,manage_token_hash),revision=revision+1,reminder_sent_at=CASE WHEN ?=1 THEN NULL ELSE reminder_sent_at END,updated_at=? WHERE id=? AND revision=?', appointment.clientId, appointment.serviceId, appointment.clientName, appointment.clientEmail, appointment.clientPhone, appointment.serviceName, appointment.date, timeToMinute(appointment.startTime), timeToMinute(appointment.endTime, true), timeToMinute(appointment.endTime, true) + appointment.bufferMinutes, appointment.durationMinutes, appointment.bufferMinutes, appointment.priceCents, appointment.status, appointment.notes, tokenHash, moved || identityChanged || reactivated ? 1 : 0, timestamp(), id, old.revision),
      guard.check, stmt(env, 'DELETE FROM appointment_occupancy WHERE appointment_id=?', id), ACTIVE.has(appointment.status) ? occupancyInsert(env, appointment) : null,
      (moved || appointment.status !== old.status || identityChanged) ? cancelAppointmentMail(env, id) : null,
      identityChanged ? expireBookingReplay(env, id) : null,
      shouldNotify ? notification(env, cancelled ? 'appointment_cancelled' : 'appointment_changed', { ...appointment, revision: old.revision + 1 }, settings, token) : null,
      audit(env, user, 'appointment.update', id, { fromStatus: old.status, status: appointment.status, moved, identityChanged }), guard.clear
    ]));
  } catch (error) { if (isConstraint(error)) fail('De afspraak of beschikbaarheid is inmiddels gewijzigd. Herlaad de agenda.', 409, 'APPOINTMENT_CONFLICT'); throw error; }
  appointment.revision = old.revision + 1;
  return appointment;
}
async function publicAppointmentChange(env, input) {
  const appointment = await tokenAppointment(env, input.token), settings = await settingsOf(env);
  if (!['cancel', 'move'].includes(input.action)) fail('Kies annuleren of verplaatsen.');
  if (input.action === 'cancel' && appointment.status === 'cancelled') return response({ appointment: publicAppointment(appointment) });
  if (!mayChange(appointment, settings)) fail(`Online wijzigen is mogelijk tot ${settings.cancelHours} uur voor de afspraak. Neem contact op met de praktijk.`, 409, 'CHANGE_DEADLINE');
  if (input.action === 'move') {
    requireBookable(settings, await serviceOf(env, appointment.serviceId));
    requirePublicStartDate(settings, dateValue(input.date));
  }
  const next = await updateAppointment(env, appointment.id, input.action === 'cancel' ? { status: 'cancelled' } : { date: dateValue(input.date), startTime: minuteToTime(timeToMinute(input.startTime)) }, null, input.token);
  return response({ appointment: publicAppointment(next) });
}
async function createAdminAppointment(env, input, user) {
  const client = await clientOf(env, input.clientId), service = await serviceOf(env, input.serviceId), settings = await settingsOf(env);
  if (client.archived) fail('Deze klant is gearchiveerd. Activeer de klant eerst.');
  if (!service.active || service.needsReview) fail('Deze behandeling is nog niet vrijgegeven.');
  const appointment = makeAppointment(client, service, input, 'admin');
  if (ACTIVE.has(appointment.status)) await validateAppointmentTime(env, settings, appointment);
  const token = newToken();
  try {
    await env.DB.batch(cleanStatements([...calendarGuard(env, settings), appointmentInsert(env, appointment, await digest(token)), ACTIVE.has(appointment.status) ? occupancyInsert(env, appointment) : null, appointment.status === 'scheduled' ? notification(env, 'appointment_confirmation', appointment, settings, token) : null, audit(env, user, 'appointment.create', appointment.id, { source: 'admin' })]));
  } catch (error) { if (isConstraint(error)) fail('Dit tijdstip is inmiddels niet meer beschikbaar.', 409, 'SLOT_TAKEN'); throw error; }
  return response({ appointment, item: appointment, emailStatus: appointment.clientEmail ? 'queued' : 'not_requested' }, 201);
}

export function calculateInvoiceLines(input, taxMode, vatRate) {
  if (!Array.isArray(input) || !input.length || input.length > 100) fail('Voeg één tot honderd factuurregels toe.');
  const rate = taxMode === 'vat' ? vatRate : 0;
  const lines = input.map(line => {
    const description = string(line.description, 'Regelomschrijving', 500, true);
    const quantity = line.quantity;
    if (typeof quantity !== 'number' || !Number.isFinite(quantity) || quantity <= 0 || quantity > 10000 || Math.abs(quantity * 1000 - Math.round(quantity * 1000)) > 1e-6) fail('Het aantal moet positief zijn en mag maximaal drie decimalen hebben.');
    const unitPriceCents = integer(line.unitPriceCents, 'Regelprijs in centen', 0, 10000000);
    const totalCents = Math.round(quantity * unitPriceCents);
    integer(totalCents, 'Regeltotaal', 0, 1000000000);
    const taxCents = rate ? Math.round(totalCents * rate / (100 + rate)) : 0;
    return { description, quantity, unitPriceCents, totalCents, subtotalCents: totalCents - taxCents, taxCents };
  });
  const totalCents = lines.reduce((sum, line) => sum + line.totalCents, 0), taxCents = lines.reduce((sum, line) => sum + line.taxCents, 0);
  integer(totalCents, 'Factuurtotaal', 0, 1000000000);
  return { lines, totalCents, taxCents, subtotalCents: totalCents - taxCents };
}
const INVOICE_SELECT = `SELECT i.*,(SELECT original.number FROM invoices original WHERE original.id=i.credit_of) AS credit_of_number,COALESCE(json_extract(i.client_snapshot_json,'$.name'),(SELECT c.name FROM clients c WHERE c.id=i.client_id)) AS resolved_client_name,COALESCE((SELECT SUM(p.amount_cents) FROM invoice_payments p WHERE p.invoice_id=i.id),0) AS paid_amount,COALESCE((SELECT SUM(p.amount_cents) FROM invoice_payments p WHERE p.invoice_id=i.credit_of),0) AS original_paid FROM invoices i`;
function mapInvoice(r) {
  if (!r) return null;
  const paidCents = r.paid_amount || 0;
  const outstandingCents = r.status === 'draft' || r.status === 'credited' ? 0 : r.credit_of ? -Math.max(0, r.original_paid || 0) - paidCents : r.total_cents - paidCents;
  const paymentStatus = r.status === 'credited' ? 'credited' : r.credit_of ? (outstandingCents < 0 ? 'refund_due' : 'paid') : outstandingCents === 0 && r.status !== 'draft' ? 'paid' : paidCents > 0 ? 'partial' : 'unpaid';
  return { id: r.id, clientId: r.client_id, clientName: r.resolved_client_name || '', appointmentId: r.appointment_id, number: r.number, status: r.status, issueDate: r.issue_date, dueDate: r.due_date, subtotalCents: r.subtotal_cents, taxCents: r.tax_cents, totalCents: r.total_cents, paidCents, outstandingCents, paymentStatus, creditOf: r.credit_of, creditOfNumber: r.credit_of_number || null, notes: r.notes, clientSnapshot: parse(r.client_snapshot_json), practiceSnapshot: parse(r.practice_snapshot_json), taxMode: r.tax_mode, vatRate: r.vat_rate, createdAt: r.created_at, updatedAt: r.updated_at, finalizedAt: r.finalized_at, revision: r.revision };
}
async function invoiceRow(env, id) { const result = await one(env, `${INVOICE_SELECT} WHERE i.id=?`, id); if (!result) fail('Factuur niet gevonden.', 404, 'NOT_FOUND'); return result; }
export async function getInvoiceDetail(env, id) {
  await ensureSeed(env);
  const row = await invoiceRow(env, id), invoice = mapInvoice(row);
  const client = invoice.clientSnapshot || await clientOf(env, invoice.clientId);
  const practice = invoice.practiceSnapshot || (await settingsOf(env)).practice;
  const payments = (await rows(env, 'SELECT * FROM invoice_payments WHERE invoice_id=? ORDER BY date,created_at', id)).map(r => ({ id: r.id, invoiceId: r.invoice_id, amountCents: r.amount_cents, method: r.method, date: r.date, reference: r.reference, createdAt: r.created_at }));
  return { invoice, client, practice, lines: parse(row.lines_json, []), payments };
}
function invoiceInsert(env, data) {
  return stmt(env, 'INSERT INTO invoices(id,client_id,appointment_id,status,subtotal_cents,tax_cents,total_cents,notes,tax_mode,vat_rate,lines_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)', data.id, data.clientId, data.appointmentId, 'draft', data.subtotalCents, data.taxCents, data.totalCents, data.notes, data.taxMode, data.vatRate, JSON.stringify(data.lines), data.createdAt, data.updatedAt);
}
function appointmentInvoiceBasis(appointment) {
  return Object.fromEntries(['clientId', 'serviceId', 'serviceName', 'date', 'startTime', 'durationMinutes', 'priceCents'].map(key => [key, appointment[key]]));
}
function saveInvoiceBasis(env, invoiceId, appointment) {
  const now = timestamp();
  return stmt(env, 'INSERT INTO invoice_appointment_bases(invoice_id,appointment_id,snapshot_json,created_at,updated_at) VALUES(?,?,?,?,?) ON CONFLICT(invoice_id) DO UPDATE SET appointment_id=excluded.appointment_id,snapshot_json=excluded.snapshot_json,updated_at=excluded.updated_at', invoiceId, appointment.id, JSON.stringify(appointmentInvoiceBasis(appointment)), now, now);
}
function requireBillableAppointment(appointment) {
  if (['cancelled', 'no_show'].includes(appointment.status)) fail('De gekoppelde afspraak is geannuleerd of als niet verschenen geregistreerd. Dit concept kan niet als uitgevoerde behandeling definitief worden gemaakt. Controleer de afspraak; maak een eventuele annuleringspost alleen als afzonderlijk, expliciet omschreven concept.', 409, 'APPOINTMENT_NOT_BILLABLE', { appointmentId: appointment.id });
}
async function createInvoice(env, input, user) {
  const settings = await settingsOf(env);
  let appointment = null;
  if (input.appointmentId) appointment = await getAppointmentRecord(env, input.appointmentId);
  if (appointment) requireBillableAppointment(appointment);
  const clientId = input.clientId || appointment?.clientId;
  const client = await clientOf(env, clientId);
  if (appointment && clientId !== appointment.clientId) fail('Klant en afspraak horen niet bij elkaar.');
  if (appointment) {
    const existing = await one(env, "SELECT id FROM invoices WHERE appointment_id=? AND credit_of IS NULL AND status!='credited'", appointment.id);
    if (existing) { const invoice = (await getInvoiceDetail(env, existing.id)).invoice; return response({ invoice, item: invoice, existing: true }); }
  }
  const inputLines = input.lines || (appointment ? [{ description: `${appointment.serviceName} — ${appointment.date}`, quantity: 1, unitPriceCents: appointment.priceCents }] : null);
  const amounts = calculateInvoiceLines(inputLines, settings.taxMode, settings.vatRate), now = timestamp();
  const data = { id: uid(), clientId: client.id, appointmentId: appointment?.id || null, notes: string(input.notes, 'Factuurnotities', 3000), taxMode: settings.taxMode, vatRate: settings.vatRate, ...amounts, createdAt: now, updatedAt: now };
  try { await env.DB.batch(cleanStatements([invoiceInsert(env, data), appointment ? saveInvoiceBasis(env, data.id, appointment) : null, audit(env, user, 'invoice.create', data.id)])); }
  catch (error) { if (isConstraint(error)) fail('Voor deze afspraak bestaat inmiddels een factuur. Herlaad het overzicht.', 409, 'INVOICE_EXISTS'); throw error; }
  const invoice = (await getInvoiceDetail(env, data.id)).invoice;
  return response({ invoice, item: invoice }, 201);
}
async function updateDraft(env, id, input, user) {
  const row = await invoiceRow(env, id);
  if (row.status !== 'draft') fail('Een definitieve factuur kan alleen met een creditfactuur worden gecorrigeerd.', 409, 'INVOICE_IMMUTABLE');
  const settings = await settingsOf(env), client = await clientOf(env, input.clientId || row.client_id);
  let appointment = null;
  if (row.appointment_id) {
    appointment = await getAppointmentRecord(env, row.appointment_id);
    requireBillableAppointment(appointment);
    if (appointment.clientId !== client.id) fail('De klant moet overeenkomen met de gekoppelde afspraak.');
  }
  const amounts = calculateInvoiceLines(input.lines || parse(row.lines_json), settings.taxMode, settings.vatRate);
  const guard = guardStatements(env);
  try { await env.DB.batch(cleanStatements([
    stmt(env, "UPDATE invoices SET client_id=?,subtotal_cents=?,tax_cents=?,total_cents=?,notes=?,tax_mode=?,vat_rate=?,lines_json=?,revision=revision+1,updated_at=? WHERE id=? AND status='draft' AND revision=?", client.id, amounts.subtotalCents, amounts.taxCents, amounts.totalCents, string(input.notes ?? row.notes, 'Factuurnotities', 3000), settings.taxMode, settings.vatRate, JSON.stringify(amounts.lines), timestamp(), id, row.revision), guard.check, appointment ? saveInvoiceBasis(env, id, appointment) : null, audit(env, user, 'invoice.update_draft', id), guard.clear
  ])); } catch (error) { if (isConstraint(error)) fail('Dit concept is inmiddels gewijzigd. Herlaad de factuur.', 409, 'INVOICE_CONFLICT'); throw error; }
  const invoice = (await getInvoiceDetail(env, id)).invoice;
  return response({ invoice, item: invoice });
}
function requireInvoiceConfiguration(settings) {
  if (settings.taxMode === 'unknown') fail('Bevestig eerst de juiste btw-instelling: btw, KOR of een toepasselijke vrijstelling.', 409, 'TAX_NOT_CONFIGURED');
  const p = settings.practice;
  if (!p.name || !p.address || !p.postalCode || !p.city || !p.kvk) fail('Vul eerst praktijknaam, adres, postcode, plaats en KvK-nummer in.', 409, 'INVOICE_DETAILS_MISSING');
  if (settings.taxMode === 'vat' && !p.vatId) fail('Vul het btw-identificatienummer in voordat u btw-facturen maakt.', 409, 'VAT_ID_MISSING');
}
function sequenceParts(settings, issueDate) {
  const year = issueDate.slice(0, 4), scope = `${settings.invoicePrefix}:${year}`;
  return { scope, prefix: `${settings.invoicePrefix}-${year}-` };
}
async function finalizeInvoice(env, id, user) {
  const row = await invoiceRow(env, id);
  if (row.status !== 'draft') return response({ invoice: mapInvoice(row) });
  const settings = await settingsOf(env);
  requireInvoiceConfiguration(settings);
  const client = await clientOf(env, row.client_id), issueDate = amsterdamParts().date;
  let appointment = null;
  if (row.appointment_id) {
    appointment = await getAppointmentRecord(env, row.appointment_id);
    requireBillableAppointment(appointment);
    const stored = await one(env, 'SELECT snapshot_json FROM invoice_appointment_bases WHERE invoice_id=?', id);
    const basis = parse(stored?.snapshot_json), current = appointmentInvoiceBasis(appointment);
    const changedFields = basis ? Object.keys(current).filter(key => current[key] !== basis[key]) : [];
    if (row.client_id !== appointment.clientId && !changedFields.includes('clientId')) changedFields.push('clientId');
    if (!basis || changedFields.length) {
      const labels = { clientId: 'klant', serviceId: 'behandeling', serviceName: 'behandelnaam', date: 'afspraakdatum', startTime: 'tijd', durationMinutes: 'behandelduur', priceCents: 'afspraakprijs' };
      fail(basis ? `De gekoppelde afspraak is gewijzigd (${changedFields.map(key => labels[key]).join(', ')}). Open het concept, controleer de klant en factuurregels en sla het opnieuw op voordat u definitief maakt.` : 'De afspraakbasis van dit bestaande concept moet nog worden gecontroleerd. Open het concept, controleer de klant en factuurregels en sla het opnieuw op voordat u definitief maakt.', 409, 'APPOINTMENT_DRAFT_CHANGED', { appointmentId: appointment.id, changedFields, currentAppointment: current });
    }
  }
  const clientSnapshot = { id: client.id, name: client.name, email: client.email, phone: client.phone, address: client.address, postalCode: client.postalCode, city: client.city };
  const amounts = calculateInvoiceLines(parse(row.lines_json), settings.taxMode, settings.vatRate);
  // Belastingdienst: the simplified-invoice ceiling is EUR 100 INCLUDING VAT.
  // Above this ceiling, require the recipient's full details before numbering.
  const missingClientFields = ['name', 'address', 'postalCode', 'city'].filter(field => !String(client[field] || '').trim());
  if (amounts.totalCents > 10000 && missingClientFields.length) fail('Voor een factuur boven € 100 inclusief btw zijn de volledige naam, het adres, de postcode en de plaats van de klant nodig. Vul deze gegevens aan in de klantkaart en probeer opnieuw.', 409, 'CLIENT_INVOICE_DETAILS_MISSING', { clientId: client.id, missingFields: missingClientFields });
  const { scope, prefix } = sequenceParts(settings, issueDate), now = timestamp(), guard = guardStatements(env), clientGuard = guardStatements(env), appointmentGuard = guardStatements(env);
  try { await env.DB.batch([
    ...calendarGuard(env, settings),
    stmt(env, 'UPDATE clients SET updated_at=updated_at WHERE id=? AND updated_at=? AND name=? AND email=? AND phone=? AND address=? AND postal_code=? AND city=?', client.id, client.updatedAt, client.name, client.email, client.phone, client.address, client.postalCode, client.city), clientGuard.check, clientGuard.clear,
    ...(appointment ? [stmt(env, 'UPDATE appointments SET revision=revision WHERE id=? AND revision=?', appointment.id, appointment.revision), appointmentGuard.check, appointmentGuard.clear] : []),
    stmt(env, 'INSERT OR IGNORE INTO invoice_sequences(scope,next_number) VALUES(?,?)', scope, settings.invoiceNextNumber),
    stmt(env, 'UPDATE invoice_sequences SET next_number=next_number+1 WHERE scope=?', scope),
    stmt(env, "UPDATE invoices SET number=? || printf('%05d',(SELECT next_number-1 FROM invoice_sequences WHERE scope=?)),status='final',issue_date=?,due_date=?,subtotal_cents=?,tax_cents=?,total_cents=?,client_snapshot_json=?,practice_snapshot_json=?,tax_mode=?,vat_rate=?,lines_json=?,finalized_at=?,updated_at=?,revision=revision+1 WHERE id=? AND status='draft' AND revision=?", prefix, scope, issueDate, addDays(issueDate, settings.paymentTermDays), amounts.subtotalCents, amounts.taxCents, amounts.totalCents, JSON.stringify(clientSnapshot), JSON.stringify(settings.practice), settings.taxMode, settings.vatRate, JSON.stringify(amounts.lines), now, now, id, row.revision),
    guard.check, audit(env, user, 'invoice.finalize', id), guard.clear
  ]); } catch (error) {
    if (isConstraint(error)) { const current = await invoiceRow(env, id); if (current.status !== 'draft') return response({ invoice: mapInvoice(current) }); fail('Het concept of de factuurinstellingen zijn gewijzigd. Controleer en probeer opnieuw.', 409, 'INVOICE_CONFLICT'); }
    throw error;
  }
  return response({ invoice: (await getInvoiceDetail(env, id)).invoice });
}
async function recordPayment(env, id, input, user) {
  const row = await invoiceRow(env, id), invoice = mapInvoice(row);
  if (row.status !== 'final') fail('Alleen een definitieve, niet gecrediteerde factuur kan een betaling krijgen.', 409, 'INVOICE_NOT_PAYABLE');
  const raw = input.amountCents;
  if (!Number.isSafeInteger(raw) || raw === 0 || Math.abs(raw) > 1000000000) fail('Vul een geldig betaalbedrag in centen in.');
  const amount = row.credit_of ? -Math.abs(raw) : raw;
  if (!row.credit_of && amount < 0) fail('Gebruik een creditfactuur om een terugbetaling vast te leggen.');
  if (Math.abs(amount) > Math.abs(invoice.outstandingCents) || (!row.credit_of && invoice.outstandingCents <= 0) || (row.credit_of && invoice.outstandingCents >= 0)) fail('Het betaalbedrag is hoger dan het openstaande bedrag.', 409, 'PAYMENT_EXCEEDS_BALANCE');
  if (!['pin', 'cash', 'bank', 'online'].includes(input.method)) fail('Kies pin, contant, bank of online.');
  const date = input.date ? dateValue(input.date) : amsterdamParts().date;
  if (date > amsterdamParts().date) fail('Een betaling kan niet in de toekomst worden geregistreerd.');
  const payment = { id: uid(), invoiceId: id, amountCents: amount, method: input.method, date, reference: string(input.reference, 'Betaalreferentie', 250), createdAt: timestamp() };
  const guard = guardStatements(env);
  const balanceSql = row.credit_of
    ? `-(SELECT COALESCE(SUM(amount_cents),0) FROM invoice_payments WHERE invoice_id=i.credit_of)-(SELECT COALESCE(SUM(amount_cents),0) FROM invoice_payments WHERE invoice_id=i.id) <= ?`
    : `i.total_cents-(SELECT COALESCE(SUM(amount_cents),0) FROM invoice_payments WHERE invoice_id=i.id) >= ?`;
  try { await env.DB.batch([
    stmt(env, `INSERT INTO invoice_payments(id,invoice_id,amount_cents,method,date,reference,created_at) SELECT ?,i.id,?,?,?,?,? FROM invoices i WHERE i.id=? AND i.status='final' AND ${balanceSql}`, payment.id, amount, payment.method, date, payment.reference, payment.createdAt, id, amount),
    guard.check, audit(env, user, 'invoice.payment', id, { amountCents: amount, method: input.method }), guard.clear
  ]); } catch (error) { if (isConstraint(error)) fail('Het openstaande bedrag is inmiddels gewijzigd. Herlaad de factuur.', 409, 'PAYMENT_CONFLICT'); throw error; }
  return response({ invoice: (await getInvoiceDetail(env, id)).invoice, payment, item: payment }, 201);
}
async function creditInvoice(env, id, input, user) {
  const original = await invoiceRow(env, id);
  if (original.credit_of) fail('Een creditfactuur kan niet opnieuw worden gecrediteerd.');
  const existing = await one(env, `${INVOICE_SELECT} WHERE i.credit_of=?`, id);
  if (existing) return response({ invoice: mapInvoice(existing), existing: true });
  if (original.status !== 'final') fail('Alleen een definitieve factuur kan worden gecrediteerd.', 409, 'INVOICE_NOT_FINAL');
  const reason = string(input.reason, 'Reden voor de creditfactuur', 1000, true), settings = await settingsOf(env);
  const issueDate = amsterdamParts().date, { scope, prefix } = sequenceParts(settings, issueDate), creditId = uid(), now = timestamp();
  const lines = parse(original.lines_json, []).map(line => ({ ...line, unitPriceCents: -line.unitPriceCents, totalCents: -line.totalCents, subtotalCents: -line.subtotalCents, taxCents: -line.taxCents }));
  const guard = guardStatements(env);
  try { await env.DB.batch([
    stmt(env, 'INSERT OR IGNORE INTO invoice_sequences(scope,next_number) VALUES(?,?)', scope, settings.invoiceNextNumber),
    stmt(env, 'UPDATE invoice_sequences SET next_number=next_number+1 WHERE scope=?', scope),
    stmt(env, `INSERT INTO invoices(id,client_id,appointment_id,number,status,issue_date,due_date,subtotal_cents,tax_cents,total_cents,credit_of,notes,client_snapshot_json,practice_snapshot_json,tax_mode,vat_rate,lines_json,finalized_at,created_at,updated_at)
      SELECT ?,client_id,appointment_id,? || printf('%05d',(SELECT next_number-1 FROM invoice_sequences WHERE scope=?)),'final',?,?,-subtotal_cents,-tax_cents,-total_cents,id,?,client_snapshot_json,practice_snapshot_json,tax_mode,vat_rate,?,?,?,? FROM invoices WHERE id=? AND status='final' AND credit_of IS NULL`, creditId, prefix, scope, issueDate, issueDate, reason, JSON.stringify(lines), now, now, now, id),
    guard.check,
    stmt(env, "UPDATE invoices SET status='credited',updated_at=?,revision=revision+1 WHERE id=? AND status='final'", now, id),
    audit(env, user, 'invoice.credit', creditId, { originalId: id, reason }), guard.clear
  ]); } catch (error) {
    if (isConstraint(error)) { const repeated = await one(env, `${INVOICE_SELECT} WHERE i.credit_of=?`, id); if (repeated) return response({ invoice: mapInvoice(repeated), existing: true }); fail('De factuur is inmiddels gewijzigd.', 409, 'INVOICE_CONFLICT'); }
    throw error;
  }
  return response({ invoice: (await getInvoiceDetail(env, creditId)).invoice }, 201);
}

function requestedRange(url, fallbackFrom, fallbackTo, maxDays = 1096) {
  const from = dateValue(url.searchParams.get('from') || fallbackFrom, 'Begindatum');
  const to = dateValue(url.searchParams.get('to') || fallbackTo, 'Einddatum');
  if (to < from || (Date.parse(to) - Date.parse(from)) / DAY_MS > maxDays) fail(`Kies een geldige periode van maximaal ${maxDays} dagen.`);
  return { from, to };
}
async function overview(env, url) {
  const today = amsterdamParts().date, { from, to } = requestedRange(url, `${today.slice(0, 7)}-01`, today);
  const [settings, closures, appointmentsRaw, invoiceRows, paymentRows, clientRows, services, failures, waiting] = await Promise.all([
    settingsOf(env), closuresOf(env), rows(env, 'SELECT * FROM appointments WHERE date BETWEEN ? AND ?', from, to), rows(env, INVOICE_SELECT),
    rows(env, 'SELECT amount_cents FROM invoice_payments WHERE date BETWEEN ? AND ?', from, to), rows(env, 'SELECT created_at FROM clients'), servicesOf(env),
    rows(env, "SELECT id FROM outbox WHERE status='failed'"), rows(env, "SELECT id FROM waitlist WHERE status='waiting'")
  ]);
  const appointments = appointmentsRaw.map(mapAppointment), invoices = invoiceRows.map(mapInvoice);
  let availableMinutes = 0;
  for (let date = from; date <= to; date = addDays(date, 1)) availableMinutes += availableIntervals(settings, closures, date).reduce((sum, [s, e]) => sum + e - s, 0);
  const byService = new Map();
  for (const appointment of appointments.filter(a => ACTIVE.has(a.status))) {
    const item = byService.get(appointment.serviceId) || { name: appointment.serviceName, count: 0, totalCents: 0 };
    item.count++; item.totalCents += appointment.priceCents; byService.set(appointment.serviceId, item);
  }
  const attention = [];
  if (!settings.bookingEnabled) attention.push({ code: 'BOOKING_DISABLED', title: 'Online boeken staat uit', message: 'Controleer het werkrooster en neem bestaande afspraken over voordat online boeken wordt ingeschakeld.', severity: 'warning', href: '/beheer/instellingen' });
  if (settings.taxMode === 'unknown') attention.push({ code: 'TAX_NOT_CONFIGURED', title: 'Btw-instelling bevestigen', message: 'Facturen kunnen als concept worden voorbereid; definitief maken volgt na de juiste btw-instelling.', severity: 'warning', href: '/beheer/instellingen' });
  const review = services.filter(s => s.active && s.needsReview);
  if (review.length) attention.push({ code: 'SERVICE_REVIEW', title: 'Behandelgegevens controleren', message: review.map(s => s.name).join(', '), count: review.length, severity: 'warning', href: '/beheer/instellingen' });
  if (failures.length) attention.push({ code: 'MAIL_FAILED', title: 'E-mails niet verzonden', message: 'Controleer de verzendstatus en probeer de betreffende berichten opnieuw.', count: failures.length, severity: 'warning', href: '/beheer/instellingen' });
  const closureConflicts = appointments.filter(a => a.date >= today && closures.some(c => overlapWithClosure(a, c)));
  if (closureConflicts.length) attention.push({ code: 'CLOSURE_CONFLICT', title: 'Afspraken tijdens vrije momenten', message: 'Deze bestaande afspraken zijn behouden. Verplaats of annuleer ze bewust indien nodig.', count: closureConflicts.length, severity: 'warning', href: '/beheer/agenda' });
  if (waiting.length) attention.push({ code: 'WAITLIST', title: 'Klanten op de wachtlijst', message: 'Controleer wie u een vrijgekomen plek kunt aanbieden.', count: waiting.length, severity: 'info', href: '/beheer/klanten' });
  const receivableCents = invoices.reduce((sum, i) => sum + Math.max(0, i.outstandingCents), 0), refundDueCents = -invoices.reduce((sum, i) => sum + Math.min(0, i.outstandingCents), 0);
  return response({ from, to,
    invoicedCents: invoices.filter(i => i.status !== 'draft' && i.issueDate >= from && i.issueDate <= to).reduce((sum, i) => sum + i.totalCents, 0),
    receivedCents: paymentRows.reduce((sum, p) => sum + p.amount_cents, 0), outstandingCents: receivableCents - refundDueCents, receivableCents, refundDueCents,
    expectedCents: appointments.filter(a => ['scheduled', 'arrived'].includes(a.status)).reduce((sum, a) => sum + a.priceCents, 0),
    appointmentCount: appointments.filter(a => a.status !== 'cancelled').length, completedCount: appointments.filter(a => a.status === 'completed').length,
    cancelledCount: appointments.filter(a => a.status === 'cancelled').length, noShowCount: appointments.filter(a => a.status === 'no_show').length,
    newClientCount: clientRows.filter(c => amsterdamParts(new Date(c.created_at)).date >= from && amsterdamParts(new Date(c.created_at)).date <= to).length,
    availableMinutes, bookedMinutes: appointments.filter(a => ACTIVE.has(a.status)).reduce((sum, a) => sum + a.durationMinutes + a.bufferMinutes, 0), byService: [...byService.values()], attention
  });
}
export function csvCell(value) {
  let text = value == null ? '' : String(value);
  if (typeof value === 'string' && /^[\s]*[=+@-]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}
function csvResponse(headers, records, name) {
  const csv = '\ufeff' + [headers, ...records].map(row => row.map(csvCell).join(';')).join('\r\n') + '\r\n';
  return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="joanne-${name}-${amsterdamParts().date}.csv"`, 'Cache-Control': 'no-store' } });
}
async function exportData(env, url) {
  const type = url.searchParams.get('type'), from = url.searchParams.get('from'), to = url.searchParams.get('to');
  if (from) dateValue(from); if (to) dateValue(to);
  if (from && to && to < from) fail('Ongeldige exportperiode.');
  if (type === 'clients') {
    const clients = (await rows(env, 'SELECT * FROM clients ORDER BY name')).map(mapClient);
    return csvResponse(['id', 'naam', 'email', 'telefoon', 'adres', 'postcode', 'plaats', 'gearchiveerd', 'aangemaakt'], clients.map(c => [c.id, c.name, c.email, c.phone, c.address, c.postalCode, c.city, c.archived ? 'ja' : 'nee', c.createdAt]), 'klanten');
  }
  if (type === 'appointments') {
    const appointments = (await rows(env, 'SELECT * FROM appointments WHERE date>=? AND date<=? ORDER BY date,start_minute', from || '2000-01-01', to || '2100-12-31')).map(mapAppointment);
    return csvResponse(['id', 'datum', 'begin', 'eind', 'klant', 'email', 'telefoon', 'behandeling', 'duur_minuten', 'buffer_minuten', 'prijs_eur', 'status', 'bron'], appointments.map(a => [a.id, a.date, a.startTime, a.endTime, a.clientName, a.clientEmail, a.clientPhone, a.serviceName, a.durationMinutes, a.bufferMinutes, (a.priceCents / 100).toFixed(2).replace('.', ','), a.status, a.source]), 'afspraken');
  }
  if (type === 'invoices') {
    const invoices = (await rows(env, `${INVOICE_SELECT} WHERE COALESCE(i.issue_date,substr(i.created_at,1,10))>=? AND COALESCE(i.issue_date,substr(i.created_at,1,10))<=? ORDER BY i.created_at`, from || '2000-01-01', to || '2100-12-31')).map(mapInvoice);
    const money = n => (n / 100).toFixed(2).replace('.', ',');
    return csvResponse(['id', 'nummer', 'datum', 'vervaldatum', 'klant', 'status', 'btw_regime', 'excl_btw_eur', 'btw_eur', 'incl_btw_eur', 'betaald_eur', 'openstaand_eur', 'credit_van'], invoices.map(i => [i.id, i.number, i.issueDate, i.dueDate, i.clientName, i.status, i.taxMode, money(i.subtotalCents), money(i.taxCents), money(i.totalCents), money(i.paidCents), money(i.outstandingCents), i.creditOf]), 'facturen');
  }
  fail('Kies klanten, afspraken of facturen voor de export.');
}
function importRows(input) { if (!Array.isArray(input.rows) || input.rows.length < 1 || input.rows.length > MAX_ROWS) fail(`Importeer één tot ${MAX_ROWS} regels per keer.`); return input.rows; }
async function importClients(env, input, user) {
  const source = importRows(input), existing = (await rows(env, 'SELECT * FROM clients')).map(mapClient), keys = new Set(existing.map(clientKey)), clients = [], duplicates = [], errors = [];
  source.forEach((value, index) => {
    try { const client = validateClient(value); const key = clientKey(client); if (keys.has(key)) duplicates.push({ row: index + 2, name: client.name, reason: 'Dezelfde naam, e-mail en telefoon bestaan al; niet opnieuw toegevoegd.' }); else { keys.add(key); clients.push(client); } }
    catch (error) { errors.push({ row: index + 2, error: error.message }); }
  });
  if (errors.length) fail('De import bevat ongeldige regels. Er is niets geïmporteerd.', 400, 'IMPORT_VALIDATION', { errors, duplicates });
  if (clients.length) await env.DB.batch([...clients.map(c => clientInsert(env, c)), audit(env, user, 'clients.import', null, { imported: clients.length, duplicates: duplicates.length })]);
  return response({ imported: clients.length, duplicates, items: clients }, 201);
}
async function importAppointments(env, input, user) {
  const source = importRows(input), settings = await settingsOf(env);
  const allClients = (await rows(env, 'SELECT * FROM clients')).map(mapClient), services = await servicesOf(env), existing = (await rows(env, 'SELECT * FROM appointments')).map(mapAppointment);
  const newClients = [], appointments = [], duplicates = [], errors = [], warnings = [];
  const closures = await closuresOf(env);
  for (const [index, value] of source.entries()) {
    try {
      const person = validateClient({ name: value.clientName, email: value.email, phone: value.phone });
      const candidates = [...allClients, ...newClients].filter(c => clientKey(c) === clientKey(person));
      if (candidates.length > 1) fail('Meerdere klanten hebben exact dezelfde contactgegevens; los dit eerst op in klantenbeheer.');
      const client = candidates[0] || person;
      if (client.archived) fail('Deze klant is gearchiveerd. Activeer de klant eerst.');
      const service = services.find(s => s.id === value.serviceId);
      if (!service) fail('De opgegeven behandeling bestaat niet.');
      const durationMinutes = integer(value.durationMinutes, 'Bestaande behandelduur', 5, 600), priceCents = integer(value.priceCents, 'Bestaande afspraakprijs', 0, 10000000);
      const a = makeAppointment(client, service, { date: value.date, startTime: value.startTime, durationMinutes, bufferMinutes: value.bufferMinutes ?? 0, priceCents, notes: value.notes || '' }, 'import');
      if (localInstant(a.date, a.startTime) == null) fail('Dit tijdstip bestaat niet door de zomertijdwisseling.');
      const compare = [...existing, ...appointments];
      const duplicate = compare.find(item => item.clientId === a.clientId && item.serviceId === a.serviceId && item.date === a.date && item.startTime === a.startTime && item.durationMinutes === a.durationMinutes && item.priceCents === a.priceCents && item.status !== 'cancelled');
      if (duplicate) { duplicates.push({ row: index + 2, appointmentId: duplicate.id, reason: 'Deze afspraak bestaat al; niet opnieuw toegevoegd.' }); continue; }
      const start = timeToMinute(a.startTime), end = timeToMinute(a.endTime, true) + a.bufferMinutes;
      if (compare.some(item => item.date === a.date && ACTIVE.has(item.status) && timeToMinute(item.startTime) < end && timeToMinute(item.endTime, true) + item.bufferMinutes > start)) fail('Deze afspraak overlapt een bestaande afspraak of een andere importregel.');
      if (!availableIntervals(settings, closures, a.date).some(([s, e]) => start >= s && end <= e)) warnings.push({ row: index + 2, message: 'Bestaande afspraak valt buiten het huidige werkrooster of binnen een blokkade; bewaard als bestaande afspraak.' });
      if (!candidates.length) newClients.push(client);
      appointments.push(a);
    } catch (error) { errors.push({ row: index + 2, error: error.message }); }
  }
  if (errors.length) fail('De import bevat ongeldige of overlappende regels. Er is niets geïmporteerd.', 400, 'IMPORT_VALIDATION', { errors, duplicates, warnings });
  if (appointments.length) {
    try { await env.DB.batch([...newClients.map(c => clientInsert(env, c)), ...appointments.flatMap(a => [appointmentInsert(env, a), occupancyInsert(env, a)]), audit(env, user, 'appointments.import', null, { imported: appointments.length, duplicates: duplicates.length, warnings: warnings.length })]); }
    catch (error) { if (isConstraint(error)) fail('Tijdens de import is de agenda gewijzigd. Er is niets geïmporteerd; controleer de bezetting.', 409, 'IMPORT_CONFLICT'); throw error; }
  }
  return response({ imported: appointments.length, clientsCreated: newClients.length, duplicates, warnings, items: appointments }, 201);
}
async function businessBackup(env) {
  const names = ['practice_settings', 'services', 'clients', 'appointments', 'closures', 'invoices', 'invoice_appointment_bases', 'invoice_payments', 'invoice_sequences', 'waitlist', 'outbox', 'audit_events'];
  const tables = Object.fromEntries(await Promise.all(names.map(async name => {
    const records = await rows(env, `SELECT * FROM ${name}`);
    if (name === 'outbox') for (const row of records) { const payload = parse(row.payload_json, {}); delete payload.manageToken; delete payload.resetToken; row.payload_json = JSON.stringify(payload); }
    return [name, records];
  })));
  return new Response(JSON.stringify({ schemaVersion: 1, exportedAt: timestamp(), timezone: TZ, note: 'Business-export; authenticatie en actieve geheime afspraaklinks worden niet geëxporteerd. De bezetting kan uit afspraken worden herbouwd.', tables }, null, 2), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': `attachment; filename="joanne-backup-${amsterdamParts().date}.json"`, 'Cache-Control': 'no-store' } });
}

/** Returns null for auth, PDF, transport and unknown routes owned by the Worker. */
export async function handleDomain(request, env, user) {
  const url = new URL(request.url), path = url.pathname.replace(/\/$/, ''), method = request.method.toUpperCase();
  if (!path.startsWith('/api/public/') && !path.startsWith('/api/admin/')) return null;
  if (/^\/api\/admin\/invoices\/[^/]+\/(pdf|send)$/.test(path) || /^\/api\/admin\/outbox\/[^/]+\/retry$/.test(path)) return null;
  try {
    if (path.startsWith('/api/admin/') && !user) fail('Meld u eerst aan.', 401, 'UNAUTHENTICATED');
    await ensureSeed(env);
    if (path === '/api/public/config' && method === 'GET') {
      const settings = await settingsOf(env), services = (await servicesOf(env)).filter(s => s.active).map(({ id, name, description, durationMinutes, bufferMinutes, priceCents, active, onlineBookable, firstVisit, needsReview, sortOrder }) => ({ id, name, description, durationMinutes, bufferMinutes, priceCents, active, onlineBookable: onlineBookable && !needsReview, firstVisit, needsReview, sortOrder }));
      const { name, address, postalCode, city, phone, email } = settings.practice;
      return response({ practice: { name, address, postalCode, city, phone, email }, services, bookingEnabled: settings.bookingEnabled && settings.scheduleConfirmed && settings.existingAgendaConfirmed && services.some(s => s.onlineBookable), bookingStartDate: settings.bookingStartDate, bookingNotice: settings.bookingNotice, cancelHours: settings.cancelHours, advanceDays: settings.advanceDays });
    }
    if (path === '/api/public/availability' && method === 'GET') {
      const settings = await settingsOf(env), service = await serviceOf(env, url.searchParams.get('serviceId'));
      requireBookable(settings, service);
      const from = dateValue(url.searchParams.get('from') || amsterdamParts().date), count = integer(Number(url.searchParams.get('days') || 14), 'Aantal dagen', 1, 31);
      const closures = await closuresOf(env), appointments = (await rows(env, 'SELECT * FROM appointments WHERE date BETWEEN ? AND ?', from, addDays(from, count - 1))).map(mapAppointment);
      return response({ days: Array.from({ length: count }, (_, n) => { const date = addDays(from, n); return { date, slots: calculateSlots({ settings, service, closures, appointments, date }) }; }) });
    }
    if (path === '/api/public/bookings' && method === 'POST') return await createBooking(env, await body(request));
    if (path === '/api/public/appointment' && method === 'GET') {
      const appointment = await tokenAppointment(env, url.searchParams.get('token')), settings = await settingsOf(env);
      const currentService = await serviceOf(env, appointment.serviceId);
      return response({ appointment: publicAppointment(appointment), service: { id: appointment.serviceId, name: appointment.serviceName, durationMinutes: appointment.durationMinutes, priceCents: appointment.priceCents, description: currentService.description }, canChange: mayChange(appointment, settings), cancelHours: settings.cancelHours });
    }
    if (path === '/api/public/appointment' && method === 'PATCH') return await publicAppointmentChange(env, await body(request));
    if (path === '/api/public/waitlist' && method === 'POST') {
      const input = await body(request);
      if (input.consent !== true) fail('Geef toestemming om over uw afspraakverzoek te worden benaderd.');
      if (input.website) fail('De aanvraag kon niet worden verwerkt.');
      const name = string(input.name, 'Naam', 150, true), email = emailValue(input.email, true), phone = string(input.phone, 'Telefoonnummer', 40, true);
      const service = await serviceOf(env, input.serviceId);
      if (!service.active) fail('Deze behandeling is niet beschikbaar.');
      if (!Array.isArray(input.preferredDays) || !input.preferredDays.length || input.preferredDays.length > 7) fail('Kies minimaal één geldige voorkeursdag.');
      const days = [...new Set(input.preferredDays.map(d => integer(d, 'Weekdag', 0, 6)))].sort();
      const daysJSON = JSON.stringify(days), now = timestamp();
      // Deduplicate retries atomically, but never overwrite an unverified person's
      // earlier request. Changed contact details or preferences are a new request.
      await stmt(env, `INSERT INTO waitlist(id,name,email,phone,service_id,preferred_days_json,consent_at,created_at,updated_at)
        SELECT ?,?,?,?,?,?,?,?,? WHERE NOT EXISTS (
          SELECT 1 FROM waitlist WHERE lower(email)=? AND lower(name)=? AND service_id=?
          AND phone=? AND preferred_days_json=? AND status='waiting'
        )`, uid(), name, email, phone, service.id, daysJSON, now, now, now, email, name.toLowerCase(), service.id, phone, daysJSON).run();
      return response({ ok: true, message: 'Uw verzoek is ontvangen. De praktijk neemt contact op wanneer een passende plek beschikbaar komt.' }, 201);
    }
    if (path === '/api/admin/settings' && method === 'GET') return response(await settingsOf(env));
    if (path === '/api/admin/settings' && method === 'PUT') {
      const input = await body(request), old = await settingsOf(env), settings = validateSettings(input, old);
      if (input.version != null && input.version !== old.version) fail('De instellingen zijn inmiddels gewijzigd. Herlaad deze pagina.', 409, 'SETTINGS_CONFLICT');
      if (settings.bookingEnabled && !(await servicesOf(env)).some(s => s.active && s.onlineBookable && !s.needsReview)) fail('Geef eerst minimaal één behandeling vrij voor online boeken.', 409, 'BOOKING_NOT_READY');
      const scope = `${settings.invoicePrefix}:${amsterdamParts().date.slice(0, 4)}`, sequence = await one(env, 'SELECT next_number FROM invoice_sequences WHERE scope=?', scope);
      if (sequence && settings.invoiceNextNumber < sequence.next_number) fail('Het volgende factuurnummer mag niet worden teruggezet naar een al gebruikt nummer.', 409, 'INVOICE_NUMBER_USED');
      const closures = await closuresOf(env), future = (await rows(env, "SELECT * FROM appointments WHERE date>=? AND status IN ('scheduled','arrived')", amsterdamParts().date)).map(mapAppointment);
      const conflicts = future.filter(a => !availableIntervals(settings, closures, a.date).some(([s, e]) => timeToMinute(a.startTime) >= s && timeToMinute(a.endTime, true) + a.bufferMinutes <= e));
      const guard = guardStatements(env);
      try { await env.DB.batch([
        stmt(env, 'UPDATE practice_settings SET data_json=?,revision=revision+1,updated_at=? WHERE id=1 AND revision=?', JSON.stringify(settings), timestamp(), old.version), guard.check,
        stmt(env, 'INSERT INTO invoice_sequences(scope,next_number) VALUES(?,?) ON CONFLICT(scope) DO UPDATE SET next_number=MAX(next_number,excluded.next_number)', scope, settings.invoiceNextNumber),
        audit(env, user, 'settings.update', 'practice', { bookingEnabled: settings.bookingEnabled, conflicts: conflicts.length }), guard.clear
      ]); } catch (error) { if (isConstraint(error)) fail('De instellingen zijn inmiddels gewijzigd. Herlaad deze pagina.', 409, 'SETTINGS_CONFLICT'); throw error; }
      const currentFuture = (await rows(env, "SELECT * FROM appointments WHERE date>=? AND status IN ('scheduled','arrived')", amsterdamParts().date)).map(mapAppointment);
      const finalConflicts = currentFuture.filter(a => !availableIntervals(settings, closures, a.date).some(([s, e]) => timeToMinute(a.startTime) >= s && timeToMinute(a.endTime, true) + a.bufferMinutes <= e));
      return response({ ...settings, version: old.version + 1, conflicts: finalConflicts });
    }
    if (path === '/api/admin/services' && method === 'GET') return response({ items: await servicesOf(env) });
    if (path === '/api/admin/services' && method === 'POST') {
      const service = validateService(await body(request)), now = timestamp();
      await env.DB.batch([stmt(env, 'INSERT INTO services(id,data_json,created_at,updated_at) VALUES(?,?,?,?)', service.id, JSON.stringify(service), now, now), stmt(env, 'UPDATE practice_settings SET revision=revision+1 WHERE id=1'), audit(env, user, 'service.create', service.id)]);
      return response({ item: service }, 201);
    }
    let match = path.match(/^\/api\/admin\/services\/([^/]+)$/);
    if (match && method === 'PATCH') {
      const service = validateService(await body(request), await serviceOf(env, match[1])), settings = await settingsOf(env);
      const all = (await servicesOf(env)).map(s => s.id === service.id ? service : s);
      if (settings.bookingEnabled && !all.some(s => s.active && s.onlineBookable && !s.needsReview)) fail('Schakel eerst online boeken uit voordat u de laatste online behandeling uitschakelt.', 409, 'NO_ONLINE_SERVICE');
      await env.DB.batch([stmt(env, 'UPDATE services SET data_json=?,updated_at=? WHERE id=?', JSON.stringify(service), timestamp(), service.id), stmt(env, 'UPDATE practice_settings SET revision=revision+1 WHERE id=1'), audit(env, user, 'service.update', service.id)]);
      return response({ item: service });
    }
    if (path === '/api/admin/clients' && method === 'GET') return response({ items: (await rows(env, 'SELECT * FROM clients ORDER BY name COLLATE NOCASE')).map(mapClient) });
    if (path === '/api/admin/clients' && method === 'POST') {
      const client = validateClient(await body(request));
      const possibleDuplicates = (await rows(env, 'SELECT * FROM clients WHERE lower(name)=? OR (email!=\'\' AND lower(email)=?)', client.name.toLowerCase(), client.email)).map(mapClient).map(c => ({ id: c.id, name: c.name }));
      await env.DB.batch([clientInsert(env, client), audit(env, user, 'client.create', client.id)]);
      return response({ item: client, client, possibleDuplicates }, 201);
    }
    match = path.match(/^\/api\/admin\/clients\/([^/]+)$/);
    if (match && method === 'GET') {
      const client = await clientOf(env, match[1]), appointments = (await rows(env, 'SELECT * FROM appointments WHERE client_id=? ORDER BY date DESC,start_minute', client.id)).map(mapAppointment), invoices = (await rows(env, `${INVOICE_SELECT} WHERE i.client_id=? ORDER BY i.created_at DESC`, client.id)).map(mapInvoice);
      return response({ client, appointments, invoices });
    }
    if (match && method === 'PATCH') {
      return await updateClient(env, match[1], await body(request), user);
    }
    if (path === '/api/admin/appointments' && method === 'GET') {
      const today = amsterdamParts().date, { from, to } = requestedRange(url, addDays(today, -31), addDays(today, 365));
      return response({ items: (await rows(env, 'SELECT * FROM appointments WHERE date BETWEEN ? AND ? ORDER BY date,start_minute', from, to)).map(mapAppointment) });
    }
    if (path === '/api/admin/appointments' && method === 'POST') return await createAdminAppointment(env, await body(request), user);
    match = path.match(/^\/api\/admin\/appointments\/([^/]+)$/);
    if (match && method === 'PATCH') { const appointment = await updateAppointment(env, match[1], await body(request), user); return response({ appointment, item: appointment }); }
    if (path === '/api/admin/closures' && method === 'GET') return response({ items: await closuresOf(env) });
    if (path === '/api/admin/closures' && method === 'POST') {
      const closure = validateClosure(await body(request)), appointments = (await rows(env, 'SELECT * FROM appointments WHERE date>=? AND date<=?', closure.dateFrom, closure.dateTo || '2100-12-31')).map(mapAppointment);
      const conflicts = appointments.filter(a => overlapWithClosure(a, closure));
      await env.DB.batch([stmt(env, 'INSERT INTO closures(id,kind,date_from,date_to,start_minute,end_minute,repeat_rule,weekday,label,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)', closure.id, closure.kind, closure.dateFrom, closure.dateTo, closure.startTime == null ? null : timeToMinute(closure.startTime), closure.endTime == null ? null : timeToMinute(closure.endTime, true), closure.repeat, closure.weekday, closure.label, closure.createdAt), stmt(env, 'UPDATE practice_settings SET revision=revision+1 WHERE id=1'), audit(env, user, 'closure.create', closure.id, { conflicts: conflicts.map(a => a.id) })]);
      const overlappingClosures = closure.kind === 'extra' ? (await closuresOf(env)).filter(c => c.kind === 'closed' && (c.dateTo == null || c.dateTo >= closure.dateFrom) && (closure.dateTo == null || c.dateFrom <= closure.dateTo)) : [];
      const finalConflicts = (await rows(env, 'SELECT * FROM appointments WHERE date>=? AND date<=?', closure.dateFrom, closure.dateTo || '2100-12-31')).map(mapAppointment).filter(a => overlapWithClosure(a, closure));
      return response({ item: closure, conflicts: finalConflicts, warnings: overlappingClosures.length ? ['Extra open heft bestaande vrije/blokkeermomenten niet op. Controleer overlappende blokkades.'] : [] }, 201);
    }
    match = path.match(/^\/api\/admin\/closures\/([^/]+)$/);
    if (match && method === 'DELETE') {
      const closure = await one(env, 'SELECT id FROM closures WHERE id=?', match[1]);
      if (!closure) fail('Dit vrije moment bestaat niet.', 404, 'NOT_FOUND');
      await env.DB.batch([stmt(env, 'DELETE FROM closures WHERE id=?', match[1]), stmt(env, 'UPDATE practice_settings SET revision=revision+1 WHERE id=1'), audit(env, user, 'closure.delete', match[1])]);
      return response({ ok: true });
    }
    if (path === '/api/admin/invoices' && method === 'GET') return response({ items: (await rows(env, `${INVOICE_SELECT} ORDER BY i.created_at DESC`)).map(mapInvoice) });
    if (path === '/api/admin/invoices' && method === 'POST') return await createInvoice(env, await body(request), user);
    match = path.match(/^\/api\/admin\/invoices\/([^/]+)$/);
    if (match && method === 'GET') return response(await getInvoiceDetail(env, match[1]));
    if (match && method === 'PATCH') return await updateDraft(env, match[1], await body(request), user);
    if (match && method === 'DELETE') {
      const row = await invoiceRow(env, match[1]);
      if (row.status !== 'draft') fail('Alleen een conceptfactuur mag worden verwijderd.', 409, 'INVOICE_IMMUTABLE');
      const guard = guardStatements(env);
      await env.DB.batch([stmt(env, "DELETE FROM invoices WHERE id=? AND status='draft' AND revision=?", row.id, row.revision), guard.check, audit(env, user, 'invoice.delete_draft', row.id), guard.clear]);
      return response({ ok: true });
    }
    match = path.match(/^\/api\/admin\/invoices\/([^/]+)\/(finalize|payments|credit)$/);
    if (match && method === 'POST') {
      if (match[2] === 'finalize') return await finalizeInvoice(env, match[1], user);
      if (match[2] === 'payments') return await recordPayment(env, match[1], await body(request), user);
      return await creditInvoice(env, match[1], await body(request), user);
    }
    if (path === '/api/admin/overview' && method === 'GET') return await overview(env, url);
    if (path === '/api/admin/export' && method === 'GET') return await exportData(env, url);
    if (path === '/api/admin/backup' && method === 'GET') return await businessBackup(env);
    if (path === '/api/admin/import/clients' && method === 'POST') return await importClients(env, await body(request), user);
    if (path === '/api/admin/import/appointments' && method === 'POST') return await importAppointments(env, await body(request), user);
    if (path === '/api/admin/outbox' && method === 'GET') return response({ items: (await rows(env, 'SELECT id,kind,to_email,status,attempts,error,created_at,sent_at,next_attempt_at FROM outbox ORDER BY created_at DESC LIMIT 500')).map(r => ({ ...r, toEmail: r.to_email, createdAt: r.created_at, sentAt: r.sent_at, nextAttemptAt: r.next_attempt_at })) });
    if (path === '/api/admin/waitlist' && method === 'GET') return response({ items: (await rows(env, 'SELECT w.*,s.data_json AS service_json FROM waitlist w LEFT JOIN services s ON s.id=w.service_id ORDER BY w.created_at DESC')).map(r => ({ id: r.id, name: r.name, email: r.email, phone: r.phone, serviceId: r.service_id, serviceName: parse(r.service_json)?.name || '', preferredDays: parse(r.preferred_days_json, []), consentAt: r.consent_at, status: r.status, notes: r.notes, createdAt: r.created_at, updatedAt: r.updated_at })) });
    match = path.match(/^\/api\/admin\/waitlist\/([^/]+)$/);
    if (match && method === 'PATCH') {
      const input = await body(request), old = await one(env, 'SELECT * FROM waitlist WHERE id=?', match[1]);
      if (!old) fail('Wachtlijstverzoek niet gevonden.', 404, 'NOT_FOUND');
      const status = input.status || old.status;
      if (!['waiting', 'contacted', 'booked', 'cancelled'].includes(status)) fail('Ongeldige wachtlijststatus.');
      await env.DB.batch([stmt(env, 'UPDATE waitlist SET status=?,notes=?,updated_at=? WHERE id=?', status, string(input.notes ?? old.notes, 'Notities', 2000), timestamp(), old.id), audit(env, user, 'waitlist.update', old.id)]);
      return response({ ok: true });
    }
    return null;
  } catch (error) {
    if (error instanceof DomainError) return response({ error: error.message, code: error.code, ...(error.details ? { details: error.details, ...error.details } : {}) }, error.status);
    if (isConstraint(error)) return response({ error: 'De gegevens zijn inmiddels gewijzigd of conflicteren met een bestaand record. Herlaad en probeer opnieuw.', code: 'CONFLICT' }, 409);
    console.error('Practice domain operation failed', { path, method, name: error?.name, message: error?.message });
    return response({ error: 'De gegevens konden niet worden verwerkt. Probeer opnieuw of neem contact op met de praktijk.', code: 'DATABASE_ERROR' }, 500);
  }
}





