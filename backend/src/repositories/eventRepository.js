import { fromPaise } from "../money.js";

const toEvent = (row) => ({
  id: row.id,
  code: row.code,
  name: row.name,
  venue: row.venue,
  category: row.category,
  startsAt: row.starts_at,
  price: fromPaise(row.price_paise),
  seatsAvailable: row.seats_available,
  description: row.description,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

/** Escapes LIKE wildcards so user text is matched literally. */
const likeContains = (text) => `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

const COLUMN = {
  code: "code",
  name: "name",
  venue: "venue",
  category: "category",
  startsAt: "starts_at",
  pricePaise: "price_paise",
  seatsAvailable: "seats_available",
  description: "description",
};

export class EventRepository {
  constructor(db) {
    this.db = db;
  }

  create(record, now) {
    const result = this.db
      .prepare(
        `INSERT INTO events (code, name, venue, category, starts_at, price_paise, seats_available, description, created_at, updated_at)
         VALUES (@code, @name, @venue, @category, @startsAt, @pricePaise, @seatsAvailable, @description, @now, @now)`,
      )
      .run({ ...record, now });
    return this.findById(Number(result.lastInsertRowid));
  }

  update(id, changes, now) {
    const keys = Object.keys(changes);
    const assignments = keys.map((key) => `${COLUMN[key]} = @${key}`);
    this.db
      .prepare(`UPDATE events SET ${[...assignments, "updated_at = @now"].join(", ")} WHERE id = @id`)
      .run({ ...changes, now, id });
    return this.findById(id);
  }

  delete(id) {
    return this.db.prepare("DELETE FROM events WHERE id = ?").run(id).changes > 0;
  }

  findById(id) {
    const row = this.db.prepare("SELECT * FROM events WHERE id = ?").get(id);
    return row && toEvent(row);
  }

  findByCode(code) {
    const row = this.db.prepare("SELECT * FROM events WHERE code = ?").get(code);
    return row && toEvent(row);
  }

  listAll() {
    const rows = this.db.prepare("SELECT * FROM events ORDER BY starts_at ASC, id ASC").all();
    return rows.map(toEvent);
  }

  /** Events starting after `query.startsAfter` that match every given filter, soonest first. */
  search(query) {
    const where = ["starts_at > @startsAfter"];
    const params = { startsAfter: query.startsAfter };

    if (query.q) {
      where.push("(name LIKE @q ESCAPE '\\' OR venue LIKE @q ESCAPE '\\' OR code LIKE @q ESCAPE '\\')");
      params.q = likeContains(query.q);
    }
    if (query.name) {
      where.push("name LIKE @name ESCAPE '\\'");
      params.name = likeContains(query.name);
    }
    if (query.venue) {
      where.push("venue LIKE @venue ESCAPE '\\'");
      params.venue = likeContains(query.venue);
    }
    if (query.category) {
      where.push("category = @category");
      params.category = query.category;
    }
    if (query.from) {
      where.push("starts_at >= @from");
      params.from = query.from;
    }
    if (query.to) {
      where.push("starts_at <= @to");
      params.to = query.to;
    }
    if (query.minPricePaise !== undefined) {
      where.push("price_paise >= @minPricePaise");
      params.minPricePaise = query.minPricePaise;
    }
    if (query.maxPricePaise !== undefined) {
      where.push("price_paise <= @maxPricePaise");
      params.maxPricePaise = query.maxPricePaise;
    }

    const rows = this.db
      .prepare(`SELECT * FROM events WHERE ${where.join(" AND ")} ORDER BY starts_at ASC, id ASC`)
      .all(params);
    return rows.map(toEvent);
  }

  addSeats(id, seats, now) {
    this.db
      .prepare("UPDATE events SET seats_available = seats_available + ?, updated_at = ? WHERE id = ?")
      .run(seats, now, id);
  }

  /**
   * Removes seats only if enough are left, in a single statement, so two
   * bookings can never take the same seat. Returns false when there were not enough.
   */
  takeSeats(id, seats, now) {
    const result = this.db
      .prepare(
        `UPDATE events SET seats_available = seats_available - @seats, updated_at = @now
         WHERE id = @id AND seats_available >= @seats`,
      )
      .run({ id, seats, now });
    return result.changes === 1;
  }
}
