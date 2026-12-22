// A pending-only connectivity probe. Never publish a synthetic review.
import { randomUUID } from "node:crypto";
import { setTimeout as pause } from "node:timers/promises";
const url = process.argv[2];
if (
  !/^https:\/\/audi-manager\.[a-z0-9-]+\.workers\.dev$/.test(url) &&
  url !== "http://127.0.0.1:8765"
)
  throw Error("Worker URL 오류");
const website = url.startsWith("https:")
  ? "https://jeonyechu.github.io"
  : "http://127.0.0.1:8764";
let password = "",
  cookie = "";
for await (const chunk of process.stdin) password += chunk;
const probe = randomUUID();
async function call(path, data, origin = url) {
  const headers = { Origin: origin };
  if (data) headers["Content-Type"] = "application/json";
  if (origin === url && cookie) headers.Cookie = cookie;
  const r = await fetch(url + "/api/" + path, {
    method: data ? "POST" : "GET",
    headers,
    redirect: "error",
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw Error(path + " HTTP " + r.status);
  if (
    origin === website &&
    r.headers.get("access-control-allow-origin") !== website
  )
    throw Error("CORS");
  if (r.headers.has("set-cookie"))
    cookie = r.headers.get("set-cookie").split(";")[0];
  return r.json();
}
for (let i = 0; i < 6; i++) {
  try {
    await call("login", { password });
    break;
  } catch (err) {
    if (i === 5 || /401|429/.test(err.message)) throw err;
    await pause(5000);
  }
}
password = "";
let row;
try {
  await call(
    "reviews",
    { author: "연결 점검", rating: 3, text: probe, consent: true },
    website,
  );
  row = (await call("list", { state: "pending" })).find(
    (r) => r.text === probe,
  );
  if (!row) throw Error("대기 목록 확인 필요");
  if ((await call("reviews", undefined, website)).some((r) => r.text === probe))
    throw Error("승인 대기 노출 오류");
} finally {
  try {
    if (row) await call("delete", { id: row.id, version: row.version });
  } finally {
    await call("logout", {});
  }
}
console.log(
  "로그인, D1 접수, 승인 대기, 공개 차단, 점검 데이터 삭제 및 로그아웃 확인",
);
