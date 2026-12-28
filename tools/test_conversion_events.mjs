import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../conversion-events.js',import.meta.url),'utf8');
function loaded(path,{gpc=false,dnt='0',origin='https://rentals.showmeworld.app'}={}){
 const handlers={},requests=[];const window={};
 const location={pathname:path,origin};
 vm.runInNewContext(source,{window,navigator:{globalPrivacyControl:gpc,doNotTrack:dnt},location,URL,fetch:(url,init)=>{requests.push({url,init,body:JSON.parse(init.body)});return Promise.resolve({ok:true})},document:{addEventListener:(event,handler)=>(handlers[event]??=[]).push(handler)}});
 const fire=(type,e)=>{for(const cb of handlers[type]||[])cb(e)};
 const link=(href,attrs={})=>({id:attrs.id,hasAttribute:n=>!!attrs[n],getAttribute:()=>href});
 const click=(a,isTrusted=true)=>fire('click',{isTrusted,target:{closest:()=>a}});
 const input=(selector,isTrusted=true)=>fire('input',{isTrusted,target:{closest:s=>s===selector?{}:null}});
 return{requests,click,input,link,fire,window};
}
const h=loaded('/');h.click(h.link('/full-service-booking?package=secret'));h.click(h.link('https://wa.me/233999999999?text=private%20phone'));h.click(h.link('tel:233999999999'));h.click(h.link('/vendors#register'));h.input('form[data-wa-form]');h.input('form[data-wa-form]');h.click(h.link('https://wa.me/233999999999?text=untrusted'),false);h.fire('submit',{isTrusted:true,target:{matches:()=>true}});
assert.deepEqual(h.requests.map(x=>x.body.event),['booking_cta','whatsapp_click','call_click','vendor_cta','quote_start','whatsapp_click']);
const b=loaded('/full-service-booking');b.input('#bookForm');b.input('#bookForm');assert.deepEqual(b.requests.map(x=>x.body.event),['quote_start']);
const v=loaded('/vendors');v.input('#vendorForm');v.click(v.link('https://chat.whatsapp.com/mock-secret',{id:'v-group'}));assert.deepEqual(v.requests.map(x=>x.body.event),['vendor_join_start','vendor_group_click']);
const d=loaded('/vendor-directory');d.window.showmeTrack('vendor_contact',{phone:'private'});assert.equal(d.requests[0].body.event,'vendor_contact');
const p=loaded('/wedding-budget-calculator-ghana');p.window.showmeTrack('wedding_budget_preset',{name:'private',value:900});p.window.showmeTrack('wedding_budget_preset');assert.equal(p.requests.length,1);
for(const path of ['/pickup','/pickup-form','/pickup/t/secret','/pickup-admin','/pickup-admin/metrics','/privacy','/terms','/unknown-123']){const x=loaded(path);x.click(x.link('https://wa.me/233999999999'));x.input('#bookForm');assert.equal(x.requests.length,0,path);}
for(const mode of [{gpc:true},{dnt:'1'},{origin:'https://preview.example.test'}]){const x=loaded('/',mode);x.click(x.link('tel:233999999999'));assert.equal(x.requests.length,0);}
for(const req of [...h.requests,...b.requests,...v.requests,...d.requests,...p.requests]){
 assert.deepEqual(Object.keys(req.body).sort(),['event','surface']);assert.equal(req.url,'/pickup/api/conversion-event');assert.equal(req.init.credentials,'omit');assert.equal(req.init.referrerPolicy,'no-referrer');assert(!/secret|private|233999|\?/.test(req.init.body));
}
console.log('PASS: event allowlist, one start per page, no form values/queries/IDs, protected routes, GPC/DNT, private group links.');
