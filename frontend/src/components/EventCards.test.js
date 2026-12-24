import React, {act} from "react";
import {createRoot} from "react-dom/client";
import EventCard from "./EventCard";
import CompactEventCard from "./CompactEventCard";
import {api} from "@/lib/api";
jest.mock("react-router-dom", () => ({
  useNavigate: () => jest.fn(),
  Link: ({to, children, ...props}) => <a href={to} {...props}>{children}</a>
}), {virtual: true});
jest.mock("@/context/AuthContext", () => ({useAuth: () => ({user: {user_id:"fixture"}})}));
jest.mock("@/lib/api", () => ({api: {post: jest.fn().mockResolvedValue({}), delete: jest.fn().mockResolvedValue({})}}));
jest.mock("sonner", () => ({toast:{success:jest.fn(),error:jest.fn()}}));
const event = {event_id:"evt_fixture01",title:"Fixture workshop",category:"Workshop",mode:"Online",event_date:"2099-01-01",city:"Delhi"};
global.IS_REACT_ACT_ENVIRONMENT = true;
test.each([EventCard, CompactEventCard])("cards keep controls separate from navigation", async (Card) => {
  const div = document.createElement("div");
  document.body.appendChild(div);
  const root = createRoot(div);
  try {
    await act(async () => root.render(<Card event={event}/>));
    const article = div.querySelector("article");
    expect(article).not.toBeNull();
    expect(article.querySelector("a button")).toBeNull();
    expect(article.querySelector("a").getAttribute("href")).toBe("/event/evt_fixture01");
    const save = article.querySelector('button[aria-label="Save event"]');
    expect(save.getAttribute("aria-pressed")).toBe("false");
    await act(async () => save.click());
    expect(api.post).toHaveBeenCalledWith("/events/evt_fixture01/save");
    expect(save.getAttribute("aria-pressed")).toBe("true");
    expect([...article.querySelectorAll("button")].find(b=>b.textContent.includes("Register")).disabled).toBe(true);
  } finally {
    await act(async () => root.unmount());
    div.remove();
  }
});
