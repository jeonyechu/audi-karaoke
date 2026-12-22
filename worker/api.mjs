import { files, read, render, updateContacts } from "../admin/content.mjs";
const repo = "jeonyechu/audi-karaoke";
const enc = new TextEncoder();
const hex = (b) =>
  Array.from(new Uint8Array(b), (v) => v.toString(16).padStart(2, "0")).join(
    "",
  );
const hash = async (s) =>
  hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
const fail = (status, message) => {
  throw Object.assign(Error(message), { status });
};
const sha = (s) => /^[a-f0-9]{40}$/.test(s);
function encode(s) {
  const bytes = enc.encode(s);
  let result = "";
  for (let i = 0; i < bytes.length; i += 8192)
    result += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(result);
}
export async function git(env, route, input) {
  const branch = env.BRANCH;
  if (!branch || (branch === "main" && env.ALLOW_MAIN !== "approved"))
    fail(403, "운영 저장이 잠겨 있습니다.");
  async function request(path, body) {
    const res = await fetch(
      "https://api.github.com/" +
        (body ? "graphql" : "repos/" + repo + "/" + path),
      {
        headers: {
          Authorization: "Bearer " + env.GITHUB_TOKEN,
          "User-Agent": "audi-manager",
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json",
        },
        method: body ? "POST" : "GET",
        body: body ? JSON.stringify(body) : undefined,
        cache: "no-store",
      },
    );
    if (!res.ok) fail(502, "GitHub 연결과 브랜치 권한을 확인하세요.");
    return res.json();
  }
  if (route === "history") {
    const rows = await request(
      "commits?per_page=30&sha=" + encodeURIComponent(branch),
    );
    return rows.map((r) => ({
      id: r.sha,
      date: r.commit.author.date,
      title: r.commit.message.split("\n")[0],
    }));
  }
  const head = (await request("commits/" + encodeURIComponent(branch))).sha;
  if (route === "save" && head !== input.base)
    fail(409, "다른 변경이 있습니다. 새로 불러온 뒤 다시 편집하세요.");
  const ref = route === "version" ? input.id : head;
  if (!sha(ref)) fail(400, "버전 오류");
  const f = {};
  await Promise.all(
    files.map(async (path) => {
      const item = await request("contents/" + path + "?ref=" + ref);
      f[path] = new TextDecoder().decode(
        Uint8Array.from(atob(item.content), (c) => c.charCodeAt(0)),
      );
    }),
  );
  if (route === "version") return read(f);
  if (route === "load") return { head, f, branch };
  if (route !== "save") fail(404, "잘못된 요청");
  const old = read(f),
    d = input.data;
  const additions = [];
  // Only permit managed paths and published fields.
  const photos = {};
  for (const key of Object.keys(old.photos)) {
    photos[key] = d.photos[key];
    const payload = input.uploads?.[key];
    if (!payload) continue;
    if (typeof payload !== "string" || payload.length > 1100000)
      fail(400, "사진 용량 초과");
    const raw = atob(payload);
    if (
      !/^RIFF[\s\S]{4}WEBPVP8[ LX]/.test(raw) ||
      new DataView(
        Uint8Array.from(raw.slice(0, 12), (c) => c.charCodeAt()).buffer,
      ).getUint32(4, true) +
        8 !==
        raw.length
    )
      fail(400, "WebP 형식 오류");
    photos[key] = "upload-" + crypto.randomUUID() + ".webp";
    additions.push({ path: "assets/images/" + photos[key], contents: payload });
  }
  const site = { photos };
  for (const k of ["phone", "store", "opens", "weekday", "weekend"])
    site[k] = d[k];
  site.details = {};
  for (const [lang, fields] of Object.entries(old.details)) {
    site.details[lang] = Object.fromEntries(
      Object.keys(fields).map((k) => [k, d.details[lang][k]]),
    );
  }
  site.notices = Object.fromEntries(
    Object.keys(old.notices).map((k) => [
      k,
      d.notices[k].map(({ title, text }) => ({ title, text })),
    ]),
  );
  site.reviews = d.reviews.map(({ author, text, rating, tag, icon }) => ({
    author,
    tag: typeof tag === "string" ? tag.slice(0, 50) : undefined,
    icon: typeof icon === "string" ? icon.slice(0, 32) : undefined,
    rating,
    text,
  }));
  updateContacts(site, old);
  for (const k of Object.keys(old.photos)) {
    const v = photos[k];
    if (v !== old.photos[k] && v !== k && !input.uploads?.[k]) {
      if (!/^upload-[a-f0-9-]{36}\.webp$/.test(v)) fail(400, "사진 경로 오류");
      await request("contents/assets/images/" + v + "?ref=" + head);
    }
  }
  const output = render(f, site);
  for (const [path, s] of Object.entries(output))
    if (f[path] !== s) additions.push({ path, contents: encode(s) });
  if (!additions.length) fail(400, "변경사항이 없습니다.");
  const result = await request("", {
    query:
      "mutation($input: CreateCommitOnBranchInput!){createCommitOnBranch(input:$input){commit{oid}}}",
    variables: {
      input: {
        branch: { repositoryNameWithOwner: repo, branchName: branch },
        expectedHeadOid: head,
        message: {
          headline:
            input.restore && sha(input.restore)
              ? "Admin: restore content " + input.restore.slice(0, 8)
              : "Admin: update site content",
        },
        fileChanges: { additions },
      },
    },
  });
  const id = result.data?.createCommitOnBranch?.commit?.oid;
  if (!id)
    fail(409, "저장 실패. 브랜치 변경 여부와 GitHub 쓰기 권한을 확인하세요.");
  return { id, branch };
}
async function api(req, e) {
  const route = new URL(req.url).pathname.slice(1);
  if (
    req.method !== "POST" ||
    req.headers.get("content-type") !== "application/json"
  )
    fail(405, "요청 형식 오류");
  if (!e.PASSWORD_HASH || !e.GITHUB_TOKEN || !e.DB)
    fail(503, "서버 설정이 필요합니다.");
  const sql = (s, ...a) => e.DB.prepare(s).bind(...a);
  const now = Date.now(),
    expiry = now + 1800000;
  if (route === "login") {
    const ip = await hash(req.headers.get("CF-Connecting-IP") || "local");
    const row = await sql(
      "INSERT INTO attempts VALUES (?,1,?) ON CONFLICT(ip) DO UPDATE SET count=CASE WHEN expiry<? THEN 1 ELSE count+1 END,expiry=CASE WHEN expiry<? THEN excluded.expiry ELSE expiry END RETURNING count",
      ip,
      now + 900000,
      now,
      now,
    ).first();
    if (row.count > 5) fail(429, "15분 후 다시 시도하세요.");
    const { password } = await req.json();
    const [salt, expected] = e.PASSWORD_HASH.split(":");
    const key = await crypto.subtle.importKey(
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
          salt: enc.encode(salt),
          iterations: 100000,
          hash: "SHA-256",
        },
        key,
        256,
      ),
    );
    if (
      !/^[0-9a-f]{64}$/.test(expected) ||
      !((await hash(actual)) === (await hash(expected)))
    )
      fail(401, "로그인 실패");
    const token = hex(crypto.getRandomValues(new Uint8Array(32)));
    await e.DB.batch([
      sql("DELETE FROM attempts WHERE ip=? OR expiry<?", ip, now),
      sql("DELETE FROM sessions WHERE expiry<?", now),
      sql(
        "INSERT INTO sessions VALUES (?,?)",
        await hash(token + expected),
        expiry,
      ),
    ]);
    return { token };
  }
  const id = await hash(
    (req.headers.get("Authorization") || "").slice(7) +
      e.PASSWORD_HASH.split(":")[1],
  );
  if (route === "logout") {
    await sql("DELETE FROM sessions WHERE id=?", id).run();
    return {};
  }
  if (
    !(await sql(
      "UPDATE sessions SET expiry=? WHERE id=? AND expiry>? RETURNING id",
      expiry,
      id,
      now,
    ).first())
  )
    fail(401, "다시 로그인하세요.");
  const body = await req.text();
  if (body.length > 3500000) fail(413, "사진을 나누어 저장하세요.");
  return git(e, route, JSON.parse(body));
}
export default {
  async fetch(req, e) {
    if (!e.ORIGIN || req.headers.get("Origin") !== e.ORIGIN)
      return new Response(null, { status: 403 });
    const headers = {
      "Access-Control-Allow-Origin": e.ORIGIN,
      "Access-Control-Allow-Headers": "authorization, content-type",
      "Access-Control-Allow-Methods": "POST",
      "Cache-Control": "no-store",
    };
    if (req.method === "OPTIONS") return new Response(null, { headers });
    try {
      return Response.json(await api(req, e), { headers });
    } catch (err) {
      return Response.json(
        {
          error: err.status ? err.message : "입력값과 서버 설정을 확인하세요.",
        },
        { status: err.status || 400, headers },
      );
    }
  },
};
