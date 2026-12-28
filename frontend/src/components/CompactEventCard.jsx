import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MapPin, Calendar, ChevronRight, Share2, Bookmark, Rocket } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { registrationStatus, ticketDeadlineLabel, priceLabel, priceBadgeClass, openRegistrationLink } from "@/lib/event-utils";
import { formatEventDateShort } from "@/lib/dates";
import EventImage from "@/components/EventImage";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import "./DiscoverEventRail.css";
import "./WideEventRail.css";
import "./WorkshopEventRail.css";
import "./MobileEventCard.css";

const getAccountKey = (user) => {
  if (!user) return null;
  const key = user.user_id ?? user.id ?? user.email ?? user.sub;
  return key === undefined || key === null ? "authenticated" : `account:${String(key)}`;
};

/**
 * Category chips match EventCard (R2). Both are uniform, token-based chips:
 * the old six-hue palette per category is gone because components may not
 * carry hex codes or palette names, and 60-30-10 permits exactly one accent
 * per card. The category is stated as text inside the chip either way.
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

// Compact chip: R8 badges are h-6. px-1 (not px-2) is deliberate — three chips
// have to fit inside a 200px card at the 12px caption size, and 4px padding is
// still on the 4px grid.
const chipClass =
  "inline-flex h-6 shrink-0 items-center rounded-md border px-1 t-caption font-semibold whitespace-nowrap";

/**
 * Compact event card for horizontal scroll rows on the mobile homepage feed.
 * The legacy card stays fixed at 200 x 280px with a 100px image. The optional
 * mobileLightDiscover variant is restyled only by DiscoverEventRail.css;
 * Register behavior is identical to EventCard in both presentations.
 *
 * Vertical budget at the R3 type scale (content box = 280 - 100 image - 16
 * padding = 164px, minus 5 x 4px gaps = 144px):
 *   chips 24 + title 32 + location 16 + date 16 + status 16 + button 36 = 140px
 * so p-2 (not p-3) is what keeps the fixed height from clipping.
 */
const CompactEventCard = ({
  event,
  index = 0,
  initialSaved = false,
  mobileLightDiscover = false,
  variant = mobileLightDiscover ? "ticket" : undefined,
  workshopDeadline: showWorkshopDeadline = false,
  onToggleSave,
  className,
  onSaveChange,
  saveCoordinator,
}) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [saved, setSaved] = useState(initialSaved);
  const accountKey = getAccountKey(user);
  const accountKeyRef = useRef(accountKey);
  const userVersionRef = useRef(0);

  if (accountKeyRef.current !== accountKey) {
    accountKeyRef.current = accountKey;
    userVersionRef.current += 1;
  }
  const isWorkshop = variant === "ticket" && showWorkshopDeadline;
  const hasWideTicket = variant === "wide";
  const hasStandardTicket = variant === "ticket";
  const isList = variant === "list";
  const hasMobileLayout = hasStandardTicket || hasWideTicket || isList;
  const mobileScope = cn(
    hasMobileLayout && "clann-mobile-light",
    hasStandardTicket && "home-discover-card",
    hasWideTicket && "home-wide-card",
    hasStandardTicket && "home-workshop-card",
    isList && "clann-list-card"
  );
  const layoutHook = (name) => (hasMobileLayout ? ` ${name}` : "");

  useEffect(() => {
    setSaved(initialSaved);
  }, [initialSaved, accountKey]);

  // Same share behavior as EventDetail/EventCard: native share sheet
  // (Web Share API) when available, otherwise copy the branded message —
  // not the raw URL — to the clipboard. Only the scoped Discover artwork and
  // layout differ; this handler is shared unchanged.
  const copyLink = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/event/${event.event_id}`;
    const shareText = "🎯 Found this event on Clann!\n\nCheck it out 👇";
    if (navigator.share) {
      try {
        await navigator.share({ title: event.title || "Clann event", text: shareText, url });
        return;
      } catch (err) {
        // User dismissed the share sheet — nothing to do.
        if (err && err.name === "AbortError") return;
        // Any other failure — fall back to clipboard below.
      }
    }
    try {
      await navigator.clipboard.writeText(`🎯 Found this event on Clann!\n\n${event.title || ""}\n\nCheck it out 👇\n${url}`);
      toast.success("Share message copied!");
    } catch {
      toast.error("Failed to copy");
    }
  };

  const toggleSave = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast.error("Please login to save events");
      navigate("/auth");
      return;
    }

    const nextSaved = !saved;
    const userVersion = userVersionRef.current;
    const isCurrentUser = () => userVersionRef.current === userVersion;
    const onSuccess = () => {
      if (!isCurrentUser()) return;
      setSaved(nextSaved);
      toast.success(nextSaved ? "Saved!" : "Removed from saved");
    };
    const onError = () => {
      if (!isCurrentUser()) return;
      console.error("[compact-card] save toggle failed");
      toast.error("Something went wrong");
    };

    if (saveCoordinator) {
      try {
        await saveCoordinator.toggleSave(
          event.event_id,
          nextSaved,
          () => nextSaved
            ? api.post(`/events/${event.event_id}/save`)
            : api.delete(`/events/${event.event_id}/save`),
          { isCurrent: isCurrentUser, onSuccess, onError }
        );
      } catch (err) {
        onError();
      }
      return;
    }

    try {
      if (nextSaved) {
        await api.post(`/events/${event.event_id}/save`);
      } else {
        await api.delete(`/events/${event.event_id}/save`);
      }
    } catch (err) {
      onError();
      return;
    }

    // Keep standalone cards on their existing local mutation and feedback.
    if (!isCurrentUser()) return;
    setSaved(nextSaved);
    toast.success(nextSaved ? "Saved!" : "Removed from saved");
    onSaveChange?.(event.event_id, nextSaved);
  };

  const hasRegLink = !!(event.external_link && event.external_link.trim());

  const handleRegister = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast.error("Sign up to register for events");
      navigate("/auth");
      return;
    }
    if (!hasRegLink) return;
    try {
      await api.post(`/events/${event.event_id}/register`);
    } catch (err) {
      console.error("[compact-card] register track failed");
    }
    openRegistrationLink(event.external_link);
  };

  const status = registrationStatus(event);
  const workshopDeadline = isWorkshop ? ticketDeadlineLabel(event) : "";
  const showsSummary = hasStandardTicket && typeof event.short_description === "string" && Boolean(event.short_description.trim());
  const displayDate = formatEventDateShort(event.event_date);

  return (
    <article
      data-testid={`${isList ? "event-card" : "compact-card"}-${index}`}
      data-card-variant={variant}
      className={cn("relative group w-[200px] h-[280px] shrink-0 flex flex-col bg-surface rounded-lg overflow-hidden border border-line hover:border-line-input transition-colors duration-fast ease-standard", mobileScope, className)}
    >
      {/* Image — fixed 100px height in the legacy card; the scoped Discover
          stylesheet changes only this opted-in instance to a 172px poster. */}
      <div
        className={`relative h-[100px] shrink-0 overflow-hidden bg-raised${layoutHook("home-discover-poster")}`}
      >
        <EventImage event={event} size="sm" className="h-full w-full" />
        {/* R1: solid surface/ink chips instead of a translucent black overlay, so
            they stay legible over any photograph in both themes. */}
        <div
          className={`absolute top-2 right-2 z-10 flex items-center gap-2${layoutHook("home-discover-actions")}`}
        >
          {!isList && <button
            type="button"
            onClick={copyLink}
            aria-label="Copy link"
            title="Copy link"
            className={`flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface text-ink transition-colors duration-fast ease-standard hover:bg-raised${layoutHook("home-discover-share")}`}
          >
            {hasStandardTicket && (
              <img
                src="/brand/redesign/home-discover/discover-share.svg"
                alt=""
                aria-hidden="true"
                className="home-discover-share-icon"
              />
            )}
            <Share2 size={16} strokeWidth={1.75} />
          </button>}
          <button
            type="button"
            onClick={onToggleSave || toggleSave}
            data-testid={isList ? `save-btn-${index}` : undefined}
            aria-label={saved ? "Remove from saved" : "Save event"}
            aria-pressed={saved}
            title={saved ? "Remove from saved" : "Save event"}
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-full border transition-colors duration-fast ease-standard",
              saved
                ? "border-selected bg-selected text-on-selected"
                : "border-line bg-surface text-ink hover:bg-raised",
              hasMobileLayout && "home-discover-save"
            )}
          >
            {(hasStandardTicket || isList) && (
              <img
                src="/brand/redesign/home-discover/discover-bookmark.svg"
                alt=""
                aria-hidden="true"
                className="home-discover-save-icon"
              />
            )}
            <Bookmark
              size={16}
              strokeWidth={1.75}
              fill={saved ? "currentColor" : "none"}
            />
          </button>
        </div>
      </div>

      {/* Legacy content keeps its fixed-height clamps; Discover overrides the
          geometry only inside its mobile-light scope. */}
      <div
        className={`flex-1 min-h-0 p-2 flex flex-col gap-1${layoutHook("home-discover-content")}`}
      >
        {/* LEFT GROUP: Category + Mode | RIGHT GROUP: Free/Paid */}
        {!isList && <div
          className={`flex items-center justify-between gap-2${layoutHook("home-discover-tags")}`}
        >
          <div
            className={`flex items-center gap-2 min-w-0 overflow-hidden${layoutHook("home-discover-chip-group")}`}
          >
            <span
              className={`${chipClass} ${categoryColor(event.category)}${layoutHook("home-discover-category t-clann-caption")}`}
            >
              {event.category}
            </span>
            <span
              className={`${chipClass} bg-raised text-ink-2 border-line${layoutHook("home-discover-mode t-clann-caption")}`}
            >
              {event.mode}
            </span>
          </div>
          <span
            className={`${chipClass} ${priceBadgeClass(event)}${layoutHook("home-discover-price t-clann-meta")}`}
          >
            {priceLabel(event)}
          </span>
        </div>}

        {/* Title — max 2 lines */}
        <h3
          className={`t-caption font-bold text-ink line-clamp-2${layoutHook("home-discover-title t-clann-body")}`}
        >
          <Link
            to={`/event/${event.event_id}`}
            className={`after:absolute after:inset-0${layoutHook("home-discover-title-link")}`}
          >
            {event.title}
          </Link>
        </h3>

        {/* Discover uses the existing plain-text summary as React text. It is
            hidden outside the mobile-light scope, including dark mode. */}
        {showsSummary ? (
          <p className="home-discover-description t-clann-copy-small text-ink-muted">
            {event.short_description}
          </p>
        ) : null}
        {hasMobileLayout && (
          <div className="home-discover-divider" aria-hidden="true">
            {(hasStandardTicket || hasWideTicket) && (
              <img
                src={hasWideTicket ? "/brand/redesign/home-wide-ticket/ticket-divider.svg" : "/brand/redesign/home-workshops/ticket-divider.svg"}
                alt=""
              />
            )}
          </div>
        )}

        {/* Location — 1 line, truncated */}
        {!isList && <p
          className={`flex items-center gap-1 t-caption text-ink-2 truncate${layoutHook("home-discover-location t-clann-meta")}`}
        >
          <MapPin size={16} strokeWidth={1.75} className="text-ink-muted shrink-0" />
          <span className="truncate">
            {event.city}
            {event.location ? ` | ${event.location.split(",")[0]}` : ""}
          </span>
        </p>}

        {/* Date — 1 line, truncated */}
        <p
          className={`flex items-center gap-1 t-caption text-ink-2 truncate${layoutHook("home-discover-date t-clann-meta")}`}
        >
          <Calendar size={16} strokeWidth={1.75} className="text-ink-muted shrink-0" />
          <span className="truncate">{displayDate}</span>
        </p>

        {/* Registration status — 1 line, truncated with rocket animation for urgent.
            R2/R4: urgency uses the danger token so the Register button stays the
            card's only orange element. R7: lucide Rocket replaces the emoji. */}
        {!isList && <p
          className={cn(
            "t-caption font-semibold truncate",
            status.tone === "urgent" ? "text-danger" :
              status.tone === "muted" ? "text-ink-muted" :
                "text-ink-2",
              hasMobileLayout && "home-discover-status",
              isWorkshop ? "t-clann-caption" : layoutHook("t-clann-meta"),
              isWorkshop && !workshopDeadline && "home-workshop-no-deadline"
          )}
        >
          {hasStandardTicket && (
            <img
              src="/brand/redesign/home-discover/discover-clock.svg"
              alt=""
              aria-hidden="true"
              className="home-discover-clock"
            />
          )}
          {status.tone === "urgent" ? (
            <span className="rocket-bounce inline-flex items-center gap-1"><Rocket size={16} strokeWidth={1.75} /></span>
          ) : null}
          {isWorkshop ? (
            <>
              <span className="home-workshop-legacy-status">{status.text}</span>
              <span className="home-workshop-deadline">{workshopDeadline}</span>
            </>
          ) : status.text}
        </p>}

        {/* Register button — full width, pinned to bottom.
            R4: the single primary action on this card. */}
        {!isList && <button
          type="button"
          onClick={handleRegister}
          disabled={!hasRegLink}
          title={hasRegLink ? "" : "Registration link coming soon"}
          className={cn(
            buttonVariants({ variant: "primary", size: "sm" }),
            "relative z-10 mt-auto w-full",
            // Keep the native title tooltip reachable while disabled, which the
            // shared disabled:pointer-events-none would otherwise block.
            "disabled:pointer-events-auto disabled:cursor-not-allowed",
            hasMobileLayout && "home-discover-register"
          )}
        >
          Register <ChevronRight size={16} strokeWidth={1.75} />
        </button>}
      </div>
    </article>
  );
};

export default CompactEventCard;
