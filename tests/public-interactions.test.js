/** Real React effects and DOM events; every HTTP request is a local stub. */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import { parseHTML } from 'linkedom';
import { PUBLIC_PRACTICE, SITE_ORIGIN } from '../src/seo.js';
import { today } from '../src/api.js';

const require = createRequire(import.meta.url);
const service = { id: 'test-intake', name: 'Test intake', description: 'Testbehandeling', durationMinutes: 45, priceCents: 4000, firstVisit: true, active: true, onlineBookable: true, needsReview: false };
const baseConfig = { practice: PUBLIC_PRACTICE, services: [service], bookingEnabled: true, bookingNotice: 'Neem telefonisch contact op voor een afspraak.', cancelHours: 24, advanceDays: 90 };
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
function nextDay(date) {
  return dayOffset(date, 1);
}
function dayOffset(date, days) {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}
function availableEveryDay(request) {
  const from = request.url.searchParams.get('from'), days = Number(request.url.searchParams.get('days'));
  return json({ days: Array.from({ length: days }, (_, offset) => ({ date: dayOffset(from, offset), slots: [{ time: '10:00', endTime: '10:45' }, { time: '11:00', endTime: '11:45' }] })) });
}
function appointment(label) {
  return { appointment: { id: `appointment-${label}`, serviceId: service.id, serviceName: `Afspraak ${label}`, date: '2027-01-15', startTime: '10:00', endTime: '10:45', durationMinutes: 45, priceCents: 4000, status: 'scheduled' }, service, canChange: true };
}

let temporaryDirectory, bundleFile;
before(async () => {
  temporaryDirectory = await mkdtemp(join(tmpdir(), 'joanne-public-interactions-'));
  bundleFile = join(temporaryDirectory, 'public-interactions.cjs');
  await build({
    stdin: {
      contents: `import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import PublicApp from './PublicApp.jsx';
export { act, createRoot };
export const element = () => React.createElement(PublicApp);`,
      resolveDir: fileURLToPath(new URL('../src/', import.meta.url)),
      sourcefile: 'public-interactions-entry.js',
    },
    outfile: bundleFile, bundle: true, platform: 'node', format: 'cjs',
    target: 'node24', loader: { '.css': 'empty' },
    // Keep React in its native Node modules: act() can then use Node's
    // task queue and does not leave browser-fallback MessagePorts open.
    plugins: [{ name: 'native-react-runtime', setup(builder) {
      builder.onResolve({ filter: /^(react|react-dom)(\/.*)?$/ }, args => ({ path: require.resolve(args.path), external: true }));
      // Optional regression proof against an earlier source file, without
      // replacing the working checkout or making any live requests.
      if (process.env.JOANNE_PUBLIC_APP_BASELINE) builder.onLoad({ filter: /[/\\]PublicApp\.jsx$/ }, async () => ({
        contents: await readFile(process.env.JOANNE_PUBLIC_APP_BASELINE, 'utf8'), loader: 'jsx',
        resolveDir: fileURLToPath(new URL('../src/', import.meta.url)),
      }));
    } }],
    define: { 'process.env.NODE_ENV': '"development"' }, logLevel: 'silent',
  });
});
after(async () => {
  if (bundleFile) delete require.cache[bundleFile];
  if (temporaryDirectory) await rm(temporaryDirectory, { recursive: true, force: true });
});

async function mount(t, options = {}) {
  const names = ['window', 'document', 'location', 'history', 'navigator', 'HTMLElement', 'Node', 'Event', 'CustomEvent', 'fetch', 'scrollTo', 'IS_REACT_ACT_ENVIRONMENT'];
  const originals = new Map(names.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
  const window = parseHTML('<!doctype html><html><head></head><body><div id="root"></div></body></html>');
  const { document, HTMLElement, Node, Event, CustomEvent } = window;
  let location = new URL(options.path || '/afspraak/', SITE_ORIGIN);
  const history = {
    state: null,
    pushState(state, _title, destination) { this.state = state; location = new URL(destination, location); },
    replaceState(state, _title, destination) { this.state = state; location = new URL(destination, location); },
  };
  Object.defineProperty(document, 'visibilityState', { configurable: true, writable: true, value: 'visible' });
  document.oninput = null;
  const fixture = {
    window, document, config: structuredClone(options.config || baseConfig), configResponses: [...(options.configResponses || [])], requests: [],
    onAppointment: options.onAppointment, onMutation: options.onMutation, onBooking: options.onBooking, onWaitlist: options.onWaitlist, onAvailability: options.onAvailability,
    requestsFor(path, method = 'GET') { return this.requests.filter(request => request.url.pathname === path && request.method === method); },
    text() { return document.querySelector('main')?.textContent || ''; },
  };
  const fetch = (path, init = {}) => {
    const request = { url: new URL(path, location), method: init.method || 'GET', signal: init.signal, body: init.body ? JSON.parse(init.body) : null };
    fixture.requests.push(request);
    try {
      if (request.url.pathname === '/api/public/config') return Promise.resolve(fixture.configResponses.length ? fixture.configResponses.shift() : json(fixture.config));
      if (request.url.pathname === '/api/public/availability') {
        if (fixture.onAvailability) return Promise.resolve(fixture.onAvailability(request));
        return Promise.resolve(json({ days: [{ date: nextDay(request.url.searchParams.get('from')), slots: [{ time: '10:00', endTime: '10:45' }, { time: '11:00', endTime: '11:45' }] }] }));
      }
      if (request.url.pathname === '/api/public/appointment' && request.method === 'GET') return Promise.resolve(fixture.onAppointment?.(request) || json({ error: 'Deze afspraak is niet gevonden.' }, 404));
      if (request.url.pathname === '/api/public/appointment' && request.method === 'PATCH' && fixture.onMutation) return Promise.resolve(fixture.onMutation(request));
      if (request.url.pathname === '/api/public/bookings' && request.method === 'POST' && fixture.onBooking) return Promise.resolve(fixture.onBooking(request));
      if (request.url.pathname === '/api/public/waitlist' && request.method === 'POST' && fixture.onWaitlist) return Promise.resolve(fixture.onWaitlist(request));
      throw new Error(`Unexpected request in isolated UI test: ${request.method} ${request.url.pathname}`);
    } catch (error) { return Promise.reject(error); }
  };
  const globals = { window, document, history, navigator: { userAgent: 'Node React regression test' }, HTMLElement, Node, Event, CustomEvent, fetch, scrollTo() {}, IS_REACT_ACT_ENVIRONMENT: true };
  for (const [name, value] of Object.entries(globals)) Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
  Object.defineProperty(globalThis, 'location', { configurable: true, get: () => location, set: value => { location = new URL(value, location); } });
  // React DOM is loaded after the first DOM exists, so its native event
  // detection runs in the same environment as these interaction tests.
  const renderer = require(bundleFile);
  const root = renderer.createRoot(document.getElementById('root'));
  let mounted = true;
  fixture.act = async action => { await renderer.act(async () => { await action?.(); }); };
  fixture.unmount = async () => { if (mounted) { mounted = false; await fixture.act(() => root.unmount()); } };
  t.after(async () => {
    await fixture.unmount();
    for (const [name, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    }
  });
  fixture.click = async node => {
    assert.ok(node, 'the intended control exists');
    await fixture.act(() => {
      const event = new Event('click', { bubbles: true, cancelable: true });
      Object.defineProperty(event, 'button', { value: 0 });
      node.dispatchEvent(event);
    });
  };
  fixture.button = text => [...document.querySelectorAll('button')].find(button => button.textContent.trim().includes(text));
  fixture.input = async (selector, value) => {
    const input = document.querySelector(selector);
    assert.ok(input, selector);
    await fixture.act(() => {
      // Real HTML inputs default to type=text; LinkeDOM leaves it empty.
      if (!input.type) input.type = 'text';
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
      if (setter) setter.call(input, value); else input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  };
  fixture.submit = async selector => {
    const form = document.querySelector(selector);
    assert.ok(form, selector);
    await fixture.act(() => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
  };
  fixture.focus = async () => { await fixture.act(() => window.dispatchEvent(new Event('focus'))); };
  fixture.visible = async value => { await fixture.act(() => { document.visibilityState = value; document.dispatchEvent(new Event('visibilitychange')); }); };
  fixture.hash = async value => { await fixture.act(() => { location.hash = value; window.dispatchEvent(new Event('hashchange')); }); };
  await fixture.act(() => root.render(renderer.element()));
  return fixture;
}

async function reachMomentPicker(fixture) {
  await fixture.click(fixture.button('Ik kom voor het eerst'));
  await fixture.click(fixture.button('Test intake'));
  await fixture.click(fixture.button('Verder'));
}
async function reachClientForm(fixture) {
  await reachMomentPicker(fixture);
  await fixture.click(fixture.button('10:00'));
  await fixture.click(fixture.button('Verder'));
  await fixture.input('#jb-client-form > label:first-of-type input', 'Voorbeeld Klant');
  await fixture.input('#jb-client-form input[type="email"]', 'klant@example.test');
  await fixture.input('#jb-client-form input[type="tel"]', '0612345678');
}

async function reachConfirmation(fixture) {
  await reachClientForm(fixture);
  await fixture.submit('#jb-client-form');
  const consent = fixture.document.querySelector('#jb-confirm-form input[type="checkbox"]');
  assert.ok(consent);
  await fixture.act(() => { consent.checked = true; });
  await fixture.click(consent);
  assert.equal(fixture.button('Afspraak bevestigen').disabled, false, 'the real consent handler enables confirmation');
}

test('a focused booking page picks up newly enabled booking without a full reload', async t => {
  const fixture = await mount(t, { config: { ...baseConfig, bookingEnabled: false } });
  assert.ok(fixture.text().includes(baseConfig.bookingNotice));
  fixture.config.bookingEnabled = true;
  await fixture.focus();
  assert.equal(fixture.requestsFor('/api/public/config').length, 2);
  assert.ok(fixture.button('Ik kom voor het eerst'));
  assert.ok(!fixture.text().includes(baseConfig.bookingNotice));
});

test('future booking starts at its first permitted date and retains a later selected page on return', async t => {
  const start = dayOffset(today(), 28);
  const fixture = await mount(t, { config: { ...baseConfig, bookingStartDate: start }, onAvailability: availableEveryDay });
  await reachMomentPicker(fixture);
  const first = fixture.requestsFor('/api/public/availability')[0];
  assert.equal(first.url.searchParams.get('from'), start);
  assert.equal(first.url.searchParams.get('days'), '14');
  assert.equal(fixture.document.querySelector('button[aria-label="Vorige twee weken"]').disabled, true);
  assert.equal(fixture.document.querySelectorAll('.jb-date-grid > button').length, 14);
  await fixture.click(fixture.document.querySelector('button[aria-label="Volgende twee weken"]'));
  const laterPage = dayOffset(start, 14);
  assert.equal(fixture.requestsFor('/api/public/availability').at(-1).url.searchParams.get('from'), laterPage);
  await fixture.click(fixture.button('10:00'));
  await fixture.click(fixture.button('Verder'));
  await fixture.click(fixture.button('Vorige'));
  assert.equal(fixture.requestsFor('/api/public/availability').at(-1).url.searchParams.get('from'), laterPage);
  assert.equal(fixture.document.querySelector('.jb-time-grid .is-selected')?.textContent, '10:00');
  fixture.config.bookingStartDate = dayOffset(start, 7);
  await fixture.focus();
  assert.equal(fixture.document.querySelector('.jb-time-grid .is-selected')?.textContent, '10:00', 'a selected date still within the changed range remains selected');
  assert.equal(fixture.button('Verder').disabled, false);
});

test('the last booking page is truncated at today plus the booking horizon, not start plus the horizon', async t => {
  const currentDate = today(), start = dayOffset(currentDate, 18);
  const fixture = await mount(t, { config: { ...baseConfig, bookingStartDate: start, advanceDays: 20 }, onAvailability: availableEveryDay });
  await reachMomentPicker(fixture);
  const request = fixture.requestsFor('/api/public/availability').at(-1);
  assert.equal(request.url.searchParams.get('from'), start);
  assert.equal(request.url.searchParams.get('days'), '3', 'the horizon remains anchored to today');
  assert.equal(fixture.document.querySelectorAll('.jb-date-grid > button').length, 3);
  assert.equal(fixture.document.querySelector('button[aria-label="Vorige twee weken"]').disabled, true);
  assert.equal(fixture.document.querySelector('button[aria-label="Volgende twee weken"]').disabled, true);
});

test('changing the selected day after a start-date refresh keeps the customer on the visible later page', async t => {
  const currentDate = today();
  const fixture = await mount(t, { config: { ...baseConfig, bookingStartDate: dayOffset(currentDate, 28) }, onAvailability: availableEveryDay });
  await reachMomentPicker(fixture);
  for (let page = 0; page < 3; page++) await fixture.click(fixture.document.querySelector('button[aria-label="Volgende twee weken"]'));
  assert.equal(fixture.requestsFor('/api/public/availability').at(-1).url.searchParams.get('from'), dayOffset(currentDate, 70));
  await fixture.click(fixture.button('10:00'));
  fixture.config.bookingStartDate = dayOffset(currentDate, 35);
  await fixture.focus();
  const visibleFrom = dayOffset(currentDate, 63);
  assert.equal(fixture.requestsFor('/api/public/availability').at(-1).url.searchParams.get('from'), visibleFrom);
  assert.equal(fixture.document.querySelector('.jb-time-grid .is-selected')?.textContent, '10:00');
  const requestsBeforeDateChange = fixture.requestsFor('/api/public/availability').length;
  const anotherDay = fixture.document.querySelectorAll('.jb-date-grid > button')[8];
  const selectedLabel = anotherDay.getAttribute('aria-label');
  await fixture.click(anotherDay);
  assert.equal(fixture.requestsFor('/api/public/availability').length, requestsBeforeDateChange, 'clearing the old slot must not refetch the first page');
  assert.equal(fixture.requestsFor('/api/public/availability').at(-1).url.searchParams.get('from'), visibleFrom);
  assert.equal(fixture.document.querySelector('.jb-date-grid > button[aria-pressed="true"]')?.getAttribute('aria-label'), selectedLabel);
  assert.equal(fixture.document.querySelector('.jb-time-grid .is-selected'), null);
  await fixture.click(fixture.button('11:00'));
  assert.equal(fixture.button('Verder').disabled, false);
  assert.equal(fixture.document.querySelector('.jb-time-grid .is-selected')?.textContent, '11:00');
});

test('a start beyond the booking horizon gives no invalid availability request or endless navigation', async t => {
  const fixture = await mount(t, { config: { ...baseConfig, bookingStartDate: dayOffset(today(), 21), advanceDays: 20 } });
  await reachMomentPicker(fixture);
  assert.equal(fixture.requestsFor('/api/public/availability').length, 0);
  assert.equal(fixture.document.querySelectorAll('.jb-date-grid > button').length, 0);
  assert.equal(fixture.document.querySelector('button[aria-label="Vorige twee weken"]').disabled, true);
  assert.equal(fixture.document.querySelector('button[aria-label="Volgende twee weken"]').disabled, true);
  assert.equal(fixture.button('Verder').disabled, true);
  assert.ok(fixture.text().includes('De startdatum valt nog buiten de periode van 20 dagen vooruit.'));
});

test('a refreshed start date invalidates only an earlier draft time and retains entered contact details', async t => {
  const fixture = await mount(t);
  await reachConfirmation(fixture);
  fixture.config.bookingStartDate = dayOffset(today(), 28);
  await fixture.focus();
  assert.ok(fixture.text().includes('De boekingsperiode is gewijzigd.'));
  assert.ok(fixture.text().includes('Stap 2 van 4'));
  assert.equal(fixture.button('Verder').disabled, true);
  assert.equal(fixture.requestsFor('/api/public/availability').at(-1).url.searchParams.get('from'), fixture.config.bookingStartDate);
  assert.equal(fixture.requestsFor('/api/public/bookings', 'POST').length, 0);
  await fixture.click(fixture.button('11:00'));
  await fixture.click(fixture.button('Verder'));
  assert.equal(fixture.document.querySelector('#jb-client-form > label:first-of-type input').value, 'Voorbeeld Klant');
  assert.equal(fixture.document.querySelector('#jb-client-form input[type="email"]').value, 'klant@example.test');
});

test('BEFORE_BOOKING_START refreshes the new start date and returns confirmation to time selection', async t => {
  const message = 'Online afspraken zijn mogelijk vanaf een latere startdatum.';
  const fixture = await mount(t, { onBooking: () => json({ error: message, code: 'BEFORE_BOOKING_START' }, 409) });
  await reachConfirmation(fixture);
  fixture.config.bookingStartDate = dayOffset(today(), 28);
  await fixture.submit('#jb-confirm-form');
  assert.ok(fixture.text().includes(message));
  assert.ok(fixture.text().includes('Stap 2 van 4'));
  assert.equal(fixture.button('Verder').disabled, true);
  assert.equal(fixture.requestsFor('/api/public/config').length, 2);
  assert.equal(fixture.requestsFor('/api/public/availability').at(-1).url.searchParams.get('from'), fixture.config.bookingStartDate);
  assert.equal(fixture.requestsFor('/api/public/bookings', 'POST').length, 1);
});

test('moving an existing appointment uses the online start date and preserves the old appointment after a changed boundary', async t => {
  const start = dayOffset(today(), 28);
  const existing = appointment('BESTAAND');
  existing.appointment.date = dayOffset(today(), 14);
  const fixture = await mount(t, { path: '/mijn-afspraak/#token=alpha', config: { ...baseConfig, bookingStartDate: start }, onAppointment: () => json(existing), onAvailability: availableEveryDay });
  assert.ok(fixture.text().includes('Afspraak BESTAAND'));
  await fixture.click(fixture.button('Afspraak verplaatsen'));
  assert.equal(fixture.requestsFor('/api/public/availability').at(-1).url.searchParams.get('from'), start);
  assert.equal(fixture.document.querySelector('button[aria-label="Vorige twee weken"]').disabled, true);
  await fixture.click(fixture.button('10:00'));
  assert.equal(fixture.button('Verplaats mijn afspraak').disabled, false);
  fixture.config.bookingStartDate = dayOffset(start, 7);
  await fixture.focus();
  assert.equal(fixture.button('Verplaats mijn afspraak').disabled, true);
  assert.ok(fixture.text().includes('Uw bestaande afspraak blijft staan.'));
  assert.ok(fixture.text().includes('Afspraak BESTAAND'));
  assert.equal(fixture.requestsFor('/api/public/appointment', 'PATCH').length, 0);
});

async function fillAppointmentRequest(fixture) {
  await fixture.input('.jb-appointment-request .jb-form-grid > label:first-of-type input', 'Aanvraag Testklant');
  await fixture.input('.jb-appointment-request input[type="email"]', 'request@example.test');
  await fixture.input('.jb-appointment-request input[type="tel"]', '0612345678');
  for (const selector of ['input[aria-label="Dinsdag"]', '.jb-checkbox input']) {
    const checkbox = fixture.document.querySelector(`.jb-appointment-request ${selector}`);
    await fixture.act(() => { checkbox.checked = true; });
    await fixture.click(checkbox);
  }
}

test('disabled direct booking presents an online request and acknowledges only a stored request', async t => {
  const pending = deferred();
  const fixture = await mount(t, {
    path: '/afspraak/?behandeling=test-intake',
    config: { ...baseConfig, bookingEnabled: false, bookingNotice: 'Online afspraken maken wordt voorbereid. Bel gerust voor een afspraak.' },
    onWaitlist: () => pending.promise,
  });
  assert.ok(fixture.document.querySelector('.jb-appointment-request form'), 'request form is visible without an extra disclosure click');
  assert.ok(!fixture.text().includes('wordt voorbereid'));
  assert.equal(fixture.requestsFor('/api/public/availability').length, 0, 'unconfirmed slots are never offered');
  await fillAppointmentRequest(fixture);
  await fixture.submit('.jb-appointment-request form');
  assert.equal(fixture.requestsFor('/api/public/waitlist', 'POST').length, 1);
  const payload = fixture.requestsFor('/api/public/waitlist', 'POST')[0].body;
  assert.equal(payload.serviceId, service.id); assert.equal(payload.name, 'Aanvraag Testklant');
  assert.equal(payload.email, 'request@example.test'); assert.equal(payload.phone, '0612345678');
  assert.deepEqual(payload.preferredDays, [2]); assert.equal(payload.consent, true); assert.equal(payload.website, '');
  await fixture.submit('.jb-appointment-request form');
  assert.equal(fixture.requestsFor('/api/public/waitlist', 'POST').length, 1, 'repeated submission while pending is ignored');
  await fixture.act(() => pending.resolve(json({ ok: true }, 201)));
  assert.ok(fixture.text().includes('Uw aanvraag is ontvangen.'));
  assert.ok(fixture.text().includes('Dinsdag'));
  assert.ok(fixture.text().includes('datum en tijd volgen na overleg'));
  assert.equal(fixture.requestsFor('/api/public/bookings', 'POST').length, 0);
  assert.equal(fixture.document.querySelector('.jb-appointment-request form'), null);
});

test('request errors retain entered details and incomplete receipts never claim success', async t => {
  const fixture = await mount(t, { path: '/afspraak/?behandeling=test-intake', config: { ...baseConfig, bookingEnabled: false }, onWaitlist: () => json({ error: 'Tijdelijk niet bereikbaar.' }, 503) });
  await fillAppointmentRequest(fixture);
  await fixture.submit('.jb-appointment-request form');
  assert.ok(fixture.text().includes('Tijdelijk niet bereikbaar.'));
  assert.equal(fixture.document.querySelector('.jb-appointment-request .jb-form-grid > label:first-of-type input').value, 'Aanvraag Testklant');
  assert.ok(!fixture.text().includes('Uw aanvraag is ontvangen.'));
  fixture.onWaitlist = () => json({});
  await fixture.submit('.jb-appointment-request form');
  assert.ok(fixture.text().includes('De ontvangst kon niet worden bevestigd.'));
  assert.ok(!fixture.text().includes('Uw aanvraag is ontvangen.'));
});

test('entering booking from an already open public page rechecks its actual status', async t => {
  const fixture = await mount(t, { path: '/', config: { ...baseConfig, bookingEnabled: false } });
  fixture.config.bookingEnabled = true;
  await fixture.click(fixture.document.querySelector('a[href="/afspraak/"]'));
  assert.equal(fixture.window.location.pathname, '/afspraak/');
  assert.equal(fixture.requestsFor('/api/public/config').length, 2);
  assert.ok(fixture.button('Ik kom voor het eerst'));
});

test('entering booking supersedes a still-pending initial configuration request', async t => {
  const initial = deferred();
  const fixture = await mount(t, { path: '/', configResponses: [initial.promise] });
  const first = fixture.requestsFor('/api/public/config')[0];
  await fixture.click(fixture.document.querySelector('a[href="/afspraak/"]'));
  assert.equal(first.signal.aborted, true);
  assert.equal(fixture.requestsFor('/api/public/config').length, 2);
  assert.ok(fixture.button('Ik kom voor het eerst'));
  await fixture.act(() => initial.resolve(json({ ...baseConfig, bookingEnabled: false })));
  assert.ok(fixture.button('Ik kom voor het eerst'));
  assert.ok(!fixture.text().includes(baseConfig.bookingNotice));
});

test('visibility refresh preserves the booking form and ignores superseded config responses', async t => {
  const fixture = await mount(t);
  await reachClientForm(fixture);
  const form = fixture.document.querySelector('#jb-client-form');
  const name = () => fixture.document.querySelector('#jb-client-form > label:first-of-type input')?.value;
  assert.equal(name(), 'Voorbeeld Klant');
  const older = deferred(), newer = deferred();
  fixture.configResponses.push(older.promise, newer.promise);
  await fixture.visible('hidden');
  assert.equal(fixture.requestsFor('/api/public/config').length, 1);
  await fixture.visible('visible');
  assert.equal(fixture.requestsFor('/api/public/config').length, 2);
  assert.equal(fixture.document.querySelector('#jb-client-form'), form, 'background refresh does not unmount the form');
  await fixture.focus();
  assert.equal(fixture.requestsFor('/api/public/config').length, 3);
  assert.equal(fixture.requestsFor('/api/public/config')[1].signal.aborted, true);
  await fixture.act(() => newer.resolve(json(baseConfig)));
  await fixture.act(() => older.resolve(json({ ...baseConfig, bookingEnabled: false })));
  assert.equal(fixture.document.querySelector('#jb-client-form'), form);
  assert.equal(name(), 'Voorbeeld Klant');
  assert.ok(!fixture.text().includes(baseConfig.bookingNotice), 'the late obsolete response cannot switch booking off');
  fixture.configResponses.push(json({ error: 'Tijdelijk niet bereikbaar.' }, 503));
  await fixture.focus();
  assert.equal(fixture.document.querySelector('#jb-client-form'), form, 'a failed background refresh also preserves the draft');
  await fixture.submit('#jb-client-form');
  assert.ok(fixture.text().includes('Voorbeeld Klant'));
  assert.ok(fixture.text().includes('klant@example.test'));
});

test('changing from a valid personal link to an invalid link removes the previous appointment and action', async t => {
  const fixture = await mount(t, { path: '/mijn-afspraak/#token=alpha', onAppointment: request => request.url.searchParams.get('token') === 'alpha' ? json(appointment('ALPHA')) : json({ error: 'Deze afspraak is niet gevonden.' }, 404) });
  assert.ok(fixture.text().includes('Afspraak ALPHA'));
  await fixture.click(fixture.button('Afspraak annuleren'));
  assert.ok(fixture.button('Ja, annuleer mijn afspraak'));
  await fixture.hash('token=invalid');
  assert.ok(fixture.text().includes('Deze afspraak is niet gevonden.'));
  assert.ok(!fixture.text().includes('Afspraak ALPHA'));
  assert.equal(fixture.button('Ja, annuleer mijn afspraak'), undefined);
  assert.equal(fixture.button('Afspraak verplaatsen'), undefined);
});

test('booking-disabled feedback refreshes the real state and retains the draft for later reopening', async t => {
  const message = 'Online boeken is tijdelijk gesloten. Bel voor overleg.';
  const fixture = await mount(t, { onBooking: () => json({ error: message, code: 'BOOKING_DISABLED' }, 409) });
  await reachConfirmation(fixture);
  fixture.config = { ...baseConfig, bookingEnabled: false, bookingNotice: message };
  await fixture.submit('#jb-confirm-form');
  assert.equal(fixture.requestsFor('/api/public/bookings', 'POST').length, 1);
  assert.equal(fixture.requestsFor('/api/public/config').length, 2);
  assert.ok(fixture.text().includes(message));
  assert.ok(!fixture.text().includes('inmiddels niet meer beschikbaar'));
  fixture.config.bookingEnabled = true;
  await fixture.focus();
  assert.ok(fixture.document.querySelector('#jb-confirm-form'));
  assert.ok(fixture.text().includes('Voorbeeld Klant'));
  assert.ok(fixture.text().includes('klant@example.test'));
  assert.equal(fixture.requestsFor('/api/public/bookings', 'POST').length, 1, 'reopening never resubmits the booking automatically');
});

test('an unavailable service returns to treatment choice, refreshes choices and preserves contact details', async t => {
  const message = 'Deze behandeling kan op dit moment niet online worden geboekt.';
  const fixture = await mount(t, { onBooking: () => json({ error: message, code: 'SERVICE_UNAVAILABLE' }, 409) });
  await reachConfirmation(fixture);
  fixture.config.services = [{ ...service, id: 'alternative-intake', name: 'Andere intake' }];
  await fixture.submit('#jb-confirm-form');
  assert.equal(fixture.requestsFor('/api/public/bookings', 'POST').length, 1);
  assert.ok(fixture.text().includes(message));
  assert.ok(fixture.text().includes('Stap 1 van 4'));
  assert.equal(fixture.button('Verder').disabled, true, 'the unavailable treatment is no longer selected');
  assert.equal(fixture.button('Test intake'), undefined);
  await fixture.click(fixture.button('Andere intake'));
  await fixture.click(fixture.button('Verder'));
  await fixture.click(fixture.button('11:00'));
  await fixture.click(fixture.button('Verder'));
  assert.equal(fixture.document.querySelector('#jb-client-form > label:first-of-type input').value, 'Voorbeeld Klant');
  assert.equal(fixture.document.querySelector('#jb-client-form input[type="email"]').value, 'klant@example.test');
});

test('a background refresh that removes the selected treatment cannot leave a dead confirmation button', async t => {
  const fixture = await mount(t);
  await reachConfirmation(fixture);
  fixture.config.services = [{ ...service, id: 'alternative-intake', name: 'Andere intake' }];
  await fixture.focus();
  assert.ok(fixture.text().includes('De gekozen behandeling is niet meer online te boeken.'));
  assert.ok(fixture.text().includes('Stap 1 van 4'));
  assert.equal(fixture.document.querySelector('#jb-confirm-form'), null);
  assert.equal(fixture.button('Verder').disabled, true);
  assert.equal(fixture.requestsFor('/api/public/bookings', 'POST').length, 0);
  await fixture.click(fixture.button('Andere intake'));
  await fixture.click(fixture.button('Verder'));
  await fixture.click(fixture.button('11:00'));
  await fixture.click(fixture.button('Verder'));
  assert.equal(fixture.document.querySelector('#jb-client-form > label:first-of-type input').value, 'Voorbeeld Klant');
  assert.equal(fixture.document.querySelector('#jb-client-form input[type="email"]').value, 'klant@example.test');
});

for (const [code, message] of [
  ['SLOT_TAKEN', 'Dit tijdstip is inmiddels bezet.'],
  ['CLOSED', 'Dit tijdstip valt in een vrij moment.'],
  ['TIME_PASSED', 'Kies een later tijdstip.'],
]) {
  test(`${code} clears only the obsolete time and returns the customer to refreshed availability`, async t => {
    const fixture = await mount(t, { onBooking: () => json({ error: message, code }, 409) });
    await reachConfirmation(fixture);
    const availabilityBefore = fixture.requestsFor('/api/public/availability').length;
    await fixture.submit('#jb-confirm-form');
    assert.equal(fixture.requestsFor('/api/public/bookings', 'POST').length, 1);
    assert.ok(fixture.text().includes(message));
    assert.ok(fixture.text().includes('Stap 2 van 4'));
    assert.equal(fixture.button('Verder').disabled, true);
    assert.equal(fixture.document.querySelector('.jb-time-grid .is-selected'), null);
    assert.equal(fixture.requestsFor('/api/public/availability').length, availabilityBefore + 1);
    await fixture.click(fixture.button('11:00'));
    await fixture.click(fixture.button('Verder'));
    assert.equal(fixture.document.querySelector('#jb-client-form > label:first-of-type input').value, 'Voorbeeld Klant');
  });
}

test('other 409 errors preserve their actual message instead of reporting an occupied time', async t => {
  const message = 'Deze boekingssleutel is al voor een andere aanvraag gebruikt.';
  const fixture = await mount(t, { onBooking: () => json({ error: message, code: 'IDEMPOTENCY_CONFLICT' }, 409) });
  await reachConfirmation(fixture);
  await fixture.submit('#jb-confirm-form');
  assert.equal(fixture.requestsFor('/api/public/bookings', 'POST').length, 1);
  assert.ok(fixture.text().includes(message));
  assert.ok(fixture.document.querySelector('#jb-confirm-form'));
  assert.ok(fixture.text().includes('Voorbeeld Klant'));
});

test('late mutation results from a previous personal link cannot overwrite the next appointment', async t => {
  const mutation = deferred();
  const fixture = await mount(t, {
    path: '/mijn-afspraak/#token=alpha',
    onAppointment: request => json(appointment(request.url.searchParams.get('token') === 'alpha' ? 'ALPHA' : 'BRAVO')),
    onMutation: () => mutation.promise,
  });
  await fixture.click(fixture.button('Afspraak annuleren'));
  await fixture.click(fixture.button('Ja, annuleer mijn afspraak'));
  const request = fixture.requestsFor('/api/public/appointment', 'PATCH')[0];
  assert.equal(request.body.token, 'alpha');
  await fixture.hash('token=bravo');
  assert.equal(request.signal.aborted, true);
  assert.ok(fixture.text().includes('Afspraak BRAVO'));
  assert.ok(!fixture.text().includes('Afspraak ALPHA'));
  await fixture.act(() => mutation.resolve(json({ appointment: { ...appointment('ALPHA').appointment, status: 'cancelled' } })));
  assert.ok(fixture.text().includes('Afspraak BRAVO'));
  assert.ok(!fixture.text().includes('Afspraak ALPHA'));
  assert.ok(!fixture.text().includes('Uw afspraak is geannuleerd.'));
  assert.ok(fixture.button('Afspraak verplaatsen'));
});

test('superseded reads and unmounted pages abort requests, ignore late data and remove refresh listeners', async t => {
  const first = deferred(), second = deferred(), third = deferred(), config = deferred();
  const fixture = await mount(t, {
    path: '/mijn-afspraak/#token=alpha',
    onAppointment: request => ({ alpha: first, bravo: second, charlie: third })[request.url.searchParams.get('token')].promise,
  });
  const firstRequest = fixture.requestsFor('/api/public/appointment')[0];
  await fixture.hash('token=bravo');
  assert.equal(firstRequest.signal.aborted, true);
  await fixture.act(() => second.resolve(json(appointment('BRAVO'))));
  await fixture.act(() => first.resolve(json(appointment('ALPHA'))));
  assert.ok(fixture.text().includes('Afspraak BRAVO'));
  assert.ok(!fixture.text().includes('Afspraak ALPHA'));
  fixture.configResponses.push(config.promise);
  await fixture.focus();
  await fixture.hash('token=charlie');
  const pendingConfig = fixture.requestsFor('/api/public/config').at(-1);
  const pendingAppointment = fixture.requestsFor('/api/public/appointment').at(-1);
  await fixture.unmount();
  assert.equal(pendingConfig.signal.aborted, true);
  assert.equal(pendingAppointment.signal.aborted, true);
  const count = fixture.requests.length;
  await fixture.focus();
  await fixture.visible('hidden');
  await fixture.visible('visible');
  assert.equal(fixture.requests.length, count, 'unmounted pages have no active refresh listeners');
  await fixture.act(() => { config.resolve(json(baseConfig)); third.resolve(json(appointment('CHARLIE'))); });
  assert.equal(fixture.document.getElementById('root').childNodes.length, 0);
});

test('home visit prices use current services and do not guess when several prices apply', async t => {
  const followUp = { ...service, id: 'later', firstVisit: false, durationMinutes: 32, priceCents: 3015 };
  const fixture = await mount(t, { path: '/', config: { ...baseConfig, services: [service, followUp, { ...followUp, id: 'other', priceCents: 2500 }] } });
  const doc = fixture.document;
  for (const path of ['/tarieven/', '/contact/', '/afspraak/']) {
    assert.ok(doc.querySelector('.jb-hero a[href="' + path + '"]'));
  }
  const rates = [...doc.querySelectorAll('.jb-visit-choice-grid .jb-visit-rate')];
  assert.equal(rates.length, 2);
  assert.match(rates[0].textContent, /45 min\..*40/);
  assert.equal(rates[1].textContent, 'Bekijk de tarieven en behandeltijd');
  assert.ok(rates.every(a => a.getAttribute('href') === '/tarieven/'));
});

for (const path of ['/pedicure-nabij-delden/', '/pedicure-borne-omgeving/']) test(`${path} updates prices and travel options when bookable services change`, async t => {
  const followUp = { ...service, id: 'later', firstVisit: false, durationMinutes: 32, priceCents: 3015 };
  const reviewed = { ...followUp, id: 'manual', needsReview: true, name: 'Manual service' };
  const fixture = await mount(t, { path, config: { ...baseConfig, services: [service, followUp, reviewed] } });
  const doc = fixture.document;
  const prices = () => doc.querySelectorAll('.jb-regional-prices a');
  const choices = () => doc.querySelectorAll('.jb-travel-time option');
  assert.equal(prices().length, 2);
  assert.match(prices()[1].textContent, /32 min\..*30,15/);
  assert.equal(choices().length, 3, 'placeholder and two bookable services');
  assert.ok(!fixture.text().includes('Manual service'));
  fixture.config.services[0].durationMinutes = 55;
  fixture.config.services[1].active = false;
  await fixture.focus();
  assert.equal(prices().length, 1);
  assert.match(prices()[0].textContent, /55 min\./);
  assert.equal(choices().length, 2);
  fixture.config.services = [];
  await fixture.focus();
  assert.equal(prices().length, 0);
  assert.equal(choices().length, 0);
  assert.ok(doc.querySelector('main a[href="/tarieven/"]'));
  assert.ok(doc.querySelector('main a[href*="travelmode=bicycling"]'));
});
