import React from "react";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import googleMark from "@/assets/shared-controls/google.svg";

const previewTabs = [
  { label: "Home", icon: "clann-icon-home" },
  { label: "Search", icon: "clann-icon-search" },
  { label: "Saved", icon: "clann-icon-saved" },
];

const NavigationPreview = ({ compact = false }) => (
  <Tabs defaultValue="Home">
    <TabsList
      aria-label={compact ? "Compact navigation preview" : "Full navigation preview"}
      className={cn("clann-nav-strip w-full", compact && "clann-nav-compact")}
    >
      {previewTabs.map(({ label, icon }) => (
        <TabsTrigger key={label} value={label} className="clann-nav-tab">
          <span className={cn("clann-mobile-icon", icon)} aria-hidden="true" />
          <span className="clann-nav-label">{label}</span>
        </TabsTrigger>
      ))}
    </TabsList>
    {previewTabs.map(({ label }) => (
      <TabsContent key={label} value={label} className="sr-only">{label} selected</TabsContent>
    ))}
  </Tabs>
);

const MobileLightControlPreview = () => (
  <section className="clann-controls-preview mx-auto max-w-md space-y-6 px-1" aria-labelledby="mobile-light-controls">
    <h2 id="mobile-light-controls" className="t-h1 text-ink">Mobile light controls</h2>

    <div className="space-y-2">
      <h3 className="t-h2 text-ink">Typography</h3>
      <p className="clann-event-heading t-h1">A course in Mughal history</p>
      <p className="t-body text-ink-2">Be Vietnam for buttons, inputs and supporting text.</p>
    </div>

    <div className="space-y-2">
      <h3 className="t-h2 text-ink">Buttons</h3>
      <Button type="button" mobileStyle="browse" className="w-full">Browse all events</Button>
      <Button type="button" mobileStyle="organizer">
        Submit your event details
        <span className="clann-mobile-icon clann-icon-organizer" aria-hidden="true" />
      </Button>
      <Button type="button" mobileStyle="register" className="w-full">
        <span className="clann-mobile-icon clann-icon-lightning" aria-hidden="true" /> Register Now
      </Button>
      <Button type="button" variant="secondary" mobileStyle="save" className="w-full">
        <span className="clann-mobile-icon clann-icon-bookmark" aria-hidden="true" /> Save &amp; Remind
      </Button>
      <Button type="button" variant="secondary" mobileStyle="google" className="w-full">
        <img src={googleMark} alt="" width="16" height="16" /> Sign In With Google
      </Button>
    </div>

    <div className="space-y-2">
      <h3 className="t-h2 text-ink">Inputs</h3>
      <FormField label="Email address or phone" labelClassName="sr-only">
        <Input className="clann-preview-contact" placeholder="Email Address / Phone" />
      </FormField>
      <div className="relative">
        <span className="clann-mobile-icon clann-icon-search-field pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-disabled" aria-hidden="true" />
        <Input mobileStyle="search" className="pl-12 pr-12" placeholder="CLN..." aria-label="Search saved events example" />
        <span className="clann-mobile-icon clann-icon-sliders pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-disabled" aria-hidden="true" />
      </div>
    </div>

    <div className="space-y-2">
      <h3 className="t-h2 text-ink">Chips</h3>
      <div className="flex flex-wrap items-center gap-2">
        <span className="clann-chip-category inline-flex items-center px-3">Workshop</span>
        <span className="clann-chip-audience inline-flex items-center px-3">Students</span>
        <span className="clann-chip-audience inline-flex items-center px-3">Beginner Designers</span>
      </div>
    </div>

    <div className="space-y-2">
      <h3 className="t-h2 text-ink">Navigation tabs</h3>
      <NavigationPreview />
      <NavigationPreview compact />
    </div>
  </section>
);

export default MobileLightControlPreview;
