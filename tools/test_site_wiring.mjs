import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=n=>fs.readFileSync(new URL('../'+n,import.meta.url),'utf8');
const inline=(n,needle)=>[...html(n).matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes(needle));
const flush=()=>new Promise(r=>setImmediate(r));
class El{
 constructor(id=''){this.id=id;this.hidden=false;this.value='';this.textContent='';this.children=[];this.events={};this.dataset={};this.attrs={};this.style={};this.classList={add(){},remove(){},toggle(){}}}
 addEventListener(t,fn){(this.events[t]??=[]).push(fn)}
 append(...a){this.children.push(...a)} replaceChildren(...a){this.children=a}
 setAttribute(k,v){this.attrs[k]=v} removeAttribute(k){delete this.attrs[k]} hasAttribute(k){return k in this.attrs}
 focus(){this.focused=true} scrollIntoView(){this.scrolled=true} contains(){return false}
 get childElementCount(){return this.children.length}
}
{
 const els=new Map(),get=id=>{if(!els.has(id))els.set(id,new El(id));return els.get(id)},responses=[],requests=[];
 const response=(ok,body,redirected=false)=>({ok,redirected,json:async()=>body});
 responses.push(response(false,{}),response(true,{vendors:[]}),response(true,{vendors:[{business_name:'Demo Decor',category:'Decorator',area:'East Legon',services:'Wedding styling',whatsapp:'233200000000',instagram:'demo_fixture'},{business_name:'Demo Sound',category:'DJ and sound',area:'Tema',services:'PA'}]}),response(true,{}));
 const ctx={document:{getElementById:get,createElement:()=>new El()},window:{},addEventListener(){},fetch:async(url,init)=>{requests.push({url,init});return responses.shift()},URL,encodeURIComponent};
 vm.runInNewContext(inline('vendor-directory.html','async function loadDirectory'),ctx);await flush();
 assert(!get('d-error').hidden && get('d-empty').hidden,'server failure must not imply zero vendors');
 await get('d-retry').onclick();assert(!get('d-empty').hidden && get('d-error').hidden,'successful zero response must show honest onboarding state');
 await get('d-retry').onclick();assert(!get('d-finder').hidden && get('d-list').children.length===2,'approved synthetic directory rows shown');
 const first=get('d-list').children[0];const wa=first.children.find(a=>a.href?.startsWith('https://wa.me/'));assert(wa.href.startsWith('https://wa.me/233200000000?text='));assert(wa.dataset.ownWa==='');
 get('d-q').value='East Legon';get('d-q').events.input[0]();assert.equal(get('d-list').children.length,1);get('d-q').value='not present';get('d-q').events.input[0]();assert(!get('d-none').hidden);get('d-reset').onclick();assert.equal(get('d-list').children.length,2);
 await get('d-retry').onclick();assert(!get('d-error').hidden && get('d-empty').hidden,'malformed response is not empty');
 assert(requests.every(r=>r.url==='/pickup/api/vendors'));
}
{
 const els=new Map(),get=id=>{if(!els.has(id))els.set(id,new El(id));return els.get(id)},requests=[],classes=new Set(),responses=[];let storage={token:'test-only-token'};let mounted=false;
 const r=(status,body,type='text/html;charset=utf-8',redirected=false)=>({ok:status===200,status,redirected,headers:{get:()=>type},text:async()=>body});
 responses.push(r(200,'<!doctype html><html><body>Wrong page</body></html>'),r(200,'<section id="quote"></section>'),r(200,'<section id="quote"><button id="q-print"></button></section><section id="profit"></section><section id="checklists"></section><section id="templates"></section>'),r(401,'', 'application/json'));
 const root={classList:{add:c=>classes.add(c),remove:c=>classes.delete(c),contains:c=>classes.has(c)}};
 const doc={documentElement:root,body:{dataset:{}},getElementById:id=>id==='vendor-ai-title'? (mounted?new El(id):null):id==='vendor-ai-template'?null:get(id),createElement:tag=>{const e=new El();if(tag==='template'){e.content={querySelector:id=> e.innerHTML?.includes(`id="${id.slice(1)}"`)?{}:null}}return e},createRange:()=>({createContextualFragment:s=>({html:s})})};
 const tools=get('tools');const replace=tools.replaceChildren.bind(tools);tools.replaceChildren=(...a)=>{replace(...a);mounted=!!a.length};
 const ctx={document:doc,window:{},location:{hash:'#member-access'},localStorage:{getItem:()=>JSON.stringify(storage),setItem:(k,v)=>storage=JSON.parse(v),removeItem:()=>storage=null},requestAnimationFrame:f=>f(),addEventListener(){},fetch:async(url,init)=>{requests.push({url,init});if(String(url).includes('/vendor-referrals'))return{ok:true,status:200,redirected:false,headers:{get:()=>'application/json'},json:async()=>({ok:true,approved:false}),text:async()=>'{}'};return responses.shift()},URL,JSON};
 vm.runInNewContext(inline('vendor-resources.html','async function load(focus)'),ctx);await flush();
 assert(!get('retry').hidden && !mounted,'wrong full HTML page must never be injected as member tools');
 get('retry').events.click[0]();await flush();assert(!get('retry').hidden && !mounted,'incomplete fragment must not be mounted');
 get('retry').events.click[0]();await flush();assert(mounted && get('retry').hidden && !get('unlocked').hidden,'valid fragment shows unlocked tools');
 get('retry').events.click[0]();await flush();assert(!mounted && storage===null && !classes.has('has-access'),'401 clears stale access');
 assert(requests.every(r=>(r.url==='/pickup/api/vendor-resources'||r.url==='/pickup/api/vendor-referrals')&&r.init.cache==='no-store'&&r.init.headers.authorization==='Bearer test-only-token'));
}
console.log('PASS: directory error/empty/list/search/reset, vendor-target WhatsApp, member wrong-page/partial/valid/expired-token paths.');
