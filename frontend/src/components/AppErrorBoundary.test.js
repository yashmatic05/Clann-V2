import React, { act } from "react";
import { createRoot } from "react-dom/client";
import AppErrorBoundary from "./AppErrorBoundary";
import { reportCrash } from "@/lib/crash-reporting";

jest.mock("@/lib/crash-reporting", () => ({ reportCrash: jest.fn() }));

let root;
let container;
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  jest.clearAllMocks();
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  jest.restoreAllMocks();
});

function Broken() {
  throw new Error("private-fixture-token");
}

test("healthy children render without reporting", async () => {
  await act(async () => root.render(<AppErrorBoundary><p>Catalogue</p></AppErrorBoundary>));
  expect(container.textContent).toContain("Catalogue");
  expect(reportCrash).not.toHaveBeenCalled();
});

test("crash fallback is usable and never renders exception details", async () => {
  jest.spyOn(console, "error").mockImplementation(() => {});
  await act(async () => root.render(<AppErrorBoundary><Broken /></AppErrorBoundary>));
  expect(container.querySelector('[role="alert"]').textContent).toContain("Something went wrong");
  expect(container.textContent).not.toContain("private-fixture-token");
  expect(container.querySelector('a[href="/"]')).not.toBeNull();
  expect(container.querySelector("button").textContent).toContain("Reload page");
  expect(reportCrash).toHaveBeenCalledWith("render");
});
