# Cloudflare-beheer: afronding en terugzetten

Stand: **4 december 2026**. Dit is de korte werkwijze bij de configuratie in deze repository. Uitgebreide gegevens-, geheimen- en herstelprocedures staan in [OPERATIONS.md](OPERATIONS.md).

## Omgeving en build

| Onderdeel | Bestaande naam en instelling |
| --- | --- |
| Pages | `pedicure-busscher`; website `https://joannebusscherpedicure.nl` |
| Productie-D1 | `joanne-praktijk-production`, ID `2f255fc5-b6d1-444f-be1c-82189a116a1f` |
| Preview-D1 | `joanne-praktijk-preview`, ID `ff33c6da-6f72-4ef4-8d10-b0dce956be3f` |
| Mail | Private Worker `joanne-praktijk-mail`, servicebinding `MAILER` |
| Herinneringen | Private Worker `joanne-praktijk-herinneringen`, cron `*/15 * * * *` |
| `www`-verwijzing | Worker `joanne-praktijk-domein`, route `www.joannebusscherpedicure.nl/*` |

De automatische Pages-buildinstellingen zijn via Cloudflare bevestigd: **Node.js 24**, **`npm run build`**, uitvoermap **`dist`**. De database-ID's en bestaande geheimvariabelen zijn daarbij behouden. GitHub Actions voert daarnaast `npm ci`, de build en tests uit; deze workflow bevat geen eigen publicatiestap. Controleer bij iedere release welke commit Pages daadwerkelijk publiceert.

`wrangler.jsonc` koppelt `DB` per omgeving aan de eigen D1. Preview gebruikt geen productiedatabase, productiescheduler of mailbinding. Controleer na publicatie zowel `/api/health` (`version`, `environment`) als de effectieve Cloudflare-binding; een branchnaam bewijst database-isolatie niet.

## Mail en achtergrondtaken

`joanne-praktijk-mail` is al privé gepubliceerd: geen publieke route, geen `workers.dev`-adres en geen preview-URL. De bron van deze release bevat `MAILER` voor productie, maar houdt **`MAILER_READY=false`**. Controleer de binding na Pages-publicatie. Deze voorbereiding bewijst geen werkende mail.

Zet de vlag pas op `true` nadat het Email Sending-domein, de vereiste DNS-records én het Workers Paid-plan zijn bevestigd. Voor de nog geblokkeerde controle via de huidige Remote-sessie ontbreekt `email_sending:write`; Email Routing-rechten zijn niet nodig. Controleer vóór vrijgave de wachtende berichten. Test daarna met een afgesproken ontvanger ook de daadwerkelijke ontvangst, antwoordbestemming en factuur-PDF. Provideracceptatie betekent niet dat de inbox het bericht heeft ontvangen. Houd de vrijgavevlag in bron en Cloudflare gelijk.

De scheduler heeft evenmin een publieke route, `workers.dev`-adres of preview-URL. Hij roept ieder kwartier de productie-API aan met `CRON_SECRET`; die waarde moet overeenkomen met productie-Pages. Een werkende cron activeert mail niet zolang de vrijgave ontbreekt. Controleer schedulerlogs en **Berichten** afzonderlijk.

## Publiceren

Werk met een gecontroleerde commit en Node 24. Onderstaande opdrachten zijn een procedure, geen verslag van een uitgevoerde publicatie.

```sh
npm ci
npm run build
npm test
```

Voor een handmatige preview en, na controle, productie:

```sh
npx wrangler pages deploy dist --project-name pedicure-busscher --branch feature/cloudflare-afronding
npx wrangler pages deploy dist --project-name pedicure-busscher --branch main
```

Controleer vooraf dat `main` de productiebranch is. Gebruik de volledige `dist`, inclusief `_worker.js`. De aparte Workers worden alleen bij relevante wijzigingen opnieuw gepubliceerd:

```sh
npx wrangler deploy --config wrangler.mail.jsonc
npx wrangler deploy --config wrangler.scheduler.jsonc
npx wrangler deploy --config wrangler.redirect.jsonc
```

Leg per onderdeel commit, deployment-/versie-ID en controle-uitkomsten vast. Controleer `www` → hoofddomein (308, pad en query behouden). Pages en de API configureren **HSTS voor 30 dagen** (`max-age=2592000`), zonder `includeSubDomains` of preload; controleer de live responseheaders na publicatie.

## Terugzetten

Bekijk eerst de Pages-deployments:

```sh
npx wrangler pages deployment list --project-name pedicure-busscher
```

Pages terugzetten gebeurt in **Cloudflare → Workers & Pages → pedicure-busscher → Deployments → eerdere geslaagde productiedeployment → Rollback to this deployment**. De gebruikte Wrangler-versie heeft hiervoor geen Pages-rollbackcommando. Controleer vooraf of die versie met het huidige databaseschema en de juiste binding werkt.

Een aparte Worker heeft een eigen versie en rollback. Voorbeeld voor de mail-Worker; kies voor de scheduler of domeinverwijzing het bijbehorende configuratiebestand:

```sh
npx wrangler versions list --config wrangler.mail.jsonc
npx wrangler rollback GEKOZEN_WORKER_VERSION --config wrangler.mail.jsonc
```

Gebruik de gecontroleerde versie-ID, geen gegokte waarde. Een applicatierollback zet D1-gegevens niet terug. Voor databaseherstel: eerst een volledige back-up, een afzonderlijke herstelproef en de procedure in [OPERATIONS.md](OPERATIONS.md). Controleer na terugzetten ook bindings, mailvrijgave en croninstellingen.

## Geheimen en resterende controles

Bewaar wachtwoorden, OAuth-/API-tokens, `CRON_SECRET` en activeringskoppelingen uitsluitend in de daarvoor bedoelde beveiligde opslag. Voer secrets interactief in via Cloudflare of `wrangler secret put`; zet waarden niet in shellargumenten, broncode, documentatie, screenshots of logs. Bewaar database-exports versleuteld buiten de repository. Neem bestaande secrets niet over in voorbeeldbestanden.

Deze configuratie bewijst geen volledige browsercontrole met het eigenaaraccount. De eigenaar bevestigt zelf het echte rooster, overgenomen afspraken en de fiscale gegevens voordat de betreffende functies worden vrijgegeven. Mailvrijgave en werkelijke ontvangst blijven afzonderlijke controles. Vink deze stappen niet op basis van een geslaagde build aan.
