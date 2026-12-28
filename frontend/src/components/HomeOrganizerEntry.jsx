import React from "react";
import { Link } from "react-router-dom";
import { Megaphone } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import "./HomeOrganizerEntry.css";

const ARTWORK = "/brand/redesign/home-organizer";

const HOSTING_BENEFITS = [
  "Clann Supports cross app registrations in just 2 steps.",
  "Helps you to reach an audience genuinely interested in your events.",
  "Clann will also promote your event on WhatsApp, Instagram, X, and LinkedIn.",
  "Get access of an active community of over 2,000 students with Clann.",
  "Get free promotional graphics to make promoting your event easier.",
  "Clann Feature your event in the app for greater visibility.",
  "Clann do not restricts hosting event on other platforms.",
];

const HomeOrganizerEntry = () => (
  <section
    data-testid="organizer-cta"
    className="clann-mobile-light home-organizer max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 md:mt-16 pb-16 md:pb-6"
  >
    <div className="home-organizer-card rounded-lg border border-line bg-surface p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
      <div className="home-organizer-legacy flex items-start gap-4">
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
      <div className="home-organizer-content">
        <h2 className="home-organizer-title t-clann-panel-title">Want to host your event with CLANN?</h2>
        <details className="home-organizer-benefits" open>
          <summary className="home-organizer-summary t-clann-caption">
            <span>What you will get with hosting with Clann.</span>
            <img src={`${ARTWORK}/caret.svg`} width="12" height="12" alt="" />
          </summary>
          <ul className="home-organizer-benefits-list t-clann-copy-small" role="list">
            {HOSTING_BENEFITS.map((benefit) => (
              <li key={benefit}>
                <img src={`${ARTWORK}/benefit-arrow.svg`} width="6" height="6" alt="" />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>
        </details>
      </div>
      <Link
        to="/organizer"
        data-testid="organizer-cta-btn"
        className={cn(buttonVariants({ variant: "primary", size: "md", mobileStyle: "organizer" }), "home-organizer-submit shrink-0")}
      >
        <span className="home-organizer-legacy-label">Submit Your Event</span>
        <span className="home-organizer-light-label t-clann-caption">
          Submit your event details
          <span className="clann-mobile-icon clann-icon-organizer" aria-hidden="true" />
        </span>
      </Link>
    </div>
  </section>
);

export default HomeOrganizerEntry;
