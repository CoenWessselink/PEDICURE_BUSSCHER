import {choice} from './choice.mjs';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ArrowLeft, ArrowUpRight, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, CalendarDays, Clock3, Phone, Mail, MapPin, Menu, X, Heart, Footprints, ShieldCheck, Sparkles, CircleAlert, LoaderCircle, Download, CalendarPlus, ListChecks, Car, Bike, TrainFront } from 'lucide-react';
import { api, euros, today } from './api.js';
import { PAGE_META, PUBLIC_PRACTICE, LOCAL_PAGE_PATH, LOCAL_COPY, LOCAL_FAQ, TWENTE_ROUTES, CARE_PAGE_PATH, CARE_SECTIONS, CARE_FAQ, CARE_TEASER, REGIONAL_GUIDES, VISIT_GUIDES, practiceMap, REGION_HEADING, REGION_INTRO, VILLAGE_ROUTES, regionalRoute, guideRoutes, canonicalPath, normalizePath, legacyPublicPath, applyPageMetadata } from './seo.js';
import './public.css';

const RouterContext = createContext(null);
const PracticeContext = createContext(null);
const NAV = [['/behandelingen', 'Behandelingen'], ['/eerste-afspraak', 'Eerste afspraak'], ['/tarieven', 'Tarieven'], ['/over-joanne', 'Over Joanne'], [LOCAL_PAGE_PATH, 'Twente'], ['/contact', 'Contact']];

function dateLabel(date, options = {}) {
  if (!date) return '';
  return new Intl.DateTimeFormat('nl-NL', { weekday: 'long', day: 'numeric', month: 'long', ...options }).format(new Date(`${date}T12:00:00`));
}
function shiftDate(date, count) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + count);
  return d.toISOString().slice(0, 10);
}
function daysBetween(from, to) { return Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86400000); }
function bookingDateRange(bookingStartDate = '', advanceDays = 90) {
  const currentDate = today();
  const start = /^\d{4}-\d{2}-\d{2}$/.test(bookingStartDate) ? bookingStartDate : '';
  const horizon = Number.isFinite(Number(advanceDays)) ? Math.max(0, Math.min(730, Number(advanceDays))) : 90;
  return { currentDate, first: start > currentDate ? start : currentDate, last: shiftDate(currentDate, horizon) };
}
function phoneHref(phone) { return `tel:${String(phone || '').replace(/[^+\d]/g, '')}`; }
function whatsappHref(phone) {
  let number = String(phone || '').replace(/\D/g, '');
  if (number.startsWith('0')) number = `31${number.slice(1)}`;
  return `https://wa.me/${number}`;
}
function uuid() { return globalThis.crypto?.randomUUID?.() || `booking-${Date.now()}-${Math.random().toString(36).slice(2)}`; }

function readPublicLocation() {
  const migrated = legacyPublicPath(window.location.href);
  if (migrated) window.history.replaceState(window.history.state, '', migrated);
  return window.location.pathname + window.location.search + window.location.hash;
}

function Link({ to, children, onClick, ...props }) {
  const { navigate } = useContext(RouterContext);
  const href = canonicalPath(to);
  return <a href={href} {...props} onClick={(event) => {
    onClick?.(event);
    if (!event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && !props.target && href.startsWith('/') && !href.startsWith('//')) {
      event.preventDefault();
      navigate(href);
    }
  }}>{children}</a>;
}

function ButtonLink({ to = '/afspraak', children = 'Maak een afspraak', secondary = false, ...props }) {
  return <Link to={to} className={`jb-button${secondary ? ' jb-button-secondary' : ''}`} {...props}>{children}<ArrowUpRight size={17} aria-hidden="true" /></Link>;
}

function Message({ children, error = false, className = '' }) {
  if (!children) return null;
  return <div className={`jb-message ${error ? 'jb-message-error' : ''} ${className}`} role={error ? 'alert' : 'status'}><CircleAlert size={20} aria-hidden="true" /><div>{children}</div></div>;
}

function Busy({ label = 'Even laden…' }) { return <div className="jb-busy" role="status"><LoaderCircle size={22} className="jb-spin" aria-hidden="true" />{label}</div>; }

function Header() {
  const { pathname } = useContext(RouterContext);
  const { practice } = useContext(PracticeContext);
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);
  return <>
    <div className="jb-topbar"><div className="jb-shell"><span>Persoonlijke voetverzorging in {practice.city || 'Borne'}</span><a href={phoneHref(practice.phone)}><Phone size={12} aria-hidden="true" />{practice.phone}</a></div></div>
    <header className="jb-header">
      <div className="jb-shell jb-header-inner">
        <Link to="/" className="jb-brand" aria-label={`${practice.name} — home`}><img src="/assets/logo-header-wide-520.webp" alt="Joanne Busscher Pedicure Borne" width="260" height="52" /></Link>
        <nav className={`jb-nav ${open ? 'is-open' : ''}`} id="public-navigation" aria-label="Hoofdnavigatie">
          {NAV.map(([to, label]) => <Link key={to} to={to} aria-current={pathname === to ? 'page' : undefined}>{label}</Link>)}
          <Link to="/afspraak" className="jb-nav-book">Afspraak maken<ArrowUpRight size={16} aria-hidden="true" /></Link>
        </nav>
        <button className="jb-menu-toggle" aria-label={open ? 'Menu sluiten' : 'Menu openen'} aria-expanded={open} aria-controls="public-navigation" onClick={() => setOpen(!open)}>{open ? <X size={25} /> : <Menu size={25} />}</button>
      </div>
    </header>
  </>;
}

function Footer() {
  const { practice } = useContext(PracticeContext);
  return <footer className="jb-footer">
    <div className="jb-shell jb-footer-grid">
      <div className="jb-footer-intro"><Link to="/"><img src="/assets/logo-wide-full-620.webp" width="270" height="54" alt="Joanne Busscher Pedicure Borne" loading="lazy" /></Link><p>Persoonlijke aandacht.<br />Verzorgde voeten. Een prettig gevoel.</p></div>
      <div><h2>De praktijk</h2>{NAV.map(([to, label]) => <Link key={to} to={to}>{to === LOCAL_PAGE_PATH ? 'Pedicure in Borne en Twente' : label}</Link>)}{Object.entries(REGIONAL_GUIDES).map(([to, guide]) => <Link key={to} to={to}>Vanuit {guide.city.split(',')[0]}</Link>)}<Link to={CARE_PAGE_PATH}>Reguliere voetverzorging</Link></div>
      <div><h2>Contact</h2><a href={phoneHref(practice.phone)}>{practice.phone}</a><a href={`mailto:${practice.email}`}>{practice.email}</a><p>{practice.address}<br />{practice.postalCode} {practice.city}</p><p className="jb-muted">Behandeling op afspraak.</p></div>
      <div className="jb-footer-action"><h2>Een moment voor uzelf</h2><p>Bekijk de behandelingen en neem contact op om uw bezoek te plannen.</p><ButtonLink /></div>
    </div>
    <div className="jb-shell jb-footer-bottom"><span>© {new Date().getFullYear()} Joanne Busscher Pedicure</span><div><Link to="/privacy">Privacy</Link><Link to="/voorwaarden">Afspraakvoorwaarden</Link><a href="/beheer/">Beheer</a></div></div>
  </footer>;
}

function BookingBanner() {
  return <section className="jb-booking-banner"><div className="jb-shell jb-banner-inner"><div><p className="jb-eyebrow">Goed voor uw voeten</p><h2>Uw volgende afspraak<br /><em>begint hier.</em></h2></div><div><p>Wilt u een afspraak maken? Bekijk de mogelijkheden of neem contact op om uw bezoek te bespreken.</p><ButtonLink /></div></div></section>;
}

function SectionHeading({ eyebrow, title, children, centered = false }) {
  return <div className={`jb-section-heading ${centered ? 'is-centered' : ''}`}><p className="jb-eyebrow">{eyebrow}</p><h2>{title}</h2>{children && <p>{children}</p>}</div>;
}

function ServiceCards({ limit }) {
  const { config, loading, loadError, reload } = useContext(PracticeContext);
  const services = (config?.services || []).filter(s => s.active !== false).slice(0, limit || undefined);
  if (loading) return <Busy label="Behandelingen laden…" />;
  if (loadError) return <Message error>De behandelingen kunnen tijdelijk niet worden geladen. <button className="jb-text-button" onClick={reload}>Opnieuw proberen</button></Message>;
  if (!services.length) return <p className="jb-muted">Neem contact op voor de behandelingen en actuele tarieven.</p>;
  return <div className="jb-service-grid">{services.map((service, i) => <article className="jb-service-card" key={service.id}>
    <span className="jb-service-icon" aria-hidden="true">{service.firstVisit ? <Heart size={25} /> : i % 2 ? <Footprints size={25} /> : <Sparkles size={25} />}</span>
    {service.firstVisit && <span className="jb-small-label">Uw eerste bezoek</span>}
    <h3>{service.name}</h3><p>{service.description || 'Zorgvuldige voetverzorging met aandacht voor uw wensen.'}</p>
    <div className="jb-service-meta"><span><Clock3 size={15} aria-hidden="true" />{service.needsReview ? 'Duur in overleg' : `${service.durationMinutes} minuten`}</span><strong>{euros(service.priceCents)}</strong></div>
    {service.onlineBookable && !service.needsReview ? <Link className="jb-card-link" to={`/afspraak?behandeling=${encodeURIComponent(service.id)}&bezoek=${service.firstVisit ? 'eerste' : 'vervolg'}`}>Kies deze behandeling<ArrowRight size={17} aria-hidden="true" /></Link> : <Link className="jb-card-link" to="/contact">Boeken in overleg<ArrowRight size={17} aria-hidden="true" /></Link>}
  </article>)}</div>;
}

const FAQ_ITEMS = [
  ['Ik kom voor het eerst. Wat kies ik?', 'Kies bij het boeken voor “Ik kom voor het eerst”. U ziet dan de behandeling voor een eerste bezoek, zodat er ruimte is om kennis te maken en uw wensen te bespreken.'],
  ['Hoe maak ik een vervolgafspraak?', 'Kies “Ik ben al klant”, selecteer uw behandeling en een beschikbaar moment. U kunt uw vervolgafspraak ook na de behandeling samen met Joanne plannen.'],
  ['Kan ik mijn afspraak veranderen?', 'Via de persoonlijke link bij uw bevestiging kunt u uw afspraak bekijken, verplaatsen of annuleren binnen de aangegeven termijn. Neem bij een wijziging op korte termijn telefonisch contact op.'],
  ['Wat als ik geen passend moment zie?', 'U kunt uw voorkeuren op de wachtlijst achterlaten of contact opnemen. Een plaats op de wachtlijst is nog geen afspraak.'],
];
const REQUEST_FAQ_ITEMS = [
  ['Hoe vraag ik een afspraak aan?', 'Kies uw behandeling in het online formulier en vul uw contactgegevens en voorkeursdagen in. Joanne stemt de datum en tijd met u af. U hoeft geen account aan te maken.'],
  ['Ik kom voor het eerst. Wat kies ik?', 'Kies de behandeling voor een eerste bezoek. Zo weet Joanne dat er ook ruimte nodig is voor een kennismaking.'],
  ['Is mijn aanvraag meteen een afspraak?', 'U ontvangt op het scherm een bevestiging dat uw aanvraag is opgeslagen. De afspraak is pas definitief nadat Joanne de datum en tijd met u heeft bevestigd.'],
  ['Kan ik ook persoonlijk een afspraak maken?', 'Ja, u kunt Joanne ook bellen of mailen. Een bestaande afspraak wijzigen of annuleren kan via de persoonlijke afspraaklink, als u die heeft ontvangen, of rechtstreeks met Joanne.'],
];
function FAQ({ title = 'Voor uw bezoek', items = FAQ_ITEMS }) {
  const { config } = useContext(PracticeContext);
  const answers = items === FAQ_ITEMS && config && !config.bookingEnabled ? REQUEST_FAQ_ITEMS : items;
  return <section className="jb-section jb-faq-section"><div className="jb-shell jb-faq-layout"><SectionHeading eyebrow="Veelgestelde vragen" title={title}>Een paar praktische antwoorden, zodat u weet waar u aan toe bent.</SectionHeading><div className="jb-faq">{answers.map(([q, a]) => <details key={q}><summary>{q}<ChevronDown size={18} aria-hidden="true" /></summary><p>{a}</p></details>)}</div></div></section>;
}

function VisitPrice({ first, hideFallback = false }) {
  const { config } = useContext(PracticeContext);
  const options = config?.services?.filter(s => s.active !== false && s.onlineBookable && !s.needsReview && Boolean(s.firstVisit) === first) || [];
  const service = options.length === 1 && options[0];
  const label = first ? 'Intake met behandeling' : 'Vervolgbehandeling';
  const exact = service && Number.isInteger(service.priceCents) && service.priceCents >= 0 && service.durationMinutes > 0;
  if (!exact && hideFallback) return null;
  return <Link className="jb-visit-rate" to="/tarieven">{exact
    ? <>{label} · {service.durationMinutes} min. · {euros(service.priceCents)}</>
    : 'Bekijk de tarieven en behandeltijd'}</Link>;
}

function Home() {
  const { config, practice } = useContext(PracticeContext);
  const [heading, ...continuation] = PAGE_META['/'][2].split('. ');
  const steps = config?.bookingEnabled
    ? [['01', 'Kies uw behandeling', 'Bekijk vooraf de duur en de prijs.'], ['02', 'Kies uw moment', 'Bekijk de beschikbare dagen en tijden.'], ['03', 'Bevestig uw afspraak', 'Vul uw gegevens in en controleer uw keuze.']]
    : [['01', 'Kies uw behandeling', 'Bekijk vooraf de duur en de prijs.'], ['02', 'Geef uw voorkeuren door', 'Vul online uw contactgegevens en voorkeursdagen in.'], ['03', 'Stem uw moment af', 'Joanne neemt contact op en bevestigt de datum en tijd.']];
  return <>
    <section className="jb-hero"><div className="jb-shell jb-hero-grid"><div className="jb-hero-copy"><p className="jb-eyebrow"><span />Joanne Busscher · Pedicure in Borne</p><h1>{heading}{continuation.length > 0 && <>. <em>{continuation.join('. ')}</em></>}</h1><p className="jb-hero-lead">{PAGE_META['/'][3]}</p><div className="jb-hero-actions">
      <ButtonLink>{config?.bookingEnabled === false ? 'Afspraak aanvragen' : 'Maak een afspraak'}</ButtonLink>
      <Link className="jb-inline-link" to="/tarieven">Tarieven en duur<ArrowRight size={16} aria-hidden="true" /></Link>
    </div>
    <div className="jb-hero-contact">
      <Link to="/contact"><MapPin size={16} aria-hidden="true" />Contact en route</Link>
      <a href={phoneHref(practice.phone)}><Phone size={15} aria-hidden="true" />Bel {practice.phone}</a>
    </div></div><figure className="jb-hero-photo"><img src="/assets/hero-praktijkruimte-960.webp" srcSet="/assets/hero-praktijkruimte-960.webp 960w, /assets/hero-praktijkruimte-1400.webp 1400w" sizes="(max-width: 760px) 100vw, 52vw" alt="Warm sfeerbeeld bij Joanne Busscher Pedicure" width="960" height="768" fetchPriority="high" /><figcaption>Sfeerbeeld</figcaption><div className="jb-photo-note"><Footprints size={23} aria-hidden="true" /><span>Met aandacht.<br /><strong>Van begin tot eind.</strong></span></div></figure></div></section>
    <section className="jb-visit-choice" aria-labelledby="jb-visit-choice-title"><div className="jb-shell"><h2 id="jb-visit-choice-title">Welke afspraak past bij u?</h2><div className="jb-visit-choice-grid"><article><CalendarDays size={26} aria-hidden="true" /><div><h3>Ik kom voor het eerst</h3><p>We bespreken uw wensen en verzorgen uw voeten. Kies ook voor de intake als u eerder bij een andere pedicure was.</p><VisitPrice first={true} /><ButtonLink to="/afspraak?bezoek=eerste">Plan uw eerste bezoek</ButtonLink></div></article><article><Footprints size={26} aria-hidden="true" /><div><h3>Ik ben al klant</h3><p>Wilt u dezelfde verzorging als de vorige keer? Kies een vervolgafspraak. U hoeft geen account aan te maken.</p><VisitPrice first={false} /><ButtonLink secondary to="/afspraak?bezoek=vervolg">Plan uw vervolgafspraak</ButtonLink></div></article></div><p className="jb-visit-choice-contact">Alleen uw nagels laten verzorgen? <Link to="/contact">Overleg met Joanne over een deelbehandeling.</Link> U kunt ook de <Link to="/tarieven">prijs bekijken en uw reistijd meetellen.</Link></p></div></section>
    <div className="jb-trust-strip"><div className="jb-shell"><span><Heart size={18} />Persoonlijke aandacht</span><span><ListChecks size={18} /><Link to="/behandelingen" style={{color:"inherit",textDecoration:"underline"}}>Welke behandeling past bij mij?</Link></span><span><MapPin size={18} /><Link to="/contact" style={{color:"inherit",textDecoration:"underline"}}>Route naar de praktijk in Borne</Link></span></div></div>
    <section className="jb-section"><div className="jb-shell"><div className="jb-heading-row"><SectionHeading eyebrow="De behandelingen" title={<>Verzorging die<br /><em>bij u past.</em></>}>Een eerste bezoek of een vertrouwde vervolgafspraak: kies wat u nodig heeft.</SectionHeading><Link to="/behandelingen" className="jb-inline-link">Alle behandelingen<ArrowRight size={16} /></Link></div><ServiceCards limit={3} /></div></section>
    <section className="jb-section jb-first-visit"><div className="jb-shell jb-first-grid"><div className="jb-monogram" aria-hidden="true"><span>J<span>B</span></span><Footprints size={42} /></div><div><p className="jb-eyebrow">Aangenaam, Joanne</p><h2>Een rustig moment.<br /><em>Alle aandacht voor u.</em></h2><p>Voetverzorging begint met luisteren. Tijdens uw bezoek bespreken we uw wensen en nemen we de behandeling rustig door. U krijgt praktische uitleg voor de verzorging thuis.</p><p>Komt u voor het eerst? Daar maken we graag wat extra ruimte voor.</p><ButtonLink to="/eerste-afspraak" secondary>Zo gaat uw eerste bezoek</ButtonLink></div></div></section>
    <section className="jb-section"><div className="jb-shell"><SectionHeading eyebrow="Eenvoudig geregeld" title="Uw afspraak, in een paar stappen." centered /><div className="jb-steps-grid">{steps.map(([n, h, p]) => <div key={n}><span>{n}</span><h3>{h}</h3><p>{p}</p></div>)}</div></div></section>
    <section className="jb-section jb-local-home"><div className="jb-shell jb-local-home-grid"><div><SectionHeading eyebrow="Borne & omgeving" title={LOCAL_COPY.homeHeading}>{LOCAL_COPY.homeIntro}</SectionHeading><div className="jb-local-links"><Link className="jb-inline-link" to={LOCAL_PAGE_PATH}>Pedicure in Twente en Borne<ArrowRight size={16} aria-hidden="true" /></Link>{Object.entries(REGIONAL_GUIDES).map(([to, guide]) => <Link key={to} className="jb-inline-link" to={to}>{guide.linkLabel}<ArrowRight size={16} aria-hidden="true" /></Link>)}<Link className="jb-inline-link" to="/contact">Contact en route<ArrowRight size={16} aria-hidden="true" /></Link></div></div><LocalPracticeCard compact /></div></section>
    <CareTeaser /><FAQ /><BookingBanner />
  </>;
}

function LocalPracticeCard({ compact = false }) {
  const { practice } = useContext(PracticeContext);
  const route = practiceMap(practice);
  return <aside className="jb-location-card jb-local-location">
    <MapPin size={30} aria-hidden="true" /><p className="jb-eyebrow">De praktijk in {practice.city}</p><h2>{practice.name}</h2>
    <address>{practice.address}<br />{practice.postalCode} {practice.city}</address>
    <a className="jb-button jb-button-secondary" href={route} target="_blank" rel="noreferrer">Route naar de praktijk<ArrowUpRight size={17} aria-hidden="true" /></a>
    {!compact && <><hr /><h3>Overleg over uw afspraak</h3><p>Bel of mail Joanne met een vraag over een behandeling of om uw bezoek te plannen.</p></>}
    <div className="jb-local-contact"><a className="jb-inline-link" href={phoneHref(practice.phone)}><Phone size={16} aria-hidden="true" />{practice.phone}</a>{!compact && <a className="jb-inline-link" href={`mailto:${practice.email}`}><Mail size={16} aria-hidden="true" />{practice.email}</a>}</div>
    {!compact && <ButtonLink>Afspraak maken</ButtonLink>}
  </aside>;
}

function LocalArea() {
  return <>
    <PageIntro eyebrow="Borne & omgeving" title={PAGE_META[LOCAL_PAGE_PATH][2]}>{LOCAL_COPY.regionIntro}</PageIntro>
    <section className="jb-section jb-section-topless"><div className="jb-shell jb-detail-grid jb-region">
      <article className="jb-editorial jb-local-editorial">
        <div className="jb-regional-prices"><VisitPrice first hideFallback /><VisitPrice first={false} hideFallback /></div>
        <section aria-labelledby="local-location">
          <h2 id="local-location">{LOCAL_COPY.locationHeading}</h2><p>{LOCAL_COPY.locationText}</p>
          <RouteLinks label="Route naar de praktijk in Borne" routes={TWENTE_ROUTES} />
        </section>
        <RegionalLinks />
        <section><h2>De terugreis met het ov</h2><p>{LOCAL_COPY.timingText}</p></section>
        <section aria-labelledby="local-treatment">
          <h2 id="local-treatment">{LOCAL_COPY.visitHeading}</h2>
          <p>{LOCAL_COPY.visitText}</p><p>{LOCAL_COPY.returnText}</p>
          <div className="jb-local-links">
            <Link className="jb-inline-link" to="/eerste-afspraak">Uw eerste bezoek<ArrowRight size={16} aria-hidden="true" /></Link>
            <Link className="jb-inline-link" to="/behandelingen">Behandelingen<ArrowRight size={16} aria-hidden="true" /></Link>
            <Link className="jb-inline-link" to="/tarieven">Alle tarieven<ArrowRight size={16} aria-hidden="true" /></Link>
            <Link className="jb-inline-link" to="/contact">Overleg met Joanne<ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        </section>
        <VisitTime regional />
      </article>
      <LocalPracticeCard />
    </div></section>
    <CareTeaser /><FAQ title="Vragen over uw bezoek aan Borne" items={LOCAL_FAQ} />
    <BookingBanner />
  </>;
}

function PageIntro({ eyebrow, title, children }) { return <section className="jb-page-intro"><div className="jb-shell"><p className="jb-eyebrow">{eyebrow}</p><h1>{title}</h1>{children && <p>{children}</p>}</div></section>; }

function RegionalLinks() {
  return <section className="jb-region">
    <h2>{REGION_HEADING}</h2><p>{REGION_INTRO}</p>
    <div className="jb-region-list">
      {Object.entries(REGIONAL_GUIDES).map(([to, guide]) =>
        <Link key={to} to={to}><strong>{guide.linkLabel}<ArrowRight size={18} aria-hidden="true" /></strong>
          <span>{guide.summary}</span></Link>
      )}
    </div>
    {VILLAGE_ROUTES.map(({ heading, text, places, mode }) => <div key={heading} className="jb-village">
      <h3>{heading}</h3><p>{text}</p>
      <div className="jb-local-links">{places.map(place =>
        <a key={place} href={regionalRoute(place, mode)} className="jb-inline-link" target="_blank" rel="noreferrer">
          Vanuit {place}<ArrowUpRight size={16} aria-hidden="true" />
        </a>)}</div>
    </div>)}
  </section>;
}

const routeIcons = { driving: Car, bicycling: Bike, transit: TrainFront, walking: Footprints };
function RouteLinks({ label, routes }) {
  return <nav aria-label={label} className="jb-routes">
    {routes.map(({ href, mode, label }) => {
      const Icon = routeIcons[mode];
      return <a key={href} href={href} target="_blank" rel="noreferrer">
        <Icon size={18} aria-hidden="true" />{label}<ArrowUpRight size={15} aria-hidden="true" />
      </a>;
    })}
  </nav>;
}

function RegionalVisit({ path }) {
  const guide = REGIONAL_GUIDES[path];
  const place = guide.city.split(',')[0];
  return <><PageIntro eyebrow="Bezoek de praktijk in Borne" title={PAGE_META[path][2]}>{PAGE_META[path][3]}</PageIntro>
    <section className="jb-section jb-section-topless"><div className="jb-shell jb-detail-grid jb-region">
      <article className="jb-editorial jb-local-editorial">
        <div className="jb-regional-prices"><VisitPrice first hideFallback /><VisitPrice first={false} hideFallback /></div>
        {guide.sections.map(({ title, paragraphs, links, route }) =>
          <section key={title}>
            <h2>{title}</h2>{paragraphs.map(p => <p key={p}>{p}</p>)}
            {route && <RouteLinks label={`Route vanuit ${place}`} routes={guideRoutes(guide)} />}
            {links && <div className="jb-local-links">{links.map(([to, label]) =>
              <Link key={to} to={to} className="jb-inline-link">{label}<ArrowRight size={16} aria-hidden="true" /></Link>
            )}</div>}
          </section>
        )}
        <VisitTime regional />
        <Link to={LOCAL_PAGE_PATH} className="jb-inline-link"><ArrowLeft size={16} aria-hidden="true" />Andere vertrekplaats in Twente</Link>
      </article>
      <LocalPracticeCard />
    </div></section>
    <FAQ title={`Uw bezoek vanuit ${place}`} items={guide.faq} /><BookingBanner /></>;
}
function CareTeaser() {
  return <section className="jb-section"><div className="jb-shell"><div className="jb-soft-panel jb-split-panel"><div><h2>{CARE_TEASER.heading}</h2><p>{CARE_TEASER.text}</p></div><ButtonLink to={CARE_PAGE_PATH} secondary>{CARE_TEASER.label}</ButtonLink></div></div></section>;
}

function FootCare() {
  return <>
    <PageIntro eyebrow="Reguliere pedicure" title={PAGE_META[CARE_PAGE_PATH][2]}>{PAGE_META[CARE_PAGE_PATH][3]}</PageIntro>
    <section className="jb-section jb-section-topless"><div className="jb-shell jb-detail-grid">
      <article className="jb-editorial jb-local-editorial">{CARE_SECTIONS.map(({ title, paragraphs, links }) => <section key={title}><h2>{title}</h2>{paragraphs.map(p => <p key={p}>{p}</p>)}<div className="jb-local-links">{links.map(([to, label]) => <Link key={to} to={to} className="jb-inline-link">{label}<ArrowRight size={16} aria-hidden="true" /></Link>)}</div></section>)}</article>
      <LocalPracticeCard />
    </div></section>
    <FAQ title="Vragen over reguliere voetverzorging" items={CARE_FAQ} /><BookingBanner />
  </>;
}

function VisitTime({ regional = false }) {
  const { config } = useContext(PracticeContext);
  const [minutes, setMinutes] = useState('');
  const [choiceId, setChoiceId] = useState('');
  const options = (config?.services || []).filter(s => s.active !== false && s.onlineBookable && !s.needsReview && Number.isInteger(s.durationMinutes) && s.durationMinutes > 0);
  const service = options.find(s => String(s.id) === choiceId);
  const travel = Number(minutes);
  const valid = minutes.trim() !== '' && Number.isInteger(travel) && travel >= 0 && travel <= 720;
  if (!options.length) return null;
  return <section className="jb-soft-panel jb-travel-time" aria-labelledby="jb-travel-title">
    <h2 id="jb-travel-title">Hoeveel tijd kost uw bezoek aan Borne?</h2>
    <p>Tel de heenreis en terugreis op bij de behandeltijd. We rekenen met dezelfde reistijd voor beide ritten. U hoeft geen adres in te vullen.</p>
    <div className="jb-travel-fields">
      <label>Behandeling
        <select value={service ? String(service.id) : ''} onChange={e => setChoiceId(e.target.value)}>
          <option value="">Kies een behandeling</option>
          {options.map(s => <option key={s.id} value={s.id}>{s.name} ({s.durationMinutes} min.)</option>)}
        </select>
      </label>
      <label>Minuten enkele reis
        <input type="number" min="0" max="720" step="1" inputMode="numeric" placeholder="Bijv. 15" value={minutes} onChange={e => setMinutes(e.target.value)} />
      </label>
    </div>
    <output aria-live="polite">{!valid && minutes !== '' ? 'Vul een heel aantal minuten in tussen 0 en 720.' : service && valid
      ? <><strong>{2 * travel + service.durationMinutes} minuten in totaal</strong> · {travel} heen + {service.durationMinutes} behandeling + {travel} terug</>
      : 'Kies uw behandeling en vul de reistijd in om de totale tijd te zien.'}</output>
    <p>Reken eventuele wachttijd en tijd om te parkeren apart mee. Met deze berekening maakt u geen afspraak.</p>
    {regional && service
      ? <ButtonLink to={`/afspraak?behandeling=${encodeURIComponent(service.id)}&bezoek=${service.firstVisit ? 'eerste' : 'vervolg'}`}>Kies deze behandeling</ButtonLink>
      : <Link to="/contact" className="jb-inline-link">Plan uw route naar de praktijk<ArrowRight size={16} aria-hidden="true" /></Link>}
  </section>;
}

function VisitGuide({ path }) {
  const { heading, paragraphs, links } = VISIT_GUIDES[path];
  return <section className="jb-soft-panel jb-visit-guide">
    <h2>{heading}</h2>
    {paragraphs.map(text => <p key={text}>{text}</p>)}
    <div className="jb-local-links">
      {links.map(([to, label]) => <Link key={to} to={to} className="jb-inline-link">{label}<ArrowRight size={16} aria-hidden="true" /></Link>)}
    </div>
  </section>;
}

function Treatments() {
  return <><PageIntro eyebrow="De behandelingen" title={PAGE_META['/behandelingen'][2]}>{PAGE_META['/behandelingen'][3]}</PageIntro><section className="jb-section jb-section-topless"><div className="jb-shell"><ServiceCards /><VisitGuide path="/behandelingen" /></div></section><CareTeaser /><FAQ /><BookingBanner /></>;
}

function FirstVisit() {
  const { config } = useContext(PracticeContext);
  const intake = config?.services?.find(s => s.firstVisit && s.active !== false);
  return <><PageIntro eyebrow="Uw eerste bezoek" title={PAGE_META['/eerste-afspraak'][2]}>{PAGE_META['/eerste-afspraak'][3]}</PageIntro><section className="jb-section jb-section-topless"><div className="jb-shell jb-detail-grid"><div className="jb-editorial"><h2>Ruimte voor een goede start</h2><p>Bij uw eerste afspraak is er tijd voor uw wensen, de verzorging van uw voeten en uitleg over de behandeling. Geef bijzonderheden die relevant zijn voor de behandeling persoonlijk aan Joanne door.</p><ol className="jb-editorial-steps"><li><span>1</span><div><h3>Kennismaken</h3><p>We bespreken uw wensen en hoe uw voeten aanvoelen.</p></div></li><li><span>2</span><div><h3>De behandeling</h3><p>Joanne bekijkt uw voeten en bespreekt welke verzorging passend is.</p></div></li><li><span>3</span><div><h3>Advies voor thuis</h3><p>U krijgt praktische uitleg en kunt direct een vervolgafspraak plannen.</p></div></li></ol><h2>Voorbereiden op uw afspraak</h2><p>Kom op het afgesproken tijdstip en neem eventuele relevante informatie mee. Heeft u een vraag over uw voeten of twijfelt u of een behandeling geschikt is? Neem vooraf even contact op.</p><p>Bekijk vóór uw eerste bezoek de <Link to="/behandelingen">pedicurebehandelingen</Link> en <Link to="/tarieven">actuele tarieven</Link>. Woont u in Borne of omgeving? Lees meer over <Link to={CARE_PAGE_PATH}>reguliere voetverzorging in Borne</Link> en <Link to="/contact">de route naar de praktijk</Link>.</p><VisitGuide path="/eerste-afspraak" /></div><aside className="jb-detail-card"><Heart size={30} aria-hidden="true" /><p className="jb-eyebrow">Voor het eerst</p><h2>{intake?.name || 'Uw eerste afspraak'}</h2>{intake && <div className="jb-detail-price"><span><Clock3 size={16} />{intake.durationMinutes} minuten</span><strong>{euros(intake.priceCents)}</strong></div>}<p>Kies bij het boeken voor uw eerste bezoek. Zo wordt de juiste tijd voor u gereserveerd.</p><ButtonLink to={intake ? `/afspraak?behandeling=${encodeURIComponent(intake.id)}&bezoek=eerste` : '/afspraak?bezoek=eerste'}>Plan uw eerste bezoek</ButtonLink><Link to="/contact" className="jb-inline-link">Eerst een vraag stellen<ArrowRight size={15} /></Link></aside></div></section><BookingBanner /></>;
}

function Pricing() {
  const { config, loading, loadError, reload } = useContext(PracticeContext);
  const services = config?.services?.filter(s => s.active !== false) || [];
  return <><PageIntro eyebrow="Tarieven" title={PAGE_META['/tarieven'][2]}>{PAGE_META['/tarieven'][3]}</PageIntro><section className="jb-section jb-section-topless"><div className="jb-shell jb-narrow">{loading ? <Busy /> : loadError ? <Message error>De actuele tarieven zijn tijdelijk niet beschikbaar. <button className="jb-text-button" onClick={reload}>Opnieuw laden</button></Message> : <div className="jb-pricing-table"><div className="jb-price-header"><span>Behandeling</span><span>Duur</span><span>Prijs</span><span className="jb-sr-only">Boeken</span></div>{services.map(s => <div className="jb-price-row" key={s.id}><div><h2>{s.name}</h2><p>{s.description}</p></div><span className="jb-price-duration">{s.needsReview ? 'In overleg' : `${s.durationMinutes} min.`}</span><strong>{euros(s.priceCents)}</strong><Link to={s.onlineBookable && !s.needsReview ? `/afspraak?behandeling=${encodeURIComponent(s.id)}&bezoek=${s.firstVisit ? 'eerste' : 'vervolg'}` : '/contact'} className="jb-price-action" aria-label={`${s.onlineBookable && !s.needsReview ? 'Boek' : 'Vraag naar'} ${s.name}`}><ArrowUpRight size={21} /></Link></div>)}</div>}<p className="jb-fineprint">De getoonde bedragen zijn klantprijzen. Aanvullende handelingen worden eerst met u besproken. <Link className="jb-visit-rate" to="/contact">Vraag Joanne naar de kosten van een deelbehandeling.</Link></p><VisitTime /><VisitGuide path="/tarieven" /></div></section><BookingBanner /></>;
}

function About() {
  return <><PageIntro eyebrow="Over Joanne" title={PAGE_META['/over-joanne'][2]}>{PAGE_META['/over-joanne'][3]}</PageIntro><section className="jb-section jb-section-topless"><div className="jb-shell jb-about-grid"><figure className="jb-about-photo"><img src="/assets/hero-praktijkruimte-960.webp" alt="Sfeerbeeld bij Joanne Busscher Pedicure" width="960" height="768" loading="lazy" /><figcaption>Sfeerbeeld</figcaption></figure><div className="jb-editorial"><h2>Hallo, ik ben Joanne.</h2><p>Ik bied voetverzorging met persoonlijke aandacht. Tijdens uw afspraak is er ruimte voor uw vragen en de verzorging die bij u past.</p><p>Ik vind het prettig dat u weet wat er gebeurt. Daarom bespreken we uw wensen en de behandeling en krijgt u uitleg voor de verzorging thuis.</p><div className="jb-values"><div><Heart size={21} /><span><strong>Aandacht voor u</strong>Ruimte voor uw wensen en vragen.</span></div><div><Footprints size={21} /><span><strong>Zorgvuldige voetverzorging</strong>Een behandeling die we samen bespreken.</span></div><div><MapPin size={21} /><span><strong>In Borne</strong><Link to="/contact" className="jb-visit-rate">Veldovenweg 17, Borne en route</Link></span></div></div><p><Link to="/tarieven" className="jb-visit-rate">Bekijk de tarieven per behandeling</Link></p><ButtonLink /></div></div></section><BookingBanner /></>;
}

function Contact() {
  const { practice, config } = useContext(PracticeContext);
  const route = practiceMap(practice);
  return <><PageIntro eyebrow="Contact & route" title={PAGE_META['/contact'][2]}>{PAGE_META['/contact'][3]}</PageIntro><section className="jb-section jb-section-topless"><div className="jb-shell jb-contact-grid"><div className="jb-contact-list"><a href={phoneHref(practice.phone)}><span className="jb-contact-icon"><Phone size={23} /></span><span><small>Bellen</small><strong>{practice.phone}</strong><span>Voor vragen en overleg over uw afspraak</span></span><ArrowUpRight size={21} /></a><a href={whatsappHref(practice.phone)} target="_blank" rel="noreferrer"><span className="jb-contact-icon"><Mail size={23} /></span><span><small>WhatsApp</small><strong>Stuur een bericht</strong><span>Voor een korte praktische vraag</span></span><ArrowUpRight size={21} /></a><a href={`mailto:${practice.email}`}><span className="jb-contact-icon"><Mail size={23} /></span><span><small>E-mail</small><strong>{practice.email}</strong><span>Wij lezen uw bericht zodra dat mogelijk is</span></span><ArrowUpRight size={21} /></a></div><div className="jb-location-card"><MapPin size={30} aria-hidden="true" /><p className="jb-eyebrow">De praktijk</p><h2>{practice.name}</h2><p>{practice.address}<br />{practice.postalCode} {practice.city}</p><p>Bezoek op afspraak. <Link className="jb-visit-rate" to="/tarieven">Bereken uw tijd voor behandeling en reis.</Link></p><a className="jb-button jb-button-secondary" href={route} target="_blank" rel="noreferrer">Route plannen<ArrowUpRight size={17} /></a><hr /><h3>Op afspraak</h3><p><Link to="/tarieven" className="jb-visit-rate">Bekijk eerst de prijzen en de behandeltijd</Link></p><p>{config?.bookingEnabled ? 'Bekijk bij het online boeken welke dagen en tijden beschikbaar zijn.' : 'Vraag uw afspraak online aan. Joanne neemt contact op om de datum en tijd met u af te spreken.'}</p><Link to="/afspraak" className="jb-inline-link">Afspraak maken<ArrowRight size={16} /></Link></div></div><div className="jb-shell"><p className="jb-fineprint jb-contact-note">Deel via gewone e-mail of WhatsApp alleen praktische informatie. Bijzonderheden over uw gezondheid kunt u rechtstreeks met Joanne bespreken.</p><VisitGuide path="/contact" /></div></section><FAQ /></>;
}

function Policies({ privacy }) {
  const { practice, config } = useContext(PracticeContext);
  return <><PageIntro eyebrow="Goed om te weten" title={PAGE_META[privacy ? '/privacy' : '/voorwaarden'][2]}>{PAGE_META[privacy ? '/privacy' : '/voorwaarden'][3]}</PageIntro><section className="jb-section jb-section-topless"><article className="jb-shell jb-policy">
    {privacy ? <>
      <h2>Wie uw gegevens gebruikt</h2><p>{practice.name}, gevestigd aan {practice.address}, {practice.postalCode} {practice.city}, gebruikt uw gegevens voor de afspraken en administratie van de praktijk. Voor vragen kunt u mailen naar <a href={`mailto:${practice.email}`}>{practice.email}</a>.</p>
      <h2>Welke gegevens en waarvoor</h2><p>Bij online boeken vragen we uw naam, e-mailadres en telefoonnummer. We bewaren daarnaast uw gekozen behandeling, afspraakmoment en wijzigingen. Deze gegevens zijn nodig om de afspraak uit te voeren, u te bereiken en de planning bij te houden.</p><p>Voor facturatie worden de noodzakelijke factuur- en betaalgegevens vastgelegd. Aanvullende adresgegevens worden alleen gevraagd wanneer deze nodig zijn voor de administratie.</p>
      <h2>Afspraakberichten en wachtlijst</h2><p>U kunt berichten ontvangen die bij uw afspraak horen, zoals een bevestiging, wijziging of herinnering. Meldt u zich aan voor de wachtlijst, dan gebruiken we de door u opgegeven voorkeuren om contact op te nemen over een passend moment. U kunt zich hiervoor weer afmelden door contact op te nemen.</p>
      <h2>Gezondheidsinformatie</h2><p>Het online boekingsformulier is bedoeld voor contact- en afspraakgegevens. Vul hier geen diagnoses, medische voorgeschiedenis of andere gevoelige informatie in. Bespreek relevante bijzonderheden rechtstreeks met Joanne.</p>
      <h2>Toegang en beveiliging</h2><p>De beheeromgeving is beveiligd. Alleen bevoegde personen mogen klantgegevens bekijken. De persoonlijke koppeling om uw afspraak te beheren geeft toegang tot die afspraak: behandel deze als privé en deel hem alleen als dat nodig is.</p><p>Voor het laten werken van de website en de verzending van afspraakberichten kunnen technische dienstverleners worden gebruikt. Zij mogen gegevens alleen verwerken voor de betreffende dienstverlening. De actuele gegevens over deze dienstverleners zijn op te vragen bij de praktijk.</p>
      <h2>Bewaren</h2><p>Gegevens worden bewaard zolang dat nodig is voor de afspraken, dienstverlening en wettelijke administratie. Voor facturen geldt in het algemeen een fiscale bewaartermijn van zeven jaar. Die termijn geldt niet automatisch voor alle andere klantgegevens.</p>
      <h2>Uw rechten</h2><p>U kunt vragen om inzage, correctie, een kopie of verwijdering van uw persoonsgegevens. Wettelijke bewaarplichten kunnen betekenen dat bepaalde administratie bewaard moet blijven. Neem hiervoor contact op via het bovenstaande e-mailadres. U kunt ook een klacht indienen bij de Autoriteit Persoonsgegevens.</p>
      <h2>Cookies en metingen</h2><p>De website gebruikt functionele technieken om pagina’s en formulieren te laten werken. Bij aanmelden in de beheeromgeving wordt een beveiligde sessiecookie gebruikt. Voor online boeken hoeft u geen account aan te maken. Niet-noodzakelijke tracking wordt alleen gebruikt nadat daarvoor de benodigde keuze is aangeboden.</p>
    </> : <>
      <h2>Een afspraak maken</h2><p>Een online afspraak staat vast wanneer u na het bevestigen een opgeslagen afspraak te zien krijgt. Controleer uw behandeling, prijs, datum, tijd en contactgegevens voordat u bevestigt. Bewaar de bevestiging en uw persoonlijke beheerkoppeling.</p>
      <h2>Uw eerste bezoek</h2><p>Komt u voor het eerst, kies dan de behandeling voor een eerste afspraak. Zo wordt voldoende tijd gereserveerd. Bij twijfel kunt u vooraf contact opnemen.</p>
      <h2>Wijzigen en annuleren</h2><p>Via uw persoonlijke koppeling kunt u uw afspraak tot {config?.cancelHours ?? 24} uur van tevoren zelf wijzigen of annuleren, voor zover een nieuw moment beschikbaar is. Daarna kunt u telefonisch contact opnemen via <a href={phoneHref(practice.phone)}>{practice.phone}</a>.</p><p>Een annulering is verwerkt zodra dit bij uw afspraak wordt weergegeven. Een verzoek via e-mail of WhatsApp is pas afgehandeld nadat Joanne dit heeft bevestigd.</p>
      <h2>Tarieven en betaling</h2><p>De prijs van de gekozen behandeling wordt bij uw boeking getoond en vastgelegd. Eventuele aanvullende handelingen en de bijbehorende kosten worden eerst met u besproken. Betaling vindt plaats volgens de afspraken die u met Joanne maakt. De beschikbare betaalwijze en eventuele betalingstermijn staan op de factuur of worden tijdens uw bezoek toegelicht.</p>
      <h2>Te laat of verhinderd</h2><p>Neem zo snel mogelijk contact op als u later komt of verhinderd bent. Dan kan Joanne met u bespreken wat nog mogelijk is. Eventuele afzonderlijke afspraken over kosten worden vooraf met u besproken.</p>
      <h2>Een passend bezoek</h2><p>Vertel Joanne over bijzonderheden die van belang zijn voor de behandeling. Wanneer eerst overleg of andere zorg nodig is, wordt dat met u besproken. De website doet geen uitspraak over vergoeding door een zorgverzekeraar.</p>
      <h2>Vragen of een klacht</h2><p>Laat het weten als iets niet naar wens verloopt. Neem contact op via <a href={`mailto:${practice.email}`}>{practice.email}</a> of <a href={phoneHref(practice.phone)}>{practice.phone}</a>, zodat uw vraag persoonlijk kan worden besproken.</p>
    </>}
  </article></section></>;
}

function DateTimePicker({ serviceId, value, onChange, advanceDays = 90, bookingStartDate = '' }) {
  const { currentDate, first, last } = bookingDateRange(bookingStartDate, advanceDays);
  const rangeKey = `${serviceId}:${first}:${last}`;
  const selectedOffset = value?.date >= first && value.date <= last ? Math.floor(daysBetween(first, value.date) / 14) * 14 : 0;
  const [page, setPage] = useState(() => ({ key: rangeKey, offset: selectedOffset }));
  const offset = page.key === rangeKey ? page.offset : selectedOffset;
  useEffect(() => {
    setPage(current => current.key === rangeKey ? current : { key: rangeKey, offset: selectedOffset });
  }, [rangeKey, selectedOffset]);
  const [result, setResult] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [selectedDate, setSelectedDate] = useState(value?.date || '');
  const selection = useRef(value);
  selection.current = value;
  const from = shiftDate(first, offset);
  const daysCount = Math.max(0, Math.min(14, daysBetween(from, last) + 1));
  const to = daysCount ? shiftDate(from, daysCount - 1) : from;
  const hasNext = daysCount > 0 && to < last;
  useEffect(() => {
    let active = true;
    if (!daysCount) { setResult([]); setSelectedDate(''); setLoading(false); setError(''); return () => { active = false; }; }
    setLoading(true); setError('');
    api(`/api/public/availability?serviceId=${encodeURIComponent(serviceId)}&from=${from}&days=${daysCount}`).then(data => {
      if (!active) return;
      const days = (data.days || []).filter(day => day.date >= from && day.date <= to);
      setResult(days);
      setSelectedDate(current => {
        const preferred = selection.current?.date || current;
        return days.some(d => d.date === preferred && d.slots?.length) ? preferred : (days.find(d => d.slots?.length)?.date || from);
      });
    }).catch(e => { if (active) { setError(e.message || 'Beschikbaarheid laden is niet gelukt.'); setResult([]); } }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [serviceId, from, to, daysCount, retry]);
  const dates = useMemo(() => Array.from({ length: daysCount }, (_, i) => shiftDate(from, i)), [from, daysCount]);
  const slots = result.find(d => d.date === selectedDate)?.slots || [];
  const total = result.reduce((sum, d) => sum + (d.slots?.length || 0), 0);
  return <div className="jb-slot-picker">
    {first > currentDate && <p className="jb-booking-start-note">U kunt een afspraak plannen voor {dateLabel(first, { weekday: undefined, year: 'numeric' })} of later.</p>}
    <div className="jb-slot-toolbar"><button type="button" className="jb-icon-button" aria-label="Vorige twee weken" disabled={!daysCount || offset === 0 || loading} onClick={() => { onChange(null); setPage({ key: rangeKey, offset: Math.max(0, offset - 14) }); }}><ChevronLeft size={20} /></button><strong>{daysCount ? <>{dateLabel(from, { weekday: undefined, month: 'short' })} – {dateLabel(to, { weekday: undefined, month: 'short' })}</> : 'Nog geen boekbare periode'}</strong><button type="button" className="jb-icon-button" aria-label="Volgende twee weken" disabled={!hasNext || loading} onClick={() => { onChange(null); setPage({ key: rangeKey, offset: offset + 14 }); }}><ChevronRight size={20} /></button></div>
    {!daysCount ? <Message>De startdatum valt nog buiten de periode van {advanceDays} dagen vooruit. Kijk later opnieuw of neem contact op met Joanne.</Message> : loading ? <Busy label="Beschikbare momenten ophalen…" /> : error ? <Message error>{error} <button type="button" className="jb-text-button" onClick={() => setRetry(retry + 1)}>Opnieuw proberen</button></Message> : <>
      <div className="jb-date-grid" role="group" aria-label="Kies een datum">{dates.map(date => { const hasSlots = result.some(d => d.date === date && d.slots?.length); return <button type="button" key={date} disabled={!hasSlots} aria-pressed={selectedDate === date} aria-label={`${dateLabel(date)}${hasSlots ? '' : ', niet beschikbaar'}`} className={selectedDate === date && hasSlots ? 'is-selected' : ''} onClick={() => { setSelectedDate(date); if (date !== value?.date) onChange(null); }}><span>{dateLabel(date, { weekday: 'short', day: undefined, month: undefined })}</span><strong>{Number(date.slice(8))}</strong><i aria-hidden="true" /></button>; })}</div>
      {total ? <><p className="jb-times-title">{dateLabel(selectedDate)}</p><div className="jb-time-grid" role="group" aria-label={`Beschikbare tijden op ${dateLabel(selectedDate)}`}>{slots.map(slot => <button type="button" className={value?.date === selectedDate && value?.startTime === slot.time ? 'is-selected' : ''} aria-pressed={value?.date === selectedDate && value?.startTime === slot.time} key={slot.time} onClick={() => onChange({ date: selectedDate, startTime: slot.time, endTime: slot.endTime })}>{slot.time}</button>)}</div></> : <div className="jb-empty-slots"><CalendarDays size={28} /><h3>In deze periode is er geen vrij moment.</h3><p>{hasNext ? 'Bekijk de volgende twee weken of laat uw voorkeuren achter op de wachtlijst.' : 'Laat uw voorkeuren achter op de wachtlijst of neem contact op met Joanne.'}</p></div>}
    </>}
  </div>;
}

function Waitlist({ serviceId, onClose, appointmentRequest = false }) {
  const { config } = useContext(PracticeContext);
  const [form, setForm] = useState({ name: '', email: '', phone: '', serviceId: serviceId || '', consent: false, website: '' });
  const [days, setDays] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(null);
  const busyRef = useRef(false);
  const firstRef = useRef(null);
  const services = (config?.services || []).filter(s => s.active !== false);
  const service = services.find(s => s.id === form.serviceId);
  const dayChoices = [[1, 'Ma', 'Maandag'], [2, 'Di', 'Dinsdag'], [3, 'Wo', 'Woensdag'], [4, 'Do', 'Donderdag'], [5, 'Vr', 'Vrijdag'], [6, 'Za', 'Zaterdag'], [0, 'Zo', 'Zondag']];
  const Heading = appointmentRequest ? 'h2' : 'h3';
  useEffect(() => { if (!appointmentRequest || saved) firstRef.current?.focus(); }, [appointmentRequest, saved]);
  const set = (key, value) => setForm(f => ({ ...f, [key]: value }));
  async function submit(event) {
    event.preventDefault(); if (busyRef.current) return;
    if (!service) { setError('Kies een beschikbare behandeling.'); return; }
    if (!days.length) { setError('Kies minstens één voorkeursdag.'); return; }
    busyRef.current = true; setBusy(true); setError('');
    try {
      const request = { ...form, preferredDays: [...days] };
      const result = await api('/api/public/waitlist', { method: 'POST', body: request });
      if (result.ok !== true) throw new Error('De ontvangst kon niet worden bevestigd. Probeer het nog een keer.');
      setSaved({ service: { ...service }, preferredDays: [...days], name: form.name });
    }
    catch (e) { setError(e.message || (appointmentRequest ? 'Uw aanvraag kon niet worden opgeslagen. Probeer het nog een keer.' : 'Aanmelden is niet gelukt. Probeer het nog een keer.')); }
    finally { busyRef.current = false; setBusy(false); }
  }
  return <div className={`jb-waitlist-panel${appointmentRequest ? ' jb-appointment-request' : ''}`}>
    <div className="jb-waitlist-title"><Heading ref={firstRef} tabIndex={-1}>{saved ? appointmentRequest ? 'Uw aanvraag is ontvangen.' : 'Uw voorkeuren zijn opgeslagen.' : appointmentRequest ? 'Uw behandeling en voorkeuren' : 'Op de wachtlijst'}</Heading>{onClose && <button type="button" className="jb-icon-button" onClick={onClose} disabled={busy} aria-label="Wachtlijst sluiten"><X size={19} /></button>}</div>
    {saved ? <>
      <div className="jb-waitlist-success" role="status"><CheckCircle2 size={26} /><p>{appointmentRequest ? 'Joanne neemt contact met u op om de datum en tijd af te stemmen. Uw afspraak is definitief zodra Joanne deze met u heeft bevestigd.' : 'Joanne kan contact met u opnemen als een passend moment vrijkomt. Dit is nog geen bevestigde afspraak.'}</p></div>
      {appointmentRequest && <dl className="jb-request-summary"><div><dt>Behandeling</dt><dd>{saved.service.name}</dd></div><div><dt>Voorkeursdagen</dt><dd>{dayChoices.filter(([day]) => saved.preferredDays.includes(day)).map(([, , label]) => label).join(', ')}</dd></div><div><dt>Op naam van</dt><dd>{saved.name}</dd></div><div><dt>Status</dt><dd>Aanvraag ontvangen · datum en tijd volgen na overleg</dd></div></dl>}
    </> : !services.length ? <Message>Neem rechtstreeks contact op met Joanne om uw behandeling en afspraak te bespreken.</Message> : <form id={appointmentRequest ? 'jb-appointment-request-form' : undefined} aria-label={appointmentRequest ? 'Afspraak aanvragen' : 'Aanmelden voor de wachtlijst'} onSubmit={submit}>
      <p>{appointmentRequest ? 'Vul uw gegevens in en kies de dagen die u passen. Een account aanmaken is niet nodig.' : 'Laat weten wanneer u kunt. Een plaats op de wachtlijst is nog geen afspraak.'}</p>
      <label>Behandeling<select value={form.serviceId} onChange={e => set('serviceId', e.target.value)} required disabled={busy}><option value="">Kies een behandeling</option>{services.map(s => <option value={s.id} key={s.id}>{s.name}{appointmentRequest ? s.needsReview ? ' · in overleg' : ` · ${s.durationMinutes} min · ${euros(s.priceCents)}` : ''}</option>)}</select></label>
      {appointmentRequest && service && <div className="jb-request-treatment"><Footprints size={22} aria-hidden="true" /><div><strong>{service.name}</strong>{service.description && <p>{service.description}</p>}<span><Clock3 size={15} aria-hidden="true" />{service.needsReview ? 'Duur en prijs stemmen we met u af' : `${service.durationMinutes} minuten`}</span></div>{!service.needsReview && <strong className="jb-request-price">{euros(service.priceCents)}</strong>}</div>}
      <div className="jb-form-grid"><label>Naam<input autoComplete="name" placeholder={appointmentRequest ? 'Voor- en achternaam' : undefined} value={form.name} onChange={e => set('name', e.target.value)} maxLength={120} required disabled={busy} /></label><label>E-mailadres<input type="email" autoComplete="email" value={form.email} onChange={e => set('email', e.target.value)} maxLength={200} required disabled={busy} /></label></div>
      <label>Telefoonnummer<input type="tel" autoComplete="tel" value={form.phone} onChange={e => set('phone', e.target.value)} maxLength={30} required disabled={busy} /></label>
      <fieldset className="jb-day-choices" disabled={busy}><legend>Welke dagen passen meestal?</legend>{dayChoices.map(([day, label, fullLabel]) => <label key={day} className={days.includes(day) ? 'is-selected' : ''}><input type="checkbox" aria-label={fullLabel} checked={days.includes(day)} onChange={() => setDays(d => d.includes(day) ? d.filter(x => x !== day) : [...d, day])} />{label}</label>)}</fieldset>
      {appointmentRequest && <p className="jb-request-day-note">U kunt meerdere dagen kiezen. De precieze datum en tijd spreken we samen af.</p>}
      <div className="jb-honeypot" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={form.website} onChange={e => set('website', e.target.value)} /></label></div>
      <label className="jb-checkbox"><input type="checkbox" checked={form.consent} onChange={e => set('consent', e.target.checked)} required disabled={busy} /><span>Joanne mag mij benaderen over een passend moment. <Link to="/privacy" target="_blank" rel="noopener">Lees over uw gegevens</Link>.</span></label>
      <Message error>{error}</Message>
      <button className="jb-button" type="submit" disabled={busy}>{busy ? <><LoaderCircle className="jb-spin" size={17} />Opslaan…</> : <>{appointmentRequest ? 'Afspraak aanvragen' : 'Aanmelden voor de wachtlijst'}<ArrowRight size={17} /></>}</button>
      {appointmentRequest && <p className="jb-fineprint">Uw aanvraag wordt in de praktijkadministratie opgeslagen. Dit is nog geen bevestigde afspraak.</p>}
    </form>}
  </div>;
}

function BookingSummary({ service, slot, client, edit, compact = false }) {
  return <aside className={`jb-booking-summary ${compact ? 'is-compact' : ''}`}><p className="jb-eyebrow">Uw afspraak</p><h2>Een moment voor u.</h2><div className="jb-summary-lines"><div><Footprints size={20} /><span><small>Behandeling</small><strong>{service?.name || 'Kies uw behandeling'}</strong>{service && <span>{service.durationMinutes} minuten</span>}</span>{edit && service && <button className="jb-text-button" type="button" onClick={() => edit(0)}>Wijzig</button>}</div><div><CalendarDays size={20} /><span><small>Wanneer</small><strong>{slot ? dateLabel(slot.date) : 'Kies uw moment'}</strong>{slot && <span>Om {slot.startTime}</span>}</span>{edit && slot && <button className="jb-text-button" type="button" onClick={() => edit(1)}>Wijzig</button>}</div><SummaryLocation />{client?.name && <div><Heart size={20} /><span><small>Uw gegevens</small><strong>{client.name}</strong><span>{client.email}</span><span>{client.phone}</span></span>{edit && <button className="jb-text-button" type="button" onClick={() => edit(2)}>Wijzig</button>}</div>}</div>{service && <div className="jb-summary-price"><span>Totaal</span><strong>{euros(service.priceCents)}</strong></div>}<p className="jb-summary-note"><ShieldCheck size={16} />Uw gegevens worden alleen gebruikt voor uw afspraak en de praktijkadministratie.</p></aside>;
}
function SummaryLocation() { const { practice } = useContext(PracticeContext); return <div><MapPin size={20} /><span><small>Waar</small><strong>{practice.address}</strong><span>{practice.postalCode} {practice.city}</span></span></div>; }

function Booking() {
  const { location } = useContext(RouterContext);
  const { config, practice, loading, loadError, reload } = useContext(PracticeContext);
  const params = new URLSearchParams(location.split('?')[1]?.split('#')[0] || '');
  const [step, setStep] = useState(0);
  const [visit, setVisit] = useState(params.get('bezoek') || '');
  const [serviceId, setServiceId] = useState(params.get('behandeling') || '');
  const [slot, setSlot] = useState(null);
  const [client, setClient] = useState({ name: '', email: '', phone: '' });
  const [website, setWebsite] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [waitlist, setWaitlist] = useState(false);
  const [saved, setSaved] = useState(null);
  const key = useRef(uuid());
  const busyRef = useRef(false);
  const heading = useRef(null);
  const services = config?.services?.filter(s => s.active !== false && s.onlineBookable && !s.needsReview) || [];
  const service = services.find(s => s.id === serviceId);
  const { first: firstBookableDate, last: lastBookableDate } = bookingDateRange(config?.bookingStartDate, config?.advanceDays);
  useEffect(() => { if (service && !visit) setVisit(service.firstVisit ? 'eerste' : 'vervolg'); }, [serviceId, config]);
  useEffect(() => {
    if (!config?.bookingEnabled || !serviceId || service) return;
    setServiceId(''); setSlot(null); setAgreed(false); setStep(0);
    setError('De gekozen behandeling is niet meer online te boeken. Kies een andere behandeling of neem contact op. Uw contactgegevens blijven ingevuld.');
  }, [config, serviceId, service]);
  useEffect(() => { key.current = uuid(); }, [serviceId, slot?.date, slot?.startTime, client.name, client.email, client.phone]);
  useEffect(() => {
    if (!config || !slot || (slot.date >= firstBookableDate && slot.date <= lastBookableDate)) return;
    setSlot(null); setAgreed(false); setStep(current => current > 0 ? 1 : current);
    setError('De boekingsperiode is gewijzigd. Kies een nieuw moment. Uw contactgegevens blijven ingevuld.');
  }, [firstBookableDate, lastBookableDate, slot?.date]);
  useEffect(() => { if (step > 0) heading.current?.focus(); }, [step]);
  function chooseVisit(value) { setVisit(value); setServiceId(''); setSlot(null); setError(''); }
  function changeStep(value) { setStep(value); setError(''); setAgreed(false); }
  function advance(event) {
    event?.preventDefault();
    if (step === 0 && !service) { setError('Kies eerst uw bezoek en een behandeling.'); return; }
    if (step === 1 && !slot) { setError('Kies een beschikbare datum en tijd.'); return; }
    changeStep(step + 1);
  }
  async function submit(event) {
    event.preventDefault(); if (busyRef.current || !service || !slot || !agreed || !config?.bookingEnabled) return;
    busyRef.current = true; setBusy(true); setError('');
    try {
      const result = await api('/api/public/bookings', { method: 'POST', body: { serviceId, date: slot.date, startTime: slot.startTime, client, idempotencyKey: key.current, website } });
      if (!result.appointment?.id || !result.manageToken) throw new Error('De bevestiging is niet volledig ontvangen. Probeer opnieuw; uw aanvraag wordt niet dubbel geboekt.');
      setSaved(result);
    } catch (e) {
      if (['SLOT_TAKEN', 'CLOSED', 'TIME_PASSED', 'BEFORE_BOOKING_START'].includes(e.code)) {
        setSlot(null); setAgreed(false); setStep(1);
        setError(`${e.message || 'Dit moment is niet meer beschikbaar.'} Kies een andere tijd. Uw contactgegevens blijven ingevuld.`);
        if (e.code === 'BEFORE_BOOKING_START') reload({ background: true });
      } else if (e.code === 'SERVICE_UNAVAILABLE') {
        setServiceId(''); setSlot(null); setAgreed(false); setStep(0);
        setError(e.message || 'Deze behandeling is niet meer online te boeken. Kies een andere behandeling of neem contact op.');
        reload({ background: true });
      } else {
        setError(e.message || 'Uw afspraak kon niet worden bevestigd. Probeer het opnieuw.');
        if (e.code === 'BOOKING_DISABLED') reload({ background: true });
      }
    }
    finally { busyRef.current = false; setBusy(false); }
  }
  if (saved) return <BookingSuccess result={saved} service={service} />;
  const appointmentRequest = !!config && !config.bookingEnabled && !loading && !loadError;
  const bookingNotice = config?.bookingNotice?.trim();
  const customBookingNotice = bookingNotice && bookingNotice !== 'Online afspraken maken wordt voorbereid. Bel gerust voor een afspraak.';
  return <div className={`jb-booking-page${appointmentRequest ? ' jb-request-page' : ''}`}><div className="jb-shell"><div className="jb-booking-intro"><p className="jb-eyebrow">Afspraak maken</p><h1>{appointmentRequest ? 'Vraag uw afspraak aan' : PAGE_META['/afspraak'][2]}</h1><p>{appointmentRequest ? 'Kies uw behandeling en geef uw voorkeursdagen door. Joanne neemt contact met u op om de datum en tijd af te spreken.' : PAGE_META['/afspraak'][3]}</p>{step === 0 && !serviceId && <div className="jb-hero-contact"><Link to="/tarieven">Tarieven vergelijken</Link><Link to="/contact">Contact en route</Link></div>}</div>
    {loading ? <Busy label="Boekingsmogelijkheden laden…" /> : loadError ? <div className="jb-booking-unavailable"><Message error>De online agenda kan tijdelijk niet worden geladen. <button className="jb-text-button" onClick={reload}>Opnieuw proberen</button></Message><a className="jb-button" href={phoneHref(practice.phone)}><Phone size={17} />Bel voor een afspraak</a></div> : !config?.bookingEnabled ? <section className="jb-request-wrap" aria-label="Online een afspraak aanvragen">
      {customBookingNotice && <Message className="jb-request-notice">{bookingNotice}</Message>}
      <Waitlist serviceId={serviceId} appointmentRequest />
      <div className="jb-request-contact"><span>Liever persoonlijk overleggen?</span><a href={phoneHref(practice.phone)}><Phone size={16} aria-hidden="true" />{practice.phone}</a><a href={`mailto:${practice.email}`}><Mail size={16} aria-hidden="true" />Stuur een e-mail</a></div>
    </section> : <>
      <nav className="jb-booking-progress" aria-label="Voortgang van uw boeking">{['Behandeling', 'Moment', 'Gegevens', 'Bevestigen'].map((name, i) => <button type="button" key={name} onClick={() => changeStep(i)} disabled={i > step || busy} className={i === step ? 'is-current' : i < step ? 'is-complete' : ''} aria-current={i === step ? 'step' : undefined}><span>{i < step ? <Check size={15} /> : i + 1}</span><strong>{name}</strong></button>)}</nav>
      <div className="jb-booking-layout"><div className="jb-booking-main"><div className="jb-step-heading"><p>Stap {step + 1} van 4</p><h2 ref={heading} tabIndex={-1}>{['Welke behandeling kiest u?', 'Wanneer komt het u uit?', 'Hoe kunnen we u bereiken?', 'Klopt uw afspraak?'][step]}</h2></div>
        {step === 0 && <><fieldset className="jb-visit-choice"><legend>Is dit uw eerste bezoek?</legend><button type="button" className={visit === 'eerste' ? 'is-selected' : ''} aria-pressed={visit === 'eerste'} onClick={() => chooseVisit('eerste')}><Heart size={21} /><span><strong>Ik kom voor het eerst</strong><small>Een kennismaking en behandeling</small></span><span className="jb-choice-dot">{visit === 'eerste' && <Check size={13} />}</span></button><button type="button" className={visit === 'vervolg' ? 'is-selected' : ''} aria-pressed={visit === 'vervolg'} onClick={() => chooseVisit('vervolg')}><Footprints size={21} /><span><strong>Ik ben al klant</strong><small>Een vervolgafspraak plannen</small></span><span className="jb-choice-dot">{visit === 'vervolg' && <Check size={13} />}</span></button></fieldset>{visit && <div className="jb-treatment-options" role="group" aria-label="Behandeling kiezen">{services.filter(s => visit === 'eerste' ? !!s.firstVisit : !s.firstVisit).map(s => <button type="button" key={s.id} className={serviceId === s.id ? 'is-selected' : ''} aria-pressed={serviceId === s.id} onClick={() => { setServiceId(s.id); setSlot(null); setError(''); }}><div><h3>{s.name}</h3><p>{s.description}</p><span><Clock3 size={14} />{s.durationMinutes} minuten</span></div><div><strong>{euros(s.priceCents)}</strong><span className="jb-choice-dot">{serviceId === s.id && <Check size={14} />}</span></div></button>)}{!services.some(s => visit === 'eerste' ? !!s.firstVisit : !s.firstVisit) && <Message>Voor deze afspraak kunt u rechtstreeks contact opnemen met Joanne.</Message>}</div>}</>}
        {step === 1 && <><DateTimePicker serviceId={serviceId} value={slot} onChange={setSlot} advanceDays={config.advanceDays} bookingStartDate={config.bookingStartDate} /><div className="jb-waitlist-prompt"><span>Geen passend moment gevonden?</span><button type="button" className="jb-text-button" onClick={() => setWaitlist(!waitlist)}>Bekijk de wachtlijst</button></div>{waitlist && <Waitlist serviceId={serviceId} onClose={() => setWaitlist(false)} />}</>}
        {step === 2 && <form id="jb-client-form" onSubmit={e => { e.preventDefault(); advance(); }} className="jb-client-form"><p>Alleen uw contactgegevens. Een account aanmaken is niet nodig.</p><label>Voor- en achternaam<input autoComplete="name" required maxLength={120} value={client.name} onChange={e => setClient({ ...client, name: e.target.value })} /></label><label>E-mailadres<input type="email" autoComplete="email" required maxLength={200} value={client.email} onChange={e => setClient({ ...client, email: e.target.value })} /><small>Voor de bevestiging en uw persoonlijke afspraaklink.</small></label><label>Telefoonnummer<input type="tel" autoComplete="tel" required minLength={8} maxLength={30} value={client.phone} onChange={e => setClient({ ...client, phone: e.target.value })} /><small>Zodat Joanne u kan bereiken als er iets verandert.</small></label><div className="jb-honeypot" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={e => setWebsite(e.target.value)} /></label></div><p className="jb-fineprint">Vul hier geen medische informatie in. Bijzonderheden bespreekt u rechtstreeks met Joanne. <Link to="/privacy" target="_blank" rel="noopener">Lees de privacyverklaring.</Link></p></form>}
        {step === 3 && <form id="jb-confirm-form" onSubmit={submit}><BookingSummary compact service={service} slot={slot} client={client} edit={changeStep} /><div className="jb-confirm-note"><CalendarDays size={19} /><p>U kunt uw afspraak tot {config.cancelHours} uur vooraf zelf wijzigen of annuleren via uw persoonlijke koppeling.</p></div><label className="jb-checkbox"><input required type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} /><span>Ik heb mijn gegevens gecontroleerd en ga akkoord met de <Link to="/voorwaarden" target="_blank" rel="noopener">afspraakvoorwaarden</Link>.</span></label></form>}
        <Message error>{error}</Message><div className="jb-booking-controls">{step > 0 ? <button type="button" className="jb-back-button" disabled={busy} onClick={() => changeStep(step - 1)}><ArrowLeft size={17} />Vorige</button> : <span />}{step === 3 ? <button key="confirm-booking" className="jb-button" type="submit" form="jb-confirm-form" disabled={busy || !agreed || !service || !slot}>{busy ? <><LoaderCircle className="jb-spin" size={18} />Afspraak opslaan…</> : <>Afspraak bevestigen<Check size={18} /></>}</button> : step === 2 ? <button key="check-client" className="jb-button" type="submit" form="jb-client-form">Controleer uw afspraak<ArrowRight size={17} /></button> : <button key="next-booking-step" className="jb-button" type="button" disabled={step === 0 ? !service : !slot} onClick={advance}>Verder<ArrowRight size={17} /></button>}</div>
      </div>{step !== 3 && <BookingSummary service={service} slot={slot} />}</div>
    </>}
    {!appointmentRequest && <p className="jb-booking-help">Liever persoonlijk plannen? <a href={phoneHref(practice.phone)}>Bel {practice.phone}</a>.</p>}
  </div></div>;
}

function calendarDownload(appointment, practice) {
  function utc(date, time) {
    const [y, m, d] = date.split('-').map(Number), [h, min] = time.split(':').map(Number);
    const wall = Date.UTC(y, m - 1, d, h, min);
    let guess = wall;
    for (let i = 0; i < 2; i++) {
      const fields = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(guess)).map(p => [p.type, p.value]));
      const local = Date.UTC(+fields.year, +fields.month - 1, +fields.day, +fields.hour, +fields.minute, +fields.second);
      guess = wall - (local - guess);
    }
    return new Date(guess).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  }
  const escape = s => String(s || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Joanne Busscher//Afspraken//NL', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', `UID:${appointment.id}@joannebusscherpedicure.nl`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')}`, `DTSTART:${utc(appointment.date, appointment.startTime)}`, `DTEND:${utc(appointment.date, appointment.endTime)}`, `SUMMARY:${escape(`Afspraak ${practice.name}`)}`, `LOCATION:${escape(`${practice.address}, ${practice.postalCode} ${practice.city}`)}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const url = URL.createObjectURL(new Blob([body], { type: 'text/calendar;charset=utf-8' }));
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'afspraak-joanne-busscher.ics'; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function BookingSuccess({ result, service }) {
  const { practice } = useContext(PracticeContext);
  const confirmationHeading = useRef(null);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    confirmationHeading.current?.focus({ preventScroll: true });
  }, []);
  const { appointment, manageToken, emailStatus } = result;
  const manageLink = `/mijn-afspraak#token=${encodeURIComponent(manageToken)}`;
  return <section className="jb-booking-page"><div className="jb-shell jb-success-wrap"><div className="jb-success-icon"><CheckCircle2 size={42} /></div><p className="jb-eyebrow">Afspraak opgeslagen</p><h1 ref={confirmationHeading} tabIndex={-1}>U bent <em>welkom.</em></h1><p className="jb-success-lead">Uw afspraak staat in de agenda.</p><BookingSummary compact service={service || { name: appointment.serviceName, durationMinutes: appointment.durationMinutes, priceCents: appointment.priceCents }} slot={{ date: appointment.date, startTime: appointment.startTime }} /><Message>{emailStatus === 'sent' ? 'De bevestiging is per e-mail verstuurd. Bewaar ook uw persoonlijke afspraaklink.' : emailStatus === 'queued' ? 'De e-mailbevestiging wordt nog verstuurd. U kunt uw afspraak hieronder alvast bewaren en beheren.' : 'Uw afspraak is opgeslagen. De e-mailbevestiging is nog niet verstuurd. Bewaar uw afspraak en persoonlijke koppeling hieronder.'}</Message><div className="jb-success-actions"><Link className="jb-button" to={manageLink}>Bekijk mijn afspraak<ArrowRight size={17} /></Link><button className="jb-button jb-button-secondary" onClick={() => calendarDownload(appointment, practice)}><CalendarPlus size={18} />Zet in mijn agenda</button></div><p className="jb-fineprint">Deze persoonlijke link geeft toegang tot uw afspraak. Deel hem niet openbaar.</p></div></section>;
}

function ManageAppointment() {
  const { location } = useContext(RouterContext);
  const { practice, config, reload } = useContext(PracticeContext);
  const token = new URLSearchParams(location.split('#')[1] || '').get('token') || '';
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(!!token);
  const [error, setError] = useState('');
  const [action, setAction] = useState('');
  const [slot, setSlot] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const requests = useRef({ id: 0, controller: null, mutation: null });
  const { first: firstBookableDate, last: lastBookableDate } = bookingDateRange(config?.bookingStartDate, config?.advanceDays);
  useEffect(() => {
    if (!config || !slot || (slot.date >= firstBookableDate && slot.date <= lastBookableDate)) return;
    setSlot(null); setError('De boekingsperiode is gewijzigd. Kies een nieuw moment. Uw bestaande afspraak blijft staan.');
  }, [firstBookableDate, lastBookableDate, slot?.date]);
  useEffect(() => {
    const requestId = ++requests.current.id;
    const controller = new AbortController();
    requests.current.controller = controller;
    const current = () => requests.current.id === requestId && !controller.signal.aborted;
    setData(null); setAction(''); setSlot(null); setNotice(''); setError(''); setBusy(false); setLoading(!!token);
    if (token) {
      api(`/api/public/appointment?token=${encodeURIComponent(token)}`, { signal: controller.signal })
        .then(result => { if (current()) setData(result); })
        .catch(e => { if (current()) setError(e.message || 'Deze afspraak kan niet worden geopend.'); })
        .finally(() => { if (current()) setLoading(false); });
    }
    return () => { requests.current.id++; controller.abort(); requests.current.mutation?.abort(); };
  }, [token]);
  async function saveAction() {
    if (busy || requests.current.mutation || !data || !token || (action === 'move' && !slot)) return;
    const requestId = requests.current.id;
    const controller = new AbortController();
    requests.current.mutation = controller;
    const current = () => requests.current.id === requestId && !controller.signal.aborted;
    setBusy(true); setError(''); setNotice('');
    try {
      const result = await api('/api/public/appointment', { method: 'PATCH', signal: controller.signal, body: { token, action, ...(action === 'move' ? { date: slot.date, startTime: slot.startTime } : {}) } });
      if (!current()) return;
      setData(d => d ? { ...d, appointment: result.appointment, canChange: action === 'cancel' ? false : d.canChange } : d);
      setNotice(action === 'cancel' ? 'Uw afspraak is geannuleerd.' : 'Uw afspraak is verplaatst naar het nieuwe moment.');
      setAction(''); setSlot(null);
    } catch (e) {
      if (current()) {
        setError(e.message || 'De wijziging is niet opgeslagen. Uw bestaande afspraak blijft staan.');
        if (action === 'move' && ['SLOT_TAKEN', 'CLOSED', 'TIME_PASSED', 'BEFORE_BOOKING_START'].includes(e.code)) setSlot(null);
        if (e.code === 'BEFORE_BOOKING_START') reload({ background: true });
      }
    }
    finally { if (requests.current.mutation === controller) requests.current.mutation = null; if (current()) setBusy(false); }
  }
  return <section className="jb-booking-page"><div className="jb-shell jb-manage-wrap"><p className="jb-eyebrow">Mijn afspraak</p><h1>{PAGE_META['/mijn-afspraak'][2]}</h1>{!token ? <div className="jb-soft-panel"><h2>Open uw persoonlijke afspraaklink.</h2><p>U vindt deze bij uw boekingsbevestiging. Daarmee kunt u uw afspraak bekijken en waar mogelijk wijzigen of annuleren.</p><p>Heeft u de link niet meer? <a href={phoneHref(practice.phone)}>Bel {practice.phone}</a>.</p></div> : loading ? <Busy label="Uw afspraak openen…" /> : <><Message error>{error}</Message>{data && <><Message>{notice}</Message>{data.appointment.status === 'cancelled' && <div className="jb-cancelled-state"><CalendarDays size={22} /><strong>Deze afspraak is geannuleerd.</strong></div>}<BookingSummary compact service={{ ...data.service, name: data.appointment.serviceName || data.service?.name, durationMinutes: data.appointment.durationMinutes, priceCents: data.appointment.priceCents }} slot={{ date: data.appointment.date, startTime: data.appointment.startTime }} />{data.canChange && data.appointment.status !== 'cancelled' && !action && <div className="jb-action-row"><button className="jb-button" onClick={() => { setAction('move'); setError(''); }}><CalendarDays size={17} />Afspraak verplaatsen</button><button className="jb-button jb-button-secondary" onClick={() => { setAction('cancel'); setError(''); }}>Afspraak annuleren</button></div>}{!data.canChange && data.appointment.status !== 'cancelled' && <Message>Online wijzigen is voor deze afspraak niet beschikbaar. Neem contact op via <a href={phoneHref(practice.phone)}>{practice.phone}</a>.</Message>}{action === 'move' && <div className="jb-manage-action"><h2>Kies uw nieuwe moment</h2><p>Uw bestaande afspraak blijft staan totdat de wijziging is opgeslagen.</p><DateTimePicker serviceId={data.appointment.serviceId || data.service?.id} value={slot} onChange={setSlot} advanceDays={config?.advanceDays ?? 90} bookingStartDate={config?.bookingStartDate} /><div className="jb-action-row"><button className="jb-button" disabled={!slot || busy} onClick={saveAction}>{busy ? 'Wijziging opslaan…' : 'Verplaats mijn afspraak'}<ArrowRight size={17} /></button><button className="jb-text-button" disabled={busy} onClick={() => setAction('')}>Terug</button></div></div>}{action === 'cancel' && <div className="jb-manage-action"><h2>Wilt u deze afspraak annuleren?</h2><p>Na bevestigen komt het tijdstip weer beschikbaar. U kunt daarna een nieuwe afspraak maken.</p><div className="jb-action-row"><button className="jb-button" disabled={busy} onClick={saveAction}>{busy ? 'Annulering opslaan…' : 'Ja, annuleer mijn afspraak'}</button><button className="jb-text-button" disabled={busy} onClick={() => setAction('')}>Afspraak behouden</button></div></div>}{data.appointment.status !== 'cancelled' && !action && <button className="jb-inline-link jb-calendar-download" onClick={() => calendarDownload(data.appointment, practice)}><Download size={17} />Zet in mijn agenda</button>}{data.appointment.status === 'cancelled' && <ButtonLink>Een nieuwe afspraak maken</ButtonLink>}</>}</>}<p className="jb-booking-help">Een vraag over uw afspraak? <a href={phoneHref(practice.phone)}>Bel {practice.phone}</a>.</p></div></section>;
}

function NotFound() { return <><PageIntro eyebrow="Pagina niet gevonden" title="Zullen we opnieuw beginnen?">Deze pagina bestaat niet of is verplaatst.</PageIntro><div className="jb-shell jb-not-found"><ButtonLink to="/">Naar de homepage</ButtonLink><ButtonLink to="/afspraak" secondary>Een afspraak maken</ButtonLink></div></>; }

export default function PublicApp() {
  const [location, setLocation] = useState(readPublicLocation);
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const configRequests = useRef({ id: 0, controller: null, loaded: false });
  const pathname = normalizePath(location);
  const previousPath = useRef(pathname);
  const navigate = useCallback(to => {
    window.history.pushState({}, '', canonicalPath(to));
    setLocation(window.location.pathname + window.location.search + window.location.hash);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);
  useEffect(() => {
    const pop = () => setLocation(readPublicLocation());
    window.addEventListener('popstate', pop); window.addEventListener('hashchange', pop);
    return () => { window.removeEventListener('popstate', pop); window.removeEventListener('hashchange', pop); };
  }, []);
  const reload = useCallback((options = {}) => {
    const request = configRequests.current;
    const requestId = ++request.id;
    request.controller?.abort();
    const controller = new AbortController();
    request.controller = controller;
    const background = options?.background === true && request.loaded;
    const current = () => request.id === requestId && !controller.signal.aborted;
    if (!background) { setLoading(true); setLoadError(''); }
    api('/api/public/config', { signal: controller.signal })
      .then(result => { if (current()) { request.loaded = true; setConfig(result); setLoadError(''); } })
      .catch(e => { if (current() && !background) setLoadError(e.message || 'Gegevens zijn tijdelijk niet beschikbaar.'); })
      .finally(() => { if (current()) setLoading(false); });
  }, []);
  useEffect(() => {
    reload();
    const focus = () => { if (document.visibilityState !== 'hidden') reload({ background: true }); };
    const visible = () => { if (document.visibilityState === 'visible') reload({ background: true }); };
    window.addEventListener('focus', focus);
    document.addEventListener('visibilitychange', visible);
    return () => {
      window.removeEventListener('focus', focus);
      document.removeEventListener('visibilitychange', visible);
      configRequests.current.id++; configRequests.current.controller?.abort();
    };
  }, [reload]);
  useEffect(() => {
    const enteredBooking = pathname === '/afspraak' && previousPath.current !== pathname;
    previousPath.current = pathname;
    if (enteredBooking) reload({ background: true });
  }, [pathname, reload]);
  useEffect(() => { applyPageMetadata(pathname, document); }, [pathname]);
  const practice = { ...PUBLIC_PRACTICE, ...(config?.practice || {}) };
  const value = { config, practice, loading, loadError, reload };
  let page;
  switch (pathname) {
    case '/': page = <Home />; break;
    case '/behandelingen': page = <Treatments />; break;
    case '/eerste-afspraak': page = <FirstVisit />; break;
    case '/tarieven': page = <Pricing />; break;
    case '/over-joanne': page = <About />; break;
    case '/contact': page = <Contact />; break;
    case LOCAL_PAGE_PATH: page = <LocalArea />; break;
    case CARE_PAGE_PATH: page = <FootCare />; break;
    case '/privacy': page = <Policies privacy />; break;
    case '/voorwaarden': page = <Policies />; break;
    case '/afspraak': page = <Booking key={pathname} />; break;
    case '/mijn-afspraak': page = <ManageAppointment key={location.split('#')[1] || ''} />; break;
    default: page = Object.hasOwn(REGIONAL_GUIDES, pathname) ? <RegionalVisit key={pathname} path={pathname} /> : <NotFound />;
  }
  return <RouterContext.Provider value={{ navigate, pathname, location }}><PracticeContext.Provider value={value}><div className="jb-public"><a className="jb-skip-link" href="#jb-main">Naar de inhoud</a><Header /><main id="jb-main">{page}{choice(pathname) && <div dangerouslySetInnerHTML={{__html:choice(pathname)}} />}</main><Footer />{pathname !== '/afspraak' && pathname !== '/mijn-afspraak' && <div className="jb-mobile-book"><Link to="/afspraak">Afspraak maken<ArrowUpRight size={18} /></Link></div>}</div></PracticeContext.Provider></RouterContext.Provider>;
}
