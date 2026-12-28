import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search as SearchIcon } from "lucide-react";
import { api, searchEvents } from "@/lib/api";
import Navbar from "@/components/Navbar";
import BottomTabBar from "@/components/BottomTabBar";
import EventCard from "@/components/EventCard";
import { useAuth } from "@/context/AuthContext";
import { Input } from "@/components/ui/input";

const Search = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [q, setQ] = useState(searchParams.get("q") || "");
  const [results, setResults] = useState([]);
  const [savedIds, setSavedIds] = useState(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Load saved events for current user
  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const { data } = await api.get("/saved");
        setSavedIds(new Set(data.map((e) => e.event_id)));
      } catch (err) {
        console.error("[search] load saved failed");
      }
    })();
  }, [user]);

  // Perform backend search when query changes
  useEffect(() => {
    const query = q.trim();
    if (!query) {
      setResults([]);
      setLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setResults([]);
    const performSearch = async () => {
      try {
        const { data } = await searchEvents(query, { signal: controller.signal });
        if (!controller.signal.aborted) setResults(data);
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error("[search] backend search failed");
        setError("Search failed. Please try again.");
        setResults([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    // Small delay to avoid excessive API calls while typing
    const timer = setTimeout(performSearch, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [q]);

  // Update URL when search query changes
  useEffect(() => {
    if (q) {
      setSearchParams({ q });
    } else {
      setSearchParams({});
    }
  }, [q, setSearchParams]);

  return (
    <div className="min-h-screen bg-canvas pb-16 md:pb-8">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <h1 className="t-h1 text-ink flex items-center gap-2">
          <SearchIcon size={24} strokeWidth={1.75} className="text-ink-muted"/> Search Events
        </h1>
        <p className="t-body text-ink-muted mt-1">Find events by name, category, city, or CLANN Event ID.</p>

        <div className="mt-6 relative">
          <SearchIcon size={16} strokeWidth={1.75} className="clann-desktop-icon pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
          <span className="clann-mobile-icon clann-icon-search-field pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-disabled" aria-hidden="true" />
          <Input
            data-testid="search-input"
            aria-label="Search events"
            autoFocus
            type="text"
            mobileStyle="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search events, workshops, meetups..."
            className="h-11 rounded-full pl-12 pr-4"
          />
        </div>

        <p className="mt-4 t-caption text-ink-muted" data-testid="search-count" role="status">
          {loading ? "Searching..." : error ? error : `${results.length} result${results.length !== 1 ? "s" : ""}`}
        </p>

        {error && !loading && (
          <div className="mt-4 text-center text-danger t-body">
            <p>{error}</p>
          </div>
        )}

        <div data-testid="search-grid" className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-6">
          {results.map((ev, i) => (
            <EventCard
              key={ev.event_id}
              event={ev}
              index={i}
              initialSaved={savedIds.has(ev.event_id)}
            />
          ))}
        </div>

        {!loading && !error && results.length === 0 && q.trim() && (
          <div className="py-16 text-center text-ink-muted" data-testid="search-empty">
            <p className="t-h3 text-ink mb-1">No matches</p>
            <p className="t-body">Try a different keyword.</p>
          </div>
        )}
      </div>
      <BottomTabBar />
    </div>
  );
};

export default Search;
