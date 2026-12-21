const pages = [
  [
    "/behandelingen",
    "Welke behandeling past bij uw bezoek?",
    "Wilt u uw nagels laten knippen en ook eelt laten verzorgen? Bespreek beide wensen bij de intake. Bij een vervolgbezoek kunt u aangeven wat de vorige keer goed beviel en waar u nu extra aandacht voor wilt.",
    "Ik wil alleen mijn nagels laten verzorgen. Wat kies ik?",
    "Vraag vooraf of een deelbehandeling past. Vermeld kort wat u wilt laten doen en of u al eerder bent geweest."
  ],
  [
    "/tarieven",
    "Tijd reserveren voor uw bezoek",
    "Vergelijk de prijs en duur bij de behandeling die bij u past. Houd voor uw eerste bezoek rekening met de intake en plan ook tijd voor de reis naar Borne.",
    "Waarom staat er soms ‘in overleg’?",
    "Bij een gerichte vraag bespreekt u eerst met Joanne welke verzorging en hoeveel tijd nodig zijn. Vraag daarbij naar het tarief voordat u boekt."
  ],
  [
    "/contact",
    "Een vraag over een afspraak in Borne",
    "Vermeld of u voor het eerst komt en op welke dagen u beschikbaar bent. Wilt u een bestaande afspraak bespreken, houd dan de datum en begintijd bij de hand.",
    "Hoe vraag ik naar een deelbehandeling?",
    "Bijvoorbeeld ‘Ik ben al eerder geweest en wil deze keer alleen mijn nagels laten verzorgen. Welke afspraak past en wat kost die?’"
  ],
  [
    "/voetverzorging-borne",
    "Bereid uw eerste bezoek voor",
    "Bedenk waar u bij de dagelijkse verzorging van uw voeten moeite mee heeft. Als het knippen van uw nagels lastig is, kunt u dit bij de intake bespreken.",
    "Kan ik ook zonder specifieke klacht komen?",
    "Ja, u kunt een afspraak maken voor reguliere voetverzorging. Kies bij een eerste bezoek de afspraak met intake."
  ],
  [
    "/",
    "Een afspraak bij Joanne in Borne",
    "Komt u voor het eerst voor voetverzorging? Kies een behandeling met intake. Bent u al eerder bij Joanne geweest en wilt u dezelfde verzorging? Bekijk dan de vervolgbehandeling bij de tarieven.",
    "Waar vindt de behandeling plaats?",
    "U bent welkom op afspraak aan de Veldovenweg 17 in Borne. Op de contactpagina vindt u de route."
  ]
]
export function choice(path){
 const item=pages.find(row=>row[0]===path)
 if(!item)return ''
 const [,heading,copy,question,answer]=item
 return '<section class="jp-section jb-shell" style="padding-block:1.5rem"><h2>'+heading+'</h2><p>'+copy+'</p><details><summary>'+question+'</summary><p>'+answer+'</p></details><p>'+[['/behandelingen','Behandelingen'],['/voetverzorging-borne','Voetverzorging in Borne'],['/tarieven','Prijzen en duur'],['/contact','Contact en route'],['/afspraak','Afspraak maken']].filter(([url])=>url!==path).map(([url,t])=>'<a href="'+url+'/">'+t+'</a>').join(' · ')+'</p></section>'
}
