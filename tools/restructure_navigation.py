#!/usr/bin/env python3
"""Unify ShowMe navigation on the current, complete source tree. Dry-run by default."""
import argparse
from pathlib import Path
from html import escape
import re
from urllib.parse import urlsplit

DESKTOP = [
    ("Equipment", "/event-equipment-rental-accra"),
    ("Events", "/event-rentals-accra"),
    ("Decoration", "/event-decoration-accra"),
    ("Packages", "/packages"),
    ("Planning", "/event-planning-ghana"),
    ("Vendors", "/vendors"),
    ("Contact", "/contact"),
]
GEAR = [
    ("Equipment catalogue", "/#gear"), ("Build your rig", "/#rig"),
    ("Event equipment rental", "/event-equipment-rental-accra"),
    ("Lighting packages", "/packages"), ("Individual rates", "/rates"),
    ("PAR lights", "/par-light-rental-accra"), ("Moving heads", "/moving-head-rental-accra"),
    ("Strobe lights", "/strobe-light-rental-accra"), ("Fog machines", "/fog-machine-rental-accra"),
    ("Fireworks fountains", "/cold-spark-machine-rental-accra"),
    ("Truss", "/truss-rental-accra"), ("LED screens", "/led-screen-rental-accra"),
]
EVENTS = [
    ("All events", "/event-rentals-accra"), ("Weddings", "/wedding-lighting-rental-accra"),
    ("Concerts & stages", "/stage-lighting-rental-accra"), ("Church programs", "/church-lighting-accra"),
    ("Birthday parties", "/birthday-party-lighting-accra"), ("Corporate events", "/corporate-event-lighting-accra"),
    ("Parties in Osu", "/party-lighting-osu"), ("Event decoration", "/event-decoration-accra"),
    ("Event planning", "/event-planning-ghana"), ("Event guides", "/blog"), ("Lighting calculator", "/event-lighting-cost-calculator-accra"),
]
VENDORS = [("Vendor Circle", "/vendors"), ("Free vendor resources", "/vendor-resources"), ("Vendor directory", "/vendor-directory")]
BOOK = [("Full-service booking", "/full-service-booking"), ("Pickup form", "/pickup"), ("Contact", "/contact")]
MOBILE_GROUPS = [
    ("Rent & price", [DESKTOP[0], DESKTOP[3], ("Individual rates", "/rates"), ("Build your rig", "/#rig"), ("Equipment catalogue", "/#gear")]),
    ("Plan your event", [DESKTOP[1], DESKTOP[2], DESKTOP[4], ("Event guides", "/blog"), ("Lighting calculator", "/event-lighting-cost-calculator-accra")]),
    ("Vendor network", VENDORS + [("Partner information", "/#partners")]),
    ("Booking & help", BOOK + [("How booking works", "/#booking"), ("FAQ", "/#faq")]),
]
MOBILE = [item for _, items in MOBILE_GROUPS for item in items]


def listing(items, route):
    return "<ul>" + "".join(f'<li><a href="{escape(path, quote=True)}"' + (' aria-current="page"' if path == route else '') + f'>{escape(label)}</a></li>' for label, path in items) + "</ul>"

def nav(label, items, route, heading=False, cls=""):
    class_attr = f' class="{cls}"' if cls else ""
    return f'<nav{class_attr} aria-label="{escape(label, quote=True)}">' + (f"<h2>{escape(label)}</h2>" if heading else "") + listing(items, route) + "</nav>"

def mobile_nav(route):
    return '<nav aria-label="Menu">' + "".join(
        f'<h2 class="menu-group-heading">{escape(label)}</h2>' + listing(items, route)
        for label, items in MOBILE_GROUPS
    ) + "</nav>"

def replace1(source, pattern, replacement, label):
    updated, n = re.subn(pattern, lambda m: replacement, source, flags=re.S)
    if n != 1:
        raise ValueError(f"Expected exactly one {label}; got {n}")
    return updated

def transform(html, route):
    # Use the existing class, native dialog and button bindings. Don't touch JS or booking forms.
    if not re.search(r'<header\b[^>]*class="site-header"', html):
        return html  # dedicated booking/pickup flows, etc.
    html = replace1(html, r'<nav\s+class="nav"\s+aria-label="Main">.*?</nav>', nav("Main", DESKTOP, route, cls="nav"), "desktop nav")
    html = replace1(html, r'<nav\s+aria-label="Menu">.*?</nav>', mobile_nav(route), "mobile menu")
    html = replace1(html, r'<nav\s+aria-label="(?:Site|Equipment and pricing)">.*?</nav>', nav("Equipment and pricing", GEAR, route, heading=True), "equipment footer")
    html = replace1(html, r'<nav\s+aria-label="(?:Lighting by event|Events and planning)">.*?</nav>', nav("Events and planning", EVENTS, route, heading=True), "event footer")
    # The existing gear strip sits outside the four-column footer grid. Repurpose it for the vendor links;
    # equipment links are now within the main footer, avoiding duplications and retaining all destinations.
    if re.search(r'<nav\s+aria-label="Gear rental">',html):
        html = replace1(html, r'<nav\s+aria-label="Gear rental">.*?</nav>', "", "old gear footer")
        html = replace1(html, r'(<div class="wrap footer-base">)', nav("Vendor network", VENDORS, route, heading=True) + '\n<div class="wrap footer-base">', "footer base")
    else:
        html = replace1(html, r'<nav\s+aria-label="Vendor network">.*?</nav>', nav("Vendor network", VENDORS, route, heading=True), "vendor footer")
    # Keep the old /book redirect, but point the shared chrome at its final URL.
    html = re.sub(r'(<footer\b.*?</footer>)', lambda m:m.group(0).replace('href="/book"', 'href="/full-service-booking"'), html, flags=re.S)
    return html

def route_for(file):
    return "/" if file.name=="index.html" else "/"+file.stem

def main():
    ap=argparse.ArgumentParser();ap.add_argument("root",type=Path);ap.add_argument("--apply",action="store_true");ap.add_argument("--verified-external-route",action="append",default=[],help="Existing non-static route verified on the live deployment");a=ap.parse_args()
    root=a.root; files=sorted(root.glob("*.html"))
    routes={route_for(f):f for f in files}
    required={urlsplit(href).path or "/" for _,href in DESKTOP+GEAR+EVENTS+VENDORS+BOOK+MOBILE}
    # Existing redirects are valid when their destinations resolve in this source.
    redirect_file=root/"_redirects"
    redirects=set()
    if redirect_file.exists():
        for line in redirect_file.read_text().splitlines():
            parts=line.split()
            if len(parts)>=2 and parts[1] in routes:redirects.add(parts[0])
    missing=sorted(required-routes.keys()-redirects-set(a.verified_external_route))
    if missing: raise SystemExit("Refusing stale/incomplete source tree; missing: "+", ".join(missing))
    home=routes["/"].read_text(encoding="utf-8")
    for _,href in GEAR+MOBILE:
        parsed=urlsplit(href)
        if parsed.fragment and parsed.path=="/" and not re.search(r'\bid=["\']'+re.escape(parsed.fragment)+r'["\']',home):
            raise SystemExit("Missing homepage anchor "+href)
    results=[]
    for f in files:
        orig=f.read_text(encoding="utf-8")
        new=transform(orig,route_for(f))
        if transform(new,route_for(f))!=new:raise RuntimeError("Idempotence failed: "+f.name)
        if new!=orig:results.append((f,new))
    if a.apply:
        for f,new in results:f.write_text(new,encoding="utf-8")
    print(f"{'Updated' if a.apply else 'Would update'} {len(results)} of {len(files)} HTML pages. All menu targets and anchors exist. Dedicated forms untouched.")

if __name__=="__main__":main()


