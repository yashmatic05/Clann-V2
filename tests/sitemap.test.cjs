const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const {sitemapXml} = require("../frontend/scripts/generate-seo.cjs");
const source = fs.readFileSync(require("node:path").join(__dirname,"../frontend/netlify/edge-functions/sitemap.js"),"utf8")
  .replace("export default async", "return async").replace(/export const config = .*?;/s,"");
const shell = sitemapXml();
const request = new Request("https://clann.netlify.app/sitemap.xml");
function handler(fakeFetch, raw="https://backend.example.invalid") {
  return Function("fetch","Netlify","console",source)(fakeFetch,{env:{get:()=>raw}},{warn:()=>{}});
}
const context=()=>({next: async()=>new Response(shell,{headers:{"content-type":"application/xml"}})});
test("append only unique validated IDs and never forward cookies or follow redirects",async()=>{
  const run=handler(async(url,opt)=>{
    assert.equal(url,"https://backend.example.invalid/api/seo/event-ids");
    assert.equal(opt.redirect,"error");
    assert.equal(opt.credentials,"omit");
    assert.equal(opt.headers.Cookie,undefined);
    return Response.json({event_ids:["evt_valid01","evt_valid01","evt_valid02"],truncated:false});
  });
  const result=await run(request,context());
  const xml=await result.text();
  assert.equal((xml.match(/evt_valid01/g)||[]).length,1);
  assert.match(xml,/https:\/\/clann.netlify.app\/event\/evt_valid02/);
  assert.match(xml,/<loc>https:\/\/clann.netlify.app\/privacy\/<\/loc>/);
  assert.equal(result.headers.get("netlify-cdn-cache-control"),"public, s-maxage=300");
});
test("static fallback when API errors, bad ID or invalid origin",async()=>{
  for(const run of [
    handler(async()=>new Response("unavailable",{status:503})),
    handler(async()=>Response.json({event_ids:["<xml>"],truncated:false})),
    handler(async()=>{throw Error("should not fetch")}, "http://backend.example.invalid"),
    handler(async()=>{throw Error("offline")}),
    handler(async()=>Response.json({event_ids:Array(1001).fill("evt_valid01"),truncated:false})),
    handler(async()=>new Response("x".repeat(100001)))
  ]){
    const resp=await run(request,context());
    assert.equal(await resp.text(),shell);
    assert.equal(resp.headers.get("cache-control"),"no-store");
  }
});
test("HEAD bypasses enhancement and static sitemap remains available",async()=>{
  let called=false;const result=await handler(async()=>{called=true})(new Request(request.url,{method:"HEAD"}),context());
  assert.equal(called,false);assert.equal(await result.text(),shell);
});
