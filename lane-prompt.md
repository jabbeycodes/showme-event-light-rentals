# Lane Brief — ShowMe Event Light Rentals static website

## Your role
You are a **senior frontend engineer and UI/UX specialist** with deep experience in premium, photographic marketing sites for event-production and AV rental companies. You build fast, hand-crafted static sites with modern platform features, restrained motion, and copy that sounds like a real operator wrote it. You hate AI-slop design and generic SaaS landing pages.

## Step 0 — Research first (mandatory, do this before writing any code)
Use the modern-web-guidance skill CLI to check current best practice for this build:
- `npx -y modern-web-guidance@latest search "hero landing page" --skill-version 2026_11_09-5bcc021b`
- `npx -y modern-web-guidance@latest search "web performance images" --skill-version 2026_11_09-5bcc021b`
- Retrieve the most relevant guide(s) from the search results with the CLI's `retrieve` command.
In `report.md`, state the approach you chose for the hero/landing structure and image performance, and why, citing what the guidance said.

## The binding spec
Read `brief.md` in this folder completely before building. It is the binding spec: facts, palette, typography, section order, QA gates. Where this lane prompt and brief.md disagree, brief.md wins. Key non-negotiables from it:

- **Facts only.** Business: ShowMe Event Light Rentals, La, Accra, Ghana. Event types: Weddings, Parties, Concerts, Church Programs, Corporate Events. Services: delivery, professional setup, onsite technician. Call numbers: 0557377486 / 0246004964. Gear list exactly as in brief.md. Invent NOTHING: no prices, no packages with prices, no reviews, ratings, testimonials, years in business, event counts, or fake statistics.
- **NO PRICES anywhere.** No "GH₵", no "GHS", no price figures, no "from ₵X". The business quotes per event on WhatsApp.
- **Booking CTA:** every booking call-to-action links to `https://wa.me/233542087876?s=p` — sticky header button, hero CTA, section CTAs, final CTA band, footer, and a floating WhatsApp button on mobile.
- **Theme (owner's final call, Dec 11 2026 — beige + white + magenta, anti-slop):** warm beige Paper `#E8DCC8` background page-wide, PLAIN — no CSS patterns, no ray fans, no glows, no texture tricks; the chat colour samples were colour studies only, do NOT copy their design. Secondary colour is white `#FFFDF7` for panels, cards, gear tiles and CTA surfaces. Text is Ink `#241E18` on beige and on white; white text ONLY over deep/photographic areas, never on open beige. ONE energy colour: deep magenta `#B8147A`, used sparingly (eyebrow labels in `#A3126E`, at most one headline word, the primary WhatsApp button fill, thin top borders on white cards) and nowhere else. NO gold, no other accent colour. Full spec in brief.md Gate 1, which wins on any disagreement.
- **Motion design MUST use the `motionsite` skill** at `~/workspace/custom-skills/motionsite/`: read its SKILL.md + references before building, follow its motion system (animated headline/word reveals, reactive buttons, scroll reveals, transform/opacity only, poster-first paint, reduced-motion and data-saver respect), and run its audit `python3 ~/workspace/custom-skills/motionsite/scripts/check_motion.py` on the finished site and fix every FAIL. No video footage exists: no video hero, no hotlinked or stock footage, and do NOT use the template's CSS gradient fallback (banned); hero motion is typography + reveals over the real still photos. The skill's glass-effect cards do NOT carry over: surfaces are solid white.
- **Type:** Anton for display, Inter for body (Google Fonts is the only allowed external request). Headline scale with clamp(), body 16–18px.
- **No em dashes in customer-facing copy.** Use commas, full stops, or middots.
- **Banned AI-slop phrases (hard ban, verbatim from brief.md):** "Elevate your event", "Unforgettable experiences", "Take your event to the next level", "State-of-the-art", "Cutting-edge", "Seamless", "Look no further", "In today's world". Also banned: purple/blue gradient meshes, glassmorphism cards, sparkle/wand icons, emoji in UI, lorem ipsum, placeholder text, fake testimonials, star ratings.
- **Copy voice:** plain, specific, human, like a real Accra rental operator. Short sentences, concrete gear names, concrete places (La, Osu, East Legon, Spintex, Cantonments, Tema). Every sentence true from the facts in brief.md.
- **Assets:** use `assets/poster.webp` (the real business poster) and `assets/partner-flyer-original.jpg` (real photo of the actual gear) first, plus the three owner-approved generated scene photos `assets/gen-hero-hall.webp`, `assets/gen-stage-beams.webp`, `assets/gen-gear-closeup.webp` (AI, listed in brief.md). Never caption generated scenes as the business's own gear or past events. Log every image REAL or AI in report.md.

## Build
- Plain static site in this folder: `index.html` + `style.css` + `app.js` + `404.html`. No framework, no build step, no npm dependencies for the site itself.
- Single page with anchored sections in the order brief.md specifies: Hero → trust strip → The Gear (10 items) → The Full Rig → Events we light → How booking works (3 steps) → FAQ (native `<details>` is fine) → final CTA band → footer with both call numbers + WhatsApp.
- Semantic HTML5, 4/8pt spacing scale, one primary action per section (the WhatsApp button), tap targets ≥ 44px, `html{overflow-x:clip}`, sticky header, subtle reveal-on-scroll that respects `prefers-reduced-motion`, no parallax, no auto-playing carousels.
- Inline SVG favicon. WebP images. Fast.

## QA (mandatory, Gate 4 of brief.md)
- Serve the folder locally (e.g. `python3 -m http.server`) and screenshot with Playwright at desktop 1440×900 and mobile 390×844, full page and hero viewport. Save final shots in `shots/`.
- overflowX must be 0 at both sizes; no console errors.
- Actually VIEW every screenshot and check hierarchy, contrast, image quality, tap targets, and that the WhatsApp buttons are obvious. Fix and re-shoot until clean.
- Write `QA.md`: page × size × overflow × console × verdict for each shot.
- Write `report.md`: research approach chosen + why, what was built, which images are REAL vs AI, CRAFT gate checklist status.

## Working rules
- Work ONLY inside this folder (`~/workspace/showme-event-light-rentals-site/`).
- FOREGROUND-ONLY: do all work yourself in the foreground. Do not spawn background agents, subagents, or background tasks.
- Do NOT push to GitHub, do NOT deploy anywhere. Build and QA locally only.
- If you run heavy commands (Playwright install, test suites), run them through `~/workspace/claude-code-jobs/scripts/build-lock.sh <cmd>` so builds serialize instead of colliding.
