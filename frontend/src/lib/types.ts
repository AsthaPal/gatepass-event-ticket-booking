export const CATEGORIES = [
  "concert",
  "conference",
  "sports",
  "theatre",
  "comedy",
  "workshop",
  "festival",
  "other",
] as const;
export type Category = (typeof CATEGORIES)[number];

export interface User {
  id: number;
  name: string;
  email: string;
  role: "user" | "admin";
}

export interface EventItem {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: string;
  price: number;
  seatsAvailable: number;
  description: string;
}

export interface Booking {
  id: number;
  eventId: number;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: "confirmed" | "cancelled";
  bookedAt: string;
  cancelledAt: string | null;
  event: Pick<EventItem, "id" | "code" | "name" | "venue" | "category" | "startsAt">;
}

export interface EventFormValues {
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: string;
  price: number;
  seatsAvailable: number;
  description: string;
}

export interface SearchFilters {
  q?: string;
  category?: Category | "";
  from?: string;
  to?: string;
  minPrice?: string;
  maxPrice?: string;
}
