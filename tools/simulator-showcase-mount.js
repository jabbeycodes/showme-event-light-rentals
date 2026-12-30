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
  let auto = !calm.matches && !saver, visible = false, dragging = null, lastInput = -Infinity, orbitElapsed = 0, active = 0, dirty = true, raf = 0, last = 0, state = decode(scenarios[0][1]);
  const ORBIT_SECONDS = 4.5, RESUME_MS = 1500;
  const still = () => !auto, cam = motion.start(true), NEAR = 0.25, cap = min(1.5, devicePixelRatio || 1), editing = false, labels = false, chosen = () => null;
  let lastEye = null, placed = false, geo = null, VW = 0, VH = 0, walk = false, walking = false, crowdNow = [], beamsNow = [], mood = null, stir = 1, power = 1, memo = new Map();
  const updateToggle = () => { toggle.textContent = auto ? "Pause" : "Play"; toggle.setAttribute("aria-label", auto ? "Pause automatic venue changes" : "Play automatic venue changes"); toggle.setAttribute("aria-pressed", String(!auto)); };
  const updateAngle = () => canvas.setAttribute("aria-valuenow", String((round(cam.yaw / RAD) % 360 + 360) % 360));
  function setScene(i, now) {
    active = i % scenarios.length; orbitElapsed = 0; state = decode(scenarios[active][1]);
    geo = null; mood = null; beamsNow = []; crowdNow = []; walk = false; walking = false; power = 1;
    const W = state.w, L = state.l, dist = max(W * 1.24, L * 1.3) + (VW < 520 ? 2 : 5);
    Object.assign(cam, {t:[W/2,L*.54,0],yaw:0.36,pitch:0.8,dist,zoomTo:dist,vel:0,velP:0,goal:null,fly:null,clock:2.4,spin:false,live:false});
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
    // Complete an entire turn before advancing the scene. Time only advances while visible and not interacting.
    cam.spin=false; cam.live=auto; stir=auto ? 1 : 0;
    motion.step(cam,dt,{held:!!dragging,close:false});
    if(auto && idle && !motion.turning(cam)) {
      const turn = min(dt, ORBIT_SECONDS-orbitElapsed);
      cam.yaw += (2*PI/ORBIT_SECONDS)*turn; orbitElapsed += turn;
      if(orbitElapsed >= ORBIT_SECONDS-0.000001) setScene(active+1,now);
    }
    if(!geo) build(); settle(dt); paint3d(); dirty=false;
    if(!dragging) updateAngle(); wake();
  }
  function changed(now) { lastInput=now;orbitElapsed=0;cam.spin=false;dirty=true;wake(); }
  function resize() { if(resize3d()) { placed=true;dirty=true;wake(); } }
  canvas.addEventListener("pointerdown",e=>{
    if(!e.isPrimary || e.button!==0)return;
    dragging={id:e.pointerId,x:e.clientX,y:e.clientY,kind:e.pointerType,engaged:e.pointerType!=="touch",startX:e.clientX,startY:e.clientY,time:performance.now()};
    cam.vel=cam.velP=0;changed(performance.now());canvas.classList.add("is-dragging");
    if(dragging.engaged)canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove",e=>{
    if(!dragging || dragging.id!==e.pointerId)return;
    if(!dragging.engaged){
      const x=e.clientX-dragging.startX,y=e.clientY-dragging.startY;
      if(Math.abs(y)>12 && Math.abs(y)>Math.abs(x)){end(e);return;}
      if(Math.abs(x)<8)return;dragging.engaged=true;canvas.setPointerCapture(e.pointerId);
    }
    const now=performance.now(), k=2*PI/max(260,VW), dx=e.clientX-dragging.x, dy=e.clientY-dragging.y;
    motion.drag(cam,-dx*k,dragging.kind==="touch"?0:dy*k*.64,max(.016,(now-dragging.time)/1000));
    Object.assign(dragging,{x:e.clientX,y:e.clientY,time:now});changed(now);updateAngle();
  });
  function end(e){if(!dragging || dragging.id!==e.pointerId)return;dragging=null;canvas.classList.remove("is-dragging");changed(performance.now());}
  ["pointerup","pointercancel","lostpointercapture","pointerleave"].forEach(event=>canvas.addEventListener(event,end));
  canvas.addEventListener("keydown",e=>{
    const d={ArrowLeft:[-15,0],ArrowRight:[15,0],ArrowUp:[0,10],ArrowDown:[0,-10]}[e.key];if(!d)return;
    e.preventDefault();cam.yaw+=d[0]*RAD;cam.pitch=clamp(cam.pitch+d[1]*RAD,...PITCH);cam.vel=cam.velP=0;changed(performance.now());updateAngle();
  });
  toggle.addEventListener("click",()=>{auto=!auto;cam.spin=cam.live=false;cam.vel=cam.velP=0;orbitElapsed=0;updateToggle();dirty=true;wake();});
  const setVisible=on=>{visible=on;last=0;if(on){dirty=true;wake();}else if(raf){cancelAnimationFrame(raf);raf=0;}};
  try {
    surface.classList.add("has-showcase");fallback.pause();fallback.hidden=true;canvas.hidden=false;toggle.hidden=false;
    updateToggle();resize();setScene(0,performance.now());placed=true;
    // First frame ready immediately, including reduced-motion and data-saver visitors.
    if(!geo)build();settle(.1);paint3d();
    if("IntersectionObserver" in window)new IntersectionObserver(([e])=>setVisible(e.isIntersecting),{threshold:.1}).observe(surface);else setVisible(true);
    if("ResizeObserver" in window)new ResizeObserver(resize).observe(canvas);else addEventListener("resize",resize);
    document.addEventListener("visibilitychange",()=>{last=0;if(!document.hidden){dirty=true;wake();}});
    calm.addEventListener?.("change",e=>{if(e.matches){auto=false;cam.spin=cam.live=false;cam.vel=cam.velP=0;updateToggle();dirty=true;wake();}});
  } catch(e) { surface.classList.remove("has-showcase");canvas.hidden=true;toggle.hidden=true;fallback.hidden=false;console.warn("Showcase fallback:",e); }
