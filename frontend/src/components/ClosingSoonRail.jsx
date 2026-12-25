import React from "react";
import { Link } from "react-router-dom";
import CompactEventCard from "@/components/CompactEventCard";
import {
  registrationStatus,
  selectClosingSoonEvents as selectClosingSoonEventsShared,
} from "@/lib/event-utils";
import "./DiscoverEventRail.css";

// Keep the original named export for existing callers while sharing the
// selector with the Events page. Passing the rail's status boundary preserves
// its established timezone/status behavior in fixture and production use.
export const selectClosingSoonEvents = (events, today) =>
  selectClosingSoonEventsShared(events, today, registrationStatus);

/**
 * P2c Step 1 / P2d: a fixture-ready closing-soon rail mounted only by
 * MobileEventFeed's mobileLightDiscover branch. View all is opt-in and hidden
 * by default for standalone callers; the Home feed enables the link to the
 * Events page's closing-soon filter. There is no fetch, prototype flag or
 * empty-state UI.
 *
 * The existing Discover hooks supply the P2b geometry and the existing card
 * supplies EventImage, the approved artwork and all card behavior. The new
 * section/track IDs are distinct from the Discover rail, while card indexes
 * start at 2000 so they cannot collide with the existing feed indexes.
 */
const ClosingSoonRail = ({
  events = [],
  savedIds = new Set(),
  onSaveChange,
  saveCoordinator,
  showViewAll = false,
}) => {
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
          {showViewAll && (
            <Link
              to="/events?filter=closing-soon"
              className="home-discover-view-all t-clann-caption-link"
            >
              View all
            </Link>
          )}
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
              onSaveChange={onSaveChange}
              saveCoordinator={saveCoordinator}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default ClosingSoonRail;
