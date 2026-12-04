# Beheer, publiceren en herstellen

Technische handleiding voor de zelfstandige praktijkapp. Bron: de aanwezige configuratie en servercode; Cloudflare-documentatie geraadpleegd op 4 december 2026. Deze procedure is geen bewijs dat een back-up of herstelproef is uitgevoerd.

Voor de actuele Cloudflare-afronding, buildinstellingen en korte publicatie-/terugzetprocedure: [Cloudflare-beheer](cloudflare-beheer.md).

## 1. Bestaande omgeving

| Onderdeel | Configuratie |
|---|---|
| Cloudflare Pages-project | `pedicure-busscher` |
| Publieke website | `https://joannebusscherpedicure.nl` |
| Beheer | `/beheer` |
| Productie-D1 | `joanne-praktijk-production` — `2f255fc5-b6d1-444f-be1c-82189a116a1f` |
| Preview-D1 | `joanne-praktijk-preview` — `ff33c6da-6f72-4ef4-8d10-b0dce956be3f` |
| Databasebinding | `DB`, per omgeving gescheiden in `wrangler.jsonc` |
| Achtergrondtaken | Worker `joanne-praktijk-herinneringen`, configuratie `wrangler.scheduler.jsonc` |
| Native mailtransport | Private Worker `joanne-praktijk-mail` is gepubliceerd; de bron koppelt productie via `MAILER`, met `MAILER_READY=false` tot domein- en plancontrole |
| Canonieke domeinnaam | Worker `joanne-praktijk-domein`, configuratie `wrangler.redirect.jsonc`; `www` verwijst naar het hoofddomein |
| Tijdzone afspraken | `Europe/Amsterdam` |

React/Vite levert de publieke website en de beheerinterface. `scripts/build.mjs` bouwt elf HTML-routes, statische bestanden, SEO-metadata, beveiligingsheaders en `dist/_worker.js`. De Pages Worker handelt `/api/*` af; D1 bewaart de bedrijfsgegevens, authenticatie en berichtenwachtrij. De losse scheduler roept ieder kwartier `POST /api/internal/dispatch` aan. De mailadapter kan de private Cloudflare Worker of Resend gebruiken. Er is geen externe boekingsintegratie.

**Huidige bewijsstatus, 4 december 2026:** mail is nog niet vrijgegeven. De private mail-Worker is gepubliceerd; de productie-servicebinding en `MAILER_READY=false` staan in de bron voor deze release en moeten na Pages-publicatie worden gecontroleerd. De automatische Pages-buildinstellingen zijn via de Cloudflare API bevestigd als `npm run build`, uitvoermap `dist` en Node.js 24. De productie-/previewdatabase-ID's en bestaande geheimvariabelen zijn daarbij ongewijzigd gebleven. De werkelijke werkuren, overname van bestaande afspraken en fiscale inrichting moeten door de eigenaar worden bevestigd. Deze infrastructuurcontrole bewijst geen volledige browsercontrole met het eigenaaraccount of werkende e-mailbezorging; de publicatievoorwaarden blijven actief.

## 2. Bouwen en schema initialiseren

Gebruik **Node.js 24**, het vastgelegde `package-lock.json` en een schone, vastgelegde Git-versie. Controleer vóór publicatie de bedoelde commit en omgeving.

```sh
node --version
git status --short
git rev-parse HEAD
npm ci
npm run build
npm test
```

`dist/` bevat de publiceerbare uitvoer. Bouw vóór het testen: de workerd-/D1-integratietest gebruikt `dist/_worker.js`. De build neemt de Git-SHA op in de Worker; `/api/health` toont deze als `version`. Een build met lokale wijzigingen bewijst niet dat de uitvoer exact overeenkomt met de genoemde commit.

Voor een **nieuwe, lege database** worden beide schema's eenmaal toegepast, in deze volgorde:

```sh
npx wrangler d1 execute joanne-praktijk-production --remote --config wrangler.jsonc --file server/schema.sql
npx wrangler d1 execute joanne-praktijk-production --remote --config wrangler.jsonc --file server/auth-schema.sql
```

Voor de previewdatabase:

```sh
npx wrangler d1 execute joanne-praktijk-preview --remote --config wrangler.jsonc --env preview --file server/schema.sql
npx wrangler d1 execute joanne-praktijk-preview --remote --config wrangler.jsonc --env preview --file server/auth-schema.sql
```

De server initialiseert daarna de praktijkinstellingen en behandelingen via `ensureSeed`. Een gewone applicatiepublicatie maakt de database niet opnieuw aan.

### Upgrade van de vorige release

Deze release voegt `auth_reset_tokens` toe in `server/auth-schema.sql` en `invoice_appointment_bases` in `server/schema.sql`. De eerste tabel bewaart hashes en de geldigheid/verbruikstatus van herstelkoppelingen; de tweede bewaart de afspraakgegevens waarop een factuurconcept berust. Deze toevoegingen gebruiken `CREATE TABLE IF NOT EXISTS` en bijbehorende idempotente indexinstructies.

Maak eerst de volledige back-up uit paragraaf 5. Voer voor deze upgrade beide bovenstaande schemabestanden opnieuw uit, eerst op preview en na controle op productie, vóór de nieuwe code daar wordt gepubliceerd. De toevoegingen verwijderen geen bestaande tabellen of gegevens. Controleer expliciet dat beide nieuwe tabellen bestaan. Deze werkwijze geldt voor deze toevoegingen; `CREATE TABLE IF NOT EXISTS` migreert geen gewijzigde kolommen van bestaande tabellen. Latere schemawijzigingen vragen een eigen, geteste migratie.

## 3. Variabelen, geheimen en eerste aanmelding

De namen hieronder komen uit `.env.example`. Bewaar echte waarden in Cloudflare, gescheiden voor productie en preview. Plaats geen sleutels, wachtwoorden of activeringskoppelingen in Git, documentatie, screenshots of uitvoerlogboeken.

| Naam | Gebruik |
|---|---|
| `SETUP_TOKEN_HASH` | SHA-256-hash in hex van het eenmalige activeringstoken; Pages |
| `SETUP_EXPIRES_AT` | ISO-datum/tijd van het vervallen van de activering; Pages |
| `CRON_SECRET` | Gedeeld geheim tussen productie-Pages en de scheduler |
| `MAILER_READY` | Niet-geheime vrijgavevlag; alleen de exacte waarde `true` activeert een aanwezige native `MAILER`-binding |
| `RESEND_API_KEY` | API-sleutel voor het alternatieve Resend-transport |
| `MAIL_FROM` | Afzender op een geverifieerd Resend-domein; niet gebruikt door het native transport |
| `PUBLIC_ORIGIN` | Basis-URL voor persoonlijke links in berichten; per omgeving instellen |

Daarnaast staan de niet-geheime instellingen `APP_ENV` in `wrangler.jsonc` en `PRACTICE_ORIGIN` in `wrangler.scheduler.jsonc`. De laatste verwijst naar de Pages-omgeving die de scheduler daadwerkelijk moet aanroepen. Koppel de productiescheduler niet aan een preview.

`MAILER` zelf is een Cloudflare **servicebinding**, geen `.env`-waarde of API-sleutel. Zij verwijst naar `joanne-praktijk-mail`. Een binding alleen maakt de mailstatus nog niet gereed: daarnaast moet `MAILER_READY` exact `true` zijn. Zonder actieve native configuratie kan de adapter de combinatie `RESEND_API_KEY` en `MAIL_FROM` gebruiken. Bij een fout tijdens native verzending wordt niet automatisch via Resend opnieuw verstuurd.

### Eerste beheeraccount

1. Genereer op een vertrouwd apparaat een cryptografisch willekeurig token van minimaal 32 bytes, bijvoorbeeld met Node `crypto.randomBytes(32).toString('base64url')`. Bewaar het uitsluitend tijdelijk in een beveiligde kluis.
2. Bereken SHA-256 over het volledige token en sla alleen de hex-hash op als `SETUP_TOKEN_HASH`.
3. Zet `SETUP_EXPIRES_AT` expliciet op aanmaaktijd plus **24 uur**, in ISO-formaat. De server weigert activering wanneer de vervaldatum ontbreekt, ongeldig is of verstreken is.
4. Laat de eigenaar binnen die termijn openen: `https://joannebusscherpedicure.nl/beheer#setup=EENMALIG_TOKEN`. Dit voorbeeld bevat geen echt token. Gebruik het fragment `#setup=`, geen queryparameter.
5. De eigenaar stelt zelf naam, e-mail en wachtwoord in. Het wachtwoord moet minimaal twaalf tekens bevatten. De interface verwijdert het fragment uit de adresbalk; de server staat setup alleen toe zolang nog geen beheeraccount bestaat.
6. Verwijder daarna de setupvariabelen en het tijdelijke token uit de kluis. Voer een nieuwe normale aanmelding uit om toegang te controleren.

Een verlopen link kan alleen opnieuw worden uitgegeven zolang het beheeraccount nog niet bestaat. Een setup-token is geen wachtwoordherstelroute voor een bestaand account.

### Wachtwoord herstellen

Na activering van de mailvoorziening kan de eigenaar via **Wachtwoord vergeten?** een herstelkoppeling aanvragen. De link gebruikt `/beheer#reset=HERSTELTOKEN`, is **30 minuten** geldig en kan één keer worden gebruikt. Dit is alleen een voorbeeld van het linkformaat; geen echt token hoort in deze handleiding. De herstelcontrole vergelijkt de tokenhash met `auth_reset_tokens`. Een nieuwe aanvraag maakt eerdere ongebruikte links ongeldig.

Een geslaagde reset wijzigt het wachtwoord, trekt de bestaande sessies en overige herstelkoppelingen in en maakt een nieuwe sessie voor de eigenaar aan. De aanvraagrespons onthult niet of een opgegeven e-mailadres bij een beheeraccount hoort. De interface meldt herstel als niet beschikbaar zolang mail niet gekoppeld is; een generieke API-bevestiging bewijst geen verzonden herstelmail. Stel geen tweede beheeraccount in als vervanging voor herstel.

### Native Cloudflare-mail activeren

Het voorbereide transport verstuurt vanaf `Joanne Busscher Pedicure <afspraken@joannebusscherpedicure.nl>`. Antwoorden gaan standaard naar `joannebusscher@live.nl`, of naar het geldige praktijkadres dat de server meestuurt. De Worker accepteert één ontvanger en maximaal één PDF van 2 MiB per bericht. Hij is alleen bereikbaar via een interne servicebinding: `workers_dev: false`, `preview_urls: false`, geen publieke route of eigen publiek domein.

1. Controleer in het juiste Cloudflare-account dat `joannebusscherpedicure.nl` als **Email Sending**-domein actief is en dat SPF, DKIM en de bounce-records kloppen. De bestaande inkomende mailbox hoeft niet te worden vervangen.
2. Bevestig **Workers Paid** voor verzending naar gewone klanten. Workers Free laat alleen vooraf geverifieerde accountbestemmingen toe. Een account-entitlement voor Email Sending bewijst dit betaalde plan niet.
3. De aparte Worker is al privé gepubliceerd. `wrangler.jsonc` bevat voor productie de servicebinding `MAILER` → `joanne-praktijk-mail` en `MAILER_READY=false`; controleer deze binding na publicatie van deze Pages-release. Preview heeft geen mailbinding en blijft op `false`. Een noodzakelijke Worker-update kan met `npx wrangler deploy --config wrangler.mail.jsonc`, terwijl de vrijgavevlag op `false` blijft. Laat bestaande bindings en geheimen intact.
4. Pas na geslaagde domein- én plancontrole: controleer de openstaande outbox, zet in de bedoelde productieconfiguratie `MAILER_READY` op de string `true` en publiceer Pages opnieuw. Houd bronconfiguratie en Cloudflare gelijk, zodat een volgende publicatie de vlag niet onverwacht terugzet. Controleer met een afgesproken testontvanger de providerstatus, de werkelijke ontvangst, de antwoordbestemming en een PDF-bijlage.

De private `GET /health` van de mail-Worker controleert uitsluitend of zijn `EMAIL`-binding aanwezig is; dit verifieert geen domein, abonnement of bezorging. `POST /send` retourneert alleen `accepted` met een provider-ID na bevestiging door de provider. Acceptatie is geen bewijs van aankomst in de inbox. Zie [Cloudflare Email Sending](https://developers.cloudflare.com/email-service/get-started/send-emails/), [verzendlimieten en planvereisten](https://developers.cloudflare.com/email-service/platform/limits/) en [domeinconfiguratie](https://developers.cloudflare.com/email-service/configuration/domains/).

### Nog openstaande providerinrichting

De eerdere read-only controle van 4 december 2026 gaf `email.sending.enabled=true` op accountniveau. De aanwezige Remote OAuth-sessie mist voor de benodigde Email Sending-controle de scope `email_sending:write`; zowel `wrangler email sending list` als `settings` voor het domein mislukte met **Authentication error 10000**. Email Routing-rechten zijn voor dit verzendtransport niet vereist. Het Workers Paid-plan is niet bewezen. De toen geraadpleegde publieke DNS gaf geen records voor `cf-bounce` en de bijbehorende DKIM-selector.

Sinds die controle is `joanne-praktijk-mail` privé gepubliceerd. De bron bevat nu de productie-servicebinding en de expliciete vrijgavevlag `false`; preview blijft zonder mailbinding. De eerdere constatering dat Pages geen servicebinding had, beschrijft dus de eerdere live toestand, niet de bron van deze release. Controleer de effectieve binding na publicatie en verwar de aanwezigheid ervan niet met een geverifieerd verzenddomein of abonnement.

Daarom blijft **mail niet geconfigureerd** en blijft `MAILER_READY=false` totdat de inrichting daadwerkelijk is bevestigd. De eigenaar kan het domein in het bestaande Cloudflare-dashboard onboarden en de planstatus bevestigen; er zijn tijdens het onderzoek geen mailrechten verruimd of betaalde wijzigingen uitgevoerd. Resend blijft een alternatief als een bestaand account met geverifieerd domein en passende API-sleutel beschikbaar komt.

### Berichten en onzekere uitkomsten

Zonder mailconfiguratie blijven afspraken en berichten bewaard; de app meldt dat de bevestiging nog niet is verstuurd. Een factuur-PDF downloaden blijft mogelijk. De outbox claimt een bericht tijdelijk voordat een verzendpoging begint. Bij Cloudflare wordt een verlopen claim of onzekere provideruitkomst niet automatisch opnieuw verstuurd: het bericht krijgt een foutmelding met `[STATUS_ONBEKEND]` en automatische pogingen stoppen. De gewone retry-route weigert zulke berichten. De `idempotencyKey` dient bij Cloudflare alleen als traceheader; de provider documenteert geen idempotencygarantie voor deze binding.

Bij een onzekere uitkomst vergelijkt een beheerder eerst ontvanger, tijdstip en beschikbare provider-ID met het activiteitenoverzicht van de mailprovider. Gebruik daarna de handmatige afhandeling in **Berichten**. De bijbehorende beheerroute is `POST /api/admin/outbox/:id/reconcile`, met `providerChecked: true`, `outcome: "accepted"` of `"not_sent"` en een controleerbare toelichting in `note` van 10 tot 500 tekens. Deze route vereist een aangemelde beheerder en accepteert uitsluitend een bericht met status `failed` en `[STATUS_ONBEKEND]`. De statuswijziging en het auditrecord worden samen vastgelegd; een intussen gewijzigde status wordt geweigerd.

Bij bewezen provideracceptatie zet `accepted` het bericht op `sent` en verwijdert persoonlijke beheer- en hersteltokens uit de berichtinhoud. Dit betekent provideracceptatie, geen bewijs van inboxbezorging. Bij bewezen niet-verzending laat `not_sent` het bericht op `failed` staan, zonder automatische nieuwe poging; daarna wordt **Opnieuw** beschikbaar voor een bewuste verzendactie. De reconcile-handeling verstuurt zelf geen mail. Als de provider niet uitsluit dat het bericht al is aangenomen, blijft het geblokkeerd. Reset geen pogingteller rechtstreeks in SQL om deze controle te omzeilen.

Resend gebruikt zijn idempotency-sleutel voor herhaalde aanvragen. De adapter beperkt onzekere herhalingen tot binnen die bescherming en stopt oude onzekere pogingen conservatief. Controleer in beheer de provider-ID en foutstatus voordat u een bewuste nieuwe verzending start. Gelijktijdige factuurverzendacties gebruiken dezelfde openstaande opdracht; een minder dan 30 seconden geleden geaccepteerde verzending wordt ook hergebruikt. Een factuur met een onbekende verzenduitkomst kan pas na bovenstaande handmatige controle opnieuw worden aangeboden.

De mailcode gebruikt achtereenvolgens `PUBLIC_ORIGIN`, Cloudflares `CF_PAGES_URL` en het productiedomein als basis-URL. Geef de preview een eigen `PUBLIC_ORIGIN` of controleer de automatisch beschikbare `CF_PAGES_URL`; neem de productie-instelling niet over. Gebruik uitsluitend afgesproken testontvangers en controleer de bestemming van de persoonlijke link.

## 4. Publicatie en scheduler

Gebruik het bestaande Pages-project. De automatische Pages-build is ingesteld op `npm run build`, uitvoermap `dist` en Node.js 24. De GitHub-workflow bouwt en test eveneens met Node 24, maar publiceert zelf niet. Controleer dat de productiebranch van Pages `main` is voordat het productiecommando wordt gebruikt. Publiceer alleen de gebouwde uitvoer van de bedoelde commit. Onderstaande opdrachten zijn de handmatige publicatieroute; registreer de automatische of handmatige deployment die daadwerkelijk wordt gebruikt.

```sh
npx wrangler pages deploy dist --project-name pedicure-busscher --branch feature/zelfstandig-praktijkbeheer
```

De preview moet binding `DB` naar de preview-D1 krijgen. Controleer `/api/health` op `environment: preview` en de bedoelde SHA, en controleer de daadwerkelijke binding in Cloudflare. Een branchnaam alleen bewijst de juiste databasekoppeling niet.

Na de relevante praktijkproeven:

```sh
npx wrangler pages deploy dist --project-name pedicure-busscher --branch main
```

Controleer de live `/api/health`, de boekingspagina, beheerlogin en een bestaande afspraak/factuur. Registreer commit, deployment-ID en controle-uitkomsten samen. Direct Upload en previewbranches staan beschreven in [Cloudflare Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/); de omgevingsbindingen in [Pages Wrangler-configuratie](https://developers.cloudflare.com/pages/functions/wrangler-configuration/).

De scheduler wordt afzonderlijk gepubliceerd:

```sh
npx wrangler secret put CRON_SECRET --config wrangler.scheduler.jsonc
npx wrangler deploy --config wrangler.scheduler.jsonc
```

Gebruik dezelfde geheime waarde als bij productie-Pages; zet die niet als letterlijk argument in de shellgeschiedenis. De schedulerconfiguratie heeft `workers_dev: false`, `preview_urls: false` en geen publieke route. De ingestelde cron is `*/15 * * * *`. Cron draait in UTC; de app vertaalt afspraakmomenten naar Amsterdamse tijd. Controleer na publicatie de schedulerlog en de berichtenwachtrij. Cloudflare meldt dat wijzigingen aan crontriggers tot vijftien minuten kunnen doorwerken: [Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/).

De afzonderlijke Worker `joanne-praktijk-domein` verwijst `www.joannebusscherpedicure.nl/*` met status 308 naar `https://joannebusscherpedicure.nl`, met behoud van pad en query. Publiceer wijzigingen met `npx wrangler deploy --config wrangler.redirect.jsonc`. De gegenereerde Pages-headers en API-code zetten HSTS op `max-age=2592000` (30 dagen), zonder `includeSubDomains` of preload. Controleer de effectieve redirects en headers na publicatie; bronconfiguratie alleen is geen live bewijs.

**Online boeken blijft uit totdat** de echte werkuren zijn vastgelegd, bestaande afspraken zijn overgenomen/gecontroleerd en `scheduleConfirmed` plus `existingAgendaConfirmed` zijn bevestigd. Een behandeling met `needsReview` blijft niet online boekbaar. Facturen definitief maken vereist een bevestigde fiscale inrichting; `taxMode: unknown` blokkeert dit.

## 5. Handmatige back-up

Maak vóór imports, schemawijzigingen en herstel een volledige SQL-export. Gebruik een beveiligde map **buiten de repository**; vervang het voorbeeldpad en de tijdsaanduiding hieronder. Sla de actuele Time Travel-bookmark en Git-/deploymentgegevens bij dezelfde back-up op.

```sh
npx wrangler d1 export joanne-praktijk-production --remote --config wrangler.jsonc --output /beveiligde-backupmap/joanne-production-YYYYMMDD-HHMM.sql
npx wrangler d1 time-travel info joanne-praktijk-production --config wrangler.jsonc --json
```

Controleer dat de export succesvol is afgesloten, niet leeg is en schema én gegevens bevat. Leg bestandsdatum, SHA-256-bestandshash, database-ID en de aantallen klanten, afspraken en facturen vast. Bewaar de export versleuteld met beperkte toegang: zij kan ook authenticatiegegevens, sessiehashes en berichtgegevens bevatten.

De JSON-bedrijfsexport in beheer is bruikbaar voor inzage en gegevensoverdracht, maar vervangt geen volledige SQL-back-up met alle tabellen. Er is in deze release geen automatische externe SQL-back-uproutine toegevoegd. Zie [D1 import en export](https://developers.cloudflare.com/d1/best-practices/import-export-data/) en [Wrangler D1-commando's](https://developers.cloudflare.com/workers/wrangler/commands/d1/).

## 6. Herstelprocedure

**Eerst voorbereiden:** bepaal welke gegevens moeten worden teruggezet, het juiste herstelmoment en de database-ID. Maak een export van de huidige toestand en bewaar de huidige bookmark. Pauzeer de scheduler en zorg voor een onderhoudsvenster met afgeschermde schrijfacties. Online boeken uitzetten alleen is niet voldoende: een herstelde database kan die instelling weer aanzetten. Hostingafscherming is geen ingebouwde appfunctie.

### Vanuit een opgeslagen SQL-export

Importeer de gekozen export eerst in een aparte, lege herstel-D1. Gebruik geen bestaande productie- of previewdatabase met gegevens als proefdoel.

```sh
npx wrangler d1 execute NAAM_LEGE_HERSTELDATABASE --remote --file /beveiligde-backupmap/gekozen-export.sql
```

Controleer tabellen, aantallen, onderlinge relaties, toekomstige afspraken, blokkades, factuurnummers, betalingen en beheerlogin via een afgeschermde omgeving. Pas na geslaagde controle kan een beheerder bewust de productie-binding naar de herstel-D1 wijzigen en opnieuw publiceren. Bewaar de oorspronkelijke database voor terugval. Leg de nieuwe database-ID en de bindwijziging vast. Het voorbeeldcommando is een procedure, geen uitgevoerde herstelactie. Zie [D1 import en export](https://developers.cloudflare.com/d1/best-practices/import-export-data/).

### Met D1 Time Travel

Controleer vooraf met `d1 info` dat de database het productieopslagsysteem gebruikt en controleer het beschikbare herstelvenster. Volgens de actuele documentatie is dit zeven dagen op Workers Free of dertig dagen op Workers Paid; het accountplan is hier niet vastgesteld. Herstel met een gecontroleerde bookmark:

```sh
npx wrangler d1 time-travel restore joanne-praktijk-production --config wrangler.jsonc --bookmark GEKOZEN_BOOKMARK
```

Dit overschrijft de database op dezelfde plek en kan lopende aanvragen afbreken. Bewaar ook de `previous_bookmark` uit het resultaat. Verifieer na herstel dezelfde gegevens als bij de SQL-proef. Controleer de outbox tegen werkelijk verzonden berichten voordat de scheduler weer start, zodat een oudere wachtrijstatus geen onbedoelde herverzending veroorzaakt. De officiële werkwijze en beperkingen staan bij [Time Travel en backups](https://developers.cloudflare.com/d1/reference/time-travel/).

## 7. Applicatierollback en bewijsstatus

Voor alleen een foutieve applicatiepublicatie: Cloudflare → **Workers & Pages → pedicure-busscher → Deployments** → kies een eerdere geslaagde productiedeployment → **Rollback to this deployment**. Previewdeployments zijn geen rollbackdoel. Controleer vooraf of de oude code met het huidige databaseschema en de juiste `DB`-binding werkt. Behoud de D1-database; zet gegevens niet automatisch terug wanneer alleen de app wordt teruggedraaid. De afzonderlijke scheduler en mail-Worker hebben een eigen publicatiestatus. Zie [Pages rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/).

De **workerd-/D1-integratietests werken inmiddels** en draaien tegen de gebouwde Worker. De eerdere lokale browserpreview via `wrangler pages dev` bleef in die omgeving geblokkeerd door **`uv_interface_addresses`**; daarvoor is geen compenserende appwijziging gemaakt. Bij de vorige release is de gedeployde Cloudflare-preview wel in een browser gecontroleerd: een afspraak is daadwerkelijk opgeslagen, verplaatst en geannuleerd in de previewdatabase.

Deze bewijzen gelden voor de geteste code en omgeving. Leg voor deze nieuwe release opnieuw de build-SHA, geslaagde tests, deployment en gerichte browsercontroles vast. Markeer e-mailontvangst en herstel per e-mail pas als getest na echte providerinrichting. De eerste eigenaaractivatie, het definitieve rooster, de controle op overgenomen afspraken en de fiscale instellingen staan nog open; claim geen afgeronde productie-inrichting zolang die gegevens niet bevestigd zijn.
