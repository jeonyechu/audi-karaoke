CREATE TABLE IF NOT EXISTS inquiries (
  id TEXT PRIMARY KEY,
  body TEXT NOT NULL,
  phone TEXT,
  wants_call INTEGER NOT NULL DEFAULT 0,
  wants_sms INTEGER NOT NULL DEFAULT 0,
  wants_board INTEGER NOT NULL DEFAULT 0,
  password_hash TEXT,
  reply TEXT,
  state TEXT NOT NULL DEFAULT 'new' CHECK(state IN ('new','handled')),
  created INTEGER NOT NULL,
  updated INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS inquiry_created ON inquiries(created DESC, id DESC);
