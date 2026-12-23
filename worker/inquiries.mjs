const enc = new TextEncoder();
const hex = (v) => Array.from(new Uint8Array(v), x => x.toString(16).padStart(2,"0")).join("");
const fail = (status) => { throw Object.assign(Error(), {status}); };
const sha = async (s) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
const clean = (s, max) => {
  if (typeof s !== "string" || !s.trim() || s.length > max || s.includes("\0")) fail(400);
  return s.trim();
};
const sql = (env, q, ...args) => env.DB.prepare(q).bind(...args);
async function derive(password, salt) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({name:"PBKDF2", hash:"SHA-256", salt:enc.encode(salt), iterations:100000}, key, 256));
}
async function rate(env, req, action, max, period) {
  const now = Date.now();
  const key = await sha("inquiry:" + action + ":" + env.PASSWORD_HASH + ":" + (req.headers.get("CF-Connecting-IP") || "local"));
  const row = await sql(env,
    "INSERT INTO attempts(ip,count,expiry) VALUES (?,1,?) ON CONFLICT(ip) DO UPDATE SET count=CASE WHEN expiry<=? THEN 1 ELSE count+1 END,expiry=CASE WHEN expiry<=? THEN excluded.expiry ELSE expiry END RETURNING count",
    key, now+period, now, now).first();
  if (row.count > max) fail(429);
}
export async function publicInquiry(req, env, path, input) {
  if (!env.PASSWORD_HASH) fail(503);
  if (path === "/api/inquiries/list") {
    await rate(env, req, "list", 120, 60000);
    const offset = Number.isSafeInteger(input.offset) && input.offset >= 0 ? input.offset : 0;
    if (input.search !== undefined && (typeof input.search !== "string" || input.search.length > 30 || input.search.includes("\0"))) fail(400);
    const search = (input.search || "").trim();
    const r = await sql(env, "SELECT id,nickname,created,state FROM inquiries WHERE nickname IS NOT NULL AND (? = '' OR instr(lower(nickname),lower(?)) > 0) ORDER BY created DESC,id DESC LIMIT 21 OFFSET ?", search, search, offset).all();
    return {rows:r.results.slice(0,20), more:r.results.length > 20};
  }
  if (path === "/api/inquiries/create") {
    await rate(env, req, "create", 6, 3600000);
    const body = clean(input.body, 2000), nickname = clean(input.nickname, 30);
    if (input.listConsent !== true) fail(400);
    const call = input.call === true, sms = input.sms === true, board = input.board === true;
    if ((!call && !sms && !board) || input.consent !== true) fail(400);
    let phone = null, passwordHash = null;
    if (call || sms) {
      phone = clean(input.phone, 25);
      if (!/^\+?[0-9 ()-]+$/.test(phone) || phone.replace(/\D/g,"").length < 8 || phone.replace(/\D/g,"").length > 15) fail(400);
    }
    {
      const password = clean(input.password, 128);
      if (password.length < 4) fail(400);
      const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
      passwordHash = salt + ":" + await derive(password, salt);
    }
    const id = crypto.randomUUID(), now = Date.now();
    await sql(env, "INSERT INTO inquiries(id,nickname,body,phone,wants_call,wants_sms,wants_board,password_hash,created,updated) VALUES (?,?,?,?,?,?,?,?,?,?)",
      id, nickname, body, phone, +call, +sms, +board, passwordHash, now, now).run();
    return {id};
  }
  if (path === "/api/inquiries/lookup") {
    await rate(env, req, "lookup", 15, 900000);
    const id = clean(input.id, 36), password = clean(input.password, 128);
    if (!/^[0-9a-f-]{36}$/.test(id)) fail(404);
    const row = await sql(env, "SELECT body,reply,password_hash,state,created FROM inquiries WHERE id=?", id).first();
    if (!row?.password_hash) fail(404);
    const [salt, expected] = row.password_hash.split(":");
    const actual = await derive(password, salt);
    if (!crypto.subtle.timingSafeEqual(enc.encode(actual), enc.encode(expected))) fail(404);
    return {body:row.body, reply:row.reply, state:row.state, created:row.created};
  }
  fail(404);
}
export async function adminInquiry(env, path, input) {
  if (path === "/api/inquiries/admin/list") {
    const offset = Number.isSafeInteger(input.offset) && input.offset >= 0 ? input.offset : 0;
    const r = await sql(env, "SELECT id,nickname,body,phone,wants_call,wants_sms,wants_board,reply,state,created,updated FROM inquiries ORDER BY created DESC,id DESC LIMIT 21 OFFSET ?", offset).all();
    return r.results;
  }
  const id = clean(input.id, 36);
  if (!/^[0-9a-f-]{36}$/.test(id)) fail(400);
  let result;
  if (path === "/api/inquiries/admin/reply") {
    const reply = clean(input.reply, 2000);
    result = await sql(env, "UPDATE inquiries SET reply=?,state='handled',updated=? WHERE id=? AND (wants_board=1 OR nickname IS NOT NULL)", reply, Date.now(), id).run();
  } else if (path === "/api/inquiries/admin/handled") {
    result = await sql(env, "UPDATE inquiries SET state='handled',updated=? WHERE id=?", Date.now(), id).run();
  } else if (path === "/api/inquiries/admin/delete") {
    result = await sql(env, "DELETE FROM inquiries WHERE id=?", id).run();
  } else fail(404);
  if (!result.meta.changes) fail(404);
  return {};
}
