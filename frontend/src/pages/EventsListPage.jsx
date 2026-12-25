import React, { useEffect, useRef, useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import Navbar from "@/components/Navbar";
import BottomTabBar from "@/components/BottomTabBar";
import { MapPin, Calendar, ChevronLeft } from "lucide-react";
import {
  registrationStatus,
  openRegistrationLink,
  selectClosingSoonEvents,
} from "@/lib/event-utils";
import { formatEventDateShort } from "@/lib/dates";
import EventImage from "@/components/EventImage";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Category chips are uniform (R2) — same decision as EventCard and
 * CompactEventCard: no hex codes, no palette names, one accent per card.
 */
const categoryColor = (cat) => {
  const c = (cat || "").toLowerCase();
  if (c.includes("workshop")) return "bg-chip text-ink border-line";
  if (c.includes("hackathon")) return "bg-chip text-ink border-line";
  if (c.includes("meetup")) return "bg-chip text-ink border-line";
  if (c.includes("conference")) return "bg-chip text-ink border-line";
  if (c.includes("walk")) return "bg-chip text-ink border-line";
  if (c.includes("art")) return "bg-chip text-ink border-line";
  return "bg-chip text-ink border-line";
};

const chipClass =
  "inline-flex h-6 shrink-0 items-center rounded-md border px-1 t-caption font-semibold whitespace-nowrap";

const RelatedEventCard = ({ event }) => {
  const status = registrationStatus(event);

  return (
    <article
      className="relative w-full h-[300px] bg-surface border border-line hover:border-line-input rounded-lg overflow-hidden cursor-pointer flex flex-col transition-colors duration-fast ease-standard"
    >
      <EventImage event={event} size="sm" className="w-full h-[100px]" />
      <div className="p-2 flex flex-col gap-1 overflow-hidden flex-1">
        {/* Row 1 */}
        <div className="flex">
          <span className={`${chipClass} ${categoryColor(event.category)}`}>
            {event.category}
          </span>
        </div>

        {/* Row 2 */}
        <h4 className="t-caption font-bold text-ink line-clamp-2">
          <Link to={`/event/${event.event_id}`} className="after:absolute after:inset-0">{event.title}</Link>
        </h4>

        {/* Row 3 */}
        <p className="flex items-center gap-1 t-caption text-ink-2 truncate">
          <MapPin size={16} strokeWidth={1.75} className="shrink-0 text-ink-muted" />
          <span className="truncate">
            {event.city}{event.location ? ` | ${event.location.split(",")[0]}` : ""}
          </span>
        </p>

        {/* Row 4 */}
        <p className="flex items-center gap-1 t-caption text-ink-2 truncate">
          <Calendar size={16} strokeWidth={1.75} className="shrink-0 text-ink-muted" />
          <span>{formatEventDateShort(event.event_date)}</span>
        </p>

        {/* Row 5 */}
        <p className={cn("t-caption font-semibold truncate", status.tone === "urgent" ? "text-danger" : "text-ink-muted")}>
          {status.text}
        </p>

        {/* Row 6 */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (event.external_link) {
              openRegistrationLink(event.external_link);
            }
          }}
          className={cn(buttonVariants({ variant: "primary", size: "sm" }), "relative z-10 mt-auto w-full")}
        >
          Register
        </button>
      </div>
    </article>
  );
};

const EventsListPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const filter = searchParams.get("filter");
  const categoryParam = searchParams.get("category");

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const latestRequest = useRef(0);

  useEffect(() => {
    const request = ++latestRequest.current;
    let cancelled = false;

    const isCurrentRequest = () =>
      !cancelled && request === latestRequest.current;

    (async () => {
      setLoading(true);
      try {
        const params = {};
        if (categoryParam) {
          // Keep the existing category request and its client-side refinement.
          params.homepage_category = categoryParam;
        } else if (filter) {
          if (filter === "upcoming") {
            // fetch GET /api/events sorted by event_date ascending
          } else if (filter === "government") {
            params.is_government = true;
          } else if (filter !== "closing-soon") {
            params.category = filter;
          }
          // closing-soon deliberately reuses the full public /events response:
          // do not forward Home's mode/category state, and do not exclude
          // government events before applying the shared seven-day selector.
        }
        const { data } = await api.get("/events", { params });
        if (!isCurrentRequest()) return;

        const received = Array.isArray(data) ? data : [];
        if (categoryParam) {
          setEvents(
            received.filter(
              (event) =>
                (event.homepage_category || "").trim() === categoryParam.trim(),
            ),
          );
        } else if (filter === "closing-soon") {
          setEvents(
            selectClosingSoonEvents(received, undefined, registrationStatus),
          );
        } else {
          setEvents(received);
        }
      } catch (err) {
        if (!isCurrentRequest()) return;
        console.error("[EventsListPage] fetch failed");
        setEvents([]);
      } finally {
        if (isCurrentRequest()) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [filter, categoryParam]);

  const getPageTitle = () => {
    if (categoryParam) return categoryParam;
    if (!filter) return "Events";
    if (filter === "upcoming") return "Upcoming Events";
    if (filter === "government") return "Government Events";
    if (filter === "closing-soon") return "Registration closing soon";
    if (filter.toLowerCase() === "workshop") return "Workshops";
    if (filter.toLowerCase() === "hackathon") return "Hackathons";
    if (filter.toLowerCase() === "meetup") return "Meetups";
    if (filter.toLowerCase() === "art & sketch") return "Art & Sketch";
    if (filter.toLowerCase() === "conference") return "Conferences";
    if (filter.toLowerCase() === "walks" || filter.toLowerCase() === "walk") return "Walks";
    return filter;
  };

  return (
    <div className="min-h-screen bg-canvas pb-16">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 pt-6">
        {/* Back button */}
        <button
          onClick={() => navigate("/")}
          className="inline-flex items-center gap-1 t-body text-ink-2 hover:text-ink mb-6 transition-colors duration-fast ease-standard"
        >
          <ChevronLeft size={16} strokeWidth={1.75} /> Back
        </button>

        {/* Title */}
        <h1 className="t-h1 text-ink mb-6">
          {getPageTitle()}
        </h1>

        {/* Grid or Skeletons or Empty state */}
        {loading ? (
          <div className="grid grid-cols-2 gap-3">
            {[...Array(6)].map((_, i) => (
              <div
                key={`skeleton-${i}`}
                className="h-[300px] bg-raised rounded-lg animate-pulse"
              />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="py-16 text-center text-ink-muted">
            <p className="t-h3 text-ink mb-2">No events found</p>
            <button
              onClick={() => navigate("/")}
              className={cn(buttonVariants({ variant: "primary", size: "sm" }), "mt-4")}
            >
              Browse Events
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {events.map((ev) => (
              <RelatedEventCard key={ev.event_id} event={ev} />
            ))}
          </div>
        )}
      </div>
      <BottomTabBar />
    </div>
  );
};

export default EventsListPage;
