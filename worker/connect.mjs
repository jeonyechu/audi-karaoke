import { readFileSync, writeFileSync } from "node:fs";

const origin = process.argv[2];
if (!/^https:\/\/audi-manager\.[a-z0-9-]+\.workers\.dev$/.test(origin))
  throw Error("Worker URL 확인 필요");

const files = [
  "assets/js/audi.js", "assets/js/inquiry.js",
  "index.html", "en/index.html", "ja/index.html", "zh/index.html",
];
const pattern = /https:\/\/audi-manager\.[a-z0-9-]+\.workers\.dev/g;
const updates = files.map((name) => {
  const file = new URL("../" + name, import.meta.url);
  const before = readFileSync(file, "utf8");
  if (!before.match(pattern)) throw Error("Worker 주소 확인 필요: " + name);
  return { file, text: before.replace(pattern, origin) };
});
for (const { file, text } of updates) writeFileSync(file, text);
console.log("관리자 주소", origin + "/admin/");
