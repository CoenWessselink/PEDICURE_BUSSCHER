# Lokale vindbaarheid: Borne en omgeving

De website richt zich op pedicure in Borne. De praktijk heeft één publiek adres:
Veldovenweg 17, 7621 GR Borne. De pagina `/pedicure-borne-omgeving/` helpt ook
bezoekers uit Almelo, Hengelo, Hertme, Zenderen en Delden hun bezoek aan Borne voor te
bereiden. De regionale pagina richt zich tevens op Twente. De gidsen `/pedicure-nabij-almelo/` en `/pedicure-nabij-hengelo/` beschrijven verschillende reis- en afspraakvragen, met actuele routeplannerkoppelingen naar dezelfde praktijk in Borne. Dit zijn geen afzonderlijke vestigingen of bevestigde aan-huisdiensten.

De positionering is uitsluitend reguliere pedicure en persoonlijke voetverzorging. De gids `/voetverzorging-borne/` helpt bezoekers die een verzorgingsmoment zoeken en verwijst naar de echte behandelingen, actuele tarieven en afspraakroute. Geen medische specialismen, behandelclaims of fictieve vestigingen.

## Inhoud en technische afspraken

- `src/seo.js` is de gezamenlijke bron voor titels, omschrijvingen, hoofdkoppen,
  introducties, lokale teksten, canonieke URL's en gestructureerde gegevens.
- De statische HTML en navigatie in React gebruiken dezelfde metadata. Bij
  navigatie veranderen ook OpenGraph, Twitter en de JSON-LD mee.
- Publieke pagina-URL's eindigen op `/`, net als de uiteindelijke Cloudflare
  document-URL's. De sitemap en interne links volgen dezelfde vorm.
- `/beheer/` en `/mijn-afspraak/` blijven `noindex,nofollow`, zonder JSON-LD en
  buiten de sitemap. Authenticatie beschermt de administratie.
- Een echte `404.html` voorkomt dat onbekende adressen de homepage met HTTP 200
  terugkrijgen. De beheeromgeving gebruikt queryparameters voor zijn tabbladen;
  daarvoor is geen algemene SPA-fallback nodig.
- Alleen `/api/public/config` wordt als publieke renderbron toegestaan in
  `robots.txt`. Deze JSON-respons blijft zelf `noindex`; overige API-routes zijn
  uitgesloten van crawling en privégegevens vereisen een geldige sessie.
- Prijzen en boekbare tijden komen uit de live administratie. De build neemt
  geen momentopname van prijzen, behandelduur of openingstijden over.
- De oorspronkelijke publieke root-ankers `#home`, `#behandelingen`, `#tarieven`,
  `#contact` en `#over` worden in de browser naar de bijbehorende pagina gebracht.
  De privéfragmenten voor beheer en afspraakbeheer worden daarbij niet geraakt.

Verander adres/contactgegevens zowel in de openbare bron als in de
praktijkinstellingen wanneer de praktijk verhuist of andere contactgegevens
krijgt. Voeg openingstijden, opleidingen, medische specialismen, reviews of
praktische toegankelijkheidsinformatie alleen toe na feitelijke bevestiging.

## Controle vóór publicatie

```sh
npm run build
npm test
node scripts/check-seo.mjs https://PREVIEW.pedicure-busscher.pages.dev COMMIT_SHA preview
node scripts/check-seo.mjs https://joannebusscherpedicure.nl COMMIT_SHA production
```

Het release-script controleert uitsluitend leesbare gegevens en maakt geen
klant, afspraak, account of bericht aan. Controleer daarnaast de zichtbare pagina's
op mobiel en desktop wanneer de browser beschikbaar is.

## Buiten de website

Een Google Bedrijfsprofiel en Google Search Console hebben eigen eigenaarstoegang.
De websitewijziging verifieert geen profiel, dient geen property in en garandeert
geen indexering of rangpositie. Een eventuele profielcontrole moet uitgaan van
de echte praktijknaam, het adres, contactgegevens en bevestigde openingstijden.

Primaire referenties:

- https://developers.google.com/search/docs/essentials
- https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics
- https://developers.google.com/search/docs/appearance/structured-data/local-business
- https://support.google.com/business/answer/7091?hl=nl
- https://developers.cloudflare.com/pages/configuration/serving-pages/
