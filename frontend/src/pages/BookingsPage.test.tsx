import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { makeBooking, mockFetch, PAST } from "../test/fixtures";
import { BookingsPage } from "./BookingsPage";

const renderPage = () =>
  render(
    <MemoryRouter>
      <BookingsPage />
    </MemoryRouter>,
  );

describe("BookingsPage", () => {
  it("shows an empty state with a link to events", async () => {
    mockFetch({ body: { bookings: [] } });
    renderPage();

    expect(await screen.findByText("No bookings yet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See what's on" })).toHaveAttribute("href", "/");
  });

  it("offers Cancel only on bookings that can still be cancelled", async () => {
    const upcoming = makeBooking({ id: 1 });
    const cancelled = makeBooking({ id: 2, status: "cancelled" });
    const past = makeBooking({ id: 3, event: { ...makeBooking().event, startsAt: PAST } });
    mockFetch({ body: { bookings: [upcoming, cancelled, past] } });
    renderPage();

    const first = await screen.findByRole("article", { name: /Booking 1:/ });
    expect(within(first).getByRole("button", { name: "Cancel booking" })).toBeInTheDocument();
    expect(within(screen.getByRole("article", { name: /Booking 2:/ })).queryByRole("button")).toBeNull();
    expect(within(screen.getByRole("article", { name: /Booking 3:/ })).queryByRole("button")).toBeNull();
  });

  it("asks for confirmation, cancels, and moves the booking to history", async () => {
    const booking = makeBooking({ id: 7 });
    const fetchMock = mockFetch(
      { body: { bookings: [booking] } },
      { body: { booking: { ...booking, status: "cancelled", cancelledAt: "2098-12-02T10:00:00.000Z" } } },
    );
    renderPage();

    await userEvent.click(await screen.findByRole("button", { name: "Cancel booking" }));
    await userEvent.click(screen.getByRole("button", { name: "Yes, cancel" }));

    expect(fetchMock.mock.calls[1][0]).toBe("/api/bookings/7/cancel");
    expect(await screen.findByText("Cancelled")).toBeInTheDocument();
    expect(screen.getByText("Coming up · 0")).toBeInTheDocument();
  });

  it("shows an error with a retry when loading fails", async () => {
    mockFetch({ status: 500, body: { error: { message: "Something went wrong on our side" } } });
    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent("Something went wrong on our side");
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
