
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { makeBooking, makeEvent, mockFetch } from "../test/fixtures";
import { AuthProvider } from "../lib/auth";
import { EventsPage } from "./EventsPage";

const renderPage = () =>
  render(
    <MemoryRouter>
      <AuthProvider>
        <EventsPage />
      </AuthProvider>
    </MemoryRouter>,
  );

const urlOf = (call: unknown[]) => new URL(String(call[0]), "http://x");

describe("EventsPage", () => {
  it("loads and lists upcoming events", async () => {
    mockFetch({
      body: {
        events: [
          makeEvent(),
          makeEvent({ id: 2, code: "PLAY-1", name: "Tughlaq" }),
        ],
      },
    });

    renderPage();

    expect(
      await screen.findByRole("heading", { name: "Tughlaq" }),
    ).toBeInTheDocument();

    expect(screen.getByText("2 events coming up")).toBeInTheDocument();
  });

  it("searches by text when the form is submitted", async () => {
    const fetchMock = mockFetch(
      { body: { events: [makeEvent()] } },
      { body: { events: [] } },
    );

    renderPage();
    await screen.findByText("1 event coming up");

    await userEvent.type(screen.getByRole("searchbox"), "goa");
    await userEvent.click(screen.getByRole("button", { name: "Search" }));

    expect(
      await screen.findByText("Nothing matches those filters"),
    ).toBeInTheDocument();

    expect(urlOf(fetchMock.mock.calls[1]).searchParams.get("q")).toBe("goa");
  });

  it("filters by category straight away", async () => {
    const fetchMock = mockFetch(
      { body: { events: [] } },
      { body: { events: [makeEvent()] } },
    );

    renderPage();
    await screen.findByText("No upcoming events yet");

    await userEvent.click(screen.getByRole("button", { name: "Theatre" }));

    expect(await screen.findByText("1 event match")).toBeInTheDocument();

    expect(urlOf(fetchMock.mock.calls[1]).searchParams.get("category")).toBe(
      "theatre",
    );

    expect(
      screen.getByRole("button", { name: "Theatre" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("shows API validation errors next to the price filters", async () => {
    mockFetch(
      { body: { events: [] } },
      {
        status: 400,
        body: {
          error: {
            message: "Some fields need attention",
            details: {
              maxPrice: [
                "Maximum price must be at least the minimum",
              ],
            },
          },
        },
      },
    );

    renderPage();
    await screen.findByText("No upcoming events yet");

    await userEvent.type(screen.getByLabelText("Min price (₹)"), "900");
    await userEvent.type(screen.getByLabelText("Max price (₹)"), "100");

    await userEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(
      await screen.findByText(
        "Maximum price must be at least the minimum",
      ),
    ).toBeInTheDocument();
  });

  it("shows a popup when only minimum price is entered", async () => {
    mockFetch({ body: { events: [makeEvent()] } });

    const alertMock = vi
      .spyOn(window, "alert")
      .mockImplementation(() => {});

    renderPage();
    await screen.findByText("1 event coming up");

    await userEvent.type(screen.getByLabelText("Min price (₹)"), "100");

    await userEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(alertMock).toHaveBeenCalledWith(
      "Please fill in both Minimum Price and Maximum Price.",
    );

    alertMock.mockRestore();
  });

  it("shows a popup when only maximum price is entered", async () => {
    mockFetch({ body: { events: [makeEvent()] } });

    const alertMock = vi
      .spyOn(window, "alert")
      .mockImplementation(() => {});

    renderPage();
    await screen.findByText("1 event coming up");

    await userEvent.type(screen.getByLabelText("Max price (₹)"), "1000");

    await userEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(alertMock).toHaveBeenCalledWith(
      "Please fill in both Minimum Price and Maximum Price.",
    );

    alertMock.mockRestore();
  });

  it("applies the price filter when both fields are entered", async () => {
    const fetchMock = mockFetch(
      { body: { events: [makeEvent()] } },
      { body: { events: [] } },
    );

    renderPage();
    await screen.findByText("1 event coming up");

    await userEvent.type(screen.getByLabelText("Min price (₹)"), "500");
    await userEvent.type(screen.getByLabelText("Max price (₹)"), "1500");

    await userEvent.click(screen.getByRole("button", { name: "Apply" }));

    const params = urlOf(fetchMock.mock.calls[1]).searchParams;

    expect(params.get("minPrice")).toBe("500");
    expect(params.get("maxPrice")).toBe("1500");
  });

  it("shows no events found when no events match the price range", async () => {
    mockFetch(
      { body: { events: [makeEvent()] } },
      { body: { events: [] } },
    );

    renderPage();
    await screen.findByText("1 event coming up");

    await userEvent.type(screen.getByLabelText("Min price (₹)"), "5000");
    await userEvent.type(screen.getByLabelText("Max price (₹)"), "10000");

    await userEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(
      await screen.findByText("No events found in this price range"),
    ).toBeInTheDocument();
  });

  it("opens the booking dialog and lowers the seat count after booking", async () => {
    mockFetch(
      { body: { events: [makeEvent({ seatsAvailable: 5 })] } },
      {
        status: 201,
        body: {
          booking: makeBooking({ tickets: 1, eventId: 1 }),
        },
      },
    );

    renderPage();

    await userEvent.click(
      await screen.findByRole("button", {
        name: /book tickets for/i,
      }),
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Book 1 ticket" }),
    );

    expect(await screen.findByText("You're in.")).toBeInTheDocument();
    expect(screen.getByText("4 seats left")).toBeInTheDocument();
  });

  it("shows an error with a retry when the API is down", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("offline")),
    );

    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /can't reach the server/i,
    );
  });
});
