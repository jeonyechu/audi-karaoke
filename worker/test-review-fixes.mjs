import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { pbkdf2Sync, timingSafeEqual } from 'node:crypto';
import worker from './api.mjs';
crypto.subtle.timingSafeEqual = timingSafeEqual;
const sql = new DatabaseSync(':memory:');
sql.exec(readFileSync(new URL('./schema.sql', import.meta.url),'utf8'));
class Statement {
  constructor(query,args=[]){this.query=query;this.args=args}
  bind(...args){return new Statement(this.query,args)}
  async all(){return {results:sql.prepare(this.query).all(...this.args)}}
  async first(){return sql.prepare(this.query).get(...this.args) || null}
  async run(){return {meta:{changes:Number(sql.prepare(this.query).run(...this.args).changes)}}}
}
const DB={prepare:q=>new Statement(q),batch:async ss=>Promise.all(ss.map(s=>s.run()))};
const salt='ab'.repeat(24), password='test-password-long-enough';
const env={DB,SITE:'https://jeonyechu.github.io',PASSWORD_HASH:salt+':'+pbkdf2Sync(password,salt,100000,32,'sha256').toString('hex')};
const origin='https://audi-manager.example.workers.dev';
async function request(path,{method='GET',body,headers={}}={}){
  return worker.fetch(new Request(origin+path,{method,headers,body:body===undefined?undefined:typeof body==='string'?body:JSON.stringify(body)}),env);
}
const post=(path,body,cookie)=>request(path,{method:'POST',body,headers:{Origin:origin,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})}});
assert.equal((await (await request('/api/session')).json()).authenticated,false);
let login=await post('/api/login',{password,remember:true});assert.equal(login.status,200);
let cookie=login.headers.get('set-cookie').split(';')[0];
assert.equal((await (await request('/api/session',{headers:{Cookie:cookie}})).json()).authenticated,true);
assert.equal((await post('/api/create',{author:'a',rating:5,text:'hello',state:'published',consent:true},cookie)).status,200);
assert.equal((await post('/api/create',{author:'a',rating:5,text:'hello',state:'published',consent:true},cookie)).status,409);
let row=sql.prepare("SELECT id,version FROM guest_reviews WHERE body='hello'").get();
assert.equal((await post('/api/edit',{...row,author:'a',rating:5,text:'updated'},cookie)).status,200);
assert.equal((await post('/api/create',{author:'a',rating:5,text:'updated',state:'published',consent:true},cookie)).status,409);
let guestHeaders={Origin:env.SITE,'Content-Type':'application/json; charset=utf-8','CF-Connecting-IP':'test'};
assert.equal((await request('/api/reviews',{method:'POST',headers:guestHeaders,body:{author:'guest',rating:4,text:'normal',consent:true}})).status,200);
assert.equal((await request('/api/reviews',{method:'POST',headers:guestHeaders,body:'x'.repeat(12001)})).status,413);
for(let i=0;i<125;i++) sql.prepare("INSERT INTO guest_reviews(id,author,rating,body,state,created) VALUES (?,?,5,?,'published',?)").run('id'+String(i).padStart(3,'0'),'a','review '+i,1234);
assert.equal((await post("/api/edit",{...row,version:row.version+1,author:"a",rating:5,text:"NORMAL"},cookie)).status,409);
assert.equal((await post("/api/delete",{id:"absent",version:1},cookie)).status,404);
assert.equal((await (await post("/api/list",{state:"published"},cookie)).json())[1].id,"id124");
let cursor=null, count=0, seen=new Set();
do {
 let r=await request('/api/reviews?limit=20'+(cursor?'&cursor='+encodeURIComponent(cursor):''));
 assert.equal(r.status,200);
 let p=await r.json();for(let item of p.reviews){assert.ok(!seen.has(item.text));seen.add(item.text)}
 count+=p.reviews.length;cursor=p.nextCursor;
}while(cursor);
assert.equal(count,126);
assert.equal((await request('/api/reviews?limit=20&cursor=invalid')).status,400);
assert.equal((await post('/api/logout',{},cookie)).status,200);
assert.equal((await (await request('/api/session',{headers:{Cookie:cookie}})).json()).authenticated,false);
console.log('PASS: pagination 126, duplicates, fingerprint, body limits, session, logout');
assert.equal((await request('/api/reviews',{headers:{Origin:'http://127.0.0.1:8764'}})).status,403);
