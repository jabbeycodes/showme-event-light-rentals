import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../conversion-events.js',import.meta.url),'utf8');
function loaded(path,{gpc=false,dnt='0',origin='https://rentals.showmeworld.app',referrer='',search='',prerendering=false,broken=false}={}){
 const handlers={},requests=[];const window={addEventListener:(event,handler)=>(handlers[event]??=[]).push(handler)};
 const location={pathname:path,origin,search};
 vm.runInNewContext(source,{window,navigator:{globalPrivacyControl:gpc,doNotTrack:dnt},location,URL,URLSearchParams,fetch:(url,init)=>{if(broken)throw new Error('blocked');requests.push({url,init,body:JSON.parse(init.body)});return Promise.resolve({ok:true})},document:{referrer,prerendering,addEventListener:(event,handler)=>(handlers[event]??=[]).push(handler)}});
 const fire=(type,e)=>{for(const cb of handlers[type]||[])cb(e)};
 const link=(href,attrs={})=>({id:attrs.id,hasAttribute:n=>!!attrs[n],getAttribute:()=>href});
 const click=(a,isTrusted=true)=>fire('click',{isTrusted,target:{closest:()=>a}});
 const input=(selector,isTrusted=true)=>fire('input',{isTrusted,target:{closest:s=>s===selector?{}:null}});
 const sim=detail=>fire('showme:sim',{detail});
 // arrivals are counted on load, so each check below starts after them
 const loads=requests.splice(0);
 return{requests,loads,click,input,link,fire,window,sim};
}
const names=list=>Array.from(list,x=>x.body.event);const all=[];
const h=loaded('/');h.click(h.link('/full-service-booking?package=secret'));h.click(h.link('https://wa.me/233999999999?text=private%20phone'));h.click(h.link('tel:233999999999'));h.click(h.link('/vendors#register'));h.input('form[data-wa-form]');h.input('form[data-wa-form]');h.click(h.link('https://wa.me/233999999999?text=untrusted'),false);h.fire('submit',{isTrusted:true,target:{matches:()=>true}});
assert.deepEqual(h.requests.map(x=>x.body.event),['booking_cta','whatsapp_click','call_click','vendor_cta','quote_start','whatsapp_click']);
const b=loaded('/full-service-booking');b.input('#bookForm');b.input('#bookForm');assert.deepEqual(b.requests.map(x=>x.body.event),['quote_start']);
const v=loaded('/vendors');v.input('#vendorForm');v.click(v.link('https://chat.whatsapp.com/mock-secret',{id:'v-group'}));assert.deepEqual(v.requests.map(x=>x.body.event),['vendor_join_start','vendor_group_click']);
// Public WhatsApp invitation clicks need no form submission and emit only the coarse event.
for (const [path,surface] of [['/','home'],['/vendors','vendor'],['/vendor-resources','vendor']]) {
 const x=loaded(path), attrs={'data-community-join':true};
 x.click(x.link('https://chat.whatsapp.com/mock-secret',attrs));
 x.click(x.link('https://chat.whatsapp.com/mock-secret',attrs),false);
 x.click(x.link('https://chat.whatsapp.com/mock-secret'));
 x.click(x.link('https://chat.whatsapp.com.evil.test/mock-secret',attrs));
 assert.deepEqual(x.requests.map(r=>r.body),[{event:'vendor_group_click',surface}]);all.push(...x.requests);
}
const d=loaded('/vendor-directory');d.window.showmeTrack('vendor_contact',{phone:'private'});assert.equal(d.requests[0].body.event,'vendor_contact');
const p=loaded('/wedding-budget-calculator-ghana');p.window.showmeTrack('wedding_budget_preset',{name:'private',value:900});p.window.showmeTrack('wedding_budget_preset');assert.equal(p.requests.length,1);
for(const path of ['/pickup','/pickup-form','/pickup/t/secret','/pickup-admin','/pickup-admin/metrics','/privacy','/terms','/unknown-123']){const x=loaded(path);x.click(x.link('https://wa.me/233999999999'));x.input('#bookForm');assert.equal(x.requests.length,0,path);}
for(const mode of [{gpc:true},{dnt:'1'},{origin:'https://preview.example.test'}]){const x=loaded('/',mode);x.click(x.link('tel:233999999999'));assert.equal(x.requests.length,0);}
for(const req of [...h.requests,...b.requests,...v.requests,...d.requests,...p.requests]){
 assert.deepEqual(Object.keys(req.body).sort(),['event','surface']);assert.equal(req.url,'/pickup/api/conversion-event');assert.equal(req.init.credentials,'omit');assert.equal(req.init.referrerPolicy,'no-referrer');assert(!/secret|private|233999|\?/.test(req.init.body));
}
// One page view on every counted page, with its broad section.
for(const [path,surface] of [['/','home'],['/packages','pricing'],['/full-service-booking','booking'],['/vendors','vendor'],['/contact','contact'],['/par-light-rental-accra','equipment'],['/event-planning-ghana','planning'],['/event-rentals-accra','events'],['/event-day-simulator','simulator'],['/event-day-simulator.html','simulator']]){
 const x=loaded(path);assert.deepEqual(x.loads.map(r=>[r.body.event,r.body.surface]),[['page_view',surface],['src_direct',surface]],path);all.push(...x.loads);}
for(const path of ['/pickup','/pickup-form','/pickup/t/secret','/pickup-admin','/pickup-admin/metrics','/privacy','/terms','/unknown-123'])assert.equal(loaded(path).loads.length,0,path);
for(const mode of [{gpc:true},{dnt:'1'},{origin:'https://preview.example.test'}]){const x=loaded('/event-day-simulator',{...mode,referrer:'https://www.google.com/'});x.sim('sim_view');x.sim('sim_print');assert.equal(x.loads.length+x.requests.length,0);}
// The way people arrive becomes one fixed word.
for(const [referrer,want] of [['https://www.google.com/search?q=secret','src_search'],['https://www.google.com.gh/','src_search'],['https://www.google.co.uk/','src_search'],['https://duckduckgo.com/','src_search'],['https://l.instagram.com/?u=secret','src_social'],['https://m.facebook.com/private','src_social'],['https://t.co/secret','src_social'],['android-app://com.whatsapp/','src_whatsapp'],['https://web.whatsapp.com/','src_whatsapp'],['https://wa.me/233999999999','src_whatsapp'],['https://mail.google.com/','src_other'],['https://google.com.evil.test/','src_other'],['https://notfacebook.com/private','src_other'],['','src_direct'],['not a url','']]){
 const x=loaded('/event-day-simulator',{referrer});assert.deepEqual(names(x.loads),want?['page_view',want]:['page_view'],referrer);all.push(...x.loads);}
assert.deepEqual(names(loaded('/packages',{referrer:'https://rentals.showmeworld.app/?name=secret'}).loads),['page_view'],'moving between our own pages is not an arrival');
for(const [source,want] of [['Google','utm_search'],['ig','utm_social'],['whatsapp','utm_whatsapp'],['newsletter','utm_email'],['qr','utm_print'],['Ama-private-secret','utm_other'],['constructor','utm_other']]){
 const x=loaded('/event-day-simulator',{search:'?bride=secret&target=90000&date=2027-02-20&utm_source='+source+'&utm_campaign=private'});assert.deepEqual(names(x.loads),['page_view','src_direct',want],source);all.push(...x.loads);}
{const x=loaded('/',{prerendering:true});assert.equal(x.requests.length+x.loads.length,0);x.fire('prerenderingchange',{});assert.deepEqual(names(x.requests),['page_view','src_direct'],'a page loaded ahead of time counts when it is opened');}
// The simulator: fixed words only, view and start once, everything else ignored.
{const x=loaded('/event-day-simulator');
 for(const e of ['sim_view','sim_view','sim_start','sim_start','sim_share_whatsapp','sim_share_copy','sim_share_native','sim_pdf','sim_print','whatsapp_click'])x.sim(e);
 for(const e of ['sim_booking_click','page_view','src_search','call_click','sim_print GHS 90000','',null,undefined,7,['sim_print'],{event:'sim_print',budget:90000,name:'Ama private'},{toString:()=>'sim_print'}])x.sim(e);
 assert.deepEqual(names(x.requests),['sim_view','sim_start','sim_share_whatsapp','sim_share_copy','sim_share_native','sim_pdf','sim_print','whatsapp_click']);all.push(...x.requests);x.requests.length=0;
 const inSim=href=>({...x.link(href),closest:s=>s==='#sim'?{}:null});
 x.click(inSim('/full-service-booking?package=secret'));x.click(inSim('/packages'));x.click(inSim('/vendors#register'));x.click(x.link('/packages'));x.click(x.link('/full-service-booking'));x.click(inSim('/packages'),false);
 x.click(x.link('https://wa.me/?text=Ama%20private%2090000',{'data-own-wa':true}));
 assert.deepEqual(names(x.requests),['sim_booking_click','booking_cta','sim_booking_click','vendor_cta','booking_cta']);all.push(...x.requests);}
{const x=loaded('/');x.sim('sim_print');assert.equal(x.requests.length,0,'only the simulator page can count simulator events');}
{const x=loaded('/event-day-simulator',{broken:true});x.sim('sim_print');x.click(x.link('/packages'));assert.equal(x.requests.length,0,'a blocked counter never throws');}
for(const r of all){assert.deepEqual(Object.keys(r.body).sort(),['event','surface']);assert(/^[a-z_]+$/.test(r.body.event)&&/^[a-z]+$/.test(r.body.surface));assert(!/secret|private|ama|budget|name|date|90000|2027|\?|\/|\./i.test(r.init.body),r.init.body);assert.equal(r.init.credentials,'omit');assert.equal(r.init.referrerPolicy,'no-referrer');assert.equal(r.init.keepalive,true);}
// What the simulator page can say: a plain fixed word each time, never a value from the plan.
{const read=n=>fs.readFileSync(new URL('../'+n,import.meta.url),'utf8'),js=read('event-day-simulator.js');
 assert.equal((js.match(/showme:sim/g)||[]).length,1);const calls=[...js.matchAll(/(?<![\w.$"-])count\(([^)]*)\)/g)].map(m=>m[1]);
 assert(calls.length>=6&&calls.every(c=>c==='what'||/^"sim_[a-z_]+"$/.test(c)),calls.join());
 for(const f of fs.readdirSync(new URL('..',import.meta.url)).filter(f=>f.endsWith('.html'))){const v=read(f).match(/conversion-events\.js[^"]*/g);if(v)assert.deepEqual(v,['conversion-events.js?v='+(['index.html','vendors.html','vendor-resources.html'].includes(f)?'3':'2')],f);}
}
console.log('PASS: page views, broad sources, simulator events, event allowlist, one start per page, no form values/queries/IDs, protected routes, GPC/DNT, registered and public group links.');
