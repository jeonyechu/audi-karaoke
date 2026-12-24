const enc = new TextEncoder();
const hex = (v) =>
  Array.from(new Uint8Array(v), (x) => x.toString(16).padStart(2, "0")).join(
    "",
  );
const fail = (status) => {
  throw Object.assign(Error(), { status });
};
const sha = async (s) =>
  hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
const clean = (s, max) => {
  if (typeof s !== "string" || !s.trim() || s.length > max || s.includes("\0"))
    fail(400);
  return s.trim();
};
const sql = (env, q, ...args) => env.DB.prepare(q).bind(...args);
async function derive(password, salt) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  return hex(
    await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        hash: "SHA-256",
        salt: enc.encode(salt),
        iterations: 100000,
      },
      key,
      256,
    ),
  );
}
async function rate(env, req, action, max, period) {
  const now = Date.now();
  const key = await sha(
    "inquiry:" +
      action +
      ":" +
      env.PASSWORD_HASH +
      ":" +
      (req.headers.get("CF-Connecting-IP") || "local"),
  );
  const row = await sql(
    env,
    "INSERT INTO attempts(ip,count,expiry) VALUES (?,1,?) ON CONFLICT(ip) DO UPDATE SET count=CASE WHEN expiry<=? THEN 1 ELSE count+1 END,expiry=CASE WHEN expiry<=? THEN excluded.expiry ELSE expiry END RETURNING count",
    key,
    now + period,
    now,
    now,
  ).first();
  if (row.count === 1) {
    await sql(env, "DELETE FROM attempts WHERE expiry<=?", now).run();
    await sql(env, "DELETE FROM inquiry_limits WHERE expiry<=?", now).run();
  }
  if (row.count > max) fail(429);
}
// Reserve a lookup slot before deriving the verifier. Denied attempts never
// extend either the backoff or the fixed 15-minute observation window.
async function reserve(env, id, now) {
  const slot = await sql(
    env,
    `INSERT INTO inquiry_limits VALUES (?,1,0,?)
 ON CONFLICT(post) DO UPDATE SET
 failures=CASE WHEN expiry<=? THEN 1 ELSE failures+1 END,
 retry=CASE WHEN expiry<=? OR failures<2 THEN 0 ELSE ?+min(60000,2000 << min(failures-2,5)) END,
 expiry=CASE WHEN expiry<=? THEN excluded.expiry ELSE expiry END
 WHERE retry<=? OR expiry<=? RETURNING failures`,
    id,
    now + 900000,
    now,
    now,
    now,
    now,
    now,
    now,
  ).first();
  if (!slot) fail(429);
}
// Only an authorized, nonblank reply is a board answer, including legacy rows.
const statusSQL = `CASE WHEN wants_board=1 AND length(trim(coalesce(reply,''),char(9)||char(10)||char(13)||' '))>0
 THEN 'answered' WHEN state='handled' THEN 'handled' ELSE 'new' END AS status`;
const visibleReply = "CASE WHEN wants_board=1 THEN reply END AS reply";
export async function publicInquiry(req, env, path, input) {
  if (!/^[a-f0-9]{48}:[a-f0-9]{64}$/.test(env.PASSWORD_HASH || "")) fail(503);
  const now = Date.now();
  if (path === "/api/inquiries/list") {
    await rate(env, req, "list", 120, 60000);
    const offset =
      Number.isSafeInteger(input.offset) && input.offset >= 0
        ? input.offset
        : 0;
    if (
      input.search !== undefined &&
      (typeof input.search !== "string" ||
        input.search.length > 30 ||
        input.search.includes("\0"))
    )
      fail(400);
    const search = (input.search || "").trim();
    const r = await sql(
      env,
      `SELECT id,nickname,created,state,${statusSQL} FROM inquiries WHERE nickname IS NOT NULL AND (? = '' OR instr(lower(nickname),lower(?)) > 0) ORDER BY created DESC,id DESC LIMIT 21 OFFSET ?`,
      search,
      search,
      offset,
    ).all();
    return { rows: r.results.slice(0, 20), more: r.results.length > 20 };
  }
  if (path === "/api/inquiries/create") {
    if (input.website || input.listConsent !== true || input.consent !== true)
      fail(400);
    const body = clean(input.body, 2000),
      nickname = clean(input.nickname, 30);
    const call = input.call === true,
      sms = input.sms === true,
      board = input.board === true;
    if (!call && !sms && !board) fail(400);
    const phone = call || sms ? clean(input.phone, 25) : null;
    if (
      phone &&
      (!/^\+?[0-9 ()-]+$/.test(phone) ||
        !/^\d{8,15}$/.test(phone.replace(/\D/g, "")))
    )
      fail(400);
    const password = clean(input.password, 128);
    if (!/^[0-9]{6}$/.test(password)) fail(400);
    // Older cached clients have no UUID. They still get short-term deduplication.
    const key = input.requestKey ?? crypto.randomUUID();
    if (
      typeof key !== "string" ||
      !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(key)
    )
      fail(400);
    const normalize = (s) =>
      s.normalize("NFKC").toLowerCase().replace(/\s+/g, "");
    const fingerprint = await sha(
      JSON.stringify([
        env.PASSWORD_HASH,
        normalize(nickname),
        normalize(body),
        phone?.replace(/\D/g, ""),
        call,
        sms,
        board,
      ]),
    );
    const digest = await sha(
      JSON.stringify([
        env.PASSWORD_HASH,
        key,
        body,
        nickname,
        phone,
        call,
        sms,
        board,
        password,
      ]),
    );
    async function replay() {
      const r = await sql(
        env,
        "SELECT id,request_digest FROM inquiries WHERE request_key=?",
        key,
      ).first();
      if (r && r.request_digest !== digest) fail(409);
      return r && { id: r.id };
    }
    const previous = await replay();
    if (previous) return previous;
    await rate(env, req, "create", 6, 3600000);
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    const hash = salt + ":" + (await derive(password, salt));
    const id = crypto.randomUUID();
    const result = await sql(
      env,
      `INSERT INTO inquiries(id,nickname,body,phone,wants_call,wants_sms,wants_board,password_hash,created,updated,request_key,request_digest,fingerprint)
      SELECT ?,?,?,?,?,?,?,?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM inquiries WHERE fingerprint=? AND created>?)
      ON CONFLICT(request_key) DO NOTHING`,
      id,
      nickname,
      body,
      phone,
      +call,
      +sms,
      +board,
      hash,
      now,
      now,
      key,
      digest,
      fingerprint,
      fingerprint,
      now - 120000,
    ).run();
    if (result.meta.changes) return { id };
    return (await replay()) || fail(409);
  }
  if (path === "/api/inquiries/lookup" || path === "/api/inquiries/delete" || path === "/api/inquiries/edit") {
    await rate(env, req, "lookup", 15, 900000);
    const id = clean(input.id, 36),
      password = clean(input.password, 128);
    if (!/^[0-9]{6}$/.test(password)) fail(400);
    if (!/^[0-9a-f-]{36}$/.test(id)) fail(404);
    const row = await sql(
      env,
      `SELECT nickname,body,phone,wants_call,wants_sms,wants_board,version,${visibleReply},password_hash,state,created,${statusSQL} FROM inquiries WHERE id=?`,
      id,
    ).first();
    if (!row?.password_hash) fail(404);
    await reserve(env, id, now);
    const [salt, expected] = row.password_hash.split(":");
    const actual = await derive(password, salt);
    if (
      actual.length !== expected?.length ||
      !crypto.subtle.timingSafeEqual(enc.encode(actual), enc.encode(expected))
    )
      fail(401);
    if (path === "/api/inquiries/edit") {
      const nickname = clean(input.nickname, 30);
      const body = clean(input.body, 2000);
      if (!Number.isSafeInteger(input.version) || input.version < 1) fail(400);
      const normalize = (s) => s.normalize("NFKC").toLowerCase().replace(/\s+/g, "");
      const fingerprint = await sha(JSON.stringify([
        env.PASSWORD_HASH, normalize(nickname), normalize(body),
        row.phone?.replace(/\D/g, ""), !!row.wants_call, !!row.wants_sms, !!row.wants_board,
      ]));
      const result = await sql(env,
        `UPDATE inquiries SET nickname=?,body=?,fingerprint=?,updated=?,version=version+1
         WHERE id=? AND password_hash=? AND version=?
         AND NOT EXISTS (SELECT 1 FROM inquiries other WHERE other.id<>? AND other.fingerprint=? AND other.created>?)`,
        nickname, body, fingerprint, now, id, row.password_hash, input.version,
        id, fingerprint, now - 120000,
      ).run();
      if (!result.meta.changes) fail(409);
      await sql(env, "DELETE FROM inquiry_limits WHERE post=?", id).run();
      return { updated: true };
    }
    if (path === "/api/inquiries/delete") {
      const deleted = await sql(env, "DELETE FROM inquiries WHERE id=? AND password_hash=?", id, row.password_hash).run();
      if (!deleted.meta.changes) fail(404);
      await sql(env, "DELETE FROM inquiry_limits WHERE post=?", id).run();
      return { deleted: true };
    }
    await sql(env, "DELETE FROM inquiry_limits WHERE post=?", id).run();
    return {
      nickname: row.nickname,
      version: row.version,
      body: row.body,
      reply: row.status === "answered" ? row.reply : null,
      state: row.state,
      status: row.status,
      created: row.created,
    };
  }
  fail(404);
}
export async function adminInquiry(env, path, input) {
  if (path === "/api/inquiries/admin/list") {
    const offset =
      Number.isSafeInteger(input.offset) && input.offset >= 0
        ? input.offset
        : 0;
    return (
      await sql(
        env,
        `SELECT id,nickname,body,(phone IS NOT NULL AND length(phone)>0) AS has_phone,wants_call,wants_sms,wants_board,completed_at,${visibleReply},state,created,updated,version,${statusSQL} FROM inquiries ORDER BY created DESC,id DESC LIMIT 21 OFFSET ?`,
        offset,
      ).all()
    ).results;
  }
  const id = clean(input.id, 36),
    version = input.version;
  if (
    !/^[0-9a-f-]{36}$/.test(id) ||
    !Number.isSafeInteger(version) ||
    version < 1
  )
    fail(400);
  const ref = [id, version];
  if (path === "/api/inquiries/admin/contact") {
    const row = await sql(env, "SELECT phone,wants_call,wants_sms,version FROM inquiries WHERE id=?", id).first();
    if (!row) fail(404);
    if (row.version !== version) fail(409);
    if (!row.phone || (!row.wants_call && !row.wants_sms)) fail(400);
    return { phone: row.phone };
  }
  let statement;
  if (path === "/api/inquiries/admin/reply") {
    const reply = clean(input.reply, 2000);
    statement = sql(
      env,
      "UPDATE inquiries SET reply=?,state='handled',updated=?,completed_at=coalesce(completed_at,?),version=version+1 WHERE id=? AND version=? AND wants_board=1",
      reply,
      Date.now(),
      Date.now(),
      ...ref,
    );
  } else if (path === "/api/inquiries/admin/handled") {
    statement = sql(
      env,
      "UPDATE inquiries SET state='handled',updated=?,completed_at=coalesce(completed_at,?),version=version+1 WHERE id=? AND version=? AND (wants_call=1 OR wants_sms=1)",
      Date.now(),
      Date.now(),
      ...ref,
    );
  } else if (path === "/api/inquiries/admin/delete") {
    statement = sql(
      env,
      "DELETE FROM inquiries WHERE id=? AND version=?",
      ...ref,
    );
  } else fail(404);
  if (!(await statement.run()).meta.changes) {
    const row = await sql(
      env,
      "SELECT version FROM inquiries WHERE id=?",
      id,
    ).first();
    if (!row) fail(404);
    fail(row.version === version ? 400 : 409);
  }
  return {};
}

export async function expireInquiries(env, now = Date.now()) {
  // Only completed inquiries with a known completion time are eligible.
  return sql(env, "DELETE FROM inquiries WHERE state='handled' AND retention_hold=0 AND completed_at IS NOT NULL AND completed_at<=?", now - 90 * 86400000).run();
}
