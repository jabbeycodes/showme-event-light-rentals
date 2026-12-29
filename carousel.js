/* Progressive enhancement: no autoplay, hidden duplicates, or data tracking. */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const icon = direction => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${direction < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;
  document.querySelectorAll('[data-browse]').forEach((rail, i) => {
    const cards = [...rail.children];
    if (cards.length < 2) return;
    const label = rail.dataset.browse;
    const mode = rail.dataset.browseMode || 'mobile';
    const mq = matchMedia(mode === 'all' ? '(min-width: 0px)' : mode === 'tablet' ? '(max-width: 900px)' : '(max-width: 760px)');
    const originalTab = rail.getAttribute('tabindex');
    if (!rail.id) rail.id = `browse-${i + 1}`;
    rail.classList.add('browse-rail');
    const controls = document.createElement('div');
    controls.className = 'browse-controls';
    controls.setAttribute('role','group');
    controls.setAttribute('aria-label',`Browse ${label}`);
    const hint = document.createElement('span'); hint.className = 'browse-hint';
    const actions = document.createElement('div'); actions.className = 'browse-actions';
    const count = document.createElement('span'); count.className = 'browse-count'; count.setAttribute('aria-live','polite'); count.setAttribute('aria-atomic','true');
    const make = (text, title, direction) => {const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',title);b.setAttribute('aria-controls',rail.id); if (direction) b.innerHTML=icon(direction); else b.textContent=text;return b;};
    const prev=make('',`Previous ${label}`,-1), next=make('',`Next ${label}`,1), all=make('View all',`View all ${label}`);
    all.setAttribute('aria-pressed','false');
    actions.append(count,prev,next,all);controls.append(hint,actions);rail.before(controls);
    let expanded=false, tick=0;
    const measure = () => {
      tick=0;
      const sliding=rail.classList.contains('is-sliding');
      if (!sliding) return;
      const bounds=rail.getBoundingClientRect();
      const visible=cards.map((c,n)=>{const r=c.getBoundingClientRect();return Math.min(r.right,bounds.right)-Math.max(r.left,bounds.left)>=Math.min(r.width*.5,80)?n+1:0;}).filter(Boolean);
      const value=visible.length?`${visible[0]}${visible.length>1?`–${visible.at(-1)}`:''} / ${cards.length}`:`1 / ${cards.length}`;
      if(count.textContent!==value)count.textContent=value;
      prev.disabled=rail.scrollLeft<=3;next.disabled=rail.scrollLeft>=rail.scrollWidth-rail.clientWidth-3;
    };
    const schedule=()=>{if (!tick) tick=requestAnimationFrame(measure);};
    const apply=()=>{
      const enabled=mq.matches;
      controls.hidden=!enabled;
      const sliding=enabled&&!expanded;
      rail.classList.toggle('is-sliding',sliding);
      if(sliding){rail.setAttribute('tabindex','0');rail.setAttribute('aria-label',`${label}; scroll horizontally to browse`);} else {if(originalTab===null)rail.removeAttribute('tabindex');else rail.setAttribute('tabindex',originalTab);rail.removeAttribute('aria-label');}
      hint.textContent=expanded?'Showing all cards':'Swipe or use arrows';
      all.textContent=expanded?'Swipe view':'View all';all.setAttribute('aria-label',expanded?`Show ${label} slider`:`View all ${label}`);all.setAttribute('aria-pressed',String(expanded));
      prev.hidden=next.hidden=count.hidden=!sliding;
      if(sliding) schedule();else rail.scrollLeft=0;
    };
    const go=(direction)=>{
      const left=rail.getBoundingClientRect().left+4;
      const stops=cards.map(c=>c.getBoundingClientRect().left-left+rail.scrollLeft);
      let target=direction===1?stops.find(x=>x>rail.scrollLeft+8):stops.slice().reverse().find(x=>x<rail.scrollLeft-8);
      if(target===undefined) target=direction===1?rail.scrollWidth:0;
      rail.scrollTo({left:target,behavior:reduce.matches?'auto':'smooth'});
    };
    prev.addEventListener('click',()=>go(-1));next.addEventListener('click',()=>go(1));
    all.addEventListener('click',()=>{expanded=!expanded;apply();});
    rail.addEventListener('scroll',schedule,{passive:true});
    rail.addEventListener('keydown',e=>{if(e.target!==rail||!rail.classList.contains('is-sliding'))return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(e.key==='ArrowRight'?1:-1);} else if(e.key==='Home'||e.key==='End'){e.preventDefault();rail.scrollTo({left:e.key==='Home'?0:rail.scrollWidth,behavior:reduce.matches?'auto':'smooth'});}});
    mq.addEventListener('change',apply);
    if('ResizeObserver' in window)new ResizeObserver(schedule).observe(rail);
    else addEventListener('resize',schedule,{passive:true});
    apply();
    // Preserve anchor links to an individual card, including browser history.
    const revealTarget=()=>{if(!rail.classList.contains('is-sliding')||!location.hash)return;let t;try{t=document.getElementById(decodeURIComponent(location.hash.slice(1)));}catch(_){return;}if(t&&rail.contains(t)&&t!==rail){const card=cards.find(c=>c.contains(t));if(card)rail.scrollTo({left:card.getBoundingClientRect().left-rail.getBoundingClientRect().left+rail.scrollLeft-4,behavior:'auto'});}};
    addEventListener('hashchange',revealTarget);requestAnimationFrame(revealTarget);
  });
})();
