# ShowMe Event Light Rentals — Website Brief (CRAFT Gates 1–3)

## The business (facts — use ONLY these, invent nothing)
- Name: **ShowMe Event Light Rentals**
- Based in **La, Accra, Ghana**; serves events across Greater Accra
- Event types: Weddings • Parties • Concerts • Church Programs • Corporate Events
- Services included: **Delivery, professional setup, onsite technician** for the event
- Booking: WhatsApp only — every booking CTA on the site links to **https://wa.me/233542087876?s=p**
- Call numbers (from the business poster): **0557377486 / 0246004964**
- Gear (all real, owned): 8× LED PAR lights (18-LED, RGB colour wash), 2× Beam 295 moving heads, fog machine, COB spotlight with barn doors, 50cm mirror ball, heavy-duty T stands (rented fully loaded with lights mounted), 960-LED strobe light, Sunny 512 DMX controller, full cable package (PowerCon, XLR, DMX), three-sided LED screen / video wall
- Full rig = all of the above together for one event
- **PRICES ARE PUBLISHED (owner's reversal, Dec 13 2026; the earlier no-prices rule is dead).** Prices live on the poster, the rate card and the website (rates.html + the homepage rates section). The ONLY source for prices is the official rate card (Dec 12 2026, plus effects priced Dec 13 2026: fog GH₵150, smoke GH₵150, COB GH₵100, strobe GH₵100). Never invent a price, a package price, reviews, ratings, testimonials, years in business, or event counts. No fake statistics. The LED screen has NO set price (priced by size, quoted on WhatsApp) until the owner sets one. **Never show quantities of owned units anywhere** (owner, Dec 13 2026): no fleet counts on the site, the poster, or the rate card.

## Assets in this folder
- `assets/poster.webp` — the business's real poster (10 gear tiles, event hall hero). Use it on the site (e.g. gear section or a "share / download" spot). Do NOT sample its colours for the theme: the site theme is the beige/white/ink system in Gate 1, the poster is an image asset only.
- `assets/partner-flyer-original.jpg` — the partner's original flyer photo (real photo of the actual gear). Usable as a real-photo asset.
- `assets/gen-hero-hall.webp` — **AI-generated** (owner approved generated images Dec 11 2026): wedding hall with magenta uplighting, beams, mirror ball. Hero candidate; its dark upper area can carry white headline text.
- `assets/gen-stage-beams.webp` — **AI-generated**: concert stage, full truss rig, magenta wash, LED video wall, crowd silhouettes. Full Rig / concerts section.
- `assets/gen-gear-closeup.webp` — **AI-generated**: PAR cans and a moving head on a T stand, close up. Gear section.
- The three generated images are scene photography, not pictures of the actual owned units: never caption them as the business's own gear or past events. Log them as AI in the build report.

## Gate 1 — Taste references
Reference the look of premium editorial sites on warm paper: big confident type, gallery-clean white panels on a warm beige ground, photography carrying all the colour. Think high-end print brochure meets modern web, NOT dark stage aesthetic, NOT wedding-planner pastel, NOT generic SaaS landing pages.
- **THEME (owner's final call, Dec 11 2026 — beige + white + magenta):**
  - Background: warm beige Paper `#E8DCC8` (the owner's signature background) across the whole page. Clean and plain: **no CSS patterns, no ray fans, no glows, no texture tricks.** The colour samples shown in chat were colour studies only, they are NOT the site's design and must not be copied.
  - **AMENDMENT (owner, Dec 12 2026):** a tone-on-tone sun-ray fan IS now part of the theme, implemented as a fixed `body::before` layer (NOT background-attachment: fixed, which mobile browsers render badly): `repeating-conic-gradient(from -90deg at 50% -22%, rgba(166,134,88,.30) 0deg 5.5deg, transparent 5.5deg 11deg)`; on screens ≤700px it runs wider and stronger (origin 50% -10%, .38 alpha, 7deg/14deg bands). The owner picked the stronger setting from previews and ordered it live. Do not remove it as "pattern slop". Glows and all other patterns remain banned.
  - Secondary colour: **white `#FFFDF7`** — panels, cards, gear tiles, strips and CTA surfaces sit as clean solid white shapes on the beige.
  - Text: Ink `#241E18` on beige and on white. **White text is allowed ONLY over deep or photographic areas** (full-bleed event photos, dark image bands, the poster itself), where contrast is real. Never white text on open beige.
  - **One energy colour: deep magenta `#B8147A`** (the PAR colour-wash pink-purple), used SPARINGLY: eyebrow labels (text shade `#A3126E`), at most one word in a headline, the primary WhatsApp booking button fill, and thin top borders on white cards. Nothing else gets magenta. No other accent colour, and no gold.
- **Motion design: the `motionsite` skill is mandatory** (installed at `~/workspace/custom-skills/motionsite/`). Read its SKILL.md, `references/design-recipes.md` and `references/performance-accessibility.md` before building, and follow its motion system: animated headline/word reveals, buttons that react, sections that reveal on scroll, animate only `transform` and `opacity`, poster-first paint, and full `prefers-reduced-motion` and data-saver respect. Its audit script `scripts/check_motion.py` must run against the finished site and pass. Adaptations for this business: (1) NO video footage exists, so no video hero and never hotlink or fake footage — the hero's motion comes from the skill's typography and reveal system over the real still photos; (2) the skill template's CSS gradient background fallback is banned here, the beige ground is the hero ground; (3) the skill's glass-effect cards do NOT carry over, our surfaces are solid white (anti-slop rule below wins).
- Typography: display **Anton**, body **Inter**. Headline scale with clamp(), body 16–18px.
- Section rhythm: Hero (full-bleed event photo, business name huge, one-line offer, WhatsApp CTA) → trust strip (Delivery • Setup • Onsite Technician • La, Accra) → The Gear (grid of the 10 items, poster-style tiles) → The Full Rig (one big section: what a full setup looks like at an event) → Events we light (5 event types) → How booking works (3 plain steps: WhatsApp us → we confirm date and gear → we deliver, set up and run the lights) → FAQ (4–5 real questions: areas served, what's included, how far ahead to book, generator/power note, deposit) → final CTA band → footer with both call numbers + WhatsApp.
- Photo treatment: real event-lighting photography (beams, haze, warm uplighting) set into white panels on the beige ground. White headline text may sit over a photo only where that part of the photo is deep and dark enough to keep it clearly readable. Use the provided real assets first. Generated imagery, if any, must look like real event photography, never illustration, never 3D render look. Log every image REAL or AI in the build report.

## Gate 2 — Design vocabulary (Emil Kowalski pack + Modern Web Guidance)
- Consistent 4/8pt spacing scale; nameable hierarchy; ONE primary action per section (the WhatsApp booking button).
- Motion: the **motionsite skill's** motion system (see Gate 1), not ad hoc animation. Animate only `transform` and `opacity`, respect `prefers-reduced-motion` and data saver, no parallax gimmicks, no auto-playing carousels.
- Native platform first: semantic HTML5, native `<details>` for FAQ if sensible, CSS scroll behaviour, no JS framework, no build step. Plain static HTML/CSS/JS files.
- Sticky header with the WhatsApp button; floating WhatsApp button on mobile; tap targets ≥ 44px; `html{overflow-x:clip}`.
- Fast: system of small files, WebP images, no external requests except Google Fonts.

## Gate 3 — Anti-AI-slop rules (hard)
- No purple/blue gradient meshes, no gradient backgrounds of any colour, no CSS pattern or texture backgrounds, no glow effects, no glassmorphism cards, no sparkle/wand icons, no emoji in UI. The beige ground stays plain; design quality comes from type, spacing, photography and motionsite motion, not decoration.
- No generic AI copy: banned phrases include "Elevate your event", "Unforgettable experiences", "Take your event to the next level", "State-of-the-art", "Cutting-edge", "Seamless", "Look no further", "In today's world". Write plain, specific, human copy like a real Accra rental operator wrote it: short sentences, concrete gear names, concrete places (La, Osu, East Legon, Spintex, Cantonments, Tema…), concrete facts.
- No lorem ipsum, no placeholder text, no fake testimonials, no star ratings, no "trusted by 500+ events" claims.
- No em dashes in customer-facing copy. Use commas, full stops, or middots.
- Every sentence must be about THIS business and be true from the facts above.

## Pages
Single-page site is fine and preferred (index.html) with anchored sections, plus a simple 404.html. Keep it one page, premium and fast.

## Gate 4 — QA (mandatory before reporting done)
- Run the motionsite audit: `python3 ~/workspace/custom-skills/motionsite/scripts/check_motion.py <this folder>` and fix every FAIL. Also check the site once with reduced motion on: no video, no animation, content fully readable.
- Serve locally (python http.server), screenshot with Playwright at desktop 1440×900 and mobile 390×844, full page and hero viewport.
- overflowX must be 0 at both sizes; no console errors (favicon 404 acceptable if a favicon is not trivially addable — prefer adding an inline SVG favicon).
- Actually VIEW every screenshot: check hierarchy, contrast, image quality, tap targets, that the WhatsApp buttons are obvious.
- Fix and re-shoot until clean. Save final shots in `shots/` and write `QA.md` with page × size × overflow × console × verdict.
- Write `report.md`: what was built, which images are REAL vs AI, CRAFT gate checklist status.

## No disclaimer statements (owner, Dec 18 2026)
- Never use illustrative / not one of our events / similar disclaimer statements anywhere on the website. Own the work: captions use confident owning copy (e.g. "Stage lighting in Accra by ShowMe", "Wedding lighting by ShowMe") or no note at all.
