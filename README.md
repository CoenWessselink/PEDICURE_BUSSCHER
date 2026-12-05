# Joanne Busscher Pedicure — website en praktijkbeheer

De website, online afspraken en praktijkadministratie van Joanne Busscher Pedicure in Borne. Klanten boeken op het eigen domein. Afspraken, klanten, beschikbaarheid, facturen en betaalregistraties worden in een eigen Cloudflare D1-database bewaard.

- Website: <https://joannebusscherpedicure.nl/>
- Afspraak maken: <https://joannebusscherpedicure.nl/afspraak>
- Praktijkbeheer: <https://joannebusscherpedicure.nl/beheer>
- [Handleiding voor Joanne](docs/GEBRUIK.md)
- [API-afspraken](docs/API-CONTRACT.md)
- [Deployment, configuratie en operationeel beheer](docs/OPERATIONS.md)

## Functies

Klanten kiezen een behandeling, beschikbaar moment en contactgegevens en bevestigen hun afspraak. Een klantaccount is niet nodig. De persoonlijke afspraaklink geeft toegang tot één afspraak en maakt wijzigen of annuleren binnen de ingestelde termijn mogelijk. De beschikbaarheid houdt rekening met behandelduur, ruimte na afloop, werktijden, vrije momenten, extra openingstijden en bestaande bezetting. Er is een wachtlijst voor klanten zonder passend moment.

| Onderdeel | Functies |
| --- | --- |
| Vandaag | Dagafspraken, kerncijfers, snelacties, berichtstatussen en wachtlijstbeheer. |
| Agenda | Dag, week, maand en lijst; afspraken toevoegen, verplaatsen en afhandelen; vrij of extra open instellen. |
| Klanten | Zoeken, toevoegen, wijzigen, archiveren en afspraak-/factuurhistorie bekijken. |
| Facturen | Bewerkbare concepten, definitieve nummering, PDF, e-mail, betaalregistratie en volledige creditnota's. |
| Overzicht | Gefactureerd, ontvangen, geplande waarde, openstaande saldi, bezetting en CSV-export. |
| Instellingen | Praktijk, behandelingen, rooster, uitzonderingen, boekingsregels, fiscaliteit, imports, exports en wachtwoord. |

De kaart **Praktijk afronden** leidt naar de nog ontbrekende instellingen. Bij een verlopen sessie blijven open formulieren in het huidige venster staan; opnieuw aanmelden herhaalt geen eerdere opslagopdracht. E-mailherstel voor het beheeraccount gebruikt een eenmalige koppeling van 30 minuten, zodra de mailvoorziening actief is.

De administratie ondersteunt facturatie en betaalregistraties. Een volledig grootboek, automatische btw-aangifte, automatische incasso en bankkoppeling zijn niet ingebouwd. Een betaling of terugbetaling registreren voert geen banktransactie uit.

## Inrichting vóór online boeken

De eerste eigenaar maakt het beheeraccount aan met een persoonlijke, eenmalige activatiekoppeling. Daarna gebruikt de eigenaar e-mailadres en wachtwoord. Activering is alleen mogelijk binnen de ingestelde geldigheid en zolang er nog geen eigenaar bestaat.

Online boeken begint uitgeschakeld. De eigenaar moet de werkelijke werktijden en vrije momenten controleren, de bestaande agenda volledig overnemen en ten minste één behandeling met bevestigde prijs en duur voor online boeken beschikbaar stellen. Daarna worden de controleverklaringen en de boekingsschakelaar bij **Instellingen → Online boeken** bevestigd en opgeslagen.

Het eerste rooster is een concept. De server controleert de voorwaarden voor inschakelen; alleen een schakelaar in de browser aanpassen opent de agenda niet. Een onbekende fiscale situatie blokkeert definitieve facturen. Praktijkgegevens en, waar van toepassing, het btw-identificatienummer moeten ook eerst worden ingevuld.

Zolang directe tijdslotboeking uitstaat, kunnen klanten op `/afspraak/` meteen een **afspraak aanvragen** met behandeling, contactgegevens en voorkeursdagen. Die aanvraag verschijnt in **Vandaag → Afspraakaanvragen & wachtlijst**. De praktijk stemt datum en tijd af en gebruikt vervolgens **Afspraak plannen**. Een aanvraag reserveert geen tijdslot en verstuurt geen automatische e-mail; het ontvangstscherm maakt dat onderscheid duidelijk. Identieke herhalingen worden niet dubbel opgeslagen; gewijzigde contactgegevens of voorkeuren blijven als afzonderlijke aanvraag bewaard.

## Techniek en bronstructuur

- React voor website en beheer; Vite en esbuild maken de productie-uitvoer.
- Cloudflare Pages serveert `dist`. `dist/_worker.js` verzorgt `/api/*`.
- D1 met binding `DB` bewaart administratie en authenticatiegegevens.
- SQL-bezettingscontroles en transacties beschermen tegen overlappende afspraken.
- Serverautorisatie, afgeschermde sessiecookies en controle op de oorsprong beschermen beheerhandelingen.
- Een afzonderlijke scheduler kan de verzendwachtrij en afspraakherinneringen periodiek verwerken.
- `pdf-lib` maakt factuur-PDF's; lettertypen en websiteafbeeldingen worden lokaal meegeleverd.

De build schrijft afzonderlijke publieke HTML-pagina's met bruikbare inhoud vóór JavaScript, paginatitels, beschrijvingen, canonieke URL's, gestructureerde gegevens, sitemap en robotsbestand. `/beheer` en `/mijn-afspraak` krijgen `noindex`; authenticatie en afspraaktokens beschermen de feitelijke gegevens.

| Pad | Verantwoordelijkheid |
| --- | --- |
| `src/PublicApp.jsx`, `src/public.css` | Website, boeken en persoonlijke afspraakpagina. |
| `src/AdminApp.jsx`, `src/admin.css` | Beheeromgeving en formulieren. |
| `src/api.js`, `src/main.jsx` | Gedeelde API-aanroepen, opmaak en applicatiestart. |
| `server/domain.js`, `server/schema.sql` | Beschikbaarheid, afspraken, klanten, facturen, imports en bedrijfsgegevens. |
| `server/auth.js`, `server/auth-schema.sql` | Eerste eigenaar, aanmelden, sessies en wachtwoord. |
| `server/mail.js`, `server/mail-config.js`, `server/scheduler.js` | Verzendwachtrij, providerkeuze en herinneringen. |
| `server/email-worker.js`, `wrangler.mail.jsonc` | Voorbereide private Cloudflare-maildienst, private Worker; vrijgave na domein- en plancontrole. |
| `server/pdf.js`, `server/worker.js` | PDF-uitvoer, API-routing en toegangscontrole. |
| `scripts/build.mjs` | Productiebundel, publieke HTML-pagina's en SEO-bestanden. |
| `wrangler.jsonc`, `wrangler.scheduler.jsonc` | Cloudflare-applicatie en scheduler. |
| `tests/*.test.js` | Domein, gecompileerde Worker/D1, wachtwoordherstel, berichtwachtrij en private mailtransportcontracten. |

## Installeren, bouwen en testen

Gebruik **Node.js 24** en npm. `package-lock.json` is onderdeel van de repository.

```bash
npm ci
npm run build
npm test
```

Bouw vóór `npm test`: de integratietest gebruikt de actuele `dist/_worker.js`. De tests gebruiken geïsoleerde testgegevens en controleren onder meer authenticatie, agendaconflicten, dubbele boekingsaanvragen, beschikbaarheid, import, creditnota's en PDF-uitvoer. Ze voeren geen echte betaling uit en versturen geen productie-e-mail.

Een geslaagde build of testsuite bewijst niet dat het domein, een live mailprovider of de productieconfiguratie is gecontroleerd. De operationele controles staan afzonderlijk in de deploymentdocumentatie.

### Lokaal ontwikkelen

Maak na installatie en build de lokale tabellen aan:

```bash
npm run db:local
npm run dev -- --port 4173
```

`db:local` voert beide schema's met Wrangler **lokaal** uit. De ontwikkelserver serveert de gebouwde applicatie met de Pages-runtime. Bouw opnieuw na bronwijzigingen; deze opdracht is geen Vite-server met automatische codeverversing.

Een eerste lokaal beheeraccount vereist ook lokale activeringsconfiguratie. Volg `docs/OPERATIONS.md` en bewaar geheimen in omgevingsinstellingen of een genegeerd lokaal configuratiebestand. Gebruik geïsoleerde lokale testgegevens.

### Configuratie en deployment

Een werkende installatie heeft de juiste Pages-applicatie, D1-binding en beide databaseschema's nodig. Preview en productie horen gescheiden databases te gebruiken. Publiceer de volledige gebouwde `dist`, inclusief Worker en gegenereerde headers. Alleen statische bronbestanden publiceren levert geen werkende administratie op.

| Configuratienaam | Doel |
| --- | --- |
| `DB` | D1-databasebinding. |
| `SETUP_TOKEN_HASH`, `SETUP_EXPIRES_AT` | Beveiliging en geldigheid van de eerste activatiekoppeling. |
| `APP_ENV` | Omgevingsaanduiding. |
| `RESEND_API_KEY`, `MAIL_FROM` | Mailprovider en toegestaan afzenderadres. |
| `MAILER`, `MAILER_READY` | Alternatieve private Cloudflare-servicebinding; activeren na bevestigde domein- en accountconfiguratie. |
| `CRON_SECRET` | Authenticatie van de interne verzendopdracht. |
| `PRACTICE_ORIGIN` | Websiteadres waarop de scheduler de verzendopdracht uitvoert. |

Mail is een afzonderlijke externe inrichting. Zonder werkende provider kunnen afspraken worden opgeslagen, maar worden geen bevestigingen of herinneringen verstuurd. De beheeromgeving toont dit. **In wachtrij** is geen verzendbewijs; **Verstuurd** betekent dat de provider de opdracht heeft aangenomen, geen garantie dat de klant de e-mail heeft gelezen.

Geheimen, live wachtwoorden en activatietokens horen niet in code, documentatie, testfixtures of versiebeheer. Raadpleeg `docs/OPERATIONS.md` voor de concrete inrichting, uitrol en herstelprocedure.

## Gegevens en grenzen

- Imports hebben een voorbeeldcontrole en ondersteunen maximaal **200 gegevensregels per bestand**. De server valideert opnieuw en bewaart geen gedeeltelijke import bij fouten.
- De volledige gegevensexport bevat de bedrijfsadministratie. Het is geen zelfstandig terugzetbaar database- of applicatieherstelbestand; herstel moet afzonderlijk worden ingericht en getest.
- Klantnotities zijn voor praktische informatie. Deze versie bevat geen medisch dossier of diagnosesysteem.
- Achterhaalde afspraakberichten kunnen als **Vervallen** worden gemarkeerd.
- De huidige facturatie gebruikt de fiscale praktijkinstelling. Volledige creditnota's en afzonderlijke terugbetalingsregistraties zijn aanwezig; gedeeltelijk crediteren niet.
- Definitieve facturen bewaren een momentopname van klant- en praktijkgegevens. Latere wijzigingen herschrijven die facturen niet.
- Vaste website- en SEO-teksten staan in de bron. Wijzigingen in API-praktijkgegevens vervangen geen redactionele controle van statische teksten, bijvoorbeeld bij een verhuizing.
