const BASE = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");
const TOKEN_KEY = "gatepass.token";

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** Error carrying the API's message and per-field details, ready to show in a form. */
export class ApiError extends Error {
  constructor(status, message, details = {}) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function request(path, options = {}) {
  const headers = {};
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body !== undefined) headers["Content-Type"] = "application/json";

  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check that the API is running and try again.");
  }

  if (res.status === 204) return undefined;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) window.dispatchEvent(new Event("gatepass:signed-out"));
    throw new ApiError(res.status, data?.error?.message ?? "Something went wrong", data?.error?.details);
  }
  return data;
}

/** Builds the search query string, skipping empty fields and sending dates as ISO. */
export function searchQuery(filters) {
  const params = new URLSearchParams();
  if (filters.q?.trim()) params.set("q", filters.q.trim());
  if (filters.category) params.set("category", filters.category);
  if (filters.from) params.set("from", new Date(`${filters.from}T00:00:00`).toISOString());
  if (filters.to) params.set("to", new Date(`${filters.to}T23:59:59.999`).toISOString());
  if (filters.minPrice) params.set("minPrice", filters.minPrice);
  if (filters.maxPrice) params.set("maxPrice", filters.maxPrice);
  return params.toString();
}

export const api = {
  register: (body) => request("/api/auth/register", { method: "POST", body }),
  login: (body) => request("/api/auth/login", { method: "POST", body }),
  me: () => request("/api/auth/me"),

  listEvents: (includePast = false) => request(`/api/events${includePast ? "?includePast=true" : ""}`),
  searchEvents: (filters) => request(`/api/events/search?${searchQuery(filters)}`),
  createEvent: (body) => request("/api/events", { method: "POST", body }),
  updateEvent: (id, body) => request(`/api/events/${id}`, { method: "PUT", body }),
  deleteEvent: (id) => request(`/api/events/${id}`, { method: "DELETE" }),
  addSeats: (id, seats) => request(`/api/events/${id}/add-seats`, { method: "POST", body: { seats } }),

  book: (eventId, tickets) => request(`/api/events/${eventId}/book`, { method: "POST", body: { tickets } }),
  myBookings: () => request("/api/bookings/me"),
  cancelBooking: (id) => request(`/api/bookings/${id}/cancel`, { method: "POST" }),
};
