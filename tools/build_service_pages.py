#!/usr/bin/env python3
"""Generate the top-10 service-city pages (SEO trick pack Dec 18, section 2).

Static output, no build step needed to serve the site: run once, commit the HTML.
Every page carries its own hand-written copy; only the chrome (header, footer,
included-with-every-booking note, CTA) is shared.
Prices: ONLY the per-item rates in seo-trick-pack-dec18.md. Transport and setup
are always "Quoted per event". No fleet counts anywhere.
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE = "https://rentals.showmeworld.app/"
WA = "https://wa.me/233542087876?s=p"

# ---- Price rows (pack section 1 only) ----
P = {
    "par": ("LED PAR light", "18-LED RGB colour wash", "GH₵50", True, 50),
    "beam": ("Moving head, Beam 295", "Sharp ring beams that sweep the room", "GH₵200", True, 200),
    "cob": ("COB spotlight", "Warm white, with barn doors", "GH₵100", True, 100),
    "mirror": ("Mirror ball, 50cm", None, "GH₵100", False, 100),
    "fog": ("Fog machine", "Low fog that makes beams visible", "GH₵150", False, 150),
    "smoke": ("Smoke machine", "Haze and smoke effects", "GH₵150", False, 150),
    "dmx": ("Sunny 512 DMX controller", "Run by our technician", "GH₵200", False, 200),
    "truss": ("Goal post truss", "Tower stands with overhead span", "GH₵1,000", False, 1000),
    "strobewall": ("Strobe wall", "Full strobe wall together", "GH₵1,000", False, 1000),
    "rig": ("The Rig", "Goal post truss, moving heads, PAR lights, controller and technician", "Quoted per event", False, None),
    "screen": ("LED screen", "Priced by size", "Quoted per event", False, None),
}

# ---- Images: REAL = owned-gear tiles used on the homepage; AI = generated scenes, captioned with owning copy, no disclaimers ----
IMG = {
    "hall-lights": dict(src="assets/img/hero-hall-lights-1024.webp",
        srcset="assets/img/hero-hall-lights-640.webp 640w, assets/img/hero-hall-lights-1024.webp 1024w, assets/img/hero-hall-lights-1600.webp 1600w",
        w=1600, h=1067, alt="Reception hall with beams crossing under a mirror ball, colour wash on the walls and a video wall behind the dance floor.",
        cap="Reception lighting with colour wash, beams and a mirror ball by ShowMe."),
    "hall": dict(src="assets/img/hero-hall-1024.webp",
        srcset="assets/img/hero-hall-640.webp 640w, assets/img/hero-hall-1024.webp 1024w, assets/img/hero-hall-1600.webp 1600w",
        w=1600, h=1067, alt="Wedding hall with magenta uplighting on the walls, beams overhead and a mirror ball.",
        cap="Wedding hall lighting in Accra by ShowMe."),
    "stage": dict(src="assets/img/stage-beams-1024.webp",
        srcset="assets/img/stage-beams-640.webp 640w, assets/img/stage-beams-1024.webp 1024w, assets/img/stage-beams-1600.webp 1600w",
        w=1600, h=1067, alt="Stage under a full truss rig with moving head beams, magenta wash and an LED video wall.",
        cap="Stage lighting under a truss rig in Accra."),
    "beam": dict(src="assets/img/gear-beam.webp", w=900, h=985,
        alt="Beam 295 moving head light with a large front lens.", cap="Beam 295 moving head."),
    "mirror": dict(src="assets/img/gear-mirror.webp", w=900, h=822,
        alt="Mirror ball hanging from its motor mount.", cap="The 50cm mirror ball."),
    "par": dict(src="assets/img/gear-par.webp", w=900, h=600,
        alt="Black LED PAR light with 18 lenses on a floor bracket.", cap="LED PAR light, 18-LED RGB."),
    "strobe": dict(src="assets/img/gear-strobe.webp", w=900, h=507,
        alt="LED strobe panel with a bright strip across the middle.", cap="960-LED strobe."),
    "cob": dict(src="assets/img/gear-cob.webp", w=900, h=600,
        alt="COB spotlight with its barn doors open around the lens.", cap="COB spotlight with barn doors."),
    "tstand": dict(src="assets/img/gear-tstand.webp", w=900, h=985,
        alt="Heavy-duty truss lighting stand with strobe panels, PAR lights and moving heads mounted on the bar.",
        cap="T stand, rented fully loaded with the lights mounted."),
}

NAMES = {
    "event-lighting-accra": "Event lighting rental in Accra",
    "wedding-lighting-rental-accra": "Wedding lighting rental in Accra",
    "church-lighting-accra": "Church lighting rental in Accra",
    "moving-head-rental-accra": "Moving head rental in Accra",
    "truss-rental-accra": "Truss rental in Accra",
    "wedding-lighting-east-legon": "Wedding lighting in East Legon",
    "event-lighting-tema": "Event lighting in Tema",
    "party-lighting-osu": "Party lighting in Osu",
    "corporate-event-lighting-cantonments": "Corporate event lighting in Cantonments",
    "event-lighting-spintex": "Event lighting on Spintex",
}
GUIDES = {
    "event-lighting-rental-accra": "Guide: event lighting rental in Accra, what to know before you book",
    "wedding-lighting-accra": "Guide: how to light your wedding reception properly",
    "church-program-lighting-accra": "Guide: church program lighting for Accra churches",
    "par-lights-vs-moving-heads": "Guide: PAR lights vs moving heads",
    "cost-of-renting-event-lights-accra": "Guide: how much it costs to rent event lights in Accra",
    "how-many-lights-for-your-event-accra": "Guide: how many lights your event needs",
    "power-backup-for-events-accra": "Guide: power backup for events in Accra",
    "led-screen-rental-cost-accra": "Guide: LED screen rental cost in Accra",
    "detty-december-event-checklist": "Guide: Detty December event checklist",
}

PAGES = [
# 1 ------------------------------------------------------------------
dict(slug="event-lighting-accra",
 title="Event Lighting Rental in Accra | ShowMe Event Light Rentals",
 desc="Event lights for rent in Accra with delivery, setup and a technician onsite. Published prices. Book on WhatsApp 054 208 7876.",
 h1="Event Lighting Rental Accra", eyebrow="Accra · Event lighting",
 service="Event lighting rental", area=("City", "Accra"),
 intro="Lights for rent anywhere in Accra, brought to your venue by our crew from La. We deliver, set up and run the lights with a technician onsite, and every item has a published price on this page.",
 img="hall-lights", prices=["par", "beam", "cob", "mirror", "fog", "smoke", "dmx", "truss", "strobewall", "rig", "screen"],
 body="""
<h2>One crew for every kind of event</h2>
<p>ShowMe is a light rental crew based in La. We bring LED PAR lights, Beam 295 moving heads, COB spotlights, the mirror ball, fog and smoke machines and the goal post truss to weddings, parties, church programs, concerts and corporate events across the city. You do not carry anything or wire anything. We arrive before your guests, place the lights where they work for your room, test every one, and stay to run them through the night.</p>
<h2>Where in Accra we work</h2>
<p>From La we cover the whole of Greater Accra: halls in Osu, gardens in East Legon, church auditoriums along Spintex Road, offices and residences in Cantonments and event centres in Tema. If your venue is further out, send us the location and we will confirm. Transport depends on the distance and on how much equipment comes with us, so it is quoted with your booking.</p>
<h2>What each light does</h2>
<ul>
<li><strong>LED PAR lights</strong> paint walls, drapes and the stage in any colour you pick.</li>
<li><strong>Beam 295 moving heads</strong> throw sharp beams that sweep the room for entrances and the dance floor.</li>
<li><strong>COB spotlight</strong> puts warm white light on a speaker, a couple or a pulpit, shaped by its barn doors.</li>
<li><strong>Mirror ball, fog and smoke</strong> add sparkle on the floor and haze so the beams show up.</li>
<li><strong>Goal post truss</strong> is the frame over the stage that lifts lights above the crowd.</li>
</ul>
<p>Not sure what to book? Tell us the venue, roughly how many guests, and what happens on the night. We will put together a gear list and a quote. A birthday in a compound and a convention on a church ground need very different setups, and we would rather suggest the right amount than the most.</p>""",
 prices_note="Per-event rates from our rate card. Transport and setup are quoted per event once we know your venue and your gear list.",
 faq=[("Is a technician included?", "Yes. Every booking comes with delivery, professional setup and a technician who stays onsite and runs the lights for the event."),
      ("How early should I book?", "As soon as your date is fixed. Saturdays and December dates go first, so a quick WhatsApp message early saves a scramble later."),
      ("Can you light an outdoor event?", "Yes. Lights go up on stands in gardens and open grounds. Ask your venue early about the generator and what it covers, because outdoor setups need steady power.")],
 related=["wedding-lighting-rental-accra", "church-lighting-accra", "party-lighting-osu", "truss-rental-accra"],
 guides=["event-lighting-rental-accra", "cost-of-renting-event-lights-accra"]),

# 2 ------------------------------------------------------------------
dict(slug="wedding-lighting-rental-accra",
 title="Wedding Lighting Rental in Accra, Ghana | ShowMe",
 desc="Wedding lights for rent in Accra. Colour wash, moving heads and mirror ball, delivered and set up. WhatsApp 054 208 7876.",
 h1="Wedding Lighting Rental Accra", eyebrow="Accra · Weddings",
 service="Wedding lighting rental", area=("City", "Accra"),
 intro="Colour wash in your wedding colours, moving heads for the entrance and a mirror ball for the first dance. We bring the lights to your hall, tent or garden anywhere in Accra and our technician runs them from the first guest to the last song.",
 img="hall", prices=["par", "beam", "mirror", "cob", "fog", "smoke", "dmx", "screen"],
 body="""
<h2>Light that matches your colours</h2>
<p>Our LED PAR lights are RGB, so the wash on the walls and drapes can follow your wedding colours instead of fighting them. Burgundy and gold, emerald, lilac, white on white: tell us the palette and we set the room to it before the couple arrives. Pick it with your decorator and send us a photo of the decor plan if you have one.</p>
<h2>The moments a wedding needs lit</h2>
<ul>
<li><strong>The entrance.</strong> Beam 295 moving heads sweep the room while the couple walks in, with a little fog so the beams show on camera.</li>
<li><strong>The high table.</strong> A COB spotlight keeps the couple in clean, warm light during speeches and the program.</li>
<li><strong>The first dance.</strong> The mirror ball turns over the floor while the rest of the room drops low.</li>
<li><strong>Party time.</strong> The moving heads come alive and the wash follows the music.</li>
</ul>
<h2>Traditional, white wedding or both</h2>
<p>Many Accra couples hold the engagement and the white wedding reception on different days or at different venues. Tell us both dates when you message. A daytime engagement under a canopy may only need a little colour, while the reception at night is where the beams and mirror ball earn their place. We quote each day for what it really needs, so you are not paying for beams at a daytime ceremony.</p>
<p>We work from La and cover wedding venues across Greater Accra. For garden receptions in East Legon there is a separate page with notes on outdoor setups.</p>""",
 prices_note="Per-event rates. A typical reception mixes PAR wash, a few moving heads, a spotlight and the mirror ball. Transport and setup are quoted per event with your booking.",
 faq=[("Can the lights match my wedding colours?", "Yes. The PAR lights mix any colour, so the wash is set to your palette before guests arrive."),
      ("Will someone run the lights during the program?", "Yes. Our technician stays for the whole reception and follows your program and your MC's cues, so the light changes when the program changes."),
      ("When should we book for a December wedding?", "As soon as the date is fixed. December Saturdays fill up first.")],
 related=["wedding-lighting-east-legon", "event-lighting-accra", "moving-head-rental-accra", "event-lighting-spintex"],
 guides=["wedding-lighting-accra", "how-many-lights-for-your-event-accra"]),

# 3 ------------------------------------------------------------------
dict(slug="church-lighting-accra",
 title="Church Lighting Rental in Accra | ShowMe Event Light Rentals",
 desc="Church stage lighting for rent in Accra for services, conventions and Watch Night. Technician onsite. WhatsApp 054 208 7876.",
 h1="Church Lighting Rental Accra", eyebrow="Accra · Church programs",
 service="Church lighting rental", area=("City", "Accra"),
 intro="Stage light for Sunday services, conventions, crusades and Watch Night, set up and run by an onsite technician. Faces lit clearly for the congregation and the camera, with colour and beams kept for the moments that call for them.",
 img="stage", prices=["par", "cob", "beam", "dmx", "fog", "truss", "rig", "screen"],
 body="""
<h2>Faces first</h2>
<p>In a church program the people on the platform matter most. The preacher, the choir and the worship team must be seen clearly from the back row and on the livestream. We start with that: COB spotlights with barn doors for the pulpit and the lead singer, and a steady PAR wash across the platform so nobody stands in shadow. Colour comes after, held with restraint during the word and opened up during praise.</p>
<h2>From a Sunday service to Watch Night</h2>
<p>A special Sunday or a thanksgiving service often needs only a stage wash and a spotlight. A convention, a crusade or a gospel concert is a different scale. For those we build the goal post truss over the stage and hang Beam 295 moving heads from it, with the Sunny 512 controller run live by our technician. The Rig, our full stage setup, is quoted per event because every auditorium and every program is different.</p>
<h2>Working with your church team</h2>
<p>We plan around your order of service. Send us the program and the timings and our technician will know when to bring the light down for prayer and up for the choir ministration. Load-in happens before your ushers and media team arrive, so cables are run safely and tested before the first song. If your church has its own sound crew, we work alongside them, and we keep our cables clear of theirs.</p>
<p>We are based in La and light churches across Greater Accra, including the auditoriums along Spintex Road and in Tema.</p>""",
 prices_note="Per-event rates. Conventions and Watch Night programs usually need the truss or The Rig, which is quoted per event. Transport and setup are quoted per event.",
 faq=[("Will the lights work for our livestream?", "That is why we light faces first. A clean spotlight and an even wash on the platform give the camera something to work with."),
      ("Can you handle a Watch Night service?", "Yes, book early. 31 December is one of the busiest nights of the year for event lighting in Accra."),
      ("Do you stay through a long program?", "Yes. The technician stays onsite and runs the lights until the program ends.")],
 related=["truss-rental-accra", "event-lighting-spintex", "event-lighting-tema", "event-lighting-accra"],
 guides=["church-program-lighting-accra", "power-backup-for-events-accra"]),

# 4 ------------------------------------------------------------------
dict(slug="moving-head-rental-accra",
 title="Beam 295 Moving Head Rental in Accra | GH₵200 an Event",
 desc="Beam 295 moving heads for rent in Accra at GH₵200 each per event, delivered, set up and run onsite. WhatsApp 054 208 7876.",
 h1="Moving Head Rental Accra", eyebrow="Accra · Moving heads",
 service="Beam 295 moving head rental", area=("City", "Accra"),
 intro="Beam 295 moving heads for rent at GH₵200 each per event. Sharp ring beams that sweep the room and make any stage look like a concert, delivered, set up and run by our technician.",
 img="beam", prices=["beam", "fog", "smoke", "dmx", "truss"],
 body="""
<h2>What a Beam 295 does</h2>
<p>A moving head is a light that moves on its own. The Beam 295 throws a tight, bright beam and can pan, tilt, change colour and break the beam into patterns, all on command from the controller. Point a few at the ceiling and swing them during an entrance and the room changes instantly. Cross them over the dance floor and you get the concert look people film on their phones.</p>
<h2>Get the most from your moving heads</h2>
<ul>
<li><strong>Add haze.</strong> Beams are only visible when there is something in the air. A fog or smoke machine turns a spot on the wall into a shaft of light across the room.</li>
<li><strong>Get them high.</strong> On T stands or hung from the goal post truss, the beams reach over the crowd instead of into faces.</li>
<li><strong>Have someone drive them.</strong> Our technician runs the heads live from the Sunny 512 DMX controller, timed to the entrance, the song and the MC, not left on a random loop.</li>
</ul>
<h2>Moving heads or PAR lights?</h2>
<p>PAR lights fill a room with colour and stay still. Moving heads make movement and drama. Most events in Accra use both: PARs for the wash, moving heads for the moments. If you are not sure how many you need, tell us the venue size and the program on WhatsApp and we will suggest a count that fits your budget. Every head is priced the same, GH₵200 per event, so the sum is easy to check.</p>
<p>Our crew brings the heads from La to venues across Greater Accra: Osu, East Legon, Cantonments, Spintex, Tema and beyond.</p>""",
 prices_note="Moving heads are priced each, per event. Haze and the controller are optional extras. Transport and setup are quoted per event.",
 faq=[("Do I need a fog machine with moving heads?", "You do not have to, but the beams look far stronger with haze in the air. Fog and smoke are GH₵150 each per event."),
      ("Who controls the moving heads?", "Our technician, live, from the DMX controller. The light follows your program."),
      ("Can I rent moving heads for a party at home?", "Yes. We set them up on stands in compounds, gardens and living rooms across Accra.")],
 related=["truss-rental-accra", "party-lighting-osu", "event-lighting-accra", "wedding-lighting-rental-accra"],
 guides=["par-lights-vs-moving-heads", "how-many-lights-for-your-event-accra"]),

# 5 ------------------------------------------------------------------
dict(slug="truss-rental-accra",
 title="Goal Post Truss Rental in Accra | GH₵1,000 an Event",
 desc="Goal post truss for rent in Accra, the frame over the stage that carries the lights. Built by our crew. WhatsApp 054 208 7876.",
 h1="Truss Rental Accra", eyebrow="Accra · Goal post truss",
 service="Goal post truss rental", area=("City", "Accra"),
 intro="Goal post truss for rent at GH₵1,000 per event. Two towers and an overhead span that carry the lights above your stage, built on site by our crew and lit with gear from the same booking.",
 img="stage", prices=["truss", "beam", "par", "strobewall", "dmx", "rig"],
 body="""
<h2>What goal post truss is</h2>
<p>Goal post truss is the metal frame you see over concert stages: a tower on each side and a beam across the top, shaped like a football goal. It lifts the lights up high so they shine down onto the stage and out over the crowd, instead of sitting on the floor where guests block them. It also gives the stage a frame, so even a plain hall or an open ground suddenly looks like a venue.</p>
<h2>When you need truss</h2>
<ul>
<li><strong>Concerts and shows,</strong> where the artist needs light from above and the crowd wants beams overhead.</li>
<li><strong>Church conventions, crusades and Watch Night,</strong> where the platform is wide and the program is long.</li>
<li><strong>Award nights and launches,</strong> where the stage is the focus and the frame reads well in photos.</li>
<li><strong>Outdoor events,</strong> where there is no ceiling or wall to hang anything from.</li>
</ul>
<h2>Truss, lights and The Rig</h2>
<p>Truss on its own is a frame. What makes it work is what hangs on it. Most clients add Beam 295 moving heads on the overhead span and PAR lights for the wash, and for big shows the strobe wall behind the stage. Book all of it together as The Rig, our full stage setup with the controller and technician, quoted per event because every stage is a different size.</p>
<p>Our crew builds the truss on site, checks it, and takes it down after the event. Tell us the venue and the stage size on WhatsApp and we will confirm it fits. We bring it from La to venues across Greater Accra.</p>""",
 prices_note="The truss is GH₵1,000 per event. Lights hung on it are priced per item, or quoted together as The Rig. Transport and setup are quoted per event.",
 faq=[("Do you build and take down the truss?", "Yes. Our crew builds it before the event and takes it down after. You do not need your own riggers."),
      ("Does the truss come with lights?", "The GH₵1,000 rate is the frame. Lights are added per item, or the whole setup is quoted as The Rig."),
      ("Can truss go up outdoors?", "Yes. It stands on its own towers, which makes it useful on open grounds. Send us the site so we can check the space and power.")],
 related=["moving-head-rental-accra", "church-lighting-accra", "corporate-event-lighting-cantonments", "event-lighting-accra"],
 guides=["event-lighting-rental-accra", "power-backup-for-events-accra"]),

# 6 ------------------------------------------------------------------
dict(slug="wedding-lighting-east-legon",
 title="Wedding Lighting Rental in East Legon, Accra | ShowMe",
 desc="Wedding event lights delivered to East Legon venues, set up and run by a technician. Published prices. WhatsApp 054 208 7876.",
 h1="Wedding Lighting East Legon", eyebrow="East Legon · Weddings",
 service="Wedding lighting rental", area=("Place", "East Legon, Accra"),
 intro="Wedding lights delivered to East Legon, set up before your guests arrive and run by our technician through the night. Garden receptions, house weddings and event halls, lit in your colours.",
 img="mirror", prices=["par", "beam", "mirror", "cob", "fog", "dmx"],
 body="""
<h2>Garden weddings in East Legon</h2>
<p>A lot of East Legon weddings happen outdoors, in private gardens, compounds and open-air event spaces. Outside there is no ceiling to bounce light from and no walls to wash, so the lights do the work from stands. We set PAR lights on T stands to colour the trees, the tent and the dance floor, and put Beam 295 moving heads up high so they reach across the garden without blinding anyone at the tables.</p>
<h2>Plan the power early</h2>
<p>The question that saves most outdoor receptions is the generator. Ask the venue or the house what their generator covers. If it only runs the kitchen and the band, the lights need their own supply. Settle this a week before, not on the day. We are happy to talk it through with the venue manager or your planner.</p>
<h2>What we usually set for an East Legon reception</h2>
<ul>
<li>Colour wash on the tent, trees or walls in your wedding colours.</li>
<li>A COB spotlight on the high table so the couple is never in shadow.</li>
<li>Moving heads and a little fog for the entrance and the dance floor.</li>
<li>The 50cm mirror ball over the floor for the first dance, hung from a stand or the tent frame.</li>
</ul>
<p>Every count is set for your venue. Send us the address and a photo of the space and we will suggest what fits.</p>
<h2>Getting to East Legon</h2>
<p>We drive the gear from La, so we plan load-in around the traffic and arrive early enough to run cables safely, away from guest walkways, and test every light. Transport is quoted with your booking.</p>""",
 prices_note="Per-event rates. Transport to East Legon and setup are quoted per event with your booking.",
 faq=[("Can you light a tent or canopy?", "Yes. PAR lights on stands wash the canopy from inside, and the mirror ball or moving heads can work from the tent frame when it is strong enough."),
      ("Do you need power from the venue?", "Yes. Ask the venue what their generator covers before the day. Outdoor setups need steady power."),
      ("Can we see the gear before we book?", "Send us a message on WhatsApp and we will share photos of the gear and talk you through it.")],
 related=["wedding-lighting-rental-accra", "event-lighting-accra", "moving-head-rental-accra", "corporate-event-lighting-cantonments"],
 guides=["wedding-lighting-accra", "power-backup-for-events-accra"]),

# 7 ------------------------------------------------------------------
dict(slug="event-lighting-tema",
 title="Event Lighting Rental in Tema, Ghana | ShowMe",
 desc="Event lights for rent in Tema for weddings, parties and church programs, with delivery and setup. WhatsApp 054 208 7876.",
 h1="Event Lighting Tema", eyebrow="Tema · Event lighting",
 service="Event lighting rental", area=("City", "Tema"),
 intro="Event lights delivered to Tema for weddings, parties and church programs. Our crew drives the gear from La, sets it up at your venue and stays onsite to run it.",
 img="par", prices=["par", "beam", "cob", "mirror", "fog", "smoke", "dmx", "screen"],
 body="""
<h2>Lighting events across Tema</h2>
<p>Tema has its own rhythm: community halls, church auditoriums, hotel function rooms and family compounds spread across the communities, plus Sakumono and the stretch towards Spintex. We bring the same kit to all of them. LED PAR lights wash the walls in colour, Beam 295 moving heads give the room movement, and a COB spotlight keeps the people who matter in clear light.</p>
<h2>What Tema clients book most</h2>
<ul>
<li><strong>Church programs.</strong> Harvests, thanksgiving services and conventions, with a bright platform wash and spotlights for the pulpit and choir.</li>
<li><strong>Weddings and engagements.</strong> Colour wash in the couple's colours and a mirror ball for the dance floor.</li>
<li><strong>Birthdays and end-of-year parties.</strong> Moving heads, smoke and colour for a compound or a rented hall.</li>
</ul>
<h2>Distance and timing</h2>
<p>Tema is a longer drive from our base in La than central Accra, so two things matter. First, transport is quoted per booking based on your exact venue and how much gear comes with us. It is never a fixed fee. Second, we plan to leave early so the crew is set and tested before your guests arrive. Give us the venue location and your start time on WhatsApp and we will plan the load-in from there.</p>
<p>Booking a Tema church harvest or a December party? Those dates fill up. Message us as soon as your date is fixed so we can check it is free and plan the gear.</p>
<p>If your event needs visuals, our LED screen can travel with the lights. It is priced by size, so tell us the space and we will quote it together.</p>""",
 prices_note="Per-event rates. Transport to Tema depends on your venue and gear list and is quoted with your booking, along with setup.",
 faq=[("Do you deliver to Tema?", "Yes. We bring the lights from La to venues across Tema and Sakumono, set them up and run them."),
      ("Is transport to Tema a fixed price?", "No. Transport is quoted per booking because it depends on the exact venue and how much equipment you book."),
      ("Can you bring the LED screen to Tema?", "Yes. The screen is priced by size and quoted on WhatsApp together with the lights.")],
 related=["event-lighting-spintex", "church-lighting-accra", "event-lighting-accra", "wedding-lighting-rental-accra"],
 guides=["led-screen-rental-cost-accra", "cost-of-renting-event-lights-accra"]),

# 8 ------------------------------------------------------------------
dict(slug="party-lighting-osu",
 title="Party Lighting Rental in Osu, Accra | ShowMe",
 desc="Party lights for rent in Osu, Accra. PAR wash, beams, strobe and mirror ball with technician onsite. WhatsApp 054 208 7876.",
 h1="Party Lighting Osu", eyebrow="Osu · Parties",
 service="Party lighting rental", area=("Place", "Osu, Accra"),
 intro="Party lights for Osu, from the crew next door in La. PAR colour wash, beam moving heads, strobe and the mirror ball, set up at your venue with a technician who stays and runs them.",
 img="strobe", prices=["par", "beam", "mirror", "smoke", "fog", "dmx", "strobewall"],
 body="""
<h2>Close to home</h2>
<p>Osu sits right beside La, where we are based, which makes it one of the easiest parts of Accra for us to reach. Rooftops, lounges, rented halls, house parties off Oxford Street and birthday dinners in the residential side streets: if it is in Osu, the gear is never far away.</p>
<h2>Building a party look</h2>
<p>A party needs energy, and energy comes from movement and contrast. Start with LED PAR lights to give the room a colour. Add Beam 295 moving heads to sweep the crowd, and put smoke in the air so the beams show. The 960-LED strobe hits the drops in the music, and the mirror ball throws light across the walls when the slow songs come on. For a bigger night, the strobe wall goes behind the DJ for a full concert look.</p>
<h2>Small space, right amount of light</h2>
<p>Many Osu venues are compact. A rooftop or a lounge does not need a stage rig, and too much light in a small room just blinds people. Tell us the size of the space and roughly how many guests and we will suggest a setup that fills the room without overpowering it. For a house party that might be a few PARs, a pair of moving heads, the mirror ball and the smoke machine.</p>
<h2>Someone runs it all night</h2>
<p>Our technician stays onsite and drives the lights from the controller, following the DJ and the moments: the cake, the birthday song, the surprise entrance. You get a party that looks planned, not lights left blinking on a loop. When the night ends, the crew packs everything away.</p>""",
 prices_note="Per-event rates. The single strobe and the T stands are on the full rates page. Transport and setup are quoted per event.",
 faq=[("Can you light a rooftop party?", "Yes. Send us photos of the rooftop and the power points so we can plan stands and cables safely."),
      ("Do you work with our DJ?", "Yes. Our technician runs the lights alongside your DJ and follows the music."),
      ("How late do you stay?", "The technician stays onsite to run the lights for the event. Tell us your end time when you book.")],
 related=["moving-head-rental-accra", "event-lighting-accra", "wedding-lighting-rental-accra", "corporate-event-lighting-cantonments"],
 guides=["detty-december-event-checklist", "par-lights-vs-moving-heads"]),

# 9 ------------------------------------------------------------------
dict(slug="corporate-event-lighting-cantonments",
 title="Corporate Event Lighting in Cantonments, Accra | ShowMe",
 desc="Corporate event lighting in Cantonments for conferences, launches and dinners. Delivered and operated. WhatsApp 054 208 7876.",
 h1="Corporate Event Lighting Cantonments", eyebrow="Cantonments · Corporate events",
 service="Corporate event lighting", area=("Place", "Cantonments, Accra"),
 intro="Lighting for conferences, product launches, staff dinners and award nights in Cantonments. Clean stage light, COB spotlights and truss, delivered, set up and operated by our technician.",
 img="cob", prices=["cob", "par", "beam", "truss", "dmx", "screen"],
 body="""
<h2>Light for a corporate room</h2>
<p>A corporate event is judged on how professional it looks, in the room and in the photos afterwards. That means clean light on the stage and the speakers first. A COB spotlight with barn doors puts warm, even light on the lectern without spilling onto the screen behind it. An LED PAR wash in your brand colour gives the room identity without turning it into a nightclub.</p>
<h2>Events we light in Cantonments</h2>
<ul>
<li><strong>Conferences and panels,</strong> where faces must read clearly on camera and the slides must stay visible.</li>
<li><strong>Product launches,</strong> where Beam 295 moving heads and a reveal moment give the product a proper entrance.</li>
<li><strong>Staff dinners and end-of-year parties,</strong> calm colour during dinner, more movement once the music starts.</li>
<li><strong>Award nights,</strong> with the goal post truss framing the stage and a spotlight on every winner.</li>
</ul>
<h2>Working to your run of show</h2>
<p>Corporate events run on a timeline. Send us the run of show and our technician will cue the light to it: house lights down for the keynote video, spotlight up for the speaker, colour back for the networking break. We load in and test before your guests and your AV team arrive, and keep cables tidy and out of walkways.</p>
<h2>Screens and quotes</h2>
<p>If you need visuals, our LED screen is priced by size and quoted with the lights. For finance teams who need a figure before approval, every light has a published per-event rate below. Transport from La to Cantonments and setup are added once we know the venue and gear list. Cantonments is a short drive from our base, which helps with early load-in for morning conferences.</p>""",
 prices_note="Per-event rates. The LED screen is priced by size. Transport and setup are quoted per event, so ask us for a written quote on WhatsApp.",
 faq=[("Can the wash match our brand colour?", "Yes. The PAR lights mix any colour, so the room can carry your brand colour."),
      ("Can you follow our run of show?", "Yes. Send it ahead and the technician cues the light to it on the day."),
      ("Can we get a quote for approval?", "Yes. Message us the venue, date and setup on WhatsApp and we will send the quote.")],
 related=["truss-rental-accra", "event-lighting-accra", "wedding-lighting-east-legon", "party-lighting-osu"],
 guides=["led-screen-rental-cost-accra", "event-lighting-rental-accra"]),

# 10 -----------------------------------------------------------------
dict(slug="event-lighting-spintex",
 title="Event Lighting Rental on Spintex Road, Accra | ShowMe",
 desc="Event lights for rent along Spintex for weddings, churches and parties, delivered, set up, technician onsite. WhatsApp 054 208 7876.",
 h1="Event Lighting Spintex", eyebrow="Spintex · Event lighting",
 service="Event lighting rental", area=("Place", "Spintex Road, Accra"),
 intro="Event lights for rent along Spintex Road for weddings, church programs and parties. Delivered, set up and run by our technician, with published rates for every item.",
 img="tstand", prices=["par", "beam", "cob", "mirror", "fog", "smoke", "rig"],
 body="""
<h2>Spintex Road events</h2>
<p>Spintex Road is lined with churches, event centres, hotels and homes, from Baatsona through to Sakumono. That mix means one week we are lighting a convention in a church auditorium and the next a wedding reception or a birthday in a family compound. The kit is the same, the setup is not. We set each one for the room.</p>
<h2>T stands, fully loaded</h2>
<p>Most Spintex venues do not have rigging points in the ceiling, so we bring our own height. Our heavy-duty T stands arrive with the lights already mounted: PAR lights for the wash, Beam 295 moving heads for movement, and strobe panels when the program calls for them. Two stands either side of a stage or a dance floor change a room completely, and they set up fast.</p>
<h2>Churches along the road</h2>
<p>For church programs we light the platform evenly so the preacher and the choir are clear from the back and on the stream, with a COB spotlight on the pulpit. For crusades, conventions and Watch Night, The Rig brings the goal post truss and moving heads over the stage. It is quoted per event because every auditorium is a different size.</p>
<h2>Weddings and parties</h2>
<p>Receptions get colour wash in the couple's colours, moving heads and fog for the entrance, and the mirror ball for the first dance. Parties get more movement, more smoke and the strobe, run live by the technician so the light follows the DJ.</p>
<h2>Plan around the traffic</h2>
<p>Spintex traffic is real, especially in the evening. We plan load-in from La early enough to be set up and tested before your guests arrive. Transport and setup are quoted with your booking.</p>""",
 prices_note="Per-event rates. T stands and the single strobe are on the full rates page. The Rig, transport and setup are quoted per event.",
 faq=[("Do you need ceiling rigging points?", "No. T stands and the goal post truss bring their own height, which suits most Spintex venues."),
      ("Can you light a church convention on Spintex?", "Yes. Ask for The Rig, quoted per event, or a platform wash and spotlights for smaller programs."),
      ("Do you cover Sakumono and Baatsona?", "Yes, along with the rest of Spintex Road and Greater Accra.")],
 related=["church-lighting-accra", "event-lighting-tema", "wedding-lighting-rental-accra", "event-lighting-accra"],
 guides=["church-program-lighting-accra", "how-many-lights-for-your-event-accra"]),
]

WA_SYMBOL = re.search(r"  <symbol id=\"wa\".*?</symbol>", (ROOT / "rates.html").read_text(encoding="utf-8"), re.S).group(0)
WA_SVG = '<svg class="wa-ico" viewBox="0 0 24 24" aria-hidden="true"><use href="#wa"/></svg>'


def price_table(keys):
    rows = []
    for k in keys:
        name, note, price, each, _ = P[k]
        n = f'<span class="note">{note}</span>' if note else ""
        e = ' <span class="each">each</span>' if each else ""
        rows.append(f'<tr><td class="item">{name}{n}</td><td class="price r">{price}{e}</td></tr>')
    rows.append('<tr><td class="item">Transport<span class="note">Depends on your venue and how much equipment we bring</span></td><td class="price r">Quoted per event</td></tr>')
    rows.append('<tr><td class="item">Setup<span class="note">Depends on how much equipment you book</span></td><td class="price r">Quoted per event</td></tr>')
    return '<table class="rates-table">\n<tr><th>Item</th><th class="r">Rate</th></tr>\n' + "\n".join(rows) + "\n</table>"


def figure(key):
    i = IMG[key]
    srcset = f'\n     srcset="{i["srcset"]}"\n     sizes="(max-width: 860px) 100vw, 760px"' if "srcset" in i else ""
    return (f'<figure class="svc-figure">\n<img src="{i["src"]}"{srcset}\n     width="{i["w"]}" height="{i["h"]}" '
            f'loading="eager" decoding="async" fetchpriority="high" alt="{i["alt"]}">\n<figcaption>{i["cap"]}</figcaption>\n</figure>')


def schema(p):
    url = f"{BASE}{p['slug']}.html"
    biz = {
        "@type": "LocalBusiness", "@id": f"{BASE}#business",
        "name": "ShowMe Event Light Rentals", "url": BASE,
        "telephone": "+233542087876", "image": f"{BASE}assets/og-card.jpg",
        "address": {"@type": "PostalAddress", "addressLocality": "La", "addressRegion": "Greater Accra", "addressCountry": "GH"},
        "areaServed": [{"@type": "City", "name": n} for n in ("Accra", "Tema")] +
                      [{"@type": "Place", "name": n} for n in ("La", "Osu", "East Legon", "Cantonments", "Spintex")],
    }
    offers = []
    for k in p["prices"]:
        name, note, price, each, num = P[k]
        o = {"@type": "Offer", "itemOffered": {"@type": "Service", "name": name}}
        if num is not None:
            o["priceSpecification"] = {"@type": "UnitPriceSpecification", "price": num, "priceCurrency": "GHS",
                                       "unitText": "each, per event" if each else "per event"}
        offers.append(o)
    atype, aname = p["area"]
    svc = {
        "@type": "Service", "@id": f"{url}#service", "name": p["h1"], "serviceType": p["service"],
        "description": p["desc"], "url": url, "provider": {"@id": f"{BASE}#business"},
        "areaServed": {"@type": atype, "name": aname},
        "hasOfferCatalog": {"@type": "OfferCatalog", "name": f"{p['service']} rates", "itemListElement": offers},
    }
    crumbs = {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Home", "item": BASE},
        {"@type": "ListItem", "position": 2, "name": p["h1"], "item": url}]}
    return json.dumps({"@context": "https://schema.org", "@graph": [biz, svc, crumbs]}, ensure_ascii=False, indent=1)


def faq_html(faq):
    out = ['<h2>Questions</h2>', '<div class="svc-faq">']
    for q, a in faq:
        out.append(f'<details>\n<summary>{q}</summary>\n<p>{a}</p>\n</details>')
    out.append("</div>")
    return "\n".join(out)


def links_html(p):
    items = ['<li><a class="text-link" href="index.html">Home: gear, rates and how booking works</a></li>',
             '<li><a class="text-link" href="rates.html">Full rate list</a></li>',
             '<li><a class="text-link" href="contact.html">Contact and call numbers</a></li>']
    items += [f'<li><a class="text-link" href="{s}.html">{NAMES[s]}</a></li>' for s in p["related"]]
    items += [f'<li><a class="text-link" href="{g}.html">{GUIDES[g]}</a></li>' for g in p["guides"]]
    return '<h2>Related</h2>\n<ul class="svc-links">\n' + "\n".join(items) + "\n</ul>"


def page(p):
    url = f"{BASE}{p['slug']}.html"
    body = f"""{figure(p['img'])}
{p['body'].strip()}
<h2>Rates</h2>
{price_table(p['prices'])}
<p class="svc-note">{p['prices_note']}</p>
<div class="rates-note">
<h3>Comes with every booking</h3>
<p>Delivery, professional setup and an onsite technician who runs the lights. PowerCon connectors and the full cable set are included, not rented separately.</p>
</div>
<h2>Book your date</h2>
<p>Send us the date, the venue and the kind of event. We confirm the gear, your quote and your date on WhatsApp.</p>
<p>
<a class="btn btn-wa" href="{WA}" target="_blank" rel="noopener">
{WA_SVG}
<span>Book on WhatsApp</span>
</a>
</p>
<p>Prefer to call? <a href="tel:0557377486">055 737 7486</a> · <a href="tel:0246004964">024 600 4964</a></p>
{faq_html(p['faq'])}
{links_html(p)}"""
    return f"""<!doctype html>
<html lang="en-GH">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{p['title']}</title>
<meta name="description" content="{p['desc']}">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#E8DCC8">
<meta property="og:title" content="{p['title']}">
<meta property="og:description" content="{p['desc']}">
<meta property="og:type" content="website">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{BASE}assets/og-card.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:alt" content="ShowMe Event Light Rentals, light rental in Accra, Ghana">
<link rel="icon" href="favicon.ico" sizes="any">
<link rel="icon" type="image/png" href="assets/favicon.png">
<link rel="icon" type="image/png" sizes="192x192" href="assets/favicon-192.png">
<link rel="icon" type="image/png" sizes="512x512" href="assets/favicon-512.png">
<link rel="apple-touch-icon" href="assets/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="style.css?v=12">
<script>document.documentElement.classList.add("js");if((navigator.connection&&navigator.connection.saveData)){{document.documentElement.classList.add("calm")}}</script>
<script src="app.js" defer></script>
<script type="application/ld+json">
{schema(p)}
</script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>

<header class="site-header">
  <div class="wrap header-row">
    <a class="brand" href="index.html" aria-label="ShowMe Event Light Rentals, home">
      <img class="brand-logo" src="assets/logo-mark.png" alt="" width="44" height="44">
      <span class="brand-mark">Show<span class="brand-me">Me</span></span>
      <span class="brand-sub">Event Light Rentals</span>
    </a>
    <nav class="nav" aria-label="Sections">
      <ul>
        <li><a href="index.html#gear">Gear</a></li>
        <li><a href="rates.html">Rates</a></li>
        <li><a href="index.html#events">Events</a></li>
        <li><a href="index.html#partners">Partners</a></li>
        <li><a href="index.html#booking">Booking</a></li>
        <li><a href="index.html#faq">FAQ</a></li>
        <li><a href="blog.html">Blog</a></li>
        <li><a href="contact.html">Contact</a></li>
      </ul>
    </nav>
    <a class="btn btn-wa btn-sm" href="{WA}" target="_blank" rel="noopener">
      {WA_SVG}
      <span>Book on WhatsApp</span>
    </a>
  </div>
</header>

<main id="main" class="article-main">
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a> <span aria-hidden="true">·</span> <span aria-current="page">{p['h1']}</span></nav>
    <div class="page-head" id="top">
      <p class="eyebrow reveal">{p['eyebrow']}</p>
      <h1 class="reveal" style="--d:1">{p['h1']}</h1>
      <p class="page-intro reveal" style="--d:2">{p['intro']}</p>
    </div>

    <div class="article-panel reveal">
      <div class="article-body">
{body}
      </div>
    </div>
  </div>
</main>

<footer class="site-footer">
  <div class="wrap footer-grid">
    <div>
      <p class="brand-mark footer-mark">Show<span class="brand-me">Me</span></p>
      <p>Event Light Rentals<br>La, Accra, Ghana</p>
    </div>
    <div>
      <p class="footer-h">Call</p>
      <p><a href="tel:0557377486">055 737 7486</a><br><a href="tel:0246004964">024 600 4964</a></p>
    </div>
    <div>
      <p class="footer-h">Book</p>
      <p><a href="{WA}" target="_blank" rel="noopener">WhatsApp us</a><br>Delivery · Setup · Onsite technician</p>
    </div>
  </div>
  <div class="wrap footer-base"><p>© 2026 ShowMe Event Light Rentals</p><p><a href="#top">Back to top</a></p></div>
</footer>

<a class="wa-float" href="{WA}" target="_blank" rel="noopener" aria-label="Book on WhatsApp">
  {WA_SVG}
  <span>WhatsApp</span>
</a>

<svg width="0" height="0" style="position:absolute" aria-hidden="true">
{WA_SYMBOL}
</svg>
</body>
</html>
"""


def words(html):
    return len(re.sub(r"<[^>]+>", " ", html).split())


if __name__ == "__main__":
    for p in PAGES:
        out = ROOT / f"{p['slug']}.html"
        out.write_text(page(p), encoding="utf-8")
        faq = " ".join(q + " " + a for q, a in p["faq"])
        print(f"{out.name}: intro+body {words(p['intro'] + p['body'])} words, with notes+FAQ {words(p['intro'] + p['body'] + p['prices_note'] + faq)}")
