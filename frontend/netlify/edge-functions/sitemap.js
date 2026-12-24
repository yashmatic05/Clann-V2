// Public sitemap enhancement. Static build output is always the fallback.
const SITE = "https://clann.netlify.app";
const LIMIT = 1000;
const BODY_LIMIT = 100000;

async function readBounded(response) {
  if (!response.body) throw Error("missing body");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let size = 0, result = "";
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > BODY_LIMIT) throw Error("response too large");
      result += decoder.decode(value, {stream: true});
    }
    return result + decoder.decode();
  } finally {
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

function backendOrigin(raw) {
  const u = new URL(raw);
  // Trusted deployment configuration only; never derived from request URL.
  if (u.protocol !== "https:" || !u.hostname.includes(".") || u.username || u.password ||
      u.pathname !== "/" || u.search || u.hash) throw Error("invalid backend origin");
  return u.origin;
}

export default async (request, context) => {
  if (request.method !== "GET") return context.next();
  const base = await context.next();
  if (!base.ok) return base;
  const headers = new Headers({
    "Content-Type": "application/xml; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
    "Referrer-Policy": "no-referrer"
  });
  let xml;
  try {
    xml = await readBounded(base.clone());
    if (!xml.includes('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"') || !xml.trimEnd().endsWith("</urlset>")) return base;
  } catch {
    return base;
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2500);
  try {
    const origin = backendOrigin(Netlify.env.get("CLANN_BACKEND_URL"));
    const response = await fetch(origin + "/api/seo/event-ids", {
      signal: controller.signal, redirect: "error", credentials: "omit",
      headers: {Accept: "application/json"}
    });
    if (!response.ok) throw Error("backend unavailable");
    const payload = JSON.parse(await readBounded(response));
    if (!Array.isArray(payload.event_ids) || payload.event_ids.length > LIMIT ||
        typeof payload.truncated !== "boolean") throw Error("invalid response");
    const ids = [...new Set(payload.event_ids)];
    if (ids.some(id => typeof id !== "string" || !/^[a-zA-Z0-9_-]{6,80}$/.test(id))) throw Error("invalid event id");
    if (payload.truncated) console.warn("[sitemap] event limit reached; pagination required");
    const urls = ids.map(id => "  <url><loc>" + SITE + "/event/" + id + "</loc></url>").join("\n");
    headers.set("Cache-Control", "public, max-age=300");
    headers.set("Netlify-CDN-Cache-Control", "public, s-maxage=300");
    return new Response(xml.replace("</urlset>", () => urls + "\n</urlset>"), {headers});
  } catch {
    // Cold starts, missing env, deployment ordering and malformed API data
    // must never take the stable sitemap down or leak backend details.
    console.warn("[sitemap] serving static fallback");
    return new Response(xml, {headers});
  } finally {
    clearTimeout(timeout);
  }
};

export const config = {path: "/sitemap.xml", cache: "manual", onError: "bypass"};
