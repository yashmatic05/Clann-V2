import { eventDateDay, formatEventDateShort, parseEventDate, todayIST } from "./dates";

const DAY_MS = 24 * 60 * 60 * 1000;
const pad2 = (value) => String(value).padStart(2, "0");

/**
 * Read an unambiguous calendar day without letting a device timezone move it.
 * ISO-like values are normalized before the shared helper's impossible-date
 * checks, so non-padded values cannot inherit local-time parsing. Legacy Excel
 * serials reuse its parser but read UTC fields, since its local fields can move
 * a serial onto the previous day. Ambiguous non-ISO strings fail closed rather
 * than acquiring a device-dependent meaning.
 */
const calendarDay = (value) => {
  const raw = value === null || value === undefined ? "" : String(value).trim();
  if (!raw) return null;

  if (/^\d+$/.test(raw)) {
    const parsed = parseEventDate(raw);
    if (!parsed || Number.isNaN(parsed.getTime())) return null;
    return `${String(parsed.getUTCFullYear()).padStart(4, "0")}-${pad2(parsed.getUTCMonth() + 1)}-${pad2(parsed.getUTCDate())}`;
  }

  const iso = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:$|[T\s])/);
  if (!iso) return null;

  const expected = `${iso[1]}-${pad2(iso[2])}-${pad2(iso[3])}`;
  const day = eventDateDay(expected);
  return day === expected ? day : null;
};

/** An absolute UTC day number is used only for calendar-day differences. */
const dayNumber = (day) => Date.parse(`${day}T00:00:00Z`) / DAY_MS;

/**
 * Select the supplied records for the closing-soon rail without mutating the
 * input. The first supplied record for a nonblank ID wins; records without an
 * ID never enter the rail. Sorting is explicitly stable by input index.
 */
export const selectClosingSoonEvents = (
  events,
  today = todayIST(),
  statusFor = registrationStatus,
) => {
  if (!Array.isArray(events)) return [];

  const todayDay = calendarDay(today);
  if (!todayDay) return [];
  const todayNumber = dayNumber(todayDay);
  if (!Number.isFinite(todayNumber)) return [];

  const seen = new Set();
  const candidates = [];

  events.forEach((event, inputIndex) => {
    if (!event || typeof event !== "object") return;

    const id = typeof event.event_id === "string" ? event.event_id.trim() : "";
    if (!id || seen.has(id)) return;
    seen.add(id);

    const eventDay = calendarDay(event.event_date);
    const deadlineDay = calendarDay(event.registration_deadline);
    if (!eventDay || !deadlineDay) return;
    if (eventDay < todayDay || deadlineDay < todayDay || deadlineDay > eventDay) return;

    const deadlineNumber = dayNumber(deadlineDay);
    const daysFromToday = deadlineNumber - todayNumber;
    if (!Number.isFinite(daysFromToday) || daysFromToday < 0 || daysFromToday > 7) return;

    if (!safeExternalUrl(event.external_link)) return;

    // Keep the rail consistent with the card at a timezone/date boundary. The
    // shared helper is intentionally unchanged; an original record it calls
    // closed must not be shown as an open registration opportunity.
    if (statusFor(event)?.text === "Registration closed") return;

    candidates.push({ event, inputIndex, deadlineDay });
  });

  candidates.sort((a, b) => {
    if (a.deadlineDay !== b.deadlineDay) {
      return a.deadlineDay < b.deadlineDay ? -1 : 1;
    }
    return a.inputIndex - b.inputIndex;
  });

  return candidates.map(({ event }) => event);
};

export const daysBetween = (a, b) => {
  const MS = 24 * 60 * 60 * 1000;
  const aa = new Date(a.getFullYear(), a.getMonth(), a.getDate());
  const bb = new Date(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((aa - bb) / MS);
};

export const formatDeadlineDate = (d) => {
  if (!d) return null;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

export const parseDate = (s) => {
  if (!s) return null;
  const d = parseEventDate(s);
  return d;
};

export const registrationStatus = (event) => {
  const today = new Date();
  const eventDate = parseDate(event.event_date);
  const deadline = parseDate(event.registration_deadline) || eventDate;
  if (!deadline) return { text: "Date TBA", tone: "muted" };
  const diff = daysBetween(deadline, today);
  if (diff < 0) return { text: "Registration closed", tone: "muted" };
  if (diff === 0) return { text: "Registration closes today", tone: "urgent" };
  if (diff === 1) return { text: "1 Day Left", tone: "urgent" };
  if (diff <= 7) return { text: `${diff} Days Left`, tone: "urgent" };
  return { text: `Register before ${formatDeadlineDate(deadline)}`, tone: "normal" };
};

export const ticketDeadlineLabel = (event, today = todayIST()) => {
  const deadlineDay = calendarDay(event.registration_deadline);
  const eventDay = calendarDay(event.event_date);
  const todayDay = calendarDay(today);
  if (!deadlineDay || !todayDay || (eventDay && deadlineDay > eventDay)) return "";

  const days = dayNumber(deadlineDay) - dayNumber(todayDay);
  if (!Number.isFinite(days)) return "";
  if (days < 0) return "Registration closed";
  if (days === 0) return "Registration closes today";
  if (days === 1) return "Registration closes in 1 day";
  if (days <= 7) return `Registration closes in ${days} days`;
  return `Register before ${formatEventDateShort(`${deadlineDay}T12:00:00`)}`;
};

/**
 * Standardized pricing badge label.
 * Free events → "Free". Paid events → the amount with the ₹ symbol always
 * shown (e.g. "₹999"), normalizing any existing ₹/Rs./INR prefix or "/-" suffix.
 */
export const priceLabel = (event) => {
  if (!event || !event.is_paid) return "Free";
  let raw = String(event.price || "").trim();
  if (!raw) return "Paid";
  raw = raw
    .replace(/^(₹|Rs\.?|INR)\s*/i, "")
    .replace(/\/-\s*$/, "")
    .trim();
  return raw ? `₹${raw}` : "Paid";
};

/**
 * Standardized pricing badge colors (R2 design tokens, no raw hex or palette
 * names). Free → green "ok" tag. Paid → orange "cta" tag.
 *
 * These stay semantic tokens so the badge follows the active theme; the same
 * two classes are returned in light and dark mode.
 */
export const priceBadgeClass = (event) => {
  return event && event.is_paid
    ? "bg-cta/15 text-cta-text border border-cta/50"
    : "bg-ok-bg text-ok border border-ok";
};

/** Only ordinary HTTP(S) navigation is permitted, even for legacy records. */
export const safeExternalUrl = (value) => {
  if (typeof value !== "string") return null;
  const url = value.trim();
  if (!/^https?:\/\//i.test(url) || url.length > 4096 || /[\s\x00-\x1f\x7f\\]/.test(url)) return null;
  try {
    const parsed = new URL(url);
    if (!["https:", "http:"].includes(parsed.protocol) || !parsed.hostname || parsed.username || parsed.password) return null;
    return url;
  } catch {
    return null;
  }
};

export const openRegistrationLink = (value) => {
  const url = safeExternalUrl(value);
  if (url) window.open(url, "_blank", "noopener,noreferrer");
};
