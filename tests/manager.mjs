import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { randomBytes, pbkdf2Sync } from "node:crypto";
import fs from "node:fs";
import worker from "../worker/api.mjs";
import {
  files,
  read,
  render,
  pages,
  updateContacts,
} from "../admin/content.mjs";
const db = new DatabaseSync(":memory:");
db.exec(fs.readFileSync("worker/schema.sql", "utf8"));
const password = randomBytes(24).toString("hex"),
  salt = randomBytes(16).toString("hex");
const env = {
  DB: {
    prepare(s) {
      return {
        bind(...args) {
          const q = db.prepare(s);
          return { first: () => q.get(...args), run: () => q.run(...args) };
        },
      };
    },
    batch: (qs) => qs.map((q) => q.run()),
  },
  ORIGIN: "http://localhost",
  PASSWORD_HASH:
    salt +
    ":" +
    pbkdf2Sync(password, salt, 100000, 32, "sha256").toString("hex"),
  BRANCH: "feature/audi-admin",
  GITHUB_TOKEN: crypto.randomUUID(),
};
const base = "a".repeat(40),
  newId = "b".repeat(40);
const original = Object.fromEntries(
  files.map((p) => [p, fs.readFileSync(p, "utf8")]),
);
let head = base;
const versions = { [head]: original };
global.fetch = async (url, opt) => {
  const path = decodeURIComponent(
    new URL(url).pathname.split("audi-karaoke/")[1],
  );
  if (path.startsWith("commits/")) return Response.json({ sha: head });
  if (path === "commits")
    return Response.json(
      Object.keys(versions)
        .reverse()
        .map((sha) => ({
          sha,
          commit: { author: { date: new Date() }, message: "test" },
        })),
    );
  if (path.startsWith("contents/"))
    return Response.json({
      content: Buffer.from(
        versions[new URL(url).searchParams.get("ref")][path.slice(9)],
      ).toString("base64"),
    });
  const input = JSON.parse(opt.body).variables.input;
  assert.equal(input.expectedHeadOid, head);
  const f = { ...versions[head] };
  for (const a of input.fileChanges.additions)
    f[a.path] = Buffer.from(a.contents, "base64").toString();
  head = head === base ? newId : randomBytes(20).toString("hex");
  versions[head] = f;
  return Response.json({
    data: { createCommitOnBranch: { commit: { oid: head } } },
  });
};
let token = "";
async function call(route, body = {}, expected = 200) {
  const res = await worker.fetch(
    new Request("http://localhost/" + route, {
      method: "POST",
      headers: {
        Origin: env.ORIGIN,
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify(body),
    }),
    env,
  );
  const obj = await res.json();
  assert.equal(res.status, expected, obj.error);
  return obj;
}
await call("save", {}, 401);
for (let i = 0; i < 5; i++) await call("login", { password: "" }, 401);
await call("login", { password }, 429);
db.exec("DELETE FROM attempts");
token = (await call("login", { password })).token;
const { f } = await call("load");
const d = read(f);
d.phone = "010-0000-0000";
d.opens = "17:15";
d.weekday = "03:10";
d.notices.ko[0].text = "12:00-15:00";
d.reviews[0].author = "<script>";
await call("save", { data: d, base });
const next = versions[newId];
for (const path of Object.values(pages)) {
  assert(!next[path].includes("4873"));
  assert(next[path].includes("&lt;script&gt;"));
  assert(next[path].includes("17:15-03:10"));
  assert.equal(
    next[path]
      .split('<section id="reviews">')[1]
      .split("<!-- regular-reviews:start")[0],
    original[path]
      .split('<section id="reviews">')[1]
      .split("<!-- regular-reviews:start")[0],
  );
}
assert.deepEqual(
  JSON.parse(next["data/reviews.json"]).reviews,
  JSON.parse(f["data/reviews.json"]).reviews,
);
await call("save", { data: d, base }, 409);
const old = await call("version", { id: base });
await call("save", { data: old, base: newId, restore: base });
assert.deepEqual(read(versions[head]), read(original));
assert.equal((await call("history")).length, 3);
await call("logout");
await call("load", {}, 401);
token = (await call("login", { password })).token;
db.exec("UPDATE sessions SET expiry=0");
await call("load", {}, 401);
console.log(
  "Session, lockout, HTML, Google preservation, conflict and restore passed",
);
