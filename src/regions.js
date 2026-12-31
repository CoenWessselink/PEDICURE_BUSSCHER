// One practice in Borne. Each origin has its own travel options and visit advice.
// Reference routes checked on 2026-12-31. Leave times and disruptions to the planner.
// https://www.borne.nl/fiets-f35 and https://www.borne.nl/bereikbaarheid-en-parkeren
// https://www.rrreis.nl/media/ee5lmmc5/rs23_ic23_zwolle-enschede-2027.pdf
// https://blauwnet.nl/over-blauwnet/ and https://ovatlas.nl/lijn/rrreis/51-enschede/
// https://www.fietsnetwerk.nl/fietsroutes/fietsroute-van-delden-naar-borne/
// https://www.rrreis.nl/buurtbusverenigingen/buurtbus-weerselo-eo/
export const REGIONAL_GUIDES = {
  '/pedicure-nabij-hengelo': {
    city: 'Hengelo, Overijssel',
    linkLabel: 'Uw bezoek vanuit Hengelo',
    summary: 'Met de fiets over de F35 of met de bus vanaf Westermaat. Bekijk ook hoe u een vervolgafspraak plant.',
    meta: [
      'Pedicure nabij Hengelo (Ov.) | Joanne Busscher in Borne',
      'Vanuit Hengelo naar de pedicure in Borne? Bekijk de F35 en routes per auto en ov. Bekijk de tarieven voor uw eerste bezoek of vervolgafspraak.',
      'Een pedicure dicht bij Hengelo',
      'Fietst u vanuit Hengelo naar Borne of komt u na uw werk op Westermaat? Joanne ontvangt u op afspraak aan de Veldovenweg 17 voor de verzorging van uw voeten en nagels.',
    ],
    sections: [
      {
        title: 'Op de fiets via de F35 of met de bus vanaf Westermaat',
        paragraphs: [
          'De F35 verbindt Hengelo met Borne. Vul bij de fietsroute uw eigen straat in om te zien waar u de F35 op kunt en waar u afslaat naar de praktijk.',
          'Vertrekt u vanaf Westermaat? Bus 51 rijdt onder meer langs de halte Westermaat/IKEA richting Borne en Almelo. Vergelijk die route met de trein vanaf station Hengelo. Kies als eindpunt het praktijkadres, zodat u ook het laatste stuk te voet ziet.',
        ],
        route: true,
        extra: ['Westermaat/IKEA, Hengelo, Overijssel', 'transit', 'Met het ov vanaf Westermaat'],
      },
      {
        title: 'Een vervolgbezoek tussen twee afspraken',
        paragraphs: [
          'Bent u al bij Joanne geweest en wilt u dezelfde voetverzorging? Kies een vervolgbehandeling. U kunt bij uw bezoek bespreken wanneer u weer wilt komen. Een vaste tussenpoos is niet nodig.',
          'Vertrekt u vanaf uw werk en gaat u na afloop naar huis? Bereken die twee ritten dan apart. De tijdhulp hieronder rekent met twee even lange ritten.',
        ],
        links: [['/afspraak?bezoek=vervolg', 'Plan uw vervolgbezoek'], ['/voetverzorging-borne', 'Voetverzorging bij Joanne']],
      },
      {
        title: 'Voor het eerst bij Joanne',
        paragraphs: ['Kies de afspraak met intake, ook als u eerder naar een pedicure in Hengelo ging. Vertel welke verzorging u gewend bent en wat u graag anders zou willen. Zo kan Joanne daar tijdens de behandeling rekening mee houden.'],
        links: [['/eerste-afspraak', 'Wat gebeurt er bij de intake?'], ['/tarieven', 'Prijs en behandeltijd']],
      },
    ],
    faq: [
      ['Kan ik alleen mijn teennagels laten verzorgen?', 'Bel Joanne voordat u vertrekt. Dan kunt u bespreken of een deelbehandeling voldoende is en hoeveel tijd daarvoor nodig is.'],
      ['Ik vertrek uit Hengelo Oost. Hoe kies ik mijn route?', 'Vervang Hengelo in de ov-planner door station Hengelo Oost. Kijk of u op station Hengelo moet overstappen en hoeveel tijd u heeft om van perron te wisselen.'],
    ],
  },
  '/pedicure-nabij-almelo': {
    city: 'Almelo',
    linkLabel: 'Uw bezoek vanuit Almelo',
    summary: 'Kies uw vertrekstation in Almelo en bekijk welke behandeling u boekt als u voor het eerst komt.',
    meta: [
      'Pedicure nabij Almelo | Eerste afspraak in Borne',
      'Vergelijk de prijs en duur van een pedicure met intake en een vervolgbezoek in Borne. Plan uw reis vanuit Almelo of vanaf station Almelo de Riet.',
      'Vanuit Almelo naar de pedicure in Borne',
      'Wilt u vanuit Almelo naar de pedicure in Borne? Bij een eerste afspraak maakt u kennis met Joanne en laat u in hetzelfde bezoek uw voeten verzorgen. U vindt de praktijk aan de Veldovenweg 17.',
    ],
    sections: [
      {
        title: 'Vanaf Almelo of Almelo de Riet',
        paragraphs: [
          'De stoptrein richting Enschede stopt in Borne. Woont u in de buurt van De Riet? U kunt ook daar instappen. Open hieronder de route vanuit Almelo of vanaf De Riet en kijk hoe laat u bij de praktijk aankomt, inclusief de wandeling vanaf station Borne.',
          'Met de bus kunt u vanuit Almelo lijn 51 richting Hengelo bekijken. Die rijdt via Zenderen door Borne. Vul in de planner uw eigen vertrekadres in om de haltes en de looptijd te vergelijken met de trein.',
        ],
        route: true,
        extra: ['Station Almelo de Riet', 'transit', 'Vanaf Almelo de Riet'],
      },
      {
        title: 'Wat kost een eerste pedicure met intake?',
        paragraphs: [
          'De prijs voor uw eerste bezoek is inclusief kennismaking en behandeling. U hoeft daarvoor geen twee afspraken te maken. Wilt u bijvoorbeeld uw nagels laten knippen en aandacht voor eelt op uw hielen? Vertel dat bij het begin van de afspraak.',
          'Wilt u alleen één nagel laten verzorgen? Neem eerst contact op om te bespreken of een deelbehandeling past. Zo weet u voor uw reis welke kosten en behandeltijd u kunt verwachten.',
        ],
        links: [['/tarieven', 'Vergelijk de tarieven'], ['/contact', 'Bespreek een deelbehandeling']],
      },
      {
        title: 'Wanneer kunt u de terugreis plannen?',
        paragraphs: ['Kijk bij uw gekozen behandeling hoeveel tijd er voor u is gereserveerd. Tel daar de wandeling naar het station bij op en controleer de terugrit richting Almelo. Heeft u alleen een voorkeursdag doorgegeven? Wacht dan tot Joanne uw tijdstip heeft bevestigd.'],
        links: [['/eerste-afspraak', 'Zo verloopt uw eerste bezoek'], ['/afspraak?bezoek=eerste', 'Plan uw eerste afspraak']],
      },
    ],
    faq: [
      ['Moet ik voor de intake nog eens terugkomen?', 'U spreekt uw wensen bij de start van het eerste bezoek door. De voetverzorging hoort bij diezelfde afspraak.'],
      ['Kan ik op de heenweg een ander station kiezen dan op de terugweg?', 'Ja. Gebruik voor de heenreis het station dat het dichtst bij uw vertrekpunt ligt. Controleer voor de terugweg apart of uw trein bij Almelo de Riet of Almelo stopt.'],
    ],
  },
  '/pedicure-nabij-delden': {
    city: 'Delden, Overijssel',
    linkLabel: 'Uw bezoek vanuit Delden',
    summary: 'Plan een fietsrit vanuit Delden en lees wanneer u vooraf over een deelbehandeling overlegt.',
    meta: [
      'Pedicure nabij Delden | Voetverzorging in Borne',
      'Vanuit Delden naar Joanne Busscher Pedicure in Borne. Bekijk de fietsroute, prijs en duur. Lees wanneer u een deelbehandeling kunt afspreken.',
      'Vanuit Delden naar de pedicure in Borne',
      'Wilt u vanuit Delden naar Borne voor voetverzorging of alleen uw nagels laten knippen? Bekijk wat u vooraf met Joanne kunt afspreken en plan de rit naar de Veldovenweg 17.',
    ],
    sections: [
      {
        title: 'Rechtstreeks fietsen of via Twickel?',
        paragraphs: [
          'Tussen Delden en Borne kunt u een fietstocht langs landgoed Twickel maken. Wilt u rechtstreeks naar de praktijk? Gebruik dan de fietsroute naar de Veldovenweg. Zo ziet u voor de heenrit de afstand tot de deur.',
          'Komt u met de fiets vanaf station Delden? Kies dan ‘Fietsen vanaf station Delden’. Vertrekt u uit Ambt Delden, vul dan uw eigen straat en huisnummer als vertrekpunt in.',
        ],
        route: true,
        extra: ['Station Delden, Overijssel', 'bicycling', 'Fietsen vanaf station Delden'],
      },
      {
        title: 'Nagels knippen of ook eelt verzorgen?',
        paragraphs: [
          'Als u alleen hulp wilt bij het knippen van uw teennagels, kunt u vooraf een deelbehandeling bespreken. Geef aan wat u graag wilt laten doen en of u al eens bij Joanne bent geweest. Vraag meteen naar de tijd en de prijs voor uw bezoek.',
          'Wilt u naast uw nagels ook uw voeten laten verzorgen? Kies bij uw eerste bezoek de pedicure met intake. Vertel bijvoorbeeld waar u last heeft van een ruw plekje of wat u zelf lastig vindt aan de verzorging thuis.',
        ],
        links: [['/contact', 'Overleg met Joanne'], ['/behandelingen', 'Vergelijk de behandelingen']],
      },
      {
        title: 'Hoe lang bent u van huis?',
        paragraphs: ['Kies de behandeling die bij uw bezoek past en vul de minuten van één rit in. Neemt u op de terugweg de toeristische route via Twickel, tel de extra fietstijd dan apart bij het totaal op.'],
        links: [['/tarieven', 'Bekijk de behandeltijd en prijs'], ['/afspraak?bezoek=eerste', 'Plan een intake met behandeling']],
      },
    ],
    faq: [
      ['Kan ik een deelbehandeling meteen online boeken?', 'Een deelbehandeling gaat in overleg. Bel of mail Joanne om af te spreken wat u wilt laten doen. U kunt dan ook meteen een moment afstemmen.'],
      ['Ik ben al bij een pedicure in Delden geweest. Kies ik een vervolgbehandeling?', 'Als u voor het eerst bij Joanne komt, kiest u de intake met behandeling. Voor een volgende gewone afspraak bij Joanne kiest u de vervolgbehandeling.'],
    ],
  },
  '/pedicure-nabij-oldenzaal': {
    city: 'Oldenzaal',
    linkLabel: 'Uw bezoek vanuit Oldenzaal',
    summary: 'Bekijk de overstap in Hengelo, de route met de auto en wat u vooraf met Joanne kunt afstemmen.',
    meta: [
      'Pedicure vanuit Oldenzaal | Joanne Busscher in Borne',
      'Een pedicureafspraak in Borne vanuit Oldenzaal? Plan uw route per auto of trein via Hengelo. Bekijk de tarieven en bespreek uw wensen met Joanne.',
      'Vanuit Oldenzaal naar de pedicure in Borne',
      'Bij Joanne Busscher aan de Veldovenweg 17 in Borne kunt u op afspraak terecht voor reguliere voetverzorging. Komt u uit Oldenzaal? Vergelijk de autorit met de treinreis via Hengelo.',
    ],
    sections: [
      {
        title: 'Met de trein via Hengelo of met de auto over de A1',
        paragraphs: [
          'Vanaf station Oldenzaal reist u met de trein naar Hengelo. Stap daar over op een trein die in Borne stopt. Stel uw gewenste aankomsttijd in bij de praktijk. Dan ziet u hoeveel tijd u heeft voor de overstap en de wandeling na de treinrit.',
          'Komt u over de A1? Kijk in de routeplanner of afrit 30 (Hengelo/Borne) handig is voor uw rit. Rijdt iemand met u mee, geef dan het volledige adres door voor het ophalen na de behandeling.',
        ],
        route: true,
        extra: ['Station Oldenzaal', 'transit', 'Vanaf station Oldenzaal'],
      },
      {
        title: 'Wat wilt u tijdens één bezoek laten doen?',
        paragraphs: [
          'Misschien wilt u uw teennagels laten verzorgen en tegelijk bespreken hoe u uw hielen thuis verzorgt. Schrijf uw vragen op en neem ze mee naar de intake. U maakt kennis met Joanne en de behandeling vindt tijdens dezelfde afspraak plaats.',
          'Gaat het om één onderdeel of twijfelt u of Joanne de gewenste verzorging biedt? Bel dan eerst. U kunt direct bespreken welke afspraak past en wat die kost voordat u vanuit Oldenzaal vertrekt.',
        ],
        links: [['/contact', 'Stel uw vraag aan Joanne'], ['/tarieven', 'Bekijk prijzen en duur']],
      },
      {
        title: 'Samen de ophaaltijd bepalen',
        paragraphs: ['Tel de gereserveerde behandeltijd bij de begintijd in uw bevestiging op. Dat geeft een indicatie voor degene die u ophaalt. De berekening hieronder telt ook uw beide ritten mee zodat u weet hoe lang u van huis bent.'],
        links: [['/afspraak?bezoek=eerste', 'Plan uw eerste bezoek'], ['/eerste-afspraak', 'Zo bereidt u zich voor']],
      },
    ],
    faq: [
      ['Welk adres geef ik door aan mijn chauffeur?', 'Gebruik Veldovenweg 17, 7621 GR Borne voor het brengen en ophalen. U kunt de praktijkgegevens via de contactpagina op uw telefoon bewaren.'],
      ['Wat doe ik als ik de aansluiting in Hengelo mis?', 'Bekijk de volgende verbinding en bel Joanne zodra u verwacht dat u later komt. Dan bespreekt u samen wat nog mogelijk is.'],
    ],
  },
  '/pedicure-nabij-enschede': {
    city: 'Enschede',
    linkLabel: 'Uw bezoek vanuit Enschede',
    summary: 'Reis vanaf Enschede of Kennispark en bereken hoeveel tijd u nodig heeft voor de reis en de behandeling.',
    meta: [
      'Pedicure vanuit Enschede | Afspraak in Borne',
      'Vanaf Enschede of Kennispark naar de pedicure in Borne. Bekijk de stoptrein, de fietsroute via Hengelo en de prijs en duur van uw behandeling.',
      'Vanuit Enschede naar de pedicure in Borne',
      'Werkt u bij Kennispark of reist u vanuit het centrum van Enschede? De stoptrein brengt u rechtstreeks naar station Borne. Joanne ontvangt u aan de Veldovenweg 17 voor een pedicure op afspraak.',
    ],
    sections: [
      {
        title: 'Instappen in Enschede of op Kennispark',
        paragraphs: [
          'De stoptrein RS23 richting Zwolle stopt zowel op Enschede Kennispark als in Borne. Controleer bij het kiezen van uw trein of Borne in de lijst met haltes staat. De intercity op hetzelfde traject rijdt Borne voorbij.',
          'Gaat u liever op de fiets? De F35 loopt van Enschede via Hengelo naar Borne. Kies de fietsroute vanaf uw werk of huis en bekijk ook de laatste straten naar de Veldovenweg.',
        ],
        route: true,
        extra: ['Station Enschede Kennispark', 'transit', 'Vanaf Enschede Kennispark'],
      },
      {
        title: 'Past een behandeling voor of na uw werk?',
        paragraphs: [
          'Bekijk eerst de duur van de afspraak. Komt u voor het eerst, dan is er tijd gereserveerd om uw wensen te bespreken en uw voeten te verzorgen. Voor een volgende pedicure bij Joanne kunt u de vervolgbehandeling kiezen.',
          'Heeft u na afloop een vast tijdstip waarop u terug moet zijn in Enschede? Plan dan eerst de terugreis vanaf het praktijkadres. Vergelijk de vertrektijd met het einde van uw behandeling voordat u een moment kiest.',
        ],
        links: [['/tarieven', 'Prijs en duur per behandeling'], ['/afspraak', 'Bekijk de beschikbare momenten']],
      },
      {
        title: 'Geen geschikt moment gevonden?',
        paragraphs: ['Wilt u vooral een ochtend waarop u vanaf Kennispark kunt vertrekken? Geef bij een aanvraag aan op welke dagen u kunt en hoe laat u weer terug moet zijn. Bij een aanvraag of inschrijving op de wachtlijst spreekt u het definitieve moment nog met Joanne af.'],
        links: [['/contact', 'Bespreek een geschikt tijdstip'], ['/eerste-afspraak', 'Lees over uw eerste afspraak']],
      },
    ],
    faq: [
      ['Moet ik vanaf Kennispark eerst terug naar station Enschede?', 'U kunt op Enschede Kennispark instappen in de stoptrein richting Borne. Controleer de reisplanner voor uw afspraakdag.'],
      ['Is de wandeling vanaf het station meegerekend?', 'De tijdhulp rekent met wat u zelf invult. Neem de totale tijd van vertrek tot aankomst aan de Veldovenweg, inclusief het lopen naar en vanaf de trein.'],
    ],
  },
  '/pedicure-nabij-wierden': {
    city: 'Wierden',
    linkLabel: 'Uw bezoek vanuit Wierden',
    summary: 'Reis via Almelo en bekijk hoe u een eerste bezoek of een terugkerende afspraak in Borne inplant.',
    meta: [
      'Pedicure vanuit Wierden | Voetverzorging in Borne',
      'Plan uw pedicure in Borne vanuit Wierden. Bekijk de trein via Almelo, de route met de auto en het verschil tussen een eerste bezoek en een vervolgbehandeling.',
      'Vanuit Wierden naar de pedicure in Borne',
      'Wilt u regelmatig uw voeten en nagels laten verzorgen bij Joanne Busscher? Vanuit Wierden kunt u via Almelo naar Borne reizen. De praktijk is gevestigd aan de Veldovenweg 17.',
    ],
    sections: [
      {
        title: 'Met de stoptrein via Almelo',
        paragraphs: [
          'Vanaf station Wierden rijdt de stoptrein RS23 richting Enschede via Almelo en Almelo de Riet naar Borne. In deze trein kunt u in Almelo blijven zitten. Controleer voor uw vertrek altijd of uw rit in Borne stopt.',
          'Combineert u de afspraak met een bezoek aan Almelo? Kies dan voor het tweede deel van uw reis een vertrekpunt in Almelo. Komt u met de auto over de A35, bekijk dan de route via afrit 29 (Borne-West).',
        ],
        route: true,
        extra: ['Station Wierden', 'transit', 'Vanaf station Wierden'],
        links: [['/pedicure-nabij-almelo', 'Verder reizen vanuit Almelo']],
      },
      {
        title: 'Voor het eerst of opnieuw naar Joanne?',
        paragraphs: [
          'Wilt u bijvoorbeeld uw nagels laten knippen en bespreken welke verzorging u tussendoor zelf kunt doen? Kies bij uw eerste bezoek een afspraak met intake. Bespreek tijdens de behandeling wat u zelf prettig vindt en waar u vaker hulp bij wilt.',
          'Een volgende afspraak hoeft niet steeds na hetzelfde aantal weken te zijn. Kijk samen met Joanne welk moment handig is, bijvoorbeeld op een dag dat u toch al in Almelo of Borne bent.',
        ],
        links: [['/voetverzorging-borne', 'Meer over voetverzorging'], ['/tarieven', 'Vergelijk beide tarieven']],
      },
      {
        title: 'Uw afspraak terugvinden of verplaatsen',
        paragraphs: ['Bewaar uw afspraakbevestiging. Daarmee vindt u het afgesproken tijdstip en de persoonlijke link terug. Wilt u een andere dag kiezen? Bekijk via die link of u zelf nog kunt wijzigen of neem contact op met Joanne.'],
        links: [['/afspraak?bezoek=eerste', 'Eerste afspraak plannen'], ['/afspraak?bezoek=vervolg', 'Vervolgbehandeling kiezen']],
      },
    ],
    faq: [
      ['Ik kom uit Wierden en heb één vraag over nagelverzorging. Moet ik direct boeken?', 'U kunt eerst bellen of mailen. Geef aan wat u wilt laten verzorgen. Bij een gerichte vraag kan Joanne met u overleggen of een deelbehandeling geschikt is.'],
      ['Kan ik voor de terugreis uitgaan van dezelfde reistijd?', 'Bij een treinreis kan de wachttijd terug anders zijn. Controleer daarom de terugrit naar Wierden apart, met het eindtijdstip van uw afspraak als uitgangspunt.'],
    ],
  },
};

export const VILLAGE_ROUTES = [
  {
    heading: 'Vanuit Zenderen met lijn 51',
    text: 'Vanaf de haltes Mastboersweg, Reefsweg en Hertmerweg kunt u met bus 51 richting Hengelo naar Borne reizen. Plan de reis tot de praktijk om de handigste uitstaphalte te vinden.',
    places: ['Zenderen'],
    mode: 'transit',
  },
  {
    heading: 'Buurtbus vanuit Weerselo, Saasveld en Hertme',
    text: 'Buurtbus 592 rijdt via Saasveld en Hertme naar station Borne. Kijk voor het boeken hoe laat u weer terug kunt en tel de wandeling vanaf de Veldovenweg mee.',
    places: ['Weerselo', 'Saasveld', 'Hertme'],
    mode: 'transit',
  },
  {
    heading: 'Fietsen vanuit Bornerbroek of Deurningen',
    text: 'Kies uw vertrekplaats en vervang die in de fietsplanner door uw eigen adres. Als u uit het buitengebied komt, kan de route vanaf uw huis flink verschillen van die vanuit de dorpskern.',
    places: ['Bornerbroek', 'Deurningen'],
    mode: 'bicycling',
  },
];
