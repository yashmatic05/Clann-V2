import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  mobileHomeLocationEdit,
  mobileHomeNotifications,
} from "@/lib/prototype";
import "./MobileHomeHeader.css";

/**
 * P1a — CLANN mobile light home header (Figma node 125:982).
 *
 * Visible only inside `html.light` below 768px: MobileHomeHeader.css shows this
 * header in that scope and removes the legacy Navbar wrapper from layout (and
 * therefore from the keyboard order). Everywhere else the header is
 * `display: none` and the existing Navbar is untouched.
 *
 * The five Figma exports are fixed artwork from the founder's asset commit —
 * they are rendered as decorative images inside named controls and are never
 * stretched, cropped, edited or recreated in CSS.
 *
 * Real actions: brand logo → "/", calendar → "/calendar", profile → "/profile"
 * when signed in and "/auth" when not. The bell and the pencil are LOCAL_ONLY
 * prototypes (src/lib/prototype.js): they only toggle a local status message.
 * This section deliberately has no orange CTA and no server call.
 */

const ASSET_BASE = "/brand/redesign/mobile-home-header";

/** The five prerequisite SVGs, in the order they appear on screen. */
export const MOBILE_HOME_HEADER_ASSETS = {
  logo: `${ASSET_BASE}/logo.svg`,
  calendarNotifications: `${ASSET_BASE}/calendar-notifications.svg`,
  profile: `${ASSET_BASE}/profile.svg`,
  location: `${ASSET_BASE}/location.svg`,
  edit: `${ASSET_BASE}/edit.svg`,
};

/** Truthful placeholder copy — never a sample organisation or neighbourhood. */
export const FALLBACK_LOCATION_NAME = "Location";
export const FALLBACK_LOCATION_CITY = "Delhi NCR";

export const NOTIFICATIONS_COMING_SOON = "Notifications are coming soon.";
export const LOCATION_EDIT_COMING_SOON = "Location editing is coming soon.";

/** Trimmed plain text, or "" — the component never renders markup from data. */
const plainText = (value) => (typeof value === "string" ? value.trim() : "");

/**
 * Every button-like element here — link or button — carries buttonVariants;
 * the scoped class then supplies the measured hit area, neutralising whatever
 * padding/height/background the variant contributes (DESIGN_SYSTEM.md R8).
 */
const controlClass = (scoped) =>
  cn(buttonVariants({ variant: "tertiary", size: "icon" }), scoped);

const MobileHomeHeader = ({ user = null }) => {
  // Which LOCAL_ONLY prototype is currently showing its copy, if any.
  const [status, setStatus] = useState(null);

  const notificationsEnabled = Boolean(mobileHomeNotifications?.enabled);
  const locationEditEnabled = Boolean(mobileHomeLocationEdit?.enabled);
  const statusRegionEnabled = notificationsEnabled || locationEditEnabled;

  // Escape clears the status without moving focus anywhere.
  useEffect(() => {
    if (!status) return undefined;
    const clearOnEscape = (event) => {
      if (event.key === "Escape") setStatus(null);
    };
    document.addEventListener("keydown", clearOnEscape);
    return () => document.removeEventListener("keydown", clearOnEscape);
  }, [status]);

  // Same control again clears; the other control swaps the copy.
  const toggleStatus = (prototype, message) => {
    setStatus((current) =>
      current && current.prototype === prototype ? null : { prototype, message }
    );
  };

  const organization = plainText(user?.org_name) || FALLBACK_LOCATION_NAME;
  const city = plainText(user?.city) || FALLBACK_LOCATION_CITY;

  return (
    <header className="clann-mobile-home-header clann-mobile-light" data-testid="mobile-home-header">
      <div className="clann-mobile-home-header__row">
        <Link
          to="/"
          aria-label="Clann"
          data-testid="mobile-home-brand-logo"
          className="clann-mobile-home-header__logo"
        >
          <img
            src={MOBILE_HOME_HEADER_ASSETS.logo}
            alt=""
            aria-hidden="true"
            className="clann-mobile-home-header__logo-art"
          />
        </Link>

        <div className="clann-mobile-home-header__actions">
          <div className="clann-mobile-home-header__pill">
            {/* The combined pill artwork is one fixed SVG; the two halves below
                are invisible click areas laid over its own two halves, so the
                divider is never recreated and the artwork never takes clicks. */}
            <img
              src={MOBILE_HOME_HEADER_ASSETS.calendarNotifications}
              alt=""
              aria-hidden="true"
              className="clann-mobile-home-header__pill-art"
            />
            <Link
              to="/calendar"
              aria-label="Open calendar"
              data-testid="mobile-home-calendar"
              className={controlClass(
                "clann-mobile-home-header__pill-half clann-mobile-home-header__pill-half--calendar"
              )}
            />
            {notificationsEnabled ? (
              <button
                type="button"
                aria-label="Notifications"
                data-testid="mobile-home-notifications"
                data-prototype={mobileHomeNotifications.name}
                onClick={() =>
                  toggleStatus(mobileHomeNotifications.name, NOTIFICATIONS_COMING_SOON)
                }
                className={controlClass(
                  "clann-mobile-home-header__pill-half clann-mobile-home-header__pill-half--bell"
                )}
              />
            ) : (
              <span
                aria-hidden="true"
                className="clann-mobile-home-header__pill-half clann-mobile-home-header__pill-half--bell clann-mobile-home-header__pill-half--static"
              />
            )}
          </div>

          <Link
            to={user ? "/profile" : "/auth"}
            aria-label={user ? "Go to your profile" : "Sign in or sign up"}
            data-testid="mobile-home-profile"
            className={controlClass("clann-mobile-home-header__profile")}
          >
            <img
              src={MOBILE_HOME_HEADER_ASSETS.profile}
              alt=""
              aria-hidden="true"
              className="clann-mobile-home-header__profile-art"
            />
          </Link>
        </div>
      </div>

      <div className="clann-mobile-home-header__location">
        <img
          src={MOBILE_HOME_HEADER_ASSETS.location}
          alt=""
          aria-hidden="true"
          className="clann-mobile-home-header__pin"
        />
        <div className="clann-mobile-home-header__location-text">
          <div className="clann-mobile-home-header__location-line">
            <span
              className="clann-mobile-home-header__location-name t-clann-ui"
              data-testid="mobile-home-location-name"
            >
              {organization}
            </span>
            {locationEditEnabled ? (
              <button
                type="button"
                aria-label="Edit location"
                data-testid="mobile-home-edit-location"
                data-prototype={mobileHomeLocationEdit.name}
                onClick={() =>
                  toggleStatus(mobileHomeLocationEdit.name, LOCATION_EDIT_COMING_SOON)
                }
                className={controlClass("clann-mobile-home-header__pencil")}
              >
                <img
                  src={MOBILE_HOME_HEADER_ASSETS.edit}
                  alt=""
                  aria-hidden="true"
                  className="clann-mobile-home-header__pencil-art"
                />
              </button>
            ) : (
              <span
                aria-hidden="true"
                className="clann-mobile-home-header__pencil clann-mobile-home-header__pencil--static"
              >
                <img
                  src={MOBILE_HOME_HEADER_ASSETS.edit}
                  alt=""
                  aria-hidden="true"
                  className="clann-mobile-home-header__pencil-art"
                />
              </span>
            )}
          </div>
          <div className="clann-mobile-home-header__location-line clann-mobile-home-header__location-line--city">
            <span
              className="clann-mobile-home-header__location-city t-clann-caption"
              data-testid="mobile-home-location-city"
            >
              {city}
            </span>
          </div>
        </div>
      </div>

      {/* Mounted empty so the live region exists before anything is announced. */}
      {statusRegionEnabled ? (
        <p
          className="clann-mobile-home-header__status t-clann-caption"
          data-testid="mobile-home-header-status"
          data-prototype={status ? status.prototype : undefined}
          role="status"
        >
          {status ? status.message : ""}
        </p>
      ) : null}
    </header>
  );
};

export default MobileHomeHeader;
