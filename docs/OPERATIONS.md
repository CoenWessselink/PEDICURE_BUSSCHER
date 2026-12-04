# Beheer, publiceren en herstellen

Technische handleiding voor de zelfstandige praktijkapp. Bron: de aanwezige configuratie en servercode; Cloudflare-documentatie geraadpleegd op 4 december 2026. Deze procedure is geen bewijs dat een back-up of herstelproef is uitgevoerd.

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
| Tijdzone afspraken | `Europe/Amsterdam` |

React/Vite levert de publieke website en de beheerinterface. `scripts/build.mjs` bouwt elf HTML-routes, statische bestanden, SEO-metadata, beveiligingsheaders en `dist/_worker.js`. De Pages Worker handelt `/api/*` af; D1 bewaart de bedrijfsgegevens, authenticatie en berichtenwachtrij. De losse scheduler roept ieder kwartier `POST /api/internal/dispatch` aan. Er is geen externe boekingsintegratie.

## 2. Bouwen en schema initialiseren

Gebruik **Node.js 24**, het vastgelegde `package-lock.json` en een schone, vastgelegde Git-versie. Controleer vóór publicatie de bedoelde commit en omgeving.

```sh
node --version
git status --short
git rev-parse HEAD
npm ci
npm test
npm run build
```

`dist/` bevat de publiceerbare uitvoer. De build neemt de Git-SHA op in de Worker; `/api/health` toont deze als `version`. Een build met lokale wijzigingen bewijst niet dat de uitvoer exact overeenkomt met de genoemde commit.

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

De server initialiseert daarna de praktijkinstellingen en behandelingen via `ensureSeed`. De schema's bevatten `CREATE TABLE IF NOT EXISTS`; dat is geen migratiesysteem voor gewijzigde bestaande tabellen. Een latere schemawijziging vraagt een expliciete, vooraf geteste migratie en een herstelpunt. Een gewone applicatiepublicatie maakt de database niet opnieuw aan.

## 3. Variabelen, geheimen en eerste aanmelding

De namen hieronder komen uit `.env.example`. Bewaar echte waarden in Cloudflare, gescheiden voor productie en preview. Plaats geen sleutels, wachtwoorden of activeringskoppelingen in Git, documentatie, screenshots of uitvoerlogboeken.

| Naam | Gebruik |
|---|---|
| `SETUP_TOKEN_HASH` | SHA-256-hash in hex van het eenmalige activeringstoken; Pages |
| `SETUP_EXPIRES_AT` | ISO-datum/tijd van het vervallen van de activering; Pages |
| `CRON_SECRET` | Gedeeld geheim tussen productie-Pages en de scheduler |
| `RESEND_API_KEY` | API-sleutel voor e-mailverzending vanuit Pages |
| `MAIL_FROM` | Bij de mailprovider toegestane afzender |
| `PUBLIC_ORIGIN` | Basis-URL voor persoonlijke links in berichten; per omgeving instellen |

Daarnaast staan de niet-geheime instellingen `APP_ENV` in `wrangler.jsonc` en `PRACTICE_ORIGIN` in `wrangler.scheduler.jsonc`. De laatste verwijst naar de Pages-omgeving die de scheduler daadwerkelijk moet aanroepen. Koppel de productiescheduler niet aan een preview.

### Eerste beheeraccount

1. Genereer op een vertrouwd apparaat een cryptografisch willekeurig token van minimaal 32 bytes, bijvoorbeeld met Node `crypto.randomBytes(32).toString('base64url')`. Bewaar het uitsluitend tijdelijk in een beveiligde kluis.
2. Bereken SHA-256 over het volledige token en sla alleen de hex-hash op als `SETUP_TOKEN_HASH`.
3. Zet `SETUP_EXPIRES_AT` expliciet op aanmaaktijd plus **24 uur**, in ISO-formaat. De server weigert activering wanneer de vervaldatum ontbreekt, ongeldig is of verstreken is.
4. Laat de eigenaar binnen die termijn openen: `https://joannebusscherpedicure.nl/beheer#setup=EENMALIG_TOKEN`. Dit voorbeeld bevat geen echt token. Gebruik het fragment `#setup=`, geen queryparameter.
5. De eigenaar stelt zelf naam, e-mail en wachtwoord in. Het wachtwoord moet minimaal twaalf tekens bevatten. De interface verwijdert het fragment uit de adresbalk; de server staat setup alleen toe zolang nog geen beheeraccount bestaat.
6. Verwijder daarna de setupvariabelen en het tijdelijke token uit de kluis. Voer een nieuwe normale aanmelding uit om toegang te controleren.

Een verlopen link kan alleen opnieuw worden uitgegeven zolang het beheeraccount nog niet bestaat. Een setup-token is geen wachtwoordherstelroute voor een bestaand account.

### E-mailstatus

Resend-verzending vereist nog de juiste credentials en afzenderinstelling. Aanwezigheid van de code of een wachtrijbericht bewijst geen bezorgde e-mail. Zonder configuratie blijven afspraken bewaard en meldt de app dat de bevestiging nog niet is verstuurd. Controleer in beheer de berichtenwachtrij, foutstatus en de werkelijke ontvangst van een testbericht. Een PDF downloaden blijft mogelijk zonder e-mailkoppeling.

De mailcode gebruikt achtereenvolgens `PUBLIC_ORIGIN`, Cloudflares `CF_PAGES_URL` en het productiedomein als basis-URL. Geef de preview een eigen `PUBLIC_ORIGIN` of controleer de automatisch beschikbare `CF_PAGES_URL`; neem de productie-instelling niet over. Gebruik uitsluitend afgesproken testontvangers en controleer de bestemming van de persoonlijke link.

## 4. Publicatie en scheduler

Gebruik het bestaande Pages-project. Controleer dat de productiebranch van dat project `main` is voordat het productiecommando wordt gebruikt. Publiceer alleen de gebouwde uitvoer van de bedoelde commit.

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

Gebruik dezelfde geheime waarde als bij productie-Pages; zet die niet als letterlijk argument in de shellgeschiedenis. De ingestelde cron is `*/15 * * * *`. Cron draait in UTC; de app vertaalt afspraakmomenten naar Amsterdamse tijd. Controleer na publicatie de schedulerlog en de berichtenwachtrij. Cloudflare meldt dat wijzigingen aan crontriggers tot vijftien minuten kunnen doorwerken: [Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/).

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

Voor alleen een foutieve applicatiepublicatie: Cloudflare → **Workers & Pages → pedicure-busscher → Deployments** → kies een eerdere geslaagde productiedeployment → **Rollback to this deployment**. Previewdeployments zijn geen rollbackdoel. Controleer vooraf of de oude code met het huidige databaseschema en de juiste `DB`-binding werkt. Behoud de D1-database; zet gegevens niet automatisch terug wanneer alleen de app wordt teruggedraaid. De afzonderlijke scheduler heeft een eigen publicatiestatus. Zie [Pages rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/).

Tijdens deze opdracht kon de lokale `wrangler pages dev`/Miniflare-runtime niet starten door de omgevingsfout **`uv_interface_addresses`**. Dit is geen aangetoonde applicatiefout en is niet met een appwijziging gecompenseerd. Een geslaagde build en source-tests vervangen daarom geen browserproef in de gedeployde preview of productie. Leg de uitgevoerde live controles, ontbrekende mailcredentials en nog te bevestigen praktijkinstellingen expliciet vast in het releasebewijs.
