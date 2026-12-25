/**
 * ClosingSoonRail — P2c Step 1 fixture coverage.
 *
 * The rail is intentionally not mounted in Home. These tests use only supplied
 * records and mocked Auth/API/toast boundaries; no live event or registration
 * action is performed. The date and status helpers are pinned so the calendar
 * boundaries are deterministic in every test timezone.
 */

const React = require("react");
const { act } = React;
const { createRoot } = require("react-dom/client");
const { TextDecoder, TextEncoder } = require("util");
global.TextDecoder = TextDecoder;
global.TextEncoder = TextEncoder;

// The repository's older Jest resolver cannot follow react-router-dom 7's
// published main file. Use the installed core router's real MemoryRouter/Link
// implementation only in this test process, as the P2b suite does.
jest.mock("react-router-dom", () => jest.requireActual("react-router"), {
  virtual: true,
});
const { MemoryRouter } = require("react-router-dom");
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
jest.mock("@/lib/dates", () => {
  const actual = jest.requireActual("@/lib/dates");
  return {
    ...actual,
    todayIST: jest.fn(() => "2026-10-21"),
  };
});
jest.mock("@/lib/event-utils", () => {
  const actual = jest.requireActual("@/lib/event-utils");
  return {
    ...actual,
    // Keep the helper boundary explicit: a record marked by a fixture is the
    // one the existing helper would call closed near a date boundary.
    registrationStatus: jest.fn((event) =>
      event?.fixture_closed
        ? { text: "Registration closed", tone: "muted" }
        : { text: "1 Day Left", tone: "urgent" }
    ),
  };
});

const ClosingSoonRailModule = require("./ClosingSoonRail");
const ClosingSoonRail = ClosingSoonRailModule.default;
const { selectClosingSoonEvents } = ClosingSoonRailModule;
const { registrationStatus } = require("@/lib/event-utils");
const { todayIST } = require("@/lib/dates");
const { api } = require("@/lib/api");

const CSS = fs.readFileSync(path.join(__dirname, "DiscoverEventRail.css"), "utf8");
const HOME_SOURCE = fs.readFileSync(path.join(__dirname, "../pages/Home.jsx"), "utf8");
const TODAY = "2026-10-21";

const addDays = (day, amount) => {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
};

const makeEvent = (id, overrides = {}) => ({
  event_id: id,
  title: `Title ${id}`,
  category: "Workshop",
  mode: "Online",
  event_date: addDays(TODAY, 4),
  registration_deadline: TODAY,
  city: "Delhi",
  location: "Connaught Place, Delhi",
  short_description: `Summary ${id}`,
  image_url: "",
  external_link: `https://example.com/register/${id}`,
  is_paid: false,
  price: "",
  ...overrides,
});

const ids = (events) => events.map((event) => event.event_id);
const q = (selector) => container.querySelector(selector);
const qa = (selector) => [...container.querySelectorAll(selector)];

let container;
let root;
let openSpy;

const renderRail = async (props = {}) => {
  await act(async () => {
    root.render(
      <MemoryRouter initialEntries={["/"]}>
        <ClosingSoonRail events={[]} {...props} />
      </MemoryRouter>
    );
  });
};

beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  jest.clearAllMocks();
  // CRA enables resetMocks, so restore the fixture implementations after the
  // automatic reset as well as after the explicit clear above.
  todayIST.mockImplementation(() => TODAY);
  registrationStatus.mockImplementation((event) =>
    event?.fixture_closed
      ? { text: "Registration closed", tone: "muted" }
      : { text: "1 Day Left", tone: "urgent" }
  );
  mockUser = { user_id: "fixture-user" };
  api.get.mockResolvedValue({ data: {} });
  api.post.mockResolvedValue({ data: {} });
  api.delete.mockResolvedValue({ data: {} });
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
});

describe("ClosingSoonRail selection — eligibility and India calendar boundaries", () => {
  test("includes today, day one and day seven, but excludes day eight and expired/past records", () => {
    const events = [
      makeEvent("today", { event_date: TODAY, registration_deadline: TODAY }),
      makeEvent("day-one", {
        event_date: addDays(TODAY, 1),
        registration_deadline: addDays(TODAY, 1),
      }),
      makeEvent("day-seven", {
        event_date: addDays(TODAY, 7),
        registration_deadline: addDays(TODAY, 7),
      }),
      makeEvent("day-eight", {
        event_date: addDays(TODAY, 8),
        registration_deadline: addDays(TODAY, 8),
      }),
      makeEvent("yesterday", {
        event_date: TODAY,
        registration_deadline: addDays(TODAY, -1),
      }),
      makeEvent("past-event", {
        event_date: addDays(TODAY, -1),
        registration_deadline: addDays(TODAY, -1),
      }),
    ];

    expect(ids(selectClosingSoonEvents(events, TODAY))).toEqual([
      "today",
      "day-one",
      "day-seven",
    ]);
  });

  test("rejects missing, invalid, impossible, expired and after-event dates", () => {
    const valid = makeEvent("valid", { event_date: TODAY, registration_deadline: TODAY });
    const events = [
      valid,
      makeEvent("missing", { registration_deadline: "" }),
      makeEvent("blank", { registration_deadline: "   " }),
      makeEvent("null", { registration_deadline: null }),
      makeEvent("undefined", { registration_deadline: undefined }),
      makeEvent("invalid-deadline", { registration_deadline: "not-a-date" }),
      makeEvent("impossible-deadline", { registration_deadline: "2026-02-31" }),
      makeEvent("impossible-event", { event_date: "2026-02-31" }),
      makeEvent("invalid-event", { event_date: "not-a-date" }),
      makeEvent("expired", { registration_deadline: addDays(TODAY, -1) }),
      makeEvent("after-event", {
        event_date: TODAY,
        registration_deadline: addDays(TODAY, 1),
      }),
    ];

    expect(ids(selectClosingSoonEvents(events, TODAY))).toEqual(["valid"]);
  });

  test("rejects a non-padded impossible date instead of accepting JavaScript's rollover", () => {
    const event = makeEvent("rolled", {
      event_date: TODAY,
      registration_deadline: "2026-2-31",
    });

    expect(selectClosingSoonEvents([event], TODAY)).toEqual([]);
  });

  test("reads legacy Excel-serial deadlines as UTC calendar days", () => {
    const serial = (day) =>
      String(Date.parse(`${day}T00:00:00Z`) / (24 * 60 * 60 * 1000) + 25569);
    const event = makeEvent("serial", {
      event_date: serial(TODAY),
      registration_deadline: serial(TODAY),
    });

    expect(ids(selectClosingSoonEvents([event], TODAY))).toEqual(["serial"]);
  });

  test("excludes a record the existing status helper calls Registration closed", () => {
    const closed = makeEvent("closed-boundary", { fixture_closed: true });
    const open = makeEvent("open-boundary");

    expect(ids(selectClosingSoonEvents([closed, open], TODAY))).toEqual(["open-boundary"]);
    expect(registrationStatus).toHaveBeenCalledWith(closed);
    expect(registrationStatus).toHaveBeenCalledWith(open);
  });
});

describe("ClosingSoonRail selection — ordering, identity and input stability", () => {
  test("sorts by earliest deadline and preserves input order for ties", () => {
    const events = [
      makeEvent("late", {
        event_date: addDays(TODAY, 3),
        registration_deadline: addDays(TODAY, 3),
      }),
      makeEvent("tie-first", {
        event_date: addDays(TODAY, 2),
        registration_deadline: addDays(TODAY, 2),
      }),
      makeEvent("early", {
        event_date: addDays(TODAY, 1),
        registration_deadline: addDays(TODAY, 1),
      }),
      makeEvent("tie-second", {
        event_date: addDays(TODAY, 2),
        registration_deadline: addDays(TODAY, 2),
      }),
    ];

    expect(ids(selectClosingSoonEvents(events, TODAY))).toEqual([
      "early",
      "tie-first",
      "tie-second",
      "late",
    ]);
  });

  test("keeps the first record for a repeated nonblank ID and ignores missing IDs", () => {
    const first = makeEvent("duplicate", {
      title: "First duplicate",
      event_date: addDays(TODAY, 3),
      registration_deadline: addDays(TODAY, 3),
    });
    const second = makeEvent("duplicate", {
      title: "Second duplicate must not win",
      event_date: TODAY,
      registration_deadline: TODAY,
    });
    const other = makeEvent("other", {
      event_date: addDays(TODAY, 1),
      registration_deadline: addDays(TODAY, 1),
    });
    const events = [
      first,
      second,
      makeEvent(""),
      makeEvent("   "),
      makeEvent(null),
      makeEvent(undefined),
      other,
    ];

    const result = selectClosingSoonEvents(events, TODAY);
    expect(ids(result)).toEqual(["other", "duplicate"]);
    expect(result[1]).toBe(first);
    expect(result.map((event) => event.title)).toEqual([
      "Title other",
      "First duplicate",
    ]);
    expect(result.some((event) => event.title === "Second duplicate must not win")).toBe(false);
  });

  test("does not mutate the input array or any supplied record", () => {
    const first = Object.freeze(
      makeEvent("b", {
        event_date: addDays(TODAY, 2),
        registration_deadline: addDays(TODAY, 2),
      })
    );
    const second = Object.freeze(
      makeEvent("a", {
        event_date: addDays(TODAY, 1),
        registration_deadline: addDays(TODAY, 1),
      })
    );
    const events = Object.freeze([first, second]);
    const before = JSON.stringify(events);

    const result = selectClosingSoonEvents(events, TODAY);

    expect(JSON.stringify(events)).toBe(before);
    expect(events[0]).toBe(first);
    expect(events[1]).toBe(second);
    expect(result).not.toBe(events);
    expect(ids(result)).toEqual(["a", "b"]);
  });
});

describe("ClosingSoonRail selection — registration URL safety", () => {
  test("accepts safe HTTP(S) links and rejects missing or unsafe links", () => {
    const events = [
      makeEvent("https", { external_link: "https://example.com/register" }),
      makeEvent("http", { external_link: "  http://example.com/register  " }),
      makeEvent("missing", { external_link: "" }),
      makeEvent("blank", { external_link: "   " }),
      makeEvent("javascript", { external_link: "javascript:alert(1)" }),
      makeEvent("data", { external_link: "data:text/html,fixture" }),
      makeEvent("protocol-relative", { external_link: "//example.com/register" }),
      makeEvent("credentials", { external_link: "https://user:pass@example.com/register" }),
      makeEvent("whitespace", { external_link: "https://example.com/a b" }),
      makeEvent("non-string", { external_link: 123 }),
    ];

    expect(ids(selectClosingSoonEvents(events, TODAY))).toEqual(["https", "http"]);
  });
});

describe("ClosingSoonRail rendering — opted-in rail, IDs and no extra controls", () => {
  test("renders the real compact cards with distinct IDs, isolated indexes and P2b assets", async () => {
    const later = makeEvent("later", {
      event_date: addDays(TODAY, 1),
      registration_deadline: addDays(TODAY, 1),
    });
    const earlier = makeEvent("earlier", {
      event_date: TODAY,
      registration_deadline: TODAY,
    });

    await renderRail({ events: [later, earlier], savedIds: new Set(["earlier"]) });

    const section = q("#home-closing-soon");
    const track = q("#home-closing-soon-track");
    expect(section).not.toBeNull();
    expect(section.getAttribute("data-testid")).toBe("home-closing-soon");
    expect(track).not.toBeNull();
    expect(track.getAttribute("data-testid")).toBe("home-closing-soon-track");
    expect(q("#home-closing-soon-heading").textContent).toBe("Registration closing soon");
    expect(todayIST).toHaveBeenCalled();

    const cards = qa('#home-closing-soon-track article[data-testid^="compact-card-"]');
    expect(cards.map((card) => card.getAttribute("data-testid"))).toEqual([
      "compact-card-2000",
      "compact-card-2001",
    ]);
    expect(cards.map((card) => card.querySelector("h3").textContent)).toEqual([
      "Title earlier",
      "Title later",
    ]);
    expect(cards[0].className).toContain("home-discover-card");
    expect(cards[0].querySelector(".home-discover-save").getAttribute("aria-pressed")).toBe("true");
    expect(qa('[data-testid="event-image"]')).toHaveLength(2);
    expect(qa('img[src*="/brand/redesign/home-discover/"]')).toHaveLength(6);

    expect(api.get).not.toHaveBeenCalled();
    expect(api.post).not.toHaveBeenCalled();
    expect(api.delete).not.toHaveBeenCalled();
    expect(openSpy).not.toHaveBeenCalled();
  });

  test("has no View all/See All control or live Home placement", async () => {
    await renderRail({ events: [makeEvent("one")] });

    expect(container.textContent).not.toContain("View all");
    expect(container.textContent).not.toContain("See All");
    expect(q(".home-discover-view-all")).toBeNull();
    expect(q(".home-discover-legacy-view-all")).toBeNull();
    expect(HOME_SOURCE).not.toContain("ClosingSoonRail");
  });

  test.each([
    ["empty", []],
    ["wholly ineligible", [makeEvent("ineligible", { registration_deadline: "" })]],
  ])("renders nothing for %s input, with no empty-state UI", async (_label, events) => {
    await renderRail({ events });

    expect(q("#home-closing-soon")).toBeNull();
    expect(container.textContent).not.toContain("Registration closing soon");
    expect(container.textContent).not.toContain("No events");
    expect(api.get).not.toHaveBeenCalled();
    expect(api.post).not.toHaveBeenCalled();
  });

  test("keeps the section behind the mobile-light gate and reuses P2b geometry", () => {
    expect(CSS).toMatch(/\.home-closing-soon\s*\{\s*display:\s*none;/);
    expect(CSS).toMatch(
      /html\.light \.clann-mobile-light\.home-closing-soon\s*\{\s*display:\s*block;/
    );
    expect(CSS).toContain(
      "html.light .clann-mobile-light.home-discover-events .home-discover-track"
    );
    expect(CSS).toContain("width: 260px;");
    expect(CSS).toContain("height: 172px;");
  });
});
