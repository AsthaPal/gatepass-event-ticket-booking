import { Router } from "express";
import { currentUser, requireAdmin, requireAuth } from "../middleware/auth.js";
import type { AuthService } from "../services/authService.js";
import type { BookingService } from "../services/bookingService.js";
import type { EventService } from "../services/eventService.js";
import {
  addSeatsSchema,
  bookSchema,
  createEventSchema,
  idParam,
  parse,
  searchSchema,
  updateEventSchema,
} from "../validation.js";

export function eventRoutes(auth: AuthService, events: EventService, bookings: BookingService): Router {
  const router = Router();
  router.use(requireAuth(auth));

  router.get("/", (req, res) => {
    const wantsPast = req.query.includePast === "true" && currentUser(req).role === "admin";
    res.json({ events: wantsPast ? events.listAll() : events.listUpcoming() });
  });

  // Registered before "/:id" so "search" is not read as an id.
  router.get("/search", (req, res) => {
    res.json({ events: events.search(parse(searchSchema, req.query)) });
  });

  router.get("/:id", (req, res) => {
    res.json({ event: events.get(parse(idParam, req.params.id)) });
  });

  router.post("/", requireAdmin, (req, res) => {
    res.status(201).json({ event: events.create(parse(createEventSchema, req.body)) });
  });

  router.put("/:id", requireAdmin, (req, res) => {
    const id = parse(idParam, req.params.id);
    res.json({ event: events.update(id, parse(updateEventSchema, req.body)) });
  });

  router.delete("/:id", requireAdmin, (req, res) => {
    events.delete(parse(idParam, req.params.id));
    res.status(204).end();
  });

  router.post("/:id/add-seats", requireAdmin, (req, res) => {
    const id = parse(idParam, req.params.id);
    const { seats } = parse(addSeatsSchema, req.body);
    res.json({ event: events.addSeats(id, seats) });
  });

  router.post("/:id/book", (req, res) => {
    const id = parse(idParam, req.params.id);
    const { tickets } = parse(bookSchema, req.body);
    res.status(201).json({ booking: bookings.book(currentUser(req).id, id, tickets) });
  });

  return router;
}
