import type { Clock } from "../clock.js";
import { inTransaction, type Db } from "../db/database.js";
import type { Booking } from "../domain.js";
import { ConflictError, ForbiddenError, NotFoundError } from "../errors.js";
import { toPaise } from "../money.js";
import type { BookingRepository } from "../repositories/bookingRepository.js";
import type { EventRepository } from "../repositories/eventRepository.js";

/**
 * Booking rules. Seat changes and booking rows are written in one SQLite
 * transaction, so a failure never leaves seats and bookings out of step.
 */
export class BookingService {
  constructor(
    private readonly db: Db,
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly clock: Clock,
  ) {}

  /** `tickets` is already validated as a whole number of at least 1. */
  book(userId: number, eventId: number, tickets: number): Booking {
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

  listForUser(userId: number): Booking[] {
    return this.bookings.listByUser(userId);
  }

  cancel(userId: number, bookingId: number): Booking {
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
      return this.bookings.findById(bookingId)!;
    });
  }
}
