import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { makeBooking, makeEvent, mockFetch } from "../test/fixtures";
import { BookingDialog } from "./BookingDialog";

const renderDialog = (seats = 3, onBooked = vi.fn()) => {
  render(
    <MemoryRouter>
      <BookingDialog event={makeEvent({ seatsAvailable: seats, price: 500 })} onClose={() => {}} onBooked={onBooked} />
    </MemoryRouter>,
  );
  return { onBooked };
};

describe("BookingDialog", () => {
  it("starts at one ticket and updates the total as the count changes", async () => {
    renderDialog();
    expect(screen.getByTestId("total")).toHaveTextContent("₹500");

    await userEvent.click(screen.getByRole("button", { name: "One ticket more" }));

    expect(screen.getByRole("spinbutton")).toHaveValue(2);
    expect(screen.getByTestId("total")).toHaveTextContent("₹1,000");
  });

  it("never goes below one or above the seats left", async () => {
    renderDialog(2);
    const fewer = screen.getByRole("button", { name: "One ticket fewer" });
    const more = screen.getByRole("button", { name: "One ticket more" });

    expect(fewer).toBeDisabled();
    await userEvent.click(more);
    expect(more).toBeDisabled();
    expect(screen.getByRole("spinbutton")).toHaveValue(2);
  });

  it("books the chosen number of tickets and shows a confirmation", async () => {
    const fetchMock = mockFetch({ status: 201, body: { booking: makeBooking({ id: 42, tickets: 2, totalPrice: 1000 }) } });
    const { onBooked } = renderDialog();

    await userEvent.click(screen.getByRole("button", { name: "One ticket more" }));
    await userEvent.click(screen.getByRole("button", { name: "Book 2 tickets" }));

    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ tickets: 2 });
    expect(await screen.findByText("You're in.")).toBeInTheDocument();
    expect(screen.getByText("#42")).toBeInTheDocument();
    expect(onBooked).toHaveBeenCalled();
  });

  it("shows the server's reason when booking fails", async () => {
    mockFetch({ status: 409, body: { error: { message: "Only 1 seat is left for this event" } } });
    renderDialog();

    await userEvent.click(screen.getByRole("button", { name: "Book 1 ticket" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Only 1 seat is left for this event");
  });
});
