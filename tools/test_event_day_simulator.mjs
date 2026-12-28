import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=n=>fs.readFileSync(new URL('../'+n,import.meta.url),'utf8');
const window={};vm.runInNewContext(read('event-day-simulator.js'),{window,URLSearchParams});
const S=window.ShowmeSim,mk=o=>S.normalise({...S.DEFAULTS,...o}),same=(a,b,m)=>assert.equal(JSON.stringify(a),JSON.stringify(b),m);

// Package names, prices and contents must match packages.html and the booking page.
{
 const html=read('packages.html'),book=read('full-service-booking.html');let n=0;
 const words=[/LED PAR/,/Beam 295/,/COB/,/strobe/,/fog/i,/fireworks/,/mirror ball/,/T-stand/,/truss/];
 for(const cat in S.PACKAGES)for(const[slug,name,price,kit]of S.PACKAGES[cat]){
  const id=cat+'-'+slug,card=html.match(new RegExp(`<article[^>]*id="package-${id}"[\\s\\S]*?</article>`))?.[0];assert(card,id);n++;
  assert(card.includes(`<h3>${name}</h3>`),id+' name');assert.equal(card.match(/<\/s><\/span>GH₵([\d,]+)/)[1].replace(',',''),String(price),id+' price');
  const li=[...card.matchAll(/<li>(.*?)<\/li>/g)].map(m=>m[1]);
  kit.forEach((q,i)=>{const row=li.find(t=>words[i].test(t));assert.equal(row?+row.match(/^\d+/)[0]:0,q,`${id} ${words[i]}`)});
  assert(book.includes(`["${id}","${cat}","${name}",${price},`),id+' booking preselect');
 }
 assert.equal(n,(html.match(/<article class="pkg/g)||[]).length,'every package covered');
}
// Recommendation steps equal the lighting calculator's.
for(const[o,id]of[[{guests:80},'wedding-essential'],[{guests:81},'wedding-classic'],[{guests:150},'wedding-classic'],[{guests:200},'wedding-signature'],[{guests:200,place:'outdoor'},'wedding-luxury'],[{guests:150,place:'outdoor'},'wedding-classic'],[{guests:900,style:'grand'},'wedding-grand-luxury'],[{guests:20,style:'simple'},'wedding-essential'],[{type:'traditional'},'wedding-classic'],[{type:'funeral',guests:900},'funeral-celebration-of-life']]){
 const r=S.recommend(mk(o));assert.equal(r.id,id,JSON.stringify(o));assert.equal(r.href,'/full-service-booking?package='+id);
}
// Links: round trip, and hostile or broken values fall back.
{
 const s=mk({mode:'vendor',type:'concert',guests:420,venue:'beach',place:'outdoor',room:'large',stage:'large',dance:'small',colour:'blue',start:'19:30',style:'grand',vendors:['dj','power'],moment:'party',moved:{stage:[7.5,3],t12:[4,10.5],door:[0,6]}});
 same(S.decode(S.encode(s)),s,'round trip');same(S.decode(''),mk({}),'empty link');
 const bad=S.decode('m=admin&t=__proto__&g=99999&v=<script>&h=9999&c=toString&b=dj.x.constructor&n=zz&l=stage.a.b_t99999.1.1_dj.-4.2_door.1_l1.2.4');
 assert.equal(bad.guests,1000);assert.equal(bad.type,'wedding');assert.equal(bad.colour,'magenta');assert.equal(bad.start,'15:00');same(bad.vendors,['dj']);same(bad.moved,{l1:[1,2]});
 for(const g of ['','abc','NaN'])assert.equal(S.decode('g='+g).guests,150);
 S.layout(bad);S.advise(bad);
}
// Suggested layouts never overlap, stay in bounds and seat everyone when the size is suggested.
let count=0;
for(const type in S.TYPES)for(const guests of [10,50,80,150,250,251,300,480,1000])for(const stage of ['auto','none','small','large'])for(const dance of ['auto','none','large']){
 const s=mk({type,guests,stage,dance}),L=S.layout(s),tag=[type,guests,stage,dance].join();count++;
 assert(!L.tight,tag+' tight');assert.equal(L.seated,L.units,tag);assert.equal(S.overlaps(L).length,0,tag+' overlap '+S.overlaps(L)[0]?.map(i=>i.name+i.x+','+i.y));
 for(const i of L.items){assert.equal(i.x*2%1,0,tag+i.id);assert.equal(i.y*2%1,0,tag+i.id);if(i.kind!=='door')assert(i.x-i.w/2>=-.01&&i.y-i.h/2>=-.01&&i.x+i.w/2<=L.W+.01&&i.y+i.h/2<=L.H+.01,tag+' out '+i.id)}
 assert(!S.advise(s,L).some(n=>['space','overlap','door'].includes(n.id)),tag);
}
// Moves are clamped; the entrance stays on a wall; dance rule is 2 to 3 sq ft a guest.
{
 const L=S.layout(mk({moved:{stage:[100,100],door:[1,7]}})),st=L.items.find(i=>i.id==='stage'),door=L.items.find(i=>i.id==='door');
 assert(st.x+st.w/2<=L.W&&st.y+st.h/2<=L.H);assert.equal(door.x,0);
 for(let g=30;g<=1000;g+=10){const r=S.danceRule(g),a=r.side**2*10.7639;if(g>=60)assert(a>=r.low*.95&&a<=r.high*1.05,g+' '+a)}
}
// Advice.
{
 const ids=o=>S.advise(mk(o)).map(n=>n.id),all=['venue','decor','catering','dj','mc','photo','power'];
 same(ids({vendors:all}),[]);assert(ids({}).includes('vendors'));
 assert(ids({place:'outdoor'}).includes('rain')&&ids({place:'outdoor'}).includes('power'));assert(!ids({place:'outdoor',vendors:all}).includes('power'));
 assert(ids({start:'20:00'}).includes('late'));assert(!ids({}).includes('late'));
 assert(ids({guests:400,room:'small'}).includes('space'));assert(ids({guests:300,dance:'small'}).includes('dance'));
 assert(ids({moved:{dj:[9,6]}}).includes('overlap'));
 const t=S.timeline(mk({start:'23:30'}));assert.equal(t.ready,'10:30 pm');assert.equal(t.moments[1].time,'12:00 am');
 for(const type in S.TYPES){const at=S.timeline(mk({type})).moments.map(m=>m.at);same(at,[...at].sort((a,b)=>a-b));assert.equal(at.length,5)}
}
// Moments: every scene has copy, funerals never use strobes, fog or fountains, and the quietest moments rest the beams.
for(const type in S.TYPES)for(const moment of S.MOMENTS){const c=S.scene(mk({type,moment,guests:1000}));assert(c.copy.length>20&&c.on.length);assert(c.energy>=0&&c.energy<=1);if(type==='funeral')assert(!c.qty.strobe&&!c.qty.spark&&!c.qty.fog);if(moment==='ceremony')assert(!c.qty.beam&&!c.qty.strobe)}
// Page contract.
{
 const page=read('event-day-simulator.html'),js=read('event-day-simulator.js');
 for(const[,id]of js.matchAll(/\$\("([a-z-]+)"\)/g))assert(page.includes(`id="${id}"`)||id==='sim','missing #'+id);
 const ids=[...page.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length,'duplicate ids');
 const main=page.match(/<main[\s\S]*<\/main>/)[0];assert(!/[—–]/.test(main+js+read('event-day-simulator.css')),'no em or en dashes in new copy');
 assert(page.includes('<link rel="canonical" href="https://rentals.showmeworld.app/event-day-simulator">'));
 assert(read('sitemap.xml').includes('/event-day-simulator<'));assert(read('llms.txt').includes('/event-day-simulator'));
 for(const f of ['index.html','vendors.html','vendor-resources.html'])assert(read(f).includes('href="/event-day-simulator"'),f);
}
console.log(`PASS: package parity, recommendation steps, link round trip and bad input, ${count} suggested layouts, clamping, advice, timeline, moments, page contract.`);
