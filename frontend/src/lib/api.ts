import type { Booking, EventFormValues, EventItem, SearchFilters, User } from "./types";

const BASE = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");
const TOKEN_KEY = "gatepass.token";

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** Error carrying the API's message and per-field details, ready to show in a form. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details: Record<string, string[]> = {},
  ) {
    super(message);
  }
}

async function request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = {};
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body !== undefined) headers["Content-Type"] = "application/json";

  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check that the API is running and try again.");
  }

  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) window.dispatchEvent(new Event("gatepass:signed-out"));
    throw new ApiError(res.status, data?.error?.message ?? "Something went wrong", data?.error?.details);
  }
  return data as T;
}

/** Builds the search query string, skipping empty fields and sending dates as ISO. */
export function searchQuery(filters: SearchFilters): string {
  const params = new URLSearchParams();
  if (filters.q?.trim()) params.set("q", filters.q.trim());
  if (filters.category) params.set("category", filters.category);
  if (filters.from) params.set("from", new Date(`${filters.from}T00:00:00`).toISOString());
  if (filters.to) params.set("to", new Date(`${filters.to}T23:59:59.999`).toISOString());
  if (filters.minPrice) params.set("minPrice", filters.minPrice);
  if (filters.maxPrice) params.set("maxPrice", filters.maxPrice);
  return params.toString();
}

type AuthResponse = { token: string; user: User };

export const api = {
  register: (body: { name: string; email: string; password: string }) =>
    request<AuthResponse>("/api/auth/register", { method: "POST", body }),
  login: (body: { email: string; password: string }) =>
    request<AuthResponse>("/api/auth/login", { method: "POST", body }),
  me: () => request<{ user: User }>("/api/auth/me"),

  listEvents: (includePast = false) =>
    request<{ events: EventItem[] }>(`/api/events${includePast ? "?includePast=true" : ""}`),
  searchEvents: (filters: SearchFilters) => request<{ events: EventItem[] }>(`/api/events/search?${searchQuery(filters)}`),
  createEvent: (body: EventFormValues) => request<{ event: EventItem }>("/api/events", { method: "POST", body }),
  updateEvent: (id: number, body: Partial<EventFormValues>) =>
    request<{ event: EventItem }>(`/api/events/${id}`, { method: "PUT", body }),
  deleteEvent: (id: number) => request<void>(`/api/events/${id}`, { method: "DELETE" }),
  addSeats: (id: number, seats: number) =>
    request<{ event: EventItem }>(`/api/events/${id}/add-seats`, { method: "POST", body: { seats } }),

  book: (eventId: number, tickets: number) =>
    request<{ booking: Booking }>(`/api/events/${eventId}/book`, { method: "POST", body: { tickets } }),
  myBookings: () => request<{ bookings: Booking[] }>("/api/bookings/me"),
  cancelBooking: (id: number) => request<{ booking: Booking }>(`/api/bookings/${id}/cancel`, { method: "POST" }),
};
