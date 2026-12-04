// One public source of truth for the initial HTML and client-side navigation.
// Prices, availability and opening hours remain live practice data.
export const SITE_ORIGIN = 'https://joannebusscherpedicure.nl';
export const PUBLIC_PRACTICE = {
  name: 'Joanne Busscher Pedicure', address: 'Veldovenweg 17',
  postalCode: '7621 GR', city: 'Borne', phone: '06-54331250',
  email: 'joannebusscher@live.nl',
};
export const LOCAL_PAGE_PATH = '/pedicure-borne-omgeving';
export const PRIVATE_PATHS = ['/beheer', '/mijn-afspraak'];
export const SOCIAL_IMAGE = `${SITE_ORIGIN}/assets/logo-wide-full-620.webp`;
export const SOCIAL_IMAGE_ALT = 'Joanne Busscher Pedicure in Borne';

// [search title, description, visible main heading, introductory paragraph]
export const PAGE_META = {
  '/': ['Pedicure in Borne | Joanne Busscher Pedicure', 'Pedicure in Borne bij Joanne Busscher, aan de Veldovenweg 17. Persoonlijke voetverzorging voor Borne en omgeving. Bekijk behandelingen, tarieven en contact.', 'Pedicure in Borne. Met aandacht voor uw voeten.', 'Persoonlijke voetverzorging bij Joanne Busscher, aan de Veldovenweg 17 in Borne. Een eerste bezoek of een vervolgafspraak: er is aandacht voor uw wensen en ruimte voor uw vragen.'],
  '/behandelingen': ['Pedicurebehandelingen in Borne | Joanne Busscher', 'Bekijk de pedicurebehandelingen van Joanne Busscher in Borne: een eerste bezoek met intake, vervolgbehandeling en gerichte voetverzorging in overleg.', 'Pedicurebehandelingen in Borne', 'Een eerste bezoek met intake, een vervolgbehandeling of gerichte verzorging: samen bespreken we welke pedicureafspraak bij uw wensen past.'],
  '/eerste-afspraak': ['Eerste pedicureafspraak in Borne | Joanne Busscher', 'Voor het eerst naar Joanne Busscher Pedicure in Borne? Lees hoe uw eerste afspraak met intake verloopt en hoe u zich op uw bezoek voorbereidt.', 'Uw eerste pedicureafspraak bij Joanne', 'Tijdens uw eerste afspraak in Borne is er extra tijd voor kennismaking en het bespreken van uw wensen. Kies bij het boeken de eerste behandeling met intake.'],
  '/tarieven': ['Tarieven pedicure Borne | Joanne Busscher', 'Bekijk de tarieven en behandelduur van Joanne Busscher Pedicure in Borne. De prijs van uw behandeling staat vast voordat u de afspraak bevestigt.', 'Tarieven voor uw pedicurebehandeling', 'U ziet de actuele prijs en gereserveerde tijd bij uw behandeling. Zo weet u vooraf waar u aan toe bent bij Joanne Busscher Pedicure in Borne.'],
  '/over-joanne': ['Over Joanne Busscher | Pedicure in Borne', 'Maak kennis met Joanne Busscher, pedicure in Borne. Persoonlijke aandacht, zorgvuldige voetverzorging en praktische uitleg voor thuis.', 'Joanne Busscher, uw pedicure in Borne', 'Persoonlijk contact en aandacht voor uw voeten staan centraal. Tijdens uw afspraak is er ruimte voor uw wensen, vragen en praktische uitleg voor thuis.'],
  '/contact': ['Contact en route | Joanne Busscher Pedicure Borne', 'Contact met Joanne Busscher Pedicure: Veldovenweg 17, 7621 GR Borne. Bel 06-54331250 of bekijk de route naar de praktijk.', 'Contact en route naar de praktijk in Borne', 'U vindt Joanne Busscher Pedicure aan de Veldovenweg 17, 7621 GR Borne. Bel of mail gerust met een vraag over een behandeling of uw bezoek.'],
  [LOCAL_PAGE_PATH]: ['Pedicure Borne en omgeving | Joanne Busscher', 'Op zoek naar een pedicure in Borne en omgeving? Bezoek Joanne Busscher aan de Veldovenweg 17. Ook welkom vanuit Hertme, Zenderen, Hengelo en Delden.', 'Pedicure voor Borne en omgeving', 'Woont u in Borne, Hertme, Zenderen, Hengelo of Delden? U bent welkom bij Joanne Busscher Pedicure aan de Veldovenweg 17 in Borne. Hier vindt u praktische informatie om uw bezoek voor te bereiden.'],
  '/afspraak': ['Pedicureafspraak in Borne | Joanne Busscher', 'Regel uw pedicureafspraak bij Joanne Busscher in Borne. Bekijk de behandelingen en mogelijkheden om een afspraak te plannen of neem persoonlijk contact op.', 'Maak uw pedicureafspraak in Borne', 'Kies een behandeling en bekijk de mogelijkheden om uw bezoek te plannen. U controleert uw gegevens, behandeling en prijs voordat u de afspraak bevestigt.'],
  '/mijn-afspraak': ['Mijn afspraak | Joanne Busscher Pedicure', 'Bekijk of wijzig uw afspraak via uw persoonlijke beveiligde koppeling.', 'Uw afspraak beheren', 'Gebruik de persoonlijke koppeling uit uw afspraakbevestiging om uw afspraak te bekijken of te wijzigen.'],
  '/privacy': ['Privacyverklaring | Joanne Busscher Pedicure', 'Lees hoe Joanne Busscher Pedicure omgaat met gegevens voor afspraken, klantcontact en facturatie.', 'Uw gegevens bij Joanne', 'Hier leest u welke gegevens nodig zijn voor uw afspraak en de praktijkadministratie, en bij wie u terechtkunt met vragen.'],
  '/voorwaarden': ['Afspraakvoorwaarden | Joanne Busscher Pedicure', 'Praktische afspraken over boeken, wijzigen, annuleren en betalen bij Joanne Busscher Pedicure in Borne.', 'Heldere afspraken over uw bezoek', 'Controleer de behandeling, prijs, datum en tijd voordat u een afspraak bevestigt. Hier vindt u de praktische afspraken over uw bezoek.'],
  '/beheer': ['Praktijkbeheer | Joanne Busscher', 'Beveiligd praktijkbeheer voor Joanne Busscher Pedicure.', 'Praktijkbeheer', 'Meld u aan om uw agenda, klanten en facturen te beheren.'],
};

export const LOCAL_COPY = {
  homeHeading: 'Uw pedicure in Borne en omgeving',
  homeIntro: 'De praktijk van Joanne Busscher is gevestigd aan de Veldovenweg 17 in Borne. Ook vanuit Hertme, Zenderen, Hengelo en Delden bent u welkom voor een afspraak in Borne.',
  regionIntro: PAGE_META[LOCAL_PAGE_PATH][3],
  visitHeading: 'Een behandeling die bij uw bezoek past',
  visitText: 'Komt u voor het eerst, kies dan een eerste afspraak met intake. Bent u al eerder bij Joanne geweest, dan kunt u een vervolgbehandeling kiezen. Voor gerichte verzorging of twijfel over de juiste behandeling kunt u eerst contact opnemen. De actuele prijs en gereserveerde tijd staan bij de behandeling.',
  locationHeading: 'Uw bezoek aan de praktijk in Borne',
  locationText: 'Uw afspraak vindt plaats aan de Veldovenweg 17, 7621 GR Borne. Gebruik dit adres voor uw route en kom op het afgesproken tijdstip. Heeft u vooraf een praktische vraag over uw bezoek? Bel of mail Joanne, zodat u weet waar u aan toe bent.',
};
export const LOCAL_FAQ = [
  ['Waar zit Joanne Busscher Pedicure in Borne?', 'De praktijk is gevestigd aan de Veldovenweg 17, 7621 GR Borne. Behandeling vindt plaats op afspraak. Op de contactpagina vindt u het adres, de contactgegevens en een routekoppeling.'],
  ['Kan ik ook vanuit een plaats in de omgeving komen?', 'Ja, ook als u in Hertme, Zenderen, Hengelo, Delden of elders in de omgeving woont, bent u welkom voor een afspraak in de praktijk in Borne.'],
  ['Welke behandeling kies ik voor mijn eerste bezoek?', 'Kies een eerste afspraak met intake. Zo is er tijd om kennis te maken en uw wensen te bespreken. Heeft u een specifieke vraag over de juiste behandeling, neem dan vooraf contact op.'],
  ['Hoe plan ik mijn bezoek aan de praktijk?', 'Bekijk de afspraakpagina voor de mogelijkheden om te plannen. Ziet u geen geschikt moment of is online boeken nog niet beschikbaar? Bel of mail Joanne om over uw afspraak te overleggen.'],
];

export function normalizePath(path) {
  return String(path || '/').split(/[?#]/)[0].replace(/\/+$/, '') || '/';
}

// Only known local pages are normalized; query strings and private token
// fragments must survive navigation unchanged.
export function canonicalPath(to) {
  if (!String(to).startsWith('/') || String(to).startsWith('//')) return to;
  const [, path, suffix] = String(to).match(/^([^?#]*)([\s\S]*)$/);
  const normalized = normalizePath(path);
  if (!Object.hasOwn(PAGE_META, normalized)) return to;
  return `${normalized === '/' ? '/' : `${normalized}/`}${suffix}`;
}

export function canonicalUrl(path) {
  const normalized = normalizePath(path);
  return Object.hasOwn(PAGE_META, normalized) ? `${SITE_ORIGIN}${canonicalPath(normalized)}` : null;
}

// The former one-page site used these public fragments. Never apply this map
// to /beheer or /mijn-afspraak, which use private authentication/booking links.
export function legacyPublicPath(location) {
  const url = new URL(location, SITE_ORIGIN);
  if (normalizePath(url.pathname) !== '/') return null;
  const paths = { '#home': '/', '#behandelingen': '/behandelingen/', '#tarieven': '/tarieven/', '#contact': '/contact/', '#over': '/over-joanne/' };
  return paths[url.hash] ? `${paths[url.hash]}${url.search}` : null;
}

export function pageSeo(path) {
  const normalized = normalizePath(path);
  const known = Object.hasOwn(PAGE_META, normalized);
  const [title, description, heading, intro] = known ? PAGE_META[normalized] : ['Pagina niet gevonden | Joanne Busscher Pedicure', 'Deze pagina bestaat niet of is verplaatst. Bekijk de behandelingen of neem contact op met Joanne Busscher Pedicure in Borne.', 'Deze pagina is niet gevonden', 'Gebruik de navigatie om verder te gaan of neem contact op met Joanne.'];
  const indexable = known && !PRIVATE_PATHS.includes(normalized);
  return { path: normalized, known, indexable, title, description, heading, intro, canonical: canonicalUrl(normalized), robots: indexable ? 'index,follow,max-image-preview:large' : 'noindex,nofollow' };
}

export function structuredData(path) {
  const page = pageSeo(path);
  if (!page.indexable) return null;
  const businessId = `${SITE_ORIGIN}/#business`;
  const graph = [
    { '@type': 'HealthAndBeautyBusiness', '@id': businessId, name: PUBLIC_PRACTICE.name, url: `${SITE_ORIGIN}/`, telephone: '+31654331250', email: PUBLIC_PRACTICE.email, logo: SOCIAL_IMAGE, address: { '@type': 'PostalAddress', streetAddress: PUBLIC_PRACTICE.address, postalCode: PUBLIC_PRACTICE.postalCode, addressLocality: PUBLIC_PRACTICE.city, addressCountry: 'NL' } },
    { '@type': 'WebSite', '@id': `${SITE_ORIGIN}/#website`, url: `${SITE_ORIGIN}/`, name: PUBLIC_PRACTICE.name, inLanguage: 'nl-NL', publisher: { '@id': businessId } },
    { '@type': 'WebPage', '@id': `${page.canonical}#webpage`, url: page.canonical, name: page.title, description: page.description, inLanguage: 'nl-NL', isPartOf: { '@id': `${SITE_ORIGIN}/#website` }, about: { '@id': businessId } },
  ];
  if (page.path !== '/') graph.push({ '@type': 'BreadcrumbList', '@id': `${page.canonical}#breadcrumb`, itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` }, { '@type': 'ListItem', position: 2, name: page.heading, item: page.canonical }] });
  return { '@context': 'https://schema.org', '@graph': graph };
}

// The same serialization is used by the build's CSP hashes and the browser.
export function structuredDataJson(path) {
  const data = structuredData(path);
  return data ? JSON.stringify(data).replace(/</g, '\\u003c') : null;
}

export function applyPageMetadata(path, doc) {
  const page = pageSeo(path);
  doc.title = page.title;
  function meta(attribute, key, value) {
    const matches = [...doc.head.querySelectorAll(`meta[${attribute}="${key}"]`)];
    let tag = matches.shift();
    matches.forEach(node => node.remove());
    if (value == null) { tag?.remove(); return; }
    if (!tag) { tag = doc.createElement('meta'); tag.setAttribute(attribute, key); doc.head.appendChild(tag); }
    tag.setAttribute('content', value);
  }
  meta('name', 'description', page.description);
  meta('name', 'robots', page.robots);
  const canonicals = [...doc.head.querySelectorAll('link[rel="canonical"]')];
  let canonical = canonicals.shift();
  canonicals.forEach(node => node.remove());
  if (page.canonical) {
    if (!canonical) { canonical = doc.createElement('link'); canonical.rel = 'canonical'; doc.head.appendChild(canonical); }
    canonical.href = page.canonical;
  } else canonical?.remove();
  for (const [key, value] of Object.entries({ 'og:type': 'website', 'og:locale': 'nl_NL', 'og:site_name': PUBLIC_PRACTICE.name, 'og:title': page.title, 'og:description': page.description, 'og:url': page.canonical, 'og:image': SOCIAL_IMAGE, 'og:image:alt': SOCIAL_IMAGE_ALT })) meta('property', key, page.known ? value : null);
  for (const [key, value] of Object.entries({ 'twitter:card': 'summary', 'twitter:title': page.title, 'twitter:description': page.description, 'twitter:image': SOCIAL_IMAGE, 'twitter:image:alt': SOCIAL_IMAGE_ALT })) meta('name', key, page.known ? value : null);
  const json = structuredDataJson(path);
  const scripts = [...doc.head.querySelectorAll('script[type="application/ld+json"]')];
  let script = scripts.shift();
  scripts.forEach(node => node.remove());
  if (!json) { script?.remove(); return; }
  if (script?.textContent === json) return;
  script?.remove();
  script = doc.createElement('script');
  script.type = 'application/ld+json'; script.id = 'jb-structured-data'; script.textContent = json;
  doc.head.appendChild(script);
}
