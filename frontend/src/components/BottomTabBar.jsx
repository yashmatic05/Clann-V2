import React, { useEffect, useState } from "react";
import { Home, Search, Calendar, Bookmark } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

const tabs = [
  { to: "/", label: "Home", icon: Home, mobileIcon: "clann-icon-home", testid: "tab-home" },
  { to: "/search", label: "Search", icon: Search, mobileIcon: "clann-icon-search", testid: "tab-search" },
  { to: "/calendar", label: "Calendar", icon: Calendar, testid: "tab-calendar", slot: "clann-nav-legacy-destination" },
  { to: "/saved", label: "Saved", icon: Bookmark, mobileIcon: "clann-icon-saved", testid: "tab-saved", slot: "clann-nav-saved-destination" },
];

const BottomTabBar = () => {
  const { pathname } = useLocation();
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const update = () => {
      const scrollPosition = window.scrollY;
      setCompact((wasCompact) => scrollPosition >= (wasCompact ? 40 : 80));
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <>
      <nav
        data-testid="bottom-tab-bar"
        data-compact={compact ? "true" : undefined}
        aria-label="Main navigation"
        className="clann-bottom-nav md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-line bg-surface"
      >
        <ul className={`clann-nav-strip grid grid-cols-3 px-2 py-1${compact ? " clann-nav-compact" : ""}`}>
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = pathname === t.to;
            return (
              <li key={t.label} className={t.slot}>
                <Link
                  to={t.to}
                  aria-current={active ? "page" : undefined}
                  data-testid={t.testid}
                  className={`clann-nav-tab flex min-h-11 flex-col items-center justify-center gap-1 rounded-lg px-2 py-1 transition-colors duration-fast ease-standard ${
                    active
                      ? "bg-selected text-on-selected"
                      : "text-ink-muted hover:bg-raised hover:text-ink"
                  }`}
                >
                  <Icon size={16} strokeWidth={1.75} className="clann-desktop-icon" aria-hidden="true" />
                  {t.mobileIcon && <span className={`clann-mobile-icon ${t.mobileIcon}`} aria-hidden="true" />}
                  <span className="clann-nav-label t-caption font-semibold">{t.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="clann-mobile-nav-space" aria-hidden="true" />
    </>
  );
};

export default BottomTabBar;
