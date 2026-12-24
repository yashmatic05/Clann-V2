import React from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import BottomTabBar from "@/components/BottomTabBar";

export default function NotFound({ event = false }) {
  return (
    <div className="min-h-screen bg-canvas pb-16">
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h1 className="t-h1 text-ink">{event ? "Event not found" : "Page not found"}</h1>
        <p className="t-body text-ink-muted mt-3">This page may have moved or is no longer available.</p>
        <Link className="inline-block mt-6 text-ink underline" to="/">Explore events</Link>
      </main>
      <BottomTabBar />
    </div>
  );
}
