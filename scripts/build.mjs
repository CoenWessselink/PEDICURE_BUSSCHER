import {choice} from '../src/choice.mjs';
import { build } from 'vite';
import { build as bundle } from 'esbuild';
import { readdir,readFile,writeFile,mkdir,cp } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { SITE_ORIGIN, PUBLIC_PRACTICE, PAGE_META, PRIVATE_PATHS, LOCAL_PAGE_PATH, LOCAL_COPY, LOCAL_FAQ, TWENTE_ROUTES, CARE_PAGE_PATH, CARE_SECTIONS, CARE_FAQ, CARE_TEASER, REGIONAL_GUIDES, VISIT_GUIDES, practiceMap, REGION_HEADING, REGION_INTRO, regionalRoute, guideRoutes, VILLAGE_ROUTES, SOCIAL_IMAGE, SOCIAL_IMAGE_ALT, canonicalPath, canonicalUrl, pageSeo, structuredDataJson } from '../src/seo.js';
await build();
await cp('assets','dist/assets',{recursive:true});
let sha=process.env.CF_PAGES_COMMIT_SHA||process.env.BUILD_SHA;
if(!sha){try{sha=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();}catch{sha='local';}}
await bundle({entryPoints:['server/worker.js'],outfile:'dist/_worker.js',bundle:true,format:'esm',target:'es2022',platform:'browser',minify:true,define:{__BUILD_SHA__:JSON.stringify(sha)},external:['cloudflare:workers','cloudflare:sockets']});
const origin=SITE_ORIGIN;
const contactFile = ['BEGIN:VCARD','VERSION:3.0','N:Busscher;Joanne;;;','FN:'+PUBLIC_PRACTICE.name,
 'ORG:'+PUBLIC_PRACTICE.name,'TEL;TYPE=WORK,VOICE:+31654331250',
 'ADR;TYPE=WORK:;;'+PUBLIC_PRACTICE.address+';'+PUBLIC_PRACTICE.city+';;'+PUBLIC_PRACTICE.postalCode+';Nederland',
 'URL:'+origin+'/','END:VCARD',''].join('\r\n')
await writeFile('dist/joanne-busscher-pedicure.vcf',contactFile)
const assets=await readdir('dist/assets')
const publicEntry=assets.find(name=>/^PublicApp-[\w-]+\.js$/.test(name))
const publicStyle=assets.find(name=>/^PublicApp-[\w-]+\.css$/.test(name))
const preload=[publicEntry && `<link rel="modulepreload" crossorigin href="/assets/${publicEntry}">`,
 publicStyle && `<link rel="preload" as="style" crossorigin href="/assets/${publicStyle}">`].filter(Boolean).join('')
const heroHint='<link rel="preload" as="image" type="image/webp" imagesrcset="/assets/hero-praktijkruimte-960.webp 960w, /assets/hero-praktijkruimte-1400.webp 1400w" imagesizes="(max-width: 760px) 100vw, 52vw" fetchpriority="high">'

const routes=PAGE_META;
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const privateRoutes = PRIVATE_PATHS;
const publicUrl = canonicalUrl;
const contact = '<p>U vindt de praktijk aan <strong>Veldovenweg 17, 7621 GR Borne</strong>. Voor vragen kunt u bellen op <a href="tel:+31654331250">06-54331250</a> of mailen naar <a href="mailto:joannebusscher@live.nl">joannebusscher@live.nl</a>.</p>';
const bookingLink = '<a class="jp-button" href="/afspraak">Maak een afspraak <span aria-hidden="true">↗</span></a>';
const treatments = '<div class="jp-cards"><section><h2>Eerste afspraak met intake</h2><p>Een kennismaking en pedicurebehandeling, met ruimte om uw wensen te bespreken en de verzorging rustig door te nemen.</p><a href="/eerste-afspraak">Lees over uw eerste bezoek</a></section><section><h2>Pedicurebehandeling</h2><p>Een vervolgafspraak voor de verzorging van uw voeten. Bij het kiezen van uw behandeling ziet u de prijs en gereserveerde tijd.</p><a href="/afspraak?bezoek=vervolg">Plan een vervolgafspraak</a></section><section><h2>Deelbehandeling</h2><p>Gerichte verzorging van een onderdeel. Neem contact op om te bespreken welke afspraak daarvoor passend is.</p><a href="/contact">Overleg over een deelbehandeling</a></section></div>';
// Useful page-specific content is present before JavaScript loads. Prices and
// availability stay live data; a static build must not publish stale amounts.
const detail = {
 '/': `${bookingLink}<p><a href="/tarieven/">Tarieven en duur</a> · <a href="/contact/">Contact en route</a> · <a href="tel:+31654331250">Bel 06-54331250</a></p>
  <section class="jp-section"><h2>Waar mag ik u mee helpen?</h2><p>${esc(LOCAL_COPY.welcome)}</p><p>${esc(LOCAL_COPY.aftercare)}</p>
  <p><a href="/behandelingen/">Alle behandelingen</a> · <a href="/eerste-afspraak/">Zo gaat uw eerste bezoek</a></p></section>
  <section class="jp-section"><h2>Uw afspraak eenvoudig geregeld</h2><p>Kies eerst uw behandeling en bekijk de prijs en duur. U ziet daarna of u direct een tijd kunt kiezen of uw voorkeursdagen kunt doorgeven. Bij een aanvraag stemt Joanne de datum en tijd met u af.</p><p>Bewaar de persoonlijke link bij uw bevestiging om uw afspraak te bekijken of te wijzigen.</p></section>
  <section class="jp-section"><h2>Welkom in Borne</h2>${contact}</section>`,
 '/behandelingen': `${treatments}<section class="jp-section"><h2>Welke afspraak kiest u?</h2><p>Kies een eerste afspraak wanneer u nog niet eerder bij Joanne bent geweest. Voor een volgende behandeling kiest u een vervolgafspraak. Bij het boeken krijgt u de actuele duur en prijs te zien, voordat u uw keuze bevestigt.</p><p>Heeft u een specifieke vraag of twijfelt u welke behandeling geschikt is? Neem rechtstreeks contact op. Relevante bijzonderheden bespreekt u persoonlijk met Joanne.</p>${bookingLink}</section><section class="jp-section"><h2>Vragen over voetverzorging</h2>${contact}<p>Meer praktische informatie staat bij <a href="/eerste-afspraak">uw eerste afspraak</a> en bij de <a href="/tarieven">tarieven</a>.</p></section>`,
 '/eerste-afspraak': `<section class="jp-section"><h2>Ruimte voor een goede start</h2><ol><li><strong>Kennismaken.</strong> We bespreken uw wensen en hoe uw voeten aanvoelen.</li><li><strong>De behandeling.</strong> Joanne bekijkt uw voeten en bespreekt welke verzorging passend is.</li><li><strong>Advies voor thuis.</strong> U krijgt praktische uitleg en kunt een vervolgafspraak plannen.</li></ol></section><section class="jp-section"><h2>Voorbereiden op uw afspraak</h2><p>Kom op het afgesproken tijdstip en neem eventuele relevante informatie mee. Heeft u een vraag over uw voeten of twijfelt u of een behandeling geschikt is? Neem vooraf even contact op.</p><p>Kies online de behandeling voor een eerste bezoek. Controleer de gereserveerde tijd en de prijs.</p><p>Bekijk vóór uw eerste bezoek de <a href="/behandelingen/">pedicurebehandelingen</a> en <a href="/tarieven/">actuele tarieven</a>. Woont u in Borne of omgeving? Lees meer over <a href="/voetverzorging-borne/">reguliere voetverzorging in Borne</a> en <a href="/contact/">de route naar de praktijk</a>.</p><a class="jp-button" href="/afspraak?bezoek=eerste">Plan uw eerste bezoek <span aria-hidden="true">↗</span></a></section><section class="jp-section"><h2>Eerst iets vragen?</h2>${contact}</section>`,
 '/tarieven': `<section class="jp-section"><h2>Een behandeling kiezen</h2><p>De praktijk biedt een eerste afspraak met intake, een pedicurevervolgbehandeling en deelbehandelingen in overleg. Bekijk bij het online kiezen van uw behandeling de actuele prijs en duur.</p><p>De getoonde bedragen bij het boeken zijn klantprijzen. Aanvullende handelingen en de bijbehorende kosten worden eerst met u besproken.</p>${bookingLink}<p><a href="/behandelingen">Lees wat de behandelingen inhouden</a>.</p></section><section class="jp-section"><h2>Betalen en uw factuur</h2><p>Betaling vindt plaats volgens de afspraken die u met Joanne maakt. De beschikbare betaalwijze en een eventuele betalingstermijn staan op de factuur of worden tijdens uw bezoek toegelicht.</p></section><section class="jp-section"><h2>Vragen over de prijs?</h2><p><a href="/contact/">Vraag Joanne naar de kosten van een deelbehandeling.</a></p>${contact}</section>`,
 '/over-joanne': `<section class="jp-section"><h2>Hallo, ik ben Joanne.</h2><p>Ik bied voetverzorging met persoonlijke aandacht. Tijdens uw afspraak is er ruimte voor uw vragen en de verzorging die bij u past.</p><p>Ik vind het prettig dat u weet wat er gebeurt. Daarom bespreken we uw wensen en de behandeling en krijgt u uitleg voor de verzorging thuis.</p><ul><li>Ruimte voor uw wensen en vragen.</li><li>Voetverzorging die we samen bespreken.</li><li>Een vaste plek voor uw pedicureafspraak in Borne.</li></ul></section><section class="jp-section"><h2>Komt u voor het eerst?</h2><p>Lees hoe <a href="/eerste-afspraak">uw eerste bezoek</a> verloopt of bekijk de <a href="/behandelingen">behandelingen</a>. U kunt uw afspraak online plannen of eerst persoonlijk contact opnemen.</p><p><a href="/tarieven/">Bekijk de tarieven per behandeling</a> of bekijk <a href="/contact/">de route naar de Veldovenweg 17 in Borne</a>.</p>${bookingLink}${contact}</section>`,
 '/contact': `<section class="jp-section"><h2>Zo bereikt u Joanne</h2>${contact}<ul><li><a href="tel:+31654331250">Bel 06-54331250</a></li><li><a href="https://wa.me/31654331250">Stuur een WhatsApp-bericht</a></li><li><a href="mailto:joannebusscher@live.nl">Stuur een e-mail</a></li></ul><p>Deel via gewone e-mail of WhatsApp alleen praktische informatie. Bijzonderheden over uw gezondheid kunt u rechtstreeks met Joanne bespreken.</p></section><section class="jp-section"><h2>Praktijkadres</h2><address>Joanne Busscher Pedicure<br />Veldovenweg 17<br />7621 GR Borne</address><p><a href="${esc(practiceMap())}">Plan uw route in Google Maps</a>.</p></section><section class="jp-section"><h2>Behandeling op afspraak</h2><p><a href="/tarieven/">Bekijk eerst de prijzen en de behandeltijd</a>.</p><p>Bekijk bij het online boeken welke dagen en tijden beschikbaar zijn. Heeft u geen passend moment gevonden? Neem contact op om samen te overleggen.</p>${bookingLink}</section>`,
 '/privacy': `<section class="jp-section"><h2>Wie uw gegevens gebruikt</h2>${contact}<p>Joanne Busscher Pedicure gebruikt uw gegevens voor de afspraken en administratie van de praktijk.</p></section><section class="jp-section"><h2>Welke gegevens en waarvoor</h2><p>Bij online boeken vragen we uw naam, e-mailadres en telefoonnummer. We bewaren daarnaast uw gekozen behandeling, afspraakmoment en wijzigingen. Deze gegevens zijn nodig om de afspraak uit te voeren, u te bereiken en de planning bij te houden.</p><p>Voor facturatie worden de noodzakelijke factuur- en betaalgegevens vastgelegd. Aanvullende adresgegevens worden alleen gevraagd wanneer deze nodig zijn voor de administratie.</p></section><section class="jp-section"><h2>Afspraakberichten en wachtlijst</h2><p>U kunt berichten ontvangen die bij uw afspraak horen, zoals een bevestiging, wijziging of herinnering. Meldt u zich aan voor de wachtlijst, dan gebruiken we de opgegeven voorkeuren om contact op te nemen over een passend moment. U kunt zich weer afmelden door contact op te nemen.</p></section><section class="jp-section"><h2>Gezondheidsinformatie</h2><p>Het online boekingsformulier is bedoeld voor contact- en afspraakgegevens. Vul hier geen diagnoses, medische voorgeschiedenis of andere gevoelige informatie in. Bespreek relevante bijzonderheden rechtstreeks met Joanne.</p></section><section class="jp-section"><h2>Toegang en beveiliging</h2><p>De beheeromgeving is beveiligd. Alleen bevoegde personen mogen klantgegevens bekijken. Uw persoonlijke afspraaklink geeft toegang tot die afspraak: behandel deze als privé en deel hem alleen als dat nodig is.</p><p>Voor de website en afspraakberichten kunnen technische dienstverleners worden gebruikt. Zij mogen gegevens alleen verwerken voor de betreffende dienstverlening. De actuele gegevens over deze dienstverleners zijn op te vragen bij de praktijk.</p></section><section class="jp-section"><h2>Bewaren en uw rechten</h2><p>Gegevens worden bewaard zolang dat nodig is voor de afspraken, dienstverlening en wettelijke administratie. Voor facturen geldt in het algemeen een fiscale bewaartermijn van zeven jaar. Die termijn geldt niet automatisch voor alle andere klantgegevens.</p><p>U kunt vragen om inzage, correctie, een kopie of verwijdering van uw persoonsgegevens. Wettelijke bewaarplichten kunnen betekenen dat bepaalde administratie bewaard moet blijven. U kunt ook een klacht indienen bij de Autoriteit Persoonsgegevens.</p></section><section class="jp-section"><h2>Cookies en metingen</h2><p>De website gebruikt functionele technieken om pagina’s en formulieren te laten werken. Bij aanmelden in de beheeromgeving wordt een beveiligde sessiecookie gebruikt. Voor online boeken hoeft u geen account aan te maken. Niet-noodzakelijke tracking wordt alleen gebruikt nadat daarvoor de benodigde keuze is aangeboden.</p></section>`,
 '/voorwaarden': `<section class="jp-section"><h2>Een afspraak maken</h2><p>Een online afspraak staat vast wanneer u na het bevestigen een opgeslagen afspraak te zien krijgt. Controleer uw behandeling, prijs, datum, tijd en contactgegevens voordat u bevestigt. Bewaar de bevestiging en uw persoonlijke beheerkoppeling.</p></section><section class="jp-section"><h2>Uw eerste bezoek</h2><p>Komt u voor het eerst, kies dan de behandeling voor een eerste afspraak. Zo wordt voldoende tijd gereserveerd. Bij twijfel kunt u vooraf contact opnemen.</p></section><section class="jp-section"><h2>Wijzigen en annuleren</h2><p>Bij het boeken en in uw bevestiging ziet u tot wanneer u uw afspraak zelf kunt wijzigen of annuleren. Verplaatsen kan alleen wanneer een nieuw moment beschikbaar is. Neem voor een wijziging op korte termijn telefonisch contact op.</p><p>Een annulering is verwerkt zodra dit bij uw afspraak wordt weergegeven. Een verzoek via e-mail of WhatsApp is pas afgehandeld nadat Joanne dit heeft bevestigd.</p></section><section class="jp-section"><h2>Tarieven en betaling</h2><p>De prijs van de gekozen behandeling wordt bij uw boeking getoond en vastgelegd. Eventuele aanvullende handelingen en de bijbehorende kosten worden eerst met u besproken. Betaling vindt plaats volgens de afspraken die u met Joanne maakt. De beschikbare betaalwijze en eventuele betalingstermijn staan op de factuur of worden tijdens uw bezoek toegelicht.</p></section><section class="jp-section"><h2>Te laat of verhinderd</h2><p>Neem zo snel mogelijk contact op als u later komt of verhinderd bent. Dan kan Joanne met u bespreken wat nog mogelijk is. Eventuele afzonderlijke afspraken over kosten worden vooraf met u besproken.</p></section><section class="jp-section"><h2>Een passend bezoek</h2><p>Vertel Joanne over bijzonderheden die van belang zijn voor de behandeling. Wanneer eerst overleg of andere zorg nodig is, wordt dat met u besproken. De website doet geen uitspraak over vergoeding door een zorgverzekeraar.</p></section><section class="jp-section"><h2>Vragen of een klacht</h2><p>Laat het weten als iets niet naar wens verloopt, zodat uw vraag persoonlijk kan worden besproken.</p>${contact}</section>`,
 '/afspraak': `<p><a href="/tarieven/">Tarieven vergelijken</a> · <a href="/contact/">Contact en route</a></p><section class="jp-section"><h2>Uw afspraak in vier stappen</h2><ol><li><strong>Behandeling.</strong> Geef aan of dit uw eerste bezoek is en kies een passende behandeling.</li><li><strong>Moment.</strong> Kies een beschikbare tijd of geef bij een aanvraag uw voorkeursdagen door.</li><li><strong>Gegevens.</strong> Vul uw naam, e-mailadres en telefoonnummer in. Een account is niet nodig.</li><li><strong>Bevestigen.</strong> Controleer uw keuze en bevestig uw afspraak of verstuur uw aanvraag.</li></ol><p>Heeft u voorkeursdagen doorgegeven? Joanne neemt contact met u op. Uw afspraak staat vast zodra u een bevestiging met datum en tijd heeft ontvangen. Bewaar uw persoonlijke afspraaklink om uw bezoek later te bekijken of te wijzigen.</p></section><section class="jp-section"><h2>Liever persoonlijk plannen?</h2>${contact}<p>U kunt eerst de <a href="/behandelingen">behandelingen</a>, <a href="/eerste-afspraak">informatie over uw eerste bezoek</a> en <a href="/voorwaarden">afspraakvoorwaarden</a> bekijken.</p></section>`,
 '/mijn-afspraak': `<section class="jp-section"><h2>Uw persoonlijke koppeling</h2><p>U vindt de koppeling bij uw boekingsbevestiging. Daarmee kunt u uw afspraak bekijken en waar mogelijk wijzigen of annuleren. Behandel deze koppeling als privé.</p><p>Heeft u de link niet meer of wilt u een wijziging op korte termijn bespreken? Neem rechtstreeks contact op.</p>${contact}</section>`,
 '/beheer': `<section class="jp-section"><h2>Een afspraak maken?</h2><p>Als klant heeft u geen beheeraccount nodig. Maak uw afspraak via de website of gebruik de persoonlijke koppeling uit uw afspraakbevestiging.</p>${bookingLink}${contact}</section>`,
};
// Local information is shared with the visible React pages. Do not copy prices
// or invent practice hours here: those are managed in the live administration.
const localIntroduction = `<section class="jp-section"><h2>${esc(LOCAL_COPY.homeHeading)}</h2><p>${esc(LOCAL_COPY.homeIntro)}</p><p><a href="${canonicalPath(LOCAL_PAGE_PATH)}">${esc(LOCAL_COPY.regionLink)}</a> · ${Object.entries(REGIONAL_GUIDES).map(([path,guide])=>`<a href="${canonicalPath(path)}">${esc(guide.linkLabel)}</a>`).join(' · ')}.</p></section>`;
detail['/'] += `<section class="jp-section"><h2>Welke afspraak past bij u?</h2><div class="jp-cards"><section><h3>Ik kom voor het eerst</h3><p>Kies bij uw eerste bezoek de behandeling met intake, ook als u al bij een andere pedicure was. Zo is er tijd om kennis te maken en uw wensen te bespreken.</p><a href="/afspraak?bezoek=eerste">Plan uw eerste bezoek</a></section><section><h3>Ik ben al klant</h3><p>Wilt u dezelfde verzorging als de vorige keer? Kies dan een vervolgbehandeling. U hoeft geen account aan te maken.</p><a href="/afspraak?bezoek=vervolg">Plan uw vervolgafspraak</a></section></div><p>Alleen uw nagels laten verzorgen? <a href="/contact/">Overleg met Joanne over een deelbehandeling.</a> U kunt ook de <a href="/tarieven/">prijs bekijken en uw reistijd meetellen.</a></p></section>`;
detail['/'] += localIntroduction;
for (const [path, guide] of Object.entries(VISIT_GUIDES)) {
  const text = guide.paragraphs.map(p => `<p>${esc(p)}</p>`).join('');
  const links = guide.links.map(([to, label]) => `<a href="${canonicalPath(to)}">${esc(label)}</a>`).join(' · ');
  detail[path] += `<section class="jp-section"><h2>${esc(guide.heading)}</h2>${text}<p>${links}</p></section>`;
}
detail[LOCAL_PAGE_PATH] = `<section class="jp-section"><h2>${esc(LOCAL_COPY.locationHeading)}</h2><p>${esc(LOCAL_COPY.locationText)}</p>
  <p>${TWENTE_ROUTES.map(({ href, label }) => `<a href="${esc(href)}">${esc(label)}</a>`).join(' · ')}</p></section>`;
const regionalLinks = `<section class="jp-section"><h2>${esc(REGION_HEADING)}</h2><p>${esc(REGION_INTRO)}</p>${Object.entries(REGIONAL_GUIDES).map(([path,guide])=>`<section><h3><a href="${canonicalPath(path)}">${esc(guide.linkLabel)}</a></h3><p>${esc(guide.summary)}</p></section>`).join('')}</section>`;
detail[LOCAL_PAGE_PATH] += regionalLinks + VILLAGE_ROUTES.map(({ heading, text, places, mode }) =>
  `<section class="jp-section"><h3>${esc(heading)}</h3><p>${esc(text)}</p><p>${places.map(place =>
    `<a href="${esc(regionalRoute(place,mode))}">Vanuit ${esc(place)}</a>`).join(' · ')}</p></section>`
).join('');
detail[LOCAL_PAGE_PATH] += `<section class="jp-section"><h2>De terugreis met het ov</h2><p>${esc(LOCAL_COPY.timingText)}</p></section>
  <section class="jp-section"><h2>${esc(LOCAL_COPY.visitHeading)}</h2><p>${esc(LOCAL_COPY.visitText)}</p><p>${esc(LOCAL_COPY.returnText)}</p>
  <p><a href="/eerste-afspraak/">Uw eerste bezoek</a> · <a href="/behandelingen/">Behandelingen</a> · <a href="/tarieven/">Alle tarieven</a> · <a href="/contact/">Overleg met Joanne</a></p>
  ${contact}${bookingLink}</section>
  <section class="jp-section"><h2>Vragen over uw bezoek aan Borne</h2>${LOCAL_FAQ.map(([q,a])=>`<section><h3>${esc(q)}</h3><p>${esc(a)}</p></section>`).join('')}</section>`;
for (const [path,guide] of Object.entries(REGIONAL_GUIDES)) {
  const routeLinks = guideRoutes(guide).map(({href, label}) =>
    `<a href="${esc(href)}">${esc(label)}</a>`).join(' · ');
  detail[path] = guide.sections.map(({title, paragraphs, links, route}) =>
    `<section class="jp-section"><h2>${esc(title)}</h2>${paragraphs.map(p => `<p>${esc(p)}</p>`).join('')}
    ${route ? `<p>${routeLinks}</p>` : ''}
    ${links ? `<p>${links.map(([href, label]) => `<a href="${canonicalPath(href)}">${esc(label)}</a>`).join(' · ')}</p>` : ''}</section>`
  ).join('') + `<section class="jp-section"><h2>Uw bezoek vanuit ${esc(guide.city.split(',')[0])}</h2>
    ${guide.faq.map(([q,a]) => `<section><h3>${esc(q)}</h3><p>${esc(a)}</p></section>`).join('')}</section>
    <section class="jp-section">${contact}${bookingLink}<p><a href="${canonicalPath(LOCAL_PAGE_PATH)}">Andere vertrekplaats in Twente</a></p></section>`;
}
const careTeaser = `<section class="jp-section"><h2>${esc(CARE_TEASER.heading)}</h2><p>${esc(CARE_TEASER.text)}</p><p><a href="${canonicalPath(CARE_PAGE_PATH)}">${esc(CARE_TEASER.label)}</a></p></section>`;
for (const path of ['/', '/behandelingen', LOCAL_PAGE_PATH]) detail[path] += careTeaser;
detail[CARE_PAGE_PATH] = CARE_SECTIONS.map(({title, paragraphs, links}) => `<section class="jp-section"><h2>${esc(title)}</h2>${paragraphs.map(p => `<p>${esc(p)}</p>`).join('')}<p>${links.map(([href,label])=>`<a href="${canonicalPath(href)}">${esc(label)}</a>`).join(' · ')}</p></section>`).join('') + `<section class="jp-section"><h2>Vragen over reguliere voetverzorging</h2>${CARE_FAQ.map(([q,a])=>`<section><h3>${esc(q)}</h3><p>${esc(a)}</p></section>`).join('')}</section>${contact}${bookingLink}`;
for (const path of [LOCAL_PAGE_PATH, CARE_PAGE_PATH, ...Object.keys(REGIONAL_GUIDES)]) {
  detail[path] += `<p><a href="/">${esc(LOCAL_COPY.practiceLink)}</a></p>`;
}
detail['/404'] = '<section class="jp-section"><h2>Waar kunnen we u mee helpen?</h2><p><a href="/">Naar de homepage</a> · <a href="/behandelingen/">Pedicurebehandelingen</a> · <a href="/contact/">Contact met Joanne</a></p></section>';
const fallbackStyle = '<style id="jb-prerender-style">body{margin:0}#jb-prerender{font:15px/1.8 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#332e2b;background:#fffdfa;min-height:100vh}#jb-prerender *{box-sizing:border-box}#jb-prerender .jp-wrap{width:min(1120px,calc(100% - 48px));margin:auto}#jb-prerender a{color:#713a49;text-underline-offset:4px}#jb-prerender .jp-header{padding:24px 0;border-bottom:1px solid #e6ded6}#jb-prerender .jp-header .jp-wrap{display:flex;align-items:center;justify-content:space-between;gap:24px}#jb-prerender .jp-logo{display:block;width:240px;height:auto}#jb-prerender nav{display:flex;flex-wrap:wrap;gap:12px 24px;font-size:13px}#jb-prerender nav a{text-decoration:none}#jb-prerender nav a[aria-current=page]{text-decoration:underline}#jb-prerender main{padding:56px 0 64px}#jb-prerender .jp-eyebrow{font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#713a49;margin:0 0 16px}#jb-prerender h1,#jb-prerender h2{font-family:Georgia,"Times New Roman",serif;font-weight:400;line-height:1.16;letter-spacing:-.03em}#jb-prerender h1{font-size:clamp(39px,5vw,65px);max-width:820px;margin:0 0 22px}#jb-prerender h2{font-size:31px;margin:0 0 17px}#jb-prerender p{max-width:780px;color:#62594f;margin:0 0 18px}#jb-prerender .jp-lead{font-size:17px;max-width:700px;margin-bottom:26px}#jb-prerender .jp-section{margin-top:42px}#jb-prerender .jp-button{display:inline-flex;align-items:center;gap:24px;padding:13px 22px;background:#713a49;color:white;border:1px solid #713a49;border-radius:5px;text-decoration:none;font-size:13px;font-weight:600;margin:6px 0 18px}#jb-prerender .jp-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;margin-top:27px}#jb-prerender .jp-cards>section{padding:27px;border:1px solid #e6ded6;border-radius:8px;background:#faf7f2}#jb-prerender .jp-cards h2{font-size:25px}#jb-prerender .jp-cards p,#jb-prerender .jp-cards a{font-size:13px}#jb-prerender li{margin:9px 0;color:#62594f}#jb-prerender ul,#jb-prerender ol{padding-left:22px;max-width:780px}#jb-prerender address{font-style:normal;margin-bottom:18px}#jb-prerender .jp-footer{background:#f6f1ea;border-top:1px solid #e6ded6;padding:30px 0}#jb-prerender .jp-footer nav{margin-top:18px;font-size:12px}#jb-prerender .jp-footer p{font-size:12px;margin:0}#jb-prerender .jp-skip{position:fixed;top:-100px;left:15px;z-index:1000;background:white;padding:13px}#jb-prerender .jp-skip:focus{top:12px}#jb-prerender a:focus-visible{outline:3px solid #aa7788;outline-offset:4px}@media(max-width:700px){#jb-prerender .jp-header .jp-wrap{display:block}#jb-prerender .jp-logo{width:230px;margin-bottom:18px}#jb-prerender nav{gap:9px 18px;font-size:12px}#jb-prerender main{padding-top:37px}#jb-prerender .jp-lead{font-size:15px}#jb-prerender .jp-cards{grid-template-columns:1fr}#jb-prerender .jp-cards>section{padding:24px}#jb-prerender .jp-section{margin-top:32px}#jb-prerender p,#jb-prerender li{font-size:14px}#jb-prerender h2{font-size:28px}}</style>';
function renderFallback(path, h1, copy) {
 const links = [['/','Home'],['/behandelingen','Behandelingen'],['/eerste-afspraak','Eerste afspraak'],['/tarieven','Tarieven'],['/over-joanne','Over Joanne'],[LOCAL_PAGE_PATH,'Twente'],['/contact','Contact'],['/afspraak','Afspraak maken']];
 return `<div id="jb-prerender"><a class="jp-skip" href="#jp-main">Naar de inhoud</a><header class="jp-header"><div class="jp-wrap"><a href="/" aria-label="Joanne Busscher Pedicure — home"><img class="jp-logo" src="/assets/logo-header-wide-520.webp" alt="Joanne Busscher Pedicure Borne" width="260" height="52" /></a><nav aria-label="Hoofdnavigatie">${links.map(([href,label])=>`<a href="${href}"${href===path?' aria-current="page"':''}>${label}</a>`).join('')}</nav></div></header><main id="jp-main" class="jp-wrap"><p class="jp-eyebrow">Joanne Busscher Pedicure · Borne</p><h1>${esc(h1)}</h1><p class="jp-lead">${esc(copy)}</p>${detail[path]}${choice(path)}</main><footer class="jp-footer"><div class="jp-wrap"><p>Joanne Busscher Pedicure · Veldovenweg 17 · 7621 GR Borne</p><p><a href="tel:+31654331250">06-54331250</a> · <a href="mailto:joannebusscher@live.nl">joannebusscher@live.nl</a></p><nav aria-label="Overige informatie"><a href="/privacy">Privacyverklaring</a><a href="/voorwaarden">Afspraakvoorwaarden</a><a href="/contact">Contact</a><a href="${canonicalPath(LOCAL_PAGE_PATH)}">${esc(LOCAL_COPY.regionLink)}</a>${Object.entries(REGIONAL_GUIDES).map(([path,guide])=>`<a href="${canonicalPath(path)}">${esc(guide.linkLabel)}</a>`).join('')}<a href="/voetverzorging-borne/">Reguliere voetverzorging</a><a href="/beheer" rel="nofollow">Beheer</a></nav></div></footer></div>`;
}
// Vite places module scripts in <head>; root replacement must not depend on
// a script immediately following the element. Count nested divs instead.
function replaceRootContents(html, content) {
 const opening = /<div\b[^>]*\bid\s*=\s*(?:"root"|'root'|root\b)[^>]*>/i.exec(html);
 if (!opening) throw new Error('Public prerender failed: #root was not found.');
 const start = opening.index + opening[0].length;
 const tags = /<\/?div\b[^>]*>/gi; tags.lastIndex = start;
 let depth = 1;
 for(let tag; (tag=tags.exec(html));) {
  depth += /^<\//.test(tag[0]) ? -1 : 1;
  if(depth===0) return html.slice(0,start)+content+html.slice(tag.index);
 }
 throw new Error('Public prerender failed: root closing tag was not found.');
}
function upsertMeta(html, attribute, key, content) {
 let found=false;
 const matcher=new RegExp(`\\b${attribute}\\s*=\\s*["']${key}["']`,'i');
 const replacement=`<meta ${attribute}="${esc(key)}" content="${esc(content)}"/>`;
 html=html.replace(/<meta\b[^>]*>/gi,tag=>{
  if(!matcher.test(tag)) return tag;
  if(found) return '';
  found=true; return replacement;
 });
 return found?html:html.replace('</head>',`${replacement}</head>`);
}
const template=await readFile('dist/index.html','utf8');
const seenTitles=new Set(),seenDescriptions=new Set();
const jsonLdHashes=new Set();
const outputPaths=[...Object.keys(routes), '/404'];
for(const path of outputPaths){
 const page=pageSeo(path);
 const {title,description,heading:h1,intro:copy}=page;
 if(seenTitles.has(title)||seenDescriptions.has(description)) throw new Error(`Duplicate SEO metadata for ${path}.`);
 seenTitles.add(title);seenDescriptions.add(description);
 let html=template.replace(/<title\b[^>]*>[\s\S]*?<\/title>/i,`<title>${esc(title)}</title>`);
 html=upsertMeta(html,'name','description',description);
 html=upsertMeta(html,'name','robots',page.robots);
 for(const [key,value] of Object.entries({'og:type':'website','og:locale':'nl_NL','og:site_name':PUBLIC_PRACTICE.name,'og:title':title,'og:description':description,'og:url':page.canonical,'og:image':SOCIAL_IMAGE,'og:image:alt':SOCIAL_IMAGE_ALT})) {
  if(page.known) html=upsertMeta(html,'property',key,value);
 }
 for(const [key,value] of Object.entries({'twitter:card':'summary','twitter:title':title,'twitter:description':description,'twitter:image':SOCIAL_IMAGE,'twitter:image:alt':SOCIAL_IMAGE_ALT})) {
  if(page.known) html=upsertMeta(html,'name',key,value);
 }
 if(!page.known) html=html.replace(/<meta\b[^>]*(?:property=["']og:|name=["']twitter:)[^>]*>/gi,'');
 let hasCanonical=false;
 html=html.replace(/<link\b[^>]*>/gi,tag=>{
  if(!/\brel\s*=\s*["']canonical["']/i.test(tag))return tag;
  if(hasCanonical||!page.canonical)return '';
  hasCanonical=true;return `<link rel="canonical" href="${page.canonical}"/>`;
 });
 if(!hasCanonical&&page.canonical)html=html.replace('</head>',`<link rel="canonical" href="${page.canonical}"/></head>`);
 html=replaceRootContents(html,renderFallback(path,h1,copy));
 html=html.replace(/<script\b[^>]*\btype\s*=\s*["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi,'');
 html=html.replace('</head>',`${privateRoutes.includes(path) ? "" : preload}${path==="/" ? heroHint : ""}${fallbackStyle}</head>`);
 const json=structuredDataJson(path);
 if(json){
  jsonLdHashes.add(`'sha256-${createHash('sha256').update(json).digest('base64')}'`);
  html=html.replace('</head>',`<script id="jb-structured-data" type="application/ld+json">${json}</script></head>`);
 }
 // Let navigation point directly to Cloudflare's final document URLs.
 html=html.replace(/href="(\/[^"<>]*)"/g,(_match,href)=>`href="${canonicalPath(href)}"`);
 if(!html.includes(`<h1>${esc(h1)}</h1>`)||!html.includes('id="jb-prerender"')||!html.includes('type="module"'))throw new Error(`Incomplete public page for ${path}.`);
 if(/boekingapp\.nl|\bsara\b/i.test(html))throw new Error(`Unexpected external booking reference in ${path}.`);
 if(path==='/404') await writeFile('dist/404.html',html);
 else {
  const dir=path==='/'?'dist':`dist${path}`;
  await mkdir(dir,{recursive:true});await writeFile(`${dir}/index.html`,html);
 }
}
const indexedRoutes=Object.keys(routes).filter(p=>!privateRoutes.includes(p));
// Editorial dates only. Rebuilding the application must not redate unchanged content.
const lastEdited = new Map(['/', '/tarieven', '/contact', '/afspraak', '/over-joanne', '/eerste-afspraak']
  .map(path => [path, ['/', '/tarieven', '/contact'].includes(path) ? '2026-12-29' : '2026-12-27']));
for (const path of ['/', '/contact', LOCAL_PAGE_PATH, ...Object.keys(REGIONAL_GUIDES)]) {
  lastEdited.set(path, '2026-12-31');
}
for (const path of ['/', '/afspraak', LOCAL_PAGE_PATH, CARE_PAGE_PATH, ...Object.keys(REGIONAL_GUIDES)]) {
  lastEdited.set(path, '2027-01-02');
}
await writeFile('dist/sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${indexedRoutes.map(p=>`  <url><loc>${publicUrl(p)}</loc>${lastEdited.has(p) ? `<lastmod>${lastEdited.get(p)}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`);
// Noindex entry pages remain crawlable so crawlers can see the directive.
// Authentication, not robots rules, protects the underlying private records.
await writeFile('dist/robots.txt',`User-agent: *\nAllow: /\nAllow: /api/public/config$\nDisallow: /api/\nDisallow: /cdn-cgi/l/email-protection\nSitemap: ${origin}/sitemap.xml\n`);
await writeFile('dist/_routes.json',JSON.stringify({version:1,include:['/api/*'],exclude:[]}));
const csp=`default-src 'self'; script-src 'self' ${[...jsonLdHashes].join(' ')}; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'self'; object-src 'none'`;
await writeFile('dist/_headers',`/*\n  Content-Security-Policy: ${csp}\n  X-Content-Type-Options: nosniff\n  Strict-Transport-Security: max-age=2592000\n  Referrer-Policy: same-origin\n  X-Frame-Options: DENY\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n/404.html\n  X-Robots-Tag: noindex, nofollow\n/api/*\n  Cache-Control: no-store\n/beheer*\n  X-Robots-Tag: noindex, nofollow\n/mijn-afspraak*\n  X-Robots-Tag: noindex, nofollow\n`);
await writeFile('dist/manifest.webmanifest',JSON.stringify({name:'Joanne Busscher Praktijk',short_name:'Joanne',start_url:'/beheer/',display:'standalone',background_color:'#fbf8f6',theme_color:'#913c57',icons:[{src:'/assets/icon-192.png',sizes:'192x192',type:'image/png'},{src:'/assets/icon-512.png',sizes:'512x512',type:'image/png'}]}));
console.log(`Built ${Object.keys(routes).length} prerendered pages, a real 404 page, ${indexedRoutes.length} sitemap entries, booking, practice management and Worker (${sha.slice(0,12)}).`);
