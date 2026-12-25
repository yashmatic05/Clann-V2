/**
 * Guardrail tests — DESIGN_SYSTEM.md Part 5.
 *
 * Two jobs:
 *   1. Prove scripts/check-design-system.js actually catches what R9/R4/R6 ban
 *      and does not false-positive on the sanctioned treatments. A guardrail
 *      that only ever passes is worthless, so the negative cases matter more
 *      than the positive ones.
 *   2. RUN the guardrail over the real src/ and fail the build if it reports a
 *      violation. This is what makes `npm test` enforce the design system.
 *
 * This file is exempt from the guardrail's own scan (see $ruleBoundaries in
 * design-system.allowlist.json) precisely because it has to quote banned
 * patterns in order to assert they are caught.
 */

const fs = require("fs");
const path = require("path");

const {
  ALLOWED_SPACING,
  GROUPS,
  PANEL_TOKENS,
  loadAllowlist,
  runGuardrail,
  scanSource,
  stripComments,
} = require("../scripts/check-design-system");

const FRONTEND_ROOT = path.resolve(__dirname, "..");
const ALLOWLIST_PATH = path.join(FRONTEND_ROOT, "design-system.allowlist.json");

/** Scan a class string as if it were used on an element. */
const scanClass = (className) =>
  scanSource("src/__probe.jsx", `export const Probe = () => <div className="${className}" />;`);

const groupsFor = (className) => scanClass(className).map((f) => f.group);

/* Every one of these MUST be caught. Second element is the expected group. */
const BANNED = [
  ["backdrop-blur-xl", "r9"],
  ["bg-gradient-to-r", "r9"],
  ["from-[#111111]", "r9"],
  ["via-[#222222]", "r9"],
  ["to-[#333333]", "r9"],
  ["blur-sm", "r9"],
  ["drop-shadow-md", "r9"],
  ["shadow-sm", "r9"],
  ["shadow-md", "r9"],
  ["shadow-lg", "r9"],
  ["shadow-xl", "r9"],
  ["shadow-2xl", "r9"],
  ["shadow-[0_0_10px]", "r9"],
  ["bg-black", "r9"],
  ["text-black", "r9"],
  ["bg-white", "r9"],
  ["text-white", "r9"],
  ["border-white", "r9"],
  ["tracking-widest", "r9"],
  ["font-black", "r9"],
  ["rounded-xl", "r9"],
  ["rounded-2xl", "r9"],
  ["rounded-3xl", "r9"],
  ["rounded-t-xl", "r9"],
  ["rounded-[10px]", "r9"],
  ["transition-all", "r9"],
  ["hover:scale-105", "r9"],
  ["hover:-translate-y-1", "r9"],
  ["mix-blend-multiply", "r9"],
  ["text-red-500", "palette"],
  ["bg-slate-100", "palette"],
  ["border-amber-400", "palette"],
  ["text-emerald-600", "palette"],
  ["ring-blue-500", "palette"],
  ["text-[13px]", "text-px"],
  ["bg-surface/85", "panel-alpha"],
  ["bg-canvas/90", "panel-alpha"],
  ["bg-card/70", "panel-alpha"],
  ["p-5", "spacing"],
  ["mt-2.5", "spacing"],
  ["gap-7", "spacing"],
  ["space-x-11", "spacing"],
  ["pb-24", "spacing"],
  ["h-1.5", "grid-step"],
  ["w-[13px]", "grid-step"],
];

/* None of these may be flagged. Each is sanctioned somewhere in DESIGN_SYSTEM.md
 * or is stock shadcn usage that the config maps to a token. */
const SANCTIONED = [
  // overlays and tints (R5/R8, and $reviewedAndAccepted in the allowlist)
  "bg-scrim/60",
  "bg-cta/15",
  "border-cta/50",
  "bg-muted/50",
  "bg-accent/50",
  "bg-primary/20",
  // R4 explicitly sanctions this press feedback
  "active:scale-[0.98]",
  // elevation tokens, not Tailwind shadow sizes
  "shadow-elev-1",
  "shadow-elev-2",
  "shadow-none",
  // R5 radius ceiling
  "rounded-md",
  "rounded-lg",
  "rounded-full",
  // R5 names the properties it animates
  "transition-colors",
  "transition-[width,background-color]",
  "duration-fast",
  "duration-standard",
  "ease-standard",
  "blur-none",
  // the 23 colour tokens plus the shadcn aliases
  "bg-canvas",
  "bg-surface",
  "bg-raised",
  "bg-brand",
  "bg-chip",
  "bg-selected",
  "text-on-selected",
  "border-line",
  "border-line-input",
  "text-ink",
  "text-ink-2",
  "text-ink-muted",
  "text-ink-disabled",
  "bg-cta",
  "hover:bg-cta-hover",
  "text-on-cta",
  "text-cta-text",
  "ring-focus",
  "text-danger",
  "bg-danger-bg",
  "text-ok",
  "bg-ok-bg",
  // the R3 type scale
  "t-display",
  "t-h1",
  "t-h2",
  "t-h3",
  "t-body-lg",
  "t-body",
  "t-body-strong",
  "t-label",
  "t-caption",
  "t-button",
  // P0 mobile-light type classes (opt-in and scoped in src/index.css)
  "t-clann-display",
  "t-clann-tagline",
  "t-clann-event-title",
  "t-clann-panel-title",
  "t-clann-tile-tight",
  "t-clann-tile-title",
  "t-clann-page-title",
  "t-clann-section-title",
  "t-clann-body",
  "t-clann-search-type",
  "t-clann-ui",
  "t-clann-meta",
  "t-clann-meta-italic",
  "t-clann-caption",
  "t-clann-caption-link",
  "t-clann-caption-strong",
  "t-clann-nav-label",
  "t-clann-copy-small",
  "t-clann-caption-spaced",
  // P0 mobile-light colors (semantic clann-* tokens, not palette classes)
  "bg-clann-canvas",
  "bg-clann-surface",
  "bg-clann-raised",
  "bg-clann-subtle",
  "bg-clann-selected",
  "text-clann-ink",
  "text-clann-ink-secondary",
  "text-clann-ink-muted",
  "text-clann-link",
  "text-clann-icon",
  "bg-clann-icon-surface",
  "border-clann-line",
  "ring-clann-focus",
  "bg-clann-purple-action",
  "hover:bg-clann-purple-hover",
  "active:bg-clann-purple-pressed",
  "text-clann-on-purple",
  "bg-clann-purple-tint",
  "bg-clann-lime-tint",
  "bg-clann-orange-tint",
  "bg-clann-action",
  "text-clann-on-action",
  // P0 measured radii and named spacing keys
  "rounded-clann-header-pill",
  "rounded-clann-reminder",
  "p-clann-edge",
  "px-clann-header-inset",
  "gap-clann-header-gap",
  "gap-clann-section-gap",
  "gap-clann-icon-gap",
  "p-clann-icon-inset",
  // R6 allowed spacing scale
  "p-0",
  "p-1",
  "p-2",
  "p-3",
  "p-4",
  "p-6",
  "p-8",
  "p-12",
  "p-16",
  "px-4",
  "py-3",
  "gap-2",
  "space-x-4",
  "mt-6",
  // R6 sizes: any multiple of 4, plus the R8-sanctioned 2px indicator
  "h-11",
  "w-11",
  "h-6",
  "w-2",
  "min-h-24",
  "h-[52px]",
  "h-[2px]",
  // Tailwind's own text sizes (not arbitrary px)
  "text-xs",
  "text-sm",
  "text-base",
  "text-lg",
];

describe("check-design-system: catches every R9 / R4 / R6 ban", () => {
  test.each(BANNED)("%s is reported as %s", (className, group) => {
    expect(groupsFor(className)).toContain(group);
  });

  test("hex literals are reported", () => {
    const f = scanSource("src/__probe.jsx", 'export const C = "#F84E00";');
    expect(f.map((x) => x.group)).toContain("hex");
    expect(f.find((x) => x.group === "hex").value).toBe("#F84E00");
  });

  test("numeric rgb()/rgba() literals are reported", () => {
    const f = scanSource(
      "src/__probe.jsx",
      'export const S = { color: "rgba(0,0,0,0.5)" };',
    );
    expect(f.map((x) => x.group)).toContain("rgb-literal");
  });

  test("every panel token is covered by the translucent-panel rule", () => {
    for (const token of PANEL_TOKENS) {
      expect(groupsFor(`bg-${token}/80`)).toContain("panel-alpha");
    }
  });

  test("the whole R6 forbidden spacing list is caught", () => {
    const forbidden = ["0.5", "1.5", "2.5", "3.5", "5", "7", "9", "10", "11", "14", "20", "24"];
    for (const size of forbidden) {
      expect(ALLOWED_SPACING.has(size)).toBe(false);
      expect(groupsFor(`p-${size}`)).toContain("spacing");
    }
  });
});

describe("check-design-system: no false positives on sanctioned usage", () => {
  test.each(SANCTIONED)("%s is accepted", (className) => {
    expect(scanClass(className)).toEqual([]);
  });

  test("R6's documented pb-20 md:pb-0 exception is honoured", () => {
    const withException = scanSource(
      "src/__probe.jsx",
      'export const P = () => <main className="pb-20 md:pb-0" />;',
    );
    expect(withException).toEqual([]);

    const without = scanSource("src/__probe.jsx", 'export const P = () => <main className="pb-20" />;');
    expect(without.map((f) => f.group)).toContain("spacing");
  });
});

describe("check-design-system: comment and string handling", () => {
  test("a comment may quote a banned pattern without being flagged", () => {
    const src = [
      "/* Removed: backdrop-blur-xl, bg-white and text-red-500. */",
      "// also bg-gradient-to-r and shadow-lg",
      'export const Ok = () => <div className="bg-surface text-ink" />;',
    ].join("\n");
    expect(scanSource("src/__probe.jsx", src)).toEqual([]);
  });

  test("line numbers stay accurate after comments are blanked", () => {
    const src = [
      "/* a",
      "   multi-line",
      "   comment */",
      'export const Bad = () => <div className="bg-white" />;',
    ].join("\n");
    const found = scanSource("src/__probe.jsx", src);
    expect(found).toHaveLength(1);
    expect(found[0].line).toBe(4);
  });

  test("a regex literal containing a quote does not desync the stripper", () => {
    const src = [
      "export const strip = (s) => s.replace(/^(Rs\\.|INR)['\"]?/i, \"\");",
      'export const Ok = () => <div className="bg-canvas" />;',
    ].join("\n");
    const { code } = stripComments(src);
    expect(code).toContain("bg-canvas");
    expect(scanSource("src/__probe.jsx", src)).toEqual([]);
  });

  test("stripComments counts the comment CONTENT it blanked (not the markers)", () => {
    // "// hi" -> the two slashes open the comment, the three chars after them
    // are the content that gets blanked and counted. Same for "/* ab */",
    // whose content is the four characters between the markers.
    expect(stripComments("// hi\nconst a = 1;").commentChars).toBe(3);
    expect(stripComments("/* ab */").commentChars).toBe(4);
    expect(stripComments("const a = 1;").commentChars).toBe(0);
  });
});

describe("check-design-system: the real src/ tree", () => {
  const result = runGuardrail({ root: FRONTEND_ROOT });

  test("passes with zero unallowlisted violations", () => {
    if (!result.ok) {
      /* Surface the offending lines in the failure message. */
      throw new Error(
        `${result.totals.violations} violation(s):\n` +
          result.violations.map((v) => `  ${v.file}:${v.line} [${v.group}] ${v.value}`).join("\n"),
      );
    }
    expect(result.ok).toBe(true);
    expect(result.totals.violations).toBe(0);
  });

  test("R9 is fully satisfied: no banned pattern survives anywhere in src", () => {
    expect(result.byGroup.r9.matches).toBe(0);
    expect(result.byGroup.palette.matches).toBe(0);
    expect(result.byGroup.spacing.matches).toBe(0);
    expect(result.byGroup["text-px"].matches).toBe(0);
    expect(result.byGroup["grid-step"].matches).toBe(0);
    expect(result.byGroup["rgb-literal"].matches).toBe(0);
    expect(result.byGroup.css.matches).toBe(0);
  });

  test("every hex in src is accounted for by the allowlist", () => {
    expect(result.byGroup.hex.matches).toBe(result.byGroup.hex.allowlisted);
    expect(result.byGroup.hex.violations).toBe(0);
    expect(result.byGroup.hex.matches).toBeGreaterThan(0);

    const hexFiles = [...new Set(result.allowlisted.filter((a) => a.group === "hex").map((a) => a.file))].sort();
    expect(hexFiles).toEqual([
      "src/components/WhatsAppIcon.jsx",
      "src/lib/theme.js",
      "src/pages/Auth.jsx",
    ]);
  });

  test("scans the whole tree, not a sample of it", () => {
    expect(result.filesScanned).toBeGreaterThanOrEqual(80);
    expect(result.files.css).toBeGreaterThan(0);
  });
});

describe("the bundle is not polluted by test fixtures", () => {
  /* This file quotes banned class names so it can prove they are caught.
   * Tailwind's JIT scans content globs for class names, so if test files are in
   * scope it happily emits .bg-white, .rounded-2xl, .tracking-widest and
   * .text-red-500 into the PRODUCTION css bundle — which is exactly what R9
   * forbids shipping. The guardrail exempts test files from linting; Tailwind
   * must exempt them from scanning, and the two have to stay in step. */
  const tailwindConfig = require(path.join(FRONTEND_ROOT, "tailwind.config.js"));
  const content = [].concat(tailwindConfig.content || []);

  test("tailwind's content globs cover src", () => {
    expect(content.some((g) => g.includes("./src/**/*."))).toBe(true);
  });

  test("tailwind's content globs exclude test and spec files", () => {
    expect(content.some((g) => g.startsWith("!") && /\.test\./.test(g))).toBe(true);
    expect(content.some((g) => g.startsWith("!") && /\.spec\./.test(g))).toBe(true);
  });

  test("every exclusion really is a negated glob, not a stray pattern", () => {
    for (const glob of content.filter((g) => g.includes(".test.") || g.includes(".spec."))) {
      expect(glob.startsWith("!")).toBe(true);
    }
  });
});

describe("design-system.allowlist.json hygiene", () => {
  const raw = JSON.parse(fs.readFileSync(ALLOWLIST_PATH, "utf8"));
  const result = runGuardrail({ root: FRONTEND_ROOT });

  test("parses and loads without throwing", () => {
    expect(() => loadAllowlist(ALLOWLIST_PATH)).not.toThrow();
    expect(Array.isArray(raw.entries)).toBe(true);
  });

  test("every entry carries a real reason and a review note", () => {
    for (const e of raw.entries) {
      expect(e.reason.length).toBeGreaterThan(40);
      expect(typeof e.review).toBe("string");
      expect(e.review.length).toBeGreaterThan(0);
      expect(GROUPS).toContain(e.rule);
      expect(fs.existsSync(path.join(FRONTEND_ROOT, e.file))).toBe(true);
    }
  });

  test("no entry is stale (listed but no longer present in the code)", () => {
    expect(result.stale).toEqual([]);
  });

  test("no two entries duplicate the same file/rule/value", () => {
    const seen = new Set();
    for (const e of raw.entries) {
      for (const v of e.values) {
        const key = `${e.file}|${e.rule}|${v.toLowerCase()}`;
        expect(seen.has(key)).toBe(false);
        seen.add(key);
      }
    }
  });

  test("every allowlisted match really is covered by an entry", () => {
    expect(result.totals.allowlisted).toBe(result.allowlisted.length);
    expect(result.totals.matches).toBe(result.totals.allowlisted + result.totals.violations);
  });
});

describe("P0 mobile-light foundation (opt-in, scoped, no current page opts in)", () => {
  const INDEX_CSS_PATH = path.join(FRONTEND_ROOT, "src/index.css");
  const FONT_DIR = path.join(FRONTEND_ROOT, "public", "brand", "fonts", "clann-mobile");
  const indexCss = fs.readFileSync(INDEX_CSS_PATH, "utf8");
  const MOBILE_LIGHT_MEDIA = "@media (max-width: 767.98px)";
  const mobileLightIndex = indexCss.indexOf(MOBILE_LIGHT_MEDIA);
  const beforeMobileLight = indexCss.slice(0, mobileLightIndex);
  const mobileLightCss = indexCss.slice(mobileLightIndex);

  const EXPECTED_TOKENS = {
    "clann-canvas": [249, 247, 252],
    "clann-surface": [255, 255, 255],
    "clann-raised": [255, 255, 255],
    "clann-subtle": [239, 234, 244],
    "clann-selected": [243, 234, 254],
    "clann-ink": [21, 15, 37],
    "clann-ink-secondary": [81, 70, 95],
    "clann-ink-muted": [113, 103, 127],
    "clann-link": [113, 55, 184],
    "clann-icon": [21, 15, 37],
    "clann-icon-surface": [239, 234, 244],
    "clann-line": [148, 134, 165],
    "clann-focus": [113, 55, 184],
    "clann-purple-action": [113, 55, 184],
    "clann-purple-hover": [85, 37, 140],
    "clann-purple-pressed": [53, 22, 83],
    "clann-on-purple": [255, 255, 255],
    "clann-purple-tint": [243, 234, 254],
    "clann-lime-tint": [250, 255, 216],
    "clann-orange-tint": [255, 240, 232],
    "clann-action": [255, 107, 53],
    "clann-on-action": [21, 15, 37],
  };

  const EXPECTED_FONT_FACES = [
    { family: "Alumni Sans", weight: "500", style: "normal", src: "/brand/fonts/clann-mobile/alumni-sans-medium.ttf" },
    { family: "Alumni Sans", weight: "600", style: "normal", src: "/brand/fonts/clann-mobile/alumni-sans-semibold.ttf" },
    { family: "Be Vietnam", weight: "400", style: "normal", src: "/brand/fonts/clann-mobile/be-vietnam-regular.ttf" },
    { family: "Be Vietnam", weight: "500", style: "normal", src: "/brand/fonts/clann-mobile/be-vietnam-medium.ttf" },
    { family: "Be Vietnam", weight: "500", style: "italic", src: "/brand/fonts/clann-mobile/be-vietnam-medium-italic.ttf" },
    { family: "Be Vietnam", weight: "600", style: "normal", src: "/brand/fonts/clann-mobile/be-vietnam-semibold.ttf" },
  ];

  const EXPECTED_TYPE = [
    ["t-clann-display", "Alumni Sans", "72px", "68.3px", "600", "normal", "-0.02em"],
    ["t-clann-tagline", "Alumni Sans", "42px", "40.8px", "600", "normal", "-0.02em"],
    ["t-clann-event-title", "Alumni Sans", "32px", "25.6564px", "600", "normal", "-0.02em"],
    ["t-clann-panel-title", "Alumni Sans", "24px", "normal", "500", "normal", "0.01em"],
    ["t-clann-tile-tight", "Alumni Sans", "22px", "17.7px", "600", "normal", "-0.02em"],
    ["t-clann-tile-title", "Alumni Sans", "22px", "25.6564px", "600", "normal", "-0.02em"],
    ["t-clann-page-title", "Be Vietnam", "32px", "normal", "600", "normal", "-0.03em"],
    ["t-clann-section-title", "Be Vietnam", "18px", "27px", "500", "normal", "0"],
    ["t-clann-body", "Be Vietnam", "16px", "24px", "500", "normal", "0"],
    ["t-clann-search-type", "Be Vietnam", "16px", "normal", "500", "normal", "0"],
    ["t-clann-ui", "Be Vietnam", "14px", "21px", "500", "normal", "0"],
    ["t-clann-meta", "Be Vietnam", "13px", "20px", "500", "normal", "0"],
    ["t-clann-meta-italic", "Be Vietnam", "13px", "21px", "500", "italic", "0"],
    ["t-clann-caption", "Be Vietnam", "12px", "18px", "500", "normal", "0"],
    ["t-clann-caption-link", "Be Vietnam", "12px", "18px", "500", "normal", "0"],
    ["t-clann-caption-strong", "Be Vietnam", "12px", "normal", "600", "normal", "0"],
    ["t-clann-nav-label", "Be Vietnam", "12px", "17px", "500", "normal", "0"],
    ["t-clann-copy-small", "Be Vietnam", "12px", "16px", "400", "normal", "0"],
    ["t-clann-caption-spaced", "Be Vietnam", "12px", "18px", "500", "normal", "0.02em"],
  ];

  const parseDeclarations = (block) => {
    const declarations = {};
    for (const part of block.split(";")) {
      const match = part.match(/^\s*([a-z-]+)\s*:\s*(.+?)\s*$/);
      if (match) declarations[match[1]] = match[2];
    }
    return declarations;
  };

  const tokens = {};
  for (const match of mobileLightCss.matchAll(/--c-(clann-[a-z-]+):\s*(\d+)\s+(\d+)\s+(\d+);/g)) {
    tokens[match[1]] = [Number(match[2]), Number(match[3]), Number(match[4])];
  }

  const luminance = ([r, g, b]) =>
    [r, g, b]
      .map((value) => {
        const channel = value / 255;
        return channel <= 0.03928 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
      })
      .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);

  const contrast = (foreground, background) => {
    const a = luminance(foreground);
    const b = luminance(background);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  };

  test("the mobile-light media query and scope are exact, with no scoped styles leaking outside it", () => {
    expect(mobileLightIndex).toBeGreaterThan(-1);
    expect(beforeMobileLight).not.toContain(".t-clann-");
    expect(beforeMobileLight).not.toContain("--c-clann-");
    expect(mobileLightCss).toContain("html.light .clann-mobile-light {");
    expect(tokens).toEqual(EXPECTED_TOKENS);
  });

  test("all six font faces are declared outside the media query at same-origin paths", () => {
    const faces = [...beforeMobileLight.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((match) =>
      parseDeclarations(match[1]),
    );
    expect(faces).toHaveLength(6);
    expect(mobileLightCss).not.toContain("@font-face");

    for (const expected of EXPECTED_FONT_FACES) {
      const face = faces.find(
        (candidate) =>
          candidate["font-family"] === `'${expected.family}'` &&
          candidate["font-weight"] === expected.weight &&
          candidate["font-style"] === expected.style,
      );
      expect(face).toBeDefined();
      expect(face.src).toContain(expected.src);
      expect(face.src).toContain("format('truetype')");
      expect(face.src).not.toContain("http");
      expect(face["font-display"]).toBe("swap");

      const filePath = path.join(FONT_DIR, path.basename(expected.src));
      expect(fs.existsSync(filePath)).toBe(true);
      expect(fs.statSync(filePath).size).toBeGreaterThan(0);
      expect([...fs.readFileSync(filePath).subarray(0, 4)]).toEqual([0, 1, 0, 0]);
    }

    for (const license of ["OFL-Alumni-Sans.txt", "OFL-Be-Vietnam.txt"]) {
      expect(fs.readFileSync(path.join(FONT_DIR, license), "utf8")).toContain("SIL OPEN FONT LICENSE");
    }
  });

  test("every t-clann type class is scoped under html.light and the mobile wrapper", () => {
    for (const [className, family, size, lineHeight, weight, style, tracking] of EXPECTED_TYPE) {
      const match = mobileLightCss.match(
        new RegExp(`html\\.light \\.clann-mobile-light \\.${className}\\s*\\{([^}]*)\\}`),
      );
      expect(match).not.toBeNull();
      const block = match[1];
      expect(block).toContain(`font-family: '${family}', 'Satoshi'`);
      expect(block).toContain(`font-size: ${size};`);
      expect(block).toContain(`line-height: ${lineHeight};`);
      expect(block).toContain(`font-weight: ${weight};`);
      expect(block).toContain(`font-style: ${style};`);
      expect(block).toContain(`letter-spacing: ${tracking};`);
      expect(block).toContain("font-synthesis: none;");
      expect(block).toContain("font-synthesis-weight: none;");
      expect(block).toContain("font-synthesis-style: none;");
      if (className === "t-clann-caption-link") {
        expect(block).toContain("text-decoration-line: underline;");
      }
    }
    expect(mobileLightCss).not.toContain(".t-clann-t10");
  });

  test("tailwind exposes only the new clann tokens, exact radii and named spacing keys", () => {
    const tailwindConfig = require(path.join(FRONTEND_ROOT, "tailwind.config.js"));
    const extend = tailwindConfig.theme.extend;

    expect(Object.keys(extend.colors).filter((name) => name.startsWith("clann-")).sort()).toEqual(
      Object.keys(EXPECTED_TOKENS).sort(),
    );
    for (const name of Object.keys(EXPECTED_TOKENS)) {
      expect(extend.colors[name]).toBe(`rgb(var(--c-${name}) / <alpha-value>)`);
    }

    expect(extend.borderRadius).toMatchObject({
      sm: "8px",
      md: "12px",
      lg: "16px",
      "clann-header-pill": "80px",
      "clann-reminder": "18px",
    });
    expect(extend.spacing).toMatchObject({
      "clann-edge": "20px",
      "clann-header-inset": "24px",
      "clann-header-gap": "20px",
      "clann-section-gap": "32px",
      "clann-icon-gap": "16px",
      "clann-icon-inset": "8px",
    });
    expect(extend.colors.canvas).toBe("rgb(var(--c-canvas) / <alpha-value>)");
  });

  test("contrast is recalculated from the scoped RGB channels and failing pairs stay rejected", () => {
    const white = [255, 255, 255];

    expect(contrast(tokens["clann-ink"], tokens["clann-canvas"])).toBeCloseTo(17.51, 1);
    expect(contrast(tokens["clann-ink-secondary"], tokens["clann-canvas"])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(tokens["clann-ink-muted"], tokens["clann-canvas"])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(tokens["clann-link"], tokens["clann-canvas"])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(tokens["clann-link"], tokens["clann-icon-surface"])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(tokens["clann-on-purple"], tokens["clann-purple-action"])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(tokens["clann-on-action"], tokens["clann-action"])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(tokens["clann-ink-secondary"], tokens["clann-subtle"])).toBeGreaterThanOrEqual(3);

    expect(contrast(white, tokens["clann-action"])).toBeLessThan(4.5);
    expect(contrast(tokens["clann-line"], tokens["clann-subtle"])).toBeLessThan(3);
    expect(contrast(tokens["clann-focus"], tokens["clann-action"])).toBeLessThan(3);
  });
});
