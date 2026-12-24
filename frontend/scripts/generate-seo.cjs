// Generate crawlable route-specific SPA shells; no database or network access.
const fs = require("node:fs");
const path = require("node:path");
const pages = require("../src/lib/page-seo.json");
const SITE = "https://clann.netlify.app";
const NOT_FOUND = {title: "Page Not Found | Clann", description: "This page is no longer available.", index: false};
const escape = value => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function renderMetadata(shell, route, page) {
  const set = (html, pattern, tag) => pattern.test(html)
    ? html.replace(pattern, () => tag)
    : html.replace("</head>", () => tag + "</head>");
  let html = set(shell, /<title>.*?<\/title>/is, "<title>" + escape(page.title) + "</title>");
  for (const [attribute, key, value] of [
    ["name","description",page.description], ["property","og:title",page.title],
    ["property","og:description",page.description], ["name","twitter:title",page.title],
    ["name","twitter:description",page.description],
    ["name","robots",page.index ? "index, follow" : "noindex, follow"]
  ]) {
    const re = new RegExp('<meta[^>]*\\b' + attribute + '=["\']' + key + '["\'][^>]*>', "i");
    html = set(html, re, '<meta ' + attribute + '="' + key + '" content="' + escape(value) + '">');
  }
  html = html.replace(/<link[^>]*\brel=["']canonical["'][^>]*>/gi, "")
             .replace(/<meta[^>]*\bproperty=["']og:url["'][^>]*>/gi, "");
  if (page.index) {
    const url = SITE + route + (route === '/' ? '' : '/');
    html = html.replace("</head>", '<link rel="canonical" href="' + escape(url) + '"><meta property="og:url" content="' + escape(url) + '"></head>');
  }
  return html;
}
function sitemapXml() {
  const urls = Object.entries(pages).filter(([,page]) => page.index).map(([route]) => "  <url><loc>" + escape(SITE + route + (route === '/' ? '' : '/')) + "</loc></url>");
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.join("\n") + "\n</urlset>\n";
}
function generate(build) {
  const shell = fs.readFileSync(path.join(build, "index.html"), "utf8");
  for (const [route, page] of Object.entries(pages)) {
    const folder = path.join(build, route.slice(1));
    fs.mkdirSync(folder, {recursive:true});
    fs.writeFileSync(path.join(folder, "index.html"), renderMetadata(shell, route, page));
  }
  fs.writeFileSync(path.join(build, "404.html"), renderMetadata(shell, "", NOT_FOUND));
  fs.writeFileSync(path.join(build, "sitemap.xml"), sitemapXml());
  fs.writeFileSync(path.join(build, "robots.txt"), "User-agent: *\nAllow: /\nSitemap: " + SITE + "/sitemap.xml\n");
}
if (require.main === module) generate(path.resolve(__dirname, "../build"));
module.exports = { renderMetadata, sitemapXml, NOT_FOUND };
