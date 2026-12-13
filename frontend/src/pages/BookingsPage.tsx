import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { Empty, ErrorNote, Loading } from "../components/States";
import { api, ApiError } from "../lib/api";
import { canCancel, formatDateLong, formatPrice, formatTime, hasStarted } from "../lib/format";
import { categoryPhoto, photoUrl } from "../lib/photos";
import type { Booking } from "../lib/types";

export function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setBookings((await api.myBookings()).bookings);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load your bookings");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const replace = (updated: Booking) => setBookings((list) => list?.map((b) => (b.id === updated.id ? updated : b)) ?? null);

  const upcoming = bookings?.filter((b) => b.status === "confirmed" && !hasStarted(b.event)) ?? [];
  const history = bookings?.filter((b) => !upcoming.includes(b)) ?? [];

  return (
    <>
      <h1 className="enter font-display text-[clamp(3.5rem,9vw,6.5rem)] font-extrabold uppercase leading-[0.85] tracking-tight">My bookings</h1>

      <div className="mt-8">
        {error ? (
          <ErrorNote message={error} onRetry={load} />
        ) : bookings === null ? (
          <Loading label="Loading your bookings" />
        ) : bookings.length === 0 ? (
          <Empty title="No bookings yet">
            <Link to="/" className="link font-semibold text-lime">
              See what's on
            </Link>{" "}
            and book your first tickets.
          </Empty>
        ) : (
          <div className="grid gap-12 lg:grid-cols-[1.6fr_1fr] lg:gap-14">
            <section aria-labelledby="upcoming-heading">
              <h2 id="upcoming-heading" className="label-mono border-b border-line pb-3 text-lime">
                Coming up · {upcoming.length}
              </h2>
              {upcoming.length === 0 ? (
                <p className="py-6 text-ink-soft">Nothing coming up. Past and cancelled bookings are listed alongside.</p>
              ) : (
                <ul className="mt-4 space-y-4">
                  {upcoming.map((b) => (
                    <li key={b.id}>
                      <BookingRow booking={b} onCancelled={replace} />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {history.length > 0 && (
              <section aria-labelledby="history-heading">
                <h2 id="history-heading" className="label-mono border-b border-line pb-3 text-ink-faint">
                  Past and cancelled · {history.length}
                </h2>
                <ul className="divide-y divide-line">
                  {history.map((b) => (
                    <li key={b.id} className="py-4">
                      <BookingRow booking={b} onCancelled={replace} compact />
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </div>
    </>
  );
}

export function BookingRow({
  booking,
  onCancelled,
  compact = false,
}: {
  booking: Booking;
  onCancelled: (b: Booking) => void;
  compact?: boolean;
}) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cancellable = canCancel(booking);
  const photo = categoryPhoto(booking.event.category);

  async function cancel() {
    setBusy(true);
    setError(null);
    try {
      onCancelled((await api.cancelBooking(booking.id)).booking);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not cancel. Please try again.");
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  const pill = "label-mono rounded-full px-2.5 py-1";
  const status =
    booking.status === "cancelled" ? (
      <span className={`${pill} border border-line-strong text-ink-faint`}>Cancelled</span>
    ) : hasStarted(booking.event) ? (
      <span className={`${pill} border border-line-strong text-ink-faint`}>Attended</span>
    ) : (
      <span className={`${pill} bg-lime-wash text-lime`}>Confirmed</span>
    );

  const details = (
    <>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {status}
        <span className="label-mono text-ink-faint">
          #{booking.id} · {booking.event.code}
        </span>
      </div>
      <h3 className={`mt-2 font-semibold tracking-tight ${compact ? "text-base text-ink-soft" : "text-xl"}`}>
        {booking.event.name}
      </h3>
      <p className="mt-1 text-sm text-ink-soft">
        {formatDateLong(booking.event.startsAt)}, {formatTime(booking.event.startsAt)} · {booking.event.venue}
      </p>
      <p className="mt-1 text-sm text-ink-faint">
        {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"} · {formatPrice(booking.totalPrice)} · booked{" "}
        {formatDateLong(booking.bookedAt)}
      </p>
      {error && (
        <p role="alert" className="mt-3 text-sm text-coral">
          {error}
        </p>
      )}
      {cancellable &&
        (confirming ? (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-[10px] border border-coral/40 bg-coral-wash p-3">
            <p className="text-sm">Cancel {booking.tickets === 1 ? "this ticket" : `all ${booking.tickets} tickets`}?</p>
            <button type="button" className="btn btn-danger min-h-10" onClick={cancel} disabled={busy}>
              {busy ? "Cancelling…" : "Yes, cancel"}
            </button>
            <button type="button" className="link min-h-10 text-sm text-ink-soft" onClick={() => setConfirming(false)}>
              Keep it
            </button>
          </div>
        ) : (
          <button type="button" className="btn btn-ghost mt-4 min-h-10 text-sm" onClick={() => setConfirming(true)}>
            Cancel booking
          </button>
        ))}
    </>
  );

  if (compact) {
    return (
      <article aria-label={`Booking ${booking.id}: ${booking.event.name}`} className="opacity-90">
        {details}
      </article>
    );
  }

  // A confirmed ticket: photo, details, and a lime stub with the seat count.
  return (
    <article
      aria-label={`Booking ${booking.id}: ${booking.event.name}`}
      className="grid overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface sm:grid-cols-[9rem_1fr_7.5rem]"
    >
      <img src={photoUrl(photo.id, 400)} alt={photo.alt} loading="lazy" className="h-32 w-full object-cover sm:h-full" />
      <div className="p-5">{details}</div>
      <div className="relative flex items-center justify-between gap-3 border-t-2 border-dashed border-night bg-lime px-5 py-3 text-night sm:flex-col sm:justify-center sm:border-l-2 sm:border-t-0 sm:px-3">
        <div className="text-center">
          <p className="font-display text-5xl font-extrabold leading-none">{booking.tickets}</p>
          <p className="label-mono text-[0.62rem]">{booking.tickets === 1 ? "seat" : "seats"}</p>
        </div>
        <div aria-hidden="true" className="barcode h-8 w-20" />
      </div>
    </article>
  );
}
