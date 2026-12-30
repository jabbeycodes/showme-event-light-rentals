import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const code=fs.readFileSync(new URL('../simulator-showcase.js',import.meta.url),'utf8');
const run=(reduce=false,nativeTouch=false)=>{
 let now=1000, next=1, painted=0, rafs=new Map(), visibility, errors=[], handlers=new Map();
 const node = (extra={}) => ({dataset:{},hidden:true,textContent:'',classList:{add(){},remove(){}},setAttribute(k,v){this[k]=v},getAttribute(k){return this[k]??null},addEventListener(k,f){handlers.set(this,handlers.get(this)||new Map());handlers.get(this).set(k,f)},...extra});
 const call=(n,k,e={})=>handlers.get(n)?.get(k)?.({preventDefault(){},...e});
 const ctx=new Proxy({}, {get(t,k){if(k in t)return t[k];if(k==='createLinearGradient')return()=>({addColorStop(){}});if(k==='measureText')return()=>({width:20});return()=>{painted++}},set(t,k,v){t[k]=v;return true}});
 const canvas=node({getContext:()=>ctx,getBoundingClientRect:()=>({width:640,height:420}),setPointerCapture(){}});
 const video=node({pause(){this.paused=true}}),toggle=node(),plus=node(),minus=node(),title=node(),meta=node(),index=node();
 const surface=node({querySelector(s){return {'canvas':canvas,'video':video,'[data-showcase-toggle]':toggle,'[data-showcase-zoom-in]':plus,'[data-showcase-zoom-out]':minus,'[data-showcase-title]':title,'[data-showcase-meta]':meta,'[data-showcase-index]':index}[s]}});
 const document=node({getElementById:()=>surface,hidden:false});
 const sandbox={document,window:{},devicePixelRatio:1,navigator:{connection:{},maxTouchPoints:nativeTouch?5:0},matchMedia:()=>({matches:reduce,addEventListener(){}}),performance:{now:()=>now},IntersectionObserver:class{constructor(f){visibility=f}observe(){}},ResizeObserver:class{constructor(f){}observe(){}},requestAnimationFrame(f){rafs.set(next,f);return next++},cancelAnimationFrame(i){rafs.delete(i)},addEventListener(){},console:{warn(...e){errors.push(e)}} ,URLSearchParams,Math,Date};
 sandbox.window.IntersectionObserver=sandbox.IntersectionObserver;sandbox.window.ResizeObserver=sandbox.ResizeObserver;
 vm.runInNewContext(code,sandbox);
 assert.equal(errors.length,0,errors.map(e=>String(e[1])).join('; '));
 assert.equal(canvas.hidden,false);assert.equal(video.hidden,true);assert.equal(surface.dataset.scene,'1');assert(painted>0);
 visibility([{isIntersecting:true}]);
 function tick(ms){now+=ms;const f=[...rafs.values()];rafs.clear();for(const x of f)x(now)}
 if(!reduce){for(let i=0;i<8;i++){const angles=[];for(let j=0;j<44;j++){tick(100);angles.push(Number(canvas['aria-valuenow']));assert.equal(surface.dataset.scene,String(i+1));}assert(angles.some(a=>a>80&&a<110)&&angles.some(a=>a>170&&a<200)&&angles.some(a=>a>260&&a<290),"orbit must pass all quadrants");for(let j=0;j<2&&surface.dataset.scene===String(i+1);j++)tick(100);assert.equal(surface.dataset.scene,String((i+1)%8+1));assert(meta.textContent.includes('guests'));}}
 const angle=canvas['aria-valuenow'];
 call(canvas,'pointerdown',{isPrimary:true,button:0,pointerId:1,pointerType:'mouse',clientX:100,clientY:100});
 now+=80;call(canvas,'pointermove',{pointerId:1,clientX:200,clientY:125});
 assert.notEqual(canvas['aria-valuenow'],angle);
 call(canvas,'pointerup',{pointerId:1});tick(60);
 // Touch swipes rotate every quadrant, vertical touch changes elevation, pinch zooms both ways.
 const a0=Number(canvas['aria-valuenow']), p0=Number(surface.dataset.pitch);
 let prevented=0;const touch=(identifier,clientX,clientY)=>({identifier,clientX,clientY});const te=(changedTouches,touches=changedTouches)=>({changedTouches,touches,cancelable:true,preventDefault(){prevented++}});
 if(nativeTouch){
 const finger=touch(2,100,100);call(canvas,'touchstart',te([finger]));assert.equal(prevented,1);call(canvas,'pointerdown',{pointerType:'touch',pointerId:2,clientX:100,clientY:100});
 for(let i=1;i<=4;i++){const p=touch(2,100+i*160,100);call(canvas,'touchmove',te([p]));const expected=(a0-i*90+720)%360;assert(Math.abs(Number(canvas['aria-valuenow'])-expected)<=1);}
 const p=touch(2,740,140);call(canvas,'touchmove',te([p]));assert(Number(surface.dataset.pitch)>p0);
 const q=touch(3,640,140);call(canvas,'touchstart',te([q],[p,q]));const z=Number(surface.dataset.zoom);
 const q2=touch(3,590,140);call(canvas,'touchmove',te([q2],[p,q2]));assert(Number(surface.dataset.zoom)>z);call(canvas,'touchmove',te([q],[p,q]));assert.equal(Number(surface.dataset.zoom),z);
 const before=prevented;call(document,'touchmove',te([p]));assert.equal(prevented,before+1);call(document,'touchcancel',te([p,q],[]));call(document,'touchmove',te([p]));assert.equal(prevented,before+1); // scrolling outside active gesture is not blocked
 }
 if(!nativeTouch){call(canvas,'pointerdown',{isPrimary:true,button:0,pointerId:2,pointerType:'touch',clientX:100,clientY:100});
 for(let i=1;i<=4;i++){call(canvas,'pointermove',{pointerId:2,clientX:100+i*160,clientY:100});const expected=(a0-i*90+720)%360;assert(Math.abs(Number(canvas['aria-valuenow'])-expected)<=1);}
 call(canvas,'pointermove',{pointerId:2,clientX:740,clientY:140});assert(Number(surface.dataset.pitch)>p0);
 call(canvas,'pointerdown',{isPrimary:false,button:0,pointerId:3,pointerType:'touch',clientX:640,clientY:140});
 const z0=Number(surface.dataset.zoom);call(canvas,'pointermove',{pointerId:3,clientX:590,clientY:140});assert(Number(surface.dataset.zoom)>z0);
 call(canvas,'pointermove',{pointerId:3,clientX:640,clientY:140});assert.equal(Number(surface.dataset.zoom),z0);
 call(canvas,'pointerup',{pointerId:3});call(canvas,'pointerup',{pointerId:2});}
 const z0=Number(surface.dataset.zoom);
 call(plus,'click');assert(Number(surface.dataset.zoom)>z0);call(minus,'click');assert.equal(Number(surface.dataset.zoom),z0);
 call(canvas,'wheel',{deltaY:-100,preventDefault(){}});assert(Number(surface.dataset.zoom)>z0);
 call(canvas,'keydown',{key:'Home',preventDefault(){}});assert.equal(Number(surface.dataset.zoom),100);
 const before=surface.dataset.scene;
 if(!reduce){call(toggle,'click');tick(10000);assert.equal(surface.dataset.scene,before);call(toggle,'click');for(let j=0;j<115;j++)tick(100);assert.notEqual(surface.dataset.scene,before);}
 else{tick(10000);assert.equal(surface.dataset.scene,before);}
 visibility([{isIntersecting:false}]);assert.equal(rafs.size,0);
 console.log('PASS',reduce?'reduced motion':'automatic cycle', nativeTouch?'native touch, scroll cancellation, pinch, pause, offscreen stop':'pointer drag, pause, offscreen stop');
};
run();run(true);run(false,true);run(true,true);
