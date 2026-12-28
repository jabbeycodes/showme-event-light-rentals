import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=n=>fs.readFileSync(new URL('../'+n,import.meta.url),'utf8');
const window={};vm.runInNewContext(read('event-day-simulator.js'),{window,URLSearchParams});
const S=window.ShowmeSim,J=JSON.stringify,same=(a,b,m)=>assert.equal(J(a),J(b),m),near=(a,b,m,e=.02)=>assert(Math.abs(a-b)<=e,`${m}: ${a} vs ${b}`);
const presets=Object.keys(S.PRESETS),seating=Object.keys(S.SEATING),seats=s=>s.elements.filter(e=>S.KINDS[e.kind].auto),find=(s,k)=>s.elements.find(e=>e.kind===k),ids=s=>S.risks(s).map(r=>r.id);
/* state without ids: ids are only handles inside one page */
const bare=s=>({...s,elements:s.elements.map(({id,...e})=>e)});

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
 for(const[p,guests,venue,id]of[['wedding',80,'hall','wedding-essential'],['wedding',81,'hall','wedding-classic'],['wedding',200,'hall','wedding-signature'],['wedding',200,'garden','wedding-luxury'],['wedding',900,'hall','wedding-grand-luxury'],['traditional',120,'compound','wedding-classic'],['birthday',80,'garden','wedding-essential'],['church',250,'church','church-convention'],['corporate',100,'hall','corporate-executive'],['funeral',900,'compound','funeral-celebration-of-life']]){
  const r=S.recommend({...S.create(p),guests,venue});assert.equal(r.id,id);assert.equal(r.href,'/full-service-booking?package='+id);
 }
}
// Every preset is its own scene, fits its default floor and never borrows a concert stage.
{
 const all=presets.map(p=>S.create(p)),uniq=(f,m)=>assert.equal(new Set(all.map(f)).size,all.length,m);
 same(presets,['wedding','traditional','funeral','church','corporate','birthday']);
 uniq(s=>S.PRESETS[s.preset].focal,'focal area');uniq(s=>J(S.colours(s)),'colours');uniq(s=>J(S.PRESETS[s.preset].moments.map(m=>m.name)),'moments');uniq(s=>J(S.PRESETS[s.preset].tips),'tips');uniq(s=>J(S.PRESETS[s.preset].needs),'vendors');uniq(s=>S.planSvg(s),'plan');
 assert(new Set(all.map(s=>s.seating)).size>=5,'seating styles');assert(new Set(all.map(s=>s.canopy)).size>=4,'canopies');
 for(const s of all){
  const P=S.PRESETS[s.preset],M=S.metrics(s);assert(P.moments.length>=4&&P.moments.length<=6,s.preset);assert(find(s,P.focal),s.preset+' focal');
  same(S.clashes(s).map(p=>p.map(e=>e.label)),[],s.preset+' overlaps');assert(M.provided>=s.guests&&!M.over,s.preset+' seats');
  assert(!ids(s).some(i=>['capacity','short','clash','aisle','exits','stepfree','canopy','power','tone','solemn','access'].includes(i)),s.preset+' '+ids(s));
  for(const m of P.moments){assert(m.copy.length>20);assert(m.focus.some(k=>find(s,k)),m.id+' focus is on the plan');for(const k in m.crowd)assert(S.KINDS[k],k);const n={...s,moment:m.id};assert(S.people(n).filter(p=>p.id).length<=s.guests+60);assert(S.beams(n).length)}
  const looks=P.moments.map(m=>J([S.beams({...s,moment:m.id}),S.people({...s,moment:m.id}).length]));assert.equal(new Set(looks).size,looks.length,s.preset+' moments look different');
 }
 for(const p of presets)assert.equal(!!find(S.create(p),'stage'),['church','corporate'].includes(p),p+' stage');
 const f=S.create('funeral');for(const k of ['dance','stage','bar','booth'])assert(!find(f,k),'funeral '+k);for(const k of ['coffin','portrait','mourners','lectern'])assert(find(f,k),k);
 for(const k of ['sweetheart','backdrop','dance','cake'])assert(find(S.create('wedding'),k));for(const k of ['dowry','family','couple'])assert(find(S.create('traditional'),k));for(const k of ['altar','pulpit','choir','clergy'])assert(find(S.create('church'),k));for(const k of ['screen','registration','lectern'])assert(find(S.create('corporate'),k));for(const k of ['cake','loungeset','booth'])assert(find(S.create('birthday'),k));
 const w=S.change(S.create('birthday',{vendors:['dj']}),{preset:'funeral'});assert.equal(w.canopy,'aframe');assert.equal(w.seating,'theatre');assert.equal(w.decor,'funeral');same(w.vendors,['dj']);
}
// Seating maths, and every style really lays the floor out again without overlaps.
{
 const seat=(kind,o={})=>S.seatsOf({kind,w:S.KINDS[kind].w,h:S.KINDS[kind].h,...o});
 same(seating.map(k=>seat(k)),[10,8,40,6,6,24,5,5]);assert.equal(seat('rect',{w:3.6}),12);assert.equal(seat('theatre',{h:1.8}),20);assert.equal(seat('mourners'),24);
 for(const k in S.KINDS){const e={kind:k,w:S.KINDS[k].w,h:S.KINDS[k].h};assert.equal(S.chairsOf(e).length,S.seatsOf(e),k+' places');for(const[x,y]of S.chairsOf(e))assert(Math.abs(x)<=e.w/2+.05&&Math.abs(y)<=e.h/2+.05,k+' chair inside')}
 for(const p of presets){const views=new Set();for(const seatingStyle of seating){
  const s=S.change(S.create(p),{seating:seatingStyle}),M=S.metrics(s);assert(seats(s).every(e=>e.kind===seatingStyle));views.add(S.planSvg(s));assert.equal(S.clashes(s).length,0,p+' '+seatingStyle);
  assert.equal(M.over,s.guests>M.capacity);if(!M.over)assert(M.provided>=s.guests,p+' '+seatingStyle);else assert(ids(s).includes('capacity'));
 }assert.equal(views.size,seating.length,p+' seating views')}
 const w=S.create('wedding');assert.equal(seats(w).length,15);assert.equal(seats(S.change(w,{guests:91})).length,10);assert.equal(S.metrics(S.change(w,{guests:91})).need,10);
 assert(ids(S.change(w,{guests:900})).includes('capacity'));assert(ids(S.change(w,{w:12,l:12})).includes('capacity'));assert(ids(S.change(w,{aisle:.8})).includes('aisle'));assert(ids(S.change(w,{spacing:.4})).includes('spacing'));
 assert(S.metrics(S.change(w,{spacing:2})).capacity<S.metrics(w).capacity);
 for(const g of [40,150,400]){const s=S.change(w,{guests:g}),z=S.suggestSize(s),n=S.change(s,z);assert(!S.metrics(n).over,'suggested size '+g);assert.equal(S.clashes(n).length,0,'suggested size '+g)}
}
// Venue, canopy and decor.
{
 const w=S.create('wedding'),roofs=new Set();same(Object.keys(S.VENUES),['hall','garden','beach','rooftop','church','compound','marquee']);same(Object.keys(S.CANOPIES),['none','aframe','dome','stretch','pagoda','clear']);assert.equal(Object.keys(S.DECOR).length,11);
 for(const c in S.CANOPIES){const s=S.change(w,{canopy:c}),r=S.roof(s);assert.equal(s.canopy,c);assert.equal(!!r,c!=='none');roofs.add(J(r));if(r){const f=r.faces.flat();assert(f.every(p=>p.every(Number.isFinite)));assert(Math.max(...f.map(p=>p[0]))>s.w-.5)}}
 assert.equal(roofs.size,6);assert(S.roof({...w,venue:'marquee'}));
 for(const v in S.VENUES){const s=S.change(w,{venue:v});assert.equal(s.canopy==='none',!S.VENUES[v].out,v);assert(S.planSvg(s)!==S.planSvg(w)||v==='hall')}
 for(const d in S.DECOR){const s=S.change(w,{decor:d});same(S.colours(s),S.DECOR[d].c);assert(S.solids(s).some(q=>q.c===S.DECOR[d].c[0]))}
 const m={...w,custom:['#123456','','#c41351']};same(S.colours(m),['#123456','#FFFFFF','#c41351']);
 for(const c of ['#123456','#c41351'])assert(S.planSvg(m).includes(c)&&S.solids(m).some(q=>q.c===c),c+' in both views');assert.notEqual(J(S.tint({...m,moment:'party'})),J(S.tint({...w,moment:'party'})),'accent colours the light');
 same(S.change(m,{decor:'emerald'}).custom,['','','']);
 const g=S.change(S.create('birthday'),{canopy:'none'});assert(ids(g).includes('canopy'));const off=S.change(g,{power:false});assert(ids(off).includes('power')&&!find(off,'generator'),'generator tick follows the plan');assert(find(S.change(off,{power:true}),'generator'));assert(!S.remove(g,find(g,'generator').id).power);assert(ids(S.change(w,{venue:'beach'})).includes('wind'));
 assert(ids({...S.create('funeral'),decor:'purple'}).includes('tone'));assert(ids({...S.create('funeral'),custom:['#c41ad1','','']}).includes('tone'));assert(ids({...S.create('church'),decor:'funeral'}).includes('tone'));
 assert(ids({...w,stepfree:false}).includes('stepfree'));let one=w;for(const e of w.elements.filter(e=>e.kind==='exit'))one=S.remove(one,e.id);assert(ids(one).includes('exits'));
}
// Element controls.
{
 let s=S.create('wedding');const id=find(s,'cake').id,at=q=>q.elements.find(e=>e.id===id);
 s=S.move(s,id,6.3,18.2);same([at(s).x,at(s).y],[6.5,18],'snap');assert.equal(at(S.move({...s,snap:false},id,6.3,18.2)).x,6.3);
 for(const[x,y]of[[-50,-50],[500,500]]){const e=at(S.move(s,id,x,y));assert(e.x-e.w/2>=-.01&&e.y-e.h/2>=-.01&&e.x+e.w/2<=s.w+.01&&e.y+e.h/2<=s.l+.01,'bounds')}
 assert.equal(at(S.rotate(s,id,405)).rot,45);same([at(S.resize(s,id,3,2)).w,at(S.resize(s,id,3,2)).h],[3,2]);assert.equal(at(S.nudge(s,id,.5,0)).x,7);
 const l=S.lock(s,id);assert(at(l).locked);for(const n of [S.move(l,id,3,3),S.rotate(l,id,90),S.resize(l,id,4,4),S.nudge(l,id,1,1),S.remove(l,id)])same(bare(n),bare(l),'locked');assert(!at(S.lock(l,id)).locked);
 const d=S.duplicate(l,id);assert.equal(d.elements.length,l.elements.length+1);const copy=d.elements.at(-1);assert(!copy.locked&&copy.kind==='cake'&&copy.id!==id);assert(!S.overlap(copy,at(d)),'copy lands clear');
 assert(!at(S.remove(s,id)));for(const k of S.PALETTE){const n=S.add(s,k);assert.equal(n.elements.at(-1).kind,k)}
 const door=find(s,'entrance').id,moved=S.move(s,door,1,9).elements.find(e=>e.id===door);assert.equal(moved.x,0);assert.equal(moved.rot,90);
 const gen=find(s,'generator').id;assert(S.move(s,gen,99,5).elements.find(e=>e.id===gen).x>s.w,'generator may sit outside');assert(ids(S.move(s,gen,5,18)).includes('fumes'));
 const table=seats(s)[3],clash=S.move(s,table.id,find(s,'dance').x,find(s,'dance').y);assert(ids(clash).includes('clash'));assert(!ids(S.arrange(clash)).includes('clash'),'rearrange fixes it');
 const kept=S.arrange(S.lock(S.move(s,table.id,4,17),table.id));assert(kept.elements.some(e=>e.locked&&e.x===4&&e.y===17),'locked table stays');
 const reset=S.create('wedding');same(bare(reset),bare(S.create('wedding')));
}
// One scene, two views: after any edit the plan and the 360 solids give the same place, turn and size.
{
 let s=S.create('corporate');const id=find(s,'registration').id;const check=(s,tag)=>{const svg=S.planSvg(s),sol=S.solids(s);for(const e of s.elements){
  const g=svg.match(new RegExp(`data-id="${e.id}"[^>]*transform="translate\\(([-\\d.]+) ([-\\d.]+)\\) rotate\\((\\d+)\\)"`));assert(g,tag+' on the plan '+e.label);near(+g[1],e.x,tag);near(+g[2],e.y,tag);assert.equal(+g[3],e.rot);
  const mine=sol.filter(q=>q.id===e.id);assert(mine.length,tag+' in 360 '+e.label);
  const parts=S.partsOf(e,s),polys=mine.filter(q=>q.poly);assert.equal(parts.length,polys.length);
  parts.forEach((p,i)=>{const[x,y]=S.toWorld(e,p.x,p.y),q=polys[i].poly,c=[0,1].map(k=>q.reduce((n,v)=>n+v[k],0)/q.length);near(c[0],x,tag+e.kind);near(c[1],y,tag+e.kind)})}};
 check(s,'default');const before=J(S.solids(s).filter(q=>q.id===id)),plan=S.planSvg(s);
 for(const[n,f]of[['move',q=>S.move(q,id,12,16)],['rotate',q=>S.rotate(q,id,35)],['resize',q=>S.resize(q,id,4,2)]]){const a=J(S.solids(s).filter(q=>q.id===id)),b=S.planSvg(s);s=f(s);assert.notEqual(J(S.solids(s).filter(q=>q.id===id)),a,n+' in 360');assert.notEqual(S.planSvg(s),b,n+' on the plan');check(s,n)}
 assert.notEqual(J(S.solids(s).filter(q=>q.id===id)),before);assert.notEqual(S.planSvg(s),plan);
 for(const p of presets)for(const k of seating)check(S.change(S.create(p),{seating:k}),p+k);
}
// Links: the full state comes back, a link never opens vendor mode, and broken values are safe.
{
 for(const p of presets)for(const k of seating){const s=S.change(S.create(p),{seating:k});same(bare(S.decode(S.encode(s))),bare(s),p+' '+k)}
 let s=S.create('traditional');const[a,b,c]=['dowry','bar','family'].map(k=>find(s,k).id);s=S.change(s,{venue:'beach',canopy:'dome',guests:180,w:30,l:26.5,seating:'cabaret',decor:'emerald',aisle:2.2,spacing:1.1});
 s=S.move(s,a,9,20);s=S.rotate(s,a,75);s=S.resize(s,a,5.2,1.9);s=S.lock(s,a);s=S.remove(s,b);s=S.duplicate(s,c);s=S.add(s,'speakers');
 s={...s,moment:'bride',custom:['#112233','','#c41351'],units:'ft',snap:false,rain:true,power:false,stepfree:false,access:7,loadin:'hard',vendors:['dj','security'],checks:['power','rain'],mode:'vendor'};
 const back=S.decode('?'+S.encode(s)+'&view=1');same(bare(back),bare({...s,mode:'client'}),'round trip');assert.equal(back.mode,'client');assert(!/mode|vendor/.test(S.encode(s)));
 const d=back.elements.find(e=>e.kind==='dowry');same([d.x,d.y,d.w,d.h,d.rot,d.locked],[9,20,5.2,1.9,75,true]);
 assert(S.encode(S.change(S.change(S.create('birthday'),{w:60,l:60}),{guests:1000})).length<7000,'links stay short');
 same(bare(S.decode('')),bare(S.create('wedding')));
 for(const q of ['p=__proto__&v=constructor&g=99999&w=zzzzz&e=xx.1.1_st..._st.zzzz.zzzz.zzzz.zzzz.999.1_toString.1.1&c=red.%3Cb%3E.&o=9&n=zz&mode=vendor','g=abc&w=&l=-5&e=','p=church&e=ro.1','g=1e9&a=.&b=']){const s=S.decode(q);assert(S.PRESETS[s.preset]&&s.guests<=1000&&s.mode==='client');S.risks(s);S.solids(s);assert(!/NaN|undefined|Infinity/.test(S.planSvg(s)),q)}
 assert(S.decode('e='+Array(5000).fill('st.a.a').join('_')).elements.length<=340);
}
// Every size, style and preset draws clean numbers.
for(const p of presets)for(const[w,l]of[[6,6],[60,80],[12,40]]){const s=S.change(S.create(p),{w,l,guests:1000});assert(!/NaN|undefined|Infinity/.test(S.planSvg(s)+J(S.solids(s))),p+w)}
// Page contract.
{
 const page=read('event-day-simulator.html'),js=read('event-day-simulator.js'),sheet=read('event-day-simulator.css'),main=page.match(/<main[\s\S]*<\/main>/)[0];
 for(const[,id]of js.matchAll(/\$\("([a-z0-9-]+)"\)/g))assert(page.includes(`id="${id}"`),'missing #'+id);
 const all=[...page.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(all).size,all.length,'duplicate ids');
 for(const[n,t]of[['html',page],['js',js],['css',sheet]])assert(!/[—–]|&[mn]dash;|\\u201[34]/.test(t),'no em or en dashes in '+n);
 assert(!/type="time"|start time|\bstarts? at\b|\b\d{1,2}:\d{2}\s*(am|pm)?\b|\b\d{1,2}\s?(am|pm)\b/i.test(main+js.replace(/https?:\S+/g,'')),'no start time or clock');
 assert(!/rig\.js/.test(page),'the old sample stage is gone');assert(js.includes('fetch("/pickup/api/vendor-resources"')&&js.includes('showme-vendor-access'),'vendor gate');
 for(const m of page.matchAll(/https:\/\/wa\.me\/(\d+)/g))assert.equal(m[1],'233542087876');assert(js.includes('wa.me/233542087876'));
 assert(page.includes('<link rel="canonical" href="https://rentals.showmeworld.app/event-day-simulator">'));
 const faq=JSON.parse(page.match(/ld\+json">(.*?)<\/script>/)[1])['@graph'].find(g=>g['@type']==='FAQPage').mainEntity;for(const q of faq)assert(main.includes(`<summary>${q.name}</summary><p>${q.acceptedAnswer.text}</p>`),q.name);
 assert(read('sitemap.xml').includes('/event-day-simulator<'));assert(read('llms.txt').includes('/event-day-simulator'));
 for(const f of ['index.html','vendors.html','vendor-resources.html'])assert(read(f).includes('href="/event-day-simulator"'),f);
}
console.log('PASS: package parity, preset scenes, seating maths and layouts, venues, canopies, decor and own colours, risks, element controls, one scene in two views, link round trip and bad input, page contract.');
