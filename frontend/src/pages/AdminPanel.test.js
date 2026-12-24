import React, { act } from "react";
import { createRoot } from "react-dom/client";
import AdminPanel from "./AdminPanel";
import { api } from "@/lib/api";

const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
  Link: ({ to, children, ...props }) => <a href={to} {...props}>{children}</a>,
}), { virtual: true });
jest.mock("@/lib/api", () => ({ api: { get: jest.fn() } }));
jest.mock("@/components/ThemeToggle", () => () => null);

let container;
let root;
const paths = ["/admin/stats", "/events", "/admin/feedback", "/admin/submissions", "/homepage-categories"];

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  global.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  api.get.mockImplementation(async path => ({
    data: path === "/admin/stats" ? { total_events: 7, total_users: 3, total_organizers: 1 } : [],
  }));
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  localStorage.clear();
});

async function mount() {
  await act(async () => root.render(<AdminPanel />));
}

test("authenticated admin loads each resource once across state updates", async () => {
  localStorage.setItem("clann_admin_token", "fixture-token");
  await mount();
  expect(api.get.mock.calls.map(([path]) => path)).toEqual(paths);
  expect(container.querySelector('[data-testid="stat-events"]').textContent).toContain("7");
  expect(mockNavigate).not.toHaveBeenCalled();
});

test("missing admin token redirects without protected requests", async () => {
  await mount();
  expect(mockNavigate).toHaveBeenCalledWith("/admin-clann-secret");
  expect(api.get).not.toHaveBeenCalled();
});

test("server-rejected admin token is cleared and redirects to login", async () => {
  localStorage.setItem("clann_admin_token", "expired-fixture");
  api.get.mockImplementation(async path => {
    if (path === "/admin/stats") throw { response: { status: 401 } };
    return { data: [] };
  });
  await mount();
  expect(localStorage.getItem("clann_admin_token")).toBeNull();
  expect(mockNavigate).toHaveBeenCalledWith("/admin-clann-secret");
});
