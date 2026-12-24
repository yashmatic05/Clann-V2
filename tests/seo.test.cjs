const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const pages = require("../frontend/src/lib/page-seo.json");
const {renderMetadata, sitemapXml, NOT_FOUND} = require("../frontend/scripts/generate-seo.cjs");
const frontend = path.resolve(__dirname, "../frontend");
const shell = fs.readFileSync(path.join(frontend, "public/index.html"), "utf8");
test("every known route has unique title, description and appropriate indexing", () => {
  const app = fs.readFileSync(path.join(frontend, "src/App.js"), "utf8");
  const paths = [...app.matchAll(/<Route path="([^"]+)"/g)].map(m => m[1]).filter(p => p !== "*" && p !== "/event/:id");
  assert.deepEqual(paths.sort(), Object.keys(pages).sort());
  assert.equal(new Set(Object.values(pages).map(p=>p.title)).size, paths.length);
  assert.equal(new Set(Object.values(pages).map(p=>p.description)).size, paths.length);
  for (const [route,page] of Object.entries(pages)) {
    const html = renderMetadata(shell,route,page);
    assert.ok(html.includes("<title>" + page.title + "</title>"));
    assert.equal((html.match(/name="description"/g)||[]).length,1);
    assert.ok(html.includes('name="robots" content="' + (page.index ? "index, follow" : "noindex, follow") + '"'));
    assert.equal(html.includes('rel="canonical"'), page.index);
    assert.ok(html.includes('<div id="root"></div>'));
    if (page.index) assert.ok(html.includes('href="https://clann.netlify.app' + route + (route === '/' ? '' : '/') + '"'));
  }
});
test("sitemap only lists stable indexable routes", () => {
  const locs = [...sitemapXml().matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
  assert.deepEqual(locs, Object.entries(pages).filter(([,p])=>p.index).map(([r])=>"https://clann.netlify.app"+r+(r === "/" ? "" : "/")));
});
test("404 shell stays noindex without canonical; edge route precedes catchall", () => {
  const html=renderMetadata(shell,"",NOT_FOUND);
  assert.ok(html.includes("noindex, follow"));
  assert.ok(!html.includes('rel="canonical"'));
  const conf=fs.readFileSync(path.join(frontend,"netlify.toml"),"utf8");
  assert.ok(conf.indexOf('from = "/event/*"') < conf.indexOf('from = "/*"'));
  assert.match(conf,/from = "\/\*"\s+to = "\/404.html"\s+status = 404/);
});
