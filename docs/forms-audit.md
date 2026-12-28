# Form audit and design alignment
Audited main 1b3470b and public pickup route. No live submissions or private records accessed.
| Surface | Existing behavior | Change |
|---|---|---|
| Homepage date check and contact | WhatsApp GET, app.js composes enquiry | Shared dark panel, gold labels, visible focus and full-width mobile inputs |
| Full-service booking | POST /pickup/api/book, package/quote/rig, validation + code | Numbered surface cards, labels and focus; existing deposit, terms, payload intact |
| Vendor registration | POST /pickup/api/vendor-register; welcome email promised by UI | Existing reference design retained, narrow-screen submit fix |
| Vendor resources | POST /pickup/api/vendor-access, authorized GET /pickup/api/vendor-resources | Matching unlock panel; no email event added |
| Vendor directory | Search UI | Consistent field treatment |
| Wedding budget and lighting cost | Client-side calculators | Consistent field treatment, checkbox cards, no changes to calculations |
| Wedding planning checklist | Browser-local progress; print/reset | Consistent selectable cards, no storage change |
| Homepage and rates rig builder | Interactive canvas and item steppers | Left intact, same controls and shared style |
| Pickup | Separate Worker, POST /pickup/api/submit; multi-step, identity/photo, time and gear collection | Audited public markup; scoped CSS included in form-theme.css. Worker maintainer must include stylesheet in template. No identity information touched. |
The ten static HTML pages only add a CSS link; controls, DOM IDs, JS, input constraints, payloads, legal copy, and endpoints are identical.

## Email redesign (ready to wire, not deployed)
The static repository has no mail/Worker source, recipient rules, queue or transport configuration; existing mail send logic and recipient roles cannot be verified here. Booking page says confirmation by WhatsApp or email; pickup explicitly promises booking code and pickup/return reminder emails; new vendor registration promises a welcome email. Vendor unlock, WhatsApp enquiry and local tools do not establish an email notification: do not add one.
`tools/form-email-templates.mjs` returns a subject, plain text and table-based email HTML, with escaped user text and no delivery code. Existing Worker maintainer maps existing accepted event and recipient fields to renderFormEmail(kind,data), uses existing approved delivery path, and preserves current timing, dedupe, recipients and retry logic. Booking receipt template may only be wired if an existing customer receipt is confirmed; no new email trigger. Pickup receipt/reminders and vendor welcome map to the existing corresponding events, never send on invalid submission/duplicate registration or unlock unless current logic explicitly does so. Preserve existing signed booking links only through current secure transport and do not put Ghana Card numbers, photos/selfies, access tokens or other sensitive fields into the template. Test with fictional payloads in a sandbox; do not send to real addresses. Existing internal notifications must be separately inventoried against the private Worker source before redesign.

## Pickup completion speed (priority)
Public pickup is seven steps: contact + Ghana Card number; front/back card and selfie; event/venue/times; guarantor; package/equipment; six individual agreement checkboxes + typed name; review/send. Existing optimizations already include same-WhatsApp default, optional venue-self copy, dependent event/return dates, one-tap relationship, package auto-fill and direct quantity editing. Do not claim them as new. Preserve checks/photos and independent confirmation required by rental process.

`pickup-quick-entry.js` is an isolated candidate that can be loaded deferred after the pickup Worker script, alongside form-theme.css. It adds:
- one explicit "Use my name from step 1" action for the typed name confirmation (replaces retyping with a click; still requires six independent agreement checkboxes, review and send);
- collapses copied venue contact fields only when the existing same-person path has populated both values (no changes to hidden field values, validator or payload);
- jump-to-equipment select that brings the existing quantity control into focus without hiding rows or modifying quantities; package and existing quantity logic preserved.
No extra data storage, API request, permissions or auto-submission. No live form inputs were entered. Before production, test worker integration with fictional fixtures, explicit same-person/other-person switching, invalid contact validation (uncheck if needed), agreement re-entry, quantity and package mode interplay, review and submit in isolated sandbox; compare elapsed times on physical phone with same fictional tasks. Seven steps unchanged; the name shortcut eliminates one redundant typing task, not a measured elapsed-time improvement. Worker owner must validate typed signature shortcut against their actual agreement requirements before deploying.
