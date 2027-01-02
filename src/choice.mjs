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
    "Neem de behandeltijd als uitgangspunt als u uw bezoek plant. Reken uw reistijd naar de praktijk in Borne apart mee.",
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
    "Het adres bij de hand",
    "Sla mijn contactgegevens op in uw telefoon. Zo heeft u het adres van de praktijk en mijn telefoonnummer bij de hand als u onderweg bent.",
    "Wat vul ik in op mijn navigatie?",
    "Gebruik Veldovenweg 17, 7621 GR Borne. Op de contactpagina kunt u de route openen en uw eigen vertrekadres invullen."
  ]
]
// These fragments are rendered by both the static build and the visitor app.
// No client input, appointment data or hard-coded prices in this module.
const visit = {
 '/': '<p><a download href="/joanne-busscher-pedicure.vcf">Bewaar de praktijkgegevens (.vcf)</a></p>',
 '/tarieven': `<h3>Welke prijs hoort bij uw afspraak?</h3>
 <dl style="margin:0;display:grid;gap:.45rem">
 <dt><strong>Eerste bezoek</strong></dt><dd style="margin:0">Kijk naar het tarief mét intake. De tijd voor kennismaking hoort bij deze afspraak.</dd>
 <dt><strong>Opnieuw naar Joanne</strong></dt><dd style="margin:0">Wilt u dezelfde verzorging als bij uw vorige bezoek? Vergelijk de duur en prijs van de vervolgbehandeling.</dd>
 <dt><strong>Eén onderdeel</strong></dt><dd style="margin:0">Vraag bij een deelbehandeling eerst wat er binnen de afgesproken tijd en prijs valt.</dd></dl>`,
 '/contact': `<h3>De route op uw telefoon</h3>
 <p>Gebruik Veldovenweg 17, 7621 GR Borne als bestemming. Bewaar het praktijknummer bij uw contacten, zodat u onderweg kunt bellen als u de ingang niet kunt vinden.</p>
 <p><a download href="/joanne-busscher-pedicure.vcf">Bewaar de praktijkgegevens (.vcf)</a></p>`,
 '/eerste-afspraak': `<h2>Wat kost een eerste bezoek?</h2>
 <p>Bekijk de <a href="/tarieven/">prijs en duur van een pedicure met intake</a>. Houd daarnaast tijd vrij voor de reis. Op de <a href="/contact/">contactpagina</a> vindt u de route en kunt u het telefoonnummer van de praktijk opslaan.</p>`
}
const destinations = {
 '/': [['/tarieven/','Tarieven per behandeling'],['/contact/','Route en contact in Borne']],
 '/behandelingen': [['/tarieven/','Prijzen en duur vergelijken'],['/contact/','Overleg over een deelbehandeling']],
 '/tarieven': [['/eerste-afspraak/','Wat gebeurt er bij de intake?'],['/contact/','Vraag Joanne naar de kosten']],
 '/contact': [['/tarieven/','Prijzen en behandeltijd'],['/afspraak/','Een afspraak maken']],
 '/voetverzorging-borne': [['/behandelingen/','Kies een behandeling'],['/tarieven/','Bekijk de tarieven'],['/contact/','Route naar de praktijk']]
}
export function choice(path){
 const item=pages.find(row=>row[0]===path)
 if(!item&&!visit[path]) return ''
 let body=visit[path]||''
 if(item){
   const [,heading,copy,question,answer]=item
   const links=destinations[path].map(([href,text])=>'<a style="color:#77334a;text-decoration:underline;padding:.45rem 0" href="'+href+'">'+text+'</a>').join('')
   body='<h2>'+heading+'</h2><p>'+copy+'</p>'+body+
     '<details style="margin-top:1rem"><summary style="cursor:pointer;padding:.6rem 0"><strong>'+question+'</strong></summary><p>'+answer+'</p></details>'+
     '<nav aria-label="Uw bezoek voorbereiden" style="display:flex;flex-wrap:wrap;gap:.25rem 1.3rem">'+links+'</nav>'
 }
 return '<section class="jp-section jb-shell" style="padding-block:1.5rem"><div style="max-width:46rem;margin:auto;border-radius:20px;background:#fbf4f2;padding:clamp(16px,4vw,36px);line-height:1.65;overflow-wrap:anywhere">'+body+'</div></section>'
}
