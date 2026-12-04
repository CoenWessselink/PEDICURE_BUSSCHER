import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import redirect from '../server/domain-redirect.js';

const canonical = 'https://joannebusscherpedicure.nl';
const readConfig = async name => JSON.parse(await readFile(new URL(`../${name}`, import.meta.url), 'utf8'));

test('the actual redirect handler makes HTTP and HTTPS www requests permanent with path and query intact', async () => {
  for (const scheme of ['http', 'https']) {
    for (const path of ['/', '/behandelingen', '/voet%20verzorging/?bron=website&keuze=&keuze=2']) {
      const response = await redirect.fetch(new Request(`${scheme}://www.joannebusscherpedicure.nl${path}`));
      assert.equal(response.status, 308);
      assert.equal(response.headers.get('Location'), `${canonical}${path}`);
      assert.equal(response.headers.get('Strict-Transport-Security'), 'max-age=2592000');
      assert.equal(await response.text(), '');
    }
  }
});

test('all HTTP methods receive 308 so redirects preserve methods and bodies', async () => {
  for (const method of ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) {
    const options = { method };
    if (!['GET', 'HEAD'].includes(method)) options.body = 'test-payload';
    const request = new Request('https://www.joannebusscherpedicure.nl/api/public/appointments?keuze=1', options);
    const response = await redirect.fetch(request);
    assert.equal(response.status, 308, method);
    assert.equal(response.headers.get('Location'), `${canonical}/api/public/appointments?keuze=1`);
    assert.equal(request.bodyUsed, false, 'redirects do not read or forward request data themselves');
  }
});

test('foreign hosts, lookalike domains and nonstandard ports cannot use the redirect', async () => {
  for (const url of [
    'https://joannebusscherpedicure.nl/',
    'https://example.test/?host=www.joannebusscherpedicure.nl',
    'https://www.joannebusscherpedicure.nl.example.test/',
    'https://extra.www.joannebusscherpedicure.nl/',
    'https://www.joannebusscherpedicure.nl:8443/',
    'https://www.joannebusscherpedicure.nl./',
    'ftp://www.joannebusscherpedicure.nl/',
  ]) {
    const response = await redirect.fetch(new Request(url));
    assert.equal(response.status, 404, url);
    assert.equal(response.headers.get('Location'), null, url);
  }
  const normalized = await redirect.fetch(new Request('https://WWW.JOANNEBUSSCHERPEDICURE.NL:443/contact'));
  assert.equal(normalized.status, 308);
  assert.equal(normalized.headers.get('Location'), `${canonical}/contact`);
});

test('authority-shaped paths and redirect parameters cannot change the destination origin', async () => {
  for (const path of [
    '//example.test/path?next=https://example.test',
    '/%2F%2Fexample.test/path',
    '/contact?url=https%3A%2F%2Fexample.test%2F&redirect=//example.test',
    '/%0D%0ALocation%3Ahttps%3A%2F%2Fexample.test/',
  ]) {
    const response = await redirect.fetch(new Request(`https://www.joannebusscherpedicure.nl${path}`));
    assert.equal(response.status, 308);
    const location = response.headers.get('Location');
    assert.equal(location, `${canonical}${path}`);
    assert.equal(new URL(location).origin, canonical);
    assert.doesNotMatch(location, /[\r\n]/);
  }
});

test('redirect deployment is restricted to the existing www host and specified zone', async () => {
  const config = await readConfig('wrangler.redirect.jsonc');
  assert.equal(config.name, 'joanne-praktijk-domein');
  assert.equal(config.main, 'server/domain-redirect.js');
  assert.equal(config.workers_dev, false);
  assert.equal(config.preview_urls, false);
  assert.deepEqual(config.routes, [{
    pattern: 'www.joannebusscherpedicure.nl/*',
    zone_id: 'c053c50e1ddd0289c368552a0bd84f2e',
  }]);
});

test('scheduler remains a private fifteen-minute production cron with invocation logging only', async () => {
  const config = await readConfig('wrangler.scheduler.jsonc');
  assert.equal(config.name, 'joanne-praktijk-herinneringen');
  assert.equal(config.main, 'server/scheduler.js');
  assert.equal(config.workers_dev, false);
  assert.equal(config.preview_urls, false);
  assert.deepEqual(config.triggers, { crons: ['*/15 * * * *'] });
  assert.deepEqual(config.vars, { PRACTICE_ORIGIN: canonical });
  assert.equal(config.observability.enabled, true);
  assert.equal(config.observability.logs.enabled, true);
  assert.equal(config.observability.logs.invocation_logs, true);
  assert.equal(config.observability.traces.enabled, false);
  assert.equal(config.routes, undefined);
});
