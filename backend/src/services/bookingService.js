import { inTransaction } from "../db/database.js";
import { ConflictError, ForbiddenError, NotFoundError } from "../errors.js";
import { toPaise } from "../money.js";

/**
 * Booking rules. Seat changes and booking rows are written in one SQLite
 * transaction, so a failure never leaves seats and bookings out of step.
 */
export class BookingService {
  constructor(db, events, bookings, clock) {
    this.db = db;
    this.events = events;
    this.bookings = bookings;
    this.clock = clock;
  }

  /** `tickets` is already validated as a whole number of at least 1. */
  book(userId, eventId, tickets) {
    const now = this.clock.now();
    return inTransaction(this.db, () => {
      const event = this.events.findById(eventId);
      if (!event) throw new NotFoundError("Event not found");
      if (new Date(event.startsAt).getTime() <= now.getTime()) {
        throw new ConflictError("This event has already started and can no longer be booked");
      }
      if (!this.events.takeSeats(eventId, tickets, now.toISOString())) {
        throw new ConflictError(
          event.seatsAvailable === 0
            ? "This event is sold out"
            : `Only ${event.seatsAvailable} seat${event.seatsAvailable === 1 ? " is" : "s are"} left for this event`,
        );
      }
      return this.bookings.create({
        userId,
        eventId,
        tickets,
        unitPricePaise: toPaise(event.price),
        bookedAt: now.toISOString(),
      });
    });
  }

  listForUser(userId) {
    return this.bookings.listByUser(userId);
  }

  cancel(userId, bookingId) {
    const now = this.clock.now();
    return inTransaction(this.db, () => {
      const booking = this.bookings.findById(bookingId);
      if (!booking) throw new NotFoundError("Booking not found");
      if (booking.userId !== userId) throw new ForbiddenError("You can only cancel your own bookings");
      if (booking.status === "cancelled") throw new ConflictError("This booking is already cancelled");
      if (new Date(booking.event.startsAt).getTime() <= now.getTime()) {
        throw new ConflictError("This event has already started, so the booking can no longer be cancelled");
      }
      this.bookings.markCancelled(bookingId, now.toISOString());
      this.events.addSeats(booking.eventId, booking.tickets, now.toISOString());
      return this.bookings.findById(bookingId);
    });
  }
}
