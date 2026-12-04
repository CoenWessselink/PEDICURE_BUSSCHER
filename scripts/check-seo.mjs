// Read-only release checks against the actual Cloudflare edge response.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { PAGE_META, PRIVATE_PATHS, SITE_ORIGIN, canonicalPath, canonicalUrl, pageSeo, structuredDataJson } from '../src/seo.js';

const [target, expectedSha, environment = 'preview'] = process.argv.slice(2);
if (!target || !expectedSha || !['preview', 'production'].includes(environment)) throw new Error('Usage: node scripts/check-seo.mjs <origin> <commit-sha> [preview|production]');
const origin = new URL(target).origin;
const escape = text => text.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const decode = text => text.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const attrs = tag => Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*["']([^"']*)["']/g)].map(([, name, value]) => [name, decode(value)]));
const tagValues = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'gi'))].map(match => attrs(match[0]));
const meta = (html, key, attr = 'name') => tagValues(html, 'meta').filter(tag => tag[attr] === key).map(tag => tag.content);
const canonicals = html => tagValues(html, 'link').filter(tag => tag.rel === 'canonical').map(tag => tag.href);
const graphText = html => [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map(match => match[1]);
async function get(path) {
  const response = await fetch(`${origin}${path}`, { redirect: 'manual', signal: AbortSignal.timeout(20000) });
  return { response, body: await response.text() };
}

let documents = 0;
for (const path of Object.keys(PAGE_META)) {
  const page = pageSeo(path);
  const { response, body } = await get(canonicalPath(path));
  assert.equal(response.status, 200, `${path}: direct document status`);
  assert.match(response.headers.get('content-type') || '', /text\/html/, `${path}: HTML response`);
  assert.ok(body.includes(`<title>${escape(page.title)}</title>`), `${path}: shared title`);
  assert.deepEqual(meta(body, 'description'), [page.description], `${path}: one shared description`);
  assert.deepEqual(meta(body, 'robots'), [page.robots], `${path}: indexing directive`);
  assert.deepEqual(canonicals(body), [page.canonical], `${path}: final canonical URL`);
  assert.ok(body.includes(`<h1>${escape(page.heading)}</h1>`), `${path}: useful heading before JavaScript`);
  assert.deepEqual(meta(body, 'og:url', 'property'), [page.canonical], `${path}: social URL`);
  assert.deepEqual(meta(body, 'og:title', 'property'), [page.title], `${path}: social title`);
  assert.deepEqual(meta(body, 'twitter:description'), [page.description], `${path}: social description`);
  const json = structuredDataJson(path);
  assert.deepEqual(graphText(body), json ? [json] : [], `${path}: shared structured data`);
  if (json) assert.ok(response.headers.get('content-security-policy')?.includes(`'sha256-${createHash('sha256').update(json).digest('base64')}'`), `${path}: JSON-LD CSP authorization`);
  const robotHeader = response.headers.get('x-robots-tag') || '';
  if (PRIVATE_PATHS.includes(path) || environment === 'preview') assert.match(robotHeader, /noindex/i, `${path}: private/preview noindex header`);
  else assert.doesNotMatch(robotHeader, /noindex/i, `${path}: production page may be indexed`);
  if (path === '/') {
    const script = tagValues(body, 'script').find(tag => tag.type === 'module' && tag.src)?.src;
    assert.ok(script?.startsWith('/assets/'), 'bundled client entry');
    const asset = await get(script);
    assert.equal(asset.response.status, 200, 'client bundle available');
    assert.match(asset.response.headers.get('content-type') || '', /javascript/, 'client bundle is JavaScript');
  }
  documents++;
}

for (const path of ['/contact', '/pedicure-borne-omgeving', '/afspraak?bezoek=eerste', '/beheer?view=calendar']) {
  const { response } = await get(path);
  assert.ok([301, 308].includes(response.status), `${path}: permanent normalization`);
  assert.equal(new URL(response.headers.get('location'), origin).href, `${origin}${canonicalPath(path)}`, `${path}: query survives redirect`);
}
const queryPage = await get('/beheer/?view=calendar');
assert.equal(queryPage.response.status, 200, 'admin query navigation remains available');
assert.deepEqual(meta(queryPage.body, 'robots'), ['noindex,nofollow']);

for (const path of [`/seo-check-absent-${expectedSha.slice(0, 10)}/`, `/seo-check-absent-${expectedSha.slice(0, 10)}/deep/page/`, `/assets/absent-${expectedSha.slice(0, 10)}.js`]) {
  const { response, body } = await get(path);
  assert.equal(response.status, 404, `${path}: real HTTP 404`);
  assert.deepEqual(canonicals(body), [], `${path}: no false canonical`);
  assert.deepEqual(graphText(body), [], `${path}: no misleading business graph`);
  assert.deepEqual(meta(body, 'robots'), ['noindex,nofollow'], `${path}: noindex error page`);
}
const sitemap = await get('/sitemap.xml');
assert.equal(sitemap.response.status, 200);
assert.deepEqual([...sitemap.body.matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1]).sort(), Object.keys(PAGE_META).filter(path => !PRIVATE_PATHS.includes(path)).map(canonicalUrl).sort());
const robots = await get('/robots.txt');
assert.equal(robots.response.status, 200);
assert.ok(robots.body.includes('Allow: /api/public/config$'));
assert.ok(robots.body.includes('Disallow: /api/'));
assert.ok(robots.body.includes(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`));
const health = await get('/api/health');
assert.equal(health.response.status, 200);
assert.deepEqual(JSON.parse(health.body), { ok: true, version: expectedSha, environment });
const config = await get('/api/public/config');
assert.equal(config.response.status, 200);
assert.match(config.response.headers.get('x-robots-tag') || '', /noindex/i);
assert.ok(Array.isArray(JSON.parse(config.body).services), 'public live treatment data is available');
const privateApi = await get('/api/admin/clients');
assert.equal(privateApi.response.status, 401, 'customer data still requires authentication');
console.log(JSON.stringify({ ok: true, environment, origin, sha: expectedSha, documents, sitemapEntries: documents - PRIVATE_PATHS.length, checks: ['initial HTML and metadata', 'CSP and structured data', 'private and preview noindex', 'permanent URL redirects with queries', 'real shallow/deep/asset 404', 'sitemap and public rendering access', 'client bundle', 'version and protected API'] }, null, 2));
