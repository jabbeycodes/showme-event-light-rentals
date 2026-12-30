#!/usr/bin/env python3
import json,re,html
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
BASE='https://rentals.showmeworld.app'
DATE='2026-12-29'
template=(ROOT/'wedding-decoration-ideas-accra.html').read_text()
head,rest=template.split('<main',1)
_,tail=rest.split('</main>',1)
# shell before main includes header/menu; tail footer/bookbar
pre=head+rest[:rest.find('<main')] if False else None
# Easier: split original around main
before,after=template.split('<main',1)
main_and_tail='<main'+after
_,after_main=main_and_tail.split('</main>',1)
shell_before=before
shell_after='</main>'+after_main

def esc(x): return html.escape(x,quote=True)
def schema(slug,title,desc,cat,faqs,hub=False):
    graph=[{"@type":["LocalBusiness","ProfessionalService"],"@id":BASE+"/#business","name":"ShowMe Event Light Rentals","url":BASE+"/","telephone":"+233246004964","areaServed":"Greater Accra","priceRange":"GH₵50-GH₵8,000"}]
    if hub:
        graph.append({"@type":"Blog","@id":BASE+"/blog#blog","url":BASE+"/blog","name":"ShowMe Event Blog","description":desc,"publisher":{"@id":BASE+"/#business"}})
    else:
        graph.append({"@type":"BlogPosting","@id":f"{BASE}/{slug}#article","headline":title,"description":desc,"datePublished":DATE,"dateModified":DATE,"author":{"@type":"Organization","name":"ShowMe Event Light Rentals"},"publisher":{"@id":BASE+"/#business"},"mainEntityOfPage":f"{BASE}/{slug}","articleSection":cat,"inLanguage":"en-GH"})
    graph.append({"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":BASE+"/"},{"@type":"ListItem","position":2,"name":"Blog","item":BASE+"/blog"},{"@type":"ListItem","position":3,"name":title,"item":f"{BASE}/{slug}"}]})
    if faqs:
        graph.append({"@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in faqs]})
    return json.dumps({"@context":"https://schema.org","@graph":graph},ensure_ascii=False,separators=(',',':'))

def make_head(slug,title,desc,cat,faqs,hub=False):
    h=shell_before
    h=re.sub(r'<title>.*?</title>',f'<title>{esc(title)}</title>',h,flags=re.S)
    for name in ['description','og:title','og:description','og:url']:
        val=desc if 'description' in name else title if 'title' in name else f'{BASE}/{slug}'
        h=re.sub(rf'(<meta (?:name|property)="{name}" content=").*?(">)',lambda m:m.group(1)+esc(val)+m.group(2),h)
    h=re.sub(r'(<link rel="canonical" href=").*?(">)',rf'\g<1>{BASE}/{slug}\g<2>',h)
    h=re.sub(r'(<link rel="alternate" hreflang="(?:en-GH|x-default)" href=").*?(">)',rf'\g<1>{BASE}/{slug}\g<2>',h)
    h=re.sub(r'<script type="application/ld\+json">.*?</script>',f'<script type="application/ld+json">{schema(slug,title,desc,cat,faqs,hub)}</script>',h,flags=re.S)
    # nav: rename guides to Blog, ensure simulator/packages/vendors present in desktop nav
    h=h.replace('>Event guides</a>','>Blog</a>').replace('>Guides</a>','>Blog</a>')
    if 'href="/simulator"' not in h:
        h=h.replace('<li><a href="/vendors">Vendors</a></li>','<li><a href="/simulator">AI Simulator</a></li><li><a href="/vendors">Vendors</a></li>',1)
    if 'href="/blog"' not in h:
        h=h.replace('<li><a href="/contact">Contact</a></li>','<li><a href="/blog">Blog</a></li><li><a href="/contact">Contact</a></li>',1)
    return h

def finish(slug,title,desc,cat,faqs,main,hub=False):
    tail2=shell_after.replace('>Event guides</a>','>Blog</a>')
    if 'href="/simulator"' not in tail2:
        tail2=tail2.replace('<li><a href="/blog">Blog</a></li>','<li><a href="/simulator">AI Event Simulator</a></li><li><a href="/blog">Blog</a></li>')
    page=make_head(slug,title,desc,cat,faqs,hub)+main+tail2
    assert '—' not in page, slug
    (ROOT/f'{slug}.html').write_text(page)

CTA='''<div class="answer-box"><p><strong>Planning a bigger event?</strong> Tell us your date and what you need. Ask us what else we can arrange for your event.</p><p><a class="text-link" href="/simulator">Try the AI Event Simulator</a> · <a class="text-link" href="/packages">See lighting packages</a> · <a class="text-link" href="https://wa.me/13364572361?text=Hello%20ShowMe%2C%20my%20event%20date%20is%20" target="_blank" rel="noopener">WhatsApp ShowMe</a></p></div>'''
def article(slug,title,h1,intro,cat,body,faqs,related):
    faq=''.join(f'<h3>{esc(q)}</h3><p>{esc(a)}</p>' for q,a in faqs)
    rel=''.join(f'<li><a href="{u}">{esc(t)}</a></li>' for t,u in related)
    main=f'''<main id="main" class="page"><div class="wrap">
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><a href="/blog">Blog</a><span aria-hidden="true">/</span><span aria-current="page">{esc(cat)}</span></nav>
<p class="eyebrow">{esc(cat)} · Accra, Ghana</p><h1>{esc(h1)}</h1><p class="page-intro">{esc(intro)}</p>
<figure class="page-hero"><img src="/assets/img/hero-hall-1600.webp" srcset="/assets/img/hero-hall-640.webp 640w, /assets/img/hero-hall-1024.webp 1024w, /assets/img/hero-hall-1600.webp 1600w" sizes="(max-width: 760px) 94vw, 1200px" width="1600" height="1067" fetchpriority="high" decoding="async" alt="Accra event room with warm light, tables and guests."></figure>
<div class="article"><article class="prose">{body}<h2>Questions</h2>{faq}{CTA}<h2>Read next</h2><ul>{rel}</ul></article></div>
</div>'''
    desc=intro[:155]
    finish(slug,title,desc,cat,faqs,main)

articles=[
dict(slug='funeral-rentals-accra-guide',cat='Funerals',title='Funeral Rentals in Accra | Chairs, Canopy, Sound and Light',h1='Funeral rentals in Accra: a calm guide for families',intro='Light rental in Accra first, then the funeral essentials families ask for: chairs, canopy, tables, sound, portrait display and power.',body='''
<p>A funeral date does not wait for perfect planning. Families need clear numbers, respectful setup and people who arrive early. Start with the guest count you truly expect, then add room for the people who will come to support the family without an invitation.</p>
<h2>Start with people, shade and sound</h2><p>Count family, church groups, work colleagues, neighbours and friends separately. For 100 guests, plan 120 chairs. For 300, plan 340 to 360. For 500, plan 550 or more if the venue allows. Shade matters in Accra heat, so canopy size should cover seated elders first, then the wider gathering.</p>
<table><thead><tr><th>Expected guests</th><th>Chairs to plan</th><th>Canopy thinking</th></tr></thead><tbody><tr><td>100</td><td>120</td><td>One large canopy or hall shade</td></tr><tr><td>300</td><td>340 to 360</td><td>Two to four canopies by layout</td></tr><tr><td>500</td><td>550 plus</td><td>Family, clergy and guest zones</td></tr></tbody></table>
<h2>Light with dignity</h2><p>Warm white light helps faces, cloth and portraits look natural. ShowMe funeral lighting packages are Tribute GH₵1,800, Remembrance GH₵2,700 and Celebration of Life GH₵4,800, with free setup, technician and transport within the agreed area. Avoid party effects. The room should feel calm, clear and respectful.</p>
<h2>Sound, portrait and power</h2><p>Ask who will speak, sing and read tributes. Place speakers so elders hear without harsh volume. Keep the portrait where people can see it without blocking the aisle. Confirm generator or venue power before the day, especially for evening one-week and thanksgiving services.</p>
<h2>Family checklist</h2><ul><li>Date, venue and expected guests</li><li>Chairs, canopy, tables and family seating</li><li>Sound, microphones and music</li><li>Portrait, flowers and draping colours</li><li>Light for faces, aisle and entrance</li><li>Rain plan, parking and load-in access</li></ul>
<p>Use the <a href="/simulator">AI Event Simulator</a> to sketch seating and budget, then send the plan for a clear quote.</p>''',faqs=[('How many chairs should a funeral in Accra plan for?','Plan 15 to 20 percent above expected guests, with extra seats for elders, clergy and family groups.'),('What lighting suits a funeral?','Warm, steady light for faces and portraits. ShowMe funeral packages start at GH₵1,800.'),('Can ShowMe arrange chairs and canopy too?','Tell us your date, venue and guest count. Ask us what else we can arrange for your event.')],related=[('Funeral lighting in Ghana','/funeral-lighting-ghana'),('Chairs rental in Accra','/chairs-rental-accra'),('Canopy and tent rental','/canopy-tent-rental-accra'),('Lighting packages','/packages')]),
dict(slug='traditional-marriage-rentals-accra-guide',cat='Weddings',title='Traditional Marriage Rentals in Accra | Light, Chairs and Canopy',h1='Traditional marriage rentals in Accra',intro='Light rental in Accra first, with the seating, canopy, sound and colour planning that makes a traditional marriage feel warm and organised.',body='''
<p>Traditional marriage is family, colour and respect. The setup must honour elders, show the couple well and keep guests comfortable through greetings, presentation of items, prayers, food and dancing.</p>
<h2>Seat the families clearly</h2><p>Give both families defined sides with a clear centre aisle. Elders need shade, back support and easy access to washrooms. Keep the items table visible, but leave space for presentation and photographs.</p>
<h2>Colour and light</h2><p>Pick colours from the cloth, then let light support them. Warm light flatters skin and kente. A bright high table, soft colour on walls or drapes and gentle movement for dancing usually beats harsh white everywhere. Wedding and party packages range from GH₵2,000 to GH₵8,000, with Signature at GH₵4,200.</p>
<h2>Rentals checklist</h2><ul><li>Chairs by family side, plus spare seats</li><li>Canopy or stretch tent for shade</li><li>Tables for items, food and drinks</li><li>Sound, microphones and DJ or cultural troupe space</li><li>Backdrop, flowers and welcome sign</li><li>Generator plan for compound events</li></ul>
<h2>Timing that saves stress</h2><p>Set up before family arrivals, test sound with the MC and photograph the empty setup. If the ceremony runs into evening, lighting should already be in place before sunset.</p>
<p>Sketch the compound or hall in the <a href="/simulator">AI Event Simulator</a>, then ask us what else we can arrange.</p>''',faqs=[('What rentals does a traditional marriage need?','Chairs, canopy, tables, sound, backdrop, decor and warm lighting for family photos and evening dancing.'),('How much is traditional marriage lighting?','ShowMe wedding and party lighting packages range from GH₵2,000 to GH₵8,000.'),('Can you help with a compound setup?','Yes. Send the date, area, guest count and photos of the space if you have them.')],related=[('Traditional marriage planning guide','/traditional-marriage-planning-ghana'),('Wedding decoration ideas','/wedding-decoration-ideas-accra'),('Engagement lighting','/engagement-lighting-accra'),('AI Event Simulator','/simulator')]),
dict(slug='church-crusade-convention-production-ghana',cat='Church',title='Church Crusade and Convention Production in Ghana',h1='Church crusade and convention production in Ghana',intro='Light rental in Accra first, plus stage, sound, screen and power planning for crusades, conventions, revivals and worship nights.',body='''
<p>A crusade or convention must carry the message clearly. People at the back should hear, see faces and follow lyrics or scripture without strain. Production starts with sightlines and sound, then light makes the platform feel present in person and on camera.</p>
<h2>Platform, screen and faces</h2><p>Raise the platform enough for the back rows, keep the pulpit clear of speakers and place LED screen where it supports the message. Warm front light on faces matters more than colour behind the choir. ShowMe church packages are Worship GH₵2,200, Revival GH₵3,200, Convention GH₵5,300 and Gospel Concert GH₵7,000.</p>
<h2>Sound and power</h2><ul><li>Microphones for preacher, MC, choir and testimonies</li><li>Speakers placed for coverage, not just volume</li><li>Generator sized for sound, light, screen and fans</li><li>Cable routes taped or ramped where people walk</li><li>Rain cover for outdoor equipment</li></ul>
<h2>Multi-day planning</h2><p>For three to five sessions, agree setup time, sound checks, security for equipment left overnight and who signs off each day. A clear run sheet prevents delays between prayer, music, preaching and altar call.</p>
<h2>Ask before you book</h2><p>Venue size, expected crowd, indoor or open ground, livestream needs, screen size and power source decide the right package. Tell us the dates and venue, then ask what else we can arrange.</p>''',faqs=[('How much is church convention lighting in Accra?','ShowMe Convention lighting is GH₵5,300 per event day, with free setup, technician and transport within the agreed area.'),('What production does a crusade need?','Stage, sound, microphones, lighting, screen, generator, seating and a clear run sheet.'),('Can you support multi-day church programs?','Yes. Send dates, sessions, venue and expected crowd for a per-day plan.')],related=[('Church program lighting','/church-program-lighting-accra'),('Worship night lighting','/worship-night-lighting-ghana'),('Sound system rental','/sound-system-rental-accra'),('Lighting packages','/packages')]),
dict(slug='chairs-canopy-packages-guest-count-accra',cat='Planning',title='Chairs and Canopy Packages by Guest Count in Accra',h1='Chairs and canopy packages by guest count',intro='Light rental in Accra first, with a simple way to plan chairs, canopy, tables and shade for 50 to 500 guests.',body='''
<p>Guest count drives almost every rental decision. Too few chairs creates standing elders. Too much canopy eats budget and space. Use expected guests, then add a sensible buffer.</p>
<table><thead><tr><th>Guests</th><th>Chairs</th><th>Tables</th><th>Shade plan</th></tr></thead><tbody><tr><td>50</td><td>60</td><td>5 to 6</td><td>One canopy or covered terrace</td></tr><tr><td>100</td><td>115 to 120</td><td>10 to 12</td><td>One large or two medium canopies</td></tr><tr><td>200</td><td>230</td><td>20 to 24</td><td>Two to three canopies</td></tr><tr><td>300</td><td>345</td><td>30 to 36</td><td>Three to four canopies</td></tr><tr><td>500</td><td>560 plus</td><td>50 plus</td><td>Zoned family, VIP and guest shade</td></tr></tbody></table>
<h2>Choose the chair for the event</h2><p>Plastic chairs suit large funerals and community events. Chiavari and padded chairs lift weddings and corporate dinners. Mixed seating can work: premium chairs for high table and elders, standard chairs for general guests.</p>
<h2>Leave room to move</h2><p>Plan aisles for food service, dancing, cameras and elders. Keep exits clear. Place the DJ, buffet and photo backdrop so queues do not block the entrance.</p>
<h2>Add light early</h2><p>Evening events need light for faces, food tables and the dance area. Packages from GH₵1,800 include free setup and a technician. Tell us guest count and venue, then ask what else we can arrange.</p>''',faqs=[('How many chairs for 200 guests?','Plan about 230 chairs to cover late arrivals and family groups.'),('How many tables for 100 guests?','Plan 10 to 12 round tables depending on seating style and service space.'),('Can ShowMe quote chairs, canopy and light together?','Send date, venue and guest count. Ask us what else we can arrange for your event.')],related=[('Chairs rental in Accra','/chairs-rental-accra'),('Canopy and tent rental','/canopy-tent-rental-accra'),('Tables rental','/tables-rental-accra'),('AI Event Simulator','/simulator')]),
dict(slug='planning-wedding-ghana-from-abroad',cat='Weddings',title='Planning a Wedding in Ghana from Abroad | Diaspora Guide',h1='Planning a wedding in Ghana from abroad',intro='Light rental in Accra first, with a diaspora-friendly way to plan venue, vendors, budget, family roles and event-day setup from overseas.',body='''
<p>Planning from London, Toronto, New York or Hamburg can feel like sending money into fog. The cure is a written plan, named contacts, dated payments and photos or video at each setup stage.</p>
<h2>Lock the basics first</h2><ul><li>Date, city and venue capacity</li><li>Traditional marriage and white wedding order</li><li>Guest count from Ghana and abroad</li><li>Budget in cedis with contingency</li><li>Family decision maker on the ground</li></ul>
<h2>Book vendors with proof</h2><p>Ask for recent work, exact package contents, setup time, deposit terms and who will be present on the day. ShowMe lighting packages are published from GH₵2,000 to GH₵8,000 for weddings and parties, with 50 percent deposit to book and balance on pickup or event day.</p>
<h2>Use visuals before you fly</h2><p>The <a href="/simulator">AI Event Simulator</a> helps you test seating, colours, canopy, decor and budget, then share the plan with family and vendors. It turns long voice notes into one picture everyone can discuss.</p>
<h2>Event week</h2><p>Confirm load-in, power, rain plan, MC run sheet and payment balances before guests arrive. Ask for setup photos before doors open. Tell us your date and venue, then ask what else we can arrange.</p>''',faqs=[('Can I book Accra wedding lighting from abroad?','Yes. Choose a package, confirm date and venue, pay the 50 percent deposit and keep the balance for event day.'),('How much should diaspora couples budget for lighting?','ShowMe wedding and party packages range from GH₵2,000 to GH₵8,000 depending on size and look.'),('What tool helps family agree on layout?','Use the AI Event Simulator to share seating, colours and budget before event week.')],related=[('Wedding budget calculator','/wedding-budget-calculator-ghana'),('Wedding planning checklist','/wedding-planning-checklist-ghana'),('Traditional marriage rentals','/traditional-marriage-rentals-accra-guide'),('Lighting packages','/packages')]),
]
for a in articles: article(**a)

cards=[
('Lighting','How many lights do you need?','Counts by venue and guests.','/how-many-lights-for-your-event-accra'),
('Lighting','Cost of renting event lights','Real Accra prices and examples.','/cost-of-renting-event-lights-accra'),
('Lighting','PAR lights vs moving heads','Choose wash, beams or both.','/par-lights-vs-moving-heads'),
('Lighting','How lighting transforms decoration','Same decor, new room.','/how-lighting-transforms-decoration'),
('Weddings','Wedding decoration ideas','Colour stories that glow.','/wedding-decoration-ideas-accra'),
('Weddings','Traditional marriage rentals','Family seating, colour and light.','/traditional-marriage-rentals-accra-guide'),
('Weddings','Planning a wedding from abroad','Diaspora guide for Ghana weddings.','/planning-wedding-ghana-from-abroad'),
('Weddings','Wedding budget calculator','Estimate the full cost in cedis.','/wedding-budget-calculator-ghana'),
('Funerals','Funeral rentals in Accra','Chairs, canopy, sound and light.','/funeral-rentals-accra-guide'),
('Funerals','Funeral lighting in Ghana','Calm light for family and portraits.','/funeral-lighting-ghana'),
('Funerals','Funeral decoration','Respectful draping and display.','/funeral-decoration-ghana'),
('Church','Crusade and convention production','Stage, sound, screen and light.','/church-crusade-convention-production-ghana'),
('Church','Church program lighting','Faces first for congregation and stream.','/church-program-lighting-accra'),
('Church','Worship night lighting','Auditorium and open-ground planning.','/worship-night-lighting-ghana'),
('Corporate','Corporate event lighting','Brand colour and clean podium light.','/corporate-event-lighting-accra'),
('Corporate','Product launch lighting','Reveal, screen and photo moments.','/product-launch-lighting-accra'),
('Corporate','Concert production cost','Stage, sound and lighting budget.','/concert-production-cost-ghana'),
('Planning','Chairs and canopy by guest count','50 to 500 guest planning table.','/chairs-canopy-packages-guest-count-accra'),
('Planning','Event planning in Ghana','Calculators, checklists and guides.','/event-planning-ghana'),
('Planning','Backdrop ideas','Photo walls that work.','/backdrop-ideas-events-accra'),
('Planning','Birthday decoration ideas','Kids to milestone birthdays.','/birthday-decoration-ideas-ghana'),
('Vendors','Accra Event Vendors Circle','Free tools and vendor community.','/vendors'),
('Vendors','Free vendor resources','Quotes, invoices and checklists.','/vendor-resources'),
('Vendors','Vendor directory','Find event vendors in Accra.','/vendor-directory'),
]
cats=['All','Lighting','Weddings','Funerals','Church','Corporate','Planning','Vendors']
buttons=''.join(f'<button type="button" class="blog-filter" data-filter="{c}" aria-pressed="{"true" if c=="All" else "false"}">{c}</button>' for c in cats)
card_html=''.join(f'<article class="blog-card" data-cat="{c}"><p class="blog-cat">{c}</p><h3><a href="{u}">{esc(t)}</a></h3><p>{esc(d)}</p><a class="text-link" href="{u}">Read guide</a></article>' for c,t,d,u in cards)
style='''<style>.blog-filters{display:flex;flex-wrap:wrap;gap:8px;margin:28px 0}.blog-filter{min-height:44px;padding:10px 16px;background:transparent;color:var(--ivory);border:1px solid var(--line-2);font:600 .95rem var(--body);cursor:pointer}.blog-filter[aria-pressed="true"]{background:var(--magenta);border-color:var(--magenta);color:#fff}.blog-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1px;background:var(--line);border:1px solid var(--line);margin:24px 0 48px}.blog-card{background:var(--stage);padding:24px;min-height:210px}.blog-card[hidden]{display:none}.blog-cat{font:700 .75rem var(--body);letter-spacing:.16em;text-transform:uppercase;color:var(--magenta-hi)}.blog-card h3{margin:12px 0}.blog-card p{color:var(--ivory-2)}@media(max-width:900px){.blog-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:560px){.blog-grid{grid-template-columns:1fr}.blog-card{min-height:0}}</style>'''
script='''<script>document.querySelectorAll(".blog-filter").forEach(function(b){b.addEventListener("click",function(){document.querySelectorAll(".blog-filter").forEach(function(x){x.setAttribute("aria-pressed","false")});b.setAttribute("aria-pressed","true");var f=b.dataset.filter;document.querySelectorAll(".blog-card").forEach(function(c){c.hidden=f!=="All"&&c.dataset.cat!==f})})});</script>'''
hub_main=f'''<main id="main" class="page"><div class="wrap">{style}
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">Blog</span></nav>
<p class="eyebrow">ShowMe Blog</p><h1>Light rental guides for Accra events</h1><p class="page-intro">Light rental in Accra first. Practical guides for weddings, funerals, church programs, corporate events, planning and vendors.</p>
<p><a class="btn btn-wa" href="/simulator">AI Event Simulator</a> <a class="btn btn-ghost" href="/packages">Lighting packages</a> <a class="btn btn-ghost" href="/vendors">Vendor Circle</a></p>
<div class="blog-filters" aria-label="Blog categories">{buttons}</div>
<section aria-label="Blog articles"><div class="blog-grid">{card_html}</div></section>
{CTA}
</div>{script}'''
finish('blog','ShowMe Blog | Light Rental and Event Guides in Accra','Light rental in Accra guides for weddings, funerals, church, corporate, planning and vendors, plus AI Event Simulator and packages.','Blog',[('What does the ShowMe blog cover?','Light rental in Accra, weddings, funerals, church programs, corporate events, planning and vendor resources.'),('Where can I plan my event layout and budget?','Use the AI Event Simulator, then send your date and venue to ShowMe.')],hub_main,hub=True)

# sitemap, llms, feed
sm=(ROOT/'sitemap.xml').read_text()
for slug in ['blog']+[a['slug'] for a in articles]:
    url=f'{BASE}/{slug}'
    if url in sm:
        sm=re.sub(rf'(<url><loc>{re.escape(url)}</loc><lastmod>).*?(</lastmod></url>)',rf'\g<1>{DATE}\g<2>',sm)
    else:
        sm=sm.replace('</urlset>',f'  <url><loc>{url}</loc><lastmod>{DATE}</lastmod></url>\n</urlset>')
(ROOT/'sitemap.xml').write_text(sm)
ll=(ROOT/'llms.txt').read_text()
add='\n'.join([f"- Blog: Light rental and event guides in Accra: {BASE}/blog"]+[f"- Blog article: {a['title']}: {BASE}/{a['slug']}" for a in articles])
if 'funeral-rentals-accra-guide' not in ll:
    ll=ll.replace('- Guides: https://rentals.showmeworld.app/blog','- Guides: https://rentals.showmeworld.app/blog\n'+add)
(ROOT/'llms.txt').write_text(ll)
feed=(ROOT/'feed.xml').read_text()
items=''
for a in articles:
    if a['slug'] not in feed:
        items+=f"<item><title>{esc(a['title'])}</title><link>{BASE}/{a['slug']}</link><guid>{BASE}/{a['slug']}</guid><description>{esc(a['intro'])}</description><pubDate>Tue, 29 Dec 2026 20:00:00 GMT</pubDate></item>"
if items: feed=feed.replace('</channel></rss>',items+'</channel></rss>')
(ROOT/'feed.xml').write_text(feed)
print('built blog +',len(articles),'articles')
