import type { Booking, EventItem } from "./types";

const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export const formatPrice = (amount: number) => (amount === 0 ? "Free" : rupees.format(amount));

export const formatDateLong = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(
    new Date(iso),
  );

export const formatTime = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit" }).format(new Date(iso));

export const dateParts = (iso: string) => {
  const d = new Date(iso);
  return {
    day: d.getDate(),
    month: new Intl.DateTimeFormat("en-IN", { month: "short" }).format(d),
    weekday: new Intl.DateTimeFormat("en-IN", { weekday: "short" }).format(d),
  };
};

export const hasStarted = (event: Pick<EventItem, "startsAt">, now = new Date()) =>
  new Date(event.startsAt).getTime() <= now.getTime();

/** Why the Book button is disabled, or null when the event can be booked. */
export function bookingBlocker(event: EventItem, now = new Date()): "sold-out" | "started" | null {
  if (hasStarted(event, now)) return "started";
  if (event.seatsAvailable <= 0) return "sold-out";
  return null;
}

export const canCancel = (booking: Booking, now = new Date()) =>
  booking.status === "confirmed" && !hasStarted(booking.event, now);

export const seatsLabel = (seats: number) =>
  seats === 0 ? "Sold out" : seats === 1 ? "1 seat left" : `${seats} seats left`;

/** Converts an ISO string to the value a <input type="datetime-local"> expects, in local time. */
export function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const categoryLabel = (c: string) => c.charAt(0).toUpperCase() + c.slice(1);
