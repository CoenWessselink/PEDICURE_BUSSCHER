/**
 * Private transport for the Pages MAILER service binding. No public route.
 * Cloudflare Email Sending API checked 2026-12-04:
 * https://developers.cloudflare.com/email-service/api/send-emails/workers-api/
 * https://developers.cloudflare.com/email-service/reference/headers/
 * A provider messageId proves acceptance, not delivery to the recipient's inbox.
 */
export const MAIL_FROM = 'afspraken@joannebusscherpedicure.nl';
export const DEFAULT_REPLY_TO = 'joannebusscher@live.nl';
export const MAIL_LIMITS = Object.freeze({
  requestBytes: 4 * 1024 * 1024,
  htmlBytes: 256 * 1024,
  pdfBytes: 2 * 1024 * 1024,
  subjectBytes: 998,
});

const encoder = new TextEncoder();
const controls = /[\u0000-\u001f\u007f]/;
const hasBinding = env => typeof env?.EMAIL?.send === 'function';

class MailInputError extends Error {
  constructor(message, status = 400, code = 'INVALID_EMAIL_MESSAGE') {
    super(message); this.status = status; this.code = code;
  }
}

function json(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), { status, headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  } });
}

function validAddress(value, label) {
  if (typeof value !== 'string' || value.length > 254 || value !== value.trim() || controls.test(value)) {
    throw new MailInputError(`${label} moet één geldig e-mailadres zijn.`);
  }
  const parts = value.split('@');
  const [local, domain] = parts;
  if (parts.length !== 2 || !local || local.length > 64 || local.startsWith('.') || local.endsWith('.') || local.includes('..') ||
      !/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local) || !domain ||
      domain.split('.').length < 2 || !domain.split('.').every(label => /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/.test(label))) {
    throw new MailInputError(`${label} moet één geldig e-mailadres zijn.`);
  }
  return `${local}@${domain.toLowerCase()}`;
}

function pdfAttachment(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new MailInputError('De PDF-bijlage is ongeldig.');
  const { filename, content } = value;
  if (typeof filename !== 'string' || filename !== filename.trim() || encoder.encode(filename).length > 160 ||
      !/^.+\.pdf$/i.test(filename) || /[\\/:*?"<>|\u0000-\u001f\u007f]/.test(filename)) {
    throw new MailInputError('Gebruik een geldige bestandsnaam die eindigt op .pdf.');
  }
  if (typeof content !== 'string' || !content.length) throw new MailInputError('De PDF-bijlage bevat geen gegevens.');
  if (content.length > Math.ceil(MAIL_LIMITS.pdfBytes / 3) * 4) {
    throw new MailInputError('De PDF-bijlage is groter dan 2 MiB.', 413, 'EMAIL_TOO_LARGE');
  }
  if (content.length % 4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(content)) throw new MailInputError('De PDF-bijlage bevat ongeldige base64-gegevens.');
  let decoded;
  try { decoded = atob(content); } catch { throw new MailInputError('De PDF-bijlage bevat ongeldige base64-gegevens.'); }
  if (decoded.length > MAIL_LIMITS.pdfBytes) throw new MailInputError('De PDF-bijlage is groter dan 2 MiB.', 413, 'EMAIL_TOO_LARGE');
  if (btoa(decoded) !== content || !/^%PDF-[12]\.\d/.test(decoded) || !/%%EOF\s*$/.test(decoded.slice(-1024))) {
    throw new MailInputError('De bijlage moet een PDF-bestand zijn.');
  }
  return { filename, content, type: 'application/pdf', disposition: 'attachment' };
}

function buildMessage(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new MailInputError('Het mailverzoek moet een JSON-object zijn.');
  // The trusted caller may omit From or use our fixed address/display name.
  // Never forward a caller-controlled sender or arbitrary custom headers.
  if (body.from !== undefined) {
    const permitted = [MAIL_FROM, `Joanne Busscher Pedicure <${MAIL_FROM}>`];
    if (typeof body.from !== 'string' || !permitted.includes(body.from)) throw new MailInputError('Deze afzender is niet toegestaan.', 400, 'EMAIL_SENDER_NOT_ALLOWED');
  }
  if (typeof body.idempotencyKey !== 'string' || !/^[A-Za-z0-9_.:-]{1,200}$/.test(body.idempotencyKey)) {
    throw new MailInputError('Een geldige berichtsleutel ontbreekt.');
  }
  if (!Array.isArray(body.to) || body.to.length !== 1) throw new MailInputError('Een praktijkbericht heeft precies één ontvanger.');
  if (body.cc !== undefined || body.bcc !== undefined || body.headers !== undefined) throw new MailInputError('Extra ontvangers en berichtheaders zijn niet toegestaan.');
  const to = validAddress(body.to[0], 'De ontvanger');
  const replyTo = validAddress(body.reply_to === undefined ? DEFAULT_REPLY_TO : body.reply_to, 'Het antwoordadres');
  if (typeof body.subject !== 'string' || !body.subject.trim() || controls.test(body.subject) || encoder.encode(body.subject).length > MAIL_LIMITS.subjectBytes) {
    throw new MailInputError('Het onderwerp is leeg, te lang of ongeldig.');
  }
  if (typeof body.html !== 'string' || !body.html.trim()) throw new MailInputError('De berichtinhoud ontbreekt.');
  if (encoder.encode(body.html).length > MAIL_LIMITS.htmlBytes) throw new MailInputError('De berichtinhoud is te groot.', 413, 'EMAIL_TOO_LARGE');
  if (body.attachments !== undefined && (!Array.isArray(body.attachments) || body.attachments.length > 1)) {
    throw new MailInputError('Een praktijkbericht kan maximaal één PDF-bijlage bevatten.');
  }
  const attachments = body.attachments?.map(pdfAttachment);
  return {
    from: { email: MAIL_FROM, name: 'Joanne Busscher Pedicure' },
    to: [to], replyTo, subject: body.subject, html: body.html,
    ...(attachments?.length ? { attachments } : {}),
    // Trace only: Cloudflare documents no idempotency option for send().
    // D1 outbox claiming/reconciliation remains the caller's responsibility.
    // Message-ID is platform-controlled and must not be supplied here.
    headers: { 'X-Joanne-Message-Key': body.idempotencyKey, 'Auto-Submitted': 'auto-generated' },
  };
}

async function readJson(request) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) {
    throw new MailInputError('Gebruik application/json.', 415, 'INVALID_CONTENT_TYPE');
  }
  const declared = request.headers.get('content-length');
  if (declared !== null && Number(declared) > MAIL_LIMITS.requestBytes) throw new MailInputError('Het mailverzoek is te groot.', 413, 'EMAIL_TOO_LARGE');
  if (!request.body) throw new MailInputError('Het mailverzoek ontbreekt.');
  const reader = request.body.getReader(), chunks = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > MAIL_LIMITS.requestBytes) {
        await reader.cancel();
        throw new MailInputError('Het mailverzoek is te groot.', 413, 'EMAIL_TOO_LARGE');
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(length); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try { return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); }
  catch { throw new MailInputError('Het mailverzoek bevat ongeldige JSON.'); }
}

const providerErrors = {
  E_SENDER_NOT_VERIFIED: [503, false, 'De afzender is nog niet toegestaan bij de maildienst.'],
  E_SENDER_DOMAIN_NOT_AVAILABLE: [503, false, 'Het verzenddomein is nog niet actief bij de maildienst.'],
  E_SENDER_DOMAIN_NOT_CONFIGURED: [503, false, 'Het verzenddomein is nog niet ingericht bij de maildienst.'],
  E_EMAIL_SENDING_NOT_READY: [503, true, 'De maildienst rondt de domeinactivatie nog af.'],
  E_RECIPIENT_NOT_ALLOWED: [403, false, 'Deze ontvanger is niet toegestaan door de mailconfiguratie.'],
  E_RECIPIENT_PLAN_RESTRICTED: [403, false, 'Het huidige mailabonnement staat deze ontvanger niet toe.'],
  E_RECIPIENT_SUPPRESSED: [422, false, 'De maildienst heeft verzending naar dit adres geblokkeerd.'],
  E_ACCOUNT_SUSPENDED: [503, false, 'Het mailaccount is gepauzeerd bij de provider.'],
  E_CONTENT_TOO_LARGE: [413, false, 'Het bericht is te groot voor de maildienst.'],
  E_DELIVERY_FAILED: [502, false, 'De maildienst kon het bericht niet afleveren. Controleer het adres en de providerstatus.'],
  E_RATE_LIMIT_EXCEEDED: [429, true, 'De maildienst verwerkt tijdelijk te veel berichten. Probeer later opnieuw.'],
  E_DAILY_LIMIT_EXCEEDED: [429, true, 'De dagelijkse verzendlimiet is bereikt. Probeer later opnieuw.'],
  E_INTERNAL_SERVER_ERROR: [503, true, 'De maildienst is tijdelijk niet beschikbaar.'],
};
const providerValidation = new Set([
  'E_VALIDATION_ERROR', 'E_FIELD_MISSING', 'E_TOO_MANY_RECIPIENTS', 'E_TOO_MANY_ATTACHMENTS',
  'E_HEADER_NOT_ALLOWED', 'E_HEADER_USE_API_FIELD', 'E_HEADER_VALUE_INVALID', 'E_HEADER_VALUE_TOO_LONG',
  'E_HEADER_NAME_INVALID', 'E_HEADERS_TOO_LARGE', 'E_HEADERS_TOO_MANY',
]);

function providerFailure(error) {
  const code = error?.code;
  if (typeof code === 'string' && Object.hasOwn(providerErrors, code)) {
    const [status, retryable, message] = providerErrors[code];
    return json({ error: message, code, status: 'failed', retryable }, status);
  }
  if (providerValidation.has(code) || error instanceof TypeError) {
    return json({ error: 'De maildienst accepteert de berichtopbouw niet.', code: providerValidation.has(code) ? code : 'EMAIL_PROVIDER_VALIDATION', status: 'failed', retryable: false }, 400);
  }
  // A transport exception or incomplete response may occur after acceptance.
  // Do not turn that uncertainty into a success or an automatic retry promise.
  return json({ error: 'De maildienst gaf geen geldige ontvangstbevestiging. Controleer de providerstatus voordat u opnieuw verzendt.', code: 'EMAIL_STATUS_UNKNOWN', status: 'unknown', retryable: false }, 502);
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === '/health') {
      if (request.method !== 'GET') return json({ error: 'Gebruik GET.' }, 405, { Allow: 'GET' });
      // Binding presence only: this does not verify domain, plan or delivery.
      return json({ configured: hasBinding(env) });
    }
    if (path !== '/send') return json({ error: 'Niet gevonden.' }, 404);
    if (request.method !== 'POST') return json({ error: 'Gebruik POST.' }, 405, { Allow: 'POST' });
    if (!hasBinding(env)) return json({ error: 'De mailbinding is nog niet beschikbaar.', code: 'EMAIL_NOT_CONFIGURED', status: 'failed', retryable: false }, 503);
    let message;
    try { message = buildMessage(await readJson(request)); }
    catch (error) {
      if (error instanceof MailInputError) return json({ error: error.message, code: error.code, status: 'failed', retryable: false }, error.status);
      return json({ error: 'Het mailverzoek kon niet worden gelezen.', code: 'INVALID_EMAIL_MESSAGE', status: 'failed', retryable: false }, 400);
    }
    try {
      const result = await env.EMAIL.send(message);
      if (typeof result?.messageId !== 'string' || !result.messageId.trim() || result.messageId.length > 998 || controls.test(result.messageId)) {
        return providerFailure();
      }
      return json({ id: result.messageId, status: 'accepted' }, 202);
    } catch (error) { return providerFailure(error); }
  },
};
