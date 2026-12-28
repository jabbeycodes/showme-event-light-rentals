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
BOOK = [("Full-service booking", "/book"), ("Pickup form", "/pickup"), ("Contact", "/contact")]
MOBILE = [*DESKTOP[:4], ("Individual rates", "/rates"), ("Build your rig", "/#rig"), ("Equipment catalogue", "/#gear"), *DESKTOP[4:6], ("Event guides", "/blog"), ("Lighting calculator", "/event-lighting-cost-calculator-accra"), *VENDORS[1:], ("Partner information", "/#partners"), ("How booking works", "/#booking"), ("Frequently asked questions", "/#faq"), *BOOK]

def listing(items, route):
    return "<ul>" + "".join(f'<li><a href="{escape(path, quote=True)}"' + (' aria-current="page"' if path == route else '') + f'>{escape(label)}</a></li>' for label, path in items) + "</ul>"

def nav(label, items, route, heading=False, cls=""):
    class_attr = f' class="{cls}"' if cls else ""
    return f'<nav{class_attr} aria-label="{escape(label, quote=True)}">' + (f"<h2>{escape(label)}</h2>" if heading else "") + listing(items, route) + "</nav>"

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
    html = replace1(html, r'<nav\s+aria-label="Menu">.*?</nav>', nav("Menu", MOBILE, route), "mobile menu")
    html = replace1(html, r'<nav\s+aria-label="(?:Site|Equipment and pricing)">.*?</nav>', nav("Equipment and pricing", GEAR, route, heading=True), "equipment footer")
    html = replace1(html, r'<nav\s+aria-label="(?:Lighting by event|Events and planning)">.*?</nav>', nav("Events and planning", EVENTS, route, heading=True), "event footer")
    # The existing gear strip sits outside the four-column footer grid. Repurpose it for the vendor links;
    # equipment links are now within the main footer, avoiding duplications and retaining all destinations.
    if re.search(r'<nav\s+aria-label="Gear rental">',html):
        html = replace1(html, r'<nav\s+aria-label="Gear rental">.*?</nav>', "", "old gear footer")
        html = replace1(html, r'(<div class="wrap footer-base">)', nav("Vendor network", VENDORS, route, heading=True) + '\n<div class="wrap footer-base">', "footer base")
    else:
        html = replace1(html, r'<nav\s+aria-label="Vendor network">.*?</nav>', nav("Vendor network", VENDORS, route, heading=True), "vendor footer")
    return html

def route_for(file):
    return "/" if file.name=="index.html" else "/"+file.stem

def main():
    ap=argparse.ArgumentParser();ap.add_argument("root",type=Path);ap.add_argument("--apply",action="store_true");a=ap.parse_args()
    root=a.root; files=sorted(root.glob("*.html"))
    routes={route_for(f):f for f in files}
    required={urlsplit(href).path or "/" for _,href in DESKTOP+GEAR+EVENTS+VENDORS+BOOK+MOBILE}
    missing=sorted(required-routes.keys())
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
