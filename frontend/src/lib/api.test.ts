import { describe, expect, it } from "vitest";
import { mockFetch } from "../test/fixtures";
import { api, ApiError, searchQuery, tokenStore } from "./api";

describe("searchQuery", () => {
  it("skips empty filters", () => {
    expect(searchQuery({ q: "  ", category: "", minPrice: "" })).toBe("");
  });

  it("sends text, category and prices as given", () => {
    const params = new URLSearchParams(searchQuery({ q: " jazz ", category: "concert", minPrice: "100", maxPrice: "900" }));
    expect(Object.fromEntries(params)).toEqual({ q: "jazz", category: "concert", minPrice: "100", maxPrice: "900" });
  });

  it("widens a date range to cover whole days", () => {
    const params = new URLSearchParams(searchQuery({ from: "2030-03-01", to: "2030-03-01" }));
    expect(new Date(params.get("from")!).getHours()).toBe(0);
    expect(new Date(params.get("to")!).getHours()).toBe(23);
  });
});

describe("request handling", () => {
  it("sends the saved token as a bearer header", async () => {
    tokenStore.set("abc123");
    const fetchMock = mockFetch({ body: { bookings: [] } });

    await api.myBookings();

    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers.Authorization).toBe("Bearer abc123");
  });

  it("turns API errors into ApiError with field details", async () => {
    mockFetch({ status: 400, body: { error: { message: "Some fields need attention", details: { tickets: ["Too few"] } } } });

    const err = await api.book(1, 0).catch((e) => e);

    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(400);
    expect(err.details).toEqual({ tickets: ["Too few"] });
  });

  it("explains a network failure in plain words", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

    const err = await api.myBookings().catch((e) => e);
    expect(err.message).toMatch(/can't reach the server/i);
  });
});
