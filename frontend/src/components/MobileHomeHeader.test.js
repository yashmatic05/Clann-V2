/**
 * P1a — MobileHomeHeader tests.
 *
 * Two things this file can prove honestly, and one it deliberately does not:
 *
 *   1. Behaviour in a real DOM: route targets, which existing profile fields
 *      are shown, the LOCAL_ONLY prototype statuses (including flag-off), and
 *      that neither prototype touches the network.
 *   2. The measured geometry as written: jsdom computes no layout, so the
 *      pixel contract (24/20 insets, 48px row, 112x48 pill, 48x48 profile,
 *      176px cluster, 25px location, 17px/8px line boxes) is asserted against
 *      the CSS source, and the responsive/theme switch is asserted against the
 *      media query in that same file.
 *
 * Responsive and theme isolation at 375/430/768/1280 in both themes is a
 * browser check; it is reported as not verified rather than claimed here.
 *
 * Rendered with react-dom/client + MemoryRouter: @testing-library/react is
 * deliberately not a dependency of this repo (see ThemeToggle.test.js).
 */

const fs = require("fs");
const path = require("path");
const React = require("react");
const { act } = React;
const { createRoot } = require("react-dom/client");

/* jsdom has no TextEncoder/TextDecoder, and react-router's development build
 * reads TextEncoder at module scope. The polyfill has to run before the router
 * is required, so this file uses require() rather than hoisted import
 * statements for everything that pulls the router in. */
const { TextEncoder, TextDecoder } = require("util");
if (typeof global.TextEncoder === "undefined") global.TextEncoder = TextEncoder;
if (typeof global.TextDecoder === "undefined") global.TextDecoder = TextDecoder;

/* react-router-dom 7 declares "main": "./dist/main.js", which the published
 * package does not ship; CRA's webpack build resolves it through the "exports"
 * map, but the jest 27 resolver in react-scripts 5 cannot, which is why every
 * other test in this repo mocks the module. This mock hands back the REAL
 * package (its CommonJS build) instead of a stub, so MemoryRouter, Link and the
 * route context behave exactly as they do in the app. */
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

jest.mock("@/lib/api", () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}));

/* Home reads the signed-in user from AuthContext; the integration block below
 * swaps that value instead of standing up the provider (which would call
 * /auth/me). Nothing else about the context is changed. */
let mockHomeUser = null;
jest.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ user: mockHomeUser, loading: false }),
}));

/* Mutable copies of the two flags so one describe block can switch them off and
 * the next test starts from the shipped state again. */
jest.mock("@/lib/prototype", () => ({
  mobileHomeNotifications: { name: "mobileHomeNotifications", enabled: true },
  mobileHomeLocationEdit: { name: "mobileHomeLocationEdit", enabled: true },
}));

/* Loaded after the mocks and the polyfill (order matters only for those). */
const { MemoryRouter } = require("react-router-dom");
const MobileHomeHeader = require("./MobileHomeHeader").default;
const {
  FALLBACK_LOCATION_CITY,
  FALLBACK_LOCATION_NAME,
  LOCATION_EDIT_COMING_SOON,
  MOBILE_HOME_HEADER_ASSETS,
  NOTIFICATIONS_COMING_SOON,
} = require("./MobileHomeHeader");
const { api } = require("@/lib/api");
const {
  mobileHomeLocationEdit,
  mobileHomeNotifications,
} = require("@/lib/prototype");

const CSS = fs.readFileSync(path.join(__dirname, "MobileHomeHeader.css"), "utf8").replace(/\r\n/g, "\n");
/* Home is only pulled in by the integration block; requiring it here keeps the
 * router/TextEncoder ordering above intact. */
const Home = require("@/pages/Home").default;
const { ThemeProvider } = require("next-themes");

/** The declaration block of one exact selector, as written in the CSS file. */
const declarations = (selector) => {
  const start = CSS.indexOf(`${selector} {`);
  if (start === -1) throw new Error(`selector not found in CSS: ${selector}`);
  return CSS.slice(start, CSS.indexOf("}", start));
};

const MOBILE_LIGHT_MEDIA = "@media (max-width: 767.98px) {";
const mediaStart = CSS.indexOf(MOBILE_LIGHT_MEDIA);
/* The media query ends at the first closing brace that starts a line; the
 * nested rules inside it are indented, so they never match. */
const mediaBlock =
  mediaStart === -1 ? "" : CSS.slice(mediaStart, CSS.indexOf("\n}", mediaStart) + 2);

const MEMBER = {
  name: "A Member",
  org_name: "Lady Shri Ram College for Women",
  city: "Lajpat Nagar",
};

let container;
let root;

const q = (testid) => container.querySelector(`[data-testid="${testid}"]`);
const byClass = (name) => container.querySelector(`.${name}`);

const render = async (user = null, route = "/") => {
  await act(async () => {
    root.render(
      <MemoryRouter initialEntries={[route]}>
        <MobileHomeHeader user={user} />
      </MemoryRouter>
    );
  });
};

const click = async (element) => {
  await act(async () => {
    element.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
};

const press = async (key) => {
  await act(async () => {
    document.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  });
};

beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  jest.clearAllMocks();
  mobileHomeNotifications.enabled = true;
  mobileHomeLocationEdit.enabled = true;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => {
    root.unmount();
  });
  container.remove();
  mobileHomeNotifications.enabled = true;
  mobileHomeLocationEdit.enabled = true;
});

describe("MobileHomeHeader — real navigation", () => {
  test("a guest: logo → /, calendar → /calendar, profile → /auth", async () => {
    await render(null);

    expect(q("mobile-home-header")).not.toBeNull();
    expect(q("mobile-home-brand-logo").getAttribute("href")).toBe("/");
    expect(q("mobile-home-brand-logo").getAttribute("aria-label")).toBe("Clann");
    expect(q("mobile-home-calendar").getAttribute("href")).toBe("/calendar");
    expect(q("mobile-home-calendar").getAttribute("aria-label")).toBe("Open calendar");
    expect(q("mobile-home-profile").getAttribute("href")).toBe("/auth");
    expect(q("mobile-home-profile").getAttribute("aria-label")).toBe("Sign in or sign up");
  });

  test("a signed-in user: profile → /profile with the existing user", async () => {
    await render(MEMBER);

    expect(q("mobile-home-profile").getAttribute("href")).toBe("/profile");
    expect(q("mobile-home-profile").getAttribute("aria-label")).toBe("Go to your profile");
    expect(q("mobile-home-location-name").textContent).toBe(MEMBER.org_name);
    expect(q("mobile-home-location-city").textContent).toBe(MEMBER.city);
  });

  test("the header is a single banner landmark with the documented test id", async () => {
    await render(null);

    const headers = container.querySelectorAll("header");
    expect(headers).toHaveLength(1);
    expect(headers[0].getAttribute("data-testid")).toBe("mobile-home-header");
    expect(headers[0].className).toContain("clann-mobile-light");
  });
});

describe("MobileHomeHeader — existing profile fields and honest fallbacks", () => {
  test("a guest sees Location / Delhi NCR, never a sample account", async () => {
    await render(null);

    expect(q("mobile-home-location-name").textContent).toBe(FALLBACK_LOCATION_NAME);
    expect(q("mobile-home-location-city").textContent).toBe(FALLBACK_LOCATION_CITY);
    expect(container.textContent).not.toMatch(/university|college|sample|avatar/i);
  });

  test("empty and whitespace-only fields fall back independently", async () => {
    await render({ org_name: "   ", city: "" });
    expect(q("mobile-home-location-name").textContent).toBe(FALLBACK_LOCATION_NAME);
    expect(q("mobile-home-location-city").textContent).toBe(FALLBACK_LOCATION_CITY);

    await render({ org_name: "", city: "Hauz Khas" });
    expect(q("mobile-home-location-name").textContent).toBe(FALLBACK_LOCATION_NAME);
    expect(q("mobile-home-location-city").textContent).toBe("Hauz Khas");

    await render({ org_name: "Clann Collective", city: undefined });
    expect(q("mobile-home-location-name").textContent).toBe("Clann Collective");
    expect(q("mobile-home-location-city").textContent).toBe(FALLBACK_LOCATION_CITY);
  });

  test("non-string values are never rendered as a location", async () => {
    await render({ org_name: 42, city: { name: "Nope" } });

    expect(q("mobile-home-location-name").textContent).toBe(FALLBACK_LOCATION_NAME);
    expect(q("mobile-home-location-city").textContent).toBe(FALLBACK_LOCATION_CITY);
  });

  test("profile text is plain text — markup in a field is never interpreted", async () => {
    const raw = "<b>Bold Org</b> & <img src=x>";
    await render({ org_name: raw, city: "Delhi" });

    expect(q("mobile-home-location-name").textContent).toBe(raw);
    expect(q("mobile-home-location-name").querySelector("b")).toBeNull();
    expect(q("mobile-home-location-name").querySelector("img")).toBeNull();
  });

  test("a long organisation name stays whole in the DOM so CSS can ellipsize it", async () => {
    const longName = "The Extremely Long Named Organisation of Delhi NCR Collective Arts Society".repeat(2);
    await render({ org_name: longName, city: "Delhi NCR" });

    expect(q("mobile-home-location-name").textContent).toBe(longName);
    // The pencil is not pushed out of the row by the long label.
    expect(q("mobile-home-edit-location")).not.toBeNull();
  });
});

describe("MobileHomeHeader — the five supplied assets", () => {
  test("every export is rendered from the committed same-origin path", async () => {
    await render(MEMBER);

    const expected = {
      logo: "/brand/redesign/mobile-home-header/logo.svg",
      calendarNotifications: "/brand/redesign/mobile-home-header/calendar-notifications.svg",
      profile: "/brand/redesign/mobile-home-header/profile.svg",
      location: "/brand/redesign/mobile-home-header/location.svg",
      edit: "/brand/redesign/mobile-home-header/edit.svg",
    };
    expect(MOBILE_HOME_HEADER_ASSETS).toEqual(expected);

    const sources = [...container.querySelectorAll("img")].map((img) => img.getAttribute("src"));
    expect(sources.sort()).toEqual(Object.values(expected).sort());
  });

  test("the artwork is decorative: no alt text, aria-hidden, out of the tab order", async () => {
    await render(MEMBER);

    for (const img of container.querySelectorAll("img")) {
      expect(img.getAttribute("alt")).toBe("");
      expect(img.getAttribute("aria-hidden")).toBe("true");
      expect(img.getAttribute("tabindex")).toBeNull();
    }
  });
});

describe("MobileHomeHeader — LOCAL_ONLY prototypes", () => {
  test("both controls expose their flag name and the status mounts empty", async () => {
    await render(MEMBER);

    expect(q("mobile-home-notifications").getAttribute("data-prototype")).toBe(
      "mobileHomeNotifications"
    );
    expect(q("mobile-home-edit-location").getAttribute("data-prototype")).toBe(
      "mobileHomeLocationEdit"
    );

    const status = q("mobile-home-header-status");
    expect(status).not.toBeNull();
    expect(status.getAttribute("role")).toBe("status");
    expect(status.textContent).toBe("");
    expect(status.getAttribute("data-prototype")).toBeNull();
  });

  test("the bell shows its copy, clears on a second press, and is announced", async () => {
    await render(MEMBER);

    await click(q("mobile-home-notifications"));
    expect(q("mobile-home-header-status").textContent).toBe(NOTIFICATIONS_COMING_SOON);
    expect(q("mobile-home-header-status").getAttribute("data-prototype")).toBe(
      "mobileHomeNotifications"
    );
    // The status is a live region, so it is announced without moving focus.
    expect(document.activeElement).not.toBe(q("mobile-home-header-status"));

    await click(q("mobile-home-notifications"));
    expect(q("mobile-home-header-status").textContent).toBe("");
    expect(q("mobile-home-header-status").getAttribute("data-prototype")).toBeNull();
  });

  test("the pencil shows its own copy, and the two controls swap the text", async () => {
    await render(MEMBER);

    await click(q("mobile-home-edit-location"));
    expect(q("mobile-home-header-status").textContent).toBe(LOCATION_EDIT_COMING_SOON);
    expect(q("mobile-home-header-status").getAttribute("data-prototype")).toBe(
      "mobileHomeLocationEdit"
    );

    await click(q("mobile-home-notifications"));
    expect(q("mobile-home-header-status").textContent).toBe(NOTIFICATIONS_COMING_SOON);
    expect(q("mobile-home-header-status").getAttribute("data-prototype")).toBe(
      "mobileHomeNotifications"
    );

    await click(q("mobile-home-notifications"));
    expect(q("mobile-home-header-status").textContent).toBe("");
  });

  test("Escape clears the status and leaves the controls where they are", async () => {
    await render(MEMBER);

    await click(q("mobile-home-edit-location"));
    expect(q("mobile-home-header-status").textContent).toBe(LOCATION_EDIT_COMING_SOON);

    await press("Escape");
    expect(q("mobile-home-header-status").textContent).toBe("");
    expect(q("mobile-home-edit-location")).not.toBeNull();
    expect(q("mobile-home-notifications")).not.toBeNull();
  });

  test("neither prototype calls the network", async () => {
    await render(MEMBER);

    await click(q("mobile-home-notifications"));
    await click(q("mobile-home-edit-location"));
    await press("Escape");

    expect(api.get).not.toHaveBeenCalled();
    expect(api.post).not.toHaveBeenCalled();
    expect(api.put).not.toHaveBeenCalled();
    expect(api.delete).not.toHaveBeenCalled();
  });
});

describe("MobileHomeHeader — flags switched off", () => {
  test("the bell keeps its slot but is no longer a control", async () => {
    mobileHomeNotifications.enabled = false;
    await render(MEMBER);

    expect(q("mobile-home-notifications")).toBeNull();
    expect(q("mobile-home-header-status")).not.toBeNull();

    const slot = byClass("clann-mobile-home-header__pill-half--static");
    expect(slot).not.toBeNull();
    expect(slot.tagName).toBe("SPAN");
    expect(slot.getAttribute("aria-hidden")).toBe("true");

    // The calendar half is untouched by the other prototype's flag.
    expect(q("mobile-home-calendar").getAttribute("href")).toBe("/calendar");
  });

  test("with both flags off there is no control and no status region", async () => {
    mobileHomeNotifications.enabled = false;
    mobileHomeLocationEdit.enabled = false;
    await render(MEMBER);

    expect(q("mobile-home-notifications")).toBeNull();
    expect(q("mobile-home-edit-location")).toBeNull();
    expect(q("mobile-home-header-status")).toBeNull();
    expect(byClass("clann-mobile-home-header__pencil--static")).not.toBeNull();

    // The real controls are unaffected.
    expect(q("mobile-home-brand-logo")).not.toBeNull();
    expect(q("mobile-home-calendar")).not.toBeNull();
    expect(q("mobile-home-profile")).not.toBeNull();
  });
});

describe("MobileHomeHeader.css — the measured contract", () => {
  test("hidden by default; shown only inside html.light below 768px", () => {
    expect(declarations(".clann-mobile-home-header")).toContain("display: none;");
    expect(mediaStart).toBeGreaterThan(-1);
    expect(mediaBlock).toContain("html.light .clann-mobile-home-header {");
    expect(mediaBlock).toContain("display: block;");
    expect(mediaBlock).toContain("html.light .clann-mobile-home-legacy-slot {");
    expect(mediaBlock).toContain("display: none;");
  });

  test("the legacy Navbar wrapper is layout-transparent everywhere else", () => {
    expect(declarations(".clann-mobile-home-legacy-slot")).toContain("display: contents;");
    // The switch is the only rule that may take the wrapper out of layout.
    const occurrences = CSS.split("html.light .clann-mobile-home-legacy-slot").length - 1;
    expect(occurrences).toBe(1);
  });

  test("header region: static, clann-canvas, 24px top and 20px side insets, no edge", () => {
    const header = declarations(".clann-mobile-home-header");
    expect(header).toContain("padding: 24px 20px 0;");
    expect(header).toContain("background-color: rgb(var(--c-clann-canvas));");
    expect(header).toContain("border: 0;");
    expect(header).toContain("box-shadow: none;");
    expect(header).not.toContain("position: sticky");
    expect(header).not.toContain("position: fixed");
  });

  test("top row: 48px high with a 44x48 logo box at the export's own size", () => {
    expect(declarations(".clann-mobile-home-header .clann-mobile-home-header__row")).toContain(
      "height: 48px;"
    );
    const logo = declarations(".clann-mobile-home-header .clann-mobile-home-header__logo");
    expect(logo).toContain("min-width: 44px;");
    expect(logo).toContain("min-height: 48px;");
    const art = declarations(".clann-mobile-home-header .clann-mobile-home-header__logo-art");
    expect(art).toContain("width: 39.4728px;");
    expect(art).toContain("height: 47.9999px;");
    expect(art).toContain("object-fit: contain;");
  });

  test("action cluster: 176px wide, 16px gap, 112x48 pill, 48x48 profile at 80px radius", () => {
    const actions = declarations(".clann-mobile-home-header .clann-mobile-home-header__actions");
    expect(actions).toContain("width: 176px;");
    expect(actions).toContain("height: 48px;");
    expect(actions).toContain("gap: 16px;");

    const pill = declarations(".clann-mobile-home-header .clann-mobile-home-header__pill");
    expect(pill).toContain("width: 112px;");
    expect(pill).toContain("height: 48px;");
    expect(pill).toContain("border-radius: 80px;");

    const art = declarations(".clann-mobile-home-header .clann-mobile-home-header__pill-art");
    expect(art).toContain("width: 112px;");
    expect(art).toContain("height: 48px;");
    expect(art).toContain("pointer-events: none;");

    for (const half of ["--calendar", "--bell"]) {
      const block = declarations(
        `.clann-mobile-home-header .clann-mobile-home-header__pill-half${half}`
      );
      expect(block).toContain("80px");
    }
    expect(declarations(".clann-mobile-home-header .clann-mobile-home-header__pill-half")).toContain(
      "width: 56px;"
    );

    const profile = declarations(".clann-mobile-home-header .clann-mobile-home-header__profile");
    expect(profile).toContain("width: 48px;");
    expect(profile).toContain("height: 48px;");
    expect(profile).toContain("border-radius: 80px;");
    expect(profile).toContain("rgb(var(--c-clann-icon-surface))");

    const profileArt = declarations(
      ".clann-mobile-home-header .clann-mobile-home-header__profile-art"
    );
    expect(profileArt).toContain("width: 32px;");
    expect(profileArt).toContain("height: 32px;");
  });

  test("location strip starts 20px below the row in a 25px box, 4px from the pin", () => {
    const location = declarations(".clann-mobile-home-header .clann-mobile-home-header__location");
    expect(location).toContain("margin-top: 20px;");
    expect(location).toContain("height: 25px;");
    expect(location).toContain("gap: 4px;");

    expect(declarations(".clann-mobile-home-header .clann-mobile-home-header__pin")).toContain(
      "width: 24px;"
    );
    expect(
      declarations(".clann-mobile-home-header .clann-mobile-home-header__location-text")
    ).toContain("height: 25px;");
    expect(
      declarations(".clann-mobile-home-header .clann-mobile-home-header__location-line")
    ).toContain("height: 17px;");
    expect(
      declarations(
        ".clann-mobile-home-header .clann-mobile-home-header__location-line--city"
      )
    ).toContain("height: 8px;");
  });

  test("labels ellipsize horizontally and use the clann ink token", () => {
    const labels = declarations(
      ".clann-mobile-home-header .clann-mobile-home-header__location-name,\n.clann-mobile-home-header .clann-mobile-home-header__location-city"
    );
    expect(labels).toContain("overflow: hidden;");
    expect(labels).toContain("white-space: nowrap;");
    expect(labels).toContain("text-overflow: ellipsis;");
    expect(labels).toContain("rgb(var(--c-clann-ink))");
  });

  test("the pencil is a 24x24 hit area around a 16x16 drawing", () => {
    const pencil = declarations(".clann-mobile-home-header .clann-mobile-home-header__pencil");
    expect(pencil).toContain("width: 24px;");
    expect(pencil).toContain("height: 24px;");
    expect(pencil).toContain("background-color: transparent;");
    expect(pencil).toContain("border: 0;");

    const art = declarations(".clann-mobile-home-header .clann-mobile-home-header__pencil-art");
    expect(art).toContain("width: 16px;");
    expect(art).toContain("height: 16px;");
    expect(art).toContain("object-fit: contain;");
  });

  test("focus uses the mobile-light focus token and stays visible", () => {
    const focus = declarations(".clann-mobile-home-header :focus-visible");
    expect(focus).toContain("outline: 2px solid rgb(var(--c-clann-focus));");
  });
});

describe("Home — the header mounts without touching the legacy view", () => {
  /* Home is rendered whole: the point is that the new banner and the existing
   * Navbar coexist in one tree with every legacy test id still present. The
   * theme provider is the app's own, so ThemeToggle inside the Navbar behaves
   * as it does in App.js. */
  const renderHome = async (user = null) => {
    mockHomeUser = user;
    api.get.mockResolvedValue({ data: [] });
    await act(async () => {
      root.render(
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
          <MemoryRouter initialEntries={["/"]}>
            <Home />
          </MemoryRouter>
        </ThemeProvider>
      );
    });
    // Let Home's request effects settle inside act.
    await act(async () => {});
  };

  test("a guest: both headers are in the tree and the legacy ids survive", async () => {
    await renderHome(null);

    expect(q("mobile-home-header")).not.toBeNull();
    expect(q("top-navbar")).not.toBeNull();
    expect(q("top-navbar").closest(".clann-mobile-home-legacy-slot")).not.toBeNull();

    // BEHAVIOR FREEZE: the legacy Navbar controls are all still there.
    expect(q("brand-logo")).not.toBeNull();
    expect(q("nav-calendar-btn")).not.toBeNull();
    expect(q("nav-signup-btn")).not.toBeNull();
    expect(q("theme-toggle")).not.toBeNull();

    // BEHAVIOR FREEZE: the rest of the home page is untouched.
    expect(q("mode-toggle")).not.toBeNull();
    expect(q("mode-both")).not.toBeNull();
    expect(q("whatsapp-bar-home")).not.toBeNull();
    expect(q("organizer-cta")).not.toBeNull();
    expect(q("organizer-cta-btn")).not.toBeNull();
    expect(q("bottom-tab-bar")).not.toBeNull();

    // The new header shows the honest guest fallbacks.
    expect(q("mobile-home-location-name").textContent).toBe(FALLBACK_LOCATION_NAME);
    expect(q("mobile-home-location-city").textContent).toBe(FALLBACK_LOCATION_CITY);
  });

  test("a signed-in user: the same Home user reaches the header, legacy member controls stay", async () => {
    await renderHome(MEMBER);

    expect(q("mobile-home-location-name").textContent).toBe(MEMBER.org_name);
    expect(q("mobile-home-location-city").textContent).toBe(MEMBER.city);
    expect(q("mobile-home-profile").getAttribute("href")).toBe("/profile");

    expect(q("nav-bell-btn")).not.toBeNull();
    expect(q("nav-profile-btn")).not.toBeNull();
  });

  test("Home's own requests are unchanged by the header", async () => {
    await renderHome(null);

    const requested = api.get.mock.calls.map(([path]) => path);
    expect(requested).toEqual(["/events", "/events"]);
    expect(api.get.mock.calls[0][1].params).toEqual({ is_government: true });
  });

  test("a signed-in member still loads /saved once", async () => {
    await renderHome(MEMBER);

    const requested = api.get.mock.calls.map(([path]) => path);
    expect(requested.filter((path) => path === "/saved")).toHaveLength(1);
  });
});
