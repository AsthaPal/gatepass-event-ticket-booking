/** Shapes shared by repositories, services and routes. */

export const EVENT_CATEGORIES = [
  "concert",
  "conference",
  "sports",
  "theatre",
  "comedy",
  "workshop",
  "festival",
  "other",
] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export type Role = "user" | "admin";

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface UserWithPassword extends User {
  passwordHash: string;
}

export interface Event {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  price: number;
  seatsAvailable: number;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface EventInput {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
  price: number;
  seatsAvailable: number;
  description?: string;
}

export interface EventSearch {
  q?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  from?: Date;
  to?: Date;
  minPrice?: number;
  maxPrice?: number;
}

export type BookingStatus = "confirmed" | "cancelled";

export interface Booking {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  event: Pick<Event, "id" | "code" | "name" | "venue" | "category" | "startsAt">;
}
