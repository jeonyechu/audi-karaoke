import { readFileSync } from "node:fs";
const { regularReviews = [] } = JSON.parse(
  readFileSync(new URL("../data/reviews.json", import.meta.url)),
);
const data = JSON.stringify(regularReviews).replaceAll("'", "''");
// One-time marker: never re-create removed or hidden reviews on redeploy.
console.log(`INSERT OR IGNORE INTO guest_reviews(id,author,rating,body,state,created)
SELECT 'legacy-' || key,json_extract(value,'$.author'),json_extract(value,'$.rating'),json_extract(value,'$.text'),'published',-key
FROM json_each('${data}') WHERE NOT EXISTS(SELECT 1 FROM guest_imports WHERE name='initial');
INSERT OR IGNORE INTO guest_imports VALUES ('initial');`);
