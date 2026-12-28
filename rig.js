/* ShowMe 360 stage. The first booking page engine, shared by the home page, the rates page and the booking page.
   Plain 2D canvas with a small perspective projection, no library, no outside files.
     const rig = ShowmeRig360.mount(root)          root holds a <canvas> and optional [data-view] buttons
     rig.set(quantities, {look, energy, soft})     look = a key of LOOK, energy = 0 to 1 (left out: taken from the gear)
     rig.front()  rig.pulse()  rig.drawn()
   World units are metres: x = stage left/right, y = up, z = toward the audience.
   Quantities are what the visitor picked or what a package contains, never stock levels. Prices live in the HTML. */
(()=>{
/* Most of each kind the picture draws. Lists and totals always keep the exact number */
const CAPS={par:100,beam:40,cob:20,strobe:40,fog:10,smoke:10,spark:16,tstand:12};
/* Two PAR colours + one beam colour per event type and per wash colour, as r,g,b */
const LOOK={wedding:["232,34,104","255,176,92","255,214,236"],church:["122,92,255","255,170,84","206,222,255"],corporate:["84,140,255","236,240,255","214,230,255"],concert:["236,28,98","60,170,255","190,232,255"],funeral:["150,120,235","255,206,150","240,232,255"],custom:["232,34,104","84,140,255","214,230,255"],
 magenta:["232,34,104","255,176,92","255,214,236"],amber:["255,150,48","255,196,110","255,236,206"],violet:["132,88,255","176,140,255","222,210,255"],blue:["58,124,255","120,190,255","206,226,255"],white:["255,232,204","226,234,255","240,244,255"]};
const {sin,cos,PI,hypot,min,max,floor,ceil,abs,round,exp}=Math,TAU=PI*2;
const WARM="255,214,158",STEEL="#8d8a88",DARK="#1d1d25";
const DX=3.2,DZ=2.1,DY=.6,TZ=-2.55,TY=4.5,DIST=17,PZ=.7;
const YAW0=.34,TILT0=.4,TILT=[.05,1.22],ZOOM=[.7,2.2],GRID=7,GZ=2;
const DESK=[0,6];

/* The audience: curved rows from the deck edge to the back of the floor. Seeded once, so nobody ever changes place.
   Gear that stands among them only fades out the people it would stand on. */
const PEOPLE=[];{
 let s=11;const r=()=>(s=s*16807%2147483647)/2147483647;
 const CLOTH=[[74,24,40],[30,36,74],[96,66,26],[28,62,56],[196,186,168],[24,24,30],[88,34,78],[128,48,30],[52,54,64],[150,122,70]],SKIN=[[92,58,40],[70,44,31],[112,72,48],[58,37,27]];
 for(let row=0;row<7;row++)for(let x=-5.3+row%2*.3;x<=5.35;x+=.56+r()*.18){
  const z=3.45+row*.63+r()*.16-x*x*.034;
  PEOPLE.push({x:x+(r()-.5)*.08,z,h:1.36+r()*.2,w:.18+r()*.04,cloth:CLOTH[r()*CLOTH.length|0],skin:SKIN[r()*SKIN.length|0],wrap:r()<.2,
   ph:r()*TAU,bob:1.8+r()*.9,sway:.65+r()*.5,amt:.6+r()*.7,keen:r(),side:r()>.5?1:-1,both:r()>.6,phone:r(),thin:r()>.55,near:1-row*.085,on:1,to:1});
 }
 PEOPLE.push({x:.32,z:DESK[1]+.78,h:1.5,w:.2,cloth:[20,20,26],skin:SKIN[1],ph:1,bob:1.9,sway:.7,amt:.5,keen:2,side:1,phone:2,near:.55,crew:true,on:0,to:0}); /* whoever runs the desk */
}

function mount(root){
 const cv=root.querySelector("canvas"),ctx=cv.getContext("2d"),btn=k=>root.querySelector(`[data-view="${k}"]`);
 const calm=matchMedia("(prefers-reduced-motion:reduce)"),saver=!!(navigator.connection&&navigator.connection.saveData),still=()=>calm.matches||saver;
 const folk=PEOPLE.map(c=>({...c}));
 let look=LOOK.wedding,tint=look[0].split(",").map(Number),items=[],pools=[],dim={par:1,beam:1,cob:1,strobe:1,fog:1,spark:1};
 let movers=[],spots={},before={},mood=.5,moodTo=.5,spill=0,flash=0,flashed=-9;
 let W=0,H=0,dpr=1,F=1,cx=0,cy=0,yaw=YAW0,tilt=TILT0,zoom=1,zoomTo=1,sa=0,ca=1,sp=sin(TILT0),cp=cos(TILT0),cam=[0,0,1];
 let spin=!still(),live=!still(),seen=true,raf=0,last=0,clock=2.4,power=1,vel=0,velT=0,goal=null,drag=null,pinch=null,slow=0,cap=min(2,devicePixelRatio||1);
 const clamp=(v,[a,b])=>min(b,max(a,v));
 const norm=v=>{const l=hypot(...v)||1;return[v[0]/l,v[1]/l,v[2]/l]};
 const add=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 /* Returns screen x, screen y, pixels per metre, distance from camera */
 function P(p){
  const pz=p[2]-PZ,x=p[0]*ca+pz*sa,z=pz*ca-p[0]*sa,y=p[1]-2.35,d=DIST-(z*cp+y*sp),s=F/d;
  return[cx+x*s,cy-(y*cp-z*sp)*s,s,d];
 }
 function path(pts,close){ctx.beginPath();pts.forEach((p,i)=>{const q=P(p);i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])});if(close)ctx.closePath()}
 function lines(segs,w,color){
  ctx.beginPath();let s=1;
  for(const[a,b]of segs){const p=P(a),q=P(b);s=p[2];ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1])}
  ctx.lineWidth=max(.8,w*s);ctx.strokeStyle=color;ctx.stroke();
 }
 function basis(d){const u=norm(cross(d,abs(d[1])>.9?[1,0,0]:[0,1,0]));return[u,cross(d,u)]}
 function disc(c,d,r,n=14){
  const[u,v]=basis(d);ctx.beginPath();
  for(let i=0;i<n;i++){const a=i/n*TAU,q=P(add(add(c,u,cos(a)*r),v,sin(a)*r));i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])}
  ctx.closePath();
 }
 /* Soft light sprites are drawn once per colour, then reused */
 const sprites={};
 function sprite(c){
  if(sprites[c])return sprites[c];
  const s=document.createElement("canvas");s.width=s.height=96;const g=s.getContext("2d"),r=g.createRadialGradient(48,48,0,48,48,48);
  [[0,1],[.18,.62],[.42,.22],[.7,.06],[1,0]].forEach(([o,a])=>r.addColorStop(o,`rgba(${c},${a})`));
  g.fillStyle=r;g.fillRect(0,0,96,96);return sprites[c]=s;
 }
 function glow(x,y,rx,ry,c,a){if(a<.01)return;ctx.globalCompositeOperation="lighter";ctx.globalAlpha=min(1,a);ctx.drawImage(sprite(c),x-rx,y-ry,rx*2,ry*2);ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over"}
 function pool(p,r,c,a){const q=P(p);glow(q[0],q[1],r*q[2],r*q[2]*(sp+.04),c,a*power)}
 /* A light cone: nested quads, bright core, soft edge, fading along its length */
 function cone(p,d,len,r0,r1,c,a){
  if(a*power<.01)return;
  const A=P(p),B=P(add(p,d,len)),dx=B[0]-A[0],dy=B[1]-A[1],l=hypot(dx,dy),wa=r0*A[2],wb=r1*B[2];
  if(l<4)return;
  const f=min(1,l/(wb*1.6)),nx=-dy/l,ny=dx/l,g=ctx.createLinearGradient(A[0],A[1],B[0],B[1]);
  g.addColorStop(0,`rgba(${c},${a*f*power})`);g.addColorStop(.45,`rgba(${c},${a*f*power*.42})`);g.addColorStop(1,`rgba(${c},0)`);
  ctx.globalCompositeOperation="lighter";ctx.fillStyle=g;
  for(const k of a>.3?[1,.62,.3]:[1,.55]){ctx.beginPath();ctx.moveTo(A[0]+nx*wa*k,A[1]+ny*wa*k);ctx.lineTo(B[0]+nx*wb*k,B[1]+ny*wb*k);ctx.lineTo(B[0]-nx*wb*k,B[1]-ny*wb*k);ctx.lineTo(A[0]-nx*wa*k,A[1]-ny*wa*k);ctx.fill()}
  ctx.globalCompositeOperation="source-over";
 }
 /* Round fixture body with a lit lens on its front face */
 function can(c,d,len,r,color,led){
  const b=add(c,d,-len/2),f=add(c,d,len/2),facing=dot(d,cam),A=P(b),B=P(f),dx=B[0]-A[0],dy=B[1]-A[1],l=hypot(dx,dy);
  const back=()=>{disc(b,d,r*.86);ctx.fillStyle="#26262f";ctx.fill();ctx.lineWidth=1;ctx.strokeStyle="rgba(244,237,225,.2)";ctx.stroke()};
  const front=()=>{
   disc(f,d,r);ctx.fillStyle="#0c0c11";ctx.fill();ctx.lineWidth=1;ctx.strokeStyle="rgba(244,237,225,.35)";ctx.stroke();
   if(facing<=0)return;
   disc(f,d,r*.8);ctx.fillStyle=`rgba(${color},${.25+.6*power})`;ctx.fill();
   if(led&&B[2]*r>7){const[u,v]=basis(d);ctx.fillStyle="rgba(255,255,255,.85)";for(let i=0;i<7;i++){const a=i/6*TAU,k=i<6?r*.5:0,q=P(add(add(f,u,cos(a)*k),v,sin(a)*k));ctx.beginPath();ctx.arc(q[0],q[1],B[2]*r*.13,0,TAU);ctx.fill()}}
   else if(!led){disc(f,d,r*.42);ctx.fillStyle=`rgba(255,255,255,${.9*power})`;ctx.fill()}
  };
  const body=()=>{
   if(l<1)return;const nx=-dy/l*r,ny=dx/l*r,s0=A[2]*.86,s1=B[2];
   ctx.beginPath();ctx.moveTo(A[0]+nx*s0,A[1]+ny*s0);ctx.lineTo(B[0]+nx*s1,B[1]+ny*s1);ctx.lineTo(B[0]-nx*s1,B[1]-ny*s1);ctx.lineTo(A[0]-nx*s0,A[1]-ny*s0);ctx.closePath();
   ctx.fillStyle=DARK;ctx.fill();ctx.lineWidth=1;ctx.strokeStyle="rgba(244,237,225,.28)";ctx.stroke();
  };
  if(facing>0){back();body();front();const q=P(f),k=facing*facing;glow(q[0],q[1],r*q[2]*(2+2.4*k),r*q[2]*(2+2.4*k),color,(.28+.6*k)*power)}else{front();body();back()}
 }
 /* Box from centre, half sizes and turn. Only faces toward the camera are drawn */
 function box(c,h,t,fill,face){
  const X=[cos(t),0,sin(t)],Z=[-sin(t),0,cos(t)],Y=[0,1,0],ax=[X,Y,Z];
  for(let i=0;i<3;i++)for(const s of[-1,1]){
   if(dot(ax[i],cam)*s<=0)continue;
   const m=add(c,ax[i],h[i]*s),u=ax[(i+1)%3],v=ax[(i+2)%3],hu=h[(i+1)%3],hv=h[(i+2)%3];
   path([[1,1],[1,-1],[-1,-1],[-1,1]].map(([a,b])=>add(add(m,u,hu*a),v,hv*b)),1);
   ctx.fillStyle=i===1?"#2b2b35":fill;ctx.fill();ctx.lineWidth=1;ctx.strokeStyle="rgba(244,237,225,.24)";ctx.stroke();
   if(face&&i===2&&s===1)face(m,X,Y,h);
  }
 }
 const put=(p,draw,kind)=>items.push({p,draw,kind});
 /* A fixture starts from where its predecessor stood and glides to its new place, so adding one light never makes the rig jump */
 function at(kind,to){
  const list=spots[kind]=spots[kind]||[],from=before[kind]&&before[kind][list.length],p=[...(from&&!still()?from:to)];
  list.push(p);if(from)movers.push({p,to});return p;
 }
 const facingAway=d=>dot(d,cam)<0;

 function par(p,d,c,reach,a){
  d=norm(d);p=at("par",p);a*=dim.par;
  put(p,()=>{const f=add(p,d,.16);if(facingAway(d))cone(f,d,reach,.15,reach*.3,c,a*1.25);can(p,d,.32,.2,c,true);if(!facingAway(d))cone(f,d,reach,.15,reach*.3,c,a*1.25)},"par");
  return p;
 }
 function cob(p,d,len=3.2){
  d=norm(d);p=at("cob",p);const[u,v]=basis(d);
  put(p,()=>{
   const f=add(p,d,.2),away=facingAway(d),doors=()=>{
    for(const[w,o]of[[u,v],[u,v],[v,u],[v,u]].map((q,i)=>[i%2?q[0]:q[0].map(n=>-n),q[1]])){
     const e=add(f,w,.2),g=add(add(f,w,.4),d,.2);path([add(e,o,-.18),add(e,o,.18),add(g,o,.22),add(g,o,-.22)],1);
     ctx.fillStyle=DARK;ctx.fill();ctx.lineWidth=1;ctx.strokeStyle="rgba(244,237,225,.32)";ctx.stroke()}};
   if(away){cone(f,d,len,.16,len*.31,WARM,.13*dim.cob);doors()}
   can(p,d,.4,.2,WARM,false);
   if(!away){doors();cone(f,d,len,.16,len*.31,WARM,.13*dim.cob)}
  },"cob");
 }
 /* Moving head: base, yoke, head and a tight beam with a slow sway */
 function beam(p,d,hang,i){
  p=at("beam",p);
  put(p,()=>{
   const s=clock*.42+i*1.7,dir=norm([d[0]+sin(s)*.13,d[1],d[2]+cos(s*.8)*.1]),k=hang?-1:1,b=add(p,[0,1,0],-.36*k),t=.4*(i%2?1:-1);
   const len=dir[1]<0?min(9,p[1]/-dir[1]):6.6,f=add(p,dir,.27),side=[cos(t),0,sin(t)],up=[0,.3*k,0],away=facingAway(dir);
   box(b,[.2,.09,.17],t,DARK);
   lines([-1,1].map(q=>{const e=add(b,side,.2*q);return[e,add(e,up,1.15)]}),.07,"#3a3a46");
   if(away)cone(f,dir,len,.07,.2,look[2],.62*dim.beam);
   can(p,dir,.52,.17,look[2],false);
   if(!away)cone(f,dir,len,.07,.2,look[2],.62*dim.beam);
   if(dir[1]<0)pool(add(f,dir,len),.7,look[2],.5*dim.beam);
  },"beam");
 }
 /* Strobes breathe slowly. Real flashing would break the three-flash safety limit */
 function strobe(p,t,i,kind="strobe"){
  p=at(kind,p);
  put(p,()=>box(p,[.27,.15,.09],t,DARK,(m,X,Y,h)=>{
   const a=min(1,.55+.25*sin(clock*1.3+i)+flash*.3)*power,q=P(m);
   for(const[r,c]of[[.62,"190,226,255"],[0,"255,196,110"],[-.62,"190,226,255"]]){
    const y=r*h[1],hh=r?.055:.02;path([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>add(add(m,X,h[0]*.86*u),Y,y+hh*v)),1);ctx.fillStyle=`rgba(${c},${.3+a*.7})`;ctx.fill()}
   glow(q[0],q[1],.85*q[2],.6*q[2],"190,226,255",a*.55*dim.strobe)}),kind);
 }
 function fog(p,i){
  const s=p[0]<0?-1:1;p=at("fog",p);
  put(p,()=>{
   box(p,[.3,.16,.2],0,DARK);
   lines([[add(p,[-.2,.16,0],1),add(p,[-.2,.34,0],1)],[add(p,[-.2,.34,0],1),add(p,[.2,.34,0],1)],[add(p,[.2,.34,0],1),add(p,[.2,.16,0],1)]],.04,"#4a4a56");
   for(let k=0;k<11;k++){const t=(k/11+clock*.035)%1,q=P([p[0]-s*(.3+t*4.6),.35+t*.7+sin(k*2.4)*.16,p[2]+.4+sin(k*1.9+i)*.9*t]),r=(.35+t*1.5)*q[2];glow(q[0],q[1],r,r*.55,"196,190,204",.34*dim.fog*sin(t*PI)*max(.35,power))}
  },"fog");
 }
 function fountain(p,i){
  p=at("spark",p);const N=54*dim.spark|0;
  put(p,()=>{
   box(p,[.15,.13,.15],0,DARK);const o=add(p,[0,1,0],.14),q=P(o);
   ctx.globalCompositeOperation="lighter";ctx.lineCap="round";
   for(let pass=0;pass<2;pass++){
    ctx.beginPath();
    for(let k=pass;k<N;k+=2){
     const h1=sin(k*12.9898+i*7)*43758.5453%1,h2=sin(k*78.233+i*3)*12543.123%1,T=.95+.35*abs(h2),t=(k/N+clock*.8)%1*T,vx=h1*.62,vz=h2*.62,vy=4.5+abs(h1)*1.2;
     const at=u=>P([o[0]+vx*u,max(p[1]-.1,o[1]+vy*u-3.7*u*u),o[2]+vz*u]),a=at(t),b=at(min(T,t+.05));ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1])}
    ctx.lineWidth=max(1,(pass?.03:.05)*q[2]);ctx.strokeStyle=pass?`rgba(255,240,205,${.85*power})`:`rgba(255,178,84,${.7*power})`;ctx.stroke()}
   ctx.lineCap="butt";ctx.globalCompositeOperation="source-over";
   const m=P(add(o,[0,1,0],.75));glow(m[0],m[1],.55*m[2],1.25*m[2],"255,186,96",.42*power);glow(q[0],q[1],.4*q[2],.4*q[2],"255,232,190",.9*power);
  },"spark");
 }
 function ball(p,top){
  const R=.42;
  put(p,()=>{
   const q=P(p),t=clock*.35,a=P(add(p,[0,1,0],R)),b=P([p[0],top,p[2]]);
   const g=ctx.createLinearGradient(a[0],a[1],b[0],b[1]);g.addColorStop(0,"rgba(200,196,190,.9)");g.addColorStop(1,top>5?"rgba(200,196,190,0)":"rgba(200,196,190,.9)");
   ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineWidth=max(1,.035*q[2]);ctx.strokeStyle=g;ctx.stroke();
   ctx.beginPath();ctx.arc(q[0],q[1],R*q[2],0,TAU);ctx.fillStyle="#33333d";ctx.fill();
   const rows=9,cols=20,at=(u,v)=>[cos(v)*cos(u),sin(v),cos(v)*sin(u)];
   for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const v0=-PI/2+r/rows*PI+.03,v1=v0+PI/rows-.06,u0=c/cols*TAU+t,u1=u0+TAU/cols*.84,n=at((u0+u1)/2,(v0+v1)/2),f=dot(n,cam);if(f<.06)continue;
    const spark=(sin((r*31+c*17)*4.1)+1)/2,hit=max(0,sin(u0*3+r*1.3+yaw*2)),l=60+f*70+spark*50+hit*hit*110*power;
    path([[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([u,v])=>add(p,at(u,v),R)),1);ctx.fillStyle=`rgb(${l},${l*.97|0},${min(255,l*1.05)|0})`;ctx.fill()}
   glow(q[0]-R*.3*q[2],q[1]-R*.35*q[2],R*1.5*q[2],R*1.5*q[2],look[2],.5*power);
  },"mirror");
  for(let i=0;i<30;i++)pools.push(()=>{const u=i*2.4+clock*.12,r=1.7+(i*.618%1)*4;pool([p[0]+cos(u)*r,.01,p[2]+1.6+sin(u)*r],.17,"255,240,225",.55)});
 }
 /* T-stand: tripod, mast and a lattice bar. Returns the hanging positions */
 function stand(x0,z0,ax,az){
  const u=[az,0,-ax],top=3.15,c0=[x0,top,z0],m=at("tstand",[x0,.5,z0]),c=at("tbar",[x0,top,z0]);
  put(m,()=>{const x=m[0],z=m[2];
   const feet=[0,1,2].map(i=>{const a=i*TAU/3+.5;return[[x,.95,z],[x+cos(a)*.7,.03,z+sin(a)*.7]]});
   lines(feet,.055,STEEL);lines(feet.map(([,f])=>[[x,.4,z],add([x,.4,z],[f[0]-x,-.12,f[2]-z],.42)]),.035,"#5d5b5e");
   lines([[[x,.3,z],[x,2,z]]],.11,"#6d6b6e");lines([[[x,2,z],[x,top,z]]],.075,STEEL);
  },"tstand");
  put(c,()=>{
   const a=add(c,u,-1.25),b=add(c,u,1.25),up=[0,.2,0];lines([[a,b],[add(a,up,1),add(b,up,1)]],.05,STEEL);
   const z=[];for(let i=0;i<10;i++){const p=add(a,u,i*.25),q=add(a,u,(i+1)*.25);z.push(i%2?[add(p,up,1),q]:[p,add(q,up,1)])}lines(z,.025,"#6d6b6e");
  });
  return[-1.1,-.66,-.22,.22,.66,1.1].map(k=>add(add(c0,u,k),[0,-.3,0],1));
 }
 /* One truss bay = its own depth-sorted item, so near bays cover far ones */
 function bay(a,b,u,v,w=.17){
  const m=add(a,[b[0]-a[0],b[1]-a[1],b[2]-a[2]],.5),k=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j])=>[add(add(a,u,i*w),v,j*w),add(add(b,u,i*w),v,j*w)]);
  put(m,()=>{lines(k.map((e,i)=>[e[0],k[(i+1)%4][1]]),.022,"#6d6b6e");lines(k,.05,"#a19d99")});
 }

 /* Smoke machine: a bigger case that throws a tall plume and leaves haze over the rig */
 function smoke(p,i){
  p=at("smoke",p);
  put(p,()=>{
   box(p,[.36,.22,.26],0,DARK);lines([[add(p,[-.24,.22,0],1),add(p,[-.24,.4,0],1)],[add(p,[-.24,.4,0],1),add(p,[.24,.4,0],1)],[add(p,[.24,.4,0],1),add(p,[.24,.22,0],1)]],.045,"#5a5a66");
   const n=P(add(p,[0,.06,.27],1));ctx.beginPath();ctx.arc(n[0],n[1],.07*n[2],0,TAU);ctx.fillStyle="#08080c";ctx.fill();
   for(let k=0;k<10;k++){const t=(k/10+clock*.045)%1,q=P([p[0]+sin(k*2.4+i+clock*.2)*(.15+t*.9),p[1]+.3+t*4.6,p[2]+.3+cos(k*1.7+i)*.5*t]),r=(.3+t*1.25)*q[2];glow(q[0],q[1],r,r*.9,"196,190,204",.36*dim.fog*sin(PI*min(1,t*.9+.1))*max(.35,power))}
  },"smoke");
 }
 /* COB on its own light stand, for lists that have spotlights but no T-stand to hang them from */
 function cobStand(x,z,len){
  const m=at("cobleg",[x,.4,z]);
  put(m,()=>{const[a,,c]=m;lines([0,1,2].map(i=>{const t=i*TAU/3+.5;return[[a,.7,c],[a+cos(t)*.45,.03,c+sin(t)*.45]]}),.045,STEEL);lines([[[a,.25,c],[a,1.95,c]]],.06,STEEL)});
  cob([x,2.15,z],[-x*.75,-1.2,-z],len);
 }
 /* LED screen: six cabinet columns, each its own depth-sorted item. The picture on it is painted once */
 let art=null;
 function screenArt(){
  if(art)return art;art=document.createElement("canvas");art.width=1024;art.height=288;const g=art.getContext("2d");
  const b=g.createLinearGradient(0,0,1024,288);[[0,"#1c0716"],[.3,"#8d0f3c"],[.52,"#d81f5c"],[.72,"#e0904a"],[1,"#2a0a1c"]].forEach(c=>b.addColorStop(...c));g.fillStyle=b;g.fillRect(0,0,1024,288);
  g.globalCompositeOperation="lighter";
  for(let i=0;i<9;i++){const x=70+i*112;g.beginPath();g.moveTo(x,300);g.lineTo(x-150+i*32,-10);g.lineTo(x-90+i*32,-10);g.closePath();g.fillStyle=i%2?"rgba(255,196,120,.17)":"rgba(255,120,160,.15)";g.fill()}
  g.globalCompositeOperation="source-over";g.fillStyle="rgba(6,4,8,.3)";for(let y=0;y<288;y+=6)g.fillRect(0,y,1024,2);return art;
 }
 function screen(){
  const X0=-2,X1=2,Y0=.98,Y1=3.23,Z=-2.32,n=6,w=(X1-X0)/n;
  for(let i=0;i<n;i++){
   const x=X0+i*w,p=[x+w/2,(Y0+Y1)/2,Z];
   put([p[0],p[1],Z-.55],()=>{ /* sorted a little further back, so beams off the truss stay in front of it and hidden from behind */
    if(cam[2]<=0){
     path([[x,Y0,Z],[x+w,Y0,Z],[x+w,Y1,Z],[x,Y1,Z]],1);ctx.fillStyle="#17171e";ctx.fill();ctx.lineWidth=1;ctx.strokeStyle="rgba(244,237,225,.24)";ctx.stroke();
     lines([1,2].map(k=>[[x,Y0+.75*k,Z],[x+w,Y0+.75*k,Z]]).concat([[[x+w/2,Y0+.1,Z],[x+w/2,Y1-.1,Z]]]),.03,"rgba(244,237,225,.16)");
     if(i===1||i===4)lines([[[x+w/2,Y1-.3,Z],[x+w/2,.02,Z-.75]],[[x+w/2,.03,Z],[x+w/2,.03,Z-.75]]],.06,STEEL);return}
    const a=P([x,Y1,Z]),b=P([x+w,Y1,Z]),c=P([x,Y0,Z]),im=screenArt(),sw=512/n,sx=256+230*sin(clock*.16)+i*sw;
    ctx.save();ctx.transform((b[0]-a[0])/sw,(b[1]-a[1])/sw,(c[0]-a[0])/288,(c[1]-a[1])/288,a[0],a[1]);ctx.globalAlpha=.25+.75*power;ctx.drawImage(im,sx,0,sw,288,0,0,sw+.4,288);ctx.restore();
    lines([[[x,Y0,Z],[x,Y1,Z]],[[x,Y0+.75,Z],[x+w,Y0+.75,Z]],[[x,Y0+1.5,Z],[x+w,Y0+1.5,Z]]],.012,"rgba(6,6,10,.55)");
    lines([[[x,Y1,Z],[x+w,Y1,Z]],[[x,Y0,Z],[x+w,Y0,Z]]].concat(i===0?[[[x,Y0,Z],[x,Y1,Z]]]:i===n-1?[[[x+w,Y0,Z],[x+w,Y1,Z]]]:[]),.05,"#3a3a46");
    const q=P(p);glow(q[0],q[1],1.1*q[2],1.7*q[2],"226,60,110",.2*power*cam[2]);
   },i?"":"screen");
  }
  pools.push(()=>pool([0,.01,.6],4,"226,60,110",.22));
 }
 /* Strobe wall: a rack of 18 panels behind the deck, split in two when the LED screen takes the middle */
 function wall(split){
  const xs=split?[-3.62,-3.04,-2.46,2.46,3.04,3.62]:[-1.5,-.9,-.3,.3,.9,1.5];let i=0;
  for(const g of split?[[-3.9,-2.2],[2.2,3.9]]:[[-1.82,1.82]])put([(g[0]+g[1])/2,1.5,-2.5],()=>lines([[[g[0],.03,-2.45],[g[0],3.1,-2.45]],[[g[1],.03,-2.45],[g[1],3.1,-2.45]],...[1.05,1.72,2.39,3.06].map(y=>[[g[0],y,-2.45],[g[1],y,-2.45]])],.055,STEEL));
  for(const x of xs)for(const y of[1.38,2.05,2.72])strobe([x,y,-2.3],0,i++,"wall");
 }
 /* DMX desk in the middle of the audience, with a clear line to the stage. The faders slope toward the operator */
 function desk(){
  const[x,z]=DESK,hw=.86,z0=z-.36,z1=z+.36,hi=1.22,lo=1;
  put([x,.5,z],()=>{
   box([x,.5,z],[hw,.5,.36],0,"#191920");
   if(cam[2]<0){path([[x-hw,lo,z0],[x+hw,lo,z0],[x+hw,hi,z0],[x-hw,hi,z0]],1);ctx.fillStyle="#22222b";ctx.fill();ctx.lineWidth=1;ctx.strokeStyle="rgba(244,237,225,.24)";ctx.stroke()}
   for(const s of[-1,1])if(cam[0]*s>0){path([[x+hw*s,lo,z0],[x+hw*s,lo,z1],[x+hw*s,hi,z0]],1);ctx.fillStyle="#22222b";ctx.fill()}
   const on=(u,v)=>[x-hw+u*hw*2,hi+(lo-hi)*v,z0+(z1-z0)*v],quad=(u,v,a,b,c)=>{path([on(u,v),on(u+a,v),on(u+a,v+b),on(u,v+b)],1);ctx.fillStyle=c;ctx.fill()};
   if(cam[1]*.72+cam[2]*.22>0){
    quad(0,0,1,1,"#262630");
    for(let r=0;r<2;r++)for(let i=0;i<12;i++)quad(.05+i*.076,.1+r*.17,.05,.1,sin(clock*1.4+i*1.3+r*2)>.1?`rgba(${look[(i+r)%2]},.95)`:"#4a4a57");
    for(let i=0;i<12;i++){const u=.075+i*.076,v=.56+.26*(.5+.5*sin(clock*.3+i*1.9));lines([[on(u,.52),on(u,.92)]],.012,"#0b0b10");quad(u-.017,v,.034,.07,"#d9d2c5")}
   }
   const q=P([x,hi,z]);glow(q[0],q[1],1.1*q[2],.55*q[2],look[0],.2*power);
  },"dmx");
 }

 /* One person. From the audience side we see backs with a rim of stage light, from the stage side the light falls on them */
 function person(c){
  const e=mood,sway=sin(clock*c.sway+c.ph)*c.amt*(.008+.05*e),bob=abs(sin(clock*c.bob*.5+c.ph))*c.amt*(.004+.055*e*e);
  const away=max(0,-cam[2]),a=c.on*(c.thin?1-.8*away:1);if(a<.03)return;
  const x=c.x+sway,hd=P([x,c.h-.13+bob,c.z]),s=hd[2];
  if(hd[0]<-s||hd[0]>W+s||hd[1]-s>H)return;
  const sh=P([c.x+sway*.7,c.h-.36+bob,c.z]),ft=P([c.x,0,c.z]),w=c.w*s*(.66+.34*abs(ca)),dip=.09*s+.1*s*sp,hr=.1*s;
  const lit=spill*c.near*(.35+.65*power),k=.2+lit*(.24+.12*abs(sa)+.5*away),mix=(b,m)=>`rgb(${b.map((v,i)=>min(255,v*m*1.25+tint[i]*lit*(.05+.1*away))|0)})`;
  const cloth=mix(c.cloth,k),skin=mix(c.skin,k*1.35),hair=mix([26,20,20],k);
  ctx.globalAlpha=a;
  /* raised arms and phones, more of them the livelier the event. None at a quiet service */
  const arm=c.keen<(e-.24)*.42?1:0,hold=!c.crew&&c.phone<(e-.3)*.22;
  const reach=(side,ph)=>{const v=sin(clock*c.sway*1.5+c.ph+side)*(ph?.015:.11),p=[P([x+side*c.w*.86,c.h-.38+bob,c.z]),P([x+side*(c.w+.1),c.h-(ph?.42:.16)+bob,c.z-.1]),P([x+side*(ph?.12:.24)+v,c.h+(ph?.1:.3)+bob*1.6,c.z-.16])];
   ctx.lineCap=ctx.lineJoin="round";ctx.lineWidth=max(1,.075*s);ctx.strokeStyle=skin;ctx.beginPath();p.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.stroke();ctx.lineCap="butt";ctx.lineJoin="miter";return p[2]};
  ctx.fillStyle=cloth;ctx.beginPath();ctx.moveTo(ft[0]-w*.62,ft[1]);ctx.lineTo(sh[0]-w,sh[1]+dip*1.3);ctx.quadraticCurveTo(sh[0]-w,sh[1]-dip*.1,sh[0]-w*.4,sh[1]-dip*.55);ctx.lineTo(sh[0]+w*.4,sh[1]-dip*.55);ctx.quadraticCurveTo(sh[0]+w,sh[1]-dip*.1,sh[0]+w,sh[1]+dip*1.3);ctx.lineTo(ft[0]+w*.62,ft[1]);ctx.fill();
  if(sp>.5){ctx.beginPath();ctx.ellipse(sh[0],sh[1],w,dip,0,0,TAU);ctx.fill()}
  let tip=null;if(hold)tip=reach(c.side,true);else if(arm){reach(c.side);if(c.both)reach(-c.side)}
  ctx.fillStyle=skin;ctx.fillRect(hd[0]-hr*.42,hd[1],hr*.84,max(0,sh[1]-hd[1]));
  ctx.fillStyle=c.wrap?cloth:hair;ctx.beginPath();ctx.ellipse(hd[0],hd[1]-(c.wrap?hr*.22:0),hr*(c.wrap?1.16:1),hr*(c.wrap?1.3:1.18),0,0,TAU);ctx.fill();
  const face=min(1,.45-cam[2]);if(face>.05){ctx.fillStyle=skin;ctx.beginPath();ctx.ellipse(hd[0]-sa*hr*.42,hd[1]+hr*.26,hr*.84*face,hr*.92,0,0,TAU);ctx.fill()}
  /* rim light on the edge that faces the stage */
  const lean=-sa*.7;ctx.strokeStyle=`rgb(${tint.map(v=>v+(255-v)*.28|0)})`;ctx.globalAlpha=a*min(.9,.06+.72*lit)*(1-.55*away);ctx.lineWidth=max(.8,.022*s);
  ctx.beginPath();ctx.arc(hd[0],hd[1]-hr*.1,hr*1.08,PI*1.14+lean,PI*1.86+lean);ctx.stroke();
  ctx.beginPath();ctx.moveTo(sh[0]-w,sh[1]+dip*1.1);ctx.quadraticCurveTo(sh[0]-w,sh[1]-dip*.1,sh[0]-w*.45,sh[1]-dip*.5);ctx.moveTo(sh[0]+w*.45,sh[1]-dip*.5);ctx.quadraticCurveTo(sh[0]+w,sh[1]-dip*.1,sh[0]+w,sh[1]+dip*1.1);ctx.stroke();
  if(tip){const pw=max(2,.085*s*max(.4,abs(ca))),ph=max(3,.16*s);ctx.globalAlpha=a*(.82+.18*sin(clock*1.3+c.ph*3));ctx.fillStyle=away>.2?"#1a1a20":"#ffe9c8";ctx.fillRect(tip[0]-pw/2,tip[1]-ph,pw,ph);if(away>.2){ctx.fillStyle="#fff4de";ctx.fillRect(tip[0]-pw*.2,tip[1]-ph*.92,pw*.4,pw*.4)}ctx.globalAlpha=1;glow(tip[0],tip[1]-ph/2,.28*s,.28*s,WARM,.34*a)}
  ctx.globalAlpha=1;
 }

 /* Turns quantities into a full event: truss and screen behind the deck, lights on it and beside it, stands among and behind
    the audience, up-lights down the sides of the hall. Every light in the list gets its own place */
 function build(q,opt){
  const n=k=>min(CAPS[k]||1,max(0,q[k]||0)),nPar=n("par"),nBeam=n("beam"),nCob=n("cob"),nStrobe=n("strobe"),nFog=n("fog"),nSmoke=n("smoke"),nFire=n("spark"),nStand=n("tstand"),nBall=n("mirror"),truss=n("truss"),nWall=n("wall"),nScreen=n("screen"),nDesk=n("dmx");
  look=LOOK[opt.look]||LOOK.custom;tint=look[0].split(",").map(Number);items=[];pools=[];movers=[];before=spots;spots={};
  const few=(v,k)=>min(1,Math.sqrt(k/max(1,v)));dim={par:few(nPar,20),beam:few(nBeam,10),cob:few(nCob,4),strobe:few(nStrobe,10),fog:few(nFog+nSmoke,2),spark:few(nFire,5)};
  spill=1-exp(-(nPar*.1+nBeam*.22+nCob*.2+nStrobe*.14+nWall*1.1+nScreen*.7+nFire*.12));
  moodTo=opt.energy===undefined?1-exp(-(nBeam*.22+nStrobe*.25+nFire*.25+nWall*1.2+nBall*.15+truss*.1+nPar*.015)):opt.energy;
  let pars=nPar,cobs=nCob,i=0,m=0;const tone=k=>look[k%2],holes=[];
  /* T-stands: beside the front rows, behind the audience, at the sides of the deck, then round the hall */
  const FRONT=[4.35,2.95],AMONG=[4.2,4.7],REAR=[4.7,7.3],SIDE=[4.9,-1.3];
  const rows=nStand===2||nStand===3?[truss?AMONG:FRONT]:[REAR,SIDE,[5.7,3.4],[2,-4.1],[5.9,6.7],[5.6,-3.9]],places=[];
  if(nStand===1)places.push(truss||nScreen||nWall?[-FRONT[0],FRONT[1]]:[0,TZ]);
  else{for(let k=0;k<floor(nStand/2);k++)places.push([-rows[k][0],rows[k][1]],rows[k]);if(nStand%2)places.push(nStand===3?[0,8.2]:[0,-4.6])}
  const hangs=places.map(([x,z])=>{const a=norm([-x,0,z<0&&abs(x)<3?1:-(z-.1)*(z<0?-1.6:1)]);if(z>2)holes.push([x,z,1.25,.62]);return{slots:stand(x,z,a[0],a[2]),aim:[a[0],z>6?-.3:-.42,a[2]],flip:x>0,len:z>6?6.4:z>2?4.4:3.2}});
  for(const k of[0,5])for(const h of hangs)if(cobs>0){const j=h.flip?5-k:k;cob(h.slots[j],h.aim,h.len);h.slots[j]=null;cobs--}
  /* About half of the PARs hang on the stands, the rest wash up from the floor */
  if(nStand){const each=nPar>30?6:min(4,floor(ceil(nPar*.5)/nStand));
   hangs.forEach(h=>[2,3,1,4,0,5].filter(j=>h.slots[j]).slice(0,each).sort().forEach(j=>{if(pars>0){par(h.slots[j],h.aim,tone(j),2.6,.13);pars--}}))}
  /* COBs without a stand of their own work as key light from behind the audience */
  for(let k=0;cobs>0;k++){const one=cobs===1&&k===0,x=one?-1.7:k<3?1.7+k*1.05:5.75,z=k<3?7.75-k*.3:6.4-(k-3)*.62;
   for(const s of one?[1]:[-1,1])if(cobs>0){cobStand(x*s,z,6.4);holes.push([x*s,z,.5,.5]);cobs--}}
  /* Truss: 8 m goal post behind the deck, fixtures in mirrored pairs */
  let beams=nBeam,strobes=nStrobe;
  if(truss){
   const X=[1,0,0],Y=[0,1,0],Z=[0,0,1];
   for(let k=0;k<16;k++)bay([-4+k*.5,TY,TZ],[-3.5+k*.5,TY,TZ],Y,Z);
   for(const s of[-1,1]){for(let k=0;k<8;k++)bay([s*4,.08+k*.53,TZ],[s*4,.61+k*.53,TZ],X,Z);put([s*4,.02,TZ],()=>box([s*4,.04,TZ],[.5,.04,.5],0,"#3a3a44"),s>0?"truss":"")}
   const kinds=[];let b=min(3,floor(beams/2)),s=min(2,floor(strobes/2)),w=min(6-b-s,floor(max(0,pars-4)/2));
   while(b||s||w){if(b){kinds.push("b");b--}if(s){kinds.push("s");s--}else if(w){kinds.push("w");w--}}
   kinds.forEach((k,j)=>{const x=3.45-j*.56;for(const q of[-1,1]){const p=[q*x,TY-.42,TZ];
    if(k==="b"){beam([q*x,TY-.66,TZ],[-q*(j%4?.62:.95),-.8,.95],true,i++);beams--}
    else if(k==="s"){strobe(p,0,m++);strobes--}
    else{par(p,[-q*.12,-.7,.7],tone(j),3,.11);pars--}}});
  }
  /* The rest of the beams and strobes sits on the back of the deck. More beams line the hall, more strobes stack up */
  const row=[];let b=floor(beams/2),s=floor(strobes/2);while((b>0||s>0)&&row.length<6){if(b>0){row.push("b");b--}if(s>0&&row.length<6){row.push("s");s--}}
  row.forEach((k,j)=>{const x=2.8-j*(2.5/max(3,row.length-1||1));for(const q of[-1,1])
   if(k==="b"){beam([q*x,DY+.47,-1.6],[q*(.5-j*.17),1,.12],false,i++);beams--}else{strobe([q*x,DY+.16,-1.55],0,m++);strobes--}});
  const both=beams%2&&strobes%2;
  if(beams%2){beam([both?-.32:0,DY+.47,-1.6],[0,1,.12],false,i++);beams--}
  if(strobes%2){strobe([both?.32:0,DY+.16,-1.55],0,m++);strobes--}
  for(let k=0;beams>0;k++,beams-=2)for(const q of[-1,1])k<9?beam([q*5.72,.47,7.4-k*.86],[-q*.3,1,-.1],false,i++):beam([q*(.5+(k-9)*.75),.47,-3.6],[q*.2,1,.1],false,i++);
  for(let k=0;strobes>0;k++,strobes-=2)for(const q of[-1,1])strobe([q*(.32+k%5*.64),DY+.18+floor(k/5)*.34,-1.92],0,m++);
  /* Floor PARs: round the deck first, some as up-lights along the sides of the audience, then wider rings */
  const flank=pars>5?min(20,2*floor(pars/5)):0;
  for(let k=0;k<flank;k++){const q=k%2?1:-1,j=floor(k/2),c=tone(j),p=par([q*6.05,.24,2.6+(j+.5)*(5.6/(flank/2))],[-q*.1,1,0],c,3.2,.24);pars--;pools.push(()=>pool([p[0],.01,p[2]],1.15,c,.42*dim.par))}
  for(let ring=0;pars>0;ring++){
   const o=ring*.62,side=3.6+o*.4,back=7.4+o*2,run=side*2+back,count=min(pars,floor(run/.62));
   for(let k=0;k<count;k++){let t=(k+.5)/count*run,p;
    if(t<side)p=[-back/2,.24,1.7-t];else if(t<side+back)p=[-back/2+(t-side),.24,-1.95-o];else p=[back/2,.24,-1.9-o+(t-side-back)];
    const c=tone(k<count/2?k:count-1-k),g=par(p,[p[0]*.03,1,p[2]<-1.9?-.05:0],c,3,.24);pools.push(()=>pool([g[0],.01,g[2]],1.15,c,.42*dim.par))}
   pars-=count;
  }
  for(let k=0;k<nFire;k++){const pair=floor(k/2),pairs=ceil(nFire/2);fountain([nFire===1?0:(k%2?1:-1)*(nFire<5?(pair?1.25:2.75):2.85-pair*(2.6/max(1,pairs-1))),DY+.13,1.7],k)}
  for(let k=0;k<nFog;k++)fog([(k%2?-1:1)*(3.75-floor(k/2)*.8),.17,2.5],k);
  for(let k=0;k<nSmoke;k++)smoke([(k%2?1:-1)*(3.3-floor(k/2)*.75),.22,-3.35],k);
  if(nFog)holes.push([3.75,2.5,.55,.55],[-3.75,2.5,.55,.55]);
  if(nScreen)screen();if(nWall)wall(nScreen);
  if(nBall)truss&&!nScreen&&!nWall?ball([0,3.35,TZ],TY-.17):ball([0,4,-.2],6.4);
  if(nDesk){desk();holes.push([DESK[0],DESK[1]+.2,1.25,.95])}
  for(const c of folk){c.to=c.crew?nDesk:holes.some(([x,z,a,b])=>((c.x-x)/a)**2+((c.z-z)/b)**2<1)?0:1;if(still())c.on=c.to;put([c.x,.3,c.z],()=>person(c),"person")}
 }

 /* Rig plot floor: 1 m squares that turn with the scene, brighter centre lines */
 function grid(){
  const v=[],near=[],far=[],n=GRID*2,g=(i,j)=>v[i*(n+1)+j],edge=[[-GRID,0,GZ-GRID],[GRID,0,GZ-GRID],[GRID,0,GZ+GRID],[-GRID,0,GZ+GRID]];
  for(let i=0;i<=n;i++)for(let j=0;j<=n;j++)v.push(P([i-GRID,0,j-GRID+GZ]));
  path(edge,1);ctx.fillStyle="rgba(244,237,225,.022)";ctx.fill();
  for(let i=0;i<=n;i++)for(let j=0;j<n;j++){const to=hypot(i-GRID,j+.5-GRID)<5.9?near:far;to.push([g(i,j),g(i,j+1)],[g(j,i),g(j+1,i)])}
  const ink=(segs,w,c)=>{ctx.beginPath();for(const[a,b]of segs){ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1])}ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke()};
  ink(far,1,"rgba(217,195,154,.17)");ink(near,1,"rgba(217,195,154,.3)");
  ink([[g(GRID,0),g(GRID,n)],[g(0,GRID-GZ),g(n,GRID-GZ)]],1.5,"rgba(226,30,96,.65)");
  path(edge,1);ctx.lineWidth=1.5;ctx.strokeStyle="rgba(217,195,154,.42)";ctx.stroke();
 }
 function floorAndDeck(){
  pool([0,0,0],7,look[0],.2);pool([0,0,1.5],5,look[1],.1);pool([0,0,5],6,look[0],.2*spill);grid();
  pools.forEach(f=>f());
 }
 function deck(){
  const g=(x,z)=>[x*DX,DY,z*DZ],top=[g(-1,-1),g(1,-1),g(1,1),g(-1,1)];
  for(const[a,b,n]of[[0,1,[0,0,-1]],[1,2,[1,0,0]],[2,3,[0,0,1]],[3,0,[-1,0,0]]]){
   if(dot(n,cam)<=0)continue;const A=top[a],B=top[b];
   path([A,B,[B[0],0,B[2]],[A[0],0,A[2]]],1);ctx.fillStyle="#101016";ctx.fill();
   const v=[];for(let i=0;i<=4;i++){const k=i/4,p=[A[0]+(B[0]-A[0])*k,DY,A[2]+(B[2]-A[2])*k];v.push([p,[p[0],0,p[2]]])}lines(v,.03,"rgba(244,237,225,.14)");
  }
  path(top,1);ctx.fillStyle="#1b1b23";ctx.fill();
  ctx.save();ctx.clip();pool([-1.9,DY,-.9],2.6,look[0],.6);pool([1.9,DY,-.9],2.6,look[0],.6);pool([0,DY,.7],2.4,look[1],.4);
  const s=[];for(let i=1;i<8;i++)s.push([g(-1+i/4,-1),g(-1+i/4,1)]);for(let i=1;i<5;i++)s.push([g(-1,-1+i*.4),g(1,-1+i*.4)]);lines(s,.015,"rgba(244,237,225,.2)");ctx.restore();
  path(top,1);ctx.lineWidth=1.25;ctx.strokeStyle="rgba(244,237,225,.42)";ctx.stroke();
 }
 /* Painter's order: floor, gear and people behind the deck, deck, everything else far to near */
 function behindDeck(p){
  if(p[1]>=DY)return false;
  return!((cam[0]>0&&p[0]>=DX)||(cam[0]<0&&p[0]<=-DX)||(cam[2]>0&&p[2]>=DZ)||(cam[2]<0&&p[2]<=-DZ));
 }
 function draw(){
  if(!W)return;
  sa=sin(yaw);ca=cos(yaw);sp=sin(tilt);cp=cos(tilt);frame();cam=[-sa*cp,sp,ca*cp];
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";ctx.clearRect(0,0,W,H);
  floorAndDeck();
  for(const i of items){i.d=P(i.p)[3];i.b=behindDeck(i.p)}
  items.sort((a,b)=>b.d-a.d);
  for(const i of items)if(i.b)i.draw();
  deck();
  for(const i of items)if(!i.b)i.draw();
 }
 function size(){
  const r=cv.getBoundingClientRect();if(!r.width||!r.height)return;
  W=r.width;H=r.height;dpr=min(cap,devicePixelRatio||1);
  const w=round(W*dpr),h=round(H*dpr);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  cx=W/2;
 }
 /* Fit the whole setup at any tilt, then apply zoom around the middle of the stage */
 function frame(){
  const down=(2.35*cp+6*sp)/(DIST-6*cp+2.35*sp),up=max(4.2*cp/(DIST-4.2*sp),(6*sp-2.35*cp)/(DIST+6*cp+2.35*sp),(2.4*cp+5*sp)/(DIST+5*cp-2.4*sp)),fit=min(W/12*DIST,H*.98/(up+down));
  cy=min(H*.52,H*.985-fit*down);F=fit*zoom;
 }

 const settling=()=>movers.length||mood!==moodTo||folk.some(c=>c.on!==c.to);
 const turning=()=>goal!==null||abs(vel)>.02||abs(velT)>.02||zoom!==zoomTo,busy=()=>spin||live||power<1||flash>0||turning()||settling();
 function tick(now){
  raf=0;const dt=min(.05,(now-last)/1000||.016),gap=now-last;
  const fast=drag||pinch||turning();
  /* 30 fps while idling, full rate while someone is turning it */
  if(!fast&&gap<30){raf=requestAnimationFrame(tick);return}
  last=now;
  if(live)clock+=dt;
  if(power<1)power=min(1,power+dt*2.2);
  flash=max(0,flash-dt*1.6);
  const ease=k=>1-exp(-min(.4,gap/1000)*k);
  if(movers.length){const k=ease(9);movers=movers.filter(({p,to})=>{let far=0;for(let i=0;i<3;i++){const d=to[i]-p[i];p[i]+=d*k;far+=abs(d)}if(far<.004)to.forEach((v,i)=>p[i]=v);return far>=.004})}
  if(mood!==moodTo){mood+=(moodTo-mood)*ease(2.5);if(abs(moodTo-mood)<.003)mood=moodTo}
  for(const c of folk)if(c.on!==c.to){c.on+=(c.to-c.on)*ease(7);if(abs(c.to-c.on)<.02)c.on=c.to}
  if(zoom!==zoomTo){zoom+=(zoomTo-zoom)*ease(12);if(abs(zoomTo-zoom)<.004){zoom=zoomTo;say()}}
  if(goal!==null){const y=goal[0]-yaw,t=goal[1]-tilt;yaw+=y*ease(9);tilt+=t*ease(9);if(abs(y)+abs(t)<.004){[yaw,tilt]=goal;goal=null;say()}}
  else if(!drag&&!pinch&&(abs(vel)>.02||abs(velT)>.02)){
   yaw+=vel*dt;tilt=clamp(tilt+velT*dt,TILT);const k=exp(-dt*3.4);vel*=k;velT*=k;
   if(abs(vel)<=.02)vel=0;if(abs(velT)<=.02||tilt===TILT[0]||tilt===TILT[1])velT=0;if(!vel&&!velT)say()}
  else if(spin&&!drag&&!pinch)yaw+=dt*.16;
  draw();
  /* If the phone cannot keep up, lower the canvas resolution, not the smoothness */
  slow=slow*.9+(gap>48&&gap<400?1:0)*.1;if(slow>.6&&cap>1){cap=max(1,cap-.25);slow=0;size();draw()}
  if(busy()&&seen&&!document.hidden)raf=requestAnimationFrame(tick);
 }
 function wake(){if(raf||!seen||document.hidden)return;if(busy()){last=performance.now()-34;raf=requestAnimationFrame(tick)}else draw()}
 const deg=()=>((round(yaw*180/PI)%360)+360)%360;
 const SIDES=["Front view","Front, from the left side","View from the left","Back, from the left side","Back view","Back, from the right side","View from the right","Front, from the right side"];
 function say(){
  const d=deg();cv.setAttribute("aria-valuenow",d);cv.setAttribute("aria-valuetext",SIDES[round(d/45)%8]+", "+d+" degrees, tilt "+round(tilt*180/PI)+" degrees, zoom "+round(zoom*100)+"%");
  for(const[k,off]of[["in",zoomTo>=ZOOM[1]],["out",zoomTo<=ZOOM[0]],["up",tilt>=TILT[1]],["down",tilt<=TILT[0]]]){const b=btn(k);if(b)b.setAttribute("aria-disabled",off)}
 }
 function button(){
  const on=spin||live,b=btn("play");if(!b)return;b.setAttribute("aria-label",on?"Pause movement":"Play movement");
  b.querySelector("path").setAttribute("d",on?"M7 5h3.5v14H7zM13.5 5H17v14h-3.5z":"M8 5v14l11-7z");
 }
 function go(y,t){spin=false;vel=velT=0;t=clamp(t,TILT);if(still()){yaw=y;tilt=t;goal=null;draw();say()}else goal=[y,t];button();wake()}
 const turn=(y,t=0)=>{const[a,b]=goal||[yaw,tilt];go(a+y,b+t)};
 /* Shortest way round to an exact angle */
 const face=(y,t)=>go(y-round((y-yaw)/TAU)*TAU,t);
 function zoomBy(k,now){zoomTo=clamp(zoomTo*k,ZOOM);if(now||still()){zoom=zoomTo;if(!raf)raf=requestAnimationFrame(paint)}if(zoom===zoomTo)say();wake()}
 function reset(){face(YAW0,TILT0);zoomBy(1/zoomTo)}
 const paint=()=>{raf=0;draw();wake()};
 /* Gestures. Touch: sideways turns (and tilts once turning), up and down scrolls the page
    through touch-action: pan-y, two fingers zoom and tilt. Mouse: drag turns and tilts. */
 const pts=new Map();
 const grip=()=>{const[a,b]=[...pts.values()];return{d:max(24,hypot(a.x-b.x,a.y-b.y)),x:(a.x+b.x)/2,y:(a.y+b.y)/2}};
 function orbit(dx,dy,dt){
  const k=5.2/max(320,min(W,620)),y=dx*k,t=dy*k*.7,cap=v=>min(6,max(-6,v));
  yaw+=y;tilt=clamp(tilt+t,TILT);vel=vel*.6+cap(y/dt)*.4;velT=velT*.6+cap(t/dt)*.4;
  if(!raf)raf=requestAnimationFrame(paint);
 }
 cv.addEventListener("pointerdown",e=>{
  if(e.button)return;
  pts.set(e.pointerId,{x:e.clientX,y:e.clientY});vel=velT=0;goal=null;zoomTo=zoom;try{cv.setPointerCapture(e.pointerId)}catch(_){}
  if(pts.size===1)drag={id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp,on:false};
  else if(pts.size===2){drag=null;pinch=grip();spin=false;button()}
 });
 cv.addEventListener("pointermove",e=>{
  const p=pts.get(e.pointerId);if(!p)return;p.x=e.clientX;p.y=e.clientY;
  if(pinch){const g=grip();orbit(g.x-pinch.x,g.y-pinch.y,1);vel=velT=0;zoomBy(g.d/pinch.d,true);pinch=g;return}
  if(!drag||e.pointerId!==drag.id)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.on){if(hypot(dx,dy)<4||(e.pointerType==="touch"&&abs(dx)<=abs(dy)))return;drag.on=true;spin=false;button()}
  orbit(dx,dy,max(1,e.timeStamp-drag.t)/1000);drag.x=e.clientX;drag.y=e.clientY;drag.t=e.timeStamp;
 });
 const drop=e=>{
  if(!pts.delete(e.pointerId))return;
  if(pinch){
   if(pts.size<2){pinch=null;const[r]=pts;if(r)drag={id:r[0],x:r[1].x,y:r[1].y,t:e.timeStamp,on:true}}else pinch=grip();
   say();wake();return}
  if(!drag||e.pointerId!==drag.id)return;
  if(e.type==="pointerup"&&!drag.on){spin=false;button()}
  if(still()||e.type!=="pointerup"||e.timeStamp-drag.t>90)vel=velT=0;
  if(drag.on)say();drag=null;wake();
 };
 cv.addEventListener("pointerup",drop);cv.addEventListener("pointercancel",drop);
 /* Once a finger is turning, or two are down, the page must not scroll or zoom as well */
 const hold=e=>{if(e.cancelable&&(e.touches.length>1||(drag&&drag.on)))e.preventDefault()};
 cv.addEventListener("touchstart",hold,{passive:false});cv.addEventListener("touchmove",hold,{passive:false});
 /* Wheel zooms only when it starts over the view. A page scroll already under way passes
    through, and so does a fresh scroll once the zoom limit is reached. */
 let paged=-1e4,wheeled=-1e4;
 addEventListener("scroll",e=>{paged=e.timeStamp},{passive:true});
 cv.addEventListener("wheel",e=>{
  if(!e.cancelable)return;
  const now=e.timeStamp,d=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?100:1);
  if(!e.ctrlKey){if(!d||now-paged<200)return;if(zoomTo===ZOOM[d>0?0:1]&&now-wheeled>400)return}
  e.preventDefault();wheeled=now;zoomBy(Math.exp(-min(120,max(-120,d))*(e.ctrlKey?.01:.0015)));
 },{passive:false});
 /* Safari reports trackpad pinches as gesture events */
 let scale=1;
 cv.addEventListener("gesturestart",e=>{e.preventDefault();scale=1});
 cv.addEventListener("gesturechange",e=>{e.preventDefault();if(!pts.size)zoomBy(e.scale/scale,true);scale=e.scale});
 cv.addEventListener("keydown",e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  const a=PI/12,f={ArrowLeft:()=>turn(-a),ArrowRight:()=>turn(a),ArrowUp:()=>turn(0,a/2),ArrowDown:()=>turn(0,-a/2),PageDown:()=>turn(-3*a),PageUp:()=>turn(3*a),
   Home:()=>face(0,tilt),End:()=>face(PI,tilt),"+":()=>zoomBy(1.2),"=":()=>zoomBy(1.2),"-":()=>zoomBy(1/1.2),_:()=>zoomBy(1/1.2),0:reset}[e.key];
  if(f){e.preventDefault();f()}
 });
 const press={left:()=>turn(-PI/4),right:()=>turn(PI/4),up:()=>turn(0,PI/12),down:()=>turn(0,-PI/12),in:()=>zoomBy(1.25),out:()=>zoomBy(1/1.25),reset,
  play(){const on=!(spin||live);spin=live=on;vel=velT=0;goal=null;button();say();wake()}};
 for(const k in press){const b=btn(k);if(b)b.addEventListener("click",press[k])}
 calm.addEventListener&&calm.addEventListener("change",()=>{if(calm.matches){spin=live=false;vel=velT=0;button()}});
 for(const[k,v]of Object.entries({role:"slider",tabindex:"0","aria-roledescription":"3D stage view","aria-valuemin":0,"aria-valuemax":359,"aria-keyshortcuts":"ArrowLeft ArrowRight ArrowUp ArrowDown + - 0"}))cv.setAttribute(k,v);
 new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting;wake()},{rootMargin:"80px"}).observe(cv);
 document.addEventListener("visibilitychange",wake);
 new ResizeObserver(()=>{size();draw()}).observe(cv);
 size();say();button();
 let ready=false;
 return{
  set(q,opt={}){
   build(q,opt);
   if(still()||!ready){mood=moodTo;for(const c of folk)c.on=c.to;for(const{p,to}of movers)to.forEach((v,i)=>p[i]=v);movers=[]}
   if(!still())power=min(power,opt.soft?.7:.15); /* a new setup comes up from dark, one more light only dips it */
   ready=true;draw();wake()},
  front(){if(spin)face(YAW0,TILT0)}, /* first change to a list: stop turning and show it from the front */
  pulse(){if(!still()&&clock-flashed>1){flash=1;flashed=clock}}, /* one soft swell a second at most */
  drawn(){const t={};for(const i of items)if(i.kind)t[i.kind]=(t[i.kind]||0)+1;return t} /* what is in the picture right now, by kind */
 };
}
window.ShowmeRig360={mount,caps:CAPS};
})();
