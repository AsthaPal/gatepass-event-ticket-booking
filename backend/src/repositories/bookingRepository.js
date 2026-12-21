import { fromPaise } from "../money.js";

const SELECT_WITH_EVENT = `
  SELECT b.*, e.code AS event_code, e.name AS event_name, e.venue AS event_venue,
         e.category AS event_category, e.starts_at AS event_starts_at
  FROM bookings b
  JOIN events e ON e.id = b.event_id`;

const toBooking = (row) => ({
  id: row.id,
  userId: row.user_id,
  eventId: row.event_id,
  tickets: row.tickets,
  unitPrice: fromPaise(row.unit_price_paise),
  totalPrice: fromPaise(row.total_price_paise),
  status: row.status,
  bookedAt: row.booked_at,
  cancelledAt: row.cancelled_at,
  event: {
    id: row.event_id,
    code: row.event_code,
    name: row.event_name,
    venue: row.event_venue,
    category: row.event_category,
    startsAt: row.event_starts_at,
  },
});

export class BookingRepository {
  constructor(db) {
    this.db = db;
  }

  create(data) {
    const result = this.db
      .prepare(
        `INSERT INTO bookings (user_id, event_id, tickets, unit_price_paise, total_price_paise, status, booked_at)
         VALUES (@userId, @eventId, @tickets, @unitPricePaise, @totalPricePaise, 'confirmed', @bookedAt)`,
      )
      .run({ ...data, totalPricePaise: data.unitPricePaise * data.tickets });
    return this.findById(Number(result.lastInsertRowid));
  }

  findById(id) {
    const row = this.db.prepare(`${SELECT_WITH_EVENT} WHERE b.id = ?`).get(id);
    return row && toBooking(row);
  }

  listByUser(userId) {
    const rows = this.db
      .prepare(`${SELECT_WITH_EVENT} WHERE b.user_id = ? ORDER BY b.booked_at DESC, b.id DESC`)
      .all(userId);
    return rows.map(toBooking);
  }

  /** Flips a confirmed booking to cancelled. Returns false if it was not confirmed. */
  markCancelled(id, cancelledAt) {
    const result = this.db
      .prepare("UPDATE bookings SET status = 'cancelled', cancelled_at = ? WHERE id = ? AND status = 'confirmed'")
      .run(cancelledAt, id);
    return result.changes === 1;
  }
}
