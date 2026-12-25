/**
 * P1c — MobileExploreClann tests.
 *
 * What this file proves:
 *   1. Structure and order: one labelled section, one heading, four tiles in
 *      the documented DOM order with the exact test ids and labels.
 *   2. Behaviour: the three REAL tiles each produce exactly one category
 *      callback with the existing chip word; Cultural Events only toggles the
 *      local status and never touches the category, the network or a route.
 *   3. The nine founder assets are the only artwork, in the documented slots, all
 *      decorative.
 *   4. The scoped CSS as written — visibility gate, 67×4px grid, row spans,
 *      14px radius, 39.4% art box, purple fallback token — because jsdom
 *      computes no layout. Pixels and contrast remain a browser check and are
 *      reported as unverified rather than claimed here.
 *
 * Rendered with react-dom/client + act: @testing-library/react is deliberately
 * not a dependency of this repo.
 */

const React = require("react");
const { act } = React;
const { createRoot } = require("react-dom/client");
const fs = require("fs");
const path = require("path");

/* jsdom has no TextEncoder/TextDecoder and react-router's development build
 * reads TextEncoder at module scope, so it is polyfilled before the router is
 * required (everything below uses require, so that order holds). */
const { TextEncoder, TextDecoder } = require("util");
if (typeof global.TextEncoder === "undefined") global.TextEncoder = TextEncoder;
if (typeof global.TextDecoder === "undefined") global.TextDecoder = TextDecoder;

/* react-router-dom 7.15's published package points `main` at dist/main.js,
 * which the tarball does not contain, so Jest's CJS resolver cannot load it
 * (webpack uses the `exports` map and is unaffected). These mocks hand back the
 * REAL package from its own CommonJS files; the Home block below uses
 * MemoryRouter, Link and useLocation. */
jest.mock(
  "react-router/dom",
  () => require("../../node_modules/react-router/dist/development/dom-export.js"),
  { virtual: true }
);
jest.mock(
  "react-router-dom",
  () => require("../../node_modules/react-router-dom/dist/index.js"),
  { virtual: true }
);

/* Home reads the signed-in user from AuthContext; the integration block swaps
 * that value instead of standing up the provider (which would call /auth/me). */
let mockHomeUser = null;
jest.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ user: mockHomeUser, loading: false }),
}));

jest.mock("@/lib/api", () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}));

/* Mutable copy of the flag so one block can switch it off and the next test
 * starts from the shipped state again. The two P1a flags are not used here. */
jest.mock("@/lib/prototype", () => ({
  mobileHomeNotifications: { name: "mobileHomeNotifications", enabled: true },
  mobileHomeLocationEdit: { name: "mobileHomeLocationEdit", enabled: true },
  mobileExploreCultural: { name: "mobileExploreCultural", enabled: true },
}));

const MobileExploreClann = require("./MobileExploreClann").default;
const {
  CULTURAL_COMING_SOON,
  EXPLORE_HEADING,
  EXPLORE_REAL_TILES,
  MOBILE_EXPLORE_ASSETS,
} = require("./MobileExploreClann");
const { api } = require("@/lib/api");
const { mobileExploreCultural } = require("@/lib/prototype");

const CSS = fs.readFileSync(path.join(__dirname, "MobileExploreClann.css"), "utf8");

/** Declaration block of one selector, including grouped selector lists. */
const declarations = (selector) => {
  const start = CSS.indexOf(selector);
  if (start === -1) throw new Error(`selector not found in CSS: ${selector}`);
  const brace = CSS.indexOf("{", start);
  const strayClose = CSS.indexOf("}", start);
  if (strayClose !== -1 && strayClose < brace) {
    throw new Error(`selector is not attached to a rule: ${selector}`);
  }
  return CSS.slice(brace, CSS.indexOf("}", brace));
};

const MEDIA = "@media (max-width: 767.98px) {";
const mediaIndex = CSS.indexOf(MEDIA);
const mediaBlock = mediaIndex === -1 ? "" : CSS.slice(mediaIndex, CSS.indexOf("\n}", mediaIndex) + 2);

const SCOPE = "html.light .clann-mobile-explore";

let container;
let root;

const q = (testid) => container.querySelector(`[data-testid="${testid}"]`);
const tiles = () => [...container.querySelectorAll(".clann-mobile-explore__tile")];

const render = async ({ activeCategory = "All", onSelectCategory = jest.fn() } = {}) => {
  const onSelect = onSelectCategory;
  await act(async () => {
    root.render(
      React.createElement(MobileExploreClann, {
        activeCategory,
        onSelectCategory: onSelect,
      })
    );
  });
  return onSelect;
};

const click = async (element) => {
  await act(async () => {
    element.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
};

const settle = async (rounds = 6) => {
  for (let i = 0; i < rounds; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  }
};

const press = async (key) => {
  await act(async () => {
    document.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  });
};

beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  jest.clearAllMocks();
  mobileExploreCultural.enabled = true;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => {
    root.unmount();
  });
  container.remove();
  mobileExploreCultural.enabled = true;
});

describe("MobileExploreClann — structure", () => {
  test("one section, labelled by its own heading", async () => {
    await render();

    const section = q("mobile-explore-clann");
    expect(section).not.toBeNull();
    expect(section.tagName).toBe("SECTION");
    expect(section.className).toContain("clann-mobile-light");
    expect(section.getAttribute("aria-labelledby")).toBe("mobile-explore-heading-label");
    expect(container.querySelectorAll("section")).toHaveLength(1);

    const heading = q("mobile-explore-heading");
    expect(heading.tagName).toBe("H2");
    expect(heading.id).toBe("mobile-explore-heading-label");
    expect(heading.textContent).toBe(EXPLORE_HEADING);
    expect(EXPLORE_HEADING).toBe("Explore your Clann");
    expect(heading.className).toContain("t-clann-body");
    // Not a control and not focusable.
    expect(heading.getAttribute("tabindex")).toBeNull();
    expect(heading.getAttribute("role")).toBeNull();

    expect(q("mobile-explore-grid")).not.toBeNull();
  });

  test("four tiles in the documented DOM order with the exact ids and labels", async () => {
    await render();

    const order = tiles().map((tile) => ({
      testid: tile.getAttribute("data-testid"),
      label: tile.getAttribute("aria-label") || tile.textContent.trim(),
      tag: tile.tagName,
    }));

    expect(order).toEqual([
      { testid: "mobile-explore-workshops", label: "Workshops", tag: "BUTTON" },
      { testid: "mobile-explore-conferences", label: "Conferences", tag: "BUTTON" },
      { testid: "mobile-explore-hackathons", label: "Hackathons", tag: "BUTTON" },
      { testid: "mobile-explore-cultural", label: "Cultural Events", tag: "BUTTON" },
    ]);

    // The two-word label really is two lines in the DOM.
    const culturalLines = q("mobile-explore-cultural").querySelectorAll(
      ".clann-mobile-explore__title-line"
    );
    expect([...culturalLines].map((line) => line.textContent)).toEqual([
      "Cultural",
      "Events",
    ]);
  });

  test("every tile carries the artwork stack and the decorative arrow", async () => {
    await render();

    for (const tile of tiles()) {
      expect(tile.querySelectorAll(".clann-mobile-explore__dots")).toHaveLength(1);
      expect(tile.querySelectorAll(".clann-mobile-explore__art")).toHaveLength(1);
      expect(tile.querySelectorAll(".clann-mobile-explore__arrow")).toHaveLength(1);
      expect(tile.querySelectorAll(".clann-mobile-explore__title")).toHaveLength(1);
    }

    // 4 tiles × (dots + art + arrow) — the title is live DOM text, never an image.
    expect(container.querySelectorAll("img")).toHaveLength(12);
  });
});

describe("MobileExploreClann — REAL category tiles", () => {
  test("each real tile makes exactly one call with the existing chip word", async () => {
    const onSelect = await render();
    expect(EXPLORE_REAL_TILES.map((tile) => tile.category)).toEqual([
      "Workshops",
      "Conferences",
      "Hackathons",
    ]);

    await click(q("mobile-explore-workshops"));
    expect(onSelect).toHaveBeenLastCalledWith("Workshops");
    expect(onSelect).toHaveBeenCalledTimes(1);

    await click(q("mobile-explore-conferences"));
    expect(onSelect).toHaveBeenLastCalledWith("Conferences");
    expect(onSelect).toHaveBeenCalledTimes(2);

    await click(q("mobile-explore-hackathons"));
    expect(onSelect).toHaveBeenLastCalledWith("Hackathons");
    expect(onSelect).toHaveBeenCalledTimes(3);
  });

  test("aria-pressed reflects the one existing category and nothing else", async () => {
    await render({ activeCategory: "Workshops" });

    expect(q("mobile-explore-workshops").getAttribute("aria-pressed")).toBe("true");
    expect(q("mobile-explore-conferences").getAttribute("aria-pressed")).toBe("false");
    expect(q("mobile-explore-hackathons").getAttribute("aria-pressed")).toBe("false");
    // Cultural is a prototype, never a selected filter.
    expect(q("mobile-explore-cultural").getAttribute("aria-pressed")).toBeNull();

    await act(async () => {
      root.unmount();
    });
    root = createRoot(container);

    // Any other existing chip (Meetups, Walks, Art & Sketch, All) leaves tiles unpressed.
    await render({ activeCategory: "Meetups" });
    for (const id of ["workshops", "conferences", "hackathons"]) {
      expect(q(`mobile-explore-${id}`).getAttribute("aria-pressed")).toBe("false");
    }
  });

  test("the section itself makes no request", async () => {
    const onSelect = await render({ activeCategory: "All" });
    await click(q("mobile-explore-conferences"));

    expect(api.get).not.toHaveBeenCalled();
    expect(api.post).not.toHaveBeenCalled();
    expect(api.put).not.toHaveBeenCalled();
    expect(api.delete).not.toHaveBeenCalled();
    expect(onSelect).toHaveBeenCalledTimes(1);
  });
});

describe("MobileExploreClann — Cultural Events is LOCAL_ONLY", () => {
  test("it shows the exact copy and clears on a second press", async () => {
    const onSelect = await render();

    const status = q("mobile-explore-status");
    expect(status).not.toBeNull();
    expect(status.getAttribute("role")).toBe("status");
    expect(status.getAttribute("data-prototype")).toBe("mobileExploreCultural");
    expect(status.textContent).toBe("");

    await click(q("mobile-explore-cultural"));
    expect(q("mobile-explore-status").textContent).toBe("Cultural events are coming soon.");
    expect(CULTURAL_COMING_SOON).toBe("Cultural events are coming soon.");

    await click(q("mobile-explore-cultural"));
    expect(q("mobile-explore-status").textContent).toBe("");

    // Never a category change, never a request, never a route.
    expect(onSelect).not.toHaveBeenCalled();
    expect(api.get).not.toHaveBeenCalled();
    expect(q("mobile-explore-cultural").getAttribute("aria-pressed")).toBeNull();
  });

  test("Escape clears it and a real tile clears it too", async () => {
    const onSelect = await render();

    await click(q("mobile-explore-cultural"));
    expect(q("mobile-explore-status").textContent).toBe(CULTURAL_COMING_SOON);
    await press("Escape");
    expect(q("mobile-explore-status").textContent).toBe("");

    await click(q("mobile-explore-cultural"));
    expect(q("mobile-explore-status").textContent).toBe(CULTURAL_COMING_SOON);
    await click(q("mobile-explore-hackathons"));
    expect(q("mobile-explore-status").textContent).toBe("");
    expect(onSelect).toHaveBeenCalledWith("Hackathons");
  });

  test("the tile exposes its prototype name and no count or promise", async () => {
    await render();

    const cultural = q("mobile-explore-cultural");
    expect(cultural.getAttribute("data-prototype")).toBe("mobileExploreCultural");
    expect(container.textContent).not.toMatch(/\d+\s+(events|tiles|results)/i);
    expect(container.textContent).not.toMatch(/coming soon/i);
    await click(cultural);
    expect(container.textContent.match(/coming soon/gi)).toHaveLength(1);
  });
});

describe("MobileExploreClann — flag switched off", () => {
  test("the decorative slot stays, the control and status are gone", async () => {
    mobileExploreCultural.enabled = false;
    await render();

    expect(q("mobile-explore-cultural")).toBeNull();
    expect(q("mobile-explore-status")).toBeNull();

    const slot = container.querySelector(".clann-mobile-explore__tile--static");
    expect(slot).not.toBeNull();
    expect(slot.tagName).toBe("SPAN");
    // Same geometry classes as the live tile, so the grid does not reflow.
    expect(slot.className).toContain("clann-mobile-explore__tile--culture");
    expect(slot.getAttribute("tabindex")).toBeNull();
    expect(slot.getAttribute("role")).toBeNull();
    expect(slot.querySelector("button")).toBeNull();
    expect(tiles()).toHaveLength(4);

    // The three real tiles are unaffected.
    expect(q("mobile-explore-workshops")).not.toBeNull();
    expect(q("mobile-explore-conferences")).not.toBeNull();
    expect(q("mobile-explore-hackathons")).not.toBeNull();
  });
});

describe("MobileExploreClann — the nine founder assets", () => {
  const EXPECTED = [
    "/brand/redesign/explore-clann/workshops-dots.png",
    "/brand/redesign/explore-clann/workshops-art.png",
    "/brand/redesign/explore-clann/conference-dots.png",
    "/brand/redesign/explore-clann/conference-art.png",
    "/brand/redesign/explore-clann/hackathons-dots.png",
    "/brand/redesign/explore-clann/hackathons-art.png",
    "/brand/redesign/explore-clann/culture-dots.png",
    "/brand/redesign/explore-clann/culture-art.png",
    "/brand/redesign/explore-clann/tile-arrow.svg",
  ];

  test("exactly the nine same-origin files are used", async () => {
    await render();

    const sources = [...container.querySelectorAll("img")].map((img) =>
      img.getAttribute("src")
    );
    expect([...new Set(sources)].sort()).toEqual([...EXPECTED].sort());
    expect(Object.values(MOBILE_EXPLORE_ASSETS).sort()).toEqual([...EXPECTED].sort());
    // Same-origin only: no remote Figma or stock host.
    for (const src of sources) {
      expect(src.startsWith("/brand/redesign/explore-clann/")).toBe(true);
      expect(src).not.toMatch(/^https?:/);
    }
  });

  test("all artwork is decorative and never the interactive target", async () => {
    await render();

    for (const img of container.querySelectorAll("img")) {
      expect(img.getAttribute("alt")).toBe("");
      expect(img.getAttribute("aria-hidden")).toBe("true");
      expect(img.getAttribute("tabindex")).toBeNull();
      expect(img.closest("button, a")).not.toBe(img);
    }
  });
});

describe("MobileExploreClann.css — the scoped contract", () => {
  test("hidden by default; shown only inside html.light below 768px", () => {
    expect(declarations(".clann-mobile-explore")).toContain("display: none;");
    expect(mediaIndex).toBeGreaterThan(-1);
    expect(mediaBlock).toContain(`${SCOPE} {`);
    expect(mediaBlock).toContain("display: block;");
    expect(mediaBlock).toContain("padding: 32px 20px 0;");
    expect(mediaBlock).toContain("background-color: rgb(var(--c-clann-canvas));");
    // Exactly one media query, and nothing scoped outside it.
    expect(CSS.split("@media").length - 1).toBe(1);
    const outside = CSS.slice(0, mediaIndex);
    expect(outside).not.toContain("clann-mobile-explore__");
  });

  test("the two scoped tokens: purple fallback and 14px tile radius", () => {
    expect(mediaBlock).toContain("--c-clann-explore-purple: 150 92 225;");
    expect(mediaBlock).toContain("--clann-explore-tile-radius: 14px;");
    expect(mediaBlock).toContain("border-radius: var(--clann-explore-tile-radius);");
    // No global radius override.
    expect(CSS).not.toContain("--radius");
  });

  test("a 67-row 4px grid with a 16px gutter and the four measured spans", () => {
    const grid = declarations(`${SCOPE} .clann-mobile-explore__grid`);
    expect(grid).toContain("grid-template-columns: repeat(2, minmax(0, 1fr));");
    expect(grid).toContain("grid-template-rows: repeat(67, 4px);");
    expect(grid).toContain("column-gap: 16px;");
    expect(grid).toContain("row-gap: 0;");

    const spans = {
      workshops: ["grid-column: 1;", "grid-row: 1 / span 42;"],
      conferences: ["grid-column: 2;", "grid-row: 1 / span 28;"],
      hackathons: ["grid-column: 1;", "grid-row: 47 / span 21;"],
      culture: ["grid-column: 2;", "grid-row: 33 / span 35;"],
    };
    for (const [tile, expected] of Object.entries(spans)) {
      const block = declarations(
        `${SCOPE} .clann-mobile-explore__tile--${tile}`
      );
      for (const declaration of expected) expect(block).toContain(declaration);
      expect(block).toContain("background-color:");
    }
  });

  test("artwork layers: clipped dots, 39.4% right-hand art, intrinsic arrow", () => {
    const tile = declarations(`${SCOPE} .clann-mobile-explore__tile`);
    expect(tile).toContain("overflow: hidden;");
    expect(tile).toContain("width: 100%;");
    expect(tile).toContain("height: 100%;");

    const dots = declarations(`${SCOPE} .clann-mobile-explore__dots`);
    expect(dots).toContain("position: absolute;");
    expect(dots).toContain("inset: 0;");
    expect(dots).toContain("object-fit: cover;");
    expect(dots).toContain("object-position: center;");

    const art = declarations(`${SCOPE} .clann-mobile-explore__art`);
    expect(art).toContain("right: 0;");
    expect(art).toContain("top: 0;");
    expect(art).toContain("width: 39.4%;");
    expect(art).toContain("height: 100%;");
    expect(art).toContain("object-fit: cover;");

    const arrow = declarations(`${SCOPE} .clann-mobile-explore__arrow`);
    expect(arrow).toContain("bottom: 8px;");
    expect(arrow).toContain("margin: 0 auto;");
    // The 22px size is intrinsic: no width/height token in CSS.
    expect(arrow).not.toContain("width:");
    expect(arrow).not.toContain("height:");

    for (const block of [dots, art, arrow]) {
      expect(block).toContain("pointer-events: none;");
    }
  });

  test("titles sit in the left 60.6% at the two measured type sizes", () => {
    const title = declarations(
      `${SCOPE} .clann-mobile-explore__tile .clann-mobile-explore__title`
    );
    expect(title).toContain("top: 12px;");
    expect(title).toContain("left: 12px;");
    expect(title).toContain("max-width: calc(60.6% - 20px);");

    for (const purple of ["workshops", "culture"]) {
      const block = declarations(
        `${SCOPE} .clann-mobile-explore__tile--${purple} .clann-mobile-explore__title`
      );
      expect(block).toContain("font-size: 24px;");
      expect(block).toContain("line-height: 25.6564px;");
      expect(block).toContain("rgb(var(--c-clann-on-purple))");
    }
    for (const orange of ["conferences", "hackathons"]) {
      const block = declarations(
        `${SCOPE} .clann-mobile-explore__tile--${orange} .clann-mobile-explore__title`
      );
      expect(block).toContain("font-size: 22px;");
      expect(block).toContain("line-height: 25.6564px;");
      expect(block).toContain("rgb(var(--c-clann-on-action))");
    }
  });

  test("selected inset outline and the outward focus ring", () => {
    const selected = declarations(
      `${SCOPE} .clann-mobile-explore__tile[aria-pressed="true"]`
    );
    expect(selected).toContain("outline: 2px solid rgb(var(--c-clann-ink));");
    expect(selected).toContain("outline-offset: -4px;");

    const focus = declarations(`${SCOPE} .clann-mobile-explore__tile:focus-visible`);
    expect(focus).toContain("outline: 2px solid rgb(var(--c-clann-focus));");
    expect(focus).toContain("outline-offset: 2px;");

    // Declared after the selected rule so focus wins when a tile has both.
    expect(CSS.indexOf(".clann-mobile-explore__tile:focus-visible")).toBeGreaterThan(
      CSS.indexOf('.clann-mobile-explore__tile[aria-pressed="true"]')
    );
  });

  test("no hex, no remote asset, no elevation, gradient or texture", () => {
    expect(CSS).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(CSS).not.toMatch(/url\(/);
    expect(CSS).not.toMatch(/gradient/i);
    expect(CSS).not.toMatch(/backdrop/i);
    expect(CSS).not.toMatch(/\bgrain\b/i);
    // No hover motion on the tiles.
    expect(CSS).not.toMatch(/:hover/);
    // Elevation and transforms are only ever switched off, never added.
    const count = (re) => (CSS.match(re) || []).length;
    expect(count(/box-shadow:/g)).toBe(count(/box-shadow:\s*none/g));
    expect(count(/transform:/g)).toBe(count(/transform:\s*none/g));
  });
});

/* ------------------------------------------------------------------------- */
/* P1c — Home integration                                                   */
/* ------------------------------------------------------------------------- */

describe("Home — Explore your Clann is wired to the existing filters", () => {
  const { MemoryRouter } = require("react-router-dom");
  const { ThemeProvider } = require("next-themes");
  const Home = require("@/pages/Home").default;

  const FIXTURE = {
    event_id: "explore-ev-1",
    title: "Delhi Print Fair",
    image_url: "https://cdn.example.test/explore-wide.jpg",
    event_date: "2999-01-01",
    featured: false,
    mode: "Offline",
    category: "Workshop",
    homepage_category: "",
    is_government: false,
  };

  const stubFeed = () => {
    api.get.mockImplementation(async (path, config) => {
      if (path === "/events" && config && config.params && config.params.is_government) {
        return { data: [] };
      }
      if (path === "/events") return { data: [FIXTURE] };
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
    await settle(8);
  };

  const eventCalls = () =>
    api.get.mock.calls.filter(([path]) => path === "/events");

  const chip = (name) => container.querySelector(`[data-testid="chip-${name}"]`);
  const scrollSpy = jest.fn();

  beforeEach(() => {
    mockHomeUser = null;
    stubFeed();
    // jsdom has no layout: assert the REQUEST, never a real scroll position.
    Element.prototype.scrollIntoView = scrollSpy;
  });

  afterEach(() => {
    mockHomeUser = null;
    delete Element.prototype.scrollIntoView;
  });

  test("the section sits after the featured banner and before the reminder", async () => {
    await renderHome();

    const explore = q("mobile-explore-clann");
    expect(explore).not.toBeNull();

    const featuredSlot = container.querySelector(".clann-mobile-featured-slot");
    expect(featuredSlot).not.toBeNull();
    expect(featuredSlot.nextElementSibling).toBe(explore);

    const reminder = container.querySelector('[data-testid="whatsapp-bar-home"]');
    expect(explore.nextElementSibling).toBe(reminder);

    // Placement relative to the other existing blocks is otherwise untouched.
    expect(container.querySelector('[data-testid="mode-toggle"]')).not.toBeNull();
    expect(q("category-filter")).not.toBeNull();
    expect(q("mobile-home-header")).not.toBeNull();
    expect(q("top-navbar")).not.toBeNull();
  });

  test("an empty featured banner adds no box, and Explore still follows it", async () => {
    api.get.mockImplementation(async (path, config) => {
      if (path === "/events") return { data: [] };
      return { data: [] };
    });
    await renderHome();

    // No banner section, and no loading block either: it settled to null.
    expect(container.querySelector('[data-testid="hero-banner"]')).toBeNull();
    expect(container.querySelector('[data-testid="hero-banner-loading"]')).toBeNull();

    const explore = q("mobile-explore-clann");
    const featuredSlot = container.querySelector(".clann-mobile-featured-slot");
    expect(featuredSlot.children).toHaveLength(0);
    expect(featuredSlot.nextElementSibling).toBe(explore);
    expect(explore.nextElementSibling).toBe(
      container.querySelector('[data-testid="whatsapp-bar-home"]')
    );
  });

  test("Workshops, Conferences and Hackathons reuse the existing mapped filters", async () => {
    await renderHome();
    const baseline = eventCalls().length;

    await click(q("mobile-explore-workshops"));
    await settle(4);
    expect(chip("workshops").getAttribute("aria-pressed")).toBe("true");
    expect(eventCalls()).toHaveLength(baseline + 1);
    expect(eventCalls().at(-1)[1].params).toEqual({ category: "Workshop" });
    expect(q("mobile-explore-workshops").getAttribute("aria-pressed")).toBe("true");
    // The existing mode selection is untouched.
    expect(q("mode-both").getAttribute("aria-pressed")).toBe("true");

    await click(q("mobile-explore-conferences"));
    await settle(4);
    expect(chip("conferences").getAttribute("aria-pressed")).toBe("true");
    expect(eventCalls().at(-1)[1].params).toEqual({ category: "Conference" });
    expect(chip("workshops").getAttribute("aria-pressed")).toBe("false");

    await click(q("mobile-explore-hackathons"));
    await settle(4);
    expect(chip("hackathons").getAttribute("aria-pressed")).toBe("true");
    expect(eventCalls().at(-1)[1].params).toEqual({ category: "Hackathon" });
    expect(eventCalls()).toHaveLength(baseline + 3);
    expect(q("mode-both").getAttribute("aria-pressed")).toBe("true");
  });

  test("one activation is one category update and one scroll request", async () => {
    await renderHome();
    const baseline = eventCalls().length;
    scrollSpy.mockClear();

    await click(q("mobile-explore-conferences"));
    await settle(4);

    expect(eventCalls()).toHaveLength(baseline + 1);
    expect(scrollSpy).toHaveBeenCalledTimes(1);
    expect(scrollSpy).toHaveBeenCalledWith({ block: "start", behavior: "auto" });
  });

  test("Cultural Events shows its copy and changes no filter and no request", async () => {
    await renderHome();
    const baseline = eventCalls().length;
    scrollSpy.mockClear();

    await click(q("mobile-explore-cultural"));
    await settle(4);

    expect(q("mobile-explore-status").textContent).toBe(CULTURAL_COMING_SOON);
    // No category change: All is still the selected chip and no tile is pressed.
    expect(chip("all").getAttribute("aria-pressed")).toBe("true");
    for (const id of ["workshops", "conferences", "hackathons"]) {
      expect(q(`mobile-explore-${id}`).getAttribute("aria-pressed")).toBe("false");
    }
    // No extra event request, no scroll, no route change.
    expect(eventCalls()).toHaveLength(baseline);
    expect(scrollSpy).not.toHaveBeenCalled();

    await click(q("mobile-explore-cultural"));
    expect(q("mobile-explore-status").textContent).toBe("");
  });

  test("the existing chips still select the same tiles", async () => {
    await renderHome();

    await click(chip("workshops"));
    await settle(4);
    expect(q("mobile-explore-workshops").getAttribute("aria-pressed")).toBe("true");

    await click(chip("all"));
    await settle(4);
    for (const id of ["workshops", "conferences", "hackathons"]) {
      expect(q(`mobile-explore-${id}`).getAttribute("aria-pressed")).toBe("false");
    }
  });
});
