/** Render the real React tree without effects, a browser or API requests. */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import { SITE_ORIGIN, PAGE_META, LOCAL_COPY, LOCAL_FAQ, REGIONAL_GUIDES, REGION_HEADING, regionalRoute, CARE_PAGE_PATH, canonicalPath, normalizePath } from '../src/seo.js';

const require = createRequire(import.meta.url);
const contentPaths = ['/', '/behandelingen', '/eerste-afspraak', '/tarieven', '/over-joanne', '/contact', '/pedicure-borne-omgeving', '/privacy', '/voorwaarden', CARE_PAGE_PATH, ...Object.keys(REGIONAL_GUIDES)];
let temporaryDirectory, bundleFile, renderPublic;

before(async () => {
  temporaryDirectory = await mkdtemp(join(tmpdir(), 'joanne-public-render-'));
  bundleFile = join(temporaryDirectory, 'public-render.cjs');
  // Bundle React and its server renderer together, avoiding duplicate React
  // instances and dependency resolution from the temporary directory.
  await build({
    stdin: {
      contents: `import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import PublicApp from './PublicApp.jsx';
export const renderPublic = () => renderToStaticMarkup(React.createElement(PublicApp));`,
      resolveDir: fileURLToPath(new URL('../src/', import.meta.url)),
      sourcefile: 'public-render-entry.js',
    },
    outfile: bundleFile, bundle: true, platform: 'node', format: 'cjs',
    target: 'node24', loader: { '.css': 'empty' },
    define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent',
  });
  ({ renderPublic } = require(bundleFile));
});

after(async () => {
  if (bundleFile) delete require.cache[bundleFile];
  if (temporaryDirectory) await rm(temporaryDirectory, { recursive: true, force: true });
});

function renderAt(path) {
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const previousFetch = Object.getOwnPropertyDescriptor(globalThis, 'fetch');
  let requests = 0;
  const browser = {
    location: new URL(path, SITE_ORIGIN),
    history: {
      state: null,
      replaceState(state, _title, destination) {
        this.state = state;
        browser.location = new URL(destination, browser.location);
      },
    },
  };
  Object.defineProperty(globalThis, 'window', { configurable: true, writable: true, value: browser });
  Object.defineProperty(globalThis, 'fetch', { configurable: true, writable: true, value: () => {
    requests++;
    throw new Error('Public render tests must not make API or network requests.');
  } });
  try {
    const html = renderPublic();
    assert.equal(requests, 0, 'React server rendering does not run API effects');
    return { html, location: browser.location.href };
  } finally {
    if (previousWindow) Object.defineProperty(globalThis, 'window', previousWindow);
    else delete globalThis.window;
    if (previousFetch) Object.defineProperty(globalThis, 'fetch', previousFetch);
    else delete globalThis.fetch;
  }
}

const decode = value => String(value).replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, entity) => {
  if (entity[0] === '#') return String.fromCodePoint(entity[1].toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : Number(entity.slice(1)));
  return ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" })[entity.toLowerCase()];
});
const textContent = html => decode(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
const headings = html => [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map(match => textContent(match[1]));
const hrefs = html => [...html.matchAll(/<a\b[^>]*\bhref=(['"])(.*?)\1/gi)].map(match => decode(match[2]));

for (const path of contentPaths) {
  test(`real React content at ${path} keeps the shared visible H1 and canonical navigation`, () => {
    const { html } = renderAt(canonicalPath(path));
    assert.deepEqual(headings(html), [PAGE_META[path][2]], 'React must not replace the prerendered heading with unrelated copy');
    const links = hrefs(html);
    assert.ok(links.includes('/contact/'), 'contact remains reachable');
    assert.ok(links.includes('/afspraak/'), 'booking remains reachable');
    for (const href of links) {
      if (href.startsWith('/') && !href.startsWith('//') && Object.hasOwn(PAGE_META, normalizePath(href))) {
        assert.equal(href, canonicalPath(href), `direct internal link: ${href}`);
      }
    }
    if (path === '/eerste-afspraak') {
      assert.ok(links.includes('/afspraak/?bezoek=eerste'), 'the canonical Link component preserves the first-visit query');
    }
  });
}

test('real home and regional React content retain the practical location copy and FAQ', () => {
  const home = renderAt('/').html;
  const regional = renderAt('/pedicure-borne-omgeving/').html;
  const homeText = textContent(home);
  const regionalText = textContent(regional);
  assert.ok(homeText.includes(LOCAL_COPY.homeHeading));
  assert.ok(homeText.includes(LOCAL_COPY.homeIntro));
  assert.ok(hrefs(home).includes('/pedicure-borne-omgeving/'));
  for (const copy of [LOCAL_COPY.regionIntro, LOCAL_COPY.visitText, LOCAL_COPY.locationText]) {
    assert.ok(regionalText.includes(copy), `visible regional content: ${copy}`);
  }
  for (const [question, answer] of LOCAL_FAQ) {
    assert.ok(regionalText.includes(question), question);
    assert.ok(regionalText.includes(answer), `answer to ${question}`);
  }
  assert.ok(regionalText.includes('Veldovenweg 17'));
  assert.ok(regionalText.includes('7621 GR Borne'));
});

test('React preserves the practice links and the home introduction after loading', () => {
  const main = path => renderAt(canonicalPath(path)).html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)[1];
  const home = main('/');
  for (const copy of [PAGE_META['/'][3], LOCAL_COPY.welcome, LOCAL_COPY.aftercare]) assert.ok(textContent(home).includes(copy));
  assert.ok(hrefs(home).includes('/joanne-busscher-pedicure.vcf'));
  for (const path of ['/pedicure-borne-omgeving', CARE_PAGE_PATH, ...Object.keys(REGIONAL_GUIDES)]) {
    const links = [...main(path).matchAll(/<a\b[^>]*href="\/"[^>]*>([\s\S]*?)<\/a>/g)];
    assert.ok(links.some(link => textContent(link[1]) === 'Uw pedicure in Borne'), path);
  }
});

test('the real initial React route migrates an old root anchor without losing its query', () => {
  const { html, location } = renderAt('/?bron=oude%2Bsite#contact');
  assert.equal(location, `${SITE_ORIGIN}/contact/?bron=oude%2Bsite`);
  assert.deepEqual(headings(html), [PAGE_META['/contact'][2]]);
});

test('real regional guides retain city-specific copy, route links and the only Borne practice address', () => {
  const hub = renderAt('/pedicure-borne-omgeving/').html;
  assert.ok(textContent(hub).includes(REGION_HEADING));
  for (const [path, guide] of Object.entries(REGIONAL_GUIDES)) {
    assert.ok(hrefs(hub).includes(canonicalPath(path)));
    const html = renderAt(canonicalPath(path)).html;
    const visible = textContent(html);
    for (const {title, paragraphs} of guide.sections) {
      assert.ok(visible.includes(title));
      for (const p of paragraphs) assert.ok(visible.includes(p));
    }
    for (const mode of ['driving','transit','bicycling']) assert.ok(hrefs(html).includes(regionalRoute(guide.city,mode)));
    assert.ok(visible.includes('Veldovenweg 17'));
    assert.ok(visible.includes('7621 GR Borne'));
  }
});

test('contextual visitor guidance and links are retained in the React page body, apart from the footer', async () => {
  const { VISIT_GUIDES, practiceMap } = await import('../src/seo.js');
  const pages = Object.keys(VISIT_GUIDES);
  assert.deepEqual(pages.sort(), ['/behandelingen', '/contact', '/eerste-afspraak', '/tarieven']);
  for (const [path, guide] of Object.entries(VISIT_GUIDES)) {
    const { html } = renderAt(canonicalPath(path));
    const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)[1];
    const visible = textContent(main);
    for (const copy of [guide.heading, ...guide.paragraphs]) assert.ok(visible.includes(copy), path + ' retains ' + copy);
    for (const [href, label] of guide.links) {
      assert.ok(visible.includes(label));
      assert.ok(hrefs(main).includes(canonicalPath(href)), path + ' → ' + href);
    }
    if (path === '/contact') assert.ok(hrefs(main).includes(practiceMap()));
  }
});
