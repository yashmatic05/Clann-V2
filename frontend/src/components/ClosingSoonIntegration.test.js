/**
 * P2d Step 1 integration coverage for the feed-owned closing-soon rail.
 *
 * These tests mount the real feed, rail and compact cards with react-dom/client
 * and MemoryRouter. Auth, API and toast are inert fixtures; no live event or
 * account is touched. The date/status boundaries are pinned for determinism.
 */

const React = require("react");
const { act } = React;
const { createRoot } = require("react-dom/client");
const { TextDecoder, TextEncoder } = require("util");
global.TextDecoder = TextDecoder;
global.TextEncoder = TextEncoder;

// Use the installed core router's real MemoryRouter/Link implementation. The
// repository's older Jest resolver cannot follow react-router-dom 7's main file.
jest.mock("react-router-dom", () => jest.requireActual("react-router"), {
  virtual: true,
});
const { MemoryRouter, useLocation, useNavigate } = require("react-router-dom");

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
jest.mock("@/components/Navbar", () => () => null);
jest.mock("@/components/BottomTabBar", () => () => null);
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
    registrationStatus: jest.fn((event) =>
      event?.fixture_closed
        ? { text: "Registration closed", tone: "muted" }
        : { text: "1 Day Left", tone: "urgent" }
    ),
  };
});

const ClosingSoonRail = require("./ClosingSoonRail").default;
const EventsListPage = require("../pages/EventsListPage").default;
const MobileEventFeed = require("./MobileEventFeed").default;
const { api } = require("@/lib/api");
const { toast } = require("sonner");
const { todayIST } = require("@/lib/dates");
const { registrationStatus } = require("@/lib/event-utils");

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

// The first two records are consumed by the existing stacked pair. The third
// is both Discover's upcoming card and an eligible closing-soon card, which
// gives the integration suite a real cross-rail Save coordination case.
const closingEvent = (id = "shared", overrides = {}) =>
  makeEvent(id, {
    event_date: addDays(TODAY, 2),
    registration_deadline: TODAY,
    ...overrides,
  });
const feedEvents = () => [
  makeEvent("pair-one"),
  makeEvent("pair-two"),
  closingEvent("shared"),
];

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

const q = (selector) => container.querySelector(selector);
const qa = (selector) => [...container.querySelectorAll(selector)];
const discoverTrack = () => q(".home-discover-track:not(.home-closing-soon-track)");
const closingTrack = () => q("#home-closing-soon-track");
const saveButton = (track) => track?.querySelector(".home-discover-save");
const location = () => q('[data-testid="test-location"]').textContent;

const settle = async (rounds = 4) => {
  for (let i = 0; i < rounds; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  }
};

const renderFeed = async (props = {}) => {
  await act(async () => {
    root.render(
      <MemoryRouter initialEntries={["/"]}>
        <MobileEventFeed
          events={[]}
          govEvents={[]}
          savedIds={new Set()}
          homepageSections={[]}
          {...props}
        />
        <LocationProbe />
      </MemoryRouter>
    );
  });
};

const activate = async (element) => {
  expect(element).not.toBeNull();
  await act(async () => {
    element.click();
  });
  await settle();
};

beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  jest.clearAllMocks();
  // CRA resets mock implementations between tests; restore the deterministic
  // fixture boundaries after that automatic reset as well as after clear.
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
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => {
    root.unmount();
  });
  container.remove();
});

const deferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

let navigate;

const NavigationProbe = () => {
  navigate = useNavigate();
  return null;
};

const titles = () => qa("h4").map((heading) => heading.textContent);

const flush = async (rounds = 4) => {
  for (let index = 0; index < rounds; index += 1) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => {
      await Promise.resolve();
    });
  }
};

const renderPage = async (entry) => {
  await act(async () => {
    root.render(
      <MemoryRouter initialEntries={[entry]}>
        <EventsListPage />
        <NavigationProbe />
      </MemoryRouter>,
    );
  });
  await flush();
};

const changeRoute = async (entry) => {
  await act(async () => {
    navigate(entry);
  });
  await flush();
};

const renderStandaloneRail = async (props = {}) => {
  await act(async () => {
    root.render(
      <MemoryRouter initialEntries={["/"]}>
        <ClosingSoonRail events={[]} {...props} />
      </MemoryRouter>,
    );
  });
  await settle();
};

describe("P2d Step 1 feed integration", () => {
  test("mounts ClosingSoonRail after Discover and links View all to its filter", async () => {
    await renderFeed({ events: feedEvents(), mobileLightDiscover: true });

    const discover = discoverTrack();
    const closing = closingTrack();
    expect(discover).not.toBeNull();
    expect(closing).not.toBeNull();
    expect(discover.querySelector("h3").textContent).toBe("Title shared");
    expect(closing.querySelector("h3").textContent).toBe("Title shared");

    const discoverSection = discover.closest(".home-discover-events");
    const closingSection = q("#home-closing-soon");
    expect(discoverSection.nextElementSibling).toBe(closingSection);
    const viewAll = closingSection.querySelector(".home-discover-view-all");
    expect(viewAll).not.toBeNull();
    expect(viewAll.getAttribute("href")).toBe("/events?filter=closing-soon");
    expect(closingSection.textContent).not.toContain("See All");
    expect(api.get).not.toHaveBeenCalled();

    await activate(viewAll);
    expect(location()).toBe("/events?filter=closing-soon");
  });

  test("does not mount the closing-soon rail without the Discover opt-in", async () => {
    await renderFeed({ events: feedEvents() });

    expect(q("#home-closing-soon")).toBeNull();
    expect(discoverTrack()).toBeNull();
    expect(container.textContent).toContain("See All →");
    expect(container.textContent).not.toContain("Registration closing soon");
  });

  test("keeps an empty closing-soon result free of empty-state UI", async () => {
    await renderFeed({
      events: [makeEvent("future-one"), makeEvent("future-two")],
      mobileLightDiscover: true,
    });

    expect(q("#home-closing-soon")).toBeNull();
    expect(container.textContent).not.toContain("Registration closing soon");
    expect(container.textContent).not.toContain("No events");
  });

  test("coordinates successful Save and Remove across both opted-in rails", async () => {
    await renderFeed({ events: feedEvents(), mobileLightDiscover: true });

    expect(saveButton(discoverTrack()).getAttribute("aria-pressed")).toBe("false");
    expect(saveButton(closingTrack()).getAttribute("aria-pressed")).toBe("false");

    await activate(saveButton(discoverTrack()));
    expect(api.post).toHaveBeenCalledTimes(1);
    expect(api.post).toHaveBeenCalledWith("/events/shared/save");
    expect(saveButton(discoverTrack()).getAttribute("aria-pressed")).toBe("true");
    expect(saveButton(closingTrack()).getAttribute("aria-pressed")).toBe("true");
    expect(toast.success).toHaveBeenCalledWith("Saved!");

    await activate(saveButton(closingTrack()));
    expect(api.delete).toHaveBeenCalledTimes(1);
    expect(api.delete).toHaveBeenCalledWith("/events/shared/save");
    expect(saveButton(discoverTrack()).getAttribute("aria-pressed")).toBe("false");
    expect(saveButton(closingTrack()).getAttribute("aria-pressed")).toBe("false");
    expect(toast.success).toHaveBeenCalledWith("Removed from saved");
  });

  test("uses the feed savedIds for both rails without changing the source Set", async () => {
    const savedIds = new Set(["shared"]);
    await renderFeed({
      events: feedEvents(),
      savedIds,
      mobileLightDiscover: true,
    });

    expect(saveButton(discoverTrack()).getAttribute("aria-pressed")).toBe("true");
    expect(saveButton(closingTrack()).getAttribute("aria-pressed")).toBe("true");
    expect(savedIds).toEqual(new Set(["shared"]));
    expect(api.post).not.toHaveBeenCalled();
    expect(api.delete).not.toHaveBeenCalled();
  });

  test("does not publish a failed mutation or change either card state", async () => {
    api.post.mockRejectedValue(new Error("fixture failure"));
    const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    await renderFeed({ events: feedEvents(), mobileLightDiscover: true });

    await activate(saveButton(discoverTrack()));
    errorSpy.mockRestore();

    expect(api.post).toHaveBeenCalledTimes(1);
    expect(saveButton(discoverTrack()).getAttribute("aria-pressed")).toBe("false");
    expect(saveButton(closingTrack()).getAttribute("aria-pressed")).toBe("false");
    expect(toast.error).toHaveBeenCalledWith("Something went wrong");
    expect(toast.success).not.toHaveBeenCalled();
  });

  test("retains the guest Save redirect and makes no request or shared mutation", async () => {
    mockUser = null;
    await renderFeed({ events: feedEvents(), mobileLightDiscover: true });

    await activate(saveButton(discoverTrack()));

    expect(toast.error).toHaveBeenCalledWith("Please login to save events");
    expect(location()).toBe("/auth");
    expect(api.post).not.toHaveBeenCalled();
    expect(api.delete).not.toHaveBeenCalled();
    expect(saveButton(discoverTrack()).getAttribute("aria-pressed")).toBe("false");
    expect(saveButton(closingTrack()).getAttribute("aria-pressed")).toBe("false");
  });

  test("sends only one request when both copies are tapped while Save is pending", async () => {
    let resolveSave;
    api.post.mockImplementation(() => new Promise((resolve) => {
      resolveSave = resolve;
    }));
    await renderFeed({ events: feedEvents(), mobileLightDiscover: true });

    await activate(saveButton(discoverTrack()));
    expect(api.post).toHaveBeenCalledTimes(1);
    expect(api.post).toHaveBeenCalledWith("/events/shared/save");

    await activate(saveButton(closingTrack()));
    expect(api.post).toHaveBeenCalledTimes(1);
    expect(saveButton(discoverTrack()).getAttribute("aria-pressed")).toBe("false");
    expect(saveButton(closingTrack()).getAttribute("aria-pressed")).toBe("false");

    await act(async () => {
      resolveSave({ data: {} });
    });
    await settle();

    expect(saveButton(discoverTrack()).getAttribute("aria-pressed")).toBe("true");
    expect(saveButton(closingTrack()).getAttribute("aria-pressed")).toBe("true");
    expect(toast.success).toHaveBeenCalledTimes(1);
  });

  test("does not apply an old request result to the new account's cards", async () => {
    const resolvers = [];
    api.post.mockImplementation(() => new Promise((resolve) => {
      resolvers.push(resolve);
    }));
    const events = feedEvents();
    await renderFeed({
      events,
      savedIds: new Set(),
      mobileLightDiscover: true,
    });

    await activate(saveButton(discoverTrack()));
    expect(api.post).toHaveBeenCalledTimes(1);
    expect(resolvers).toHaveLength(1);

    mockUser = { user_id: "new-account" };
    await renderFeed({
      events,
      savedIds: new Set(),
      mobileLightDiscover: true,
    });
    await settle();
    expect(saveButton(discoverTrack()).getAttribute("aria-pressed")).toBe("false");
    expect(saveButton(closingTrack()).getAttribute("aria-pressed")).toBe("false");

    // The new account can start its own request while the old one is pending.
    await activate(saveButton(closingTrack()));
    expect(api.post).toHaveBeenCalledTimes(2);
    expect(resolvers).toHaveLength(2);

    await act(async () => {
      resolvers[0]({ data: {} });
    });
    await settle();
    expect(saveButton(discoverTrack()).getAttribute("aria-pressed")).toBe("false");
    expect(saveButton(closingTrack()).getAttribute("aria-pressed")).toBe("false");
    expect(toast.success).not.toHaveBeenCalled();

    await act(async () => {
      resolvers[1]({ data: {} });
    });
    await settle();
    expect(saveButton(discoverTrack()).getAttribute("aria-pressed")).toBe("true");
    expect(saveButton(closingTrack()).getAttribute("aria-pressed")).toBe("true");
    expect(toast.success).toHaveBeenCalledTimes(1);
  });

  test("does not let an older saved-events response undo a successful Save", async () => {
    const events = feedEvents();
    await renderFeed({
      events,
      savedIds: new Set(),
      mobileLightDiscover: true,
    });

    await activate(saveButton(discoverTrack()));
    expect(saveButton(discoverTrack()).getAttribute("aria-pressed")).toBe("true");
    expect(saveButton(closingTrack()).getAttribute("aria-pressed")).toBe("true");

    // A late response from the earlier /saved request still omits the event.
    await renderFeed({
      events,
      savedIds: new Set(),
      mobileLightDiscover: true,
    });
    await settle();

    expect(saveButton(discoverTrack()).getAttribute("aria-pressed")).toBe("true");
    expect(saveButton(closingTrack()).getAttribute("aria-pressed")).toBe("true");
    expect(api.post).toHaveBeenCalledTimes(1);
  });

  test("does not let an older saved-events response undo a successful Remove", async () => {
    const events = feedEvents();
    await renderFeed({
      events,
      savedIds: new Set(["shared"]),
      mobileLightDiscover: true,
    });

    await activate(saveButton(closingTrack()));
    expect(api.delete).toHaveBeenCalledWith("/events/shared/save");
    expect(saveButton(discoverTrack()).getAttribute("aria-pressed")).toBe("false");
    expect(saveButton(closingTrack()).getAttribute("aria-pressed")).toBe("false");

    // A late response from the earlier /saved request still includes the event.
    await renderFeed({
      events,
      savedIds: new Set(["shared"]),
      mobileLightDiscover: true,
    });
    await settle();

    expect(saveButton(discoverTrack()).getAttribute("aria-pressed")).toBe("false");
    expect(saveButton(closingTrack()).getAttribute("aria-pressed")).toBe("false");
    expect(api.delete).toHaveBeenCalledTimes(1);
  });
});

describe("P2d Step 2 rail and public-response integration", () => {
  test("keeps View all hidden when ClosingSoonRail is rendered standalone by default", async () => {
    await renderStandaloneRail({ events: feedEvents() });

    expect(q("#home-closing-soon")).not.toBeNull();
    expect(q("#home-closing-soon .home-discover-view-all")).toBeNull();
    expect(container.textContent).not.toContain("View all");
  });

  test("checks the full public response, including eligible government events and every Home mode", async () => {
    api.get.mockResolvedValue({
      data: [
        makeEvent("government-eligible", {
          is_government: true,
          mode: "Offline",
          event_date: TODAY,
          registration_deadline: TODAY,
        }),
        makeEvent("online-eligible", {
          mode: "Online",
          event_date: TODAY,
          registration_deadline: TODAY,
        }),
        makeEvent("offline-eligible", {
          mode: "Offline",
          event_date: TODAY,
          registration_deadline: TODAY,
        }),
        makeEvent("government-expired", {
          is_government: true,
          mode: "Offline",
          event_date: TODAY,
          registration_deadline: addDays(TODAY, -1),
        }),
      ],
    });

    await renderPage("/events?filter=closing-soon");

    expect(api.get).toHaveBeenCalledWith("/events", { params: {} });
    const requestParams = api.get.mock.calls[0][1].params;
    expect(requestParams).not.toHaveProperty("mode");
    expect(requestParams).not.toHaveProperty("is_government");
    expect(titles()).toEqual([
      "Title government-eligible",
      "Title online-eligible",
      "Title offline-eligible",
    ]);
    expect(container.textContent).not.toContain("Title government-expired");
  });
});

describe("EventsListPage existing requests", () => {
  test.each([
    ["/events?filter=upcoming", {}, "Upcoming Events"],
    ["/events?filter=government", { is_government: true }, "Government Events"],
    ["/events?filter=workshop", { category: "workshop" }, "Workshops"],
  ])("keeps the request and title for %s", async (entry, params, title) => {
    api.get.mockResolvedValue({ data: [makeEvent("existing")] });

    await renderPage(entry);

    expect(api.get).toHaveBeenCalledWith("/events", { params });
    expect(q("h1").textContent).toBe(title);
    expect(titles()).toEqual(["Title existing"]);
  });

  test("keeps category precedence and its client-side homepage_category refinement", async () => {
    api.get.mockResolvedValue({
      data: [
        makeEvent("match", { homepage_category: "  arts  " }),
        makeEvent("other", { homepage_category: "workshops" }),
      ],
    });

    await renderPage("/events?filter=government&category=arts");

    expect(api.get).toHaveBeenCalledWith("/events", {
      params: { homepage_category: "arts" },
    });
    expect(q("h1").textContent).toBe("arts");
    expect(titles()).toEqual(["Title match"]);
  });
});

describe("EventsListPage closing-soon filter", () => {
  test("uses the existing events request and the shared seven-day eligibility rules", async () => {
    api.get.mockResolvedValue({
      data: [
        makeEvent("later", {
          event_date: addDays(TODAY, 3),
          registration_deadline: addDays(TODAY, 3),
        }),
        makeEvent("early", { event_date: TODAY, registration_deadline: TODAY }),
        makeEvent("day-seven", {
          event_date: addDays(TODAY, 7),
          registration_deadline: addDays(TODAY, 7),
        }),
        makeEvent("day-eight", {
          event_date: addDays(TODAY, 8),
          registration_deadline: addDays(TODAY, 8),
        }),
        makeEvent("expired", { registration_deadline: addDays(TODAY, -1) }),
        makeEvent("after-event", {
          event_date: TODAY,
          registration_deadline: addDays(TODAY, 1),
        }),
        makeEvent("closed", { fixture_closed: true }),
        makeEvent("unsafe", { external_link: "javascript:alert(1)" }),
      ],
    });

    await renderPage("/events?filter=closing-soon");

    expect(api.get).toHaveBeenCalledWith("/events", { params: {} });
    expect(q("h1").textContent).toBe("Registration closing soon");
    expect(titles()).toEqual(["Title early", "Title later", "Title day-seven"]);
    expect(todayIST).toHaveBeenCalled();
  });
});

describe("EventsListPage request generations", () => {
  test("ignores an older response that arrives after a newer filter response", async () => {
    const upcoming = deferred();
    const government = deferred();
    api.get
      .mockImplementationOnce(() => upcoming.promise)
      .mockImplementationOnce(() => government.promise);

    await renderPage("/events?filter=upcoming");
    expect(api.get).toHaveBeenCalledTimes(1);

    await act(async () => {
      navigate("/events?filter=government");
    });
    expect(api.get).toHaveBeenCalledTimes(2);

    await act(async () => {
      government.resolve({ data: [makeEvent("government-current")] });
      await government.promise;
    });
    await flush();
    expect(titles()).toEqual(["Title government-current"]);

    await act(async () => {
      upcoming.resolve({ data: [makeEvent("upcoming-stale")] });
      await upcoming.promise;
    });
    await flush();

    expect(titles()).toEqual(["Title government-current"]);
    expect(container.textContent).not.toContain("Title upcoming-stale");
    expect(q("h1").textContent).toBe("Government Events");
  });

  test("does not let a stale response finish the newer request's loading state", async () => {
    const upcoming = deferred();
    const government = deferred();
    api.get
      .mockImplementationOnce(() => upcoming.promise)
      .mockImplementationOnce(() => government.promise);

    await renderPage("/events?filter=upcoming");
    await act(async () => {
      navigate("/events?filter=government");
    });

    await act(async () => {
      upcoming.resolve({ data: [makeEvent("upcoming-stale")] });
      await upcoming.promise;
    });
    await flush();

    expect(container.querySelectorAll(".animate-pulse")).toHaveLength(6);
    expect(container.textContent).not.toContain("Title upcoming-stale");

    await act(async () => {
      government.resolve({ data: [makeEvent("government-current")] });
      await government.promise;
    });
    await flush();
    expect(titles()).toEqual(["Title government-current"]);
    expect(container.querySelectorAll(".animate-pulse")).toHaveLength(0);
  });
});
