const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export const formatPrice = (amount) => (amount === 0 ? "Free" : rupees.format(amount));

export const formatDateLong = (iso) =>
  new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(
    new Date(iso),
  );

export const formatTime = (iso) =>
  new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit" }).format(new Date(iso));

export const dateParts = (iso) => {
  const d = new Date(iso);
  return {
    day: d.getDate(),
    month: new Intl.DateTimeFormat("en-IN", { month: "short" }).format(d),
    weekday: new Intl.DateTimeFormat("en-IN", { weekday: "short" }).format(d),
  };
};

export const hasStarted = (event, now = new Date()) => new Date(event.startsAt).getTime() <= now.getTime();

/** Why the Book button is disabled, or null when the event can be booked. */
export function bookingBlocker(event, now = new Date()) {
  if (hasStarted(event, now)) return "started";
  if (event.seatsAvailable <= 0) return "sold-out";
  return null;
}

export const canCancel = (booking, now = new Date()) =>
  booking.status === "confirmed" && !hasStarted(booking.event, now);

export const seatsLabel = (seats) => (seats === 0 ? "Sold out" : seats === 1 ? "1 seat left" : `${seats} seats left`);

/** Converts an ISO string to the value a <input type="datetime-local"> expects, in local time. */
export function toLocalInput(iso) {
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const categoryLabel = (c) => c.charAt(0).toUpperCase() + c.slice(1);
