# ShowMe Event Vision (MVP)

A public browser-local conceptual layout studio linked from vendor resources, vendors and the homepage. No paid APIs, model, external renderer, database, credentials or new third-party service. It does not collect names, contact information or event addresses and does not submit a booking.

- Six event presets, hall/garden settings, 20–500 guests, measured approximate room dimensions, banquet/theatre/garden seating, five décor palettes and five lighting colours.
- Interactive projected canvas (orbit and top-down plan), four lighting moments, optional stage/dance floor/flowers/beam effects, seating count and unplaced guest warning, movable seating groups with bounds and illustrative collision checks.
- Indicative lighting equipment subtotal based on the site's published individual rates. Not a full event quote, inventory confirmation, venue capacity or safety approval.
- Local save/restore, share link via bounded and validated URL fragment (scene settings only, including moved groups), PNG download and print/PDF. All functions are open in the MVP; a member-only feature would require separately designed authorization with no fake gating.
- Links to vendor signup and optional lighting quote request (user opens WhatsApp; no message is sent automatically). No new analytics are collected by this page.

Run `node tools/test_event_vision.mjs`, `python tools/check_site_routes.py`, and browser tests on a deployment preview. Check real mobile touch layout, keyboard controls, export and share link behavior. Future versions can support actual venue templates, editable furniture, a branded proposal generator, natural-language planning with a genuine model and a measured conversion funnel. This MVP uses deterministic rules, not an AI-generated photograph.
