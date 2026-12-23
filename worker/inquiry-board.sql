CREATE INDEX IF NOT EXISTS inquiry_board_created ON inquiries(created DESC,id DESC) WHERE nickname IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS inquiry_key ON inquiries(request_key);
CREATE INDEX IF NOT EXISTS inquiry_duplicate ON inquiries(fingerprint,created);
CREATE TABLE IF NOT EXISTS inquiry_limits (
  post TEXT PRIMARY KEY, failures INTEGER NOT NULL, retry INTEGER NOT NULL, expiry INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS inquiry_limit_expiry ON inquiry_limits(expiry);

-- Preserve the original completion time when upgrading existing records.
UPDATE inquiries SET completed_at=updated
 WHERE state='handled' AND completed_at IS NULL AND updated>0;
CREATE INDEX IF NOT EXISTS inquiry_retention ON inquiries(completed_at)
 WHERE state='handled' AND retention_hold=0;
