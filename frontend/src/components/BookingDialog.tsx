import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { api, ApiError } from "../lib/api";
import { formatDateLong, formatPrice, formatTime } from "../lib/format";
import { categoryPhoto, photoUrl } from "../lib/photos";
import type { Booking, EventItem } from "../lib/types";
import { Icon } from "./Icon";

interface BookingDialogProps {
  event: EventItem;
  onClose: () => void;
  /** Called after a successful booking so the list can refresh its seat counts. */
  onBooked: (booking: Booking) => void;
}

export function BookingDialog({ event, onClose, onBooked }: BookingDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [booking, setBooking] = useState<Booking | null>(null);
  const photo = categoryPhoto(event.category);
  const max = event.seatsAvailable;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal?.();
  }, []);

  const change = (next: number) => {
    setError(null);
    setTickets(Math.min(Math.max(1, next), max));
  };

  async function confirm() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.book(event.id, tickets);
      setBooking(res.booking);
      onBooked(res.booking);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Booking failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const close = () => dialogRef.current?.close();

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="booking-title"
      className="m-auto w-[min(30rem,calc(100%-1.5rem))] overflow-hidden rounded-[var(--radius-card)] border border-line-strong bg-surface p-0 text-ink"
    >
      <div className="relative h-36 overflow-hidden">
        <img src={photoUrl(photo.id, 960)} alt={photo.alt} className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/60 to-transparent" />
        <div className="absolute inset-x-6 bottom-3">
          <p className="label-mono text-lime">{event.code}</p>
          <h2 id="booking-title" className="font-display text-4xl font-bold uppercase leading-[0.95]">
            {event.name}
          </h2>
        </div>
      </div>
      <p className="px-6 pt-2 text-sm text-ink-soft">
        {formatDateLong(event.startsAt)}, {formatTime(event.startsAt)} · {event.venue}
      </p>

      {booking ? (
        <div className="px-6 pb-6 pt-5" role="status">
          <div className="animate-print relative overflow-hidden rounded-[12px] bg-lime p-5 text-night">
            <span aria-hidden="true" className="absolute -left-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-surface" />
            <span aria-hidden="true" className="absolute -right-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-surface" />
            <p className="font-display text-4xl font-bold uppercase leading-none">You're in.</p>
            <p className="mt-2 text-sm">
              {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"} · {formatPrice(booking.totalPrice)} · booking{" "}
              <span className="font-mono font-medium">#{booking.id}</span>
            </p>
            <div aria-hidden="true" className="barcode mt-4 h-10 text-night" />
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/bookings" className="btn btn-primary">
              See my bookings
            </Link>
            <button type="button" className="btn btn-ghost" onClick={close}>
              Keep browsing
            </button>
          </div>
        </div>
      ) : (
        <div className="px-6 pb-6 pt-5">
          <p id="ticket-label" className="label-mono text-ink-faint">
            How many tickets?
          </p>
          <div className="mt-3 flex items-center gap-3">
            <button
              type="button"
              className="btn btn-ghost h-12 w-12 rounded-full px-0"
              onClick={() => change(tickets - 1)}
              disabled={tickets <= 1}
              aria-label="One ticket fewer"
            >
              <Icon name="minus" className="h-5 w-5" />
            </button>
            <input
              type="number"
              inputMode="numeric"
              aria-labelledby="ticket-label"
              className="w-20 bg-transparent text-center font-display text-5xl font-bold leading-none outline-none focus-visible:rounded-md focus-visible:outline-2 focus-visible:outline-lime"
              min={1}
              max={max}
              value={tickets}
              onChange={(e) => change(Number.parseInt(e.target.value, 10) || 1)}
            />
            <button
              type="button"
              className="btn btn-ghost h-12 w-12 rounded-full px-0"
              onClick={() => change(tickets + 1)}
              disabled={tickets >= max}
              aria-label="One ticket more"
            >
              <Icon name="plus" className="h-5 w-5" />
            </button>
            <span className="ml-auto text-sm text-ink-faint">{max} left</span>
          </div>

          <dl className="mt-6 grid grid-cols-[1fr_auto] items-baseline gap-y-1 border-t border-dashed border-line pt-4 text-sm">
            <dt className="text-ink-soft">
              {formatPrice(event.price)} × {tickets}
            </dt>
            <dd className="text-right font-mono text-ink-soft">{formatPrice(event.price * tickets)}</dd>
            <dt className="font-medium">Total</dt>
            <dd className="text-right font-display text-4xl font-bold text-lime" data-testid="total">
              {formatPrice(event.price * tickets)}
            </dd>
          </dl>

          {error && (
            <p role="alert" className="mt-4 rounded-[10px] border border-coral/40 bg-coral-wash px-3 py-2 text-sm">
              {error}
            </p>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button type="button" className="btn btn-primary flex-1" onClick={confirm} disabled={submitting}>
              {submitting ? "Booking…" : `Book ${tickets} ${tickets === 1 ? "ticket" : "tickets"}`}
            </button>
            <button type="button" className="btn btn-ghost" onClick={close}>
              Not now
            </button>
          </div>
          <p className="mt-4 text-xs text-ink-faint">You can cancel from My bookings until the event starts.</p>
        </div>
      )}
    </dialog>
  );
}
