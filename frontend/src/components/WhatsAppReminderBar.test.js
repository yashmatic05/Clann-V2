/**
 * WhatsAppReminderBar — P2a mobile-light Home variant.
 *
 * The mounted tests use react-dom/client + act because @testing-library/react
 * is deliberately not a dependency. They cover the opted-in variant, the
 * unchanged legacy caller, and the existing guest/signed-in/busy/failure
 * behaviour. The stylesheet is read as text because jsdom computes no layout;
 * pixels and contrast remain browser checks rather than claimed test results.
 */

const React = require("react");
const { act } = React;
const { createRoot } = require("react-dom/client");
const fs = require("fs");
const path = require("path");

const mockNavigate = jest.fn();
let mockUser = null;
let mockSetUser = jest.fn();

jest.mock(
  "react-router-dom",
  () => ({ useNavigate: () => mockNavigate }),
  { virtual: true }
);
jest.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ user: mockUser, setUser: mockSetUser, loading: false }),
}));
jest.mock("@/lib/api", () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}));
jest.mock("sonner", () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

const WhatsAppReminderBar = require("./WhatsAppReminderBar").default;
const { api } = require("@/lib/api");
const { toast } = require("sonner");

const CSS = fs.readFileSync(path.join(__dirname, "WhatsAppReminderBar.css"), "utf8");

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
const SCOPE = "html.light .clann-mobile-light.whatsapp-reminder-bar--light-home";

let container;
let root;

const q = (testid) => container.querySelector(`[data-testid="${testid}"]`);
const switchEl = () => container.querySelector('[role="switch"]');

const render = async (props = {}) => {
  await act(async () => {
    root.render(React.createElement(WhatsAppReminderBar, props));
  });
};

const clickSwitch = async () => {
  await act(async () => {
    switchEl().click();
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

const BADGE_SRC = "/brand/redesign/home-reminder/whatsapp-outline.svg";

beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  jest.clearAllMocks();
  mockUser = null;
  mockSetUser = jest.fn();
  api.post.mockResolvedValue({ data: {} });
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

describe("WhatsAppReminderBar — structure and the legacy default", () => {
  test("one outer element, one real switch, both existing test ids, no duplicate", async () => {
    await render({ testid: "whatsapp-reminder-bar" });

    expect(q("whatsapp-reminder-bar")).not.toBeNull();
    expect(q("whatsapp-reminder-bar-switch")).not.toBeNull();
    expect(container.querySelectorAll('[role="switch"]')).toHaveLength(1);
    expect(container.querySelectorAll('[data-testid="whatsapp-reminder-bar-switch"]')).toHaveLength(1);
  });

  test("the legacy brand glyph and legacy copy are present by default", async () => {
    await render();

    // The legacy caller keeps the original direct SVG child, with no new wrapper.
    expect(container.querySelector('svg circle[fill="#25D366"]')).not.toBeNull();
    expect(container.querySelector(".whatsapp-reminder-bar__icon")).toBeNull();

    const legacy = container.querySelector(".whatsapp-reminder-bar__legacy-copy");
    expect(legacy.textContent).toContain("WhatsApp reminder preference");
    expect(legacy.textContent).toContain("Preference only; messages are not being sent yet.");

    // No delivery prototype flag and no delivery control anywhere.
    expect(container.querySelector("[data-prototype]")).toBeNull();
    expect(container.textContent).not.toMatch(/deliver|schedul|sent to you/i);
  });

  test("the badge is decorative, local and never the interactive target", async () => {
    await render();

    const badge = q("mobile-home-reminder-badge");
    expect(badge).not.toBeNull();
    expect(badge.getAttribute("role")).toBeNull();
    expect(badge.getAttribute("href")).toBeNull();
    expect(badge.getAttribute("aria-hidden")).toBe("true");
    expect(badge.closest("button, a")).toBeNull();

    const img = badge.querySelector("img");
    expect(img).not.toBeNull();
    expect(img.getAttribute("alt")).toBe("");
    expect(img.getAttribute("src")).toBe(BADGE_SRC);
    expect(img.getAttribute("src").startsWith("/brand/redesign/home-reminder/")).toBe(true);
  });
});

describe("WhatsAppReminderBar — the mobile-light Home variant", () => {
  test("opting in adds the scope, alternate copy and a stable switch name", async () => {
    await render({ testid: "whatsapp-bar-home", mobileLightHome: true });

    const outer = q("whatsapp-bar-home");
    expect(outer.className).toContain("clann-mobile-light");
    expect(outer.className).toContain("whatsapp-reminder-bar--light-home");
    expect(container.querySelector(".whatsapp-reminder-bar__icon svg")).not.toBeNull();
    // Mobile-only utilities stay in the scoped CSS, not on the shared legacy box.
    expect(container.querySelector(".whatsapp-reminder-bar__inner").className).not.toContain(
      "rounded-clann-reminder"
    );

    const sw = q("whatsapp-bar-home-switch");
    expect(sw.getAttribute("role")).toBe("switch");
    expect(sw.getAttribute("aria-label")).toBe("WhatsApp reminder preference");
    expect(sw.className).toContain("rounded-full");

    const light = container.querySelector(".whatsapp-reminder-bar__light-copy");
    expect(light.textContent).toContain("Never miss a deadline.");
    expect(light.textContent).toContain("WhatsApp messages aren't sent yet.");
    expect(light.querySelector(".t-clann-body").className).toContain("text-clann-ink");
    expect(light.querySelector(".t-clann-caption").className).toContain("text-clann-ink-muted");
  });

  test("other callers do not opt in: no scope class, no switch name, legacy layout", async () => {
    await render({ testid: "whatsapp-reminder-bar" });

    const outer = q("whatsapp-reminder-bar");
    expect(outer.className).not.toContain("clann-mobile-light");
    expect(outer.className).not.toContain("whatsapp-reminder-bar--light-home");
    expect(q("whatsapp-reminder-bar-switch").getAttribute("aria-label")).toBeNull();
    expect(container.querySelector('svg circle[fill="#25D366"]')).not.toBeNull();
    expect(container.querySelector(".whatsapp-reminder-bar__icon")).toBeNull();
    expect(container.querySelector(".whatsapp-reminder-bar__legacy-copy").textContent).toContain(
      "WhatsApp reminder preference"
    );
  });
});

describe("WhatsAppReminderBar — initial state reflects the saved preference", () => {
  test("unchecked when the saved preference is off", async () => {
    mockUser = { whatsapp_reminder_enabled: false };
    await render({ mobileLightHome: true });
    expect(switchEl().getAttribute("data-state")).toBe("unchecked");
    expect(switchEl().getAttribute("aria-checked")).toBe("false");
  });

  test("checked when the saved preference is on", async () => {
    mockUser = { whatsapp_reminder_enabled: true };
    await render({ mobileLightHome: true });
    expect(switchEl().getAttribute("data-state")).toBe("checked");
    expect(switchEl().getAttribute("aria-checked")).toBe("true");
  });
});

describe("WhatsAppReminderBar — guest activation redirects with no POST", () => {
  test("a guest sees the sign-up toast, navigates, and never calls the endpoint", async () => {
    mockUser = null;
    await render({ testid: "whatsapp-bar-home", mobileLightHome: true });

    await clickSwitch();
    await settle();

    expect(toast.error).toHaveBeenCalledWith("Sign up to enable reminders");
    expect(mockNavigate).toHaveBeenCalledWith("/auth");
    expect(api.post).not.toHaveBeenCalled();
    expect(mockSetUser).not.toHaveBeenCalled();
  });
});

describe("WhatsAppReminderBar — signed-in activation", () => {
  test("toggling on posts { enabled: true } and updates the context", async () => {
    mockUser = { whatsapp_reminder_enabled: false };
    await render({ testid: "whatsapp-bar-home", mobileLightHome: true });

    await clickSwitch();
    await settle();

    expect(api.post).toHaveBeenCalledTimes(1);
    expect(api.post).toHaveBeenCalledWith("/auth/whatsapp-toggle", { enabled: true });
    expect(mockSetUser).toHaveBeenCalledWith({
      ...mockUser,
      whatsapp_reminder_enabled: true,
    });
    expect(toast.success).toHaveBeenCalledWith("Reminder preference saved");
  });

  test("toggling off posts { enabled: false } with the off wording", async () => {
    mockUser = { whatsapp_reminder_enabled: true };
    await render({ testid: "whatsapp-bar-home", mobileLightHome: true });

    await clickSwitch();
    await settle();

    expect(api.post).toHaveBeenCalledWith("/auth/whatsapp-toggle", { enabled: false });
    expect(mockSetUser).toHaveBeenCalledWith({
      ...mockUser,
      whatsapp_reminder_enabled: false,
    });
    expect(toast.success).toHaveBeenCalledWith("Reminder preference off");
  });
});

describe("WhatsAppReminderBar — busy guard while the POST is unresolved", () => {
  test("the switch is disabled and no second POST starts until the first settles", async () => {
    let resolvePost;
    api.post.mockImplementation(
      () => new Promise((res) => { resolvePost = res; })
    );
    mockUser = { whatsapp_reminder_enabled: false };
    await render({ testid: "whatsapp-bar-home", mobileLightHome: true });

    await clickSwitch();
    await act(async () => { await Promise.resolve(); });

    expect(switchEl().hasAttribute("disabled")).toBe(true);
    expect(api.post).toHaveBeenCalledTimes(1);

    await clickSwitch();
    await act(async () => { await Promise.resolve(); });
    expect(api.post).toHaveBeenCalledTimes(1);

    await act(async () => { resolvePost({ data: {} }); });
    await settle();
    expect(switchEl().hasAttribute("disabled")).toBe(false);
    expect(mockSetUser).toHaveBeenCalledTimes(1);
  });
});

describe("WhatsAppReminderBar — failure keeps the saved preference", () => {
  test("a rejected POST does not change the user and shows the error toast", async () => {
    api.post.mockRejectedValue(new Error("network"));
    mockUser = { whatsapp_reminder_enabled: false };
    await render({ testid: "whatsapp-bar-home", mobileLightHome: true });

    await clickSwitch();
    await settle();

    expect(mockSetUser).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith("Could not update");
    expect(switchEl().getAttribute("data-state")).toBe("unchecked");
  });
});

describe("WhatsAppReminderBar.css — the scoped mobile-light contract", () => {
  test("exactly one media gate, scoped under html.light .clann-mobile-light", () => {
    expect(CSS.split("@media").length - 1).toBe(1);
    expect(mediaIndex).toBeGreaterThan(-1);
    expect(mediaBlock).toContain(`${SCOPE} .whatsapp-reminder-bar__inner {`);
    const outside = CSS.slice(0, mediaIndex);
    expect(outside).not.toContain("html.light");
    expect(outside).not.toContain(".whatsapp-reminder-bar__inner");
  });

  test("the decorative badge and light copy are hidden out of scope", () => {
    expect(declarations(".whatsapp-reminder-bar__badge")).toContain("display: none;");
    expect(declarations(".whatsapp-reminder-bar__light-copy")).toContain("display: none;");
  });

  test("the outer inset (20px) and the 32px gap below Explore", () => {
    const outer = declarations(
      "html.light .clann-mobile-light.whatsapp-reminder-bar--light-home"
    );
    expect(outer).toContain("margin: 32px 20px 0;");
    expect(outer).toContain("padding: 0;");
    expect(outer).toContain("max-width: none;");
    expect(outer).toContain("--c-clann-reminder-off: 222 215 232;");
  });

  test("the card: purple-tint, 18px radius, 16px padding, 68px minimum", () => {
    const inner = declarations(`${SCOPE} .whatsapp-reminder-bar__inner`);
    expect(inner).toContain(
      "@apply bg-clann-purple-tint border-0 rounded-clann-reminder;"
    );
    expect(inner).toContain("padding: 16px;");
    expect(inner).toContain("gap: 10px;");
    expect(inner).toContain("min-height: 68px;");
    expect(inner).toContain("box-shadow: none;");
  });

  test("the badge: 36×36, 80px corners, purple-action fill, centered 24×24 svg", () => {
    const badge = declarations(`${SCOPE} .whatsapp-reminder-bar__badge`);
    expect(badge).toContain("@apply rounded-clann-header-pill bg-clann-purple-action;");
    expect(badge).toContain("display: flex;");
    expect(badge).toContain("width: 36px;");
    expect(badge).toContain("height: 36px;");
    const icon = declarations(`${SCOPE} .whatsapp-reminder-bar__badge-icon`);
    expect(icon).toContain("width: 24px;");
    expect(icon).toContain("height: 24px;");
  });

  test("the real switch restyled to 44×28 with a 1px boundary and the checked purple action", () => {
    const rootRule = declarations(`${SCOPE} .whatsapp-reminder-bar__inner [role="switch"]`);
    expect(rootRule).toContain("@apply rounded-lg;");
    expect(rootRule).toContain("width: 44px;");
    expect(rootRule).toContain("height: 28px;");
    expect(rootRule).toContain("border: 1px solid rgb(var(--c-clann-ink-secondary));");
    expect(rootRule).toContain("background-color: rgb(var(--c-clann-reminder-off));");

    const checked = declarations(
      `${SCOPE} .whatsapp-reminder-bar__inner [role="switch"][data-state="checked"]`
    );
    expect(checked).toContain("background-color: rgb(var(--c-clann-purple-action));");

    const thumb = declarations(`${SCOPE} .whatsapp-reminder-bar__inner [role="switch"] > span`);
    expect(thumb).toContain("width: 22px;");
    expect(thumb).toContain("height: 22px;");
    expect(thumb).toContain("border-radius: 50%;");
    expect(thumb).toContain("background-color: rgb(var(--c-clann-on-purple));");
    expect(thumb).toContain("transform: translateX(2px);");

    const thumbChecked = declarations(
      `${SCOPE} .whatsapp-reminder-bar__inner [role="switch"][data-state="checked"] > span`
    );
    expect(thumbChecked).toContain("transform: translateX(18px);");

    const focus = declarations(
      `${SCOPE} .whatsapp-reminder-bar__inner [role="switch"]:focus-visible`
    );
    expect(focus).toContain("outline: 2px solid rgb(var(--c-clann-focus));");
    expect(focus).toContain("outline-offset: 2px;");
  });

  test("no hex, no elevation, no translucency, no remote asset", () => {
    expect(CSS).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(CSS).not.toMatch(/url\(/);
    const count = (re) => (CSS.match(re) || []).length;
    expect(count(/box-shadow:/g)).toBe(count(/box-shadow:\s*none/g));
  });
});
