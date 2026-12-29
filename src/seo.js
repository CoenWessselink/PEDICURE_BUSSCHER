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
export const ALMELO_PAGE_PATH = '/pedicure-nabij-almelo';
export const HENGELO_PAGE_PATH = '/pedicure-nabij-hengelo';
export const PRIVATE_PATHS = ['/beheer', '/mijn-afspraak'];
export const SOCIAL_IMAGE = `${SITE_ORIGIN}/assets/logo-wide-full-620.webp`;
export const SOCIAL_IMAGE_ALT = 'Joanne Busscher Pedicure in Borne';

// [search title, description, visible main heading, introductory paragraph]
export const PAGE_META = {
  '/': ['Pedicure Borne | Tarieven en afspraak bij Joanne Busscher', 'Pedicure aan de Veldovenweg 17 in Borne. Bekijk de prijzen en behandeltijd voor uw eerste bezoek of vervolgafspraak en plan uw afspraak online.', 'Pedicure in Borne. Met aandacht voor uw voeten.', 'Welkom in de pedicurepraktijk van Joanne Busscher aan de Veldovenweg 17 in Borne. U kunt hier op afspraak terecht voor reguliere voetverzorging. Kies bij uw eerste bezoek een behandeling met intake.'],
  '/behandelingen': ['Pedicurebehandelingen in Borne | Joanne Busscher', 'Bekijk de pedicurebehandelingen van Joanne Busscher in Borne: een eerste bezoek met intake, vervolgbehandeling en gerichte voetverzorging in overleg.', 'Pedicurebehandelingen in Borne', 'Kies voor reguliere voetverzorging in Borne: een eerste pedicurebehandeling met intake, een vervolgbehandeling of een deelbehandeling in overleg. Bekijk hieronder de actuele mogelijkheden en bespreek uw wensen met Joanne.'],
  '/eerste-afspraak': ['Eerste pedicureafspraak in Borne | Joanne Busscher', 'Voor het eerst naar Joanne Busscher Pedicure in Borne? Lees hoe uw eerste afspraak met intake verloopt en hoe u zich op uw bezoek voorbereidt.', 'Uw eerste pedicureafspraak bij Joanne', 'Tijdens uw eerste afspraak in Borne is er extra tijd voor kennismaking en het bespreken van uw wensen. Kies bij het boeken de eerste behandeling met intake.'],
  '/tarieven': ['Tarieven pedicure in Borne | Prijs en duur per behandeling', 'Vergelijk de tarieven voor een eerste bezoek en een vervolgbehandeling bij Joanne Busscher Pedicure in Borne. Bereken ook uw tijd inclusief de reis.', 'Pedicure in Borne: tarieven en behandeltijd', 'Komt u voor het eerst bij Joanne? Kies de prijs voor een eerste afspraak met intake. Bent u al eerder geweest, bekijk dan de vervolgbehandeling.'],
  '/over-joanne': ['Over Joanne Busscher | Pedicure in Borne', 'Maak kennis met Joanne Busscher, pedicure in Borne. Persoonlijke aandacht, zorgvuldige voetverzorging en praktische uitleg voor thuis.', 'Joanne Busscher, uw pedicure in Borne', 'Persoonlijk contact en aandacht voor uw voeten staan centraal. Tijdens uw afspraak is er ruimte voor uw wensen, vragen en praktische uitleg voor thuis.'],
  '/contact': ['Contact en route | Joanne Busscher Pedicure in Borne', 'Veldovenweg 17, 7621 GR Borne. Bel 06-54331250, stuur Joanne een WhatsApp-bericht of plan uw route naar de pedicurepraktijk. Bezoek op afspraak.', 'Contact en route naar de praktijk in Borne', 'U bent op afspraak welkom aan de Veldovenweg 17, 7621 GR Borne. Wilt u eerst iets vragen of uw afspraak bespreken? Bel Joanne of stuur een bericht.'],
  [LOCAL_PAGE_PATH]: ['Pedicure Twente: Borne en omgeving | Joanne Busscher', 'Reguliere pedicure in Twente, gevestigd in Borne. Ook welkom vanuit Almelo, Hengelo, Hertme, Zenderen en Delden. Bekijk behandelingen, tarieven en route.', 'Pedicure in Twente: Borne en omgeving', 'Zoekt u een pedicure in Twente? Joanne Busscher biedt reguliere pedicure en persoonlijke voetverzorging aan de Veldovenweg 17 in Borne. Ook vanuit Almelo, Hengelo, Hertme, Zenderen en Delden kunt u een afspraak maken op deze locatie.'],
  [ALMELO_PAGE_PATH]: ['Pedicure nabij Almelo | Joanne Busscher in Borne', 'Vanuit Almelo naar Joanne Busscher Pedicure in Borne? Bekijk de route per auto of ov, de tarieven en wat u bij uw eerste afspraak kunt verwachten.', 'Pedicure nabij Almelo, bij Joanne in Borne', 'Woont u in Almelo en zoekt u een pedicure in de omgeving? Bij Joanne Busscher Pedicure in Borne bent u welkom voor reguliere voetverzorging. De praktijk heeft één locatie, aan de Veldovenweg 17 in Borne.'],
  [HENGELO_PAGE_PATH]: ['Pedicure nabij Hengelo (Ov.) | Joanne Busscher Borne', 'Plan uw pedicureafspraak in Borne vanuit Hengelo (Overijssel). Bekijk de reistijd per auto of ov, de behandelduur en hoe u een vervolgafspraak maakt.', 'Pedicure nabij Hengelo (Overijssel)', 'Zoekt u vanuit Hengelo een plek voor persoonlijke voetverzorging? Joanne Busscher Pedicure is gevestigd in het nabijgelegen Borne. U bent welkom voor een eerste bezoek, een vervolgafspraak of een deelbehandeling in overleg.'],
  [CARE_PAGE_PATH]: ['Reguliere voetverzorging in Borne | Joanne Busscher', 'Verzorgde voeten en nagels? Lees over reguliere pedicure, een verzorgingsmoment en het kiezen van een passende afspraak bij Joanne Busscher in Borne.', 'Persoonlijke voetverzorging in Borne', 'Verzorgde voeten verdienen ook aandacht als u geen specifieke klacht heeft. Bij Joanne Busscher kunt u terecht voor reguliere pedicure in Borne, met ruimte om uw verzorgingswensen te bespreken.'],
  '/afspraak': ['Pedicureafspraak in Borne maken | Joanne Busscher', 'Maak online een afspraak bij Joanne Busscher Pedicure in Borne. Kies een eerste bezoek met intake of een vervolgbehandeling. U heeft geen account nodig.', 'Maak uw pedicureafspraak in Borne', 'Kies een eerste bezoek met intake of een vervolgbehandeling. U ziet de prijs en de duur voordat u bevestigt. U hoeft geen account aan te maken.'],
  '/mijn-afspraak': ['Mijn afspraak | Joanne Busscher Pedicure', 'Bekijk of wijzig uw afspraak via uw persoonlijke beveiligde koppeling.', 'Uw afspraak beheren', 'Gebruik de persoonlijke koppeling uit uw afspraakbevestiging om uw afspraak te bekijken of te wijzigen.'],
  '/privacy': ['Privacyverklaring | Joanne Busscher Pedicure', 'Lees hoe Joanne Busscher Pedicure omgaat met gegevens voor afspraken, klantcontact en facturatie.', 'Uw gegevens bij Joanne', 'Hier leest u welke gegevens nodig zijn voor uw afspraak en de praktijkadministratie, en bij wie u terechtkunt met vragen.'],
  '/voorwaarden': ['Afspraakvoorwaarden | Joanne Busscher Pedicure', 'Praktische afspraken over boeken, wijzigen, annuleren en betalen bij Joanne Busscher Pedicure in Borne.', 'Heldere afspraken over uw bezoek', 'Controleer de behandeling, prijs, datum en tijd voordat u een afspraak bevestigt. Hier vindt u de praktische afspraken over uw bezoek.'],
  '/beheer': ['Praktijkbeheer | Joanne Busscher', 'Beveiligd praktijkbeheer voor Joanne Busscher Pedicure.', 'Praktijkbeheer', 'Meld u aan om uw agenda, klanten en facturen te beheren.'],
};

export const LOCAL_COPY = {
  homeHeading: 'Uw pedicure in Borne en de regio Twente',
  homeIntro: 'De praktijk van Joanne Busscher is gevestigd aan de Veldovenweg 17 in Borne, in Twente. Ook vanuit Almelo, Hengelo, Hertme, Zenderen en Delden bent u welkom voor een afspraak in Borne.',
  regionIntro: PAGE_META[LOCAL_PAGE_PATH][3],
  visitHeading: 'Een behandeling die bij uw bezoek past',
  visitText: 'Komt u voor het eerst, kies dan een eerste afspraak met intake. Bent u al eerder bij Joanne geweest, dan kunt u een vervolgbehandeling kiezen. Voor gerichte verzorging of twijfel over de juiste behandeling kunt u eerst contact opnemen. De actuele prijs en gereserveerde tijd staan bij de behandeling.',
  locationHeading: 'Uw bezoek aan de praktijk in Borne',
  locationText: 'Uw afspraak vindt plaats aan de Veldovenweg 17, 7621 GR Borne. Gebruik dit adres voor uw route en kom op het afgesproken tijdstip. Heeft u vooraf een praktische vraag over uw bezoek? Bel of mail Joanne, zodat u weet waar u aan toe bent.',
};
// Helpful, non-medical information shared by the rendered site and initial HTML.
export const REGIONAL_GUIDES = {
  [ALMELO_PAGE_PATH]: {
    city: 'Almelo',
    linkLabel: 'Uw bezoek vanuit Almelo',
    summary: 'Voor wie een eerste pedicureafspraak buiten Almelo wil plannen: kies de behandeling en bereid de reis naar Borne voor.',
    sections: [
      { title: 'Een eerste pedicureafspraak vanuit Almelo', paragraphs: ['Als u nog niet eerder bij Joanne bent geweest, kiest u een eerste afspraak met intake. Zo is er tijd om kennis te maken en uw verzorgingswensen te bespreken. U hoeft geen specifieke klacht te hebben om uw voeten en nagels te laten verzorgen.', 'Wilt u vooraf weten welke afspraak passend is? Bekijk de behandelingen en actuele tarieven of overleg rechtstreeks met Joanne. De behandeling zelf vindt plaats in Borne, niet in Almelo.'], links: [['/eerste-afspraak', 'Zo verloopt uw eerste bezoek'], ['/tarieven', 'Bekijk de actuele prijzen']] },
      { title: 'Uw route van Almelo naar de praktijk', paragraphs: ['Vertrekt u vanuit Almelo, dan kunt u vooraf de reis naar de Veldovenweg 17 in Borne plannen. Kies hieronder een route per auto of openbaar vervoer en vul desgewenst uw eigen vertrekadres in. De routeplanner geeft de actuele reisopties; houd bij een eerste bezoek voldoende ruimte rondom uw afspraak.'], route: true },
      { title: 'Kies vooraf hoeveel tijd u nodig heeft', paragraphs: ['Een eerste afspraak heeft extra tijd voor de kennismaking. Voor een volgende afspraak kiest u de vervolgbehandeling. Wilt u een specifiek onderdeel laten verzorgen, neem dan vooraf contact op over een deelbehandeling. De actuele duur en prijs staan bij de behandelingen.', 'U hoeft zich niet eerst te registreren voor praktijkbeheer. Op de afspraakpagina ziet u de mogelijkheden om uw bezoek online te plannen of aan te vragen.'], links: [['/behandelingen', 'Kies de passende behandeling'], ['/afspraak?bezoek=eerste', 'Plan uw eerste afspraak']] },
    ],
    faq: [['Heeft Joanne een vestiging in Almelo?', 'Nee. Joanne ontvangt bezoekers vanuit Almelo op haar praktijkadres aan de Veldovenweg 17, 7621 GR Borne.'], ['Waar vind ik de prijs voor mijn eerste bezoek?', 'Op de tarievenpagina staan de actuele prijzen en gereserveerde tijden voor de verschillende behandelingen.']],
  },
  [HENGELO_PAGE_PATH]: {
    city: 'Hengelo, Overijssel',
    linkLabel: 'Uw bezoek vanuit Hengelo',
    summary: 'Voor wie vanuit Hengelo een persoonlijk verzorgingsmoment wil plannen: ontdek de mogelijkheden en route naar de praktijk in Borne.',
    sections: [
      { title: 'Een vast verzorgingsmoment in de omgeving van Hengelo', paragraphs: ['Werkt of woont u in Hengelo en wilt u persoonlijke voetverzorging in uw agenda inpassen? Bij Joanne kunt u tijdens uw afspraak bespreken welke reguliere verzorging bij uw wensen past en of u opnieuw wilt komen. Een vervolgafspraak is niet gebonden aan een vaste termijn voor iedereen.', 'Wanneer u al klant bent, gebruikt u de vervolgafspraak. Komt u voor het eerst, dan kiest u de intake zodat er tijd is om kennis te maken.'], links: [['/voetverzorging-borne', 'Lees over reguliere voetverzorging'], ['/afspraak?bezoek=vervolg', 'Bekijk de afspraakmogelijkheden']] },
      { title: 'Van Hengelo (Overijssel) naar Borne', paragraphs: ['Het bezoek vindt plaats op één adres: Veldovenweg 17, 7621 GR Borne. Bepaal vanaf uw vertrekpunt in Hengelo welke reiswijze geschikt is. De routeknoppen openen een actuele routeplanner; pas het vertrekpunt aan uw eigen situatie aan.', 'Wilt u uw bezoek combineren met werk of andere afspraken? Controleer de gereserveerde behandeltijd op de tarievenpagina en neem de reistijd mee in uw planning.'], route: true },
      { title: 'Zo stemt u een passend moment af', paragraphs: ['Bekijk de online afspraakmogelijkheden en selecteer de behandeling die bij uw bezoek past. Wanneer u een voorkeur moet doorgeven, wacht u op de afspraakbevestiging van Joanne voordat u vertrekt. Neem bij een vraag over een deelbehandeling rechtstreeks contact op.', 'Kijk ook vooraf naar de actuele prijs en duur. Zo kunt u goed bepalen of een pedicureafspraak in Borne bij uw wensen en dagplanning past.'], links: [['/tarieven', 'Bekijk prijzen en duur'], ['/contact', 'Overleg met Joanne']] },
    ],
    faq: [['Kan ik vanuit Hengelo naar Joanne Busscher Pedicure?', 'Ja, bezoekers uit Hengelo (Overijssel) zijn welkom op de praktijklocatie in Borne.'], ['Waar kan ik een vervolgafspraak regelen?', 'Bekijk de afspraakpagina of overleg persoonlijk met Joanne over een passend moment.']],
  },
};
// The contact and visitor guidance must remain available when live services
// are still loading, including on the prerendered pages.
export const VISIT_GUIDES = {
  '/contact': {
    heading: 'Uw route naar de praktijk in Borne',
    paragraphs: [
      'Vertrekt u vanuit Almelo of Hengelo? Kies hieronder uw vertrekplaats en daarna de auto of het openbaar vervoer. De routeplanner heeft het praktijkadres in Borne al als bestemming. Vervang de plaatsnaam bij het vertrekpunt door uw eigen adres voor de route vanaf uw voordeur.',
      'Reist u vanaf een andere plek? Open de kaart bij het praktijkadres en kies daar uw vertrekpunt.',
      'Kies de dag van uw afspraak en stel de aankomsttijd in. Zo ziet u ook de overstappen en de looproute vanaf de halte als u met het openbaar vervoer reist.',
    ],
    links: [['/tarieven', 'Tarieven en reistijd berekenen'], ...Object.entries(REGIONAL_GUIDES).map(([path, guide]) => [path, guide.linkLabel]), [LOCAL_PAGE_PATH, 'Borne en omgeving']],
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

export const REGION_HEADING = 'Uw pedicureafspraak vanuit Almelo of Hengelo';
export const REGION_INTRO = 'Borne ligt in Twente. Wilt u ook buiten uw eigen woonplaats kijken voor een reguliere pedicure? Bereid uw bezoek aan de praktijk in Borne voor met deze informatie over uw vertrekplaats en afspraak.';
export function practiceMap(practice = PUBLIC_PRACTICE) {
  const { address, postalCode, city } = practice;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([address, postalCode, city].join(' '))}`;
}

export function regionalRoute(city, mode) {
  return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(city + ', Nederland')}&destination=${encodeURIComponent(PUBLIC_PRACTICE.address + ', ' + PUBLIC_PRACTICE.postalCode + ' ' + PUBLIC_PRACTICE.city + ', Nederland')}&travelmode=${mode}`;
}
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
  ['Kan ik ook vanuit een plaats in de omgeving komen?', 'Ja, ook als u in Almelo, Hengelo, Hertme, Zenderen, Delden of elders in Twente woont, bent u welkom voor een afspraak in de praktijk in Borne.'],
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
  if (page.path !== '/') graph[2].breadcrumb = { '@id': `${page.canonical}#breadcrumb` };
  if (['/', '/behandelingen', '/tarieven', '/afspraak', '/eerste-afspraak', CARE_PAGE_PATH, LOCAL_PAGE_PATH, ALMELO_PAGE_PATH, HENGELO_PAGE_PATH].includes(page.path)) graph.push({ '@type': 'Service', '@id': `${SITE_ORIGIN}/#reguliere-pedicure`, name: 'Reguliere pedicure en voetverzorging', serviceType: 'Reguliere pedicure', provider: { '@id': businessId }, availableChannel: { '@type': 'ServiceChannel', serviceLocation: { '@id': businessId } }, url: `${SITE_ORIGIN}/behandelingen/` });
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
