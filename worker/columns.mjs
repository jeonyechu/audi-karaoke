export function missingColumns(cols) {
  const required = {
    nickname: "TEXT",
    version: "INTEGER NOT NULL DEFAULT 1",
    request_key: "TEXT",
    request_digest: "TEXT",
    fingerprint: "TEXT",
    completed_at: "INTEGER",
    retention_hold: "INTEGER NOT NULL DEFAULT 0",
  };
  return Object.entries(required)
    .filter(([k]) => !cols.has(k))
    .map(
      ([k, type]) => "ALTER TABLE inquiries ADD COLUMN " + k + " " + type + ";",
    );
}
