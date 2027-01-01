# Conversion measurement

This release replaces third-party session recording on public site pages with a first-party daily aggregate counter on the existing ShowMe Worker. The private `/pickup-admin/metrics` view uses the existing admin authentication and shows a 28-day window (Ghana calendar dates).

- Booking CTA and quote start are separate: CTA is a click to the booking form, start is the first meaningful interaction with a booking/WhatsApp inquiry form per page load.
- WhatsApp click and call click count opening a contact action, **not** a sent WhatsApp message, successful call, or paid conversion.
- `page_view` counts one page load on every page that has a section. It is not a person or a visit, and a reload counts again. The 404, privacy, terms, pickup and admin pages are not counted.
- Vendor CTA, vendor form start, group invite click, directory contact click and planning tool use are separate aggregate actions. Optional signups are never treated as membership or public-directory approval.
- The retained full-service booking request and retained new vendor registration totals come from count-only queries of the respective existing tables, not client analytics. They do not prove a paid booking, and deleted entries are not counted. Repeat registrations reuse the existing record.
- Only fixed action/surface pairs and day-level counts are kept. No personal data, raw URL/query, unique visitor ID, form values, session records or group invite URLs are in the analytics payload. The pickup and owner admin pages have no analytics client. DNT/GPC signals opt out; standard short-lived network abuse checks sit separately from the aggregate table.
- Aggregated activity starts on release; historical Clarity figures cannot be directly compared. Existing database totals may cover earlier dates. Actual paid revenue and offline quote closure would require a separately managed booking status and are not represented.
- To retain Free plan headroom, the Worker applies same-origin JSON validation, a small request body limit, distinct hourly network rate limit and about 90-day aggregate retention. A tracking failure must not block a business action.

## Where people come from

Sent beside `page_view` when somebody arrives from outside our own site. The page matches the referrer host and `utm_source` in the browser and sends only the category.

- `src_search`, `src_social`, `src_whatsapp`, `src_direct`, `src_other` come from the referrer.
- `utm_search`, `utm_social`, `utm_whatsapp`, `utm_email`, `utm_print`, `utm_other` are sent only when the link has a `utm_source`. An unknown value becomes `utm_other`, and its text is never sent.
- These are two views of the same arrival, so do not add them together.
- WhatsApp and many apps hide the referrer. Those arrivals count as `src_direct`, so `src_whatsapp` is a floor. For links we share ourselves, add `?utm_source=whatsapp`.

## Event Simulator (surface `simulator`)

| Event | Counted when | What it does not mean |
| --- | --- | --- |
| `sim_view` | The simulator finished loading, once per load | A person, or a finished plan |
| `sim_start` | First change to the plan, budget or event details, once per load. Turning the 360 view or opening a section does not count | A finished plan |
| `sim_share_whatsapp` | Tap on a plan or budget WhatsApp button | A sent message |
| `sim_share_copy` | Plan link or budget text really reached the clipboard | That it was pasted anywhere |
| `sim_share_native` | The device share menu reported success | That somebody received it |
| `sim_pdf` | Tap on Print or save PDF | A saved PDF. The browser never tells us |
| `sim_print` | The browser reported that printing opened, from our button or its own menu | A printed page or a saved PDF |
| `sim_booking_click` | Tap on a booking or package link inside the simulator | A booking |

- One tap on Print or save PDF normally gives one `sim_pdf` and one `sim_print`. A gap between them points to browsers that ignore printing.
- A booking link inside the simulator also counts as `booking_cta`, as on every page. Do not add the two together.
- Ask ShowMe about it counts as `whatsapp_click`. A vendor's own quote is never counted for sharing, copying or printing.
- The simulator sends one fixed word to the counter script. Names, dates, places, budgets, notes and the plan link never reach it.

## Before relying on the new numbers

- New counts start on the day this is published. There is no earlier data for them.
- They appear at `/pickup-admin/metrics` only if the Worker accepts the new events and the `simulator` surface, and the page lists them. The Worker is not in this repository, so this has not been checked here. If it uses a fixed list, unknown pairs may be rejected or dropped without any sign on the website. Update and verify the Worker first, then publish the static files.
- Every arrival now sends two or more small requests where it used to send none. Check the Worker's hourly network rate limit and Free plan use. Many phones in Ghana share one network address, so a low limit could drop real counts.
- People with DNT or GPC on, and people who block scripts, are not counted. Real use is higher than the numbers.

Offline browser event-contract test: `node tools/test_conversion_events.mjs`. Production checks should use GET routes and aggregate readback only, not fake bookings, registrations or emails. The new Worker endpoint must be deployed and verified before enabling the static analytics script. Keep Worker code private because it contains server-only invitation and backend logic.

## Friction events (2027-01-01)

Vendor form: `vendor_join_start` (first input), `vendor_drop_<field>` on page hide after starting without submitting (last needed field touched, fixed field names only), `vendor_optional_open`, and `vendor_submit` on submit tap. Simulator: `sim_view` (open), `sim_start`, `sim_budget` (first budget change), `sim_gate_open`, `sim_lead` (registration accepted), `sim_save`, plus existing share and `sim_pdf` events. No field values are sent.
