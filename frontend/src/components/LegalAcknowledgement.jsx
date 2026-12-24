import React from "react";
import { Link } from "react-router-dom";

export default function LegalAcknowledgement({ id, checked, onChange, children, terms = false }) {
  return (
    <div className="flex items-start gap-3 t-caption text-ink-2">
      <input type="checkbox" id={id} checked={checked} onChange={(event) => onChange(event.target.checked)}
        required className="h-4 w-4 shrink-0 mt-1" />
      <div>
        <label htmlFor={id}>{children}</label>{" "}
        <Link to="/privacy" target="_blank" rel="noopener noreferrer" className="text-cta-text underline">Privacy Policy</Link>
        {terms && <> and <Link to="/terms" target="_blank" rel="noopener noreferrer" className="text-cta-text underline">Terms and Conditions</Link></>}.
      </div>
    </div>
  );
}
