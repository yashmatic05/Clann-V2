/**
 * HeroBanner — real, wide, upcoming event images only.
 *
 * Two layers are tested:
 *   1. the pure selection rules (orderHeroCandidates / isHeroWorthy), which
 *      decide what may become a slide at all;
 *   2. the mounted component, with `window.Image` replaced by a fake preloader
 *      so "did this image load, and is it wide enough?" can be scripted without
 *      any network access.
 *
 * The hero must never show a placeholder or a stock photo, and must render
 * nothing at all when no candidate passes.
 */

const React = require("react");
const { act } = React;
const { createRoot } = require("react-dom/client");

/* jsdom has no TextEncoder/TextDecoder and react-router's development build
 * reads TextEncoder at module scope, so this runs before anything that pulls
 * the router in (everything below uses require so the order holds). */
const { TextEncoder, TextDecoder } = require("util");
if (typeof global.TextEncoder === "undefined") global.TextEncoder = TextEncoder;
if (typeof global.TextDecoder === "undefined") global.TextDecoder = TextDecoder;

/* react-router-dom 7.15's published package points `main` at dist/main.js,
 * which the tarball does not contain, so Jest's CJS resolver cannot load it
 * (webpack uses the `exports` map and is unaffected). These mocks hand back the
 * REAL package from its own CommonJS files: the hero's own tests still get a
 * stubbed useNavigate because they mount it outside any router, while the Home
 * integration block below uses MemoryRouter, Link and useLocation. */
jest.mock(
  "react-router/dom",
  () => require("../../node_modules/react-router/dist/development/dom-export.js"),
  { virtual: true }
);
jest.mock(
  "react-router-dom",
  () => ({
    ...require("../../node_modules/react-router-dom/dist/index.js"),
    useNavigate: () => () => {},
  }),
  { virtual: true }
);

/* Home (used only by the P1b integration block) reads the session user and the
 * event feed. Neither mock changes what the banner does: the hero still runs on
 * whatever events Home passes it. */
jest.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ user: null, loading: false }),
}));
jest.mock("@/lib/api", () => ({
  api: {
    get: jest.fn(() => Promise.resolve({ data: [] })),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}));

const HeroBanner = require("./HeroBanner").default;
const { orderHeroCandidates, isHeroWorthy, HERO_MAX_SLIDES } = require("./HeroBanner");

const fs = require("fs");
const path = require("path");

/* The stylesheet is asserted as written: jsdom computes no layout, so the
 * measured frame (20px inset, 32px gap, 28px radius, 2080/1167) and the
 * viewport/theme gate are checked against the source, not against pixels. */
const BANNER_CSS = fs.readFileSync(path.join(__dirname, "HeroBanner.css"), "utf8");

global.IS_REACT_ACT_ENVIRONMENT = true;

const LIVE = "2999-01-01";
const PAST = "2024-01-01";

const ev = (id, overrides = {}) => ({
  event_id: id,
  title: `Event ${id}`,
  image_url: `https://cdn.example.test/${id}.jpg`,
  event_date: LIVE,
  featured: false,
  ...overrides,
});

describe("orderHeroCandidates", () => {
  test("drops events with no image, a whitespace image, or a stock image", () => {
    const out = orderHeroCandidates([
      ev("none", { image_url: "" }),
      ev("blank", { image_url: "   " }),
      ev("stock", { image_url: "https://images.unsplash.com/photo-1?w=1600" }),
      ev("real"),
    ]);
    expect(out.map((e) => e.event_id)).toEqual(["real"]);
  });

  test("drops expired events", () => {
    const out = orderHeroCandidates([ev("old", { event_date: PAST }), ev("live")]);
    expect(out.map((e) => e.event_id)).toEqual(["live"]);
  });

  test("featured events come first, then the rest by soonest date", () => {
    const out = orderHeroCandidates([
      ev("later", { event_date: "2999-06-01" }),
      ev("featured", { event_date: "2999-09-01", featured: true }),
      ev("sooner", { event_date: "2999-02-01" }),
    ]);
    expect(out.map((e) => e.event_id)).toEqual(["featured", "sooner", "later"]);
  });

  test("does not require featured === true any more", () => {
    const out = orderHeroCandidates([ev("ordinary")]);
    expect(out).toHaveLength(1);
  });

  test("is capped at 5 slides", () => {
    const many = Array.from({ length: 9 }, (_, i) => ev(`e${i}`, { event_date: `2999-01-0${i + 1}` }));
    expect(orderHeroCandidates(many)).toHaveLength(HERO_MAX_SLIDES);
    expect(HERO_MAX_SLIDES).toBe(5);
  });

  test("tolerates an empty or missing list", () => {
    expect(orderHeroCandidates([])).toEqual([]);
    expect(orderHeroCandidates(null)).toEqual([]);
    expect(orderHeroCandidates(undefined)).toEqual([]);
  });
});

describe("isHeroWorthy", () => {
  test("needs at least 800px of width and a 1.5 ratio", () => {
    expect(isHeroWorthy(1600, 900)).toBe(true);
    expect(isHeroWorthy(800, 500)).toBe(true);
    expect(isHeroWorthy(799, 400)).toBe(false); // too small
    expect(isHeroWorthy(1600, 1200)).toBe(false); // 1.33, too square
    expect(isHeroWorthy(900, 1600)).toBe(false); // portrait
    expect(isHeroWorthy(0, 0)).toBe(false);
    expect(isHeroWorthy(NaN, 900)).toBe(false);
  });
});

/* ------------------------------------------------------------------------- */
/* Mounted component                                                         */
/* ------------------------------------------------------------------------- */

const DIMENSIONS = {};
const RealImage = global.Image;

class FakeImage {
  constructor() {
    this.naturalWidth = 0;
    this.naturalHeight = 0;
    this.onload = null;
    this.onerror = null;
    this._src = "";
    this.referrerPolicy = "";
  }

  set src(value) {
    this._src = value;
    const dims = DIMENSIONS[value];
    setTimeout(() => {
      if (dims) {
        this.naturalWidth = dims[0];
        this.naturalHeight = dims[1];
        if (this.onload) this.onload();
      } else if (this.onerror) {
        this.onerror();
      }
    }, 0);
  }

  get src() {
    return this._src;
  }
}

let container;
let root;

beforeEach(() => {
  Object.keys(DIMENSIONS).forEach((key) => delete DIMENSIONS[key]);
  global.Image = FakeImage;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => {
    root.unmount();
  });
  container.remove();
  global.Image = RealImage;
});

const settle = async (rounds = 6) => {
  for (let i = 0; i < rounds; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  }
};

const mount = async (events) => {
  await act(async () => {
    root.render(React.createElement(HeroBanner, { events }));
  });
};

const byTestId = (id) => container.querySelector(`[data-testid="${id}"]`);

describe("mounted hero", () => {
  test("shows only the images that load and are wide enough", async () => {
    DIMENSIONS["https://cdn.example.test/wide.jpg"] = [1600, 900];
    DIMENSIONS["https://cdn.example.test/tall.jpg"] = [900, 1600];
    DIMENSIONS["https://cdn.example.test/small.jpg"] = [400, 225];

    await mount([
      ev("wide"),
      ev("tall"),
      ev("small"),
      ev("broken", { image_url: "https://cdn.example.test/broken.jpg" }),
    ]);
    await settle();

    expect(byTestId("hero-banner")).not.toBeNull();
    expect(byTestId("hero-slide-0")).not.toBeNull();
    expect(byTestId("hero-slide-1")).toBeNull();
    expect(byTestId("hero-slide-2")).toBeNull();

    const slides = container.querySelectorAll('[data-testid^="hero-slide-"]');
    expect(slides).toHaveLength(1);
    expect(slides[0].querySelector("img").getAttribute("src")).toBe(
      "https://cdn.example.test/wide.jpg"
    );
  });

  test("never renders a placeholder or a stock image", async () => {
    DIMENSIONS["https://cdn.example.test/wide.jpg"] = [1600, 900];
    await mount([
      ev("wide"),
      ev("stock", { image_url: "https://images.unsplash.com/photo-9?w=1600" }),
      ev("none", { image_url: "" }),
    ]);
    await settle();
    expect(container.innerHTML).not.toContain("unsplash");
    expect(container.innerHTML).not.toContain("event-image-placeholder");
    expect(container.querySelectorAll("img")).toHaveLength(1);
  });

  test("a slide image sends no Referer", async () => {
    DIMENSIONS["https://cdn.example.test/wide.jpg"] = [1600, 900];
    await mount([ev("wide")]);
    await settle();
    const img = container.querySelector('[data-testid="hero-slide-0"] img');
    expect(img.getAttribute("referrerpolicy")).toBe("no-referrer");
  });

  test("hides itself entirely when nothing passes", async () => {
    DIMENSIONS["https://cdn.example.test/tall.jpg"] = [900, 1600];
    DIMENSIONS["https://cdn.example.test/small.jpg"] = [400, 225];

    await mount([ev("tall"), ev("small")]);
    await settle();

    expect(byTestId("hero-banner")).toBeNull();
    expect(byTestId("hero-banner-loading")).toBeNull();
    expect(container.innerHTML).toBe("");
  });

  test("hides itself when there are no candidates at all", async () => {
    await mount([ev("old", { event_date: PAST }), ev("none", { image_url: "" })]);
    await settle();
    expect(container.innerHTML).toBe("");
  });

  test("shows a flat raised block while candidates load, then the real hero", async () => {
    // Hold the image callback until the loading assertion, rather than race a 0ms timer.
    let pending;
    global.Image = class extends FakeImage {
      set src(value) { this._src = value; pending = this; }
      get src() { return this._src; }
    };
    await mount([ev("wide")]);

    // Initial render: the preload has not resolved yet.
    const loading = byTestId("hero-banner-loading");
    expect(loading).not.toBeNull();
    expect(loading.textContent).toBe("");

    await act(async () => {
      pending.naturalWidth = 1600;
      pending.naturalHeight = 900;
      pending.onload();
    });
    expect(byTestId("hero-banner-loading")).toBeNull();
    expect(byTestId("hero-banner")).not.toBeNull();
  });

  test("featured events lead the carousel", async () => {
    DIMENSIONS["https://cdn.example.test/featured.jpg"] = [1600, 900];
    DIMENSIONS["https://cdn.example.test/early.jpg"] = [1600, 900];

    await mount([
      ev("early", { event_date: "2999-01-01" }),
      ev("featured", { event_date: "2999-12-01", featured: true }),
    ]);
    await settle();

    const first = byTestId("hero-slide-0").querySelector("img");
    expect(first.getAttribute("src")).toBe("https://cdn.example.test/featured.jpg");
    expect(byTestId("hero-slide-1").querySelector("img").getAttribute("src")).toBe(
      "https://cdn.example.test/early.jpg"
    );
  });
});

/* ------------------------------------------------------------------------- */
/* P1b — the two geometry markers                                           */
/* ------------------------------------------------------------------------- */

describe("P1b geometry markers", () => {
  test("the loaded path carries both markers and keeps every legacy class", async () => {
    DIMENSIONS["https://cdn.example.test/wide.jpg"] = [1600, 900];
    await mount([ev("wide")]);
    await settle();

    const insets = container.querySelectorAll(".hero-banner__inset");
    const frames = container.querySelectorAll(".hero-banner__frame");
    expect(insets).toHaveLength(1);
    expect(frames).toHaveLength(1);

    // P1b appends class names; it must never replace the approved utilities.
    expect(insets[0].className).toContain("px-4");
    expect(insets[0].className).toContain("sm:px-6");
    expect(insets[0].className).toContain("pt-6");
    expect(frames[0].className).toContain("rounded-lg");
    expect(frames[0].className).toContain("overflow-hidden");
    expect(frames[0].className).toContain("aspect-[16/9]");
    expect(frames[0].className).toContain("bg-raised");

    // The frame is the existing clipped box that holds the track.
    expect(frames[0].contains(byTestId("hero-track"))).toBe(true);
    expect(byTestId("hero-banner").contains(frames[0])).toBe(true);
  });

  test("the loading path carries the same two markers on the same boxes", async () => {
    let pending;
    global.Image = class extends FakeImage {
      set src(value) { this._src = value; pending = this; }
      get src() { return this._src; }
    };
    await mount([ev("wide")]);

    const loading = byTestId("hero-banner-loading");
    expect(loading).not.toBeNull();

    const inset = loading.querySelector(".hero-banner__inset");
    const frame = loading.querySelector(".hero-banner__frame");
    expect(inset).not.toBeNull();
    expect(frame).not.toBeNull();

    // Same inset and frame classes as the loaded state, so CSS gives them one box.
    expect(inset.querySelector(".hero-banner__frame")).toBe(frame);
    expect(frame.getAttribute("aria-hidden")).toBe("true");
    expect(frame.className).toContain("rounded-lg");
    expect(frame.className).toContain("bg-raised");
    expect(frame.textContent).toBe("");

    await act(async () => {
      pending.naturalWidth = 1600;
      pending.naturalHeight = 900;
      pending.onload();
    });
    expect(byTestId("hero-banner-loading")).toBeNull();
    const loadedFrame = container.querySelector(".hero-banner__frame");
    expect(loadedFrame.className).toContain("cursor-pointer");
  });

  test("the settled-empty state renders nothing and adds no geometry", async () => {
    DIMENSIONS["https://cdn.example.test/tall.jpg"] = [900, 1600];
    await mount([ev("tall")]);
    await settle();

    expect(container.innerHTML).toBe("");
    expect(container.querySelector(".hero-banner__inset")).toBeNull();
    expect(container.querySelector(".hero-banner__frame")).toBeNull();
  });
});

describe("P1b adds no artwork, promotion or duplicate markup", () => {
  test("the hero renders exactly one image and it is the event's own poster", async () => {
    DIMENSIONS["https://cdn.example.test/wide.jpg"] = [1600, 900];
    await mount([ev("wide", { title: "Delhi Print Fair" })]);
    await settle();

    const images = container.querySelectorAll("img");
    expect(images).toHaveLength(1);

    const img = byTestId("hero-slide-0").querySelector("img");
    expect(img).toBe(images[0]);
    expect(img.getAttribute("src")).toBe("https://cdn.example.test/wide.jpg");
    expect(img.getAttribute("alt")).toBe("Delhi Print Fair");
    expect(img.getAttribute("referrerpolicy")).toBe("no-referrer");
    expect(img.getAttribute("decoding")).toBe("async");
    expect(img.getAttribute("loading")).toBe("eager");
    expect(img.className).toContain("object-cover");
  });

  test("no Figma example poster, accent artwork or inline data image appears", async () => {
    DIMENSIONS["https://cdn.example.test/wide.jpg"] = [1600, 900];
    await mount([ev("wide")]);
    await settle();

    const html = container.innerHTML;
    expect(html).not.toMatch(/figma/i);
    expect(html).not.toMatch(/aesthetics/i);
    expect(html).not.toMatch(/data:image/i);
    expect(html).not.toMatch(/\.svg/i);
    // One hero section, one track, no second banner or hidden sample slide.
    expect(container.querySelectorAll("section")).toHaveLength(1);
    expect(container.querySelectorAll('[data-testid="hero-track"]')).toHaveLength(1);
  });
});

describe("HeroBanner.css — the P1b scope", () => {
  const MEDIA = "@media (max-width: 767.98px) {";
  const mediaIndex = BANNER_CSS.indexOf(MEDIA);
  const outsideMedia = mediaIndex === -1 ? BANNER_CSS : BANNER_CSS.slice(0, mediaIndex);
  const insideMedia = mediaIndex === -1 ? "" : BANNER_CSS.slice(mediaIndex);

  test("the wrapper is layout-transparent at every width", () => {
    const start = BANNER_CSS.indexOf(".clann-mobile-featured-slot {");
    expect(start).toBeGreaterThan(-1);
    const block = BANNER_CSS.slice(start, BANNER_CSS.indexOf("}", start));
    expect(block).toContain("display: contents;");
  });

  test("every banner rule is gated behind html.light below 768px", () => {
    expect(mediaIndex).toBeGreaterThan(-1);
    expect(outsideMedia).not.toContain("hero-banner__");
    expect(insideMedia).toContain("html.light .clann-mobile-featured-slot");
    expect(insideMedia).toContain(".hero-banner__inset");
    expect(insideMedia).toContain(".hero-banner__frame");
    // Exactly one media query, and it is the mobile gate.
    expect(BANNER_CSS.split("@media").length - 1).toBe(1);
  });

  test("20px inset, 32px gap, named 28px radius, 2080/1167 frame", () => {
    expect(insideMedia).toContain("--clann-featured-radius: 28px;");
    expect(insideMedia).toContain("padding: 32px 20px 0;");
    expect(insideMedia).toContain("aspect-ratio: 2080 / 1167;");
    expect(insideMedia).toContain("border-radius: var(--clann-featured-radius);");
    // The inset shorthand replaces, rather than adds to, the legacy padding.
    expect(insideMedia).not.toMatch(/padding-top|padding-left|padding-inline/);
  });

  test("only P0 mobile-light tokens and no elevation or artwork", () => {
    expect(insideMedia).toContain("rgb(var(--c-clann-canvas))");
    expect(insideMedia).toContain("rgb(var(--c-clann-raised))");
    expect(BANNER_CSS).not.toMatch(/url\(/);
    expect(BANNER_CSS).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(BANNER_CSS).not.toMatch(/box-shadow/);
    expect(BANNER_CSS).not.toMatch(/gradient/i);
  });

  test("the component keeps exactly one poster element and its attributes", () => {
    const src = fs.readFileSync(path.join(__dirname, "HeroBanner.jsx"), "utf8");
    expect((src.match(/<img/g) || []).length).toBe(1);
    expect(src).toContain('referrerPolicy="no-referrer"');
    expect(src).toContain('decoding="async"');
    expect(src).toContain('className="w-full h-full object-cover pointer-events-none"');
  });
});

/* ------------------------------------------------------------------------- */
/* P1b — the Home scope wrapper                                             */
/* ------------------------------------------------------------------------- */

describe("Home — the P1b scope wraps only the featured banner", () => {
  const { ThemeProvider } = require("next-themes");
  const { MemoryRouter } = require("react-router-dom");
  const Home = require("@/pages/Home").default;
  const { api } = require("@/lib/api");

  const HOME_EVENT = {
    event_id: "home-ev-1",
    title: "Delhi Print Fair",
    image_url: "https://cdn.example.test/home-wide.jpg",
    event_date: "2999-01-01",
    featured: true,
    mode: "Offline",
    category: "Workshop",
    homepage_category: "",
    is_government: false,
  };

  const stubFeed = (events) => {
    api.get.mockImplementation(async (path, config) => {
      if (path === "/events" && config && config.params && config.params.is_government) {
        return { data: [] };
      }
      if (path === "/events") return { data: events };
      return { data: [] };
    });
  };

  const renderHome = async () => {
    await act(async () => {
      root.render(
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
          <MemoryRouter initialEntries={["/"]}>
            <Home />
          </MemoryRouter>
        </ThemeProvider>
      );
    });
    await settle();
  };

  const slot = () => container.querySelector(".clann-mobile-featured-slot");

  test("the wrapper is a transparent div around exactly the hero section", async () => {
    DIMENSIONS["https://cdn.example.test/home-wide.jpg"] = [1600, 900];
    stubFeed([HOME_EVENT]);
    await renderHome();

    const scope = slot();
    expect(scope).not.toBeNull();
    expect(scope.tagName).toBe("DIV");
    expect(scope.className).toContain("clann-mobile-light");
    // No new hook for tests and no new landmark: the wrapper is inert.
    expect(scope.getAttribute("data-testid")).toBeNull();
    expect(scope.getAttribute("role")).toBeNull();

    const hero = byTestId("hero-banner");
    expect(hero).not.toBeNull();
    expect(scope.children).toHaveLength(1);
    expect(scope.firstElementChild).toBe(hero);

    // It scopes the banner only — never the header, the toggle or the feed.
    expect(scope.contains(byTestId("mobile-home-header"))).toBe(false);
    expect(scope.contains(byTestId("top-navbar"))).toBe(false);
    expect(scope.contains(byTestId("mode-toggle"))).toBe(false);
    expect(scope.contains(byTestId("whatsapp-bar-home"))).toBe(false);

    // The banner inside Home is the same component, with the same poster.
    expect(scope.querySelector(".hero-banner__inset")).not.toBeNull();
    expect(scope.querySelector(".hero-banner__frame").className).toContain("rounded-lg");
    expect(hero.querySelector("img").getAttribute("src")).toBe(HOME_EVENT.image_url);
    expect(byTestId("hero-slide-0").getAttribute("aria-label")).toBe(
      `Open ${HOME_EVENT.title}`
    );
  });

  test("an empty feed leaves the wrapper empty, so it reserves no space", async () => {
    stubFeed([]);
    await renderHome();

    const scope = slot();
    expect(scope).not.toBeNull();
    expect(scope.children).toHaveLength(0);
    expect(byTestId("hero-banner")).toBeNull();
    expect(byTestId("hero-banner-loading")).toBeNull();
    // display:contents means the empty wrapper cannot paint a gap or a block.
    expect(BANNER_CSS).toContain("display: contents;");
  });

  test("the P1a header wiring and Home's requests are untouched by P1b", async () => {
    stubFeed([]);
    await renderHome();

    const legacy = container.querySelector(".clann-mobile-home-legacy-slot");
    expect(legacy).not.toBeNull();
    expect(legacy.contains(byTestId("top-navbar"))).toBe(true);
    expect(byTestId("mobile-home-header")).not.toBeNull();
    expect(slot().contains(byTestId("mobile-home-header"))).toBe(false);

    const requested = api.get.mock.calls.map(([path]) => path);
    expect(requested.filter((path) => path === "/events")).toHaveLength(2);
    const governmentCall = api.get.mock.calls.find(
      ([, config]) => config && config.params && config.params.is_government
    );
    expect(governmentCall).toBeDefined();
    // Guests never fetch /saved.
    expect(requested).not.toContain("/saved");
  });
});
