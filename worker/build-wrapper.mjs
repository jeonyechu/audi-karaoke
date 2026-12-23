import { readFileSync, writeFileSync } from "node:fs";
const files = {
  "/admin/": ["text/html; charset=utf-8", "public/admin/index.html"],
  "/admin/admin.js": ["application/javascript; charset=utf-8", "public/admin/admin.js"],
  "/admin/style.css": ["text/css; charset=utf-8", "public/admin/style.css"]
};
const assets = Object.fromEntries(Object.entries(files).map(([url,[type,path]]) =>
  [url,[type,readFileSync(new URL(path,import.meta.url),"utf8")]]));
const tail = ";\nexport default {scheduled(event,env,ctx) { return api.scheduled(event,env,ctx); }, async fetch(req,env,ctx) {\n const url=new URL(req.url);\n if(url.pathname===\"/admin\") return Response.redirect(new URL(\"/admin/\",url).href,308);\n const asset=assets[url.pathname];\n if(asset && (req.method===\"GET\"||req.method===\"HEAD\")) return new Response(req.method===\"HEAD\"?null:asset[1],{headers:{\"Content-Type\":asset[0],\"Cache-Control\":\"no-store\",\"X-Content-Type-Options\":\"nosniff\",\"X-Frame-Options\":\"DENY\",\"Referrer-Policy\":\"no-referrer\",\"Content-Security-Policy\":\"default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'\",\"X-Robots-Tag\":\"noindex, nofollow\"}});\n return api.fetch(req,env,ctx);\n}};";
writeFileSync(new URL("wrapper.mjs",import.meta.url),
  'import api from "./api.mjs";\nconst assets = ' + JSON.stringify(assets) + tail);
