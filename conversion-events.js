/* ShowMe first-party conversion counters. Never read form values, messages, URL
   queries, contact identifiers, cookies, storage, or raw page/referrer URLs. */
(() => {
  'use strict';
  if (location.origin !== 'https://rentals.showmeworld.app') return; // No preview or test traffic.
  if (navigator.globalPrivacyControl || navigator.doNotTrack === '1' || window.doNotTrack === '1') return;
  const path = location.pathname.replace(/\.html$/,'').replace(/\/$/,'') || '/';
  // Fixed coarse categories only. Exclude pickup, admin, legal, and unknown routes.
  const surface = path === '/' || path === '/index' ? 'home'
    : path === '/packages' || path === '/rates' ? 'pricing'
    : path === '/full-service-booking' || path === '/book' ? 'booking'
    : ['/vendors','/vendor-resources','/vendor-directory'].includes(path) ? 'vendor'
    : path === '/contact' ? 'contact'
    : /^\/(?:par-light|moving-head|cob-spotlight|strobe-light|mirror-ball|fog-machine|cold-spark-machine|truss|led-screen|uplighting|event-equipment)-rental-accra(?:-\d{4})?$/.test(path) ? 'equipment'
    : /^\/(?:blog|event-planning|event-decoration-planning|wedding-budget-calculator|wedding-planning-checklist|traditional-marriage-planning|how-|best-|power-backup|par-lights-vs|outdoor-event|detty-december|wedding-venues|.*(?:cost|ideas|calculator|guide|checklist))/.test(path) ? 'planning'
    : /^\/(?:event|wedding|church|stage|concert|birthday|corporate|party|funeral|naming|engagement|dance-floor|product-launch|worship|balloon|backdrop)-[a-z0-9-]+$/.test(path) ? 'events' : '';
  if (!surface) return;
  const allowed = new Set(['booking_cta','quote_start','whatsapp_click','call_click','vendor_cta','vendor_join_start','vendor_group_click','vendor_contact','planning_tool_use']);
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
  // No user-entered values, IDs, URL text, href queries or target numbers are recorded.
  // Programmatically-generated WhatsApp contact links are counted via the form submit.
  document.addEventListener('click', (e) => {
    if (!e.isTrusted) return;
    const a = e.target.closest?.('a[href]'); if (!a) return;
    if (a.id === 'v-group') return send('vendor_group_click');
    if (a.hasAttribute('data-own-wa')) {
      if (path === '/vendor-directory') send('vendor_contact');
      return; // Never instrument member quote/invoice details or contact targets.
    }
    let url;
    try { url = new URL(a.getAttribute('href'),location.origin); } catch (_) { return; }
    if (url.protocol === 'tel:') return send('call_click');
    if (url.protocol === 'https:' && url.hostname === 'wa.me') return send('whatsapp_click');
    if (url.origin !== location.origin) return;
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
    if (/^(?:wedding_budget_preset|lighting_estimate_view|wedding_checklist_update|wedding_checklist_print)$/.test(event)) send('planning_tool_use',true);
  };
})();
