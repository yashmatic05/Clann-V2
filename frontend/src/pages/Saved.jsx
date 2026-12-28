import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import Navbar from "@/components/Navbar";
import BottomTabBar from "@/components/BottomTabBar";
import EventCard from "@/components/EventCard";
import WhatsAppReminderBar from "@/components/WhatsAppReminderBar";
import Footer from "@/components/Footer";
import HomeOrganizerEntry from "@/components/HomeOrganizerEntry";
import MobileBrowseEventsLink from "@/components/MobileBrowseEventsLink";
import { MOBILE_HOME_HEADER_ASSETS } from "@/components/MobileHomeHeader";
import calendarArt from "@/assets/shared-controls/calendar.svg";
import searchArt from "@/assets/shared-controls/search-field.svg";
import filterArt from "@/assets/shared-controls/sliders.svg";
import { Bookmark } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTheme } from "next-themes";
import "./Saved.css";

const groupOrder = ["Workshops", "Cultural Events", "Hackathons"];

function savedGroup(event) {
  if (event.homepage_category === "Cultural Events") return "Cultural Events";
  if (event.category === "Workshop") return "Workshops";
  if (event.category === "Hackathon") return "Hackathons";
  return event.category || "Other events";
}

const Saved = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [events, setEvents] = useState([]);
  const [ready, setReady] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const { forcedTheme, resolvedTheme } = useTheme();
  const [mobile, setMobile] = useState(false);
  const mobileLight = mobile && (forcedTheme || resolvedTheme) === "light";

  useEffect(() => {
    const viewport = window.matchMedia("(max-width: 767.98px)");
    const update = () => setMobile(viewport.matches);
    update();
    viewport.addEventListener("change", update);
    return () => viewport.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (loading) return;
    if (!user) { navigate("/auth"); return; }
    (async () => {
      try {
        const { data } = await api.get("/saved");
        setEvents(data);
        setLoadFailed(false);
      } catch (err) {
        setLoadFailed(true);
        console.error("[saved] load failed");
      }
      setReady(true);
    })();
  }, [user, loading, navigate]);

  const handleUnsave = (id) => {
    setEvents((prev) => prev.filter((e) => e.event_id !== id));
  };

  if (mobileLight) {
    const groups = new Map();
    const term = query.trim().toLowerCase();
    events.forEach((event, index) => {
      const group = savedGroup(event);
      if (!groups.has(group)) groups.set(group, []);
      if ([event.title, event.clann_event_id].some((value) => String(value ?? "").toLowerCase().includes(term))) {
        groups.get(group).push({ event, index });
      }
    });
    const names = [...groupOrder.filter((name) => groups.has(name)), ...[...groups.keys()].filter((name) => !groupOrder.includes(name))];
    const visible = names.filter((name) => (!groups.has(category) || category === name) && groups.get(name).length);

    return (
      <div className="clann-mobile-light saved-mobile">
        <header className="saved-mobile-header">
          <h1 className="t-clann-page-title">My Events</h1>
          <nav aria-label="My Events shortcuts">
            <Link to="/calendar" aria-label="Open calendar" className={buttonVariants({ variant: "tertiary", size: "icon" })}>
              <img src={calendarArt} alt="" />
            </Link>
            <Link to="/profile" aria-label="Go to your profile" className={buttonVariants({ variant: "tertiary", size: "icon" })}>
              <img src={MOBILE_HOME_HEADER_ASSETS.profile} alt="" />
            </Link>
          </nav>
        </header>
        <WhatsAppReminderBar testid="whatsapp-bar-saved" mobileLightHome />
        <main className="saved-mobile-main">
          <div className="saved-mobile-search">
            <img src={searchArt} alt="" width="24" height="24" />
            <input aria-label="Search saved events by title or CLANN ID" type="search" placeholder="CLN..." className="t-clann-search-type" value={query} onChange={(event) => setQuery(event.target.value)} />
            <div className="saved-mobile-filter">
              <img src={filterArt} alt="" width="26" height="24" />
              <select aria-label="Filter saved events by category" value={groups.has(category) ? category : ""} onChange={(event) => setCategory(event.target.value)}>
                <option value="">All categories</option>
                {names.map((name) => <option key={name}>{name}</option>)}
              </select>
            </div>
          </div>

          {visible.length ? (
            <div className="saved-mobile-groups" data-testid="saved-grid">
              {visible.map((name) => (
                <section key={name} className="saved-mobile-group">
                  <h2 className="t-clann-section-title">{name}</h2>
                  <div className="saved-mobile-cards">
                    {groups.get(name).map(({ event, index }) => (
                      <EventCard key={event.event_id} event={event} index={index} initialSaved onUnsave={handleUnsave} variant="list" />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <p className="t-clann-body saved-mobile-status" role="status" data-testid={ready && !loadFailed && !events.length ? "saved-empty" : undefined}>
              {!ready ? "Loading saved events…" : loadFailed ? "Could not load saved events." : events.length ? "No matching saved events." : "No saved events yet"}
            </p>
          )}
        </main>
        <MobileBrowseEventsLink />
        <HomeOrganizerEntry />
        <Footer mobileLightHome />
        <BottomTabBar />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas pb-16 md:pb-8">
      <Navbar />
      <WhatsAppReminderBar testid="whatsapp-bar-saved" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <h1 className="t-h1 text-ink flex items-center gap-2">
          <Bookmark size={24} strokeWidth={1.75} className="text-ink-muted"/> Saved Events
        </h1>
        <p className="t-body text-ink-muted mt-1">Events you've bookmarked to attend later.</p>

        {ready && events.length === 0 ? (
          <div className="mt-16 text-center" data-testid="saved-empty">
            <div className="mx-auto h-20 w-20 rounded-full bg-surface border border-line flex items-center justify-center mb-4">
              <Bookmark size={28} strokeWidth={1.75} className="text-ink-muted"/>
            </div>
            <p className="t-h3 text-ink mb-1">No saved events yet</p>
            <p className="t-body text-ink-muted">Discover something interesting.</p>
            <Link to="/" data-testid="browse-events-btn" className={cn(buttonVariants({ variant: "primary", size: "md" }), "mt-4")}>
              Browse Events
            </Link>
          </div>
        ) : (
          <div data-testid="saved-grid" className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((ev, i) => (
              <EventCard
                key={ev.event_id}
                event={ev}
                index={i}
                initialSaved={true}
                onUnsave={handleUnsave}
              />
            ))}
          </div>
        )}
      </div>
      <BottomTabBar/>
    </div>
  );
};

export default Saved;
