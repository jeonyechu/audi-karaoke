import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { pbkdf2Sync, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import api from "./api.mjs";
if (!crypto.subtle.timingSafeEqual) crypto.subtle.timingSafeEqual = (a,b) => a.byteLength === b.byteLength && timingSafeEqual(a,b);
const db = new DatabaseSync(":memory:");
for (const file of ["schema.sql","inquiries.sql"]) db.exec(readFileSync(new URL(file,import.meta.url),"utf8"));
import {missingColumns} from './columns.mjs';
db.exec(missingColumns(new Set()).join(' '));
db.exec(readFileSync(new URL('inquiry-board.sql',import.meta.url),'utf8'));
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
assert.equal((await request("/api/inquiries/create",{body:"x",board:true,password:"123456",consent:true},null,"https://evil.example")).status,403);
assert.equal((await request("/api/inquiries/create",{body:"x",call:true,phone:"invalid",consent:true})).status,400);
const created = await request("/api/inquiries/create",{nickname:"테스트",body:"예약 문의",call:true,sms:true,board:true,phone:"010-1234-5678",password:"123456",consent:true,listConsent:true});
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
const short = await request("/api/inquiries/create",{nickname:"짧은암호",body:"테스트",board:true,password:"123456",consent:true,listConsent:true});
assert.equal(short.status,200);
const shortId=(await short.json()).id;
assert.equal((await request("/api/inquiries/lookup",{id:shortId,password:"123456"})).status,200);
assert.equal((await request("/api/inquiries/create",{nickname:"짧음",body:"테스트",board:true,password:"12345",consent:true,listConsent:true})).status,400);
assert.equal("body" in publicList.rows[0],false);
assert.equal("phone" in publicList.rows[0],false);
assert.equal("password_hash" in publicList.rows[0],false);
assert.equal((await request("/api/inquiries/lookup",{id,password:"000000"})).status,401);
assert.equal((await request("/api/inquiries/admin/list",{},null,"https://worker.example")).status,401);
const login = await request("/api/login",{password:pass},null,"https://worker.example");
assert.equal(login.status,200);
const cookie = login.headers.get("Set-Cookie").split(";")[0];
const list = await request("/api/inquiries/admin/list",{},cookie,"https://worker.example");
const rows = await list.json();
assert.equal(rows.find(r=>r.id===id).has_phone,1);
assert.equal("phone" in rows.find(r=>r.id===id),false);
assert.equal((await request("/api/inquiries/admin/contact",{id,version:1},null,"https://worker.example")).status,401);
const contact=await (await request("/api/inquiries/admin/contact",{id,version:1},cookie,"https://worker.example")).json();
assert.equal(contact.phone,"010-1234-5678");
assert.equal("password_hash" in rows[0],false);
assert.equal((await request("/api/inquiries/admin/reply",{id,version:1,reply:"확인했습니다."},cookie,"https://worker.example")).status,200);
const answer = await (await request("/api/inquiries/lookup",{id,password:"123456"})).json();
assert.equal(answer.reply,"확인했습니다.");
assert.equal("phone" in answer,false);
assert.equal((await request("/api/inquiries/admin/delete",{id,version:2},cookie,"https://worker.example")).status,200);
assert.equal((await request("/api/inquiries/lookup",{id,password:"123456"})).status,404);
console.log("Inquiry integration tests passed");
assert.equal((await request('/api/inquiries/list',{},null,'http://localhost:8080')).status,403);
const clock=Date.now();
let elapsed=0;
Date.now=()=>clock+elapsed;
const lookup=password=>request('/api/inquiries/lookup',{id:shortId,password});
for(let i=0;i<3;i++) assert.equal((await lookup('000000')).status,401);
for(const delay of [2000,4000,8000]){
 elapsed+=delay-1;
 assert.equal((await lookup('123456')).status,429);
 elapsed++;
 assert.equal((await lookup('000000')).status,401);
}
elapsed=900001;
assert.equal((await lookup('123456')).status,200);
assert.equal((await request('/api/inquiries/create',{nickname:"짧은암호",body:"테스트",board:true,password:"123456",consent:true,listConsent:true})).status,200);
console.log('PASS progressive delay, expiry, repeat and CORS');
// Legacy contact-only replies must not leak through either view.
db.prepare("UPDATE inquiries SET wants_board=0,wants_sms=1,reply='legacy',state='handled' WHERE id=?").run(shortId);
const legacy=await (await lookup('123456')).json();
assert.equal(legacy.status,'handled');
assert.equal(legacy.reply,null);
const adminRows=await (await request('/api/inquiries/admin/list',{},cookie,'https://worker.example')).json();
assert.equal(adminRows.find(r=>r.id===shortId).reply,null);
const update=()=>request('/api/inquiries/admin/handled',{id:shortId,version:1},cookie,'https://worker.example');
assert.deepEqual((await Promise.all([update(),update()])).map(r=>r.status).sort(),[200,409]);
console.log('PASS legacy handling and concurrent version check');
db.exec("INSERT INTO attempts VALUES ('expired',1,1)");
for(let i=0;i<15;i++) {
 const response=await request('/api/inquiries/lookup',{id:shortId,password:'123456'});
 if(response.status===429) break;
 assert.equal(response.status,200);
}
assert.equal((await lookup('123456')).status,429);
elapsed+=900001;
assert.equal((await lookup('123456')).status,200);
assert.equal(db.prepare("SELECT count(*) AS n FROM attempts WHERE expiry<=?").get(Date.now()).n,0);
console.log('PASS IP limit, reset and cleanup');

import { expireInquiries } from "./inquiries.mjs";
const day=86400000, now=Date.now();
db.exec("DELETE FROM inquiries");
const insert=db.prepare("INSERT INTO inquiries(id,body,state,created,updated,completed_at,retention_hold) VALUES(?,?,?,?,?,?,?)");
insert.run("old","x","handled",1,1,now-90*day,0);
insert.run("recent","x","handled",1,1,now-90*day+1,0);
insert.run("pending","x","new",1,1,now-100*day,0);
insert.run("held","x","handled",1,1,now-100*day,1);
insert.run("unknown","x","handled",1,1,null,0);
await expireInquiries(env,now);
assert.deepEqual(db.prepare("SELECT id FROM inquiries ORDER BY id").all().map(r=>r.id),["held","pending","recent","unknown"]);
console.log("PASS 90-day retention boundary, pending and hold protection");

// Author deletion requires the same password checks and origin as lookup.
db.exec("DELETE FROM attempts; DELETE FROM inquiry_limits;");
const own=await request("/api/inquiries/create",{nickname:"작성자",body:"삭제 테스트",board:true,password:"123456",consent:true,listConsent:true});
assert.equal(own.status,200);
const ownId=(await own.json()).id;
const remove=(password,origin)=>request("/api/inquiries/delete",{id:ownId,password},null,origin);
assert.equal((await remove("123456","https://evil.example")).status,403);
assert.equal((await remove("000000")).status,401);
assert.equal((await request("/api/inquiries/lookup",{id:ownId,password:"123456"})).status,200);
assert.equal((await remove("123456")).status,200);
assert.equal((await request("/api/inquiries/lookup",{id:ownId,password:"123456"})).status,404);
assert.equal((await remove("123456")).status,404);
console.log("PASS author deletion, password and origin protection");

// Author edits require a password and the current version.
db.exec("DELETE FROM attempts; DELETE FROM inquiry_limits;");
const editCreated=await request("/api/inquiries/create",{nickname:"수정작성자",body:"처음 문의",board:true,password:"123456",consent:true,listConsent:true});
assert.equal(editCreated.status,200);
const editId=(await editCreated.json()).id;
const opened=await (await request("/api/inquiries/lookup",{id:editId,password:"123456"})).json();
assert.equal(opened.nickname,"수정작성자");
assert.equal(opened.version,1);
const edit=(extra={})=>request("/api/inquiries/edit",{id:editId,password:"123456",version:1,nickname:"수정작성자",body:"바뀐 문의",...extra});
assert.equal((await edit({password:"000000"})).status,401);
assert.equal((await request("/api/inquiries/edit",{id:editId,password:"123456",version:1,nickname:"수정작성자",body:"바뀐 문의"},null,"https://evil.example")).status,403);
assert.equal((await edit({body:""})).status,400);
assert.equal((await edit()).status,200);
assert.equal((await edit()).status,409);
const changed=await (await request("/api/inquiries/lookup",{id:editId,password:"123456"})).json();
assert.equal(changed.body,"바뀐 문의");
assert.equal(changed.version,2);
assert.equal((await request("/api/inquiries/create",{nickname:"수정작성자",body:"바뀐 문의",board:true,password:"123456",consent:true,listConsent:true})).status,409);
console.log("PASS author editing, version conflicts and duplicate protection");
