import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { App } from "./App";
import { AuthProvider } from "./lib/auth";
import { mockFetch } from "./test/fixtures";

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );

const user = { id: 1, name: "Riya Sharma", email: "r@x.com", role: "user" };
const admin = { ...user, name: "Box Office", role: "admin" };

describe("App routing", () => {
  it("sends signed-out visitors to the sign-in page", async () => {
    renderAt("/bookings");
    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
  });

  it("shows the footer credit on every page", () => {
    renderAt("/login");
    expect(screen.getByRole("contentinfo")).toHaveTextContent("Built by Astha Kumari");
  });

  it("restores a saved session and hides admin links from regular users", async () => {
    localStorage.setItem("gatepass.token", "tok");
    mockFetch({ body: { user } }, { body: { events: [] } });
    renderAt("/");

    expect(await screen.findByText("Riya Sharma")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Manage events" })).toBeNull();
  });

  it("keeps regular users out of the admin page", async () => {
    localStorage.setItem("gatepass.token", "tok");
    mockFetch({ body: { user } }, { body: { events: [] } });
    renderAt("/admin");

    expect(await screen.findByRole("heading", { name: "What's on" })).toBeInTheDocument();
  });

  it("lets admins open Manage events", async () => {
    localStorage.setItem("gatepass.token", "tok");
    mockFetch({ body: { user: admin } }, { body: { events: [] } });
    renderAt("/admin");

    expect(await screen.findByRole("heading", { name: "Manage events" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Manage events" })).toBeInTheDocument();
  });

  it("drops an expired token and asks the user to sign in", async () => {
    localStorage.setItem("gatepass.token", "old");
    mockFetch({ status: 401, body: { error: { message: "Your session has expired. Please sign in again." } } });
    renderAt("/");

    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    expect(localStorage.getItem("gatepass.token")).toBeNull();
  });

  it("signs out from the header", async () => {
    localStorage.setItem("gatepass.token", "tok");
    mockFetch({ body: { user } }, { body: { events: [] } });
    renderAt("/");

    await userEvent.click(await screen.findByRole("button", { name: "Sign out" }));

    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    expect(localStorage.getItem("gatepass.token")).toBeNull();
  });

  it("shows a not-found message for unknown pages", () => {
    renderAt("/nope");
    expect(screen.getByText("That page doesn't exist")).toBeInTheDocument();
  });
});
