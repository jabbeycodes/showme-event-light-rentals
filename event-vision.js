/* ShowMe Event Vision. Browser-local, dependency-free conceptual event planner. */
(function(root){
"use strict";
const TAU=2*Math.PI;
const DEFAULT=Object.freeze({event:"wedding",guests:250,venue:"hall",width:26,length:34,layout:"banquet",theme:"gold",light:"amber",stage:true,dance:true,flowers:true,beams:true,people:true,budget:0,moment:"dinner",moves:{}});
const EVENT={wedding:"Wedding reception",engagement:"Traditional engagement",birthday:"Birthday party",corporate:"Corporate event",church:"Church programme",concert:"Concert / performance"};
const THEMES={gold:{linen:"#f6e6c9",chair:"#caa365",trim:"#bd9959",flower:"#f5dcb5",leaf:"#46634a",back:"#702b53",floor:"#594b43"},rose:{linen:"#e7b5be",chair:"#c99d97",trim:"#d69a9d",flower:"#fcbed7",leaf:"#527452",back:"#702f56",floor:"#58434e"},green:{linen:"#e5e3cf",chair:"#8faa82",trim:"#9baf88",flower:"#f7e5cf",leaf:"#557d54",back:"#345a42",floor:"#394d46"},blue:{linen:"#b9cbea",chair:"#7d99c2",trim:"#a6aab9",flower:"#dae9ff",leaf:"#537283",back:"#29365f",floor:"#38465c"},black:{linen:"#34313a",chair:"#c6a35a",trim:"#b59b62",flower:"#d4b66f",leaf:"#7b7950",back:"#352b39",floor:"#45404b"}};
const LIGHTS={amber:[255,177,82],magenta:[255,63,153],violet:[169,118,255],blue:[76,167,255],white:[245,242,215]};
const MOMENTS={day:"Day setup",entrance:"Grand entrance",dinner:"Dinner",dance:"Dance party"};
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const choice=(o,k,d)=>own(o,k)?k:d;
const num=(x,d,min,max)=>Number.isFinite(Number(x))&&x!==""&&x!==null?Math.round(clamp(Number(x),min,max)):d;
function clean(input={}){
 if(!input||typeof input!=="object")input={};
 let s={event:choice(EVENT,input.event,DEFAULT.event),guests:num(input.guests,DEFAULT.guests,20,500),venue:choice({hall:1,garden:1},input.venue,DEFAULT.venue),width:num(input.width,DEFAULT.width,8,60),length:num(input.length,DEFAULT.length,12,80),layout:choice({banquet:1,theatre:1,garden:1},input.layout,DEFAULT.layout),theme:choice(THEMES,input.theme,DEFAULT.theme),light:choice(LIGHTS,input.light,DEFAULT.light),budget:num(input.budget,0,0,1000000),moment:choice(MOMENTS,input.moment,DEFAULT.moment),moves:{}};
 for(const k of ["stage","dance","flowers","beams","people"])s[k]=typeof input[k]==="boolean"?input[k]:DEFAULT[k];
 if(input.moves&&typeof input.moves==="object"&&!Array.isArray(input.moves)){for(const [k,v] of Object.entries(input.moves).slice(0,100)){if(/^g\d{1,3}$/.test(k)&&Array.isArray(v)&&v.length===2&&v.every(Number.isFinite))s.moves[k]=v.map(x=>Math.round(clamp(x,-80,80)*100)/100);}}
 return s;
}
function zone(s){const W=s.width,L=s.length;const stageDepth=s.stage?Math.min(4,L*.15):0,stageWidth=Math.min(W*.60,10),stageZ=-L/2+stageDepth/2+.9;
 const danceDepth=s.dance?Math.min(6,L*.20):0,danceWidth=Math.min(W*.44,8),danceZ=-L/2+stageDepth+danceDepth/2+1.6;
 return {W,L,stageDepth,stageWidth,stageZ,danceDepth,danceWidth,danceZ,seatStart:-L/2+stageDepth+danceDepth+2.1,seatEnd:L/2-1.65,seatX:W/2-1.5};}
function makePlan(raw={}){
 const s=clean(raw),z=zone(s),groups=[],theatre=s.layout==="theatre";
 const tableR=s.layout==="garden"?1.48:1.40,spacing=s.layout==="garden"?3.65:3.25;
 let remaining=s.guests;
 if(theatre){const half=Math.floor((z.seatX-1.05)/.67);for(let row=0;row<100&&remaining>0;row++){const zz=z.seatStart+.5+row*1.05;if(zz>z.seatEnd)break;for(const side of [-1,1]){const seats=Math.min(remaining,half);if(seats<=0)continue;const x=side*(1.05+(seats-1)*.67/2+.30);groups.push({id:"g"+groups.length,x,z:zz,seats,r:.35,halfW:(seats-1)*.67/2+.32,kind:"row"});remaining-=seats;}}}
 else {for(let row=0;row<100&&remaining>0;row++){const zz=z.seatStart+tableR+row*spacing;if(zz>z.seatEnd-tableR)break;for(let col=0;col<100&&remaining>0;col++){const xx=1.0+tableR+col*spacing;if(xx>z.seatX-tableR)break;for(const side of [-1,1]){if(!remaining)break;const seats=Math.min(10,remaining);groups.push({id:"g"+groups.length,x:side*xx,z:zz,seats,r:tableR,halfW:tableR,kind:"table"});remaining-=seats;}}}}
 const moved=groups.map(g=>({...g})); const validMove=(id,x,zz,list=moved)=>{
  let g=list.find(x=>x.id===id);if(!g)return false;
  if(x-g.halfW<-z.seatX||x+g.halfW>z.seatX||zz-g.r<z.seatStart||zz+g.r>z.seatEnd)return false;
  if(Math.abs(x)<g.halfW+.7)return false;
  return !list.some(o=>o.id!==id&&Math.abs(x-o.x)<g.halfW+o.halfW+.12&&Math.abs(zz-o.z)<g.r+o.r+.12);
 };
 for(const g of moved){const v=s.moves[g.id];if(v&&validMove(g.id,v[0],v[1])){g.x=v[0];g.z=v[1];}}
 return {settings:s,z,groups:moved,seats:s.guests-remaining,missing:remaining,canMove:validMove,tableCount:theatre?0:moved.length};
}
function gear(raw){const s=clean(raw);const par=clamp(Math.ceil(s.guests/20)*2,4,24);return [{name:"LED PAR wash lights",quantity:par,rate:50},{name:"Moving-head beam lights",quantity:s.beams?clamp(Math.ceil(s.guests/65)*2,2,10):0,rate:200},{name:"COB spotlights",quantity:s.stage?2:0,rate:100},{name:"DMX controller",quantity:1,rate:200}].filter(i=>i.quantity>0);}
function encode(raw){const s=clean(raw),p=new URLSearchParams();for(const q of ["event","guests","venue","width","length","layout","theme","light","stage","dance","flowers","beams","people","budget","moment"])p.set(q,String(s[q])); if(Object.keys(s.moves).length)p.set("moves",JSON.stringify(s.moves));return "#v1:"+p.toString();}
function decode(hash){if(typeof hash!=="string"||!hash.startsWith("#v1:")||hash.length>11000)return null;try{const p=new URLSearchParams(hash.slice(4)),obj={};for(const k of Object.keys(DEFAULT)){if(!p.has(k))continue;obj[k]=k==="moves"?JSON.parse(p.get(k)):typeof DEFAULT[k]==="boolean"?p.get(k)==="true":p.get(k);}return clean(obj);}catch(_){return null;}}
const api={DEFAULT,clean,makePlan,gear,encode,decode};
if(typeof module!=="undefined"&&module.exports){module.exports=api;return;}root.ShowMeEventVision=api;
if(!root.document)return;
const $=id=>document.getElementById("ev-"+id);
const ids=["event","guests","venue","width","length","layout","theme","light","stage","dance","flowers","beams","people","budget"];
const storageKey="showme-event-vision-v1";let s=decode(location.hash)||clean(DEFAULT),plan=makePlan(s),yaw=.44,tilt=.69,zoom=1,view="orbit",selected="",drag=null,frame=0,projection=null;
const cv=$("canvas"),ctx=cv.getContext("2d");
const format=n=>"GH₵"+Number(n).toLocaleString("en-GH");
const status=(message)=>{$("status").textContent=message};
function put(){for(const id of ids){const el=$(id);if(el.type==="checkbox")el.checked=s[id];else el.value=id==="budget"&&!s.budget?"":String(s[id]);}document.querySelectorAll("[data-moment]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.moment===s.moment)));}
function replan(resetMoves=false){ if(resetMoves)s.moves={};s=clean(s);plan=makePlan(s); const valid=new Set(plan.groups.map(g=>g.id)); for(const k of Object.keys(s.moves))if(!valid.has(k))delete s.moves[k];if(!valid.has(selected))selected="";summary();requestDraw();}
function readFields(changed){const raw={...s};for(const id of ids){const el=$(id);raw[id]=el.type==="checkbox"?el.checked:el.value;}if(changed==="event"){raw.layout=["corporate","church","concert"].includes(raw.event)?"theatre":"banquet";raw.stage=true;raw.dance=["wedding","engagement","birthday"].includes(raw.event);raw.moment=raw.event==="birthday"||raw.event==="concert"?"dance":raw.event==="engagement"?"entrance":["church","corporate"].includes(raw.event)?"day":"dinner";}s=clean(raw);replan(["width","length","layout","guests","stage","dance","event","venue"].includes(changed));}
function summary(){
 $("scene-title").textContent=EVENT[s.event];$("seats").textContent=plan.seats+" / "+s.guests+" seats";
 $("tables").textContent=s.layout==="theatre"?plan.groups.length+" row groups":plan.tableCount+" tables";
 $("mode-badge").textContent=MOMENTS[s.moment].toUpperCase()+" • "+(s.moment==="day"?"DAY":"NIGHT");
 $("scale").textContent=s.width+" × "+s.length+" m";
 const msg=$("layout-warning");msg.dataset.warn=String(plan.missing>0);msg.textContent=plan.missing?plan.missing+" guests not seated in this example. Increase room dimensions, remove optional areas or switch to theatre seating.":"All requested guests placed in this concept. Confirm aisle, exit and venue requirements with your planner.";
 $("summary-line").textContent=EVENT[s.event]+" · "+s.guests+" invited · "+s.width+" × "+s.length+" m "+(s.venue==="hall"?"indoor hall":"outdoor garden")+".";
 const checklist=$("checklist");checklist.replaceChildren();const items=[["Seats placed",plan.seats+" / "+s.guests],["Furniture",s.layout==="theatre"?plan.groups.length+" row groups":plan.tableCount+" round tables"],["Stage / focal area",s.stage?"Included":"Not included"],["Dance floor",s.dance?"Included":"Not included"]];
 let total=0;for(const g of gear(s)){total+=g.quantity*g.rate;items.push([g.quantity+" × "+g.name,format(g.quantity*g.rate)]);}
 items.push(["Example gear subtotal",format(total)]);for(const [i,[name,value]] of items.entries()){const row=document.createElement("div"),label=document.createElement("span"),val=document.createElement("strong");if(i===items.length-1)row.className="total";label.textContent=name;val.textContent=value;row.append(label,val);checklist.append(row);}
 $("budget-note").textContent=s.budget?"Your indicated total event budget is "+format(s.budget)+". Example lighting gear alone is "+Math.round(total/s.budget*100)+"% of that budget; other costs are not included.":"Set a total event budget to compare this illustrative gear subtotal.";
 $("quote").href="https://wa.me/233542087876?text="+encodeURIComponent("Hello ShowMe Event Light Rentals, I designed an event concept with Event Vision and would like a real lighting quotation.\nEvent: "+EVENT[s.event]+"\nGuests: "+s.guests+"\nVenue size: "+s.width+" × "+s.length+" m\nEnvironment: "+s.venue+"\nExample gear: "+gear(s).map(g=>g.quantity+" × "+g.name).join(", ")+"\nDate: \nVenue/location: ");
 const sel=$("selected"),old=selected;sel.replaceChildren(new Option("Select a group",""));for(const [i,g] of plan.groups.entries())sel.add(new Option((g.kind==="table"?"Table ":"Row group ")+(i+1)+" · "+g.seats+" seats",g.id));sel.value=old;
}
function requestDraw(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;render();});}
function render(){
 if(!ctx)return;const box=cv.getBoundingClientRect(),pw=Math.max(1,box.width),ph=Math.max(1,box.height),dpr=Math.min(2,devicePixelRatio||1);
 if(cv.width!==Math.round(pw*dpr)||cv.height!==Math.round(ph*dpr)){cv.width=Math.round(pw*dpr);cv.height=Math.round(ph*dpr);}ctx.setTransform(dpr,0,0,dpr,0,0);
 const {W,L,stageDepth,stageWidth,stageZ,danceDepth,danceWidth,danceZ}=plan.z,theme=THEMES[s.theme],rgb=LIGHTS[s.light],night=s.moment!=="day",top=view==="plan",angle=top?0:yaw,sa=Math.sin(angle),ca=Math.cos(angle),st=top?1:Math.sin(tilt),ct=top?0:Math.cos(tilt);
 const spanX=Math.abs(ca)*W+Math.abs(sa)*L,spanY=(Math.abs(sa)*W+Math.abs(ca)*L)*st+4.5*ct;
 const k=Math.min((pw-24)/spanX,(ph-48)/spanY)*zoom,ox=pw/2,oy=ph/2+(top?0:14);
 const P=(x,y,z)=>[ox+k*(ca*x-sa*z),oy+k*(st*(sa*x+ca*z)-ct*y)];
 const depth=(x,z)=>sa*x+ca*z;projection={k,ox,oy,top,P,unproject:(x,y)=>[(x-ox)/k,(y-oy)/k]};
 ctx.fillStyle=night?"#101016":"#222a2b";ctx.fillRect(0,0,pw,ph);
 const rgba=a=>"rgba("+rgb.join(",")+","+a+")",poly=(pts,color,stroke=null,line=1)=>{ctx.beginPath();pts.forEach((p,i)=>{const j=P(...p);i?ctx.lineTo(...j):ctx.moveTo(...j);});ctx.closePath();if(color){ctx.fillStyle=color;ctx.fill();}if(stroke){ctx.lineWidth=line;ctx.strokeStyle=stroke;ctx.stroke();}};
 const outline=(x,z,w,d,y,c,stroke=null)=>poly([[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]],c,stroke);
 const line=(a,b,c,width=1)=>{ctx.beginPath();ctx.moveTo(...P(...a));ctx.lineTo(...P(...b));ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke();};
 const circle=(x,z,r,y,col,stroke=null,steps=20)=>{let pts=[];for(let j=0;j<steps;j++){const a=j/steps*TAU;pts.push([x+Math.cos(a)*r,y,z+Math.sin(a)*r]);}poly(pts,col,stroke,.75);};
 const block=(x,z,w,d,h,c,side="#4b4043",base=0)=>{const q=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]];const edges=q.map((v,i)=>[i,(i+1)%4,depth(x+(v[0]+q[(i+1)%4][0])/2,z+(v[1]+q[(i+1)%4][1])/2)]).sort((a,b)=>a[2]-b[2]);if(!top)for(const [i,j] of edges.slice(2)){let a=q[i],b=q[j];poly([[x+a[0],base,z+a[1]],[x+b[0],base,z+b[1]],[x+b[0],base+h,z+b[1]],[x+a[0],base+h,z+a[1]]],side);}outline(x,z,w,d,base+h,c);};
 const text=(x,y,z,v,col,size=10)=>{const p=P(x,y,z);ctx.fillStyle=col;ctx.font="600 "+size+"px Inter,Arial,sans-serif";ctx.textAlign="center";ctx.fillText(v,...p);};
 const glow=(x,z,r,alpha)=>{const p=P(x,.02,z);const g=ctx.createRadialGradient(p[0],p[1],0,p[0],p[1],Math.max(2,r*k));g.addColorStop(0,rgba(alpha));g.addColorStop(1,rgba(0));ctx.save();ctx.translate(...p);ctx.scale(1,Math.max(.25,st));ctx.beginPath();ctx.arc(0,0,Math.max(2,r*k),0,TAU);ctx.fillStyle=ctx.createRadialGradient(0,0,0,0,0,Math.max(2,r*k));const grad=ctx.fillStyle;grad.addColorStop(0,rgba(alpha));grad.addColorStop(1,rgba(0));ctx.fill();ctx.restore();};
 // Raised room footprint, tile joints and central aisle.
 outline(0,0,W+.45,L+.45,-.23,"#27242b","#514d57");
 outline(0,0,W,L,0,s.venue==="garden"?(night?"#244333":"#618663"):theme.floor,"#827a73");
 ctx.save();const fp=[P(-W/2,0,-L/2),P(W/2,0,-L/2),P(W/2,0,L/2),P(-W/2,0,L/2)];ctx.beginPath();fp.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.clip();
 for(let x=Math.ceil(-W/2/2)*2;x<W/2;x+=2)line([x,0,-L/2],[x,0,L/2],"#ffffff12",.65);
 for(let z=Math.ceil(-L/2/2)*2;z<L/2;z+=2)line([-W/2,0,z],[W/2,0,z],"#ffffff12",.65);
 if(night){for(const a of [-1,1])for(let j=0;j<5;j++)glow(a*(W/2-.8),-L/2+(j+.5)*L/5,3.8,s.moment==="dance"?.38:.23);}
 const aisleStart=plan.z.seatStart,aisleEnd=L/2-.3;outline(0,(aisleStart+aisleEnd)/2,1.28,Math.max(0,aisleEnd-aisleStart),.016,s.moment==="entrance"?"#d3aa70":theme.trim+"66");
 if(danceDepth){outline(0,danceZ,danceWidth,danceDepth,.02,"#b9a58d","#eee4c5");for(let x=-danceWidth/2;x<danceWidth/2-.1;x+=.85)for(let z=danceZ-danceDepth/2;z<danceZ+danceDepth/2-.1;z+=.85){const row=Math.round((z-danceZ+danceDepth/2)/.85),col=Math.round((x+danceWidth/2)/.85);outline(x+.4,z+.4,.77,.77,.025,(row+col)%2?"#d7c6ad":"#887b78");}if(night)glow(0,danceZ,4,s.moment==="dance"?.55:.14);if(top)text(0,.04,danceZ,"DANCE FLOOR","#2a2426",10);}
 ctx.restore();
 // Two nearest-to-back cutaway walls only, so the scene remains visible while orbiting.
 if(!top&&s.venue==="hall"){const edge=[[-W/2,-L/2,W/2,-L/2],[W/2,-L/2,W/2,L/2],[W/2,L/2,-W/2,L/2],[-W/2,L/2,-W/2,-L/2]].sort((a,b)=>depth((a[0]+a[2])/2,(a[1]+a[3])/2)-depth((b[0]+b[2])/2,(b[1]+b[3])/2));for(const e of edge.slice(0,2)){poly([[e[0],0,e[1]],[e[2],0,e[3]],[e[2],2.8,e[3]],[e[0],2.8,e[1]]],night?"#25222e":"#706764","#514b59");for(let t=.1;t<1;t+=.2){let x=e[0]+(e[2]-e[0])*t,z=e[1]+(e[3]-e[1])*t;line([x,.1,z],[x,2.7,z],night?rgba(.35):"#a79577",2);}}}
 // Backdrop, stage and head table. All scenery drawn in the same spatial coordinate space.
 const queue=[];const add=(x,z,fn)=>queue.push({d:depth(x,z),fn});
 if(stageDepth){add(0,stageZ,()=>{block(0,stageZ,stageWidth,stageDepth,.36,"#776451","#332b31");const bz=stageZ-stageDepth/2+.36;if(!top){poly([[-stageWidth/2+.3,.36,bz],[stageWidth/2-.3,.36,bz],[stageWidth/2-.3,3.15,bz],[-stageWidth/2+.3,3.15,bz]],theme.back,"#d1b980");for(let x=-stageWidth/2+.42;x<stageWidth/2-.3;x+=.34)line([x,.4,bz-.006],[x,3.12,bz-.006],"#faf1e430",.65);const arch=Math.min(stageWidth*.3,2.25);for(const m of [-1,1]){for(let j=0;j<12;j++){const a=j/11*Math.PI/2;const xx=m*(arch*Math.cos(a)),yy=.46+2.6*Math.sin(a);const p=P(xx,yy,bz+.07);ctx.fillStyle=theme.trim;ctx.beginPath();ctx.arc(p[0],p[1],Math.max(1,k*.075),0,TAU);ctx.fill();if(s.flowers&&j%2===0){ctx.fillStyle=theme.flower;ctx.beginPath();ctx.arc(p[0]+2,p[1],Math.max(1.5,k*.15),0,TAU);ctx.fill();}}}
 text(0,2.25,bz+.08,s.event==="corporate"?"EVENT STAGE":s.event==="wedding"?"RECEPTION":s.event==="engagement"?"ENGAGEMENT":"EVENT STAGE","#f6e4bc",Math.max(9,Math.min(18,k*.52)));}
 if(s.event==="wedding"||s.event==="engagement"){block(0,stageZ+.22,Math.min(3.7,stageWidth*.55),.83,.65,theme.linen,theme.trim,.36);for(let x of [-.6,.6])block(x,stageZ-.5,.54,.46,1.15,theme.chair,theme.trim,.36);}
 if(top)text(0,.4,stageZ,"STAGE","#f5e6cb",10);});}
 // Group drawing with individual chairs/styling.
 function person(x,z,a,h,index){const cloth=["#9c5374","#c9a268","#72839c","#926d43","#d9c9ad","#816b93","#789083","#593a52"][index%8],skin=["#9b664b","#6a4637","#b88561","#80563f"][index%4];if(top){circle(x,z,.15,.93,skin,null,9);return;}const p=P(x,h,z),feet=P(x,h-.55,z);ctx.strokeStyle=cloth;ctx.lineWidth=Math.max(1.6,k*.16);ctx.lineCap="round";ctx.beginPath();ctx.moveTo(p[0],p[1]+Math.max(1,k*.18));ctx.lineTo(feet[0],feet[1]);ctx.stroke();ctx.lineCap="butt";ctx.fillStyle=skin;ctx.beginPath();ctx.arc(p[0],p[1],Math.max(1.0,k*.11),0,TAU);ctx.fill();ctx.fillStyle="#292329";ctx.beginPath();ctx.arc(p[0],p[1]-Math.max(.5,k*.04),Math.max(.7,k*.085),Math.PI,TAU);ctx.fill();}
 function chair(x,z,a){const w=.43,d=.42,c=theme.chair;const r=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]];const spin=(u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)];const points=r.map(([u,v])=>{let [xx,zz]=spin(u,v);return[xx,.44,zz]});poly(points,c,"#30262a",.6);if(!top){for(let [u,v] of [[-.17,-.16],[.17,.16]]){const [xx,zz]=spin(u,v);line([xx,.04,zz],[xx,.44,zz],theme.trim,Math.max(.6,k*.035));}const [x1,z1]=spin(-w/2,-d/2),[x2,z2]=spin(w/2,-d/2);poly([[x1,.43,z1],[x2,.43,z2],[x2,.91,z2],[x1,.91,z1]],theme.chair,"#483f35",.8);}if(s.people&&s.moment!=="day"&&s.moment!=="dance"){const [xx,zz]=spin(0,.025);person(xx,zz,a,1.15,Math.abs(Math.round((x+z)*41))%8);}}
 for(const [idx,g] of plan.groups.entries()){add(g.x,g.z,()=>{if(g.kind==="row"){for(let i=0;i<g.seats;i++){chair(g.x+(i-(g.seats-1)/2)*.67,g.z,Math.PI);}if(top)text(g.x,.5,g.z,"R"+(idx+1),"#111118",8);}
 else{circle(g.x+.12,g.z+.1,.94,.026,"#00000032");const arr=[];for(let i=0;i<g.seats;i++){const a=TAU*i/g.seats,rr=1.16,x=g.x+rr*Math.cos(a),z=g.z+rr*Math.sin(a);arr.push({x,z,a:a-Math.PI/2,d:depth(x,z)});}arr.sort((a,b)=>a.d-b.d);const base=depth(g.x,g.z);for(const c of arr.filter(v=>v.d<base))chair(c.x,c.z,c.a);circle(g.x,g.z,.87,.15,theme.trim);if(!top){for(let i=0;i<14;i++){const a=i/14*TAU,b=(i+1)/14*TAU;poly([[g.x+.86*Math.cos(a),.13,g.z+.86*Math.sin(a)],[g.x+.86*Math.cos(b),.13,g.z+.86*Math.sin(b)],[g.x+.86*Math.cos(b),.76,g.z+.86*Math.sin(b)],[g.x+.86*Math.cos(a),.76,g.z+.86*Math.sin(a)]],i%3===0?theme.trim:theme.linen);}}
 circle(g.x,g.z,.87,.78,theme.linen,"#c9b69e");
 for(let i=0;i<g.seats;i++){const a=TAU*i/g.seats;circle(g.x+.62*Math.cos(a),g.z+.62*Math.sin(a),.115,.79,"#f9f0db","#837d75",9);}
 if(s.flowers){circle(g.x,g.z,.15,.86,theme.leaf);for(let j=0;j<5;j++){const a=j*TAU/5;circle(g.x+.10*Math.cos(a),g.z+.10*Math.sin(a),.085,1.03,theme.flower,null,9);}}
 for(const c of arr.filter(v=>v.d>=base))chair(c.x,c.z,c.a);if(top)text(g.x,1.1,g.z+.07,String(idx+1),"#272126",10);}
 if(top&&g.id===selected){outline(g.x,g.z,g.halfW*2+.15,g.r*2+.15,.01,null,"#ffd594");}
 });}
 // Venue dressing and light stands, modest cutaway architecture.
 for(const side of [-1,1])for(let i=0;i<5;i++){const x=side*(W/2-.65),z=-L/2+(i+.5)*L/5;add(x,z,()=>{if(s.venue==="garden"){circle(x,z,.31,0,"#725342");if(!top)line([x,0,z],[x,1.7,z],"#8c6b48",Math.max(1,k*.09));circle(x,z,.60,1.7,theme.leaf);circle(x+.26,z+.14,.42,1.85,"#65885a");}else if(s.flowers){block(x,z,.41,.41,.48,theme.trim,"#6c5746");circle(x,z,.35,.66,theme.leaf);circle(x,z,.22,.8,theme.flower);}if(night){outline(x,z,.22,.23,.09,"#201a26");circle(x,z,.10,.17,rgba(.95));}});}
 if(s.beams){for(let side of [-1,1]){let x=side*Math.min(W/2-1,stageWidth/2+.8),z=stageDepth?stageZ+.75:-L/2+1.1;add(x,z,()=>{block(x,z,.48,.52,.22,"#22222c","#101016");if(!top){line([x,.2,z],[x,2.65,z],"#615d69",Math.max(1.1,k*.08));block(x,z,.48,.45,.28,"#34313b","#100f18",2.65);}circle(x,z,.18,top?.26:2.98,rgba(1));});if(night&&s.moment!=="dinner"){const targetX=-side*Math.min(danceWidth*.44,2.2),targetZ=danceDepth?danceZ:L*.1;if(!top)poly([[x,2.9,z],[targetX-1.05,.04,targetZ+.35],[targetX+1.05,.04,targetZ-.35]],rgba(s.moment==="dance"?.19:.13));}}}
 if(s.people&&s.moment==="dance"&&danceDepth){const n=Math.min(36,Math.ceil(s.guests*.13));for(let i=0;i<n;i++){const x=(i%6-2.5)*(danceWidth/7)+Math.sin(i*2.5)*.16,z=danceZ+(Math.floor(i/6)-Math.floor((n-1)/6)/2)*(danceDepth/7);add(x,z,()=>person(x,z,i,1.45,i));}}
 queue.sort((a,b)=>a.d-b.d).forEach(o=>o.fn());
 if(top){text(0,0,L/2+.65,"ENTRANCE","#d6c9aa",10);}
 // Header-free canvas watermark is included in exported concepts.
 ctx.font="600 10px Inter,Arial,sans-serif";ctx.textAlign="right";ctx.fillStyle="#d6c5a099";ctx.fillText("SHOWME • CONCEPT ONLY",pw-10,21);
}
function selectGroup(id){selected=id;$("selected").value=id;requestDraw();}
function moveGroup(id,x,z){x=Math.round(x*2)/2;z=Math.round(z*2)/2;if(!plan.canMove(id,x,z)){return false;}s.moves[id]=[x,z];plan=makePlan(s);requestDraw();return true;}
function resetCamera(){yaw=.44;tilt=.69;zoom=1;requestDraw();}
function setView(v){view=v;zoom=1;$("orbit-view").setAttribute("aria-pressed",String(v==="orbit"));$("plan-view").setAttribute("aria-pressed",String(v==="plan"));$("edit").hidden=v!=="plan";$("canvas-hint").textContent=v==="plan"?"Drag a seating group · use arrows to fine-tune":"Drag to rotate · scroll to zoom";$("left").disabled=v==="plan";$("right").disabled=v==="plan";requestDraw();}
for(const id of ids){$(id).addEventListener("change",()=>{readFields(id);put();});if($(id).type==="number")$(id).addEventListener("input",()=>{if($(id).value!==""&&$(id).validity.valid)readFields(id);});}
document.querySelectorAll("[data-moment]").forEach(b=>b.addEventListener("click",()=>{s.moment=b.dataset.moment;put();summary();requestDraw();}));
$("fit").addEventListener("click",()=>{readFields("layout");put();status("Layout arranged from the current venue and guest count.");});
$("reset").addEventListener("click",()=>{s=clean(DEFAULT);selected="";put();setView("orbit");resetCamera();replan();status("Default wedding concept restored.");});
$("clear-moves").addEventListener("click",()=>{replan(true);status("Seating groups restored to their automatic positions.");});
$("orbit-view").addEventListener("click",()=>setView("orbit"));$("plan-view").addEventListener("click",()=>setView("plan"));
$("selected").addEventListener("change",e=>selectGroup(e.target.value));
document.querySelectorAll("[data-move]").forEach(b=>b.addEventListener("click",()=>{const g=plan.groups.find(x=>x.id===selected);if(!g){$("layout-warning").textContent="Select a seating group first.";return;}const [dx,dz]=b.dataset.move.split(",").map(Number);if(!moveGroup(g.id,g.x+dx,g.z+dz))$("layout-warning").textContent="That position overlaps another group, aisle or the available seating area. Try a different direction.";else summary();}));
function rotate(d){if(view==="orbit"){yaw+=d;requestDraw();}}
function scale(d){zoom=clamp(zoom*d,.65,2.2);requestDraw();}
$("left").addEventListener("click",()=>rotate(-.23));$("right").addEventListener("click",()=>rotate(.23));$("plus").addEventListener("click",()=>scale(1.14));$("minus").addEventListener("click",()=>scale(1/1.14));$("front").addEventListener("click",resetCamera);
cv.addEventListener("pointerdown",e=>{if(!projection)return;cv.setPointerCapture(e.pointerId);const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;if(view==="plan"){const [wx,wz]=projection.unproject(x,y);const g=plan.groups.find(g=>Math.abs(wx-g.x)<=g.halfW&&Math.abs(wz-g.z)<=g.r);if(g){selectGroup(g.id);drag={id:g.id,dx:g.x-wx,dz:g.z-wz};}else selectGroup("");}else drag={x:e.clientX,y:e.clientY,yaw,tilt};});
cv.addEventListener("pointermove",e=>{if(!drag)return;if(view==="plan"&&drag.id){const r=cv.getBoundingClientRect(),[wx,wz]=projection.unproject(e.clientX-r.left,e.clientY-r.top);if(moveGroup(drag.id,wx+drag.dx,wz+drag.dz))summary();}else if(view==="orbit"){yaw=drag.yaw+(e.clientX-drag.x)*.009;tilt=clamp(drag.tilt+(e.clientY-drag.y)*.005,.22,1.34);requestDraw();}});
const endDrag=()=>{drag=null;};cv.addEventListener("pointerup",endDrag);cv.addEventListener("pointercancel",endDrag);
cv.addEventListener("wheel",e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.0015));},{passive:false});
cv.addEventListener("keydown",e=>{if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","+","=","-","0"].includes(e.key)){e.preventDefault();if(e.key==="ArrowLeft")rotate(-.18);if(e.key==="ArrowRight")rotate(.18);if(view==="orbit"&&e.key==="ArrowUp"){tilt=clamp(tilt+.12,.22,1.34);requestDraw();}if(view==="orbit"&&e.key==="ArrowDown"){tilt=clamp(tilt-.12,.22,1.34);requestDraw();}if(e.key==="+"||e.key==="=")scale(1.1);if(e.key==="-")scale(.91);if(e.key==="0")resetCamera();}});
$("save").addEventListener("click",()=>{try{localStorage.setItem(storageKey,JSON.stringify(s));status("Concept saved on this device.");}catch(_){status("This browser cannot save locally. Copy a share link or download the image instead.");}});
$("load").addEventListener("click",()=>{try{const x=localStorage.getItem(storageKey);if(!x){status("No saved concept on this device yet.");return;}s=clean(JSON.parse(x));put();replan();status("Saved concept restored.");}catch(_){status("Saved concept could not be opened. Create a new one.");}});
$("copy").addEventListener("click",async()=>{const url=new URL(location.href);url.hash=encode({...s,budget:$("share-budget").checked?s.budget:0});url.search="";$("share").hidden=false;$("share-url").value=url.href;try{await navigator.clipboard.writeText(url.href);status("Share link copied. Anyone with it can open the concept"+($("share-budget").checked?" (budget included).":" (budget excluded)."));}catch(_){$("share-url").focus();$("share-url").select();status("Copy the highlighted link to share your concept.");}});
$("download").addEventListener("click",()=>{try{render();const tmp=document.createElement("canvas"),ratio=cv.width/cv.getBoundingClientRect().width;tmp.width=cv.width;tmp.height=cv.height+Math.round(80*ratio);const c=tmp.getContext("2d");c.fillStyle="#0b0b10";c.fillRect(0,0,tmp.width,tmp.height);c.drawImage(cv,0,0);c.fillStyle="#f4ede1";c.font="bold "+18*ratio+"px Arial";c.fillText("SHOWME EVENT VISION",12*ratio,cv.height+21*ratio,tmp.width-24*ratio);c.font="bold "+14*ratio+"px Arial";c.fillText(EVENT[s.event],12*ratio,cv.height+40*ratio,tmp.width-24*ratio);c.font=12*ratio+"px Arial";c.fillStyle="#d0c3ac";c.fillText(plan.seats+" / "+s.guests+" guests · "+s.width+" × "+s.length+" m · "+MOMENTS[s.moment]+" · Concept only",12*ratio,cv.height+60*ratio,tmp.width-24*ratio);tmp.toBlob(blob=>{if(!blob){status("Could not generate the image.");return;}const a=document.createElement("a"),url=URL.createObjectURL(blob);a.href=url;a.download="showme-event-vision.png";a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);status("Concept image generated.");},"image/png");}catch(_){status("Image export unavailable. Use Print concept instead.");}});
$("print").addEventListener("click",()=>window.print());window.addEventListener("hashchange",()=>{const x=decode(location.hash);if(x){s=x;put();replan();status("Shared concept loaded.");}});
if("ResizeObserver" in window)new ResizeObserver(requestDraw).observe($("viewport"));else window.addEventListener("resize",requestDraw);
put();summary();requestDraw();
})(typeof window!=="undefined"?window:globalThis);
