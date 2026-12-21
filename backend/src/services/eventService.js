import { ConflictError, NotFoundError, ValidationError } from "../errors.js";
import { toPaise } from "../money.js";

/** Event catalogue rules: unique codes, no events in the past, seat top-ups. */
export class EventService {
  constructor(events, clock) {
    this.events = events;
    this.clock = clock;
  }

  create(input) {
    this.assertInFuture(input.startsAt);
    this.assertCodeFree(input.code);
    return this.events.create(this.toRecord(input), this.nowIso());
  }

  update(id, changes) {
    this.get(id);
    if (changes.startsAt) this.assertInFuture(changes.startsAt);
    if (changes.code) this.assertCodeFree(changes.code, id);
    return this.events.update(id, this.toRecord(changes), this.nowIso());
  }

  delete(id) {
    if (!this.events.delete(id)) throw new NotFoundError("Event not found");
  }

  get(id) {
    const event = this.events.findById(id);
    if (!event) throw new NotFoundError("Event not found");
    return event;
  }

  listUpcoming() {
    return this.search({});
  }

  listAll() {
    return this.events.listAll();
  }

  search(filters) {
    return this.events.search({
      startsAfter: this.nowIso(),
      q: filters.q,
      name: filters.name,
      venue: filters.venue,
      category: filters.category,
      from: filters.from?.toISOString(),
      to: filters.to?.toISOString(),
      minPricePaise: filters.minPrice === undefined ? undefined : toPaise(filters.minPrice),
      maxPricePaise: filters.maxPrice === undefined ? undefined : toPaise(filters.maxPrice),
    });
  }

  addSeats(id, seats) {
    this.get(id);
    this.events.addSeats(id, seats, this.nowIso());
    return this.get(id);
  }

  assertCodeFree(code, ownId) {
    const existing = this.events.findByCode(code);
    if (existing && existing.id !== ownId) {
      throw new ConflictError(`An event with code "${code}" already exists`);
    }
  }

  assertInFuture(startsAt) {
    if (startsAt.getTime() <= this.clock.now().getTime()) {
      throw new ValidationError("Check the event details", {
        startsAt: ["The event date and time must be in the future"],
      });
    }
  }

  toRecord(input) {
    const record = {};
    if (input.code !== undefined) record.code = input.code;
    if (input.name !== undefined) record.name = input.name;
    if (input.venue !== undefined) record.venue = input.venue;
    if (input.category !== undefined) record.category = input.category;
    if (input.startsAt !== undefined) record.startsAt = input.startsAt.toISOString();
    if (input.price !== undefined) record.pricePaise = toPaise(input.price);
    if (input.seatsAvailable !== undefined) record.seatsAvailable = input.seatsAvailable;
    if (input.description !== undefined) record.description = input.description;
    return record;
  }

  nowIso() {
    return this.clock.now().toISOString();
  }
}
