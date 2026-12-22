CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, expiry INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS attempts (ip TEXT PRIMARY KEY, count INTEGER NOT NULL, expiry INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS guest_reviews (
 id TEXT PRIMARY KEY,
 author TEXT NOT NULL CHECK(length(author) BETWEEN 1 AND 30),
 rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
 body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 1000),
 state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','published','hidden')),
 created INTEGER NOT NULL,
 version INTEGER NOT NULL DEFAULT 1,
 fingerprint TEXT
);
CREATE INDEX IF NOT EXISTS guest_status ON guest_reviews(state,created DESC);
CREATE INDEX IF NOT EXISTS guest_duplicate ON guest_reviews(fingerprint,created);
CREATE INDEX IF NOT EXISTS session_expiry ON sessions(expiry);
CREATE INDEX IF NOT EXISTS attempt_expiry ON attempts(expiry);
CREATE TABLE IF NOT EXISTS guest_imports (name TEXT PRIMARY KEY);
