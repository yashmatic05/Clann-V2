import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { api } from "@/lib/api";
import Navbar from "@/components/Navbar";
import MobileHomeHeader from "@/components/MobileHomeHeader";
import MobileExploreClann from "@/components/MobileExploreClann";
import BottomTabBar from "@/components/BottomTabBar";
import HeroBanner from "@/components/HeroBanner";
import CategoryFilter, { chipToCategory } from "@/components/CategoryFilter";
import EventCard from "@/components/EventCard";
import WhatsAppReminderBar from "@/components/WhatsAppReminderBar";
import Footer from "@/components/Footer";
import MobileEventFeed from "@/components/MobileEventFeed";
import { useAuth } from "@/context/AuthContext";
import { Landmark, Megaphone } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const MODES = ["Both", "Online", "Offline"];

const Home = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [bannerPool, setBannerPool] = useState([]);
  const [govEvents, setGovEvents] = useState([]);
  const [savedIds, setSavedIds] = useState(new Set());
  const [category, setCategory] = useState("All");
  const [mode, setMode] = useState("Both");
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // P1c — the existing mode/filter control block the Explore tiles scroll to.
  const modeControlsRef = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/events", { params: { is_government: true } });
        setGovEvents(data);
      } catch (err) { console.error("[home] load government failed"); }
    })();
  }, []);

  useEffect(() => {
    if (!user) { setSavedIds(new Set()); return; }
    (async () => {
      try {
        const { data } = await api.get("/saved");
        setSavedIds(new Set(data.map((e) => e.event_id)));
      } catch (err) { console.error("[home] load saved failed"); }
    })();
  }, [user]);

  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    setLoading(true);
    setFailed(false);
    setEvents([]);
    const cat = chipToCategory(category);
    (async () => {
      try {
        const {data} = await api.get("/events", {params: cat ? {category: cat} : {}, signal});
        if (signal.aborted) return;
        const publicEvents = data.filter(e => !e.is_government);
        setEvents(publicEvents);
        if (!cat) setBannerPool(publicEvents);
      } catch {
        if (!signal.aborted) setFailed(true);
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [category, attempt]);

  // Live per-tab counts (non-government events, current category)
  const modeCounts = useMemo(() => {
    const online = events.filter((e) => e.mode === "Online" || e.mode === "Both");
    const offline = events.filter((e) => e.mode === "Offline" || e.mode === "Both");
    return { both: events.length, online: online.length, offline: offline.length };
  }, [events]);

  const filteredEvents = useMemo(() => {
    if (mode === "Online") return events.filter((e) => e.mode === "Online" || e.mode === "Both");
    if (mode === "Offline") return events.filter((e) => e.mode === "Offline" || e.mode === "Both");
    return events;
  }, [events, mode]);

  /**
   * P1c — a real Explore tile activation. This is the same `setCategory` state
   * the chips use, so the existing chipToCategory mapping and the existing GET
   * /events category request do all the work; no second code path exists.
   */
  const handleExploreCategory = (nextCategory) => {
    setCategory(nextCategory);
    modeControlsRef.current?.scrollIntoView?.({ block: "start", behavior: "auto" });
  };

  const isAll = category === "All";

  const homepageSections = useMemo(() => {
    const map = new Map();
    for (const ev of filteredEvents) {
      const cat = (ev.homepage_category || "").trim();
      if (!cat) continue;
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat).push(ev);
    }
    const sections = [];
    for (const [title, evs] of map.entries()) {
      if (evs.length >= 1) {
        sections.push({ title, events: evs });
      }
    }
    sections.sort((a, b) => a.title.localeCompare(b.title));
    return sections;
  }, [filteredEvents]);

  return (
    <div className="min-h-screen bg-canvas overflow-x-hidden max-w-full">
      {/* P1a — mobile light home header. MobileHomeHeader.css shows this header
          only inside html.light below 768px, and removes the wrapper below from
          layout (and keyboard order) in that same scope. Everywhere else the
          wrapper is display:contents and the existing Navbar is untouched. */}
      <MobileHomeHeader user={user} />
      <div className="clann-mobile-home-legacy-slot">
        <Navbar />
      </div>
      {/* The hero picks its own slides from real, wide, upcoming images.
          P1b — mobile light featured banner: the wrapper below is
          display:contents at every width (see HeroBanner.css), so it adds no
          box, gap or focus stop and no test id; it only scopes the banner's
          mobile-light geometry. Props and the component are unchanged. */}
      <div className="clann-mobile-light clann-mobile-featured-slot">
        <HeroBanner events={bannerPool} />
      </div>
      {/* P1c — Explore your Clann. Mobile light only (see MobileExploreClann.css);
          the real tiles reuse this page's own setCategory path. */}
      <MobileExploreClann
        activeCategory={category}
        onSelectCategory={handleExploreCategory}
      />
      <WhatsAppReminderBar testid="whatsapp-bar-home" mobileLightHome />

      {/* Row 1 — Online / Offline mode toggle with live event counts */}
      <div ref={modeControlsRef} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        <div className="inline-flex bg-raised rounded-full p-1" data-testid="mode-toggle">
          {MODES.map((m) => (
            <button
              key={m}
              data-testid={`mode-${m.toLowerCase()}`}
              onClick={() => setMode(m)}
              aria-pressed={mode === m}
              className={`rounded-full px-4 min-h-9 t-button transition-colors duration-fast ease-standard ${
                mode === m ? "bg-selected text-on-selected" : "text-ink-2 hover:text-ink"
              }`}
            >
              {m} ({modeCounts[m.toLowerCase()]})
            </button>
          ))}
        </div>
      </div>

      {/* Row 2 — Category chips */}
      <CategoryFilter active={category} onChange={setCategory} />

      {/* Results block (desktop section + mobile feed) — animates as a unit on mode/category change. */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`mode-${mode}-${category}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.35, ease: "easeInOut" }}
        >
          <section className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 md:mt-8 ${isAll && !loading && events.length > 0 ? "hidden md:block" : ""}`}>
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...Array(6)].map((_, i) => (
                  <div key={`skeleton-${i}`} className="bg-surface rounded-lg overflow-hidden border border-line animate-pulse">
                    <div className="aspect-video bg-raised" />
                    <div className="p-4 space-y-3">
                      <div className="h-4 bg-raised rounded-md" />
                      <div className="h-3 bg-raised rounded-md w-3/4" />
                    </div>
                  </div>
                ))}
              </div>
            ) : failed ? (
              <div className="py-16 text-center text-ink-muted" role="alert">
                <p className="t-h3 text-ink">Unable to load events</p>
                <p className="t-body mt-2">Check your connection and try again.</p>
                <button type="button" className={cn(buttonVariants({variant: "secondary", size: "sm"}), "mt-4")} onClick={() => setAttempt(n => n + 1)}>Retry</button>
              </div>
            ) : filteredEvents.length === 0 ? (
              <div data-testid="empty-state" className="py-16 text-center text-ink-muted">
                <p className="t-h3 text-ink mb-1">No events found</p>
                <p className="t-body">Try changing filters</p>
              </div>
            ) : (
              <div data-testid="event-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredEvents.map((ev, i) => (
                  <EventCard
                    key={ev.event_id}
                    event={ev}
                    index={i}
                    initialSaved={savedIds.has(ev.event_id)}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Mobile-only structured feed — shown only when the "All" chip is active (desktop never renders this) */}
          {isAll && !loading && !failed && (
            <MobileEventFeed
              events={filteredEvents}
              govEvents={govEvents}
              savedIds={savedIds}
              homepageSections={homepageSections}
              mobileLightDiscover
            />
          )}
        </motion.div>
      </AnimatePresence>

      {govEvents.length > 0 && (
        <section className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 md:mt-16 ${isAll ? "hidden md:block" : ""}`} data-testid="government-section">
          <div className="flex items-center gap-3 mb-2">
            <div className="h-10 w-10 rounded-lg bg-raised border border-line flex items-center justify-center text-ink-muted">
              <Landmark size={20} strokeWidth={1.75} />
            </div>
            <div>
              <h2 className="t-h2 text-ink">Government Events</h2>
              <p className="t-caption text-ink-muted">Curated public sector programs and initiatives</p>
            </div>
          </div>
          <div data-testid="government-grid" className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {govEvents.map((ev, i) => (
              <EventCard
                key={ev.event_id}
                event={ev}
                index={500 + i}
                initialSaved={savedIds.has(ev.event_id)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Organizer CTA — public submission workflow */}
      <section data-testid="organizer-cta" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 md:mt-16 pb-16 md:pb-6">
        <div className="rounded-lg border border-line bg-surface p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 rounded-lg bg-raised border border-line flex items-center justify-center text-ink-muted shrink-0">
              <Megaphone size={24} strokeWidth={1.75} />
            </div>
            <div>
              <h2 className="t-h2 text-ink">Organizing an event in Delhi?</h2>
              <p className="t-body text-ink-muted mt-1 max-w-md">
                List it on Clann — our team reviews every submission before it goes live on the platform.
              </p>
            </div>
          </div>
          <Link
            to="/organizer"
            data-testid="organizer-cta-btn"
            className={cn(buttonVariants({ variant: "primary", size: "md" }), "shrink-0")}
          >
            Submit Your Event
          </Link>
        </div>
      </section>

      <Footer />
      <BottomTabBar />
    </div>
  );
};

export default Home;
