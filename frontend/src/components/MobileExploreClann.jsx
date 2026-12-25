import React, { useEffect, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { mobileExploreCultural } from "@/lib/prototype";
import "./MobileExploreClann.css";

/**
 * P1c — "Explore your Clann" tile grid (Figma node 125:1011, 390px reference).
 *
 * Mobile light only: MobileExploreClann.css keeps the whole section
 * `display: none` and shows it solely inside `html.light` below 768px, so it is
 * out of layout, the tab order and the accessibility tree everywhere else.
 *
 * Three tiles are REAL: they call Home's existing `setCategory` path with the
 * same category words the chips use ("Workshops" / "Conferences" /
 * "Hackathons" → home's chipToCategory → the existing GET /events category
 * parameter). This component never fetches, never duplicates that mapping and
 * owns no category state.
 *
 * The fourth tile, Cultural Events, is LOCAL_ONLY: there is no Cultural filter
 * at this baseline, so it only toggles an inline status message. It changes no
 * category, calls nothing and promises no results.
 *
 * The nine founder PNGs are fixed artwork: decorative (alt="", aria-hidden,
 * pointer-events:none), same-origin, never stretched and never the interactive
 * target. Every dot pattern and effect is in those exports, not in CSS.
 */

const ASSET_BASE = "/brand/redesign/explore-clann";

/** The nine prerequisite PNGs, byte-identical to the founder's exports. */
export const MOBILE_EXPLORE_ASSETS = {
  workshopsDots: `${ASSET_BASE}/workshops-dots.png`,
  workshopsArt: `${ASSET_BASE}/workshops-art.png`,
  conferenceDots: `${ASSET_BASE}/conference-dots.png`,
  conferenceArt: `${ASSET_BASE}/conference-art.png`,
  hackathonsDots: `${ASSET_BASE}/hackathons-dots.png`,
  hackathonsArt: `${ASSET_BASE}/hackathons-art.png`,
  cultureDots: `${ASSET_BASE}/culture-dots.png`,
  cultureArt: `${ASSET_BASE}/culture-art.png`,
  arrow: `${ASSET_BASE}/tile-arrow.png`,
};

export const EXPLORE_HEADING = "Explore your Clann";
export const CULTURAL_COMING_SOON = "Cultural events are coming soon.";
export const CULTURAL_ACCESSIBLE_NAME = "Cultural Events";

/**
 * The three REAL tiles, in DOM order. `category` is the exact chip word Home
 * already maps through chipToCategory, so no new mapping exists here.
 */
export const EXPLORE_REAL_TILES = [
  {
    id: "workshops",
    category: "Workshops",
    label: "Workshops",
    tone: "purple",
    dots: MOBILE_EXPLORE_ASSETS.workshopsDots,
    art: MOBILE_EXPLORE_ASSETS.workshopsArt,
  },
  {
    id: "conferences",
    category: "Conferences",
    label: "Conferences",
    tone: "orange",
    dots: MOBILE_EXPLORE_ASSETS.conferenceDots,
    art: MOBILE_EXPLORE_ASSETS.conferenceArt,
  },
  {
    id: "hackathons",
    category: "Hackathons",
    label: "Hackathons",
    tone: "orange",
    dots: MOBILE_EXPLORE_ASSETS.hackathonsDots,
    art: MOBILE_EXPLORE_ASSETS.hackathonsArt,
  },
];

const tileClass = (modifier, extra) =>
  cn(
    buttonVariants({ variant: "tertiary", size: "md" }),
    "clann-mobile-explore__tile",
    `clann-mobile-explore__tile--${modifier}`,
    extra
  );

/** Decorative artwork stack: dots, right-hand art, live title, arrow. */
const TileArtwork = ({ dots, art }) => (
  <>
    <img
      src={dots}
      alt=""
      aria-hidden="true"
      className="clann-mobile-explore__dots"
    />
    <img
      src={art}
      alt=""
      aria-hidden="true"
      className="clann-mobile-explore__art"
    />
  </>
);

const TileArrow = () => (
  <img
    src={MOBILE_EXPLORE_ASSETS.arrow}
    alt=""
    aria-hidden="true"
    className="clann-mobile-explore__arrow"
  />
);

const MobileExploreClann = ({ activeCategory = "All", onSelectCategory }) => {
  const [culturalStatusVisible, setCulturalStatusVisible] = useState(false);

  const culturalEnabled = Boolean(mobileExploreCultural?.enabled);

  // Escape clears the local status without swallowing the key press.
  useEffect(() => {
    if (!culturalStatusVisible) return undefined;
    const clearOnEscape = (event) => {
      if (event.key === "Escape") setCulturalStatusVisible(false);
    };
    document.addEventListener("keydown", clearOnEscape);
    return () => document.removeEventListener("keydown", clearOnEscape);
  }, [culturalStatusVisible]);

  // One standard Home category update per real activation, and the local
  // status is dropped because a real filter has taken over.
  const selectCategory = (category) => {
    setCulturalStatusVisible(false);
    if (onSelectCategory) onSelectCategory(category);
  };

  const toggleCulturalStatus = () =>
    setCulturalStatusVisible((current) => !current);

  return (
    <section
      className="clann-mobile-explore clann-mobile-light"
      data-testid="mobile-explore-clann"
      aria-labelledby="mobile-explore-heading-label"
    >
      <h2
        id="mobile-explore-heading-label"
        data-testid="mobile-explore-heading"
        className="clann-mobile-explore__heading t-clann-body"
      >
        {EXPLORE_HEADING}
      </h2>

      <div className="clann-mobile-explore__grid" data-testid="mobile-explore-grid">
        {EXPLORE_REAL_TILES.map((tile) => (
          <button
            key={tile.id}
            type="button"
            data-testid={`mobile-explore-${tile.id}`}
            aria-pressed={activeCategory === tile.category}
            onClick={() => selectCategory(tile.category)}
            className={tileClass(tile.id)}
          >
            <TileArtwork dots={tile.dots} art={tile.art} />
            <span className="clann-mobile-explore__title t-clann-tile-title">
              {tile.label}
            </span>
            <TileArrow />
          </button>
        ))}

        {/* LOCAL_ONLY — no Cultural filter exists, so this tile never selects. */}
        {culturalEnabled ? (
          <button
            type="button"
            data-testid="mobile-explore-cultural"
            data-prototype={mobileExploreCultural.name}
            aria-label={CULTURAL_ACCESSIBLE_NAME}
            onClick={toggleCulturalStatus}
            className={tileClass("culture")}
          >
            <TileArtwork
              dots={MOBILE_EXPLORE_ASSETS.cultureDots}
              art={MOBILE_EXPLORE_ASSETS.cultureArt}
            />
            <span className="clann-mobile-explore__title t-clann-tile-title">
              <span className="clann-mobile-explore__title-line">Cultural</span>{" "}
              <span className="clann-mobile-explore__title-line">Events</span>
            </span>
            <TileArrow />
          </button>
        ) : (
          <span className="clann-mobile-explore__tile clann-mobile-explore__tile--culture clann-mobile-explore__tile--static">
            <TileArtwork
              dots={MOBILE_EXPLORE_ASSETS.cultureDots}
              art={MOBILE_EXPLORE_ASSETS.cultureArt}
            />
            <span className="clann-mobile-explore__title t-clann-tile-title">
              <span className="clann-mobile-explore__title-line">Cultural</span>{" "}
              <span className="clann-mobile-explore__title-line">Events</span>
            </span>
            <TileArrow />
          </span>
        )}
      </div>

      {/* Mounted empty so the live region exists before anything is announced. */}
      {culturalEnabled ? (
        <p
          className="clann-mobile-explore__status t-clann-caption"
          data-testid="mobile-explore-status"
          data-prototype={mobileExploreCultural.name}
          role="status"
        >
          {culturalStatusVisible ? CULTURAL_COMING_SOON : ""}
        </p>
      ) : null}
    </section>
  );
};

export default MobileExploreClann;
