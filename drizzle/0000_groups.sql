CREATE TABLE IF NOT EXISTS outings (
  id TEXT PRIMARY KEY,
  rev INTEGER NOT NULL,
  payload TEXT NOT NULL,
  expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS expiry ON outings(expires);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS limits (
  k TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL
);
