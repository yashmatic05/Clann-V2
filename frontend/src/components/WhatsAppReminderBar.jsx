import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Switch } from "@/components/ui/switch";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import WhatsAppIcon from "@/components/WhatsAppIcon";
import "./WhatsAppReminderBar.css";

const WhatsAppReminderBar = ({ testid = "whatsapp-reminder-bar", mobileLightHome = false }) => {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const enabled = !!user?.whatsapp_reminder_enabled;
  const [busy, setBusy] = useState(false);

  const onToggle = async (v) => {
    if (!user) {
      toast.error("Sign up to enable reminders");
      navigate("/auth");
      return;
    }
    setBusy(true);
    try {
      await api.post("/auth/whatsapp-toggle", { enabled: v });
      setUser({ ...user, whatsapp_reminder_enabled: v });
      toast.success(v ? "Reminder preference saved" : "Reminder preference off");
    } catch { toast.error("Could not update"); }
    setBusy(false);
  };

  return <WhatsAppReminderPanel testid={testid} mobileLightHome={mobileLightHome} enabled={enabled} busy={busy} onToggle={onToggle} />;
};

export const WhatsAppReminderPanel = ({ testid, mobileLightHome, enabled, busy, onToggle, switchTestId }) => {
  // Only opted-in instances carry the mobile-light scope. All
  // other callers retain the legacy layout; the switch and its handler are
  // shared, so there is no second preference state or delivery workflow.
  const scopeClass = mobileLightHome
    ? " clann-mobile-light whatsapp-reminder-bar--light-home"
    : "";

  return (
    <div
      className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6${scopeClass}`}
      data-testid={testid}
    >
      {/* R1/R5: flat surface + border, no translucent panel, no shadow in a card-like bar. */}
      <div className="bg-surface border border-line rounded-lg px-4 sm:px-6 py-4 flex items-center gap-4 whatsapp-reminder-bar__inner">
        {/* Non-opted-in callers keep the original direct SVG child. The opted-in
            wrapper is display:contents outside the variant, so it cannot alter
            the legacy flex layout there either. */}
        {mobileLightHome ? (
          <span className="whatsapp-reminder-bar__icon">
            <WhatsAppIcon size={32} />
          </span>
        ) : (
          <WhatsAppIcon size={32} />
        )}
        {/* Mobile-light decorative badge — the supplied 24×24 Figma WhatsApp SVG,
            rendered locally and untouched; decorative (empty alt, aria-hidden). */}
        <span
          className="whatsapp-reminder-bar__badge shrink-0"
          data-testid="mobile-home-reminder-badge"
          aria-hidden="true"
        >
          <img
            src="/brand/redesign/home-reminder/whatsapp-outline.svg"
            alt=""
            className="whatsapp-reminder-bar__badge-icon"
          />
        </span>
        {/* Both copy blocks stay in the DOM; the scoped stylesheet selects one.
            This keeps the legacy caller's copy and markup available unchanged. */}
        <div className="flex-1 min-w-0 whatsapp-reminder-bar__legacy-copy">
          <p className="t-h3 text-ink">WhatsApp reminder preference</p>
          <p className="t-caption text-ink-muted mt-1">Preference only; messages are not being sent yet.</p>
        </div>
        <div className="flex-1 min-w-0 whatsapp-reminder-bar__light-copy">
          <p className="t-clann-body text-clann-ink">Never miss a deadline.</p>
          <p className="t-clann-caption text-clann-ink-muted mt-1">WhatsApp messages aren't sent yet.</p>
        </div>
        {/* R2: orange is never used for a control's on-state — the shared Switch
            paints the selected token when checked, so no override is passed here.
            The Home variant supplies a stable accessible name; other callers keep
            the existing role and behaviour unchanged. */}
        <Switch
          data-testid={switchTestId || `${testid}-switch`}
          checked={enabled}
          disabled={busy}
          onCheckedChange={onToggle}
          aria-label={mobileLightHome ? "WhatsApp reminder preference" : undefined}
        />
      </div>
    </div>
  );
};

export default WhatsAppReminderBar;
