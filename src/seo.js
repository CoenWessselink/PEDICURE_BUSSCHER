import { REGIONAL_GUIDES, VILLAGE_ROUTES } from './regions.js';
export { REGIONAL_GUIDES, VILLAGE_ROUTES };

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
  '/': ['Pedicure Borne | Tarieven en afspraak bij Joanne Busscher', 'Pedicure in Borne aan de Veldovenweg 17. Joanne Busscher verzorgt uw voeten en nagels. Bekijk de tarieven en behandeltijd of maak een afspraak.', 'Pedicure in Borne. Met aandacht voor uw voeten.', 'Ik ben Joanne Busscher. In mijn praktijk aan de Veldovenweg 17 in Borne verzorg ik uw voeten en nagels. U bent welkom op afspraak, ook als u geen klachten heeft.'],
  '/behandelingen': ['Pedicurebehandelingen in Borne | Joanne Busscher', 'Bekijk de pedicurebehandelingen van Joanne Busscher in Borne: een eerste bezoek met intake, vervolgbehandeling en gerichte voetverzorging in overleg.', 'Pedicurebehandelingen in Borne', 'Kies voor reguliere voetverzorging in Borne: een eerste pedicurebehandeling met intake, een vervolgbehandeling of een deelbehandeling in overleg. Bekijk hieronder de actuele mogelijkheden en bespreek uw wensen met Joanne.'],
  '/eerste-afspraak': ['Eerste pedicureafspraak in Borne | Joanne Busscher', 'Voor het eerst naar Joanne Busscher Pedicure in Borne? Lees hoe uw eerste afspraak met intake verloopt en hoe u zich op uw bezoek voorbereidt.', 'Uw eerste pedicureafspraak bij Joanne', 'Tijdens uw eerste afspraak in Borne is er extra tijd voor kennismaking en het bespreken van uw wensen. Kies bij het boeken de eerste behandeling met intake.'],
  '/tarieven': ['Tarieven pedicure in Borne | Prijs en duur per behandeling', 'Vergelijk de tarieven voor een eerste bezoek en een vervolgbehandeling bij Joanne Busscher Pedicure in Borne. Bereken ook uw tijd inclusief de reis.', 'Pedicure in Borne: tarieven en behandeltijd', 'Komt u voor het eerst bij Joanne? Kies de prijs voor een eerste afspraak met intake. Bent u al eerder geweest, bekijk dan de vervolgbehandeling.'],
  '/over-joanne': ['Over Joanne Busscher | Pedicure in Borne', 'Maak kennis met Joanne Busscher, pedicure in Borne. Persoonlijke aandacht, zorgvuldige voetverzorging en praktische uitleg voor thuis.', 'Joanne Busscher, uw pedicure in Borne', 'Persoonlijk contact en aandacht voor uw voeten staan centraal. Tijdens uw afspraak is er ruimte voor uw wensen, vragen en praktische uitleg voor thuis.'],
  '/contact': ['Contact en route | Joanne Busscher Pedicure in Borne', 'Veldovenweg 17, 7621 GR Borne. Bel 06-54331250, stuur Joanne een WhatsApp-bericht of plan uw route naar de pedicurepraktijk. Bezoek op afspraak.', 'Contact en route naar de praktijk in Borne', 'U bent op afspraak welkom aan de Veldovenweg 17, 7621 GR Borne. Wilt u eerst iets vragen of uw afspraak bespreken? Bel Joanne of stuur een bericht.'],
  [LOCAL_PAGE_PATH]: ['Pedicure in Twente | Tarieven en afspraak in Borne', 'Op zoek naar een pedicure in Twente? Bekijk de tarieven van Joanne Busscher, plan uw route naar Borne en bereken hoeveel tijd uw afspraak en reis samen kosten.', 'Pedicure in Twente, op afspraak in Borne', 'Bij Joanne Busscher in Borne kunt u terecht voor reguliere voetverzorging en het verzorgen van uw nagels. Kies uw route naar de Veldovenweg 17 en bekijk welke behandeling in uw dag past.'],
  ...Object.fromEntries(Object.entries(REGIONAL_GUIDES).map(([path, guide]) => [path, guide.meta])),
  [CARE_PAGE_PATH]: ['Reguliere voetverzorging in Borne | Joanne Busscher', 'Verzorgde voeten en nagels? Lees over reguliere pedicure, een verzorgingsmoment en het kiezen van een passende afspraak bij Joanne Busscher in Borne.', 'Persoonlijke voetverzorging in Borne', 'Verzorgde voeten verdienen ook aandacht als u geen specifieke klacht heeft. Bij Joanne Busscher kunt u terecht voor reguliere pedicure in Borne, met ruimte om uw verzorgingswensen te bespreken.'],
  '/afspraak': ['Pedicureafspraak in Borne maken | Joanne Busscher', 'Maak online een afspraak bij Joanne Busscher Pedicure in Borne. Kies een eerste bezoek met intake of een vervolgbehandeling. U heeft geen account nodig.', 'Maak uw pedicureafspraak in Borne', 'Kies een eerste bezoek met intake of een vervolgbehandeling. U ziet de prijs en de duur voordat u bevestigt. U hoeft geen account aan te maken.'],
  '/mijn-afspraak': ['Mijn afspraak | Joanne Busscher Pedicure', 'Bekijk of wijzig uw afspraak via uw persoonlijke beveiligde koppeling.', 'Uw afspraak beheren', 'Gebruik de persoonlijke koppeling uit uw afspraakbevestiging om uw afspraak te bekijken of te wijzigen.'],
  '/privacy': ['Privacyverklaring | Joanne Busscher Pedicure', 'Lees hoe Joanne Busscher Pedicure omgaat met gegevens voor afspraken, klantcontact en facturatie.', 'Uw gegevens bij Joanne', 'Hier leest u welke gegevens nodig zijn voor uw afspraak en de praktijkadministratie, en bij wie u terechtkunt met vragen.'],
  '/voorwaarden': ['Afspraakvoorwaarden | Joanne Busscher Pedicure', 'Praktische afspraken over boeken, wijzigen, annuleren en betalen bij Joanne Busscher Pedicure in Borne.', 'Heldere afspraken over uw bezoek', 'Controleer de behandeling, prijs, datum en tijd voordat u een afspraak bevestigt. Hier vindt u de praktische afspraken over uw bezoek.'],
  '/beheer': ['Praktijkbeheer | Joanne Busscher', 'Beveiligd praktijkbeheer voor Joanne Busscher Pedicure.', 'Praktijkbeheer', 'Meld u aan om uw agenda, klanten en facturen te beheren.'],
};

export const LOCAL_COPY = {
  practiceLink: 'Uw pedicure in Borne',
  regionLink: 'Pedicure in Twente',
  welcome: 'Misschien lukt het knippen van uw teennagels niet meer zo makkelijk. Of u heeft een vraag over eelt op uw hielen. Bij uw eerste bezoek nemen we daar even de tijd voor. Samen bespreken we welke verzorging bij u past.',
  aftercare: 'Ik leg tijdens de behandeling uit wat ik doe. Wilt u weten hoe u uw voeten thuis kunt verzorgen? Dan nemen we dat samen door.',
  homeHeading: 'Zo komt u bij de praktijk in Borne',
  homeIntro: 'Komt u met de fiets, de auto of het openbaar vervoer? Kies hieronder uw vertrekplaats voor de route naar de Veldovenweg. Vanaf station Borne kunt u ook de wandelroute bekijken.',
  regionIntro: PAGE_META[LOCAL_PAGE_PATH][3],
  visitHeading: 'Welke pedicureafspraak past bij u?',
  visitText: 'Komt u voor het eerst bij Joanne? Kies dan een behandeling met intake, ook als u al bij een andere pedicure in Twente bent geweest. Joanne bespreekt eerst met u wat u aan uw voeten en nagels wilt laten verzorgen. Daarna begint de behandeling.',
  returnText: 'Bent u al klant en wilt u dezelfde verzorging als de vorige keer? Kies dan een vervolgbehandeling. Wilt u alleen uw nagels laten knippen? Overleg vooraf met Joanne over de prijs en duur van een deelbehandeling.',
  locationHeading: 'Uw route naar de praktijk',
  locationText: 'De praktijk ligt aan de Veldovenweg 17, 7621 GR Borne. Kies hoe u reist en vul in Google Maps uw vertrekadres in. Komt u met de trein of de buurtbus? Bekijk dan ook de wandeling vanaf station Borne.',
  timingText: 'Reist u met het openbaar vervoer door Twente? Plan eerst uw aankomst bij de praktijk. Tel de behandeltijd en de wandeling terug naar het station bij uw afspraaktijd op en kijk welke aansluiting u dan kunt halen.',
};
// The contact and visitor guidance must remain available when live services
// are still loading, including on the prerendered pages.
export const VISIT_GUIDES = {
  '/contact': {
    heading: 'Uw route naar de praktijk in Borne',
    paragraphs: [
      'Kies hieronder de plaats vanwaar u vertrekt en bekijk de route per fiets, auto of openbaar vervoer. De routeplanner heeft het praktijkadres in Borne al als bestemming. Vervang de plaatsnaam bij het vertrekpunt door uw eigen adres voor de route vanaf uw voordeur.',
      'Reist u vanaf een andere plek? Open de kaart bij het praktijkadres en kies daar uw vertrekpunt.',
      'Kies de dag van uw afspraak en stel de aankomsttijd in. Zo ziet u ook de overstappen en de looproute vanaf de halte als u met het openbaar vervoer reist.',
    ],
    links: [['/tarieven', 'Tarieven en reistijd berekenen'], ...Object.entries(REGIONAL_GUIDES).map(([path, guide]) => [path, guide.linkLabel]), [LOCAL_PAGE_PATH, 'Routes vanuit Twente']],
  },
  '/eerste-afspraak': {
    heading: 'Wanneer staat uw afspraak vast?',
    paragraphs: [
      'Kunt u zelf een tijd kiezen? Controleer na het boeken of u de bevestiging met datum en tijd ziet. Bewaar de persoonlijke link bij uw bevestiging om uw afspraak later terug te vinden.',
      'Heeft u bij een aanvraag uw voorkeursdagen doorgegeven? Joanne neemt contact met u op om een datum en tijd af te spreken. Ook als u zich op de wachtlijst heeft gezet, staat er nog geen afspraak vast. Wacht op de bevestiging voordat u naar Borne vertrekt.',
    ],
    links: [['/tarieven', 'Prijs van een eerste bezoek'], ['/voorwaarden', 'Afspraken wijzigen of annuleren'], ['/contact', 'Overleg met Joanne']],
  },
  '/tarieven': {
    heading: 'Welke prijs en tijd gelden voor uw bezoek?',
    paragraphs: [
      'Komt u voor het eerst bij Joanne, ook als u al bij een andere pedicure bent geweest? Kijk dan bij de eerste afspraak met intake. De tijd voor de kennismaking is daarin meegenomen. Bent u al eerder bij Joanne geweest, kijk dan bij de vervolgbehandeling.',
      'Wilt u alleen een deelbehandeling? Vraag Joanne vooraf welke verzorging mogelijk is, hoeveel tijd u hiervoor moet reserveren en welk bedrag daarbij hoort. Reist u bijvoorbeeld 15 minuten heen en 15 minuten terug? Tel dan 30 minuten op bij de behandeltijd in het overzicht.',
    ],
    links: [['/eerste-afspraak', 'Wat houdt de intake in?'], ['/behandelingen', 'Vergelijk de behandelingen'], ['/contact', 'Vraag naar een deelbehandeling']],
  },
  '/behandelingen': {
    heading: 'Twijfelt u over een deelbehandeling?',
    paragraphs: [
      'Wilt u bijvoorbeeld alleen uw nagels laten verzorgen? Bespreek vooraf met Joanne wat u graag wilt laten doen. Zij kan u vertellen of een deelbehandeling past, welke tijd daarvoor nodig is en wat het kost.',
    ],
    links: [['/contact', 'Bespreek uw wensen'], ['/tarieven', 'Prijzen en behandelduur']],
  },
};

export const REGION_HEADING = 'Vanuit uw woonplaats naar Borne';
export const REGION_INTRO = 'Kies een plaats voor de route per auto, fiets of openbaar vervoer. In de routeplanner kunt u de plaatsnaam vervangen door uw eigen adres. Controleer de verbinding op de dag van uw afspraak.';

export function guideRoutes(guide) {
  const routes = [
    [guide.city, 'driving', 'Met de auto'],
    [guide.city, 'bicycling', 'Op de fiets'],
    [guide.city, 'transit', 'Met het ov'],
    guide.sections.find(section => section.extra)?.extra,
  ];
  return routes.filter(Boolean).map(([origin, mode, label]) => ({ href: regionalRoute(origin, mode), mode, label }));
}

export function practiceMap(practice = PUBLIC_PRACTICE) {
  const { address, postalCode, city } = practice;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([address, postalCode, city].join(' '))}`;
}

export function regionalRoute(city, mode) {
  const origin = city ? '&origin=' + encodeURIComponent(city + ', Nederland') : '';
  return `https://www.google.com/maps/dir/?api=1${origin}&destination=${encodeURIComponent(PUBLIC_PRACTICE.address + ', ' + PUBLIC_PRACTICE.postalCode + ' ' + PUBLIC_PRACTICE.city + ', Nederland')}&travelmode=${mode}`;
}

export const TWENTE_ROUTES = [
  { mode: 'driving', label: 'Met de auto' },
  { mode: 'bicycling', label: 'Op de fiets' },
  { mode: 'transit', label: 'Met het ov' },
  { mode: 'walking', label: 'Lopen vanaf station Borne', origin: 'Station Borne' },
].map(({ mode, label, origin }) => ({ mode, label, href: regionalRoute(origin, mode) }));

export const CARE_SECTIONS = [
  { title: 'Wat is reguliere pedicure?', paragraphs: ['Reguliere pedicure draait om de verzorging van uw voeten en nagels. Misschien vindt u het prettig om daarvoor regelmatig een moment te reserveren, of wilt u uw voeten laten verzorgen voorafgaand aan een vakantie of een bijzonder moment. U hoeft geen specifieke klacht te hebben om een afspraak te maken.', 'Tijdens uw bezoek bespreekt Joanne welke verzorging bij uw wensen past. De praktijk biedt verschillende afspraken; de precieze invulling wordt persoonlijk afgestemd.'], links: [['/behandelingen', 'Bekijk de pedicurebehandelingen']] },
  { title: 'Een eerste bezoek of een vervolgafspraak?', paragraphs: ['Bent u nog niet eerder bij Joanne geweest? Kies dan de eerste pedicureafspraak met intake. Zo is er tijd om elkaar te leren kennen en uw wensen te bespreken. Bent u al klant, dan kiest u een vervolgbehandeling. Wilt u alleen een specifiek onderdeel laten verzorgen, overleg dan vooraf over een deelbehandeling.', 'Wilt u weten wat uw bezoek kost of hoeveel tijd u ervoor moet reserveren? Bekijk de actuele tarieven bij de behandelingen. Zo kunt u vooraf een passende keuze maken.'], links: [['/eerste-afspraak', 'Uw eerste bezoek'], ['/tarieven', 'Bekijk de prijzen en behandeltijd']] },
  { title: 'Maak voetverzorging onderdeel van uw routine', paragraphs: ['Een afspraak kan een prettig vast moment voor uzelf zijn. Er is geen vaste termijn die voor iedereen geldt: bespreek bij uw bezoek of en wanneer u terug wilt komen, rekening houdend met uw wensen en agenda.', 'Wilt u tussendoor iets vragen over de dagelijkse verzorging van uw voeten en nagels? Noteer uw vraag en neem die mee naar uw volgende afspraak.'], links: [['/afspraak', 'Plan uw verzorgingsmoment']] },
  { title: 'Een afspraak dichtbij, in Borne', paragraphs: ['De praktijk is gevestigd aan de Veldovenweg 17 in Borne. Ook vanuit Hertme, Zenderen, Hengelo en Delden kunt u een afspraak maken op deze locatie. Bekijk de route vooraf en kom op het afgesproken tijdstip.', 'U kunt uw voorkeur voor een afspraak online doorgeven of rechtstreeks met Joanne overleggen. Twijfelt u over uw keuze? Bel of mail gerust.'], links: [['/contact', 'Contact en route'], [LOCAL_PAGE_PATH, 'Routes vanuit Twente']] },
];
export const CARE_FAQ = [
  ['Kan ik voor gewone voetverzorging een afspraak maken?', 'Ja. Joanne richt zich op reguliere pedicure. U kunt ook zonder specifieke klacht een verzorgingsmoment plannen.'],
  ['Moet ik altijd dezelfde behandeling kiezen?', 'Nee. Komt u voor het eerst, kies dan een afspraak met intake. Daarna kunt u een vervolgbehandeling plannen of vooraf overleggen over gerichte verzorging.'],
  ['Hoe weet ik de prijs van mijn afspraak?', 'Op de tarievenpagina vindt u de actuele prijzen en gereserveerde behandeltijd. U ziet de prijs van uw gekozen afspraak voordat u deze bevestigt.'],
];
export const CARE_TEASER = { heading: 'Reguliere voetverzorging, ook zonder specifieke klacht', text: 'Wilt u uw voeten en nagels laten verzorgen of een vast verzorgingsmoment plannen? Lees hoe u een passende pedicureafspraak kiest bij Joanne in Borne.', label: 'Meer over reguliere voetverzorging' };

export const LOCAL_FAQ = [
  ['Waar zit Joanne Busscher Pedicure in Borne?', 'De praktijk is gevestigd aan de Veldovenweg 17, 7621 GR Borne. Behandeling vindt plaats op afspraak. Op de contactpagina vindt u het adres, de contactgegevens en een routekoppeling.'],
  ['Kan ik een afspraak maken als mijn woonplaats er niet bij staat?', 'Ja, u bent vanuit heel Twente welkom in de praktijk in Borne. Kies bovenaan de pagina de auto, de fiets of het ov. Vul in de routeplanner uw eigen adres in om de reistijd vanaf huis te zien.'],
  ['Hoeveel tijd houd ik vrij voor een pedicurebezoek?', 'Tel de behandeltijd, de heenreis en de terugreis bij elkaar op. Duurt de heenreis bijvoorbeeld 20 minuten en reist u even lang terug? Houd dan 40 minuten extra vrij naast uw behandeling. Reken tijd voor parkeren of overstappen apart mee.'],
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
    { '@type': 'HealthAndBeautyBusiness', '@id': businessId, name: PUBLIC_PRACTICE.name, url: `${SITE_ORIGIN}/`, telephone: '+31654331250', email: PUBLIC_PRACTICE.email, logo: SOCIAL_IMAGE,
      areaServed: { '@type': 'City', name: PUBLIC_PRACTICE.city },
      contactPoint: { '@type': 'ContactPoint', contactType: 'Afspraken', telephone: '+31654331250', url: canonicalUrl('/contact') },
      potentialAction: { '@type': 'ReserveAction', name: 'Pedicureafspraak maken', target: canonicalUrl('/afspraak') },
      hasMap: practiceMap(), address: { '@type': 'PostalAddress', streetAddress: PUBLIC_PRACTICE.address, postalCode: PUBLIC_PRACTICE.postalCode, addressLocality: PUBLIC_PRACTICE.city, addressRegion: 'Overijssel', addressCountry: 'NL' } },
    { '@type': 'WebSite', '@id': `${SITE_ORIGIN}/#website`, url: `${SITE_ORIGIN}/`, name: PUBLIC_PRACTICE.name, inLanguage: 'nl-NL', publisher: { '@id': businessId } },
    { '@type': 'WebPage', '@id': `${page.canonical}#webpage`, url: page.canonical, name: page.title, description: page.description, inLanguage: 'nl-NL', isPartOf: { '@id': `${SITE_ORIGIN}/#website` }, about: { '@id': businessId } },
  ];
  if (page.path === '/') graph[2].mainEntity = { '@id': businessId };
  else graph[2].breadcrumb = { '@id': `${page.canonical}#breadcrumb` };
  if (['/', '/behandelingen', '/tarieven', '/afspraak', '/eerste-afspraak', CARE_PAGE_PATH, LOCAL_PAGE_PATH, ...Object.keys(REGIONAL_GUIDES)].includes(page.path)) graph.push({ '@type': 'Service', '@id': `${SITE_ORIGIN}/#reguliere-pedicure`, name: 'Reguliere pedicure en voetverzorging', serviceType: 'Reguliere pedicure', provider: { '@id': businessId }, availableChannel: { '@type': 'ServiceChannel', serviceLocation: { '@id': businessId } }, url: `${SITE_ORIGIN}/behandelingen/` });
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
