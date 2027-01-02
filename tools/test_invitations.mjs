// Static guards for the invitation pages. API and browser tests live with the Worker source.
import assert from 'node:assert/strict';import fs from 'node:fs';
const read=n=>fs.readFileSync(new URL('../'+n,import.meta.url),'utf8');
const landing=read('invitations.html'),guest=read('invite.html'),manage=read('invite-manage.html'),map=read('sitemap.xml'),headers=read('_headers');
assert(map.includes('/invitations</loc>')&&!/\/invite(-manage)?<\/loc>/.test(map),'only the landing page is in the sitemap');
assert(/name="robots" content="index/.test(landing));for(const h of[guest,manage])assert(h.includes('content="noindex,nofollow"'));
for(const k of['wedding','traditional','birthday','funeral','corporate','church','naming'])assert(landing.includes('/invite?e=sample-'+k),k+' sample linked');
for(const n of['vendor-resources.html','vendors.html'])assert(read(n).includes('href="/invitations"'),n+' links the tool');
for(const h of[guest,manage])assert(!/meta-pixel|conversion-events/.test(h),'no tracking on guest data pages');
const js=['invite-core.js','invite.js','invite-manage.js','invitations.js'].map(read).join('\n');
assert(!/innerHTML|insertAdjacentHTML|document\.write|eval\(/.test(js),'typed text is never written as HTML');
assert(!/https?:\/\/(?!wa\.me|www\.google\.com\/maps|calendar\.google\.com|www\.w3\.org\/2000\/svg|rentals\.showmeworld\.app|maps\.app\.goo\.gl|www\.youtube-nocookie\.com\/embed|player\.vimeo\.com\/video|www\.youtube\.com\/watch)/.test(js),'no other outside service');
assert(/\/invite-manage\n\s+! Permissions-Policy\n\s+Permissions-Policy: camera=\(self\)/.test(headers),'camera allowed on the guest list only');
assert(!/[\u2013\u2014]/.test(landing.match(/<main[\s\S]*<\/main>/)[0]+guest+js),'no long dashes');
const core=read('invite-core.js');
let total=0;
for(const[k,n]of[['wedding',12],['traditional',12],['birthday',12],['funeral',12],['corporate',12],['church',12],['naming',8]]){
  const ids=[...core.matchAll(new RegExp('D\\("('+k+'-[a-z-]+)"','g'))].map(m=>m[1]);total+=ids.length;
  assert.equal(ids.length,n,k+' has '+n+' designs: '+ids); assert.equal(new Set(ids).size,n,k+' designs are distinct');}
assert.equal(total,80,'80 designs in total');
assert(landing.includes('80 designs')&&landing.includes('id="design-gallery"')&&landing.includes('All 80 designs are shown'),'landing gallery defaults to All');
for(const n of['ShowMe Seal','Kente Curtain','Golden Doors','Arch Reveal','cu_parts_text','cu_wishes_on','personal link','Find my table','Export guests CSV','customOf','cu_font','cu_programme','cu_opening','cu_music','cu_livestream','cu_photo_zoom','openingCover','musicButton','countdownText','Colours of the day','Confirm by','prefers-reduced-motion'])assert((js+read('invite.css')).includes(n),n+' customisation wired');
assert(!/autoplay/.test(js),'music never autoplays');
for(const n of['let cat = "all"','All styles','Afro','Luxury','Floral','Modern','Classic','Search invitation designs','designCat'])assert(js.includes(n),n+' gallery filter wired');
for(const n of['color_primary','color_secondary','color_accent','PALETTES','decline_reason','Cannot attend'])assert(js.includes(n),n+' wired');
assert(read('invite-manage.js').includes('confirmed people')&&read('invite-manage.js').includes('total invited'),'headcount dashboard');
for(const n of['Planning my own event','Approved vendor','invite/register','invite/verify','Your full name'])assert(js.includes(n),n+' individual unlock wired');
assert(landing.includes('anyone planning their own event')&&landing.includes('Will I be listed in the vendor directory?'),'landing speaks to individuals and vendors');
assert(read('privacy.html').includes('personal accounts and guest replies'),'privacy covers individual accounts');
assert(!/chat\.whatsapp\.com/.test(landing+js+read('vendor-resources.html')),'no public WhatsApp invite link');
for(const n of['inv-rsvp-bar','inv-rsvp-cta','is-awaiting-open','Will you join us?','Sample only, replies are off','goReply'])assert((js+read('invite.css')).includes(n),n+' accept/decline after opening');
assert(!(js+read('invite.css')).includes('inv-cover-reply'),'no accept/decline on the opening cover');
console.log('PASS: invitation sitemap, robots, samples, links, no tracking, safe text, camera policy, copy, 80 designs, customisation, colours, photo upload, decline reasons, dashboard, prominent accept/decline.');
