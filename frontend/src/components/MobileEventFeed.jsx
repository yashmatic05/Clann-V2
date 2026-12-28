import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTheme } from "next-themes";
import EventCard from "@/components/EventCard";
import CompactEventCard from "@/components/CompactEventCard";
import ClosingSoonRail from "@/components/ClosingSoonRail";
import { useAuth } from "@/context/AuthContext";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import "./WideEventRail.css";
import "./WorkshopEventRail.css";

const CULTURAL_EVENTS_TITLE = "Cultural Events";

const getAccountKey = (user) => {
  if (!user) return null;
  const key = user.user_id ?? user.id ?? user.email ?? user.sub;
  return key === undefined || key === null ? "authenticated" : `account:${String(key)}`;
};

const isCurrentAccount = (accountRef, account) =>
  accountRef.current.key === account.key &&
  accountRef.current.generation === account.generation;

// Section heading: .t-h3 title in the ink token on the left, and the
// "See All →" text link in the cta-text token on the right (R3, R8).
const SectionHeading = ({ title, mobileLightDiscover, mobileLightTicket }) => {
  const navigate = useNavigate();
  const isWorkshop = mobileLightTicket === "workshop";
  const isCulture = mobileLightTicket === "cultural";
  const hasTextLink = mobileLightDiscover || isWorkshop;

  const handleSeeAll = () => {
    const t = title.toLowerCase();
    if (t.includes("upcoming")) {
      navigate("/events?filter=upcoming");
    } else if (t.includes("government")) {
      navigate("/events?filter=government");
    } else if (t.includes("workshop")) {
      navigate("/events?filter=Workshop");
    } else if (t.includes("hackathon")) {
      navigate("/events?filter=Hackathon");
    } else if (t.includes("meetup")) {
      navigate("/events?filter=Meetup");
    } else if (t.includes("art") || t.includes("sketch")) {
      navigate("/events?filter=Art & Sketch");
    } else {
      navigate("/events?category=" + encodeURIComponent(title));
    }
  };

  const legacyViewAllClass =
    "t-caption font-bold text-cta-text cursor-pointer hover:underline";

  if (mobileLightTicket === "government" || isCulture) {
    const viewAll = isCulture
      ? `/events?category=${encodeURIComponent(title)}`
      : "/events?filter=government";
    return (
      <div className="flex items-center justify-between home-wide-header">
        <h2 className={cn("t-h3 text-ink", isCulture ? "t-clann-body" : "t-clann-section-title")}>
          {title}
        </h2>
        <Link
          to={viewAll}
          aria-label={`View all ${title.toLowerCase()}`}
          className={cn(legacyViewAllClass, "home-wide-view-all")}
        >
          <span>See All →</span>
          <img
            className="home-wide-arrow"
            src="/brand/redesign/home-wide-ticket/view-all.svg"
            width="24"
            height="24"
            alt=""
          />
        </Link>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex items-center justify-between",
        hasTextLink && "home-discover-header"
      )}
    >
      <h2
        className={cn(
          "t-h3 text-ink",
          hasTextLink && "t-clann-section-title home-discover-title"
        )}
      >
        {title}
      </h2>
      {hasTextLink ? (
        <>
          {/* The legacy link remains mounted for dark mode. The scoped
              stylesheet exchanges it for the real Discover link only in
              mobile light below 768px. */}
          <span
            onClick={handleSeeAll}
            className={cn(legacyViewAllClass, "home-discover-legacy-view-all")}
          >
            See All →
          </span>
          <Link
            to={isWorkshop ? "/events?filter=Workshop" : "/events?filter=upcoming"}
            className={cn(
              buttonVariants({ variant: "link", size: "sm" }),
              "home-discover-view-all t-clann-caption-link"
            )}
          >
            View all
          </Link>
        </>
      ) : (
        <span onClick={handleSeeAll} className={legacyViewAllClass}>
          See All →
        </span>
      )}
    </div>
  );
};

// Legacy horizontal row: 16px left padding, 12px gap, no visible scrollbar,
// smooth iOS touch scroll. Discover overrides only its opted-in track.
const HorizontalRow = ({
  events,
  savedIds,
  mobileLightDiscover = false,
  mobileLightTicket,
  onSaveChange,
  saveCoordinator,
}) => (
  <div
    className={cn(
      "mt-3 flex gap-3 overflow-x-auto scrollbar-hide [-webkit-overflow-scrolling:touch] px-4 pb-1",
      (mobileLightDiscover || mobileLightTicket === "workshop") && "home-discover-track",
      (mobileLightTicket === "government" || mobileLightTicket === "cultural") && "home-wide-track"
    )}
  >
    {events.map((ev, i) => (
      <CompactEventCard
        key={ev.event_id}
        event={ev}
        index={i}
        initialSaved={savedIds ? savedIds.has(ev.event_id) : false}
        variant={mobileLightTicket === "government" || mobileLightTicket === "cultural" ? "wide" : mobileLightDiscover || mobileLightTicket === "workshop" ? "ticket" : undefined}
        workshopDeadline={mobileLightTicket === "workshop"}
        onSaveChange={onSaveChange}
        saveCoordinator={saveCoordinator}
      />
    ))}
  </div>
);

const HorizontalSection = ({
  title,
  events,
  savedIds,
  mobileLightDiscover = false,
  mobileLightTicket,
  onSaveChange,
  saveCoordinator,
}) => {
  if (events.length === 0) return null;
  const isWorkshop = mobileLightTicket === "workshop";
  const isGovernment = mobileLightTicket === "government";
  const isCulture = mobileLightTicket === "cultural";
  const hasWideTrack = isGovernment || isCulture;
  const hasStandardTrack = mobileLightDiscover || isWorkshop;
  return (
    <section
      className={cn(
        "mt-8 overflow-x-hidden max-w-full",
        hasStandardTrack && "clann-mobile-light home-discover-events",
        hasWideTrack && "clann-mobile-light home-wide-events",
        isGovernment && "home-government-events",
        isCulture && "home-cultural-events",
        isWorkshop && "home-workshop-events"
      )}
    >
      <div
        className={cn(
          "px-4",
          hasStandardTrack && "home-discover-header-inset",
          hasWideTrack && "home-wide-header-inset"
        )}
      >
        <SectionHeading
          title={title}
          mobileLightDiscover={mobileLightDiscover}
          mobileLightTicket={mobileLightTicket}
        />
      </div>
      <div className="overflow-hidden overflow-x-hidden max-w-full">
        <HorizontalRow
          events={events}
          savedIds={savedIds}
          mobileLightDiscover={mobileLightDiscover}
          mobileLightTicket={mobileLightTicket}
          onSaveChange={onSaveChange}
          saveCoordinator={saveCoordinator}
        />
      </div>
    </section>
  );
};

// Vertical stack of full-width EventCards — the exact existing component
const VerticalBlock = ({ events, startIndex, savedIds }) => {
  if (events.length === 0) return null;
  return (
    <div className="px-4 flex flex-col gap-4">
      {events.map((ev, i) => (
        <EventCard
          key={ev.event_id}
          event={ev}
          index={startIndex + i}
          initialSaved={savedIds.has(ev.event_id)}
        />
      ))}
    </div>
  );
};

/**
 * Mobile-only structured homepage feed (screens below md / 768px).
 * Layout: alternating pattern of stacked full-width EventCard pairs and
 * horizontal scroll sections for categorized events.
 *
 * Order: pair → Upcoming → Closing soon (opt-in) → pair → Government → pair →
 * Workshops → pair → Hackathons → pair → Meetups → pair → custom
 * homepage_category sections → remaining events as stacked cards.
 *
 * Deduplication: a single Set tracks every shown event_id across ALL sections.
 * Custom homepage_category events are reserved BEFORE hardcoded sections
 * consume events, so they never appear in both a custom section and a
 * hardcoded section.
 */
const MobileEventFeed = ({
  events,
  govEvents,
  savedIds,
  homepageSections = [],
  mobileLightDiscover = false,
}) => {
  const { user } = useAuth();
  const { forcedTheme, resolvedTheme } = useTheme();
  const [mobile, setMobile] = useState(false);
  const useFigmaRails = mobileLightDiscover && mobile && (forcedTheme || resolvedTheme) === "light";

  useEffect(() => {
    const viewport = window.matchMedia?.("(max-width: 767.98px)");
    if (!viewport) return undefined;
    const update = () => setMobile(viewport.matches);
    update();
    viewport.addEventListener("change", update);
    return () => viewport.removeEventListener("change", update);
  }, []);
  const accountKey = getAccountKey(user);
  const accountRef = useRef({
    key: accountKey,
    generation: 0,
    reset: false,
    savedIdsBeforeChange: savedIds,
  });
  const pendingSavesRef = useRef(new Map());
  const saveIntentsRef = useRef(new Map());
  const savedIdsPropRef = useRef(savedIds);

  // The two opted-in rails can contain the same loaded event. Keep their Save
  // state in this feed instance, rather than changing Home or global auth state.
  // Other feed sections continue to receive the original savedIds prop.
  const [railSavedIds, setRailSavedIds] = useState(() => new Set(savedIds || []));

  // Invalidate requests as soon as the authenticated account changes. The
  // generation check is also repeated when React applies an async state update.
  if (accountRef.current.key !== accountKey) {
    accountRef.current = {
      key: accountKey,
      generation: accountRef.current.generation + 1,
      reset: true,
      savedIdsBeforeChange: savedIdsPropRef.current,
    };
    pendingSavesRef.current.clear();
    saveIntentsRef.current.clear();
  }

  const handleRailSaveChange = useCallback((eventId, isSaved, account, isCurrent) => {
    setRailSavedIds((current) => {
      if (account && !isCurrentAccount(accountRef, account)) return current;
      if (isCurrent && !isCurrent()) return current;
      if (current.has(eventId) === isSaved) return current;
      const next = new Set(current);
      if (isSaved) next.add(eventId);
      else next.delete(eventId);
      return next;
    });
  }, []);

  const toggleRailSave = useCallback((eventId, nextSaved, request, callbacks = {}) => {
    // Both rail copies share this map. A second tap while the first request is
    // pending is a duplicate, not a second POST/DELETE or a second toggle.
    if (pendingSavesRef.current.has(eventId)) {
      return Promise.resolve({ status: "duplicate" });
    }

    const account = {
      key: accountRef.current.key,
      generation: accountRef.current.generation,
    };
    const entry = {
      eventId,
      nextSaved,
      account,
      previousIntent: saveIntentsRef.current.get(eventId),
      ...callbacks,
    };
    saveIntentsRef.current.set(eventId, {
      eventId,
      saved: nextSaved,
      status: "pending",
      account,
      entry,
    });
    pendingSavesRef.current.set(eventId, entry);

    const isCurrent = () =>
      isCurrentAccount(accountRef, account) &&
      (!entry.isCurrent || entry.isCurrent());

    let requestResult;
    try {
      requestResult = request();
    } catch (error) {
      requestResult = Promise.reject(error);
    }

    return Promise.resolve(requestResult)
      .then(
        () => {
          if (!isCurrent() || saveIntentsRef.current.get(eventId)?.entry !== entry) {
            return { status: "stale" };
          }
          // Keep the confirmed intent for this feed/account. A late saved-events
          // snapshot must not roll back a successful Save or Remove.
          saveIntentsRef.current.set(eventId, {
            eventId,
            saved: nextSaved,
            status: "confirmed",
            account,
            entry,
          });
          handleRailSaveChange(eventId, nextSaved, account, entry.isCurrent);
          entry.onSuccess?.();
          return { status: "success" };
        },
        (error) => {
          if (!isCurrent()) return { status: "stale" };
          const currentIntent = saveIntentsRef.current.get(eventId);
          if (currentIntent?.entry === entry) {
            if (entry.previousIntent) {
              saveIntentsRef.current.set(eventId, entry.previousIntent);
            } else {
              saveIntentsRef.current.delete(eventId);
            }
          }
          entry.onError?.(error);
          return { status: "error", error };
        }
      )
      .finally(() => {
        // An old account's request must not clear a newer account's pending entry.
        if (pendingSavesRef.current.get(eventId) === entry) {
          pendingSavesRef.current.delete(eventId);
        }
      });
  }, [handleRailSaveChange]);

  const railSaveCoordinator = useMemo(
    () => ({ toggleSave: toggleRailSave }),
    [toggleRailSave]
  );

  // On an account change, do not reuse the previous account's saved IDs. If
  // Home supplies a new Set in the same render, treat it as the new snapshot;
  // otherwise wait for the next savedIds prop instead of showing stale data.
  useEffect(() => {
    if (!accountRef.current.reset) return;
    const account = {
      key: accountRef.current.key,
      generation: accountRef.current.generation,
    };
    accountRef.current.reset = false;
    const hasNewSnapshot = savedIds !== accountRef.current.savedIdsBeforeChange;
    const next = hasNewSnapshot ? new Set(savedIds || []) : new Set();
    savedIdsPropRef.current = savedIds;
    setRailSavedIds((current) =>
      isCurrentAccount(accountRef, account) ? next : current
    );
  }, [accountKey, savedIds]);

  useEffect(() => {
    if (accountRef.current.reset || savedIds === savedIdsPropRef.current) return;
    const account = {
      key: accountRef.current.key,
      generation: accountRef.current.generation,
    };
    savedIdsPropRef.current = savedIds;
    const incoming = new Set(savedIds || []);

    setRailSavedIds((current) => {
      if (!isCurrentAccount(accountRef, account)) return current;
      const merged = new Set(incoming);
      for (const [eventId, intent] of saveIntentsRef.current) {
        if (
          intent.account.key !== account.key ||
          intent.account.generation !== account.generation
        ) {
          saveIntentsRef.current.delete(eventId);
          continue;
        }
        if (intent.status === "pending") {
          // Do not let a response received during a mutation change its card.
          if (current.has(eventId)) merged.add(eventId);
          else merged.delete(eventId);
        } else if (incoming.has(eventId) !== intent.saved) {
          // Confirmed local mutations win over late saved-events responses.
          if (intent.saved) merged.add(eventId);
          else merged.delete(eventId);
        }
      }
      return merged;
    });
  }, [accountKey, savedIds]);

  const feed = useMemo(() => {
    const shown = new Set();

    // Pre-exclusion: reserve custom homepage_category events before hardcoded
    // sections so they are completely excluded from all hardcoded sections
    // and stacked pairs.
    for (const sec of homepageSections || []) {
      for (const ev of sec.events) {
        shown.add(ev.event_id);
      }
    }

    // Take up to n events from arr that haven't been shown yet (marks them shown)
    const take = (arr, n) => {
      const out = [];
      for (const ev of arr) {
        if (out.length >= n) break;
        if (shown.has(ev.event_id)) continue;
        shown.add(ev.event_id);
        out.push(ev);
      }
      return out;
    };

    const notShown = (arr) => arr.filter((ev) => !shown.has(ev.event_id));

    // 1. 2 stacked full width EventCards
    const pair1 = take(events, 2);

    // 2. Upcoming Events horizontal scroll section
    const upcoming = take(events, 10);

    // 3. 2 stacked full width EventCards
    const pair2 = take(events, 2);

    // 4. Government Events horizontal scroll section
    const govList = take(notShown(govEvents), govEvents.length);

    // 5. 2 stacked full width EventCards
    const pair3 = take(events, 2);

    // 6. Workshops horizontal scroll section
    const workshops = take(notShown(events.filter((ev) => ev.category === "Workshop")), events.length);

    // 7. 2 stacked full width EventCards
    const pair4 = take(events, 2);

    // 8. Hackathons horizontal scroll section
    const hackathons = take(notShown(events.filter((ev) => ev.category === "Workshop" || ev.category === "Hackathon" || ev.category === "Hackathons & Competitions")), events.length);

    // 9. 2 stacked full width EventCards
    const pair5 = take(events, 2);

    // 10. Meetups horizontal scroll section
    const meetups = take(notShown(events.filter((ev) => ev.category === "Meetup")), events.length);

    // 11. 2 stacked full width EventCards
    const pair6 = take(events, 2);

    // 12. Custom homepage_category sections (at least 1 event)
    const customSections = (homepageSections || []).filter((sec) => sec.events && sec.events.length >= 1);

    // 13. Remaining events as stacked cards
    const remaining = notShown(events);

    return {
      pair1,
      upcoming,
      pair2,
      govList,
      pair3,
      workshops,
      pair4,
      hackathons,
      pair5,
      meetups,
      pair6,
      customSections,
      remaining,
    };
  }, [events, govEvents, homepageSections]);

  if (useFigmaRails) {
    const cultural = homepageSections.find(({ title }) => title === CULTURAL_EVENTS_TITLE)?.events ?? [];
    const culturalIds = new Set(cultural.map(({ event_id }) => event_id));
    const discover = events.filter(({ event_id }) => !culturalIds.has(event_id)).slice(0, 10);
    const workshops = events.filter(({ category }) => category === "Workshop");
    return (
      <div className="md:hidden overflow-x-hidden max-w-full home-figma-event-rails" data-testid="mobile-event-feed">
        <HorizontalSection title="Discover near you" events={discover} savedIds={railSavedIds} mobileLightDiscover onSaveChange={handleRailSaveChange} saveCoordinator={railSaveCoordinator} />
        <ClosingSoonRail events={events} savedIds={railSavedIds} onSaveChange={handleRailSaveChange} saveCoordinator={railSaveCoordinator} showViewAll />
        <HorizontalSection title="By Govt. of India" events={govEvents} savedIds={railSavedIds} mobileLightTicket="government" onSaveChange={handleRailSaveChange} saveCoordinator={railSaveCoordinator} />
        <HorizontalSection title="Workshops" events={workshops} savedIds={railSavedIds} mobileLightTicket="workshop" onSaveChange={handleRailSaveChange} saveCoordinator={railSaveCoordinator} />
        <HorizontalSection title={CULTURAL_EVENTS_TITLE} events={cultural} savedIds={railSavedIds} mobileLightTicket="cultural" onSaveChange={handleRailSaveChange} saveCoordinator={railSaveCoordinator} />
      </div>
    );
  }

  return (
    <div className="md:hidden overflow-x-hidden max-w-full" data-testid="mobile-event-feed">
      {/* 2 stacked full width EventCards */}
      {feed.pair1.length > 0 && (
        <div className="mt-6">
          <VerticalBlock events={feed.pair1} startIndex={1000} savedIds={savedIds} />
        </div>
      )}

      {/* Upcoming Events horizontal scroll section */}
      {feed.upcoming.length > 0 && (
        <HorizontalSection
          title="Upcoming Events"
          events={feed.upcoming}
          savedIds={mobileLightDiscover ? railSavedIds : savedIds}
          mobileLightDiscover={mobileLightDiscover}
          onSaveChange={mobileLightDiscover ? handleRailSaveChange : undefined}
          saveCoordinator={mobileLightDiscover ? railSaveCoordinator : undefined}
        />
      )}

      {/* P2d Step 1: use the same loaded feed events, immediately after Discover.
          The opt-in branch keeps the rail absent for every other caller. */}
      {mobileLightDiscover && (
        <ClosingSoonRail
          events={events}
          savedIds={railSavedIds}
          onSaveChange={handleRailSaveChange}
          saveCoordinator={railSaveCoordinator}
          showViewAll
        />
      )}

      {/* 2 stacked full width EventCards */}
      {feed.pair2.length > 0 && (
        <div className="mt-8">
          <VerticalBlock events={feed.pair2} startIndex={1010} savedIds={savedIds} />
        </div>
      )}

      {/* Government Events horizontal scroll section */}
      {feed.govList.length > 0 && (
        <HorizontalSection
          title="Government Events"
          events={feed.govList}
          savedIds={savedIds}
          mobileLightTicket={mobileLightDiscover ? "government" : undefined}
        />
      )}

      {/* 2 stacked full width EventCards */}
      {feed.pair3.length > 0 && (
        <div className="mt-8">
          <VerticalBlock events={feed.pair3} startIndex={1020} savedIds={savedIds} />
        </div>
      )}

      {/* Workshops horizontal scroll section */}
      {feed.workshops.length > 0 && (
        <HorizontalSection
          title="Workshops"
          events={feed.workshops}
          savedIds={savedIds}
          mobileLightTicket={mobileLightDiscover ? "workshop" : undefined}
        />
      )}

      {/* 2 stacked full width EventCards */}
      {feed.pair4.length > 0 && (
        <div className="mt-8">
          <VerticalBlock events={feed.pair4} startIndex={1030} savedIds={savedIds} />
        </div>
      )}

      {/* Hackathons horizontal scroll section */}
      {feed.hackathons.length > 0 && (
        <HorizontalSection title="Hackathons & Competitions" events={feed.hackathons} savedIds={savedIds} />
      )}

      {/* 2 stacked full width EventCards */}
      {feed.pair5.length > 0 && (
        <div className="mt-8">
          <VerticalBlock events={feed.pair5} startIndex={1040} savedIds={savedIds} />
        </div>
      )}

      {/* Meetups horizontal scroll section */}
      {feed.meetups.length > 0 && (
        <HorizontalSection title="Meetups" events={feed.meetups} savedIds={savedIds} />
      )}

      {/* 2 stacked full width EventCards */}
      {feed.pair6.length > 0 && (
        <div className="mt-8">
          <VerticalBlock events={feed.pair6} startIndex={1050} savedIds={savedIds} />
        </div>
      )}

      {/* Custom homepage_category sections */}
      {feed.customSections.map((sec) => (
        <HorizontalSection
          key={sec.title}
          title={sec.title}
          events={sec.events}
          savedIds={savedIds}
          mobileLightTicket={mobileLightDiscover && sec.title === CULTURAL_EVENTS_TITLE ? "cultural" : undefined}
        />
      ))}

      {/* Remaining events as stacked cards */}
      {feed.remaining.length > 0 && (
        <div className="mt-8">
          <VerticalBlock events={feed.remaining} startIndex={1060} savedIds={savedIds} />
        </div>
      )}
    </div>
  );
};

export default MobileEventFeed;
