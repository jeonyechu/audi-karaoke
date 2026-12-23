import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { pbkdf2Sync, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import api from "./api.mjs";
if (!crypto.subtle.timingSafeEqual) crypto.subtle.timingSafeEqual = (a,b) => a.byteLength === b.byteLength && timingSafeEqual(a,b);
const db = new DatabaseSync(":memory:");
for (const file of ["schema.sql","inquiries.sql","inquiry-board.sql"]) db.exec(readFileSync(new URL(file,import.meta.url),"utf8"));
const DB = {
  prepare(q) {
    let args = [];
    return {
      bind(...a) { args = a; return this; },
      async first() { return db.prepare(q).get(...args) || null; },
      async all() { return {results:db.prepare(q).all(...args)}; },
      async run() { return {meta:{changes:Number(db.prepare(q).run(...args).changes)}}; }
    };
  },
  async batch(stmts) { return Promise.all(stmts.map(s=>s.run())); }
};
const salt = "a".repeat(48), pass = "test-only-password";
const env = {DB,SITE:"https://jeonyechu.github.io",PASSWORD_HASH:salt+":"+pbkdf2Sync(pass,salt,100000,32,"sha256").toString("hex")};
async function request(path, body, cookie, origin=env.SITE) {
  return api.fetch(new Request("https://worker.example"+path,{
    method:"POST", headers:{"Content-Type":"application/json",Origin:origin,...(cookie ? {Cookie:cookie} : {})},
    body:JSON.stringify(body)
  }),env);
}
assert.equal((await request("/api/inquiries/create",{body:"x",board:true,password:"abcdefgh",consent:true},null,"https://evil.example")).status,403);
assert.equal((await request("/api/inquiries/create",{body:"x",call:true,phone:"invalid",consent:true})).status,400);
const created = await request("/api/inquiries/create",{nickname:"테스트",body:"예약 문의",call:true,sms:true,board:true,phone:"010-1234-5678",password:"abcdefgh",consent:true,listConsent:true});
assert.equal(created.status,200);
const {id} = await created.json();
const publicList = await (await request("/api/inquiries/list",{offset:0})).json();
assert.equal(publicList.rows[0].nickname,"테스트");
const found = await (await request("/api/inquiries/list",{search:"스트"})).json();
assert.equal(found.rows.length,1);
assert.equal(found.rows[0].id,id);
const missing = await (await request("/api/inquiries/list",{search:"없음"})).json();
assert.equal(missing.rows.length,0);
assert.equal((await request("/api/inquiries/list",{search:"x".repeat(31)})).status,400);
const short = await request("/api/inquiries/create",{nickname:"짧은암호",body:"테스트",board:true,password:"1234",consent:true,listConsent:true});
assert.equal(short.status,200);
const shortId=(await short.json()).id;
assert.equal((await request("/api/inquiries/lookup",{id:shortId,password:"1234"})).status,200);
assert.equal((await request("/api/inquiries/create",{nickname:"짧음",body:"테스트",board:true,password:"123",consent:true,listConsent:true})).status,400);
assert.equal("body" in publicList.rows[0],false);
assert.equal("phone" in publicList.rows[0],false);
assert.equal("password_hash" in publicList.rows[0],false);
assert.equal((await request("/api/inquiries/lookup",{id,password:"wrongpass"})).status,404);
assert.equal((await request("/api/inquiries/admin/list",{},null,"https://worker.example")).status,401);
const login = await request("/api/login",{password:pass},null,"https://worker.example");
assert.equal(login.status,200);
const cookie = login.headers.get("Set-Cookie").split(";")[0];
const list = await request("/api/inquiries/admin/list",{},cookie,"https://worker.example");
const rows = await list.json();
assert.equal(rows.find(r=>r.id===id).phone,"010-1234-5678");
assert.equal("password_hash" in rows[0],false);
assert.equal((await request("/api/inquiries/admin/reply",{id,reply:"확인했습니다."},cookie,"https://worker.example")).status,200);
const answer = await (await request("/api/inquiries/lookup",{id,password:"abcdefgh"})).json();
assert.equal(answer.reply,"확인했습니다.");
assert.equal("phone" in answer,false);
assert.equal((await request("/api/inquiries/admin/delete",{id},cookie,"https://worker.example")).status,200);
assert.equal((await request("/api/inquiries/lookup",{id,password:"abcdefgh"})).status,404);
console.log("Inquiry integration tests passed");
