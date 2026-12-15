// One public source of truth for the initial HTML and client-side navigation.
// Prices, availability and opening hours remain live practice data.
export const SITE_ORIGIN = 'https://joannebusscherpedicure.nl';
export const PUBLIC_PRACTICE = {
  name: 'Joanne Busscher Pedicure', address: 'Veldovenweg 17',
  postalCode: '7621 GR', city: 'Borne', phone: '06-54331250',
  email: 'joannebusscher@live.nl',
};
export const LOCAL_PAGE_PATH = '/pedicure-borne-omgeving';
export const CARE_PAGE_PATH = '/voetverzorging-borne';
export const PRIVATE_PATHS = ['/beheer', '/mijn-afspraak'];
export const SOCIAL_IMAGE = `${SITE_ORIGIN}/assets/logo-wide-full-620.webp`;
export const SOCIAL_IMAGE_ALT = 'Joanne Busscher Pedicure in Borne';

// [search title, description, visible main heading, introductory paragraph]
export const PAGE_META = {
  '/': ['Pedicure Borne | Joanne Busscher Pedicure', 'Reguliere pedicure in Borne bij Joanne Busscher. Persoonlijke voetverzorging, duidelijke tarieven en afspraken aan de Veldovenweg 17. Plan uw bezoek.', 'Pedicure in Borne. Met aandacht voor uw voeten.', 'Bij Joanne Busscher Pedicure in Borne bent u welkom voor reguliere pedicure en persoonlijke voetverzorging. Aan de Veldovenweg 17 nemen we tijdens uw eerste bezoek of vervolgafspraak de tijd voor uw wensen.'],
  '/behandelingen': ['Pedicurebehandelingen in Borne | Joanne Busscher', 'Bekijk de pedicurebehandelingen van Joanne Busscher in Borne: een eerste bezoek met intake, vervolgbehandeling en gerichte voetverzorging in overleg.', 'Pedicurebehandelingen in Borne', 'Kies voor reguliere voetverzorging in Borne: een eerste pedicurebehandeling met intake, een vervolgbehandeling of een deelbehandeling in overleg. Bekijk hieronder de actuele mogelijkheden en bespreek uw wensen met Joanne.'],
  '/eerste-afspraak': ['Eerste pedicureafspraak in Borne | Joanne Busscher', 'Voor het eerst naar Joanne Busscher Pedicure in Borne? Lees hoe uw eerste afspraak met intake verloopt en hoe u zich op uw bezoek voorbereidt.', 'Uw eerste pedicureafspraak bij Joanne', 'Tijdens uw eerste afspraak in Borne is er extra tijd voor kennismaking en het bespreken van uw wensen. Kies bij het boeken de eerste behandeling met intake.'],
  '/tarieven': ['Pedicure Borne: prijzen en tarieven | Joanne Busscher', 'Wat kost een pedicure in Borne? Bekijk bij Joanne Busscher de actuele prijzen en duur van een eerste afspraak, vervolgbehandeling en deelbehandeling.', 'Pedicureprijzen en tarieven in Borne', 'Wat kost een pedicurebehandeling bij Joanne Busscher? Hieronder staan de actuele prijzen en behandelduur. Kies de afspraak die bij uw bezoek past; u ziet de prijs voordat u uw keuze bevestigt.'],
  '/over-joanne': ['Over Joanne Busscher | Pedicure in Borne', 'Maak kennis met Joanne Busscher, pedicure in Borne. Persoonlijke aandacht, zorgvuldige voetverzorging en praktische uitleg voor thuis.', 'Joanne Busscher, uw pedicure in Borne', 'Persoonlijk contact en aandacht voor uw voeten staan centraal. Tijdens uw afspraak is er ruimte voor uw wensen, vragen en praktische uitleg voor thuis.'],
  '/contact': ['Contact en route | Joanne Busscher Pedicure Borne', 'Contact met Joanne Busscher Pedicure: Veldovenweg 17, 7621 GR Borne. Bel 06-54331250 of bekijk de route naar de praktijk.', 'Contact en route naar de praktijk in Borne', 'U vindt Joanne Busscher Pedicure aan de Veldovenweg 17, 7621 GR Borne. Bel of mail gerust met een vraag over een behandeling of uw bezoek.'],
  [LOCAL_PAGE_PATH]: ['Pedicure Borne en omgeving | Joanne Busscher', 'Op zoek naar een pedicure in Borne en omgeving? Bezoek Joanne Busscher aan de Veldovenweg 17. Ook welkom vanuit Hertme, Zenderen, Hengelo en Delden.', 'Pedicure voor Borne en omgeving', 'Woont u in Borne, Hertme, Zenderen, Hengelo of Delden? U bent welkom bij Joanne Busscher Pedicure aan de Veldovenweg 17 in Borne. Hier vindt u praktische informatie om uw bezoek voor te bereiden.'],
  [CARE_PAGE_PATH]: ['Reguliere voetverzorging in Borne | Joanne Busscher', 'Verzorgde voeten en nagels? Lees over reguliere pedicure, een verzorgingsmoment en het kiezen van een passende afspraak bij Joanne Busscher in Borne.', 'Persoonlijke voetverzorging in Borne', 'Verzorgde voeten verdienen ook aandacht als u geen specifieke klacht heeft. Bij Joanne Busscher kunt u terecht voor reguliere pedicure in Borne, met ruimte om uw verzorgingswensen te bespreken.'],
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
// Helpful, non-medical information shared by the rendered site and initial HTML.
export const CARE_SECTIONS = [
  { title: 'Wat is reguliere pedicure?', paragraphs: ['Reguliere pedicure draait om de verzorging van uw voeten en nagels. Misschien vindt u het prettig om daarvoor regelmatig een moment te reserveren, of wilt u uw voeten laten verzorgen voorafgaand aan een vakantie of een bijzonder moment. U hoeft geen specifieke klacht te hebben om een afspraak te maken.', 'Tijdens uw bezoek bespreekt Joanne welke verzorging bij uw wensen past. De praktijk biedt verschillende afspraken; de precieze invulling wordt persoonlijk afgestemd.'], links: [['/behandelingen', 'Bekijk de pedicurebehandelingen']] },
  { title: 'Een eerste bezoek of een vervolgafspraak?', paragraphs: ['Bent u nog niet eerder bij Joanne geweest? Kies dan de eerste pedicureafspraak met intake. Zo is er tijd om elkaar te leren kennen en uw wensen te bespreken. Bent u al klant, dan kiest u een vervolgbehandeling. Wilt u alleen een specifiek onderdeel laten verzorgen, overleg dan vooraf over een deelbehandeling.', 'Wilt u weten wat uw bezoek kost of hoeveel tijd u ervoor moet reserveren? Bekijk de actuele tarieven bij de behandelingen. Zo kunt u vooraf een passende keuze maken.'], links: [['/eerste-afspraak', 'Uw eerste bezoek'], ['/tarieven', 'Bekijk de prijzen en behandeltijd']] },
  { title: 'Maak voetverzorging onderdeel van uw routine', paragraphs: ['Een afspraak kan een prettig vast moment voor uzelf zijn. Er is geen vaste termijn die voor iedereen geldt: bespreek bij uw bezoek of en wanneer u terug wilt komen, rekening houdend met uw wensen en agenda.', 'Wilt u tussendoor iets vragen over de dagelijkse verzorging van uw voeten en nagels? Noteer uw vraag en neem die mee naar uw volgende afspraak.'], links: [['/afspraak', 'Plan uw verzorgingsmoment']] },
  { title: 'Een afspraak dichtbij, in Borne', paragraphs: ['De praktijk is gevestigd aan de Veldovenweg 17 in Borne. Ook vanuit Hertme, Zenderen, Hengelo en Delden kunt u een afspraak maken op deze locatie. Bekijk de route vooraf en kom op het afgesproken tijdstip.', 'U kunt uw voorkeur voor een afspraak online doorgeven of rechtstreeks met Joanne overleggen. Twijfelt u over uw keuze? Bel of mail gerust.'], links: [['/contact', 'Contact en route'], ['/pedicure-borne-omgeving', 'Praktische informatie voor Borne en omgeving']] },
];
export const CARE_FAQ = [
  ['Kan ik voor gewone voetverzorging een afspraak maken?', 'Ja. Joanne richt zich op reguliere pedicure. U kunt ook zonder specifieke klacht een verzorgingsmoment plannen.'],
  ['Moet ik altijd dezelfde behandeling kiezen?', 'Nee. Komt u voor het eerst, kies dan een afspraak met intake. Daarna kunt u een vervolgbehandeling plannen of vooraf overleggen over gerichte verzorging.'],
  ['Hoe weet ik de prijs van mijn afspraak?', 'Op de tarievenpagina vindt u de actuele prijzen en gereserveerde behandeltijd. U ziet de prijs van uw gekozen afspraak voordat u deze bevestigt.'],
];
export const CARE_TEASER = { heading: 'Reguliere voetverzorging, ook zonder specifieke klacht', text: 'Wilt u uw voeten en nagels laten verzorgen of een vast verzorgingsmoment plannen? Lees hoe u een passende pedicureafspraak kiest bij Joanne in Borne.', label: 'Meer over reguliere voetverzorging' };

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
  if (page.path === '/behandelingen' || page.path === CARE_PAGE_PATH) graph.push({ '@type': 'Service', '@id': `${SITE_ORIGIN}/#reguliere-pedicure`, name: 'Reguliere pedicure en voetverzorging', serviceType: 'Reguliere pedicure', provider: { '@id': businessId }, url: `${SITE_ORIGIN}/behandelingen/` });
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
