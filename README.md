# ShowMe Event Light Rentals

Event lighting hire in La, Accra, Ghana. Static site on Cloudflare Pages (project `showme-event-light-rentals`), live at https://rentals.showmeworld.app

## Quote form

- `quote.js` checks the form, sends the enquiry to `/api/quote` and opens WhatsApp with the message written. If saving fails, WhatsApp still opens.
- `_worker.js` saves the enquiry. `_routes.json` makes sure only `/api/*` runs it.
- `db/0001_quote_requests.sql` creates the table.

To switch saving on:

1. Create a Cloudflare D1 database and run `db/0001_quote_requests.sql` on it.
2. In the Pages project settings, bind it as `DB` for production.
3. Deploy again. Upload `_worker.js` and `_routes.json` with the other files every time, or saving stops.
