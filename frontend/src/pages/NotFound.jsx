import React from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import BottomTabBar from "@/components/BottomTabBar";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import clannMark from "@/assets/shared-controls/clann-onboarding-mark.svg";
import "./NotFound.css";

export default function NotFound({ event = false }) {
  const title = event ? "Event not found" : "Page not found";
  const message = event ? "This event may have moved or is no longer available." : "This page may have moved or is no longer available.";

  return (
    <div className="min-h-screen bg-canvas pb-16 clann-mobile-light not-found-page">
      <div className="not-found-legacy">
        <Navbar />
      </div>
      <main className="max-w-2xl mx-auto px-4 py-16 text-center not-found-legacy">
        <h1 className="t-h1 text-ink">{title}</h1>
        <p className="t-body text-ink-muted mt-3">This page may have moved or is no longer available.</p>
        <Link className="inline-block mt-6 text-ink underline" to="/">Explore events</Link>
      </main>
      <div className="not-found-light">
        <header className="not-found-light-header">
          <img src={clannMark} width="33" height="40" alt="CLANN" />
          <Link to="/" className="t-clann-ui">Back to events</Link>
        </header>
        <main className="not-found-light-main">
          <div className="not-found-message">
            <h1 className="t-clann-page-title">{title}</h1>
            <p className="t-clann-body">{message}</p>
          </div>
          <Link to="/events" className={cn(buttonVariants({ variant: "primary", size: "md", mobileStyle: "browse" }), "not-found-action")}>
            <span className="t-clann-body">Browse all events</span>
            <ArrowRight size={20} aria-hidden="true" />
          </Link>
        </main>
        <img className="not-found-skyline" src="/brand/redesign/home-footer/skyline.png" alt="" />
      </div>
      <BottomTabBar />
    </div>
  );
}
