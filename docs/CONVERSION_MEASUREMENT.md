# Conversion measurement

This release replaces third-party session recording on public site pages with a first-party daily aggregate counter on the existing ShowMe Worker. The private `/pickup-admin/metrics` view uses the existing admin authentication and shows a 28-day window (Ghana calendar dates).

- Booking CTA and quote start are separate: CTA is a click to the booking form, start is the first meaningful interaction with a booking/WhatsApp inquiry form per page load.
- WhatsApp click and call click count opening a contact action, **not** a sent WhatsApp message, successful call, or paid conversion.
- Vendor CTA, vendor form start, group invite click, directory contact click and planning tool use are separate aggregate actions. Optional signups are never treated as membership or public-directory approval.
- The retained full-service booking request and retained new vendor registration totals come from count-only queries of the respective existing tables, not client analytics. They do not prove a paid booking, and deleted entries are not counted. Repeat registrations reuse the existing record.
- Only fixed action/surface pairs and day-level counts are kept. No personal data, raw URL/query, unique visitor ID, form values, session records or group invite URLs are in the analytics payload. The pickup and owner admin pages have no analytics client. DNT/GPC signals opt out; standard short-lived network abuse checks sit separately from the aggregate table.
- Aggregated activity starts on release; historical Clarity figures cannot be directly compared. Existing database totals may cover earlier dates. Actual paid revenue and offline quote closure would require a separately managed booking status and are not represented.
- To retain Free plan headroom, the Worker applies same-origin JSON validation, a small request body limit, distinct hourly network rate limit and about 90-day aggregate retention. A tracking failure must not block a business action.

Offline browser event-contract test: `node tools/test_conversion_events.mjs`. Production checks should use GET routes and aggregate readback only, not fake bookings, registrations or emails. The new Worker endpoint must be deployed and verified before enabling the static analytics script. Keep Worker code private because it contains server-only invitation and backend logic.
