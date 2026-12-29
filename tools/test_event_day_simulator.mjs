import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=n=>fs.readFileSync(new URL('../'+n,import.meta.url),'utf8');
const window={};vm.runInNewContext(read('event-day-simulator.js'),{window,URLSearchParams});
const S=window.ShowmeSim,J=JSON.stringify,same=(a,b,m)=>assert.equal(J(a),J(b),m),near=(a,b,m,e=.02)=>assert(Math.abs(a-b)<=e,`${m}: ${a} vs ${b}`);
const types=Object.keys(S.SCENES),presets=Object.keys(S.PRESETS),seating=Object.keys(S.SEATING),seats=s=>s.elements.filter(e=>S.KINDS[e.kind].auto),find=(s,k)=>s.elements.find(e=>e.kind===k),ids=s=>S.risks(s).map(r=>r.id);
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
 const g=S.change(S.create('birthday'),{canopy:'none'});assert(ids(g).includes('canopy'));const off=S.change(g,{power:false});assert(ids(off).includes('power')&&!find(off,'generator'),'generator tick follows the plan');assert(find(S.change(off,{power:true}),'generator'));assert(!S.remove(g,find(g,'generator').id).power);const genLock=S.lock(g,find(g,'generator').id);const genOff=S.change(genLock,{power:false});assert(genOff.power&&find(genOff,'generator').locked,'locked generator is protected from bulk power removal');assert(ids(S.change(w,{venue:'beach'})).includes('wind'));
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
// Adding two of the same kind then removing one leaves every other exact ID and position intact.
{
 for (const kind of [...S.PALETTE,...Object.keys(S.SEATING)]) {
  let s=S.create('wedding'); s=S.add(S.add(s,kind),kind);
  const group=s.elements.filter(e=>e.kind===kind), victim=group.at(-1), keep=group.at(-2);
  assert(victim&&keep&&victim.id!==keep.id);
  const after=S.remove(s,victim.id); assert.equal(after.elements.length,s.elements.length-1);
  assert(!after.elements.some(e=>e.id===victim.id));
  for(const e of s.elements.filter(e=>e.id!==victim.id)){const q=after.elements.find(x=>x.id===e.id);assert(q&&q.x===e.x&&q.y===e.y&&q.w===e.w&&q.h===e.h&&q.rot===e.rot);}
  const locked=S.lock(s,victim.id);assert.equal(S.remove(locked,victim.id).elements.length,locked.elements.length);
 }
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
 for(const q of ['p=__proto__&v=constructor&g=99999&w=zzzzz&e=xx.1.1_st..._st.zzzz.zzzz.zzzz.zzzz.999.1_toString.1.1&c=red.%3Cb%3E.&o=9&n=zz&mode=vendor','g=abc&w=&l=-5&e=','p=church&e=ro.1','g=1e9&a=.&b=']){const s=S.decode(q);assert(S.PRESETS[s.preset]&&s.guests>=10&&s.guests<=5000&&s.mode==='client');S.risks(s);S.solids(s);assert(!/NaN|undefined|Infinity/.test(S.planSvg(s)),q)}
 assert(S.decode('e='+Array(5000).fill('st.a.a').join('_')).elements.length<=1300);
 for(const k of ['round','cocktail','theatre']){let s=S.change(S.create('wedding'),{seating:k,guests:5000});s=S.change(s,S.suggestSize(s));const q=S.encode(s);assert(q.length<8000,k+' link for 5000 people');assert.equal(S.metrics(S.decode(q)).provided,S.metrics(s).provided,k+' seats come back')}
}
// Every size, style and preset draws clean numbers.
for(const p of presets)for(const[w,l]of[[6,6],[60,80],[12,40]]){const s=S.change(S.create(p),{w,l,guests:1000});assert(!/NaN|undefined|Infinity/.test(S.planSvg(s)+J(S.solids(s))),p+w)}
// How many people: clamps, typed rubbish, and the plus and minus steps.
{
 same([4,99999,'150','',null,'abc',150.4].map(v=>S.cleanGuests(v,77)),[10,5000,150,77,77,77,150]);
 same([[150,1],[155,1],[155,-1],[10,-1],[500,1],[500,-1],[1000,1],[1000,-1],[4990,1],[5000,1]].map(([g,d])=>S.stepGuests(g,d)),[160,160,150,10,550,490,1100,950,5000,5000]);
 same([S.change(S.create('wedding'),{guests:3}).guests,S.change(S.create('wedding'),{guests:9e9}).guests],[10,5000]);
}
// Budget. Amounts are the planner's, so every rule about them is checked.
{
 const line=(s,id,B)=>S.budgetLines(s,B).find(l=>l.id===id),w=S.create('wedding'),B=S.newBudget,edit=(edits,o={})=>({...B(),edits,...o}),r=v=>Math.round(v*100)/100;
 for(const p of presets){
  const s=S.create(p),L=S.budgetLines(s),T=S.budgetTotals(s,B(),L),ids=L.map(l=>l.id);assert.equal(new Set(ids).size,ids.length);
  for(const l of L){assert(l.name&&l.per&&S.GROUPS[l.group],p+' '+l.id);assert(Number.isFinite(l.qty)&&l.qty>0&&Number.isFinite(l.unit)&&l.unit>0,p+' '+l.id+' has a starter figure');assert.equal(l.total,l.on?r(l.qty*l.unit):0);if(l.range)assert(l.listed||l.range[0]<l.range[1]);if(!l.listed)assert(!/showme/i.test(l.name),'only the package is a ShowMe price')}
  const items=r(L.reduce((n,l)=>n+l.total,0)),service=r(L.filter(l=>l.svc).reduce((n,l)=>n+l.total,0)*.1);
  near(T.items,items,p);near(T.service,service,p,.51);near(T.contingency,(items+service)*.1,p,.6);near(T.total,(items+service)*1.1,p,1.1);near(T.perGuest,T.total/s.guests,p,.51);near(T.deposit,T.total/2,p,.51);assert(Number.isInteger(T.total),p+" no false precision");near(T.deposit+T.balance,T.total,p);near(T.groups.reduce((n,g)=>n+g.total,0),items,p+' groups');assert.equal(T.remaining,T.total);
  /* the lighting line is the real package, and a typed price can never replace it */
  const pack=S.recommend(s),light=line(s,'light');assert.equal(light.unit,pack.price,p);assert(light.on&&light.listed&&light.name.includes(pack.name));assert.equal(line(s,'light',edit({light:{unit:1}})).unit,pack.price);
 }
 same(new Set(presets.map(p=>J(S.budgetLines(S.create(p)).filter(l=>l.on).map(l=>l.id)))).size,6,'each event starts with its own list');
 /* everything the brief asks for is offered somewhere */
 const all=new Set(presets.flatMap(p=>S.budgetLines(S.create(p)).map(l=>l.id)));
 for(const id of 'hall canopy chairs tables linen decor flowers light sound dj band mc photo video drone livestream catering drinks water cake elders buses vendormove generator fuel security ushers makeup attire kente tirinsa akonta dowry rings registration officiant coffin portrait hearse thanksgiving branding badges publicity permits balloons kids booth favours naming planner invites led toilets parking firstaid vendormeals tips setup cleaning corkage overtime raincover'.split(' '))assert(all.has(id),'budget line '+id);
 for(const[p,yes,no]of[['wedding',['rings','registration','cake'],['coffin','tirinsa','badges']],['traditional',['tirinsa','akonta','dowry','kente'],['coffin','branding']],['funeral',['coffin','hearse','portrait','thanksgiving'],['cake','rings','balloons']],['church',['speaker','publicity'],['coffin','rings']],['corporate',['branding','badges','publicity','permits'],['rings','kente']],['birthday',['balloons','kids','favours','booth'],['coffin','rings']]]){const L=S.budgetLines(S.create(p));for(const id of yes)assert(L.some(l=>l.id===id&&l.on),p+' starts with '+id);for(const id of no)assert(!L.some(l=>l.id===id),p+' never offers '+id)}
 /* more people move the automatic lines */
 const big=S.change(w,{guests:300});for(const[id,a,b]of[['catering',150,300],['chairs',150,300],['ushers',3,6],['security',2,3],['tables',15,30]])same([line(w,id).qty,line(big,id).qty],[a,b],id);assert(S.budgetTotals(big).total>S.budgetTotals(w).total);
 near(S.moreGuests(w,B(),10),S.budgetTotals({...w,guests:160}).total-S.budgetTotals(w).total,'ten more');
 /* a number somebody typed is never overwritten, and only that number is held */
 const mine=edit({catering:{qty:120,unit:275.5},chairs:{unit:9}});for(const s of [w,big]){const c=line(s,'catering',mine);same([c.qty,c.unit,c.total],[120,275.5,33060]);assert.equal(c.autoQty,s.guests);assert(c.edited.qty&&c.edited.unit)}same([line(big,'chairs',mine).qty,line(big,'chairs',mine).unit],[300,9]);
 assert.equal(line(w,'catering',edit({catering:{qty:0}})).total,0,'zero is a real answer');
 const off=edit({catering:{on:false}});assert.equal(line(w,'catering',off).total,0);assert(S.budgetTotals(w,off).total<S.budgetTotals(w).total);assert(line(w,'band',edit({band:{on:true}})).total>0);
 /* sliders, deposit, payments, limit */
 const T=S.budgetTotals(w,{...B(),svc:0,cont:0,deposit:30,paid:1000,target:50000});assert.equal(T.total,T.items);near(T.deposit,T.total*.3,'deposit',.51);near(T.balance,T.total*.7,'balance',.51);near(T.remaining,T.total-1000,'remaining');near(T.depositLeft,T.deposit-1000,'deposit left');assert(T.over);near(T.left,50000-T.total,'left');assert(!S.budgetTotals(w,{...B(),target:9e6}).over);assert.equal(S.budgetTotals(w,{...B(),paid:9e7}).remaining,0);
 /* own items */
 const own={...B(),own:[{id:'own1',name:'=HYPERLINK("x")',qty:3,unit:250.5,on:true,note:'a, "b"'}]};assert.equal(line(w,'own1',own).total,751.5);near(S.budgetTotals(w,own).total-S.budgetTotals(w).total,751.5*1.1,'own item in the total',1.1);same([S.cedi(1234.5),S.cedi(1200)],['GH₵1,234.50','GH₵1,200']);
 const csv=S.budgetCsv(w,own);assert(csv.includes(`"'=HYPERLINK(""x"")",3,250.5,751.5,Your price,Must have,"a, ""b"""`),'spreadsheet text is safe');assert(csv.split('\r\n').every(l=>!/^"?[^,]*,"?[=+@]/.test(l)));
 /* reset clears prices, keeps what only the planner knows */
 const keep=S.resetEstimates({...own,edits:{catering:{qty:9,unit:1,note:'Auntie Esi'},dj:{unit:5}},paid:400,target:7000,cont:3});same(keep.edits,{catering:{note:'Auntie Esi'}});same([keep.own.length,keep.paid,keep.target,keep.cont],[1,400,7000,10]);assert.equal(line(w,'catering',keep).qty,150);
 /* a damaged or hostile saved budget cannot break the page */
 for(const raw of [null,5,'x',[],{edits:[],own:{}},{edits:{catering:{qty:-5,unit:'9',on:'yes',note:7},__proto__x:{qty:1},light:{unit:1},generator:{on:true}},own:[null,{name:5,qty:1e99}],svc:999,cont:-4,deposit:NaN,target:Infinity,skip:[1,'x']}]){const c=S.cleanBudget(raw),t=S.budgetTotals(w,c);assert(Object.values(t).filter(v=>typeof v==='number').every(Number.isFinite));assert(c.svc<=30&&c.cont>=0&&!c.edits.light&&!c.edits.__proto__x)}
 const good={...B(),edits:{catering:{qty:7,unit:8,on:true,note:'n'}},own:[{id:'own1',name:'Horse',qty:2,unit:3,on:true,note:''}],paid:5,target:6,pkg:'wedding-luxury',skip:['rain']};same(S.cleanBudget(JSON.parse(J(good))),good,'saved budget comes back');
 /* a different real package may be picked, an invented one may not */
 same([S.packageFor(w,{...B(),pkg:'wedding-luxury'}).price,S.packageFor(w,{...B(),pkg:'church-worship'}).id,S.packageFor(w,{...B(),pkg:'nope'}).id],[6500,S.recommend(w).id,S.recommend(w).id]);
 /* what people forget, and the readiness score */
 const tips=(s,b=B())=>S.reminders(s,b).map(t=>t.id),g=S.change(S.create('birthday'),{power:false});assert(tips(g).includes('generator')&&tips(g).includes('rain')&&!tips(w).includes('rain'));assert(tips(w).includes('tradlist')&&!tips(w,edit({tradlist:{on:true}})).includes('tradlist'));assert(!tips(w,{...B(),skip:['creep']}).includes('creep'));assert(tips(w,edit({vendormeals:{on:false}})).includes('vendormeals'));assert(tips(w,{...B(),cont:5}).includes('cont'));
 for(const p of presets){const s=S.create(p);for(const t of S.reminders(s,B()))for(const id of t.fix||[])assert(line(s,id),p+' reminder adds '+id)}
 const R=S.readiness(w,B()),done=S.readiness(w,{...B(),target:9e6,edits:Object.fromEntries(S.budgetLines(w).filter(l=>!l.listed).map(l=>[l.id,{unit:l.unit}]))});assert.equal(R.steps.reduce((n,q)=>n+q.points,0),100);assert(R.score<done.score&&R.next&&done.score===100&&!done.next);
 /* seating styles, tickets and moments are tied to the same money */
 const styles=S.styleCosts(w);assert.equal(styles.length,seating.length);for(const c of styles)near(c.total,S.budgetTotals({...w,seating:c.id}).total,c.id);assert(styles.find(c=>c.id==='theatre').total<styles.find(c=>c.id==='round').total);same([S.breakEven(1000,30),S.breakEven(1000,0)],[34,0]);
 for(const p of presets){const s=S.create(p);for(const m of S.PRESETS[p].moments)assert(S.momentLines({...s,moment:m.id},S.budgetLines(s)).length,p+' '+m.id+' has a cost')}
 /* money never reaches the plan link */
 const link=S.encode(w);assert.equal(S.encode({...w,budget:mine,edits:mine.edits,target:98765}),link);assert(!/275|98765/.test(link));for(const k of ['budget','edits','target','paid','own'])assert(!(k in S.decode(link)),k);
 const text=S.budgetText(w,mine);assert(text.includes('Total: '+S.cedi(S.budgetTotals(w,mine).total))&&text.includes('Planning estimate'));
}
// The printed budget says the total overall cost first and last, and only the planner's own sheet has it.
{
 const w=S.create('wedding'),B={...S.newBudget(),svc:12,cont:8,deposit:40,paid:1500},T=S.budgetTotals(w,B),rows=S.budgetSummary(w,B);
 same(rows.map(r=>[r.label,r.value]),[['Subtotal (all budget items)',T.items],['Service charge (12%)',T.service],['Contingency (8%)',T.contingency],['Total overall cost',T.total],['Deposit to plan for (40%)',T.deposit],['Balance after deposit',T.balance],['Paid so far',1500],['Still to pay',T.remaining],['Cost per guest',T.perGuest]].map(([a,b])=>[a,S.cedi(b)]));
 near(T.items+T.service+T.contingency,T.total,'the lines add up to the total');near(T.deposit+T.balance,T.total,'deposit and balance');near(T.paid+T.remaining,T.total,'paid and still to pay');
 same(rows.filter(r=>r.cls==='is-total').map(r=>r.label),['Total overall cost']);
 for(const[target,label]of[[T.total+500,'Under target by'],[T.total-500,'Over target by']]){const rows=S.budgetSummary(w,{...B,target}).slice(-2);same([rows[0].label,rows[0].value,rows[1].label],['Target budget',S.cedi(target),label]);assert(/^GH₵500 \((under 1|1)%\)$/.test(rows[1].value),rows[1].value)};
 assert(S.budgetSummary(w,{...B,svc:0}).some(r=>r.label==='Service charge (0%)'&&r.value===S.cedi(0)));
 const js=read('event-day-simulator.js'),css=read('event-day-simulator.css'),build=js.slice(js.indexOf('function sheet(q)'),js.indexOf('const printSheet')),print=css.slice(css.indexOf('@media print'));
 const top=build.indexOf('...(!q && editing ? [totalsBlock("Budget summary")] : [])');assert(top>build.indexOf('className: "lead"')&&top<build.indexOf('className: "present-views"'),'summary sits between the lead and the floor plan');
 assert(build.includes('...(!q && editing ? budgetSheet() : [])'),'no budget on a quote or a shared view');assert.equal(build.split('totalsBlock("').length-1,2,'summary at the top and at the end only');
 assert(build.indexOf('totalsBlock("Total budget")')>build.indexOf('className: "present-budget"'),'and again after the lines');
 assert(/\.present-total \{[^}]*break-inside: avoid/.test(print)&&/\.present-budget thead \{ display: table-header-group/.test(print),'print rules');
}
// Event master map: names per event, dates, what may travel in a link, and what the sheet prints.
{
 same(['2026-12-12','2024-02-29','2027-01-01','2026-02-30','2026-13-01','12/12/2026','',null,undefined].map(S.niceDate),['Saturday 12 December 2026','Thursday 29 February 2024','Friday 1 January 2027','','','','','','']);
 const all={date:'2026-12-12',place:'Palm Court',area:'East Legon',theme:'Golden evening',style:'royal',host:'Esi Planner',phone:'024 000 0000',decor:'Tall candles',special:'Initials on the floor',requests:'Ramp for Grandma',notes:'Budget is 98765'};
 const couple={bride:'Ama Mensah',groom:'Kofi Owusu'},own={hostedby:'The Adjei family'},firm={company:'Volta Foods',contact:'Efua Sarpong'};
 const names={wedding:couple,traditional:{...couple,bridefamily:'Mensah family',groomfamily:'Owusu family'},engagement:couple,bridal:{bride:'Ama Mensah',...own},babyshower:{parents:'Kojo and Abena',...own},naming:{baby:'Baby Adwoa',parents:'Kojo and Abena',...own},anniversary:{...couple,years:'25',...own},birthday:{celebrant:'Nana Adjei',age:'40',...own},houseparty:{eventtitle:'Rooftop Friday',...own},pool:{eventtitle:'Splash Day',...own},picnic:{eventtitle:'Garden Sunday',...own},graduation:{celebrant:'Esi Quaye',school:'Legon',...own},church:{programme:'Night of Praise',church:'Grace Chapel',pastor:'Rev. Tetteh'},funeral:{deceased:'Opanyin Yaw Boateng',family:'Boateng family',mourner:'Akua Boateng'},concert:{event:'Accra Live',artists:'The Highlife Six',...firm},festival:{event:'Coast Festival',artists:'The Highlife Six',...firm},corporate:{event:'Annual Awards',...firm},launch:{event:'Volta One',...firm},conference:{event:'Food Summit',...firm},gala:{event:'Founders Dinner',...firm},school:{event:'Prize Giving',school:'Hill School',contact:'Efua Sarpong'},charity:{cause:'Clean Water Fund',event:'Walk and Dinner',contact:'Efua Sarpong'},custom:{eventtitle:'Old students reunion',...own}};
 const titles={wedding:'Ama Mensah & Kofi Owusu',traditional:'Ama Mensah & Kofi Owusu',engagement:'Ama Mensah & Kofi Owusu',bridal:'Ama Mensah',babyshower:'Kojo and Abena',naming:'Baby Adwoa',anniversary:'Ama Mensah & Kofi Owusu',birthday:'Nana Adjei',houseparty:'Rooftop Friday',pool:'Splash Day',picnic:'Garden Sunday',graduation:'Esi Quaye',church:'Night of Praise',funeral:'Opanyin Yaw Boateng',concert:'Accra Live',festival:'Coast Festival',corporate:'Annual Awards',launch:'Volta One',conference:'Food Summit',gala:'Founders Dinner',school:'Prize Giving',charity:'Clean Water Fund',custom:'Old students reunion'};
 same(Object.keys(names).sort(),[...types].sort(),'every event has its own names');for(const p of types)same(Object.keys(names[p]).sort(),S.EVENTS[p].fields.map(f=>f[0]).sort(),p+' fields');
 const check=(s,D,title)=>{const m=S.masterMap(s,D),text=J(m);assert.equal(m.title,title);assert.equal(m.date,'Saturday 12 December 2026');assert.equal(m.place,'Palm Court, East Legon');for(const v of Object.values(D).filter(v=>!['2026-12-12','royal'].includes(v)))assert(text.includes(v),title+' shows '+v);
  assert(m.facts.concat(m.notes).every(([a,b])=>a&&b),'no blank rows');assert.equal(m.notes.length,4);assert(m.facts.some(f=>f[0]==='Theme style'&&f[1]==='Royal'));assert(S.setupRows(s).length>8);
  const link=S.encodeDetails(s,D),back=S.decodeDetails('#'+link);for(const k in D)assert.equal(back[k],['phone','decor','special','requests','notes'].includes(k)?undefined:D[k],k+' in the link');assert(!/98765|024/.test(link)&&link.endsWith('&end=1'));};
 for(const p of types)check(S.create(p),{...all,...names[p]},titles[p]);
 const b=S.create('birthday');assert(!J(S.masterMap(S.create('naming'),{baby:'Adwoa'}).moments).includes('Cake cutting'),'a naming has its own order');
 /* a custom event is called what the planner called it, everywhere */
 const c=S.create('custom');same([S.eventName(c,{}),S.eventName(c,{eventtitle:'Reunion'}),S.eventName(b,{eventtitle:'Reunion'})],['Custom event','Reunion','Birthday']);assert(!S.masterMap(c,{eventtitle:'Reunion'}).facts.some(f=>f[0]==='Event'));assert(S.budgetText(c,S.newBudget(),'Reunion').startsWith('Reunion budget for'));
 /* names of another event type stay out of the sheet and the link */
 assert(!J(S.masterMap(S.create('wedding'),{deceased:'Yaw'})).includes('Yaw')&&!S.encodeDetails(S.create('wedding'),{deceased:'Yaw',theme:'Gold'}).includes('Yaw'));
 /* empty, half filled and hostile details */
 for(const p of types){const m=S.masterMap(S.create(p),{});same([m.named,m.kicker,m.notes.length,m.any],[false,'',0,false]);assert.equal(m.title,S.EVENTS[p].label+' plan');same(m.facts.map(f=>f[0]),['Event','Guests']);same(m.facts[0][1],S.EVENTS[p].label);assert.equal(S.encodeDetails(S.create(p),{}),'')}
 assert.equal(S.masterMap(S.create('wedding'),{bride:'Ama'}).title,'Ama');same([S.masterMap(S.create('funeral'),{family:'Boateng family'})].map(m=>[m.title,m.kicker]),[['Boateng family','Funeral']]);
 assert(S.masterMap(b,{style:'custom',styleown:'Afro futurist'}).facts.some(f=>f[1]==='Afro futurist'));assert(!S.encodeDetails(b,{theme:'x',style:'royal',styleown:'old text'}).includes('old'));
 for(const raw of [null,5,'x',[],{bride:7,date:'2026-02-31',style:'__proto__',kind:'x',age:'<b>',evil:'1'}])same(S.cleanDetails(raw),{});
 same(S.cleanDetails({bride:'  A\n\u0000B  ',decor:'one\r\n\n\n two ',theme:'x'.repeat(500)}),{theme:'x'.repeat(80),bride:'A B',decor:'one\ntwo'});assert.equal(S.decodeDetails('#budget'),null);assert.equal(S.decodeDetails(''),null);
 assert.equal(S.decodeDetails('#'+S.encodeDetails(b,{celebrant:'Ama & <b>Kofi</b> #1 Jnr.'})).celebrant,'Ama & <b>Kofi</b> #1 Jnr.');
 /* checklists follow the event and its ticks */
 same(S.setupRows({...S.create('funeral'),checks:['stage']}).filter(r=>r.done).map(r=>r.label),['Coffin area, portrait and wreaths in place']);
 const v=S.vendorList({...S.create('wedding'),vendors:['toilets','dj']});same(v.filter(r=>r.done).map(r=>r.label),['DJ and sound','Mobile toilets']);assert(v.some(r=>r.label==='Caterer'&&!r.done)&&v[0].done);
 same(S.swatches(S.create('wedding')).map(c=>[c.name,c.hex]),[['Ivory','#F3EAD8'],['White','#FFFFFF'],['Gold','#D4A84B']]);
 same(S.swatches(S.create('funeral')).map(c=>c.name),['Black','Off white','Red']);
 /* names never reach the query, which servers log */
 assert(!S.encode({...S.create('wedding'),...all,...names.wedding}).includes('Ama'));
 const js=read('event-day-simulator.js'),build=js.slice(js.indexOf('function sheet(q)'),js.indexOf('const printSheet')),page=read('event-day-simulator.html'),print=read('event-day-simulator.css').split('@media print')[1],at=x=>{const i=build.indexOf(x);assert(i>0,x);return i};
 const order=['textContent: cover.title','[cover.date, cover.place]','cover.facts.filter','totalsBlock("Budget summary")','pairs("present-notes", cover.notes)','className: "present-views"','table("Layout details"','cover.moments','checks("Vendors"','checks("Setup checklist"','budgetSheet()'].map(at);same(order,[...order].sort((a,b)=>a-b),'cover first, then details, then budget');
 assert.equal((build.match(/innerHTML/g)||[]).length,1,'only the floor plan is markup');assert(/\.present-more \{[^}]*break-before: page/.test(print));
 assert(!/shareUrl = [^\n]*encode\(/.test(js),'no plan state in a shared address');for(const k of Object.keys(all))assert(page.includes(`data-detail="${k}"`),k+' has a field');assert(/id="master"[^>]*data-clarity-mask="True"/.test(page)&&/id="map-head" data-clarity-mask="True"/.test(page));
 for(const id in S.THEMES)assert(page.includes(`<option value="${id}">${S.THEMES[id]}</option>`),id);
}
// 360 motion: autoplay, pause, momentum, eased zoom, and the same numbers as the rig builder.
{
 const m=S.motion,run=(v,n,o)=>{for(let i=0;i<n;i++)m.step(v,1/60,o);return v},rig=read('rig.js');
 for(const n of ['yaw+=dt*.16','exp(-dt*3.4)'])assert(rig.includes(n),'rig.js still has '+n);
 let v=m.start(false);assert(m.playing(v));const y=v.yaw,c=v.clock;run(v,60);near(v.yaw-y,.16,'one second of slow turn',.001);near(v.clock-c,1,'people and light move',.001);
 m.toggle(v);assert(!m.playing(v));let was=J(v);run(v,60);assert.equal(J(v),was,'pause stops everything');m.toggle(v);assert(m.playing(v)&&v.spin&&v.live);
 v=m.start(true);assert(!m.playing(v),'reduced motion starts still');was=J(v);run(v,60);assert.equal(J(v),was);m.toggle(v);assert(m.playing(v),'and can still be played');
 v=m.start(true);for(let i=0;i<6;i++)m.drag(v,.05,0,1/60);assert(v.vel>1&&v.vel<=6);const held=v.yaw;run(v,10,{held:true});assert.equal(v.yaw,held,'a held finger holds the view');const speed=v.vel;run(v,20);assert(v.yaw>held&&v.vel<speed&&v.vel>0,'momentum fades');near(v.vel,speed*Math.exp(-3.4/3),'rig builder decay',.001);run(v,300);assert.equal(v.vel,0);assert(!m.turning(v),'and the loop can rest');
 m.drag(v,0,99,1);assert.equal(v.pitch,1.45);m.drag(v,0,-99,1);assert.equal(v.pitch,.05);
 v=m.start(true);v.zoomTo=15;m.step(v,1/60);assert(v.dist<30&&v.dist>15,'zoom eases');run(v,120);assert.equal(v.dist,15);v.goal=[2,1];run(v,120);same([v.yaw,v.pitch,v.goal],[2,1,null]);
 v.fly={from:{t:[0,0,0],yaw:2,pitch:1,dist:15},to:{t:[4,5,1],yaw:0,pitch:.5,dist:9},at:0,time:.9};run(v,70);same([v.t,v.yaw,v.dist,v.fly],[[4,5,1],0,9,null],'camera flight lands');
 for(const M of S.PRESETS.funeral.moments)assert.equal(S.liveliness({...S.create('funeral'),moment:M.id}).sweep,0,'no moving beams at a funeral');assert(S.liveliness({...w0(),moment:'party'}).sweep>1);function w0(){return S.create('wedding')}
}
// Event types: each one the planner asked for is its own plan, on a scene that exists.
{
 for(const id of 'wedding traditional engagement naming anniversary graduation babyshower bridal birthday houseparty pool picnic funeral church concert festival corporate launch conference gala school charity custom'.split(' '))assert(S.SCENES[id]&&S.EVENTS[id],id);
 assert.equal(types.length,23);for(const p of presets)assert(S.SCENES[p]&&S.create(p).type===p&&S.create(p).preset===p,p+' is still itself');
 const all=types.map(t=>S.create(t));assert.equal(new Set(all.map(s=>J(S.budgetLines(s).filter(l=>l.on).map(l=>[l.id,l.qty,l.unit])))).size,types.length,'budgets differ');assert.equal(new Set(all.map(s=>S.EVENTS[s.type].label)).size,types.length);
 for(const s of all){
  const E=S.SCENES[s.type],M=S.metrics(s),T=S.budgetTotals(s);assert(S.PRESETS[E.base]&&s.preset===E.base&&E.group,s.type);
  same(S.clashes(s).map(p=>p.map(e=>e.label)),[],s.type+' overlaps');assert(M.provided>=s.guests&&!M.over,s.type+' seats');assert(!S.risks(s).some(r=>r.level==='high'),s.type+' '+ids(s));
  for(const m of E.moments){assert(m.copy.length>20&&m.focus.some(k=>find(s,k)),s.type+' '+m.id);for(const k in m.crowd)assert(find(s,k),s.type+' '+m.id+' people stand at '+k);assert(S.momentLines({...s,moment:m.id},S.budgetLines(s)).length,s.type+' '+m.id+' has a cost')}
  assert.equal(new Set(E.moments.map(m=>J([S.beams({...s,moment:m.id}),S.people({...s,moment:m.id}).length]))).size,E.moments.length,s.type+' moments look different');
  assert(T.total>0&&S.recommend(s).price>0);same(bare(S.decode(S.encode(s))),bare(s),s.type+' link');assert(!/NaN|undefined|Infinity/.test(S.planSvg(s)+J(S.solids(s))),s.type);
 }
 assert(find(S.create('pool'),'pool')&&S.budgetLines(S.create('pool')).some(l=>l.id==='lifeguard'&&l.on&&l.pri==='must'),'a pool has a lifeguard');assert(find(S.create('launch'),'display'));assert(find(S.create('concert'),'stage'));assert(S.recommend(S.create('concert')).id.startsWith('concert-'));
 /* changing type on a page that already has people and vendors keeps what the planner chose */
 const n=S.change(S.create('wedding',{vendors:['dj']}),{type:'pool'});same([n.type,n.preset],['pool','birthday']);same(n.vendors,['dj']);
 assert.equal(S.decode('p=nope').type,'wedding');assert.equal(S.decode('p=birthday').type,'birthday','old links still open');
}
// Target budget: the plan fits itself, and nothing the planner typed or ticked is touched.
{
 const B=S.newBudget,line=(s,id,b)=>S.budgetLines(s,b).find(l=>l.id===id),tot=(s,b)=>S.budgetTotals(s,b).total;
 for(const p of types){const s=S.create(p),full=tot(s,B()),must=S.budgetLines(s).filter(l=>l.on&&l.pri==='must').map(l=>l.id);
  same(S.fitBudget(s,B()).fit,B().fit,p+' no target, no change');same(S.fitBudget(s,{...B(),target:full}).fit,B().fit,p+' already fits');
  for(const k of [.8,.6,.3]){const target=Math.round(full*k),[n,b]=S.fitPlan(s,{...B(),target}),t=tot(n,b);assert(t<=full);if(k===.8)assert(t<=target,p+' fits 80%');
   for(const id of must)assert(line(n,id,b).on,p+' keeps '+id);
   if(t>target)assert(!S.budgetLines(n,b).some(l=>l.on&&l.pri==='opt'&&!l.own&&!['generator','fuel'].includes(l.id)),p+' has nothing optional left when it cannot fit');
   else for(const id of b.fit.off.filter(id=>id!=='booth')){const back={...b,fit:{...b.fit,off:b.fit.off.filter(x=>x!==id)}};assert(tot(n,back)>target,p+' '+k+' '+id+' was cut for nothing')}
   same(b.edits,{},p+' a fit never writes into your prices');
   const[n2,b2]=S.fitPlan(n,{...b,target:0});assert.equal(tot(n2,b2),full,p+' full plan comes back');assert.equal(S.clashes(n2).length,0)}}
 const w=S.create('wedding'),mine={...B(),target:70000,edits:{catering:{unit:210,qty:140},drone:{on:true},decor:{unit:15000},cake:{on:false}}},b=S.fitBudget(w,mine);
 same(b.edits,mine.edits);same([line(w,'catering',b).qty,line(w,'catering',b).unit,line(w,'decor',b).unit,line(w,'drone',b).on,line(w,'cake',b).on],[140,210,15000,true,false],'typed prices and ticks survive');for(const id of ['catering','decor','drone','cake'])assert(!b.fit.off.includes(id)&&!(id in b.fit.tier),id);assert(b.fit.off.length>0);
 const chosen=S.fitBudget(w,{...B(),target:60000,pkg:'wedding-luxury'});assert(!chosen.fit.pkg&&S.packageFor(w,chosen).id==='wedding-luxury'&&line(w,'light',chosen).on,'a package you picked stays');
 assert(!S.fitBudget(w,{...B(),target:70000,edits:{photo:{pri:'must'}}}).fit.off.includes('photo'),'your own must have is kept');
 /* a simpler version never drops under what the item really costs */
 same([S.levelPrice(100,.75),S.levelPrice(100,.75,[90,200]),S.levelPrice(100,1.25,[90,110]),S.levelPrice(100,1)],[75,90,110,100]);
 for(const p of types)for(const l of S.budgetLines(S.create(p),{...B(),tier:Object.fromEntries(Object.keys(S.LEVELS).map(k=>[k,.75]))}))if(l.range&&l.full>=l.range[0])assert(l.unit>=l.range[0],p+' '+l.id);
 /* the difference follows every tick */
 const at=(target,edits={})=>{const b={...B(),target,edits};return S.deviation(b,S.budgetTotals(w,b))},full=tot(w,B());same([at(0).state,at(full).state,at(full+500).state,at(full-500).state],['none','even','under','over']);assert.equal(at(full-500).short,'GH₵500 over');assert(at(full,{cake:{on:false}}).state==='under'&&at(full,{band:{on:true}}).state==='over');
 /* the budget saved on the device comes back with its fit, and a damaged one cannot break it */
 const saved={...S.fitPlan(w,{...B(),target:80000})[1],auto:false,tier:{cake:.75}};same(S.cleanBudget(JSON.parse(J(saved))),saved);
 const junk=S.cleanBudget({fit:{off:['nope',5,'cake'],tier:{cake:9,x:1},booth:[1,'a',2],pkg:7},tier:{__proto__:1,cake:'x'},auto:'yes',edits:{cake:{pri:'huge'}}});same([junk.fit.off,junk.fit.tier,junk.fit.booth,junk.fit.pkg,junk.tier,junk.auto,junk.edits],[['cake'],{},null,'',{},true,{}]);
 assert(!/fit|tier|80000/.test(S.encode(w)));
}
// Suggestions: labelled, in a sensible order, honest about the amount, and one tap away.
{
 const rank={opt:0,nice:1,must:2};same(S.PRI,{must:'Must have',nice:'Nice to have',opt:'Optional'});let cuts=0,adds=0;
 for(const p of types){const s=S.create(p),full=S.budgetTotals(s).total;for(const target of [Math.round(full*.7),full+20000]){
  const b={...S.newBudget(),target},T=S.budgetTotals(s,b),list=S.ideas(s,b),cut=T.left<0;assert(list.length>=3,p+' has ideas');cut?cuts++:adds++;
  assert.equal(new Set(list.map(i=>i.key+i.value)).size,list.length);
  list.forEach((i,n)=>{assert(S.PRI[i.pri]&&i.title,p);assert(cut?i.change<0:i.change>0&&i.change<=T.left,p+' '+i.title);if(n)assert(cut?rank[list[n-1].pri]<=rank[i.pri]:rank[list[n-1].pri]>=rank[i.pri],p+' order');
   const before=J([s,b]),[s2,b2]=S.applyIdea(s,b,i);near(S.budgetTotals(s2,b2).total-T.total,i.change,p+' '+i.title);assert.equal(J([s,b]),before,'the old plan is untouched, so undo works');if(cut&&i.op==='off')assert(i.pri!=='must',p+' never drops a must have')});}
 }
 assert(cuts===23&&adds===23);same(S.ideas(S.create('wedding'),S.newBudget()),[],'no target, no ideas');
 const w=S.create('wedding'),typed={...S.newBudget(),target:60000,edits:{catering:{unit:400}}};assert(!S.ideas(w,typed).some(i=>i.op==='tier'&&i.id==='catering'),'a typed price is not offered a simpler version');
 const[noBooth,bb]=S.applyIdea(w,typed,{op:'off',id:'booth'});assert(!find(noBooth,'booth')&&bb.edits.booth.on===false,'the photo booth leaves the floor too');
 const f=S.fitPlan(w,{...S.newBudget(),target:80000}),P=S.prioritySummary(...f),T=S.budgetTotals(...f);same(P.rows.map(r=>r.label),['Must have','Nice to have','Optional']);near(P.rows.reduce((n,r)=>n+r.total,0),T.items,'priorities add up to the items');assert(P.out.length>0&&P.rows[0].count>0);assert(S.fitReport(...f).any);
 const js=read('event-day-simulator.js');for(const x of ['present-pris','Left out of this plan'])assert(js.includes(x),'the PDF has '+x);
}
// Page contract.
{
 const page=read('event-day-simulator.html'),js=read('event-day-simulator.js'),sheet=read('event-day-simulator.css'),main=page.match(/<main[\s\S]*<\/main>/)[0];
 for(const[,id]of js.matchAll(/\$\("([a-z0-9-]+)"\)/g))assert(page.includes(`id="${id}"`),'missing #'+id);
 const all=[...page.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(all).size,all.length,'duplicate ids');
 for(const[n,t]of[['html',page],['js',js],['css',sheet]])assert(!/[—–]|&[mn]dash;|\\u201[34]/.test(t),'no em or en dashes in '+n);
 assert(!/type="time"|start time|\bstarts? at\b|\b\d{1,2}:\d{2}\s*(am|pm)?\b|\b\d{1,2}\s?(am|pm)\b/i.test(main+js.replace(/https?:\S+/g,'')),'no start time or clock');
 for(const id of ['guests','f-guests','g-seating','g-budget','play','budget','b-target','b-cont','b-svc','b-deposit','b-paid','b-reset','b-wa','b-print'])assert(page.includes(`id="${id}"`),id);
 /* budget first, then the event, then the people, all above the 360 view */
 const order=['id="f-target"','id="f-type"','id="f-guests"','id="g-total"','id="sim-canvas"','id="match"','id="budget"'].map(x=>{const i=page.indexOf(x);assert(i>0,x);return i});same(order,[...order].sort((a,b)=>a-b),'set up order');
 assert.equal((page.match(/data-guests min="10" max="5000"/g)||[]).length,3,'guests editable in three places');assert(!/data-guest-set|data-preset=|role="tab"/.test(page),'chips and tabs became one row and dropdowns');
 for(const id of ['f-type','f-moment','f-cam','f-venue','f-canopy','f-seating','add-kind'])assert(new RegExp(`<select id="${id}"`).test(page),id+' is a dropdown');
 /* every step has a plain name and a live summary, opens on its own, and keeps its heading outside the summary */
 const steps=[...page.matchAll(/<details class="step[^"]*" id="([^"]+)"([^>]*)><summary><span class="step-name">([^<]+)<\/span><span class="step-sum" id="([^"]+)"><\/span><\/summary>/g)];
 same(steps.map(m=>m[1]),['s-plan','match','s-space','s-seating','s-decor','s-items','s-checks','budget','master','package','share']);assert.equal((page.match(/class="step[ "]/g)||[]).length,steps.length,'every step has the same markup');
 same(steps.filter(m=>/\bopen\b/.test(m[2])).map(m=>m[1]),['s-plan','match'],'floor plan and budget summary start open, details start closed');assert(!/<details[^>]*\sname=/.test(page)&&js.includes('START = ["s-plan", "match"]'),'sections never close each other');for(const m of steps){assert(m[3].length>8&&m[4].startsWith('sum-'),m[1]);assert(page.includes(`>${m[3]}</h2><details class="step`),m[1]+' heading')}
 assert(!/<summary>(?:(?!<\/summary>)[\s\S])*<h[1-6]/.test(main),'no heading inside a summary');
 for(const id of ['guests','match','budget','master'])assert(new RegExp(`id="${id}"[^>]*data-clarity-mask="True"`).test(page),id+' is masked');
 assert(!/pink/i.test(sheet+main)&&/id="b-wa"[^>]*href="https:\/\/wa\.me\/"/.test(page),'budget message is empty until it is asked for');
 assert(!/rig\.js/.test(page),'the old sample stage is gone');assert(js.includes('fetch("/pickup/api/vendor-resources"')&&js.includes('showme-vendor-access'),'vendor gate');
 for(const m of page.matchAll(/https:\/\/wa\.me\/(\d+)/g))assert.equal(m[1],'13364572361');assert(js.includes('wa.me/13364572361'));
 assert(page.includes('<link rel="canonical" href="https://rentals.showmeworld.app/event-day-simulator">'));
 const faq=JSON.parse(page.match(/ld\+json">(.*?)<\/script>/)[1])['@graph'].find(g=>g['@type']==='FAQPage').mainEntity;for(const q of faq)assert(main.includes(`<summary>${q.name}</summary><p>${q.acceptedAnswer.text}</p>`),q.name);
 assert(read('sitemap.xml').includes('/event-day-simulator<'));assert(read('llms.txt').includes('/event-day-simulator'));
 for(const f of ['index.html','vendors.html','vendor-resources.html'])assert(read(f).includes('href="/event-day-simulator"'),f);
}
// Link preview: its own picture, right size, same words everywhere.
{
 const page=read('event-day-simulator.html'),meta=k=>page.match(new RegExp(`<meta (?:property|name)="${k}" content="([^"]*)">`))?.[1],img='https://rentals.showmeworld.app/assets/og-event-simulator.jpg?v=2';
 assert(meta('og:image')===img&&meta('twitter:image')===img&&meta('twitter:card')==='summary_large_image');for(const k of ['title','description','image:alt'])assert(meta('og:'+k)&&meta('og:'+k)===meta('twitter:'+k)&&!/\u2014/.test(meta('og:'+k)),k);
 const b=fs.readFileSync(new URL('../assets/og-event-simulator.jpg',import.meta.url));let i=2;while(!(b[i+1]>=0xC0&&b[i+1]<=0xC2))i+=2+b.readUInt16BE(i+2);assert.deepEqual([b.readUInt16BE(i+7),b.readUInt16BE(i+5)],[1200,630]);assert(b.length<300000,'small enough for WhatsApp');
}
// Short links and the unlock step: what a link may show, one word for the source, and what waits behind the form.
{
 const page=read('event-day-simulator.html'),js=read('event-day-simulator.js'),priv=read('privacy.html'),D={bride:'Ama',groom:'Kofi',date:'2027-02-20',place:'Test Hall',phone:'0240000000',notes:'secret note',requests:'secret request',special:'secret special',decor:'secret decor',theme:'Gold'};
 for(const t of types){const s=S.create(t),p=S.publicPlan(s,D);assert(!/secret|0240000000/.test(J(p)),t+' keeps private words');same(bare(S.decode(p.query)),bare(s),t+' reopens');same(Object.keys(p).sort(),['details','query','title','type'])}
 const w=S.publicPlan(S.create('wedding'),D,true),off=S.publicPlan(S.create('wedding'),D);assert.equal(w.title,'Ama & Kofi');same(w.details,{date:'2027-02-20',place:'Test Hall',theme:'Gold',bride:'Ama',groom:'Kofi'});same([off.title,off.details],['',{}]);assert.equal(S.publicPlan(S.create('wedding'),{}).title,'');assert(!/checked/.test(page.match(/<input type="checkbox" id="share-names"[^>]*>/)[0]));
 same([['','whatsapp'],['https://l.instagram.com/x?private=1',''],['https://www.google.com/',''],['https://web.whatsapp.com/',''],['https://rentals.showmeworld.app/vendors',''],['https://shop.example/',''],['',''],['','constructor']].map(([r,u])=>S.arrivedFrom(r,u,'rentals.showmeworld.app')),['whatsapp','social','search','whatsapp','site','other','direct','direct']);
 assert(/^\/simulator \/event-day-simulator 301$/m.test(read('_redirects')),'short address');assert(!/\/plan\/|\/p\//.test(read('sitemap.xml')),'saved plans are not listed');
 /* every way out goes through the unlock step */
 for(const id of ['b-print','map-print','print','shared-print','map-present','shared-own'])assert(new RegExp(`\\$\\("${id}"\\)\\.addEventListener\\("click", \\(\\) => guard\\(`).test(js),id+' is guarded');
 for(const k of ['copy','native','save','quotecopy'])assert(js.includes(`shareLink("${k}"`),k);assert(js.includes('if (!member && !q) return lockedSheet();'),'the browser menu cannot print the full budget first');
 const full=page.slice(page.indexOf('class="member-only"'),page.indexOf('id="master-title"'));for(const id of ['b-groups','b-own','b-csv','b-copy','b-wa','b-print','v-save'])assert(full.includes(`id="${id}"`),id+' is inside the full budget');
 for(const id of ['gf-name','gf-phone','gf-email','gf-role','gf-date','gf-consent','gu-phone','gu-email'])assert(new RegExp(`<label[^>]*>(?:(?!</label>)[\\s\\S])*id="${id}"`).test(page)&&page.includes(`id="${id}-err"`),id+' has a label and an error');
 assert(!/(?:^|[^_])checked/.test(page.match(/<input id="gf-consent"[^>]*>/)[0]),'consent is never ticked for you');assert(page.includes('id="gf-website"')&&page.includes('href="/privacy#simulator"')&&priv.includes('id="simulator"'));
 assert(!/not sent to ShowMe|never sent anywhere|needs no account/.test(page),'old privacy claims are gone');assert(!/api\("action"[^\n]*(?:budget|target)/.test(js));
}
// Print and share: print starts inside the tap, a print never changes the page, and every button answers.
{
 const page=read('event-day-simulator.html'),js=read('event-day-simulator.js'),css=read('event-day-simulator.css'),between=(a,b)=>{const i=js.indexOf(a),j=js.indexOf(b,i);assert(i>0&&j>i,a);return js.slice(i,j)};
 for(const[id,say]of[['b-print','b-say'],['map-print','map-say'],['print','share-say'],['q-print','q-say'],['present-print','present-say']]){
  const h=js.match(new RegExp(`\\$\\("${id}"\\)\\.addEventListener\\("click", (.*?)\\);\\n`))?.[1];assert(h&&h.includes(`printSheet("${say}")`),id+' prints and answers beside itself');assert(!/async|await|then\(|setTimeout/.test(h),id+' never waits before print');
  assert(new RegExp(`id="${id}" data-pdf`).test(page)&&new RegExp(`id="${say}" role="status"`).test(page),id);}
 assert(!/\bawait\b|\basync\b/.test(between('function shoot()','let before = null')),'the sheet is built without waiting');
 const go=between('const printSheet','addEventListener("beforeprint"');assert(go.indexOf('print();')>0&&!/await|requestAnimationFrame/.test(go.slice(0,go.indexOf('print();')))&&go.indexOf('print();')<go.indexOf('setTimeout'),'print comes first, the check comes later');
 assert(!js.includes('delete document.body.dataset.print')&&js.split('showModal').length===2&&js.includes('gate.showModal()'),'nothing on the page changes for a print, and only the unlock window is modal');assert(/@media screen \{ html:has\(\.present\[open\]\)/.test(css),'the scroll lock never reaches paper');
 assert(!/\$\("[a-z-]*wa"\)\.addEventListener\("click"|currentTarget\.href/.test(js),'no WhatsApp address is changed during a tap');
 for(const id of ['b-wa','share-wa','ask-wa','q-wa'])assert(js.includes(`$("${id}").href = "https://wa.me/`)&&new RegExp(`id="${id}" data-own-wa`).test(page),id);
 for(const id of ['share-link','b-text','q-text','present-link'])assert(new RegExp(`<textarea class="share-link" id="${id}" rows="\\d" readonly aria-label="[^"]+" hidden>`).test(page),id+' is a readable fallback');
 assert(!/opacity:0/.test(js),'no invisible copy box');assert(/event-day-simulator\.css\?v=16/.test(page)&&/event-day-simulator\.js\?v=13/.test(page),'new asset versions');
}
console.log('PASS: package parity, preset scenes, seating maths and layouts, venues, canopies, decor and own colours, risks, element controls, one scene in two views, guest number, budget maths and privacy, target fit, suggestions and priorities, 23 event types, event master map, 360 motion, link round trip and bad input, page contract, print and share, short links and the unlock step.');
