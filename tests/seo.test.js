/** Checks the publishable output. Run npm run build before this suite. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import {
  SITE_ORIGIN, PUBLIC_PRACTICE, PAGE_META, PRIVATE_PATHS,
  LOCAL_PAGE_PATH, LOCAL_COPY, LOCAL_FAQ, CARE_PAGE_PATH, CARE_SECTIONS, CARE_FAQ, CARE_TEASER, REGIONAL_GUIDES, REGION_HEADING, regionalRoute, SOCIAL_IMAGE, SOCIAL_IMAGE_ALT,
  normalizePath, canonicalPath, canonicalUrl, legacyPublicPath,
  pageSeo, structuredData, structuredDataJson,
} from '../src/seo.js';

const readOutput = name => readFile(new URL(`../dist/${name}`, import.meta.url), 'utf8');
const readPage = path => readOutput(path === '/' ? 'index.html' : `${path.slice(1)}/index.html`);
const publicPaths = Object.keys(PAGE_META).filter(path => !PRIVATE_PATHS.includes(path));
const decode = value => String(value).replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|#39);/gi, (_, entity) => {
  if (entity[0] === '#') return String.fromCodePoint(entity[1].toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : Number(entity.slice(1)));
  return ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" })[entity.toLowerCase()];
});
const textContent = html => decode(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
function attributes(source) {
  return Object.fromEntries([...source.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g)]
    .map(match => [match[1].toLowerCase(), decode(match[2] ?? match[3] ?? match[4])]));
}
function tags(html, name) {
  return [...html.matchAll(new RegExp(`<${name}\\b([^>]*)>`, 'gi'))].map(match => attributes(match[1]));
}
function elements(html, name) {
  return [...html.matchAll(new RegExp(`<${name}\\b([^>]*)>([\\s\\S]*?)<\\/${name}>`, 'gi'))]
    .map(match => ({ attributes: attributes(match[1]), content: match[2] }));
}
function head(html) {
  const heads = elements(html, 'head');
  assert.equal(heads.length, 1, 'the output has exactly one document head');
  return heads[0].content;
}
function meta(html, attribute, key) {
  const matches = tags(head(html), 'meta').filter(tag => tag[attribute] === key);
  assert.equal(matches.length, 1, `exactly one meta[${attribute}="${key}"]`);
  return matches[0].content;
}
const canonicals = html => tags(head(html), 'link').filter(tag => tag.rel === 'canonical');
const jsonScripts = html => elements(head(html), 'script').filter(tag => tag.attributes.type === 'application/ld+json');
const hrefs = html => tags(html, 'a').map(tag => tag.href).filter(Boolean);
const robotsTokens = value => value.split(',').map(token => token.trim().toLowerCase());

for (const path of Object.keys(PAGE_META)) {
  test(`built ${path} has one consistent title, description, canonical, H1 and social metadata`, async () => {
    const html = await readPage(path);
    const page = pageSeo(path);
    const titles = elements(head(html), 'title');
    const headings = elements(html, 'h1');
    assert.equal(titles.length, 1, 'the template title must be replaced, not appended');
    assert.equal(textContent(titles[0].content), page.title);
    assert.equal(meta(html, 'name', 'description'), page.description);
    assert.deepEqual(canonicals(html).map(tag => tag.href), [page.canonical]);
    assert.equal(headings.length, 1, 'a useful main heading exists before JavaScript');
    assert.equal(textContent(headings[0].content), page.heading);
    assert.equal(meta(html, 'name', 'robots'), page.robots);
    for (const [key, expected] of Object.entries({
      'og:title': page.title, 'og:description': page.description, 'og:url': page.canonical,
      'og:type': 'website', 'og:locale': 'nl_NL', 'og:site_name': PUBLIC_PRACTICE.name,
      'og:image': SOCIAL_IMAGE, 'og:image:alt': SOCIAL_IMAGE_ALT,
    })) assert.equal(meta(html, 'property', key), expected, key);
    for (const [key, expected] of Object.entries({
      'twitter:title': page.title, 'twitter:description': page.description,
      'twitter:card': 'summary', 'twitter:image': SOCIAL_IMAGE, 'twitter:image:alt': SOCIAL_IMAGE_ALT,
    })) assert.equal(meta(html, 'name', key), expected, key);
    assert.match(html, /<html\b[^>]*\blang=["']nl(?:-NL)?["']/i);
  });
}

for (const path of publicPaths) {
  test(`built ${path} has route-specific structured data authorized by its actual CSP hash`, async () => {
    const [html, headers] = await Promise.all([readPage(path), readOutput('_headers')]);
    const scripts = jsonScripts(html);
    assert.equal(scripts.length, 1, 'old template or route graphs must not accumulate');
    const source = scripts[0].content;
    assert.equal(source, structuredDataJson(path), 'build and browser must serialize the same JSON-LD');
    const data = JSON.parse(source);
    assert.deepEqual(data, structuredData(path));
    assert.equal(data['@context'], 'https://schema.org');
    const graph = data['@graph'];
    const typed = type => graph.filter(item => item['@type'] === type);
    assert.equal(typed('HealthAndBeautyBusiness').length, 1);
    assert.equal(typed('WebSite').length, 1);
    assert.equal(typed('WebPage').length, 1);
    assert.equal(new Set(graph.map(item => item['@id'])).size, graph.length, 'graph identifiers are unique');
    const page = typed('WebPage')[0];
    assert.equal(page.url, canonicalUrl(path));
    assert.equal(page['@id'], `${canonicalUrl(path)}#webpage`);
    assert.equal(page.name, textContent(elements(head(html), 'title')[0].content));
    assert.equal(page.description, meta(html, 'name', 'description'));
    const breadcrumbs = typed('BreadcrumbList');
    assert.equal(breadcrumbs.length, path === '/' ? 0 : 1);
    if (path !== '/') {
      assert.deepEqual(breadcrumbs[0].itemListElement.map(item => [item.position, item.item]), [[1, `${SITE_ORIGIN}/`], [2, canonicalUrl(path)]]);
      assert.equal(breadcrumbs[0].itemListElement.at(-1).name, textContent(elements(html, 'h1')[0].content));
    }
    const csp = headers.match(/^\s*Content-Security-Policy:\s*(.+)$/mi)?.[1];
    assert.ok(csp, 'the deployable headers include a CSP');
    const scriptPolicy = csp.split(';').map(directive => directive.trim()).find(directive => directive.startsWith('script-src '));
    assert.ok(scriptPolicy, 'a script-src policy is present');
    const hash = `'sha256-${createHash('sha256').update(source).digest('base64')}'`;
    assert.ok(scriptPolicy.split(/\s+/).includes(hash), 'hash the actual inline bytes, not a separately formatted graph');
  });
}

test('private entry pages stay noindex, contain no structured data and have matching response-header rules', async () => {
  const headers = await readOutput('_headers');
  const blocks = [];
  for (const line of headers.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (!/^\s/.test(line)) blocks.push({ path: line.trim(), lines: [] });
    else blocks.at(-1)?.lines.push(line.trim());
  }
  for (const path of ['/beheer', '/mijn-afspraak']) {
    const html = await readPage(path);
    assert.deepEqual(robotsTokens(meta(html, 'name', 'robots')), ['noindex', 'nofollow']);
    assert.equal(jsonScripts(html).length, 0);
    for (const requestedPath of [path, `${path}/`]) {
      const applicable = blocks.filter(block => new RegExp(`^${block.path.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`).test(requestedPath));
      const directive = applicable.flatMap(block => block.lines).find(line => /^X-Robots-Tag:/i.test(line));
      assert.ok(directive, `${requestedPath} has a response-header noindex rule`);
      assert.deepEqual(robotsTokens(directive.replace(/^X-Robots-Tag:\s*/i, '')), ['noindex', 'nofollow']);
    }
  }
});

test('sitemap contains each indexable built page once, in the same canonical form', async () => {
  const sitemap = await readOutput('sitemap.xml');
  const locations = elements(sitemap, 'loc').map(item => decode(item.content.trim()));
  assert.deepEqual([...locations].sort(), publicPaths.map(canonicalUrl).sort());
  assert.equal(new Set(locations).size, locations.length);
  assert.ok(locations.includes(`${SITE_ORIGIN}/pedicure-borne-omgeving/`));
  for (const location of locations) {
    const url = new URL(location);
    assert.equal(url.origin, SITE_ORIGIN);
    assert.equal(url.search, '');
    assert.equal(url.hash, '');
    assert.ok(url.pathname.endsWith('/'), location);
    assert.equal(canonicals(await readPage(normalizePath(url.pathname)))[0].href, location);
  }
});

test('robots allows public configuration while excluding other API paths and leaving noindex pages crawlable', async () => {
  const robots = await readOutput('robots.txt');
  assert.match(robots, /^User-agent:\s*\*\s*$/mi);
  assert.match(robots, /^Allow:\s*\/api\/public\/config\$\s*$/mi);
  assert.match(robots, /^Disallow:\s*\/api\/\s*$/mi);
  assert.doesNotMatch(robots, /^Disallow:\s*\/(?:beheer|mijn-afspraak)/mi);
  assert.ok(robots.split(/\r?\n/).includes(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`));
});

test('built navigation links use canonical slashes without dropping booking query parameters', async () => {
  let bookingQuerySeen = false;
  for (const path of publicPaths) {
    for (const href of hrefs(await readPage(path))) {
      if (!href.startsWith('/') || href.startsWith('//') || !Object.hasOwn(PAGE_META, normalizePath(href))) continue;
      assert.equal(href, canonicalPath(href), `${path} links directly to the chosen canonical path: ${href}`);
      if (href.startsWith('/afspraak/?')) bookingQuerySeen = true;
    }
  }
  assert.ok(bookingQuerySeen, 'treatment/visit links keep their useful booking parameters');
});

test('Twente has one canonical page, two short redirects and a place in the main menu', async () => {
  const target = canonicalPath(LOCAL_PAGE_PATH);
  const rules = (await readOutput('_redirects')).trim().split(/\r?\n/);
  for (const alias of ['/pedicure-twente', '/pedicure-twente/']) {
    assert.ok(rules.includes(`${alias} ${target} 301`));
  }
  assert.ok(!(await readOutput('sitemap.xml')).includes('/pedicure-twente'));
  for (const path of publicPaths) {
    const nav = elements(await readPage(path), 'nav')[0].content;
    assert.equal(hrefs(nav).filter(link => link === target).length, 1, path);
    assert.ok(textContent(nav).includes('Twente'));
  }
  const main = elements(await readPage(LOCAL_PAGE_PATH), 'main')[0].content;
  for (const mode of ['driving', 'bicycling', 'transit']) {
    const link = regionalRoute(null, mode);
    assert.ok(!new URL(link).searchParams.has('origin'));
    assert.ok(hrefs(main).includes(link));
  }
  assert.ok(hrefs(main).includes(regionalRoute('Station Borne','walking')));
  for (const copy of [LOCAL_COPY.visitText, LOCAL_COPY.returnText, LOCAL_COPY.timingText]) assert.ok(textContent(main).includes(copy));
});

test('local discovery content exists in initial HTML and refers to one real practice in Borne', async () => {
  const [home, regional] = await Promise.all([readPage('/'), readPage(LOCAL_PAGE_PATH)]);
  const homeText = textContent(elements(home, 'body')[0].content);
  const regionalText = textContent(elements(regional, 'body')[0].content);
  assert.ok(homeText.includes(LOCAL_COPY.homeHeading));
  assert.ok(homeText.includes(LOCAL_COPY.homeIntro));
  assert.ok(hrefs(home).includes('/pedicure-borne-omgeving/'));
  for (const place of ['Borne', 'Hertme', 'Zenderen', 'Hengelo', 'Delden']) assert.ok(regionalText.includes(place), place);
  for (const value of ['Veldovenweg 17', '7621 GR']) assert.ok(regionalText.includes(value), value);
  for (const [question, answer] of LOCAL_FAQ) {
    assert.ok(regionalText.includes(question), `visible local question: ${question}`);
    assert.ok(regionalText.includes(answer), `visible local answer: ${question}`);
  }
  const graph = JSON.parse(jsonScripts(regional)[0].content)['@graph'];
  const businesses = graph.filter(item => item['@type'] === 'HealthAndBeautyBusiness');
  assert.equal(businesses.length, 1, 'nearby place names do not create fictitious branch offices');
  assert.equal(businesses[0].address.addressLocality, 'Borne');
  assert.equal(businesses[0].address.streetAddress, 'Veldovenweg 17');
});

test('the Borne practice and Twente travel guide have distinct destinations before JavaScript', async () => {
  const home = await readPage('/');
  const main = elements(home, 'main')[0].content;
  assert.match(pageSeo('/').title, /^Pedicure Borne\b/);
  assert.match(pageSeo(LOCAL_PAGE_PATH).heading, /Twente/);
  for (const copy of [LOCAL_COPY.welcome, LOCAL_COPY.aftercare, 'voorkeursdagen']) assert.ok(textContent(main).includes(copy));
  assert.ok(hrefs(main).includes('/joanne-busscher-pedicure.vcf'));
  const graph = JSON.parse(jsonScripts(home)[0].content)['@graph'];
  const business = graph.find(node => node['@type'] === 'HealthAndBeautyBusiness');
  assert.equal(graph.find(node => node['@type'] === 'WebPage').mainEntity['@id'], business['@id']);
  assert.equal(business.url, canonicalUrl('/'));
  assert.ok(elements(main, 'a').some(a => a.attributes.href === canonicalPath(LOCAL_PAGE_PATH) && textContent(a.content) === 'Pedicure in Twente'));
  for (const path of [LOCAL_PAGE_PATH, CARE_PAGE_PATH, ...Object.keys(REGIONAL_GUIDES)]) {
    const html = await readPage(path);
    const links = elements(elements(html, 'main')[0].content, 'a');
    assert.ok(links.some(a => a.attributes.href === '/' && textContent(a.content) === 'Uw pedicure in Borne'), path);
    assert.equal(canonicals(html)[0].href, canonicalUrl(path));
  }
});

test('the deployable top-level 404 is a noindex error page with useful links and no homepage SEO', async () => {
  // Cloudflare supplies the HTTP 404 status for this artifact; live status is checked after deployment.
  const html = await readOutput('404.html');
  assert.equal(textContent(elements(head(html), 'title')[0].content), pageSeo('/onbekende-pagina').title);
  assert.deepEqual(robotsTokens(meta(html, 'name', 'robots')), ['noindex', 'nofollow']);
  assert.equal(elements(html, 'h1').length, 1);
  assert.match(textContent(elements(html, 'h1')[0].content), /niet gevonden/i);
  assert.equal(canonicals(html).length, 0);
  assert.equal(jsonScripts(html).length, 0);
  assert.equal(tags(head(html), 'meta').filter(tag => tag.property?.startsWith('og:') || tag.name?.startsWith('twitter:')).length, 0);
  const links = hrefs(html);
  assert.ok(links.includes('/'), 'return-home link');
  assert.ok(links.some(link => ['/contact/', '/behandelingen/', '/afspraak/'].includes(link)), 'a useful alternative destination');
});

test('canonical normalization preserves exact query strings and private token fragments', () => {
  for (const [input, expected] of [
    ['/contact', '/contact/'],
    ['/contact///?bron=a%2Bb&bron=2#route', '/contact/?bron=a%2Bb&bron=2#route'],
    ['/afspraak?behandeling=eerste%2Fintake&bezoek=eerste#controle', '/afspraak/?behandeling=eerste%2Fintake&bezoek=eerste#controle'],
    ['/beheer#setup=synthetic%2Btest-token', '/beheer/#setup=synthetic%2Btest-token'],
    ['/beheer?view=settings&section=data#reset=synthetic-token', '/beheer/?view=settings&section=data#reset=synthetic-token'],
    ['/mijn-afspraak?token=synthetic-token#contact', '/mijn-afspraak/?token=synthetic-token#contact'],
    ['/?bron=website#contact', '/?bron=website#contact'],
    ['/onbekend?token=synthetic#setup=test', '/onbekend?token=synthetic#setup=test'],
    ['//example.test/contact?next=1#token', '//example.test/contact?next=1#token'],
    ['https://example.test/contact?next=1#token', 'https://example.test/contact?next=1#token'],
  ]) assert.equal(canonicalPath(input), expected, input);
  assert.equal(canonicalUrl('/contact/?bron=mail#route'), `${SITE_ORIGIN}/contact/`, 'SEO canonical omits incidental parameters');
  assert.equal(canonicalUrl('/onbekend'), null, 'unknown URLs never claim the homepage canonical');
});

test('legacy anchor redirects are limited to recognized root fragments and never alter authentication links', () => {
  assert.equal(legacyPublicPath('/?bron=oud%2Bnieuw#contact'), '/contact/?bron=oud%2Bnieuw');
  assert.equal(legacyPublicPath('/#over'), '/over-joanne/');
  assert.equal(legacyPublicPath('/#home'), '/');
  for (const location of [
    '/#onbekend', '/#setup=synthetic-token', '/#reset=synthetic-token',
    '/beheer#contact', '/beheer/#setup=synthetic-token', '/beheer/?view=settings#reset=synthetic-token',
    '/mijn-afspraak?token=synthetic-token#contact', '/mijn-afspraak/#tarieven', '/contact/#home',
  ]) assert.equal(legacyPublicPath(location), null, location);
});

test('private and unknown route metadata cannot produce an indexable graph', () => {
  for (const path of ['/beheer/', '/mijn-afspraak/?token=synthetic-token', '/onbekend/', '/beheer/onbekend']) {
    const page = pageSeo(path);
    assert.equal(page.indexable, false, path);
    assert.equal(page.robots, 'noindex,nofollow', path);
    assert.equal(structuredData(path), null, path);
    assert.equal(structuredDataJson(path), null, path);
  }
  assert.equal(pageSeo('/onbekend/').canonical, null);
});

test('reguliere voetverzorging has distinct visible content, contextual internal links and a truthful service graph', async () => {
  const page = await readPage(CARE_PAGE_PATH);
  const body = textContent(elements(page, 'main')[0].content);
  for (const {title, paragraphs, links} of CARE_SECTIONS) {
    assert.ok(body.includes(title), title);
    for (const paragraph of paragraphs) assert.ok(body.includes(paragraph), paragraph);
    for (const [path] of links) assert.ok(hrefs(page).includes(canonicalPath(path)), path);
  }
  for (const [q,a] of CARE_FAQ) { assert.ok(body.includes(q)); assert.ok(body.includes(a)); }
  for (const path of ['/', '/behandelingen', LOCAL_PAGE_PATH]) {
    const source = await readPage(path);
    assert.ok(hrefs(source).includes(canonicalPath(CARE_PAGE_PATH)));
    assert.ok(textContent(source).includes(CARE_TEASER.heading));
  }
  const graph = JSON.parse(jsonScripts(page)[0].content)['@graph'];
  assert.equal(graph.find(item=>item['@type']==='Service').serviceType, 'Reguliere pedicure');
  assert.equal(graph.filter(item=>item['@type']==='HealthAndBeautyBusiness').length, 1);
  assert.doesNotMatch(body, /medisch(?:e)? pedicure|diabetische voet|geneest|zorgverzekering/i);
});

test('regional destination guides expose useful travel and booking links without claiming extra practices', async () => {
  const hub = await readPage(LOCAL_PAGE_PATH);
  assert.ok(textContent(hub).includes(REGION_HEADING));
  for (const [path, guide] of Object.entries(REGIONAL_GUIDES)) {
    assert.ok(hrefs(hub).includes(canonicalPath(path)));
    const html = await readPage(path);
    const body = textContent(elements(html, 'main')[0].content);
    for (const {title, paragraphs, links} of guide.sections) {
      assert.ok(body.includes(title), title);
      for (const paragraph of paragraphs) assert.ok(body.includes(paragraph), paragraph);
      for (const [url] of links || []) assert.ok(hrefs(html).includes(canonicalPath(url)), url);
    }
    for (const mode of ['driving', 'transit', 'bicycling']) assert.ok(hrefs(html).includes(regionalRoute(guide.city, mode)));
    assert.ok(hrefs(html).includes(canonicalPath(LOCAL_PAGE_PATH)));
    const businesses = JSON.parse(jsonScripts(html)[0].content)['@graph'].filter(item=>item['@type']==='HealthAndBeautyBusiness');
    assert.equal(businesses.length,1);
    assert.equal(businesses[0].address.addressLocality,'Borne');
    assert.doesNotMatch(body,/medisch(?:e)? pedicure|geneest|zorgverzekering/i);
  }
});

test('regional descriptions are concise and name the actual destination in Borne', async () => {
  for (const [path, guide] of Object.entries(REGIONAL_GUIDES)) {
    const city = guide.city.split(',')[0];
    const summary = meta(await readPage(path), 'name', 'description');
    assert.ok(summary.length <= 160);
    assert.ok(summary.includes(city) && summary.includes('Borne'));
  }
});

test('static visitor guides keep practical links in the main content, and the map refers to one real address', async () => {
  const { VISIT_GUIDES, practiceMap } = await import('../src/seo.js');
  for (const [path, guide] of Object.entries(VISIT_GUIDES)) {
    const html = await readPage(path);
    const main = elements(html, 'main')[0].content;
    for (const value of [guide.heading, ...guide.paragraphs]) assert.ok(textContent(main).includes(value));
    for (const [target, label] of guide.links) {
      assert.ok(hrefs(main).includes(canonicalPath(target)), path + ' → ' + target);
      assert.ok(textContent(main).includes(label));
    }
    const graph = JSON.parse(jsonScripts(html)[0].content)['@graph'];
    const offices = graph.filter(node => node['@type'] === 'HealthAndBeautyBusiness');
    assert.equal(offices.length, 1);
    const map = new URL(offices[0].hasMap);
    assert.equal(map.origin, 'https://www.google.com');
    assert.equal(map.searchParams.get('query'), 'Veldovenweg 17 7621 GR Borne');
    if (path === '/contact') assert.ok(hrefs(main).includes(practiceMap()));
  }
});

test('Borne visit pages link prices, directions and booking from the content itself', async () => {
  const local = ['/', '/tarieven', '/contact', '/afspraak', '/over-joanne', '/eerste-afspraak'];
  for (const path of local) {
    const html = await readPage(path);
    const main = elements(html, 'main')[0].content;
    for (const to of ['/tarieven', '/contact']) {
      if (path !== to) assert.ok(hrefs(main).includes(canonicalPath(to)), path + ' links to ' + to);
    }
    const graph = JSON.parse(jsonScripts(html)[0].content)['@graph'];
    const practice = graph.find(node => node['@type'] === 'HealthAndBeautyBusiness');
    assert.equal(practice.contactPoint.telephone, practice.telephone);
    assert.equal(practice.contactPoint.url, canonicalUrl('/contact'));
    assert.equal(practice.potentialAction.target, canonicalUrl('/afspraak'));
    assert.equal(practice.address.addressLocality, PUBLIC_PRACTICE.city);
    assert.ok(pageSeo(path).description.length <= 160);
  }
  const sitemap = await readOutput('sitemap.xml');
  const dated = elements(sitemap, 'url').filter(node => node.content.includes('<lastmod>'));
  assert.ok(dated.length && dated.length < publicPaths.length);
  assert.ok(dated.every(node => /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/.test(node.content)));
});

test('all six origin pages have unique copy, valid routes and a single service in Borne', async () => {
  const { guideRoutes, VILLAGE_ROUTES } = await import('../src/seo.js');
  const pages = ['hengelo','almelo','delden','oldenzaal','enschede','wierden'].map(city => '/pedicure-nabij-' + city);
  const guides = pages.map(path => REGIONAL_GUIDES[path]);
  for (const index of [0,1,2,3]) assert.equal(new Set(guides.map(g => g.meta[index])).size, pages.length);
  const home = elements(await readPage('/'), 'main')[0].content;
  const region = elements(await readPage(LOCAL_PAGE_PATH), 'main')[0].content;
  for (const path of pages) {
    const guide = REGIONAL_GUIDES[path];
    const main = elements(await readPage(path), 'main')[0].content;
    for (const page of [home, region]) assert.ok(hrefs(page).includes(canonicalPath(path)), path);
    const routes = guideRoutes(guide);
    assert.equal(new Set(routes.map(r => r.href)).size, 4);
    for (const { href } of routes) {
      assert.ok(hrefs(main).includes(href), href);
      const url = new URL(href);
      assert.equal(url.searchParams.get('destination'), 'Veldovenweg 17, 7621 GR Borne, Nederland');
      assert.ok(url.searchParams.get('origin').includes(guide.city.split(',')[0]), path);
    }
    for (const pair of guide.faq) for (const phrase of pair) assert.ok(textContent(main).includes(phrase));
    const service = structuredData(path)['@graph'].find(item => item['@type'] === 'Service');
    assert.equal(service.availableChannel.serviceLocation['@id'], SITE_ORIGIN + '/#business');
    assert.ok(hrefs(main).includes('/tarieven/'));
    assert.ok(hrefs(main).some(link => link.startsWith('/afspraak/')));
  }
  for (const { places, mode } of VILLAGE_ROUTES) {
    for (const place of places) assert.ok(hrefs(region).includes(regionalRoute(place,mode)), place);
  }
});
