import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { LEGAL_PAGES, LEGAL_LINKS, CONTACT_EMAIL, NOTICE_VERSION } from "@/lib/legal-content";

export default function LegalPage({ page }) {
  const content = LEGAL_PAGES[page];
  useEffect(() => {
    const previous = document.title;
    document.title = content.title + " | Clann";
    return () => { document.title = previous; };
  }, [content.title]);

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <Link to="/" className="t-label text-cta-text hover:underline">Back to events</Link>
        <h1 className="t-h1 text-ink mt-4">{content.title}</h1>
        <p className="t-caption text-ink-muted mt-2">Last updated: {NOTICE_VERSION}</p>
        <p className="t-body text-ink-2 mt-4">{content.intro}</p>
        {content.sections.map(([heading, body]) => (
          <section key={heading} className="mt-6">
            <h2 className="t-h3 text-ink">{heading}</h2>
            <p className="t-body text-ink-2 mt-2">{body}</p>
          </section>
        ))}
        <p className="t-body mt-6">
          Contact: <a className="text-cta-text underline" href={"mailto:" + CONTACT_EMAIL}>{CONTACT_EMAIL}</a>
        </p>
        <nav aria-label="Legal policies" className="flex flex-wrap gap-4 mt-8 border-t border-line pt-4">
          {LEGAL_LINKS.map(({ to, label }) => (
            <Link key={to} to={to} aria-current={to === "/" + page ? "page" : undefined} className="t-label text-cta-text hover:underline">{label}</Link>
          ))}
        </nav>
      </main>
    </div>
  );
}

