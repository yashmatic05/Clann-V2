import pages from "./page-seo.json";

const SITE = "https://clann.netlify.app";
const NOT_FOUND = { title: "Page Not Found | Clann", description: "This page is no longer available.", index: false };

export function applyMetadata(page, pathname) {
  document.title = page.title;
  const set = (attribute, key, value) => {
    let tag = document.querySelector(`meta[${attribute}="${key}"]`);
    if (!tag) {
      tag = document.createElement("meta");
      tag.setAttribute(attribute, key);
      document.head.appendChild(tag);
    }
    tag.setAttribute("content", value);
  };
  set("name", "description", page.description);
  set("name", "robots", page.index ? "index, follow" : "noindex, follow");
  set("property", "og:title", page.title);
  set("property", "og:description", page.description);
  set("name", "twitter:title", page.title);
  set("name", "twitter:description", page.description);
  const old = document.querySelector('link[rel="canonical"]');
  if (old) old.remove();
  if (page.index) {
    const canonical = document.createElement("link");
    canonical.rel = "canonical";
    canonical.href = SITE + pathname;
    document.head.appendChild(canonical);
  }
  if (page.index) set("property", "og:url", SITE + pathname);
  else document.querySelector('meta[property="og:url"]')?.remove();
  const image = page.image || SITE + "/brand/clann-logo.png";
  set("property", "og:image", image);
  set("property", "og:image:alt", page.title);
  set("name", "twitter:image", image);
  for (const key of ["og:image:width", "og:image:height", "og:image:type"]) {
    document.querySelector(`meta[property="${key}"]`)?.remove();
  }
}

export function applyRouteMetadata(pathname) {
  const route = pathname.replace(/\/$/, "") || "/";
  if (/^\/event\/[^/]+$/i.test(route)) return; // Event page handles its own metadata.
  applyMetadata(pages[route.toLowerCase()] || NOT_FOUND, route.toLowerCase() + (route === "/" ? "" : "/"));
}
export function applyEventMetadata(event, id, missing = false) {
  if (missing) return applyMetadata(NOT_FOUND, "");
  const image = typeof event?.image_url === "string" && /^https:\/\//i.test(event.image_url) ? event.image_url : undefined;
  const description = String(event?.short_description || event?.full_description || pages["/"].description).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 200);
  applyMetadata({title: event?.title || "Event | Clann", description, index: true, image}, "/event/" + encodeURIComponent(id));
}
