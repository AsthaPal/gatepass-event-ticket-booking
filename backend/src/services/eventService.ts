import type { Clock } from "../clock.js";
import type { Event, EventInput, EventSearch } from "../domain.js";
import { ConflictError, NotFoundError, ValidationError } from "../errors.js";
import { toPaise } from "../money.js";
import type { EventRecord, EventRepository } from "../repositories/eventRepository.js";

/** Event catalogue rules: unique codes, no events in the past, seat top-ups. */
export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly clock: Clock,
  ) {}

  create(input: EventInput): Event {
    this.assertInFuture(input.startsAt);
    this.assertCodeFree(input.code);
    return this.events.create(this.toRecord(input) as EventRecord, this.nowIso());
  }

  update(id: number, changes: Partial<EventInput>): Event {
    this.get(id);
    if (changes.startsAt) this.assertInFuture(changes.startsAt);
    if (changes.code) this.assertCodeFree(changes.code, id);
    return this.events.update(id, this.toRecord(changes), this.nowIso())!;
  }

  delete(id: number): void {
    if (!this.events.delete(id)) throw new NotFoundError("Event not found");
  }

  get(id: number): Event {
    const event = this.events.findById(id);
    if (!event) throw new NotFoundError("Event not found");
    return event;
  }

  listUpcoming(): Event[] {
    return this.search({});
  }

  listAll(): Event[] {
    return this.events.listAll();
  }

  search(filters: EventSearch): Event[] {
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

  addSeats(id: number, seats: number): Event {
    this.get(id);
    this.events.addSeats(id, seats, this.nowIso());
    return this.get(id);
  }

  private assertCodeFree(code: string, ownId?: number): void {
    const existing = this.events.findByCode(code);
    if (existing && existing.id !== ownId) {
      throw new ConflictError(`An event with code "${code}" already exists`);
    }
  }

  private assertInFuture(startsAt: Date): void {
    if (startsAt.getTime() <= this.clock.now().getTime()) {
      throw new ValidationError("Check the event details", {
        startsAt: ["The event date and time must be in the future"],
      });
    }
  }

  private toRecord(input: Partial<EventInput>): Partial<EventRecord> {
    const record: Partial<EventRecord> = {};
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

  private nowIso(): string {
    return this.clock.now().toISOString();
  }
}
