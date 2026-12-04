import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
const money=c=>new Intl.NumberFormat('nl-NL',{style:'currency',currency:'EUR'}).format(Number(c||0)/100);
export async function invoicePDF(detail, env) {
 const {invoice,lines=[],payments=[]}=detail;
 const client=invoice.clientSnapshot||detail.client||{}, practice=invoice.practiceSnapshot||detail.practice||{};
 const pdf=await PDFDocument.create();
 pdf.setTitle(`${invoice.creditOf?'Creditnota':'Factuur'} ${invoice.number||'concept'} — ${practice.name||'Joanne Busscher'}`);
 pdf.setAuthor(practice.name||'Joanne Busscher Pedicure'); pdf.setCreator('Joanne Busscher Praktijkbeheer');
 const regular=await pdf.embedFont(StandardFonts.Helvetica), bold=await pdf.embedFont(StandardFonts.HelveticaBold);
 const ink=rgb(.16,.14,.15),accent=rgb(.57,.24,.34),muted=rgb(.40,.37,.38),pale=rgb(.97,.94,.94);
 let page,y;const pages=[];
 function safe(t){return [...String(t??'')].map(c=>{try{regular.encodeText(c);return c;}catch{return '?';}}).join('');}
 function text(t,x,yy,size=10,font=regular,color=ink){page.drawText(safe(t),{x,y:yy,size,font,color});}
 function wrap(t,width,size=10){let out=[],row='';for(const word of safe(t).split(/\s+/)){const trial=row?row+' '+word:word;if(regular.widthOfTextAtSize(trial,size)>width&&row){out.push(row);row=word;}else row=trial;}if(row)out.push(row);return out.length?out:[''];}
 function newPage(){page=pdf.addPage([595.28,841.89]);pages.push(page);y=790;}
 function need(n){if(y-n<75)newPage();}
 function paragraph(t,x=48,width=499,size=10){for(const row of wrap(t,width,size)){need(16);text(row,x,y,size);y-=15;}y-=5;}
 newPage();
 if(env?.ASSETS){try{const r=await env.ASSETS.fetch(new Request('https://assets.local/assets/logo-invoice.png'));if(r.ok){const image=await pdf.embedPng(await r.arrayBuffer());page.drawImage(image,{x:48,y:746,width:230,height:46});}}catch{}}
 text(invoice.creditOf?'CREDITNOTA':invoice.status==='draft'?'CONCEPTFACTUUR':'FACTUUR',355,776,20,bold,accent);
 text(invoice.number||'Nog niet definitief',355,755,11,bold);y=716;
 paragraph(practice.name||'Joanne Busscher Pedicure',48,280,12);
 for(const line of [practice.address,[practice.postalCode,practice.city].filter(Boolean).join(' '),practice.email,practice.phone])if(line)paragraph(line,48,270);
 const meta=[['Factuurdatum',invoice.issueDate||'Concept'],['Vervaldatum',invoice.dueDate||'—'],...(practice.kvk?[['KvK',practice.kvk]]:[]),...(practice.vatId?[['Btw-id',practice.vatId]]:[])];
 let my=701;for(const [k,v]of meta){text(k,355,my,9,regular,muted);text(v,436,my,9);my-=18;}
 y=Math.min(y,my)-22;text('AAN',48,y,9,bold,accent);y-=20;
 for(const line of [client.name,client.address,[client.postalCode,client.city].filter(Boolean).join(' '),client.email])if(line)paragraph(line,48,480,line===client.name?12:10);
 y-=18;need(70);page.drawRectangle({x:48,y:y-12,width:499,height:29,color:pale});text('Omschrijving',58,y,10,bold);text('Aantal',336,y,10,bold);text('Prijs',394,y,10,bold);text('Bedrag',486,y,10,bold);y-=34;
 for(const line of lines){const rows=wrap(line.description,263,10);need(Math.max(30,rows.length*15+10));const top=y;for(const row of rows){text(row,58,y);y-=15;}text(line.quantity,346,top);text(money(line.unitPriceCents),390,top);text(money(line.totalCents??Math.round(line.quantity*line.unitPriceCents)),476,top);y=Math.min(y,top-18)-12;page.drawLine({start:{x:48,y:y+4},end:{x:547,y:y+4},thickness:.5,color:pale});}
 y-=14;need(160);
 function total(label,value,strong=false){text(label,330,y,strong?12:10,strong?bold:regular);text(money(value),464,y,strong?12:10,strong?bold:regular);y-=23;}
 if(invoice.taxMode==='vat'){total('Subtotaal excl. btw',invoice.subtotalCents);total(`Btw ${invoice.vatRate}%`,invoice.taxCents);}
 total(invoice.creditOf?'Totaal credit':'Totaal',invoice.totalCents,true);
 if(invoice.paidCents)total(invoice.creditOf?'Terugbetaald':'Ontvangen',invoice.paidCents);
 total(invoice.creditOf?'Nog terug te betalen':'Openstaand',invoice.outstandingCents,true);
 y-=12;
 if(invoice.taxMode==='kor')paragraph('Vrijgesteld van btw wegens toepassing van de kleineondernemersregeling (KOR).');
 if(invoice.taxMode==='exempt')paragraph('Btw-vrijstelling van toepassing volgens de fiscale inrichting van de praktijk.');
 if(invoice.status==='draft')paragraph('Concept — deze factuur is nog niet definitief en heeft nog geen factuurnummer.');
 if(invoice.creditOf)paragraph(`Deze creditnota hoort bij ${invoice.creditOfNumber||invoice.creditOf}.`);
 if(practice.iban&&invoice.outstandingCents>0)paragraph(`U kunt ${money(invoice.outstandingCents)} overmaken naar ${practice.iban} onder vermelding van ${invoice.number}.`);
 if(invoice.notes)paragraph(invoice.notes);
 if(payments.length){y-=10;paragraph('Betaalregistratie',48,499,11);for(const p of payments)paragraph(`${p.date} · ${money(p.amountCents)} · ${{pin:'Pin',cash:'Contant',bank:'Bank',online:'Online'}[p.method]||p.method}${p.reference?' · '+p.reference:''}`);}
 for(let i=0;i<pages.length;i++){page=pages[i];page.drawLine({start:{x:48,y:53},end:{x:547,y:53},thickness:.5,color:pale});text(practice.name||'Joanne Busscher Pedicure',48,36,9,regular,muted);text(`${i+1} / ${pages.length}`,515,36,9,regular,muted);}
 return await pdf.save();
}
