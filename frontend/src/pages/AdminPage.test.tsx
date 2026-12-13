import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { makeEvent, mockFetch } from "../test/fixtures";
import { AdminPage } from "./AdminPage";

describe("AdminPage", () => {
  it("lists every event including past ones", async () => {
    const fetchMock = mockFetch({ body: { events: [makeEvent()] } });
    render(<AdminPage />);

    expect(await screen.findByText("Monsoon Jazz Night")).toBeInTheDocument();
    expect(fetchMock.mock.calls[0][0]).toBe("/api/events?includePast=true");
  });

  it("adds seats to an event", async () => {
    const fetchMock = mockFetch(
      { body: { events: [makeEvent({ seatsAvailable: 5 })] } },
      { body: { event: makeEvent({ seatsAvailable: 55 }) } },
    );
    render(<AdminPage />);

    await userEvent.click(await screen.findByRole("button", { name: "Add seats to Monsoon Jazz Night" }));
    await userEvent.type(screen.getByLabelText("Seats to add"), "50");
    await userEvent.click(screen.getByRole("button", { name: "Add seats" }));

    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ seats: 50 });
    expect(await screen.findByText("Monsoon Jazz Night now has 55 seats.")).toBeInTheDocument();
  });

  it("shows a duplicate-code error from the API on the form", async () => {
    mockFetch(
      { body: { events: [] } },
      { status: 409, body: { error: { message: 'An event with code "JAZZ-MUM" already exists' } } },
    );
    render(<AdminPage />);

    await userEvent.click(await screen.findByRole("button", { name: "Add an event" }));
    await userEvent.type(screen.getByLabelText("Code"), "JAZZ-MUM");
    await userEvent.type(screen.getByLabelText("Event name"), "Another jazz night");
    await userEvent.type(screen.getByLabelText("Venue"), "NCPA, Mumbai");
    await userEvent.type(screen.getByLabelText("Date and time"), "2099-03-01T19:30");
    await userEvent.type(screen.getByLabelText("Ticket price (₹)"), "600");
    await userEvent.type(screen.getByLabelText("Seats available"), "100");
    await userEvent.click(screen.getByRole("button", { name: "Add event" }));

    expect(await screen.findByRole("alert")).toHaveTextContent('An event with code "JAZZ-MUM" already exists');
  });

  it("deletes an event after confirmation", async () => {
    mockFetch({ body: { events: [makeEvent()] } }, { status: 204 });
    render(<AdminPage />);

    await userEvent.click(await screen.findByRole("button", { name: "Delete Monsoon Jazz Night" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete event" }));

    expect(await screen.findByText("Deleted Monsoon Jazz Night.")).toBeInTheDocument();
    expect(screen.getByText("No events yet")).toBeInTheDocument();
  });
});
