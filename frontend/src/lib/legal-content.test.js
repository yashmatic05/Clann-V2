import React from "react";
import { createRoot } from "react-dom/client";
import { act } from "react";
jest.mock("react-router-dom", () => ({ Link: ({ to, children, ...props }) => <a href={to} {...props}>{children}</a> }), { virtual: true });
import LegalAcknowledgement from "@/components/LegalAcknowledgement";
import { LEGAL_LINKS, LEGAL_PAGES, NOTICE_VERSION } from "@/lib/legal-content";

test("all public policy links have corresponding content and the same notice version", () => {
  expect(LEGAL_LINKS.map(({ to }) => to)).toEqual(["/privacy", "/terms", "/cookies", "/refunds"]);
  for (const { to } of LEGAL_LINKS) {
    const page = LEGAL_PAGES[to.slice(1)];
    expect(page.title).toBeTruthy();
    expect(page.sections.length).toBeGreaterThan(1);
  }
  expect(NOTICE_VERSION).toMatch(/^\d{4}-\d{2}-\d{2}$/);
});

test("notice checkbox starts unchecked and exposes real policy links", async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const div = document.createElement("div");
  document.body.appendChild(div);
  const root = createRoot(div);
  const onChange = jest.fn();
  await act(async () => {
    root.render(<LegalAcknowledgement id="test-notice" checked={false} onChange={onChange} terms>I acknowledge the</LegalAcknowledgement>);
  });
  const checkbox = div.querySelector("input");
  expect(checkbox.checked).toBe(false);
  expect(checkbox.required).toBe(true);
  expect(div.querySelector("label").htmlFor).toBe("test-notice");
  expect(Array.from(div.querySelectorAll("a")).map(a => a.getAttribute("href"))).toEqual(["/privacy", "/terms"]);
  await act(async () => { checkbox.click(); });
  expect(onChange).toHaveBeenCalledWith(true);
  await act(async () => root.unmount());
  div.remove();
});

