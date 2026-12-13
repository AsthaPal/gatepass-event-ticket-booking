import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { makeEvent, PAST } from "../test/fixtures";
import { EventStub } from "./EventStub";

describe("EventStub", () => {
  it("shows the event details", () => {
    render(<EventStub event={makeEvent()} onBook={() => {}} />);

    expect(screen.getByRole("heading", { name: "Monsoon Jazz Night" })).toBeInTheDocument();
    expect(screen.getByText(/Blue Frog, Mumbai/)).toBeInTheDocument();
    expect(screen.getByText("₹799.5")).toBeInTheDocument();
    expect(screen.getByText("5 seats left")).toBeInTheDocument();
  });

  it("calls onBook with the event when Book is pressed", async () => {
    const onBook = vi.fn();
    const event = makeEvent();
    render(<EventStub event={event} onBook={onBook} />);

    await userEvent.click(screen.getByRole("button", { name: /book tickets for monsoon jazz night/i }));

    expect(onBook).toHaveBeenCalledWith(event);
  });

  it("disables Book when the event is sold out", () => {
    render(<EventStub event={makeEvent({ seatsAvailable: 0 })} onBook={() => {}} />);
    const button = screen.getByRole("button", { name: /sold out/i });
    expect(button).toBeDisabled();
  });

  it("disables Book when the event has already started", () => {
    render(<EventStub event={makeEvent({ startsAt: PAST })} onBook={() => {}} />);
    expect(screen.getByRole("button", { name: /already started/i })).toBeDisabled();
  });
});
