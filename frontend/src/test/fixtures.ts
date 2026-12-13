import { vi } from "vitest";
import type { Booking, EventItem } from "../lib/types";

export const FUTURE = "2099-02-01T14:30:00.000Z";
export const PAST = "2000-01-01T10:00:00.000Z";

export const makeEvent = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 1,
  code: "JAZZ-MUM",
  name: "Monsoon Jazz Night",
  venue: "Blue Frog, Mumbai",
  category: "concert",
  startsAt: FUTURE,
  price: 799.5,
  seatsAvailable: 5,
  description: "Two sets of live jazz.",
  ...overrides,
});

export const makeBooking = (overrides: Partial<Booking> = {}): Booking => ({
  id: 10,
  eventId: 1,
  tickets: 2,
  unitPrice: 799.5,
  totalPrice: 1599,
  status: "confirmed",
  bookedAt: "2098-12-01T10:00:00.000Z",
  cancelledAt: null,
  event: { id: 1, code: "JAZZ-MUM", name: "Monsoon Jazz Night", venue: "Blue Frog, Mumbai", category: "concert", startsAt: FUTURE },
  ...overrides,
});

/** Replaces fetch with a mock that answers each call with the next queued response. */
export function mockFetch(...responses: Array<{ status?: number; body?: unknown }>) {
  const fn = vi.fn();
  for (const r of responses) {
    fn.mockResolvedValueOnce(
      new Response(r.body === undefined ? null : JSON.stringify(r.body), {
        status: r.status ?? 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
  }
  vi.stubGlobal("fetch", fn);
  return fn;
}
