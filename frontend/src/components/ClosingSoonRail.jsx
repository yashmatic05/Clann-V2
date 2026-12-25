import React from "react";
import CompactEventCard from "@/components/CompactEventCard";
import { eventDateDay, parseEventDate, todayIST } from "@/lib/dates";
import { registrationStatus, safeExternalUrl } from "@/lib/event-utils";
import "./DiscoverEventRail.css";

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
export const selectClosingSoonEvents = (events, today = todayIST()) => {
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
    if (registrationStatus(event)?.text === "Registration closed") return;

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

/**
 * P2c Step 1: an unmounted, fixture-ready closing-soon rail. It deliberately
 * has no Home caller, route, fetch, prototype flag or empty-state UI.
 *
 * The existing Discover hooks supply the P2b geometry and the existing card
 * supplies EventImage, the approved artwork and all card behavior. The new
 * section/track IDs are distinct from the Discover rail, while card indexes
 * start at 2000 so they cannot collide with the existing feed indexes.
 */
const ClosingSoonRail = ({ events = [], savedIds = new Set() }) => {
  const selected = selectClosingSoonEvents(events);
  if (selected.length === 0) return null;

  return (
    <section
      id="home-closing-soon"
      data-testid="home-closing-soon"
      aria-labelledby="home-closing-soon-heading"
      className="clann-mobile-light home-discover-events home-closing-soon mt-8 overflow-x-hidden max-w-full"
    >
      <div className="px-4 home-discover-header-inset">
        <div className="flex items-center justify-between home-discover-header">
          <h2
            id="home-closing-soon-heading"
            className="t-h3 t-clann-section-title home-discover-title"
          >
            Registration closing soon
          </h2>
        </div>
      </div>
      <div className="overflow-hidden overflow-x-hidden max-w-full">
        <div
          id="home-closing-soon-track"
          data-testid="home-closing-soon-track"
          className="home-discover-track home-closing-soon-track mt-3 flex gap-3 overflow-x-auto scrollbar-hide [-webkit-overflow-scrolling:touch] px-4 pb-1"
        >
          {selected.map((event, index) => (
            <CompactEventCard
              key={String(event.event_id).trim()}
              event={event}
              index={2000 + index}
              initialSaved={savedIds ? savedIds.has(event.event_id) : false}
              mobileLightDiscover
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default ClosingSoonRail;
