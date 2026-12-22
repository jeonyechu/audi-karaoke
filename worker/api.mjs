const enc = new TextEncoder();
const hex = (bytes) =>
  Array.from(new Uint8Array(bytes), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
const digest = (s) => crypto.subtle.digest("SHA-256", enc.encode(s)).then(hex);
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
    return query(
      "SELECT author,rating,body AS text FROM guest_reviews WHERE state='published' ORDER BY created DESC LIMIT 100",
    );
  }
  if (
    req.method !== "POST" ||
    req.headers.get("Content-Type") !== "application/json"
  )
    reject(405);
  if (!/^[a-f0-9]{48}:[a-f0-9]{64}$/.test(env.PASSWORD_HASH || "")) reject(503);
  const size = Number(req.headers.get("Content-Length"));
  if (!size || size > 12000) reject(413);
  let input;
  try {
    input = await req.json();
  } catch {
    reject(400);
  }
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
    const fp = await digest(
      text.normalize("NFKC").toLowerCase().replace(/\s/g, ""),
    );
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
    const expires = now + (remembered ? 30 * 86400000 : 1800000);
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
    "UPDATE sessions SET expiry=CASE WHEN ?=1 THEN expiry ELSE ? END WHERE id=? AND expiry>? RETURNING expiry",
    token.startsWith("r") ? 1 : 0, now + 1800000, id, now
  ).first();
  if (!active) reject(401);
  setCookie(token, active.expiry);
  if (path === "/api/create") {
    const [author, rating, text] = fields();
    if (!["pending", "published", "hidden"].includes(input.state) || input.consent !== true)
      reject(400);
    const fingerprint = await digest(text.normalize("NFKC").toLowerCase().replace(/\s/g, ""));
    await db(
      "INSERT INTO guest_reviews(id,author,rating,body,state,created,fingerprint) VALUES (?,?,?,?,?,?,?)",
      crypto.randomUUID(), author, rating, text, input.state, now, fingerprint
    ).run();
    return { state: input.state };
  }
  if (path === "/api/list") {
    if (!["pending", "published", "hidden"].includes(input.state)) reject(400);
    const offset =
      Number.isSafeInteger(input.offset) && input.offset >= 0
        ? input.offset
        : 0;
    return query(
      "SELECT id,author,rating,body AS text,created,version FROM guest_reviews WHERE state=? ORDER BY created DESC LIMIT 21 OFFSET ?",
      input.state,
      offset,
    );
  }
  const ref = [clean(input.id, 64), input.version];
  if (!Number.isSafeInteger(input.version)) reject(400);
  let change;
  if (path === "/api/delete")
    change = db("DELETE FROM guest_reviews WHERE id=? AND version=?", ...ref);
  else if (path === "/api/edit")
    change = db(
      "UPDATE guest_reviews SET author=?,rating=?,body=?,version=version+1 WHERE id=? AND version=?",
      ...fields(),
      ...ref,
    );
  else if (path === "/api/publish" || path === "/api/hide")
    change = db(
      "UPDATE guest_reviews SET state=?,version=version+1 WHERE id=? AND version=?",
      path === "/api/publish" ? "published" : "hidden",
      ...ref,
    );
  else reject(404);
  if (!(await change.run()).meta.changes) reject(409);
  return {};
}
export default {
  async fetch(req, env) {
    const url = new URL(req.url),
      origin = req.headers.get("Origin");
    const guest = url.pathname === "/api/reviews";
    const headers = new Headers({
      "Cache-Control": "no-store",
      Vary: "Origin",
      "X-Content-Type-Options": "nosniff",
    });
    if (
      origin !== url.origin &&
      !(
        guest &&
        (origin === env.SITE ||
          origin === "http://127.0.0.1:8764" ||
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
        { error: true },
        { headers, status: e.status || 500 },
      );
    }
  },
};
