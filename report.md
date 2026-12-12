# Build report · ShowMe Event Light Rentals static site

Built 2026-12-11. Local only: nothing was pushed or deployed. Files: `index.html`, `style.css`, `app.js`, `404.html`, `assets/img/` (derived WebP images). Also `tools/make_images.py` (rebuilds the images), `tools/qa.mjs` (Playwright QA), `QA.md` and `shots/`.

## 1. Research step and the approach I chose

**Modern Web Guidance** (CLI `--skill-version 2026_11_09-5bcc021b`). I searched "hero landing page" and "web performance images", then retrieved `optimize-image-priority` and `html`.

- **Hero as a real `<img>`, not a CSS background.** The guidance says to identify the LCP image and give it `fetchpriority="high"`. Use it on at most one or two images, never together with `loading="lazy"`. It also says to use `srcset` for sizes and `<picture>` for art direction. So the hero is `<picture>`: a portrait crop (500/800w) for phones up to 640px, and 1024/1600/1920w landscape above that. It has exact `width`/`height` and `fetchpriority="high"`, and it is the only high-priority image.
- **Below-the-fold images** use only `loading="lazy"`. The guidance is explicit: no `fetchpriority="low"` on them. All have exact dimensions, so there is no layout shift. The photo images (hero, close-up, stage) have WebP `srcset` variants. Total derived image weight is 900 KB across 24 files. The hero is 34 to 125 KB depending on viewport.
- **Native platform first.** Semantic landmarks, one `h1`, a skip link, and native `<details name="faq">` for the FAQ, which makes it an exclusive accordion with no JS. `scroll-padding-top` handles the sticky header. No framework, no build step. HTML + CSS + JS total about 43 KB.

**motionsite skill.** I read SKILL.md, design-recipes.md, performance-accessibility.md, the template and the audit, and followed its motion system with the brief's adaptations:
- **Poster-first paint.** The still photo is the first paint. The headline is not held back waiting on anything.
- **Animated headline.** Words rise inside line masks, 700ms, 80ms stagger, `cubic-bezier(.2,.7,.2,1)`. Then the lead and CTA fade up. The photo settles from scale 1.06 once, and the whole sequence is under 1.6s. This is transform only, with no parallax.
- **Reactive buttons.** They lift 2px on hover, press to scale .97, and the WhatsApp icon tilts. Focus rings are visible.
- **Scroll reveals** use IntersectionObserver, not scroll listeners. Translate 24px plus opacity, 80ms stagger. Only `transform` and `opacity` animate anywhere.
- **Content shows without JS.** Hidden states are scoped under `.js`, which an inline head script sets before first paint, so nothing flashes.
- **Reduced motion and data saver.** `prefers-reduced-motion` turns off every animation and transition and shows everything. `navigator.connection.saveData` adds a `.calm` class that does the same.
- **Brief adaptations:** no video and no gradient fallback (the beige ground is the ground). There are no glass cards: every surface is solid white `#FFFDF7`. I also dropped the template's gradient button sweep, because the brief bans gradients.
- **Audit:** `check_motion.py` gives **0 FAIL, 0 WARN**.

## 2. What was built (section order follows brief.md)
1. **Sticky header** on beige: wordmark, section nav (desktop), magenta "Book on WhatsApp" button. On phones the button shrinks to a 44px icon.
2. **Hero:** full-width event photo in a rounded frame on the beige. Anton headline "SHOWME / EVENT LIGHT RENTALS" in white over the dark upper part of the photo, with a flat .38 tint. Below it, a one-line offer, the WhatsApp CTA, and an "or call 055 737 7486" link. The photo is labelled "Illustrative scene".
3. **Trust strip** (white): Delivery · Setup · Onsite technician · La, Accra.
4. **The Gear:** all 10 items as white poster-style tiles with a thin magenta top border. The images are cropped from the business's own poster. Each tile has its quantity or spec, name, and one plain line. The 3-sided LED screen gets a wide tile. Under the grid are an AI close-up photo (captioned illustrative) and a **poster share card** with a download link. Then a section CTA.
5. **The Full Rig:** big AI stage photo (captioned "Illustrative scene, not one of our events."). Next to it, a list of how each piece is used in a full setup, and the real gear photos from the partner flyer (with its text banners cropped off). Then a section CTA.
6. **Events we light:** the 5 event types as numbered white cards, plus a line naming Osu, East Legon and Tema.
7. **How booking works:** 3 steps (WhatsApp us → we confirm date and gear → we deliver, set up and run the lights), then a CTA.
8. **FAQ:** 5 native details: areas served, what's included, how far ahead to book, power/generator, deposit.
9. **Final CTA band** (white card): headline, WhatsApp button, both call numbers.
10. **Footer:** brand, La, Accra, Ghana, both numbers as `tel:` links, WhatsApp link.
11. **Floating WhatsApp button** on mobile. It hides while the hero or final CTA is on screen so two big WhatsApp buttons never compete.
12. **404.html:** same tokens, a WhatsApp button and a link home.

Copy rules applied: no prices, packages, reviews, ratings, years, counts or statistics. No em dashes and no banned phrases (grep-verified). Every claim traces to brief.md facts. Deposit and booking lead time are answered honestly ("agreed on WhatsApp", "as soon as you have a date") rather than invented.

## 3. Image log: REAL vs AI

| File used | Source | REAL / AI | Where | Caption / alt honesty |
|---|---|---|---|---|
| `img/gear-{par,beam,fog,smoke,cob,mirror,tstand,strobe,dmx,cables,screen}.webp` | Crops of `assets/gear-*.png` (ChatGPT-generated product shots, Dec 12 2026) | **AI**: generated product illustrations, not photos of the owned units | Gear cards | Alt text describes the pictured product only; cards never claim the photo is our unit |
| `img/poster-560.webp` + `poster.webp` (download) | `assets/poster.webp` | **REAL**: business poster | Gear share card | "The ShowMe Event Light Rentals poster…" |
| `img/flyer-gear-1032.webp` | Crop of `assets/partner-flyer-original.jpg` (text banners removed) | **REAL**: photos of the actual gear | Full Rig | "Some of our own units, from our flyer." |
| `img/hero-hall-lights-*.webp`, `hero-hall-lights-portrait-*.webp` | `assets/gen-hero-hall-lights.webp` | **AI** (owner-approved) | Hero | On-image label "Illustrative scene". Alt describes the scene and claims no event |
| `img/stage-beams-*.webp` | `assets/gen-stage-beams.webp` | **AI** (owner-approved) | Full Rig | "Illustrative scene, not one of our events." |
| `img/gear-closeup-*.webp` | `assets/gen-gear-closeup.webp` | **AI** (owner-approved) | Gear section | "Illustrative photo of PAR cans and a moving head on a stand." |

`assets/poster.jpg` is in the folder but not used. No stock, hotlinked or invented imagery.

**Update, 2026-12-11 (later): hero photo swapped at the owner's direction** ("More lights, only seeing 2 spot lights"). The hero now uses `assets/gen-hero-hall-lights.webp` (**AI**, owner-approved): a wedding reception under a full truss of PAR lights in magenta and amber wash, four moving head beams crossing at a mirror ball, an LED screen behind the crowd. Responsive variants were regenerated from it with the same stems pattern (`img/hero-hall-lights-*`, `img/hero-hall-lights-portrait-*`, 32 to 123 KB), the hero alt text rewritten to describe the new scene, and the caption stays "Illustrative scene". `assets/og-card.jpg` (the 1200×630 link-preview card) was rebuilt from the new photo with the same composition (beige frame, dark lower band, magenta bar, Anton headline). `assets/gen-hero-hall.webp` remains in the repo, unused by the hero. Re-verified after the swap: motionsite audit 0 FAIL / 0 WARN, Playwright desktop + mobile overflowX 0, no console errors, hero headline still reads cleanly over the new photo.

Note for Joshua: the poster's product images look like catalogue-style renders. I logged them as REAL because the poster is the business's own published asset, but the captions never claim "photo of our unit". The flyer crop is the one image described as photos of their own units, per brief.md.

## 4. CRAFT gate checklist

| Gate | Item | Status |
|---|---|---|
| 1 | Beige `#E8DCC8` plain ground, no patterns, glows, textures | PASS |
| 1 | White `#FFFDF7` panels, cards, tiles, CTA surfaces | PASS |
| 1 | Ink text on beige and white; white text only over photos | PASS: white only in the hero over the darkened photo, and on magenta buttons |
| 1 | Magenta only for eyebrows (`#A3126E`), one headline word, button fill, thin card top borders; no gold or other accent | PASS. One magenta word in one headline ("own"), plus "dark" on the 404 |
| 1 | motionsite motion system + audit passing | PASS: 0 FAIL, 0 WARN |
| 1 | Anton display / Inter body, clamp() headlines, body 17px | PASS |
| 1 | Section rhythm in brief order | PASS |
| 1 | Real assets first; AI images logged and never captioned as own gear or events | PASS |
| 2 | 4/8pt spacing tokens, one primary action per section | PASS |
| 2 | Transform/opacity only; reduced motion + data saver; no parallax or carousel | PASS |
| 2 | Native HTML (details, landmarks), no framework or build | PASS |
| 2 | Sticky header with WhatsApp; floating mobile WhatsApp; tap targets ≥ 44px; `html{overflow-x:clip}` | PASS: measured, 0 targets under 44px |
| 2 | Small files, WebP, only Google Fonts external | PASS |
| 3 | No gradients, glass, glow, sparkle icons, emoji | PASS |
| 3 | No banned phrases, lorem, placeholders, fake testimonials or stats | PASS (grep-verified) |
| 3 | No em dashes in customer copy | PASS |
| 3 | No prices anywhere | PASS |
| 4 | Motion audit + reduced-motion check | PASS |
| 4 | Playwright shots 1440×900 + 390×844, full + hero, overflowX 0, no console errors | PASS: see QA.md (fonts were routed from a curl cache in QA because of the VM proxy) |
| 4 | Shots viewed, fixed and re-shot | PASS: 7 fixes, listed in QA.md |

## 5. Open items / one thing to look at
- **Deploy-time 404:** `python3 -m http.server` does not serve `404.html` for missing paths. The host must be configured to use it, which Cloudflare Pages and Netlify do automatically.
- **Font loading:** fonts come from Google Fonts per the brief, with preconnect and `display=swap`. Self-hosting the two families (about 300 KB, already cached in `tools/fontcache/`) would remove the only third-party request, if Joshua ever wants that.
- **Look at:** the hero on a real phone. The portrait crop is centred on the mirror ball and beams. Check that the white headline still reads well in bright sun.

## Update, Dec 11 2026: Partnerships + contact system
- **Lead form (Google Forms):** "ShowMe Event Light Rentals — Contact & Partnerships" created and published, accepting responses. Fields: Full name (required), Phone or WhatsApp number (required), Enquiry type (required: Event booking / Partnership · event organizer / Partnership · vendor / Other), Event date, Event location or area, Message paragraph. Responder URL: https://docs.google.com/forms/d/e/1FAIpQLSc0SW03cn3qzZh69-jJdxGV44RJHNKvqqFB7YTSfezpNmhNgQ/viewform. Every submission lands in the form's Responses (linkable to Google Sheets from the Forms UI).
- **index.html:** Partners section after Events: six white cards (organizers, planners, decorators, DJs, venues, other vendors), mutual-referral copy, magenta partner WhatsApp button (prefilled message) and a plain contact-form button. Nav gains Partners and Contact.
- **contact.html (new):** Contact Us head, Book lights card (standard WhatsApp booking link + both call numbers as tel: links), Partner with us card (partner WhatsApp link + form note), the Google Form embedded in a white panel with a new-tab fallback link. Same header, footer, favicon set and motion system.
- **sitemap.xml:** added https://rentals.showmeworld.app/contact.html.
- No prices, no banned phrases, no em dashes. Motionsite audit 0 FAIL. QA detail in QA.md.

## Update, Dec 12 2026: gear cards rebuilt with ChatGPT product shots, Smoke Machine card added, unit counts removed
At the owner's direction ("the designs on each card of the equipments are screaming ai", the strobe must match his real fixture, no owned-unit counts on the site, include smoke machines):
- **New card images.** All gear cards now use ChatGPT-generated product shots generated in the owner's ChatGPT account: clean catalogue-style product images on warm light-grey backgrounds. Masters: `assets/gear-{par,beam,fog,smoke,cob,mirror,tstand,strobe,dmx,cables,screen}.png`; card crops (765×340, screen 1494×576) are generated into `assets/img/gear-*.webp` by the extended `tools/make_images.py` (the old poster-crop tile step was replaced). These are generated product illustrations, logged honestly as AI in the table above; they are not captioned as photos of the owned units. The strobe shot is a panel with a bright strip across the middle, matching the owner's reference photo of his fixture (the reference upload is kept outside `assets/` as `ref-strobe.jpg` at the project root, not hosted).
- **T stand image** is the owner's regenerated version: a heavy-duty truss lighting stand with strobe panels, PAR lights and moving heads mounted on the bar, crank winch and wheeled tripod base.
- **Smoke Machine card added** next to the Fog Machine card (label "Atmosphere"): "Thick smoke for entrances and the dance floor. It gives the beams something to hang on." The grid is now 11 cards (10 standard + the wide LED screen card) and stays balanced at 3/3/3/1 + wide on desktop, single column on mobile. The JSON-LD offer catalog gained "Smoke machine" in the same position.
- **Owned-unit counts removed everywhere customer-facing** (index.html copy + JSON-LD): card labels "8 units" / "2 units" / "1 unit" replaced with spec labels (18-LED RGB, Moving head, Haze, Barn doors); the PAR card line no longer repeats "18-LED" as a count lead-in; gear heading "Ten pieces of kit" became "Every piece of kit"; the Full Rig lead and list no longer say "all ten pieces", "the 8 LED PARs" or "the two Beam 295 heads"; the flyer photo alt and caption no longer count the pictured units; the poster share-card alt no longer says "all ten pieces of gear"; JSON-LD names dropped "(8 units)" and "(2 units)". Model and spec names kept, as they are not fleet counts: Beam 295, Sunny 512, 50cm mirror ball, 960-LED strobe, 3-sided screen.
- **Gates:** grep GH₵/GHS zero, banned phrases zero, em dashes zero, motionsite audit 0 FAIL / 0 WARN. Playwright (local serve): desktop 1440×900 and mobile 390×844, all 11 card images load, overflowX 0, no console errors, WhatsApp links intact. Gear section screenshots viewed at both sizes.
