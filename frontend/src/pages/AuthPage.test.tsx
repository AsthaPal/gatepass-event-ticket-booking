import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it } from "vitest";
import { AuthProvider } from "../lib/auth";
import { mockFetch } from "../test/fixtures";
import { AuthPage } from "./AuthPage";

const renderAt = (mode: "login" | "register") =>
  render(
    <MemoryRouter initialEntries={[`/${mode}`]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route path="/" element={<p>Home page</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );

describe("AuthPage", () => {
  it("shows field errors without calling the API when the form is empty", async () => {
    const fetchMock = mockFetch();
    renderAt("register");

    await userEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(screen.getByLabelText("Full name")).toHaveAccessibleDescription("Enter your name");
    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription("Enter a valid email address");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("signs in, stores the token and goes to the home page", async () => {
    mockFetch({ body: { token: "tok", user: { id: 1, name: "Riya", email: "r@x.com", role: "user" } } });
    renderAt("login");

    await userEvent.type(screen.getByLabelText("Email"), "r@x.com");
    await userEvent.type(screen.getByLabelText("Password"), "secret-pass");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Home page")).toBeInTheDocument();
    expect(localStorage.getItem("gatepass.token")).toBe("tok");
  });

  it("shows the API message for wrong credentials", async () => {
    mockFetch({ status: 401, body: { error: { message: "Email or password is incorrect" } } });
    renderAt("login");

    await userEvent.type(screen.getByLabelText("Email"), "r@x.com");
    await userEvent.type(screen.getByLabelText("Password"), "nope");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Email or password is incorrect");
  });

  it("puts server-side field errors next to the field", async () => {
    mockFetch({
      status: 409,
      body: { error: { message: "That email is already registered. Try signing in instead." } },
    });
    renderAt("register");

    await userEvent.type(screen.getByLabelText("Full name"), "Riya Sharma");
    await userEvent.type(screen.getByLabelText("Email"), "taken@x.com");
    await userEvent.type(screen.getByLabelText("Password"), "long-enough");
    await userEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/already registered/);
  });
});
