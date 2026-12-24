const inquiryColumns = {
  nickname: "TEXT",
  version: "INTEGER NOT NULL DEFAULT 1",
  request_key: "TEXT",
  request_digest: "TEXT",
  fingerprint: "TEXT",
  completed_at: "INTEGER",
  retention_hold: "INTEGER NOT NULL DEFAULT 0",
};

const reviewColumns = {
  version: "INTEGER NOT NULL DEFAULT 1",
  fingerprint: "TEXT",
};

function missing(cols, required, table) {
  return Object.entries(required)
    .filter(([k]) => !cols.has(k))
    .map(
      ([k, type]) => "ALTER TABLE " + table + " ADD COLUMN " + k + " " + type + ";",
    );
}

export function missingColumns(cols) {
  return missing(cols, inquiryColumns, "inquiries");
}

export function missingReviewColumns(cols) {
  return missing(cols, reviewColumns, "guest_reviews");
}
