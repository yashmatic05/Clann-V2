import React from "react";
import { Link } from "react-router-dom";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import "./MobileBrowseEventsLink.css";

const MobileBrowseEventsLink = () => (
  <Link to="/events" className={cn(buttonVariants({ variant: "primary", size: "md", mobileStyle: "browse" }), "clann-mobile-light home-browse-events")}>
    <span className="t-clann-body">Browse all events</span>
  </Link>
);

export default MobileBrowseEventsLink;
