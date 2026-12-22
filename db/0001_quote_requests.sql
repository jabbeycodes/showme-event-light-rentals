-- Quote requests from the website form (Cloudflare D1, binding name: DB)
CREATE TABLE IF NOT EXISTS quote_requests (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at   TEXT NOT NULL DEFAULT (datetime('now')),
  name         TEXT NOT NULL,
  phone        TEXT NOT NULL,
  phone_digits TEXT NOT NULL,
  event_date   TEXT NOT NULL,
  venue        TEXT NOT NULL,
  event_type   TEXT NOT NULL,
  guests       TEXT NOT NULL,
  package      TEXT NOT NULL,
  status       TEXT NOT NULL DEFAULT 'new'   -- new, quoted, deposit paid, lost
);
CREATE INDEX IF NOT EXISTS idx_quote_requests_created ON quote_requests (created_at);
