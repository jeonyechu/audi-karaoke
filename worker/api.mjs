import { publicInquiry, adminInquiry, expireInquiries } from "./inquiries.mjs";
const enc = new TextEncoder();
const hex = (bytes) =>
  Array.from(new Uint8Array(bytes), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
const digest = (s) => crypto.subtle.digest("SHA-256", enc.encode(s)).then(hex);
const fingerprintOf = (text) => digest(text.normalize("NFKC").toLowerCase().replace(/\s/g, ""));
async function readJson(req) {
  const declared = req.headers.get("Content-Length");
  if (declared !== null && (!/^\d+$/.test(declared) || Number(declared) > 12000)) reject(413);
  if (!req.body) reject(400);
  const reader = req.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 12000) { await reader.cancel(); reject(413); }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    return JSON.parse(new TextDecoder("utf-8", {fatal:true}).decode(bytes));
  } catch (e) {
    if (e.status) throw e;
    reject(400);
  }
}
function reject(status) {
  throw Object.assign(Error(), { status });
}
function clean(s, n) {
  if (typeof s !== "string" || !s.trim() || s.length > n || s.includes("\0"))
    reject(400);
  return s.trim();
}
async function handle(req, env, path, headers) {
  const now = Date.now();
  const db = (sql, ...args) => env.DB.prepare(sql).bind(...args);
  const query = async (...args) => (await db(...args).all()).results;
  if (path === "/api/reviews" && req.method === "GET") {
    const params = new URL(req.url).searchParams;
    // Keep the old array response for existing clients during deployment.
    if (!params.has("limit") && !params.has("cursor")) return query(
      "SELECT author,rating,body AS text FROM guest_reviews WHERE state='published' ORDER BY created DESC,id DESC LIMIT 100"
    );
    const limit = Math.min(50, Math.max(1, Number(params.get("limit")) || 20));
    if (!Number.isSafeInteger(limit)) reject(400);
    let cursor = null;
    if (params.has("cursor")) {
      try {
        cursor = JSON.parse(atob(params.get("cursor")));
        if (!Array.isArray(cursor) || cursor.length !== 2 ||
            !Number.isSafeInteger(cursor[0]) || typeof cursor[1] !== "string" ||
            !/^[a-zA-Z0-9_-]{1,64}$/.test(cursor[1])) reject(400);
      } catch { reject(400); }
    }
    const rows = cursor
      ? await query("SELECT id,created,author,rating,body AS text FROM guest_reviews WHERE state='published' AND (created<? OR (created=? AND id<?)) ORDER BY created DESC,id DESC LIMIT ?", cursor[0], cursor[0], cursor[1], limit+1)
      : await query("SELECT id,created,author,rating,body AS text FROM guest_reviews WHERE state='published' ORDER BY created DESC,id DESC LIMIT ?", limit+1);
    const more = rows.length > limit;
    const page = rows.slice(0, limit);
    const last = page[page.length-1];
    return {reviews: page.map(({author,rating,text}) => ({author,rating,text})),
      nextCursor: more ? btoa(JSON.stringify([last.created,last.id])) : null};
  }
  if (path === "/api/session" && req.method === "GET") {
    const token = req.headers.get("Cookie")?.split(/; */).find(c => c.startsWith("__Host-audi="))?.slice("__Host-audi=".length);
    if (!token || !env.PASSWORD_HASH) return {authenticated:false};
    const id = await digest("audi-review:" + token + env.PASSWORD_HASH);
    const row = await db("SELECT expiry FROM sessions WHERE id=? AND expiry>?", id, now).first();
    return {authenticated:!!row, expires:row?.expiry || null};
  }
  if (
    req.method !== "POST" ||
    req.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/json"
  )
    reject(405);
  if (!/^[a-f0-9]{48}:[a-f0-9]{64}$/.test(env.PASSWORD_HASH || "")) reject(503);
  const input = await readJson(req);
  if (!input || typeof input !== "object") reject(400);
  const key = await digest(
    path + env.PASSWORD_HASH + (req.headers.get("CF-Connecting-IP") || "local"),
  );
  async function limit(max, ms) {
    const { count } = await db(
      "INSERT INTO attempts VALUES (?,1,?) ON CONFLICT(ip) DO UPDATE SET count=CASE WHEN expiry<=? THEN 1 ELSE count+1 END, expiry=CASE WHEN expiry<=? THEN excluded.expiry ELSE expiry END RETURNING count",
      key,
      now + ms,
      now,
      now,
    ).first();
    if (count > max) reject(429);
    if (count === 1) await db("DELETE FROM attempts WHERE expiry<?", now).run();
  }
  function fields() {
    const author = clean(input.author, 30),
      text = clean(input.text, 1000);
    if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5)
      reject(400);
    return [author, input.rating, text];
  }
  if (path === "/api/reviews") {
    await limit(4, 3600000);
    const [author, rating, text] = fields();
    if (
      input.website ||
      input.consent !== true ||
      /https?:|www\.|<[^>]+>/i.test(author + text)
    )
      reject(400);
    const fp = await fingerprintOf(text);
    const result = await db(
      "INSERT INTO guest_reviews(id,author,rating,body,created,fingerprint) SELECT ?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM guest_reviews WHERE fingerprint=? AND created>?)",
      crypto.randomUUID(),
      author,
      rating,
      text,
      now,
      fp,
      fp,
      now - 86400000,
    ).run();
    if (!result.meta.changes) reject(409);
    return { state: "pending" };
  }
  const cookie = "__Host-audi=";
  function setCookie(value, expires = now + 1800000) {
    headers.set(
      "Set-Cookie",
      cookie + value + "; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=" +
        (value ? Math.max(0, Math.ceil((expires - now) / 1000)) : 0),
    );
    if (value) headers.set("X-Session-Expires", String(expires));
  }
  const sessionId = (token) =>
    digest("audi-review:" + token + env.PASSWORD_HASH);
  if (path === "/api/login") {
    await limit(5, 900000);
    const [salt, expected] = env.PASSWORD_HASH.split(":");
    const password = clean(input.password, 256);
    const k = await crypto.subtle.importKey(
      "raw",
      enc.encode(password),
      "PBKDF2",
      false,
      ["deriveBits"],
    );
    const actual = hex(
      await crypto.subtle.deriveBits(
        {
          name: "PBKDF2",
          hash: "SHA-256",
          iterations: 100000,
          salt: enc.encode(salt),
        },
        k,
        256,
      ),
    );
    if (
      !crypto.subtle.timingSafeEqual(enc.encode(actual), enc.encode(expected))
    )
      reject(401);
    const remembered = input.remember === true;
    const expires = now + (remembered ? 365 * 86400000 : 1800000);
    const token = (remembered ? "r" : "s") + hex(crypto.getRandomValues(new Uint8Array(32)));
    await env.DB.batch([
      db("DELETE FROM attempts WHERE ip=?", key),
      db("DELETE FROM sessions WHERE expiry<=?", now),
      db(
        "INSERT INTO sessions VALUES (?,?)",
        await sessionId(token),
        expires,
      ),
    ]);
    setCookie(token, expires);
    return {};
  }
  const token = req.headers
    .get("Cookie")
    ?.split(/; */)
    .find((c) => c.startsWith(cookie))
    ?.slice(cookie.length);
  if (!token) reject(401);
  const id = await sessionId(token);
  if (path === "/api/logout") {
    await db("DELETE FROM sessions WHERE id=?", id).run();
    setCookie("");
    return {};
  }
  const active = await db(
    "UPDATE sessions SET expiry=? WHERE id=? AND expiry>? RETURNING expiry",
    now + (token.startsWith("r") ? 365 * 86400000 : 1800000), id, now
  ).first();
  if (!active) reject(401);
  setCookie(token, active.expiry);
  if (path.startsWith("/api/inquiries/admin/")) return adminInquiry(env, path, input);
  if (path === "/api/create") {
    const [author, rating, text] = fields();
    if (!["pending", "published", "hidden"].includes(input.state) || input.consent !== true)
      reject(400);
    const fingerprint = await fingerprintOf(text);
    const result = await db(
      "INSERT INTO guest_reviews(id,author,rating,body,state,created,fingerprint) SELECT ?,?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM guest_reviews WHERE fingerprint=? AND created>?)",
      crypto.randomUUID(), author, rating, text, input.state, now, fingerprint, fingerprint, now-86400000
    ).run();
    if (!result.meta.changes) reject(409);
    return { state: input.state };
  }
  if (path === "/api/list") {
    if (!["pending", "published", "hidden"].includes(input.state)) reject(400);
    const offset =
      Number.isSafeInteger(input.offset) && input.offset >= 0
        ? input.offset
        : 0;
    return query(
      "SELECT id,author,rating,body AS text,created,version FROM guest_reviews WHERE state=? ORDER BY created DESC,id DESC LIMIT 21 OFFSET ?",
      input.state,
      offset,
    );
  }
  const ref = [clean(input.id, 64), input.version];
  if (!Number.isSafeInteger(input.version)) reject(400);
  let change;
  if (path === "/api/delete")
    change = db("DELETE FROM guest_reviews WHERE id=? AND version=?", ...ref);
  else if (path === "/api/edit") {
    const [author, rating, body] = fields();
    const fp = await fingerprintOf(body);
    change = db(
      "UPDATE guest_reviews SET author=?,rating=?,body=?,fingerprint=?,version=version+1 WHERE id=? AND version=? AND NOT EXISTS (SELECT 1 FROM guest_reviews WHERE id<>? AND fingerprint=? AND created>?)",
      author, rating, body, fp, ...ref,ref[0],fp,now-86400000
    );
  }
  else if (path === "/api/publish" || path === "/api/hide")
    change = db(
      "UPDATE guest_reviews SET state=?,version=version+1 WHERE id=? AND version=?",
      path === "/api/publish" ? "published" : "hidden",
      ...ref,
    );
  else reject(404);
  if (!(await change.run()).meta.changes) {
    const current=await db("SELECT version FROM guest_reviews WHERE id=?",ref[0]).first();
    if (!current) reject(404);
    if(path==="/api/edit"&&current.version===input.version)throw Object.assign(Error(),{status:409,code:"duplicate"});
    reject(409);
  }
  return {};
}
export default {
  async scheduled(event, env) {
    await expireInquiries(env, event.scheduledTime);
  },
  async fetch(req, env) {
    const url = new URL(req.url),
      origin = req.headers.get("Origin");
    const guest = url.pathname === "/api/reviews";
    const headers = new Headers({
      "Cache-Control": "no-store",
      Vary: "Origin",
      "X-Content-Type-Options": "nosniff",
    });
    if (["/api/inquiries/create", "/api/inquiries/lookup", "/api/inquiries/delete", "/api/inquiries/edit", "/api/inquiries/list"].includes(url.pathname)) {
      if (origin !== env.SITE && origin !== url.origin) return new Response(null, {status:403});
      headers.set("Access-Control-Allow-Origin", origin);
      headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
      headers.set("Access-Control-Allow-Headers", "Content-Type");
      if (req.method === "OPTIONS") return new Response(null, {status:204,headers});
      try {
        if (req.method !== "POST" || req.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/json") reject(405);
        const input = await readJson(req);
        if (!input || typeof input !== "object") reject(400);
        return Response.json(await publicInquiry(req, env, url.pathname, input), {headers});
      } catch (e) {
        return Response.json({error:true}, {headers,status:e.status || 500});
      }
    }
    if (
      !(url.pathname === "/api/session" && req.method === "GET" && !origin) &&
      origin !== url.origin &&
      !(
        guest &&
        (origin === env.SITE ||
          (!origin && req.method === "GET"))
      )
    )
      return new Response(null, { status: 403 });
    if (guest && origin) {
      headers.set("Access-Control-Allow-Origin", origin);
      headers.set("Access-Control-Allow-Headers", "Content-Type");
      headers.set("Access-Control-Allow-Methods", "GET, POST");
    }
    if (req.method === "OPTIONS")
      return new Response(null, { headers, status: 204 });
    try {
      return Response.json(await handle(req, env, url.pathname, headers), {
        headers,
      });
    } catch (e) {
      return Response.json(
        { error: true, code: e.code==="duplicate"?"duplicate":undefined },
        { headers, status: e.status || 500 },
      );
    }
  },
};

