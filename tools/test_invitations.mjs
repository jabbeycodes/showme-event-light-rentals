// Static guards for the invitation pages. API and browser tests live with the Worker source.
import assert from 'node:assert/strict';import fs from 'node:fs';
const read=n=>fs.readFileSync(new URL('../'+n,import.meta.url),'utf8');
const landing=read('invitations.html'),guest=read('invite.html'),manage=read('invite-manage.html'),map=read('sitemap.xml'),headers=read('_headers');
assert(map.includes('/invitations</loc>')&&!/\/invite(-manage)?<\/loc>/.test(map),'only the landing page is in the sitemap');
assert(/name="robots" content="index/.test(landing));for(const h of[guest,manage])assert(h.includes('content="noindex,nofollow"'));
for(const k of['wedding','traditional','birthday','funeral','corporate','church'])assert(landing.includes('/invite?e=sample-'+k),k+' sample linked');
for(const n of['vendor-resources.html','vendors.html'])assert(read(n).includes('href="/invitations"'),n+' links the tool');
for(const h of[guest,manage])assert(!/meta-pixel|conversion-events/.test(h),'no tracking on guest data pages');
const js=['invite-core.js','invite.js','invite-manage.js','invitations.js'].map(read).join('\n');
assert(!/innerHTML|insertAdjacentHTML|document\.write|eval\(/.test(js),'typed text is never written as HTML');
assert(!/https?:\/\/(?!wa\.me|www\.google\.com\/maps|rentals\.showmeworld\.app|maps\.app\.goo\.gl)/.test(js),'no other outside service');
assert(/\/invite-manage\n\s+! Permissions-Policy\n\s+Permissions-Policy: camera=\(self\)/.test(headers),'camera allowed on the guest list only');
assert(!/[\u2013\u2014]/.test(landing.match(/<main[\s\S]*<\/main>/)[0]+guest+js),'no long dashes');
console.log('PASS: invitation sitemap, robots, samples, links, no tracking, safe text, camera policy, copy.');
