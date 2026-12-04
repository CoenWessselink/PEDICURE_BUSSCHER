/** Private transport contract tests. Provider responses are stubs, never live sends. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PDFDocument } from 'pdf-lib';
import worker, { MAIL_FROM, DEFAULT_REPLY_TO, MAIL_LIMITS } from '../server/email-worker.js';

const payload = (changes = {}) => ({
  idempotencyKey: 'reminder:appointment-123:2026-12-05:600',
  from: `Joanne Busscher Pedicure <${MAIL_FROM}>`,
  to: ['klant+test@example.test'],
  subject: 'Uw afspraak is bevestigd',
  html: '<p>Uw afspraak staat in de agenda.</p>',
  ...changes,
});
const request = body => new Request('https://mail.internal/send', {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
});
const provider = send => ({ EMAIL: { send } });

test('private mail transport returns acceptance only after the provider confirms a message ID', async () => {
  let sent;
  const response = await worker.fetch(request(payload()), provider(async message => {
    sent = message; return { messageId: '<provider-test-id@example.test>' };
  }));
  assert.equal(response.status, 202);
  assert.deepEqual(await response.json(), { id: '<provider-test-id@example.test>', status: 'accepted' });
  assert.deepEqual(sent.from, { email: MAIL_FROM, name: 'Joanne Busscher Pedicure' });
  assert.equal(sent.replyTo, DEFAULT_REPLY_TO);
  assert.equal(sent.reply_to, undefined, 'Workers API uses replyTo, unlike the REST payload');
  assert.deepEqual(sent.to, ['klant+test@example.test']);
  assert.equal(sent.headers['X-Joanne-Message-Key'], payload().idempotencyKey);
  assert.equal(sent.headers['Message-ID'], undefined, 'Cloudflare generates Message-ID itself');
  assert.match(response.headers.get('Cache-Control'), /no-store/);
});

test('a valid practice reply address is forwarded without changing the fixed sender', async () => {
  let sent;
  const response = await worker.fetch(request(payload({ from: MAIL_FROM, reply_to: 'praktijk@EXAMPLE.test' })), provider(async message => {
    sent = message; return { messageId: 'accepted-test-id' };
  }));
  assert.equal(response.status, 202);
  assert.equal(sent.replyTo, 'praktijk@example.test');
  assert.equal(sent.from.email, MAIL_FROM);
});

test('health checks and absent bindings never send messages or imply domain verification', async () => {
  let calls = 0;
  const env = provider(async () => { calls++; return { messageId: 'unused' }; });
  assert.deepEqual(await (await worker.fetch(new Request('https://mail.internal/health'), env)).json(), { configured: true });
  assert.deepEqual(await (await worker.fetch(new Request('https://mail.internal/health'), {})).json(), { configured: false });
  const missing = await worker.fetch(request(payload()), {});
  assert.equal(missing.status, 503);
  assert.equal((await missing.json()).code, 'EMAIL_NOT_CONFIGURED');
  assert.equal(calls, 0);
});

test('sender overrides, extra recipients, malformed addresses and header injection are rejected before sending', async () => {
  let calls = 0;
  const env = provider(async () => { calls++; return { messageId: 'must-not-send' }; });
  for (const body of [
    null, [], payload({ from: 'other@example.test' }),
    payload({ to: ['one@example.test', 'two@example.test'] }), payload({ to: 'one@example.test' }),
    payload({ to: ['name <one@example.test>'] }), payload({ to: ['one@-example.test'] }),
    payload({ to: ['one..two@example.test'] }), payload({ to: ['one@example.test\r\nBcc: other@example.test'] }),
    payload({ reply_to: 'bad email' }), payload({ reply_to: '' }),
    payload({ cc: ['other@example.test'] }), payload({ bcc: ['other@example.test'] }),
    payload({ headers: { 'Message-ID': 'forged' } }),
    payload({ subject: 'Bevestiging\r\nBcc: other@example.test' }), payload({ subject: '' }),
    payload({ idempotencyKey: 'key\r\nInjected: yes' }), payload({ html: '' }),
  ]) {
    const response = await worker.fetch(request(body), env);
    assert.equal(response.status, 400);
    assert.notEqual((await response.json()).status, 'accepted');
  }
  assert.equal(calls, 0);
});

test('real generated PDF bytes use Cloudflare attachment fields and remain unchanged', async () => {
  const pdf = await PDFDocument.create(); pdf.addPage();
  const content = Buffer.from(await pdf.save()).toString('base64');
  let sent;
  const response = await worker.fetch(request(payload({ attachments: [{ filename: 'JB-2026-0001.pdf', content }] })), provider(async message => {
    sent = message; return { messageId: 'invoice-test-id' };
  }));
  assert.equal(response.status, 202);
  assert.deepEqual(sent.attachments, [{ filename: 'JB-2026-0001.pdf', content, type: 'application/pdf', disposition: 'attachment' }]);
});

test('non-PDF, unsafe filenames, invalid base64 and oversized PDF data cannot reach the provider', async () => {
  let calls = 0;
  const env = provider(async () => { calls++; return { messageId: 'must-not-send' }; });
  const pdf = Buffer.from('%PDF-1.7\n%%EOF\n').toString('base64');
  for (const attachment of [
    { filename: '../invoice.pdf', content: pdf },
    { filename: 'invoice.html', content: pdf },
    { filename: 'invoice.pdf', content: Buffer.from('<script>alert(1)</script>').toString('base64') },
    { filename: 'invoice.pdf', content: 'not-base64!' },
    { filename: 'invoice.pdf', content: `data:application/pdf;base64,${pdf}` },
  ]) assert.equal((await worker.fetch(request(payload({ attachments: [attachment] })), env)).status, 400);
  const oversized = Buffer.alloc(MAIL_LIMITS.pdfBytes + 1).toString('base64');
  assert.equal((await worker.fetch(request(payload({ attachments: [{ filename: 'invoice.pdf', content: oversized }] })), env)).status, 413);
  assert.equal(calls, 0);
});

test('request limits count bytes even without Content-Length and reject malformed JSON', async () => {
  let calls = 0;
  const env = provider(async () => { calls++; return { messageId: 'must-not-send' }; });
  const tooLarge = request(payload({ html: 'é'.repeat(MAIL_LIMITS.requestBytes / 2 + 1) }));
  assert.equal(tooLarge.headers.has('content-length'), false);
  assert.equal((await worker.fetch(tooLarge, env)).status, 413);
  const tooMuchHtml = request(payload({ html: 'é'.repeat(MAIL_LIMITS.htmlBytes / 2 + 1) }));
  assert.equal((await worker.fetch(tooMuchHtml, env)).status, 413);
  const invalid = new Request('https://mail.internal/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{invalid' });
  assert.equal((await worker.fetch(invalid, env)).status, 400);
  const wrongType = new Request('https://mail.internal/send', { method: 'POST', body: JSON.stringify(payload()) });
  assert.equal((await worker.fetch(wrongType, env)).status, 415);
  assert.equal(calls, 0);
});

test('provider failures keep configuration, throttling and uncertain outcomes distinct', async () => {
  for (const [code, status, retryable] of [
    ['E_SENDER_DOMAIN_NOT_CONFIGURED', 503, false],
    ['E_EMAIL_SENDING_NOT_READY', 503, true],
    ['E_RECIPIENT_PLAN_RESTRICTED', 403, false],
    ['E_RECIPIENT_SUPPRESSED', 422, false],
    ['E_RATE_LIMIT_EXCEEDED', 429, true],
    ['E_DAILY_LIMIT_EXCEEDED', 429, true],
    ['E_INTERNAL_SERVER_ERROR', 503, true],
    ['E_CONTENT_TOO_LARGE', 413, false],
    ['E_VALIDATION_ERROR', 400, false],
  ]) {
    const response = await worker.fetch(request(payload()), provider(async () => { throw Object.assign(new Error('Sensitive provider details must not leak'), { code }); }));
    const data = await response.json();
    assert.equal(response.status, status); assert.equal(data.code, code); assert.equal(data.retryable, retryable);
    assert.equal(data.id, undefined); assert.equal(data.status, 'failed');
    assert.doesNotMatch(data.error, /Sensitive/);
  }
  for (const send of [async () => undefined, async () => ({}), async () => ({ messageId: '' }), async () => { throw new Error('socket closed after send'); }]) {
    const response = await worker.fetch(request(payload()), provider(send));
    const data = await response.json();
    assert.equal(response.status, 502); assert.equal(data.status, 'unknown');
    assert.equal(data.code, 'EMAIL_STATUS_UNKNOWN'); assert.equal(data.retryable, false); assert.equal(data.id, undefined);
  }
});

test('the deployment has no public endpoint and the private handler exposes only its two routes', async () => {
  const config = JSON.parse((await readFile(new URL('../wrangler.mail.jsonc', import.meta.url), 'utf8')).replace(/^\s*\/\/.*$/gm, ''));
  assert.equal(config.workers_dev, false); assert.equal(config.preview_urls, false);
  assert.equal(config.routes, undefined); assert.equal(config.route, undefined);
  assert.deepEqual(config.send_email, [{ name: 'EMAIL', allowed_sender_addresses: [MAIL_FROM] }]);
  let calls = 0;
  const env = provider(async () => { calls++; return { messageId: 'must-not-send' }; });
  assert.equal((await worker.fetch(new Request('https://mail.internal/'), env)).status, 404);
  const sendGet = await worker.fetch(new Request('https://mail.internal/send'), env);
  assert.equal(sendGet.status, 405); assert.equal(sendGet.headers.get('allow'), 'POST');
  assert.equal((await worker.fetch(new Request('https://mail.internal/health', { method: 'POST' }), env)).status, 405);
  assert.equal(calls, 0);
});
