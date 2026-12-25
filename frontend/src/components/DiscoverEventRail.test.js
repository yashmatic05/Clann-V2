/**
 * DiscoverEventRail — P2b Step 1/2 isolated coverage.
 *
 * There is deliberately no @testing-library dependency in this project. The
 * suite mounts the real components with react-dom/client + act and MemoryRouter;
 * AuthContext, API and toast are fixtures/mocks, so no live action is performed.
 * CSS is read as text because jsdom does not calculate layout or paint pixels.
 */

const React = require("react");
const { act } = React;
const { createRoot } = require("react-dom/client");
// React Router 7 uses these Node globals, which this older jsdom does not
// provide. Polyfill them only for this test process.
const { TextDecoder, TextEncoder } = require("util");
global.TextDecoder = TextDecoder;
global.TextEncoder = TextEncoder;
// react-router-dom 7.15's published main points to an absent dist/main.js.
// The repository's older Jest resolver cannot follow its exports map, while
// Node/webpack can. Re-export the installed core package's real router APIs
// only in this suite; this is the same MemoryRouter/Link implementation and
// requires no dependency or Jest configuration change.
jest.mock("react-router-dom", () => jest.requireActual("react-router"), {
  virtual: true,
});
const { MemoryRouter, useLocation } = require("react-router-dom");
const fs = require("fs");
const path = require("path");

let mockUser = null;

jest.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ user: mockUser, loading: false }),
}));
jest.mock("@/lib/api", () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
    delete: jest.fn(),
  },
}));
jest.mock("sonner", () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

const MobileEventFeed = require("./MobileEventFeed").default;
const CompactEventCard = require("./CompactEventCard").default;
const { api } = require("@/lib/api");
const { toast } = require("sonner");

const CSS = fs.readFileSync(path.join(__dirname, "DiscoverEventRail.css"), "utf8");
const HOME_SOURCE = fs.readFileSync(path.join(__dirname, "../pages/Home.jsx"), "utf8");

const makeEvent = (id, overrides = {}) => ({
  event_id: id,
  title: `Title ${id}`,
  category: "Workshop",
  mode: "Online",
  event_date: "2099-01-01",
  registration_deadline: "2099-01-01",
  city: "Delhi",
  location: "Connaught Place, Delhi",
  short_description: `Summary ${id}`,
  image_url: "",
  external_link: `https://example.com/register/${id}`,
  is_paid: false,
  price: "",
  ...overrides,
});

const LocationProbe = () => {
  const location = useLocation();
  return (
    <output data-testid="test-location">
      {location.pathname}
      {location.search}
    </output>
  );
};

let container;
let root;
let openSpy;

const q = (selector) => container.querySelector(selector);
const qa = (selector) => [...container.querySelectorAll(selector)];
const location = () => q('[data-testid="test-location"]').textContent;
const upcomingCards = () => qa('.home-discover-events article[data-testid^="compact-card-"]');
const allCompactCards = () => qa('article[data-testid^="compact-card-"]');

const settle = async (rounds = 4) => {
  for (let i = 0; i < rounds; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  }
};

const render = async (ui) => {
  await act(async () => {
    root.render(
      <MemoryRouter initialEntries={["/"]}>
        {ui}
        <LocationProbe />
      </MemoryRouter>
    );
  });
};

const renderFeed = async (props = {}) => {
  await render(
    <MobileEventFeed
      events={[]}
      govEvents={[]}
      savedIds={new Set()}
      homepageSections={[]}
      {...props}
    />
  );
};

const renderCard = async (props = {}) => {
  await render(
    <CompactEventCard
      event={makeEvent("card")}
      index={7}
      {...props}
    />
  );
};

const activate = async (element) => {
  expect(element).not.toBeNull();
  await act(async () => {
    element.click();
  });
  await settle();
};

const setNavigator = (name, value) => {
  Object.defineProperty(navigator, name, {
    configurable: true,
    writable: true,
    value,
  });
};

const registerButton = (card) =>
  [...card.querySelectorAll("button")].find((button) =>
    button.textContent.includes("Register")
  );

beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  jest.clearAllMocks();
  mockUser = { user_id: "fixture-user" };
  api.get.mockResolvedValue({ data: {} });
  api.post.mockResolvedValue({ data: {} });
  api.delete.mockResolvedValue({ data: {} });
  setNavigator("share", undefined);
  setNavigator("clipboard", { writeText: jest.fn().mockResolvedValue(undefined) });
  openSpy = jest.spyOn(window, "open").mockImplementation(() => null);
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => {
    root.unmount();
  });
  container.remove();
  openSpy.mockRestore();
  jest.useRealTimers();
});

describe("DiscoverEventRail — feed selection, ordering and scope", () => {
  test("renders multiple upcoming events once in their real source order", async () => {
    const events = ["e1", "e2", "e3", "e4", "e5"].map((id) => makeEvent(id));
    await renderFeed({ events, mobileLightDiscover: true });

    const cards = upcomingCards();
    expect(cards).toHaveLength(3);
    expect(cards.map((card) => card.querySelector("h3").textContent)).toEqual([
      "Title e3",
      "Title e4",
      "Title e5",
    ]);
    expect(qa('[data-testid="mobile-event-feed"]')).toHaveLength(1);
    expect(qa(".home-discover-events")).toHaveLength(1);
    expect(qa(".home-discover-track")).toHaveLength(1);
  });

  test("deduplicates repeated IDs without duplicate upcoming cards", async () => {
    const events = [
      makeEvent("e1"),
      makeEvent("e2"),
      makeEvent("e3"),
      makeEvent("e3", { title: "Duplicate must not render" }),
      makeEvent("e4"),
    ];
    await renderFeed({ events, mobileLightDiscover: true });

    expect(upcomingCards()).toHaveLength(2);
    expect(upcomingCards().map((card) => card.querySelector("h3").textContent)).toEqual([
      "Title e3",
      "Title e4",
    ]);
    expect(container.textContent).not.toContain("Duplicate must not render");
    expect(qa('[data-testid="compact-card-0"]')).toHaveLength(1);
    expect(qa('[data-testid="compact-card-1"]')).toHaveLength(1);
  });

  test("reserves a custom category event before the upcoming rail", async () => {
    const reserved = makeEvent("reserved");
    const events = [
      makeEvent("e1"),
      makeEvent("e2"),
      reserved,
      makeEvent("e4"),
    ];
    await renderFeed({
      events,
      homepageSections: [{ title: "Custom picks", events: [reserved] }],
      mobileLightDiscover: true,
    });

    expect(upcomingCards()).toHaveLength(1);
    expect(upcomingCards()[0].querySelector("h3").textContent).toBe("Title e4");
    expect(q(".home-discover-events").textContent).not.toContain("Title reserved");
    const reservedCards = qa("article").filter(
      (card) => card.querySelector("h3")?.textContent === "Title reserved"
    );
    expect(reservedCards).toHaveLength(1);
    expect(reservedCards[0].closest(".home-discover-events")).toBeNull();
    expect(reservedCards[0].className).not.toContain("home-discover-card");
  });

  test("does not mount an empty upcoming rail", async () => {
    await renderFeed({
      events: [makeEvent("e1"), makeEvent("e2")],
      mobileLightDiscover: true,
    });

    expect(q(".home-discover-events")).toBeNull();
    expect(allCompactCards()).toHaveLength(0);
    expect(q('[data-testid="mobile-event-feed"]')).not.toBeNull();
  });

  test("default-off keeps the legacy scope, labels and local-icon slots absent", async () => {
    await renderFeed({
      events: ["e1", "e2", "e3", "e4", "e5"].map((id) => makeEvent(id)),
    });

    expect(q(".home-discover-events")).toBeNull();
    expect(q(".home-discover-track")).toBeNull();
    expect(q(".home-discover-card")).toBeNull();
    expect(q(".home-discover-view-all")).toBeNull();
    expect(q(".home-discover-description")).toBeNull();
    expect(container.textContent).toContain("See All →");
    expect(container.textContent).not.toContain("View all");
    expect(qa('img[src*="/brand/redesign/home-discover/"]')).toHaveLength(0);
    expect(allCompactCards().every((card) => !card.className.includes("clann-mobile-light"))).toBe(true);
  });

  test("opts in only Upcoming Events and its CompactEventCard instances", async () => {
    const government = makeEvent("government");
    await renderFeed({
      events: ["e1", "e2", "e3", "e4"].map((id) => makeEvent(id)),
      govEvents: [government],
      mobileLightDiscover: true,
    });

    expect(qa(".home-discover-events")).toHaveLength(1);
    expect(qa(".home-discover-card")).toHaveLength(2);
    const governmentCard = qa("article").find(
      (card) => card.querySelector("h3")?.textContent === "Title government"
    );
    expect(governmentCard).toBeDefined();
    expect(governmentCard.className).not.toContain("home-discover-card");
    expect(governmentCard.closest(".home-discover-events")).toBeNull();
    expect(qa(".home-discover-view-all")).toHaveLength(1);
  });

  test("Step 2 opts in Home's single existing feed caller", () => {
    const homeFeedCall = HOME_SOURCE.match(/<MobileEventFeed\b[\s\S]*?\/>/)?.[0] || "";
    expect(HOME_SOURCE.match(/<MobileEventFeed\b/g) || []).toHaveLength(1);
    expect(homeFeedCall).toContain("mobileLightDiscover");
    expect(homeFeedCall).toContain("events={filteredEvents}");
    expect(homeFeedCall).toContain("govEvents={govEvents}");
    expect(homeFeedCall).toContain("savedIds={savedIds}");
    expect(homeFeedCall).toContain("homepageSections={homepageSections}");
    expect(HOME_SOURCE.match(/mobileLightDiscover/g) || []).toHaveLength(1);
  });
});

describe("DiscoverEventRail — real card data, routes and retained IDs", () => {
  test("uses real fields, plain text and the three local Phosphor assets", async () => {
    await renderCard({
      mobileLightDiscover: true,
      event: makeEvent("real", {
        title: "Real workshop",
        is_paid: true,
        price: "Rs. 999/-",
        short_description: "<b>Plain summary</b>",
        location: "Sector 1, Delhi",
      }),
    });

    const card = q("article");
    expect(card.getAttribute("data-testid")).toBe("compact-card-7");
    expect(card.className).toContain("clann-mobile-light");
    expect(card.className).toContain("home-discover-card");
    expect(card.querySelector("h3").textContent).toBe("Real workshop");
    expect(card.querySelector(".home-discover-description").textContent).toBe(
      "<b>Plain summary</b>"
    );
    expect(card.querySelector(".home-discover-description b")).toBeNull();
    expect(card.textContent).toContain("₹999");
    expect(card.textContent).toContain("Workshop");
    expect(card.textContent).toContain("Online");
    expect(card.textContent).toContain("Delhi | Sector 1");
    expect(card.textContent).toContain("01-01-2099");
    expect(qa('[data-testid="event-image"]')).toHaveLength(1);
    expect(qa("article")).toHaveLength(1);
    expect(q('.home-discover-share-icon').getAttribute("src")).toBe(
      "/brand/redesign/home-discover/discover-share.svg"
    );
    expect(q(".home-discover-save-icon").getAttribute("src")).toBe(
      "/brand/redesign/home-discover/discover-bookmark.svg"
    );
    expect(q(".home-discover-clock").getAttribute("src")).toBe(
      "/brand/redesign/home-discover/discover-clock.svg"
    );
    expect(qa(".home-discover-register")).toHaveLength(1);
    expect(qa(".bg-cta")).toHaveLength(1);
  });

  test("the default card retains its legacy test ID and has no Discover-only DOM", async () => {
    await renderCard();

    expect(q("article").getAttribute("data-testid")).toBe("compact-card-7");
    expect(q("article").className).not.toContain("home-discover-card");
    expect(q(".home-discover-description")).toBeNull();
    expect(q(".home-discover-divider")).toBeNull();
    expect(q(".home-discover-clock")).toBeNull();
    expect(q(".home-discover-share-icon")).toBeNull();
    expect(q(".home-discover-save-icon")).toBeNull();
    expect(qa('[data-testid="event-image"]')).toHaveLength(1);
  });

  test("the title route and View all route work in MemoryRouter", async () => {
    await renderCard({ mobileLightDiscover: true, event: makeEvent("route") });
    await activate(q(".home-discover-title-link"));
    expect(location()).toBe("/event/route");
  });

  test("View all uses the existing upcoming filter route", async () => {
    await renderFeed({
      events: ["e1", "e2", "e3"].map((id) => makeEvent(id)),
      mobileLightDiscover: true,
    });

    const viewAll = q(".home-discover-view-all");
    expect(viewAll.getAttribute("href")).toBe("/events?filter=upcoming");
    await activate(viewAll);
    expect(location()).toBe("/events?filter=upcoming");
  });

  test("the legacy See All handler remains available in the opted-in dark slot", async () => {
    await renderFeed({
      events: ["e1", "e2", "e3"].map((id) => makeEvent(id)),
      mobileLightDiscover: true,
    });

    await activate(q(".home-discover-legacy-view-all"));
    expect(location()).toBe("/events?filter=upcoming");
  });
});

describe("DiscoverEventRail — Save, Share and guest behavior", () => {
  test("saves and unsaves through the existing endpoints and state", async () => {
    await renderCard({ mobileLightDiscover: true, event: makeEvent("save") });
    const save = q(".home-discover-save");
    expect(save.getAttribute("aria-pressed")).toBe("false");

    await activate(save);
    expect(api.post).toHaveBeenCalledWith("/events/save/save");
    expect(save.getAttribute("aria-pressed")).toBe("true");
    expect(toast.success).toHaveBeenCalledWith("Saved!");

    await activate(save);
    expect(api.delete).toHaveBeenCalledWith("/events/save/save");
    expect(save.getAttribute("aria-pressed")).toBe("false");
    expect(toast.success).toHaveBeenCalledWith("Removed from saved");
  });

  test("guest Save redirects with the existing message and no request", async () => {
    mockUser = null;
    await renderCard({ mobileLightDiscover: true, event: makeEvent("guest-save") });

    await activate(q(".home-discover-save"));
    expect(toast.error).toHaveBeenCalledWith("Please login to save events");
    expect(location()).toBe("/auth");
    expect(api.post).not.toHaveBeenCalled();
    expect(api.delete).not.toHaveBeenCalled();
  });

  test("guest Register redirects with the existing message and no request", async () => {
    mockUser = null;
    await renderCard({ mobileLightDiscover: true, event: makeEvent("guest-register") });

    await activate(registerButton(q("article")));
    expect(toast.error).toHaveBeenCalledWith("Sign up to register for events");
    expect(location()).toBe("/auth");
    expect(api.post).not.toHaveBeenCalled();
    expect(openSpy).not.toHaveBeenCalled();
  });

  test("native Share receives the event title, branded text and URL", async () => {
    const share = jest.fn().mockResolvedValue(undefined);
    setNavigator("share", share);
    await renderCard({ mobileLightDiscover: true, event: makeEvent("native-share") });

    await activate(q(".home-discover-share"));
    expect(share).toHaveBeenCalledWith({
      title: "Title native-share",
      text: "🎯 Found this event on Clann!\n\nCheck it out 👇",
      url: `${window.location.origin}/event/native-share`,
    });
    expect(navigator.clipboard.writeText).not.toHaveBeenCalled();
  });

  test("Share falls back to the branded clipboard message without native share", async () => {
    await renderCard({ mobileLightDiscover: true, event: makeEvent("clipboard-share") });

    await activate(q(".home-discover-share"));
    expect(navigator.clipboard.writeText).toHaveBeenCalledTimes(1);
    const message = navigator.clipboard.writeText.mock.calls[0][0];
    expect(message).toContain("Title clipboard-share");
    expect(message).toContain(`${window.location.origin}/event/clipboard-share`);
    expect(toast.success).toHaveBeenCalledWith("Share message copied!");
  });

  test("a non-cancel native Share failure also uses the clipboard fallback", async () => {
    setNavigator("share", jest.fn().mockRejectedValue(new Error("unavailable")));
    await renderCard({ mobileLightDiscover: true, event: makeEvent("failed-share") });

    await activate(q(".home-discover-share"));
    expect(navigator.clipboard.writeText).toHaveBeenCalledTimes(1);
    expect(toast.success).toHaveBeenCalledWith("Share message copied!");
  });

  test("cancelling native Share does not copy or show feedback", async () => {
    const cancel = new Error("cancelled");
    cancel.name = "AbortError";
    setNavigator("share", jest.fn().mockRejectedValue(cancel));
    await renderCard({ mobileLightDiscover: true, event: makeEvent("cancel-share") });

    await activate(q(".home-discover-share"));
    expect(navigator.clipboard.writeText).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });
});

describe("DiscoverEventRail — registration states and safe opening", () => {
  test("tracks registration and safely opens a valid external link", async () => {
    const external = "https://example.com/register/safe";
    await renderCard({
      mobileLightDiscover: true,
      event: makeEvent("safe", { external_link: external }),
    });

    await activate(registerButton(q("article")));
    expect(api.post).toHaveBeenCalledWith("/events/safe/register");
    expect(openSpy).toHaveBeenCalledWith(external, "_blank", "noopener,noreferrer");
  });

  test("opens the registration link even when tracking fails", async () => {
    const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    api.post.mockRejectedValue(new Error("tracking unavailable"));
    const external = "https://example.com/register/tracking-failure";
    await renderCard({
      mobileLightDiscover: true,
      event: makeEvent("tracking", { external_link: external }),
    });

    await activate(registerButton(q("article")));
    expect(api.post).toHaveBeenCalledWith("/events/tracking/register");
    expect(openSpy).toHaveBeenCalledWith(external, "_blank", "noopener,noreferrer");
    errorSpy.mockRestore();
  });

  test("does not open an unsafe registration URL", async () => {
    await renderCard({
      mobileLightDiscover: true,
      event: makeEvent("unsafe", { external_link: "javascript:alert(1)" }),
    });

    await activate(registerButton(q("article")));
    expect(api.post).toHaveBeenCalledWith("/events/unsafe/register");
    expect(openSpy).not.toHaveBeenCalled();
  });

  test("a missing registration link stays disabled with its existing tooltip", async () => {
    await renderCard({
      mobileLightDiscover: true,
      event: makeEvent("no-link", { external_link: "" }),
    });
    const button = registerButton(q("article"));

    expect(button.disabled).toBe(true);
    expect(button.getAttribute("title")).toBe("Registration link coming soon");
    await activate(button);
    expect(api.post).not.toHaveBeenCalled();
    expect(openSpy).not.toHaveBeenCalled();
  });

  test.each([
    ["closed", { registration_deadline: "2020-01-01" }, "Registration closed"],
    ["urgent", { registration_deadline: "2026-03-10T12:00:00" }, "Registration closes today"],
    ["normal", { registration_deadline: "2099-01-01" }, "Register before"],
  ])("renders the %s registration state with the supplied clock", async (_name, overrides, expected) => {
    // registrationStatus uses device-local calendar days. Pin both the clock
    // and deadline to local time instead of mixing a live IST day with the
    // runner's timezone (which differs after 18:30 UTC on GitHub Actions).
    jest.useFakeTimers().setSystemTime(new Date(2026, 2, 10, 9, 0, 0));
    await renderCard({
      mobileLightDiscover: true,
      event: makeEvent("status", overrides),
    });

    expect(q(".home-discover-status").textContent).toContain(expected);
    expect(q(".home-discover-clock").getAttribute("src")).toBe(
      "/brand/redesign/home-discover/discover-clock.svg"
    );
  });
});

describe("DiscoverEventRail.css — scoped geometry and theme guardrails", () => {
  const declarations = (selector) => {
    const start = CSS.indexOf(selector);
    expect(start).toBeGreaterThanOrEqual(0);
    const brace = CSS.indexOf("{", start);
    return CSS.slice(brace, CSS.indexOf("}", brace));
  };

  test("all variant rules are behind the mobile light media gate", () => {
    expect(CSS.split("@media").length - 1).toBe(1);
    expect(CSS).toContain("@media (max-width: 767.98px)");
    expect(CSS).toContain("html.light .clann-mobile-light.home-discover-events");
    expect(CSS).toContain("html.light .clann-mobile-light.home-discover-card");
    const outside = CSS
      .slice(0, CSS.indexOf("@media"))
      .replace(/\/\*[\s\S]*?\*\//g, "");
    expect(outside).not.toContain("html.light");
    expect(outside).toContain(".home-discover-view-all");
    expect(outside).toContain(".home-discover-description");
  });

  test("declares the 20px insets, 16px gaps, 260px tickets and 172px posters", () => {
    const section = declarations("html.light .clann-mobile-light.home-discover-events {");
    expect(section).toContain("margin: 32px 20px 0;");
    const track = declarations("html.light .clann-mobile-light.home-discover-events .home-discover-track {");
    expect(track).toContain("gap: 16px;");
    expect(track).toContain("padding: 0 20px 0 0;");
    const card = declarations("html.light .clann-mobile-light.home-discover-card {");
    expect(card).toContain("width: 260px;");
    expect(card).toContain("@apply rounded-clann-reminder;");
    const poster = declarations("html.light .clann-mobile-light.home-discover-card .home-discover-poster {");
    expect(poster).toContain("height: 172px;");
  });

  test("preserves the 114px/59px second-card peeks and reachable end inset", () => {
    const screenInset = 20;
    const cardWidth = 260;
    const trackGap = 16;
    expect(430 - (screenInset * 2) - cardWidth - trackGap).toBe(114);
    expect(375 - (screenInset * 2) - cardWidth - trackGap).toBe(59);
    const track = declarations("html.light .clann-mobile-light.home-discover-events .home-discover-track {");
    expect(track).toContain("overflow-x: auto;");
    expect(track).toContain("padding: 0 20px 0 0;");
  });

  test("keeps short_description to one ellipsized line", () => {
    const description = declarations(
      "html.light .clann-mobile-light.home-discover-card .home-discover-description {"
    );
    expect(description).toContain("-webkit-line-clamp: 1;");
    expect(description).toContain("text-overflow: ellipsis;");
    expect(description).toContain("white-space: nowrap;");
  });

  test("declares 44px hit boxes, 38px circles and 24px action artwork", () => {
    const button = declarations(
      "html.light .clann-mobile-light.home-discover-card .home-discover-share,"
    );
    expect(button).toContain("width: 44px;");
    expect(button).toContain("height: 44px;");
    const circle = declarations(
      "html.light .clann-mobile-light.home-discover-card .home-discover-share::before,"
    );
    expect(circle).toContain("inset: 3px;");
    const icon = declarations(
      "html.light .clann-mobile-light.home-discover-card .home-discover-share-icon,"
    );
    expect(icon).toContain("width: 24px;");
    expect(icon).toContain("height: 24px;");
  });

  test("uses no raw colour, remote asset, gradient, blur or elevation", () => {
    expect(CSS).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(CSS).not.toMatch(/url\(/);
    expect(CSS).not.toMatch(/gradient|backdrop-filter|\bblur\b/i);
    const shadows = CSS.match(/box-shadow:/g) || [];
    const noneShadows = CSS.match(/box-shadow:\s*none/g) || [];
    expect(shadows).toHaveLength(noneShadows.length);
  });
});
