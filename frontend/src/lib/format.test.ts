import { describe, expect, it } from "vitest";
import { makeBooking, makeEvent, PAST } from "../test/fixtures";
import { bookingBlocker, canCancel, formatPrice, seatsLabel, toLocalInput } from "./format";

describe("bookingBlocker", () => {
  it("allows booking an upcoming event with seats", () => {
    expect(bookingBlocker(makeEvent())).toBeNull();
  });

  it("blocks a sold-out event", () => {
    expect(bookingBlocker(makeEvent({ seatsAvailable: 0 }))).toBe("sold-out");
  });

  it("blocks an event that has started, even with seats", () => {
    expect(bookingBlocker(makeEvent({ startsAt: PAST }))).toBe("started");
  });

  it("treats the exact start time as started", () => {
    const at = new Date("2030-01-01T10:00:00.000Z");
    expect(bookingBlocker(makeEvent({ startsAt: at.toISOString() }), at)).toBe("started");
  });
});

describe("canCancel", () => {
  it("is true for a confirmed booking of a future event", () => {
    expect(canCancel(makeBooking())).toBe(true);
  });

  it("is false once cancelled", () => {
    expect(canCancel(makeBooking({ status: "cancelled" }))).toBe(false);
  });

  it("is false after the event starts", () => {
    const booking = makeBooking();
    expect(canCancel({ ...booking, event: { ...booking.event, startsAt: PAST } })).toBe(false);
  });
});

describe("formatting", () => {
  it("formats rupees in the Indian style", () => {
    expect(formatPrice(123456.5)).toBe("₹1,23,456.5");
    expect(formatPrice(0)).toBe("Free");
  });

  it("labels seat counts", () => {
    expect(seatsLabel(0)).toBe("Sold out");
    expect(seatsLabel(1)).toBe("1 seat left");
    expect(seatsLabel(40)).toBe("40 seats left");
  });

  it("round-trips a datetime-local value", () => {
    const local = "2030-05-06T19:30";
    expect(toLocalInput(new Date(local).toISOString())).toBe(local);
  });
});
