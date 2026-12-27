import React, { useEffect, useMemo, lazy, Suspense } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { ThemeProvider, useTheme } from "next-themes";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/context/AuthContext";
import {
  THEME_STORAGE_KEY,
  DEFAULT_THEME,
  THEME_COLOR_META,
  resolveForcedTheme,
} from "@/lib/theme";

import Home from "@/pages/Home";
import AuthCallback from "@/pages/AuthCallback";
import NotFound from "@/pages/NotFound";
import { applyRouteMetadata } from "@/lib/pageMetadata";
const EventDetail = lazy(() => import("@/pages/EventDetail"));
const Auth = lazy(() => import("@/pages/Auth"));
const CompleteProfile = lazy(() => import("@/pages/CompleteProfile"));
const AdminLogin = lazy(() => import("@/pages/AdminLogin"));
const AdminPanel = lazy(() => import("@/pages/AdminPanel"));
const Saved = lazy(() => import("@/pages/Saved"));
const Profile = lazy(() => import("@/pages/Profile"));
const CalendarPage = lazy(() => import("@/pages/CalendarPage"));
const Search = lazy(() => import("@/pages/Search"));
const EventsListPage = lazy(() => import("@/pages/EventsListPage"));
const OrganizerSubmit = lazy(() => import("@/pages/OrganizerSubmit"));
const DesignSystem = lazy(() => import("@/pages/DesignSystem"));
const LegalPage = lazy(() => import("@/pages/LegalPage"));

function PageMetadata() {
  const { pathname } = useLocation();
  useEffect(() => { applyRouteMetadata(pathname); }, [pathname]);
  return null;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

/**
 * Keeps <meta name="theme-color"> in step with the active theme so mobile
 * browser chrome matches the active canvas, including mobile light colors.
 */
function ThemeColorMeta() {
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (!meta || !resolvedTheme) return;

    const viewport = window.matchMedia("(max-width: 767.98px)");
    const update = () => {
      const canvasColor = window.getComputedStyle(document.documentElement)
        .getPropertyValue("--c-canvas").trim();
      const fallback = resolvedTheme === "light" ? THEME_COLOR_META.light : THEME_COLOR_META.dark;
      meta.setAttribute("content", canvasColor ? `rgb(${canvasColor})` : fallback);
    };

    update();
    viewport.addEventListener("change", update);
    return () => viewport.removeEventListener("change", update);
  }, [resolvedTheme]);

  return null;
}

// Intercepts OAuth callback (session_id in URL hash) before normal routing
function AppRouter() {
  const location = useLocation();
  // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
  if (location.hash?.includes("session_id=")) return <AuthCallback />;

  return (
    <>
      <ScrollToTop />
      <PageMetadata />
      <Suspense fallback={<div role="status" className="min-h-screen bg-canvas p-8 text-ink-muted">Loading...</div>}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/event/:id" element={<EventDetail />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/complete-profile" element={<CompleteProfile />} />
        <Route path="/saved" element={<Saved />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/search" element={<Search />} />
        <Route path="/events" element={<EventsListPage />} />
        <Route path="/organizer" element={<OrganizerSubmit />} />
        <Route path="/admin-clann-secret" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminPanel />} />
        {/* Design-system style guide (DESIGN_SYSTEM.md). Not linked from
            anywhere in the product; visit /design-system directly. */}
        <Route path="/design-system" element={<DesignSystem />} />
        <Route path="/privacy" element={<LegalPage page="privacy" />} />
        <Route path="/terms" element={<LegalPage page="terms" />} />
        <Route path="/cookies" element={<LegalPage page="cookies" />} />
        <Route path="/refunds" element={<LegalPage page="refunds" />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
    </>
  );
}

function App() {
  // undefined unless ?previewTheme= is present, in which case that theme is
  // forced for this tab only. With ENABLE_LIGHT_MODE on (Part 5) the visitor's
  // explicit choice decides, else their system preference via enableSystem
  // above. See src/lib/theme.js.
  const forcedTheme = useMemo(() => resolveForcedTheme(), []);

  return (
    <ThemeProvider
      attribute="class"
      storageKey={THEME_STORAGE_KEY}
      defaultTheme={DEFAULT_THEME}
      enableSystem
      disableTransitionOnChange
      forcedTheme={forcedTheme}
    >
      <ThemeColorMeta />
      <AuthProvider>
        <BrowserRouter>
          <AppRouter />
          <Toaster position="top-center" />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
