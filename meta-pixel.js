/* Meta Pixel for ShowMe Event Light Rentals. Fixed event names only; never send form values or personal data. */
(() => {
  'use strict';
  if (navigator.globalPrivacyControl || navigator.doNotTrack === '1' || window.doNotTrack === '1') return;
  const PIXEL_ID = '1101027562996722';
  if (!window.fbq) {
    const fbq = window.fbq = function () { fbq.callMethod ? fbq.callMethod.apply(fbq, arguments) : fbq.queue.push(arguments); };
    if (!window._fbq) window._fbq = fbq;
    fbq.push = fbq; fbq.loaded = true; fbq.version = '2.0'; fbq.queue = [];
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(script);
  }
  fbq('init', PIXEL_ID);
  fbq('track', 'PageView');

  const path = location.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';
  const viewContent = {
    '/packages': 'Lighting Packages',
    '/vendors': 'Accra Event Vendors Circle',
    '/simulator': "ShowMe's AI Event Simulator",
    '/event-day-simulator': "ShowMe's AI Event Simulator"
  }[path] || (path.startsWith('/share/') ? 'Lighting Package' : '');
  if (viewContent) fbq('track', 'ViewContent', { content_name: viewContent, content_category: 'ShowMe' });

  document.addEventListener('click', (event) => {
    if (!event.isTrusted) return;
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    try {
      const url = new URL(link.getAttribute('href'), location.origin);
      if (url.protocol === 'https:' && (url.hostname === 'wa.me' || url.hostname.endsWith('.whatsapp.com'))) {
        fbq('track', 'Contact', { content_name: 'WhatsApp' });
      }
    } catch (_) {}
  }, true);

  const leads = new Set(['Vendor Circle Application', 'AI Event Simulator Registration']);
  window.showmeMetaLead = (contentName) => {
    if (leads.has(contentName)) fbq('track', 'Lead', { content_name: contentName });
  };
})();
