import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { api } from "@/lib/api";
import { eventDateDay, todayIST } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import BottomTabBar from "@/components/BottomTabBar";
import CompactEventCard from "@/components/CompactEventCard";
import WhatsAppReminderBar from "@/components/WhatsAppReminderBar";
import MobileBrowseEventsLink from "@/components/MobileBrowseEventsLink";
import Footer from "@/components/Footer";
import hostArt from "@/assets/shared-controls/profile-host.svg";
import settingsArt from "@/assets/shared-controls/profile-settings.svg";
import { OrganizerSubmission } from "./OrganizerSubmit";
import "./MobileProfile.css";

const primary = buttonVariants({ variant: "primary", size: "md", mobileStyle: "browse" });

export default function MobileProfile({ user, saved, applications, onSettings, onApplicationSubmitted }) {
  const { hash } = useLocation();
  const showOrganizer = hash === "#submit-event";
  const [submissionId, setSubmissionId] = useState("");
  const [registered, setRegistered] = useState(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [showApplications, setShowApplications] = useState(false);
  const [showAllEvents, setShowAllEvents] = useState(false);
  const [lookup, setLookup] = useState(null);
  const [checking, setChecking] = useState(false);
  const today = todayIST();
  const upcoming = (registered ?? []).filter((event) => {
    const day = eventDateDay(event.event_date);
    return day && day >= today;
  });
  const interests = Array.isArray(user.interests)
    ? user.interests.filter((interest) => typeof interest === "string" && interest.trim())
    : [];
  const savedIds = new Set(saved.map((event) => event.event_id));

  useEffect(() => {
    let active = true;
    api.get("/registered")
      .then(({ data }) => { if (active) setRegistered(data); })
      .catch(() => { if (active) setLoadFailed(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (hash === "#submit-event" || hash === "#submission-status") {
      document.getElementById(hash.slice(1))?.scrollIntoView();
    }
  }, [hash]);

  const checkSubmission = async (event) => {
    event.preventDefault();
    const id = submissionId.trim();
    if (!id || checking) return;
    setChecking(true);
    setLookup(null);
    try {
      const { data } = await api.post(`/submissions/${encodeURIComponent(id)}/status`, { email: user.email });
      setLookup({ submission: data });
    } catch (error) {
      setLookup({ error: error.response?.status === 404
        ? "No submission with that ID was found for your account."
        : "Could not check status. Please try again." });
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="clann-mobile-light mobile-profile">
      <main className="mobile-profile-stack">
        <header className="mobile-profile-top">
          <h1 className="t-clann-page-title">Profile</h1>
          <button type="button" className={cn(buttonVariants({ variant: "tertiary", size: "icon" }), "mobile-profile-settings")} aria-label="Account settings" onClick={onSettings}>
            <img src={settingsArt} alt="" />
          </button>
        </header>

        <section data-testid="profile-card" className="mobile-profile-account">
          <div className="mobile-profile-identity">
            <div className="mobile-profile-avatar t-clann-page-title">
              {user.picture ? <img src={user.picture} alt="" /> : (user.name?.[0]?.toUpperCase() || "U")}
            </div>
            <div className="mobile-profile-person">
              {user.clann_id && <p className="t-clann-section-title mobile-profile-id">{user.clann_id}</p>}
              <h2 className="t-clann-body">{user.name}</h2>
              {user.bio && <p className="t-clann-meta-italic">{user.bio}</p>}
              <p className="t-clann-caption">{user.role || "Attendee"}</p>
              {user.org_name && <p className="t-clann-caption">{user.org_name}</p>}
            </div>
          </div>
          <div className="mobile-profile-interests">
            <h2 className="t-clann-body">Interest</h2>
            {interests.length ? <ul>{interests.map((interest, index) => <li key={index} className="t-clann-caption">{interest}</li>)}</ul> : <p className="t-clann-caption">No interests added yet.</p>}
          </div>
        </section>

        <section className="mobile-profile-communities">
          <h2 className="t-clann-body">Communities you follow</h2>
          <p className="t-clann-caption mobile-profile-community-state">Coming soon</p>
        </section>

        <section className="mobile-profile-panel mobile-profile-verification">
          <div className="mobile-profile-verify-copy">
            <div>
              <p className="t-clann-ui mobile-profile-accent">Just 2 steps</p>
              <h2 className="t-clann-body">Get your verified badge</h2>
              <p className="mobile-profile-small">Verification is coming soon.</p>
            </div>
            <button type="button" disabled className={cn(primary, "mobile-profile-action")}><span className="t-clann-body">Get Now</span></button>
          </div>
          <WhatsAppReminderBar testid="profile-whatsapp-reminder" mobileLightHome />
        </section>

        <section className="mobile-profile-panel mobile-profile-host">
          <div>
            <h2 className="t-clann-body">Host your event with CLANN?</h2>
            <p className="mobile-profile-small">Add your event details. Our team will review it before it goes live.</p>
            <Link to={showOrganizer ? "/profile#submission-status" : "/profile#submit-event"} aria-expanded={showOrganizer} className={cn(primary, "mobile-profile-action")}><span className="t-clann-body">{showOrganizer ? "Close Event Form" : "Submit Your Event"}</span></Link>
          </div>
          <img src={hostArt} alt="" />
        </section>

        {showOrganizer && (
          <section id="submit-event" className="mobile-profile-panel mobile-profile-submit-event">
            <OrganizerSubmission embedded accountEmail={user.email} onSubmitted={(submission) => {
              onApplicationSubmitted(submission);
              setSubmissionId(submission.submission_id);
              setLookup({ submission });
            }} />
          </section>
        )}

        <section id="submission-status" className="mobile-profile-panel mobile-profile-submissions">
          <form onSubmit={checkSubmission}>
            <h2 className="t-clann-body">Your event application status</h2>
            <Input aria-label="Submission ID" className="t-clann-caption" value={submissionId} disabled={checking} onChange={(event) => { setSubmissionId(event.target.value); setLookup(null); }} placeholder="Type Your Submission Id Code...." required />
            <p className="mobile-profile-hint">We emailed your submission ID when you submitted.</p>
            <button className={cn(primary, "mobile-profile-action")} type="submit" disabled={checking}><span className="t-clann-body">{checking ? "Checking…" : "Check My Submission"}</span></button>
          </form>
          {lookup && (
            <div className="mobile-profile-lookup t-clann-caption" role="status">
              {lookup.error || <>
                <p><strong>{lookup.submission.title}</strong> · {lookup.submission.status}</p>
                {lookup.submission.reject_reason && <p>{lookup.submission.reject_reason}</p>}
                {lookup.submission.admin_note && <p>{lookup.submission.admin_note}</p>}
                {lookup.submission.status === "approved" && lookup.submission.created_event_id && <Link className="mobile-profile-link" to={`/event/${lookup.submission.created_event_id}`}>View your live event</Link>}
              </>}
            </div>
          )}
          <button type="button" aria-expanded={showApplications} onClick={() => setShowApplications(!showApplications)} className={cn(buttonVariants({ variant: "tertiary", size: "sm" }), "mobile-profile-link")}><span className="t-clann-caption">View all applications</span></button>
          {showApplications && (applications.length ? (
            <ul className="mobile-profile-list t-clann-caption">{applications.map((item) => (
              <li key={item.submission_id}><strong>{item.title}</strong> · {item.status}</li>
            ))}</ul>
          ) : <p className="t-clann-caption">No applications yet.</p>)}
        </section>

        <section className="mobile-profile-events">
          <div className="mobile-profile-section-heading">
            <h2 className="t-clann-section-title">Upcoming Registered events</h2>
            {upcoming.length > 1 && <button type="button" aria-expanded={showAllEvents} className={cn(buttonVariants({ variant: "tertiary", size: "sm" }), "mobile-profile-link")} onClick={() => setShowAllEvents(!showAllEvents)}><span className="t-clann-caption">{showAllEvents ? "Show less" : "View all"}</span></button>}
          </div>
          {upcoming.length ? (
            <div className={cn("mobile-profile-rail", showAllEvents && "mobile-profile-rail-expanded")} tabIndex={0} role="region" aria-label="Upcoming registered events">
              {upcoming.map((event, index) => <CompactEventCard key={event.event_id} event={event} index={index} variant="ticket" workshopDeadline initialSaved={savedIds.has(event.event_id)} />)}
            </div>
          ) : <p className="t-clann-caption">{loadFailed ? "Could not load registered events." : registered === null ? "Loading registered events…" : "No upcoming registered events yet."}</p>}
        </section>
        <section className="mobile-profile-events">
          <h2 className="t-clann-section-title">Past Attended events</h2>
          <p className="t-clann-caption">Attendance history is coming soon.</p>
        </section>

        <section className="mobile-profile-personal">
          <h2 className="t-clann-body">My Adresses</h2>
          <p className="mobile-profile-small">Saved addresses are coming soon.</p>
        </section>
        <hr className="mobile-profile-divider" />
        <section className="mobile-profile-personal mobile-profile-social">
          <h2 className="t-clann-body">Connected social apps</h2>
          <p className="mobile-profile-small">Social connections are coming soon.</p>
        </section>
      </main>
      <MobileBrowseEventsLink />
      <Footer mobileLightHome />
      <BottomTabBar />
    </div>
  );
}
