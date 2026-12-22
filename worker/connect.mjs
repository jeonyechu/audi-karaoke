import { readFileSync, writeFileSync } from "node:fs";
const origin = process.argv[2];
if (!/^https:\/\/audi-manager\.[a-z0-9-]+\.workers\.dev$/.test(origin))
  throw Error("Worker URL 확인 필요");
const file = new URL("../assets/js/audi.js", import.meta.url);
const before = readFileSync(file, "utf8");
const marker = /var reviewOrigin = '[^']*';/;
if (!marker.test(before)) throw Error("연결 설정 위치 확인 필요");
writeFileSync(
  file,
  before.replace(marker, "var reviewOrigin = '" + origin + "';"),
);
console.log("관리자 주소", origin + "/admin/");
// After successful import, do not serve a stale public copy of moderated cards.
const dataFile = new URL("../data/reviews.json", import.meta.url);
const reviews = JSON.parse(readFileSync(dataFile, "utf8"));
delete reviews.regularReviews;
writeFileSync(dataFile, JSON.stringify(reviews, null, 2) + "\n");
