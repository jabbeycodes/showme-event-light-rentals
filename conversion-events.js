/* ShowMe first-party conversion counters. Never read form values, messages, contact
   identifiers, cookies or storage, and never send a URL, query or referrer. The
   referrer host and utm_source are only matched here, in the browser, against fixed
   categories. The category name is all that leaves the page. */
(() => {
  'use strict';
  if (location.origin !== 'https://rentals.showmeworld.app') return; // No preview or test traffic.
  if (navigator.globalPrivacyControl || navigator.doNotTrack === '1' || window.doNotTrack === '1') return;
  const path = location.pathname.replace(/\.html$/,'').replace(/\/$/,'') || '/';
  // Fixed coarse categories only. Exclude pickup, admin, legal, and unknown routes.
  const surface = (path === '/simulator' || path === '/event-day-simulator') ? 'simulator'
    : path === '/' || path === '/index' ? 'home'
    : path === '/packages' || path === '/rates' ? 'pricing'
    : path === '/full-service-booking' || path === '/book' ? 'booking'
    : ['/vendors','/vendor-resources','/vendor-directory'].includes(path) ? 'vendor'
    : path === '/contact' ? 'contact'
    : /^\/(?:par-light|moving-head|cob-spotlight|strobe-light|mirror-ball|fog-machine|cold-spark-machine|truss|led-screen|uplighting|event-equipment)-rental-accra(?:-\d{4})?$/.test(path) ? 'equipment'
    : /^\/(?:blog|event-planning|event-decoration-planning|wedding-budget-calculator|wedding-planning-checklist|traditional-marriage-planning|how-|best-|power-backup|par-lights-vs|outdoor-event|detty-december|wedding-venues|.*(?:cost|ideas|calculator|guide|checklist))/.test(path) ? 'planning'
    : /^\/(?:event|wedding|church|stage|concert|birthday|corporate|party|funeral|naming|engagement|dance-floor|product-launch|worship|balloon|backdrop)-[a-z0-9-]+$/.test(path) ? 'events' : '';
  if (!surface) return;
  const allowed = new Set(['booking_cta','quote_start','whatsapp_click','call_click','vendor_cta','vendor_join_start','vendor_contact','planning_tool_use','page_view',
    'src_search','src_social','src_whatsapp','src_direct','src_other',
    'utm_search','utm_social','utm_whatsapp','utm_email','utm_print','utm_other',
    'sim_view','sim_start','sim_share_whatsapp','sim_share_copy','sim_share_native','sim_print','sim_pdf','sim_booking_click','sim_budget','sim_gate_open','sim_lead','sim_save','vendor_submit','vendor_optional_open','vendor_drop_business_name','vendor_drop_category','vendor_drop_area','vendor_drop_whatsapp','vendor_drop_email','vendor_drop_portfolio']);
  const unique = new Set();
  const send = (event, once = false) => {
    if (!allowed.has(event) || (once && unique.has(event))) return;
    if (once) unique.add(event);
    try { fetch('/pickup/api/conversion-event', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({event,surface}), credentials:'omit', cache:'no-store',
      referrerPolicy:'no-referrer', keepalive:true
    }).catch(()=>{}); } catch (_) {}
  };
  // Where a visit came from, as one broad word. Moving between our own pages is not an arrival.
  const HOSTS = [
    ['whatsapp', /(?:^|\.)(?:whatsapp\.com|wa\.me|wl\.co)$|^com\.whatsapp(?:\.w4b)?$/],
    ['social', /(?:^|\.)(?:facebook\.com|fb\.com|fb\.me|instagram\.com|tiktok\.com|twitter\.com|x\.com|t\.co|youtube\.com|youtu\.be|linkedin\.com|lnkd\.in|pinterest\.com|snapchat\.com|threads\.net|threads\.com|reddit\.com|t\.me)$|^com\.(?:facebook|instagram)\./],
    ['search', /^(?:www\.)?google\.(?:com|com?\.[a-z]{2}|[a-z]{2})$|(?:^|\.)(?:bing\.com|duckduckgo\.com|yahoo\.com|ecosia\.org|yandex\.com|yandex\.ru|baidu\.com|search\.brave\.com)$|^com\.google\.android\.googlequicksearchbox$/]];
  const UTM = {google:'search',bing:'search',gbp:'search',google_business:'search',facebook:'social',fb:'social',instagram:'social',ig:'social',tiktok:'social',youtube:'social',x:'social',twitter:'social',linkedin:'social',threads:'social',snapchat:'social',whatsapp:'whatsapp',wa:'whatsapp',email:'email',newsletter:'email',flyer:'print',qr:'print',poster:'print'};
  const arrival = () => {
    try {
      const from = document.referrer ? new URL(document.referrer) : null;
      if (from && from.origin === location.origin) return;
      const known = from && HOSTS.find(([, hosts]) => hosts.test(from.hostname));
      send('src_' + (known ? known[0] : from ? 'other' : 'direct'), true);
      const utm = new URLSearchParams(location.search).get('utm_source');
      if (utm) { const key = utm.trim().toLowerCase(); send('utm_' + (Object.hasOwn(UTM, key) ? UTM[key] : 'other'), true); }
    } catch (_) {}
  };
  // A page the browser loads ahead of time counts only when somebody really opens it.
  const seen = (count) => document.prerendering ? document.addEventListener('prerenderingchange', count, {once:true}) : count();
  seen(() => { send('page_view', true); arrival(); });
  // The simulator says only which fixed thing happened. Anything else in the message is ignored.
  if (surface === 'simulator') {
    const once = new Set(['sim_view','sim_start','sim_budget','sim_gate_open','sim_lead']);
    const fromSimulator = new Set([...once,'sim_share_whatsapp','sim_share_copy','sim_share_native','sim_print','sim_pdf','sim_save','whatsapp_click']);
    window.addEventListener('showme:sim', (e) => {
      const event = e.detail; if (typeof event !== 'string' || !fromSimulator.has(event)) return;
      seen(() => send(event, once.has(event)));
    });
  }
  // No user-entered values, IDs, URL text, href queries or target numbers are recorded.
  // Programmatically-generated WhatsApp contact links are counted via the form submit.
  document.addEventListener('click', (e) => {
    if (!e.isTrusted) return;
    const a = e.target.closest?.('a[href]'); if (!a) return;
    if (a.hasAttribute('data-own-wa')) {
      if (path === '/vendor-directory') send('vendor_contact');
      return; // Never instrument member quote/invoice details or contact targets.
    }
    let url;
    try { url = new URL(a.getAttribute('href'),location.origin); } catch (_) { return; }
    if (url.protocol === 'tel:') return send('call_click');
    if (url.protocol === 'https:' && url.hostname === 'wa.me') return send('whatsapp_click');
    if (url.origin !== location.origin) return;
    // A booking or package link inside the simulator itself. booking_cta below still counts booking links on every page.
    if (surface === 'simulator' && a.closest?.('#sim') && /^\/(?:full-service-booking|book|packages)(?:\.html)?$/.test(url.pathname)) send('sim_booking_click');
    if (['/full-service-booking','/full-service-booking.html','/book'].includes(url.pathname)) return send('booking_cta');
    if (['/vendors','/vendors.html'].includes(url.pathname)) return send('vendor_cta');
  }, true);
  document.addEventListener('submit', e => {
    if (!e.isTrusted || !e.target.matches?.('form[data-wa-form]')) return;
    send('whatsapp_click');
  },true);
  const markInput = (e) => {
    if (!e.isTrusted) return;
    if (path === '/full-service-booking' && e.target.closest?.('#bookForm')) send('quote_start',true);
    if (path === '/vendors' && e.target.closest?.('#vendorForm')) send('vendor_join_start',true);
    if (e.target.closest?.('form[data-wa-form]')) send('quote_start',true);
  };
  document.addEventListener('input',markInput,true);
  document.addEventListener('change',markInput,true);
  // Keep existing planning-tool hook compatibility, discarding every detail.
  window.showmeTrack = (event) => {
    if (event === 'vendor_contact' && path === '/vendor-directory') return send('vendor_contact');
    if (path === '/vendors' && /^(?:vendor_submit|vendor_optional_open|vendor_drop_(?:business_name|category|area|whatsapp|email|portfolio))$/.test(event)) return send(event, event !== 'vendor_submit');
    if (/^(?:wedding_budget_preset|lighting_estimate_view|wedding_checklist_update|wedding_checklist_print)$/.test(event)) send('planning_tool_use',true);
  };
})();
