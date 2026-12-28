import React, { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { LEGAL_PAGES, LEGAL_LINKS, CONTACT_EMAIL, NOTICE_VERSION } from "@/lib/legal-content";
import "./LegalPage.css";

const sectionId = (heading) => heading.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "");

export default function LegalPage({ page }) {
  const content = LEGAL_PAGES[page];
  const { hash } = useLocation();
  const main = useRef(null);
  const mobilePolicy = page === "privacy" || page === "terms";
  useEffect(() => {
    const previous = document.title;
    document.title = content.title + " | Clann";
    return () => { document.title = previous; };
  }, [content.title]);

  useEffect(() => {
    if (!mobilePolicy || !content.sections.some(([heading]) => "#" + sectionId(heading) === hash)) return undefined;

    const frame = requestAnimationFrame(() => {
      const section = main.current?.ownerDocument.getElementById(hash.slice(1));
      section?.focus({ preventScroll: true });
      section?.scrollIntoView({ block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [mobilePolicy, content, hash]);

  return (
    <div className={mobilePolicy ? "min-h-screen bg-canvas clann-mobile-light mobile-policy" : "min-h-screen bg-canvas"}>
      <div className="policy-navbar"><Navbar /></div>
      <main ref={main} className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 policy-main">
        <Link to="/" className="t-label text-cta-text hover:underline policy-back">Back to events</Link>
        <h1 className="t-h1 text-ink mt-4 policy-title">{content.title}</h1>
        <p className="t-caption text-ink-muted mt-2 policy-updated">Last updated: {NOTICE_VERSION}</p>
        <p className="t-body text-ink-2 mt-4 policy-intro">{content.intro}</p>
        {mobilePolicy && (
          <nav className="policy-contents" aria-labelledby="policy-contents-heading">
            <h2 className="t-clann-section-title" id="policy-contents-heading">On this page</h2>
            <ul>
              {content.sections.map(([heading]) => (
                <li key={heading}><Link className="t-clann-ui" to={{ hash: sectionId(heading) }}>{heading}</Link></li>
              ))}
            </ul>
          </nav>
        )}
        {content.sections.map(([heading, body]) => {
          return (
            <section
              key={heading}
              id={mobilePolicy ? sectionId(heading) : undefined}
              tabIndex={mobilePolicy ? -1 : undefined}
              className="mt-6 scroll-mt-4 policy-section"
            >
              <h2 className="t-h3 text-ink">{heading}</h2>
              <p className="t-body text-ink-2 mt-2">{body}</p>
            </section>
          );
        })}
        <p className="t-body mt-6 policy-contact">
          Contact: <a className="text-cta-text underline" href={"mailto:" + CONTACT_EMAIL}>{CONTACT_EMAIL}</a>
        </p>
        <nav aria-label="Legal policies" className="flex flex-wrap gap-4 mt-8 border-t border-line pt-4 policy-links">
          {LEGAL_LINKS.map(({ to, label }) => (
            <Link key={to} to={to} aria-current={to === "/" + page ? "page" : undefined} className="t-label text-cta-text hover:underline">{label}</Link>
          ))}
        </nav>
      </main>
    </div>
  );
}

