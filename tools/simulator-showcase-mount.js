  // Isolated, read-only showcase. No form, network, storage, conversion events or user data.
  const surface = document.getElementById("sim-showcase");
  if (!surface) return;
  const canvas = surface.querySelector("canvas"), fallback = surface.querySelector("video"), toggle = surface.querySelector("[data-showcase-toggle]");
  const title = surface.querySelector("[data-showcase-title]"), meta = surface.querySelector("[data-showcase-meta]"), index = surface.querySelector("[data-showcase-index]");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const scenarios = [
    ["Wedding", "p=wedding&v=hall&k=none&s=round&d=whitegold&g=150&n=firstdance"],
    ["Traditional marriage", "p=traditional&v=compound&k=stretch&s=rect&d=kente&g=120&n=dowry"],
    ["Garden celebration", "p=engagement&v=garden&k=pagoda&s=cabaret&d=emerald&g=100"],
    ["Conference", "p=conference&v=marquee&k=aframe&s=classroom&d=modern&g=150"],
    ["Pool party", "p=pool&v=beach&k=dome&s=lounge&d=blush&g=60&n=food"],
    ["Rooftop gala", "p=gala&v=rooftop&k=clear&s=cocktail&d=blackgold&g=150"],
    ["Church programme", "p=church&v=church&k=none&s=theatre&d=church&g=250"],
    ["Corporate event", "p=corporate&v=hall&k=none&s=ushape&d=purple&g=96"]
  ];
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), saver = !!navigator.connection?.saveData;
  const pointers = new Map(), touchIDs = new Set();
  const touchNative = ("ontouchstart" in window) || (navigator.maxTouchPoints||0)>0;
  const prevent = e => { if(e.cancelable!==false)e.preventDefault(); };
  let auto = !calm.matches && !saver, visible = false, dragging = false, lastInput = -Infinity, orbitElapsed = 0, active = 0, dirty = true, raf = 0, last = 0, state = decode(scenarios[0][1]);
  const ORBIT_SECONDS = 4.5, RESUME_MS = 4500;
  let fitDist = 30, pinch = null;
  const still = () => !auto, cam = motion.start(true), NEAR = 0.25, cap = min(touchNative ? 1 : 1.5, devicePixelRatio || 1), editing = false, labels = false, chosen = () => null;
  let lastEye = null, placed = false, geo = null, VW = 0, VH = 0, walk = false, walking = false, crowdNow = [], beamsNow = [], mood = null, stir = 1, power = 1, memo = new Map();
  const updateToggle = () => { toggle.textContent = auto ? "Pause" : "Play"; toggle.setAttribute("aria-label", auto ? "Pause automatic venue changes" : "Play automatic venue changes"); toggle.setAttribute("aria-pressed", String(!auto)); };
  const updateAngle = () => {
    const yaw = (round(cam.yaw / RAD) % 360 + 360) % 360, pitch = round(cam.pitch/RAD), zoom = round(100*fitDist/cam.zoomTo);
    if(canvas.getAttribute("aria-valuenow")!==String(yaw))canvas.setAttribute("aria-valuenow",String(yaw));
    const value=yaw+"° rotation, "+pitch+"° elevation, "+zoom+"% zoom";
    if(canvas.getAttribute("aria-valuetext")!==value)canvas.setAttribute("aria-valuetext",value);
    if(surface.dataset.pitch!==String(pitch))surface.dataset.pitch=String(pitch);if(surface.dataset.zoom!==String(zoom))surface.dataset.zoom=String(zoom);
  };
  function zoomBy(factor) { cam.zoomTo=clamp(cam.zoomTo*factor,fitDist*.62,fitDist*1.65);cam.vel=cam.velP=0;changed(performance.now());updateAngle(); }
  const pair=()=>{const [a,b]=[...pointers.values()];return a&&b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:max(12,hypot(a.x-b.x,a.y-b.y))}:null;};
  function setScene(i, now) {
    active = i % scenarios.length; orbitElapsed = 0; state = decode(scenarios[active][1]);
    geo = null; mood = null; beamsNow = []; crowdNow = []; walk = false; walking = false; power = 1;
    const W = state.w, L = state.l, first = !placed, ratio = cam.zoomTo/fitDist;
    fitDist = max(W * 1.24, L * 1.3) + (VW < 520 ? 2 : 5);
    const dist=fitDist*(first?1:clamp(ratio,.62,1.65));
    Object.assign(cam, {t:[W/2,L*.54,0],yaw:first?0.36:cam.yaw,pitch:first?0.8:cam.pitch,dist,zoomTo:dist,vel:0,velP:0,goal:null,fly:null,clock:2.4,spin:false,live:false});
    title.textContent = scenarios[active][0];
    meta.textContent = VENUES[state.venue].label+" · "+DECOR[state.decor].label+" · "+state.guests+" guests";
    index.textContent = (active+1)+" / "+scenarios.length;
    surface.dataset.scene = String(active+1); updateAngle(); dirty=true;
  }
  function wake() { if(!raf && visible && !document.hidden && (auto || dirty || dragging || motion.turning(cam))) raf=requestAnimationFrame(tick); }
  function tick(now) {
    raf=0;
    const dt=last ? clamp((now-last)/1000,0.001,.1) : .04;
    if(!dirty && !dragging && now-last<42) { wake(); return; }
    last=now;
    const idle = now-lastInput>RESUME_MS && !dragging;
    if(!dirty && !motion.turning(cam) && !(auto&&idle)){wake();return;}
    // Complete an entire turn before advancing the scene. Time only advances while visible and not interacting.
    cam.spin=false; cam.live=auto && idle; stir=cam.live ? 1 : 0;
    motion.step(cam,dt,{held:!!dragging,close:false});
    if(auto && idle && !motion.turning(cam)) {
      const turn = min(dt, ORBIT_SECONDS-orbitElapsed);
      cam.yaw += (2*PI/ORBIT_SECONDS)*turn; orbitElapsed += turn;
      if(orbitElapsed >= ORBIT_SECONDS-0.000001) setScene(active+1,now);
    }
    if(!geo){build();if(touchNative){geo.simple=true;geo.plain=max(geo.plain,35);}} settle(dt); paint3d(); dirty=false;
    updateAngle(); wake();
  }
  function changed(now) { lastInput=now;orbitElapsed=0;cam.spin=false;dirty=true;wake(); }
  function resize() { if(resize3d()) { placed=true;dirty=true;wake(); } }
  function begin(id,x,y){
    if(pointers.size>=2 || pointers.has(id))return false;
    pointers.set(id,{x,y});dragging=true;pinch=pair();
    cam.vel=cam.velP=0;changed(performance.now());canvas.classList.add("is-dragging");
    return true;
  }
  function move(points){
    let dx=0,dy=0,changedPoint=false;
    for(const {id,x,y} of points){
      const p=pointers.get(id);if(!p)continue;
      dx+=x-p.x;dy+=y-p.y;p.x=x;p.y=y;changedPoint=true;
    }
    if(!changedPoint)return;
    const next=pair();
    if(next&&pinch){zoomBy(pinch.d/next.d);pinch=next;}
    else if(!next){
      cam.yaw -= dx*2*PI/max(1,VW);
      cam.pitch=clamp(cam.pitch+dy*PI/max(1,VH)*.75,.20,PITCH[1]);
      cam.vel=cam.velP=0;
    }
    changed(performance.now());updateAngle();
  }
  function end(id){
    if(!pointers.delete(id))return;
    pinch=pair();dragging=pointers.size>0;
    if(!dragging)canvas.classList.remove("is-dragging");
    changed(performance.now());
  }
  // iOS and in-app WebKit can still start a scroll on pointer gestures.
  // Native touch events cancel scrolling before it begins, and never run in parallel with touch pointers.
  if(touchNative){
    const touches=e=>Array.from(e.changedTouches||[]);
    const point=t=>({id:"t"+t.identifier,x:t.clientX,y:t.clientY});
    canvas.addEventListener("touchstart",e=>{
      prevent(e);
      for(const t of touches(e)){const p=point(t);if(begin(p.id,p.x,p.y))touchIDs.add(p.id);}
    },{passive:false});
    canvas.addEventListener("touchmove",e=>{
      if(!touchIDs.size)return;prevent(e);move(touches(e).map(point));
    },{passive:false});
    // Keep scrolling disabled for a gesture that started on the preview even if the finger leaves its bounds.
    document.addEventListener("touchmove",e=>{
      if(Array.from(e.touches||[]).some(t=>touchIDs.has("t"+t.identifier)))prevent(e);
    },{passive:false,capture:true});
    function touchEnd(e){
      for(const t of touches(e)){const id="t"+t.identifier;if(touchIDs.delete(id))end(id);}
    }
    document.addEventListener("touchend",touchEnd,{capture:true});
    document.addEventListener("touchcancel",touchEnd,{capture:true});
    for(const event of ["gesturestart","gesturechange","gestureend"])canvas.addEventListener(event,prevent,{passive:false});
  }
  canvas.addEventListener("pointerdown",e=>{
    if((touchNative&&e.pointerType==="touch")||(e.pointerType==="mouse"&&e.button!==0))return;
    if(e.pointerType==="touch")prevent(e);
    if(begin(e.pointerId,e.clientX,e.clientY)){try{canvas.setPointerCapture(e.pointerId);}catch(_){}}
  });
  canvas.addEventListener("pointermove",e=>{
    if(touchNative&&e.pointerType==="touch")return;
    if(pointers.has(e.pointerId)&&e.pointerType==="touch")prevent(e);
    move([{id:e.pointerId,x:e.clientX,y:e.clientY}]);
  });
  ["pointerup","pointercancel","lostpointercapture"].forEach(event=>canvas.addEventListener(event,e=>{if(!(touchNative&&e.pointerType==="touch"))end(e.pointerId);}));
  canvas.addEventListener("wheel",e=>{e.preventDefault();zoomBy(Math.exp(clamp(e.deltaY,-150,150)*.003));},{passive:false});
  canvas.addEventListener("keydown",e=>{
    const d={ArrowLeft:[-15,0],ArrowRight:[15,0],ArrowUp:[0,10],ArrowDown:[0,-10]}[e.key];
    if(d){e.preventDefault();cam.yaw+=d[0]*RAD;cam.pitch=clamp(cam.pitch+d[1]*RAD,.20,PITCH[1]);cam.vel=cam.velP=0;changed(performance.now());updateAngle();return;}
    if(e.key==="+"||e.key==="="||e.key==="-"){e.preventDefault();zoomBy(e.key==="-"?1.2:1/1.2);}
    if(e.key==="Home"){e.preventDefault();cam.yaw=.36;cam.pitch=.8;cam.zoomTo=fitDist;changed(performance.now());updateAngle();}
  });
  surface.querySelector("[data-showcase-zoom-in]").addEventListener("click",()=>zoomBy(1/1.2));
  surface.querySelector("[data-showcase-zoom-out]").addEventListener("click",()=>zoomBy(1.2));
  toggle.addEventListener("click",()=>{auto=!auto;cam.spin=cam.live=false;cam.vel=cam.velP=0;orbitElapsed=0;updateToggle();dirty=true;wake();});
  const setVisible=on=>{visible=on;last=0;if(on){dirty=true;wake();}else if(raf){cancelAnimationFrame(raf);raf=0;}};
  try {
    surface.classList.add("has-showcase");fallback.pause();fallback.hidden=true;canvas.hidden=false;toggle.hidden=false;
    updateToggle();resize3d();setScene(0,performance.now());placed=true;
    // First frame ready immediately, including reduced-motion and data-saver visitors.
    if(!geo){build();if(touchNative){geo.simple=true;geo.plain=max(geo.plain,35);}}settle(.1);paint3d();
    if("IntersectionObserver" in window)new IntersectionObserver(([e])=>setVisible(e.isIntersecting),{threshold:.1}).observe(surface);else setVisible(true);
    if("ResizeObserver" in window)new ResizeObserver(resize).observe(canvas);else addEventListener("resize",resize);
    document.addEventListener("visibilitychange",()=>{last=0;if(document.hidden){for(const id of [...pointers.keys()])end(id);touchIDs.clear();}else{dirty=true;wake();}});
    calm.addEventListener?.("change",e=>{if(e.matches){auto=false;cam.spin=cam.live=false;cam.vel=cam.velP=0;updateToggle();dirty=true;wake();}});
  } catch(e) { surface.classList.remove("has-showcase");canvas.hidden=true;toggle.hidden=true;fallback.hidden=false;console.warn("Showcase fallback:",e); }
