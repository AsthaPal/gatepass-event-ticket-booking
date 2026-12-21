import cors from "cors";
import express from "express";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { BookingRepository } from "./repositories/bookingRepository.js";
import { EventRepository } from "./repositories/eventRepository.js";
import { UserRepository } from "./repositories/userRepository.js";
import { authRoutes } from "./routes/authRoutes.js";
import { bookingRoutes } from "./routes/bookingRoutes.js";
import { eventRoutes } from "./routes/eventRoutes.js";
import { AuthService } from "./services/authService.js";
import { BookingService } from "./services/bookingService.js";
import { EventService } from "./services/eventService.js";

/**
 * Wires repositories, services and routes together. Everything the app needs
 * comes in through `deps` (database, clock, JWT settings, allowed origin).
 */
export function createApp(deps) {
  const users = new UserRepository(deps.db);
  const eventsRepo = new EventRepository(deps.db);
  const bookingsRepo = new BookingRepository(deps.db);

  const auth = new AuthService(users, deps.clock, { jwtSecret: deps.jwtSecret, jwtExpiresIn: deps.jwtExpiresIn });
  const events = new EventService(eventsRepo, deps.clock);
  const bookings = new BookingService(deps.db, eventsRepo, bookingsRepo, deps.clock);

  const app = express();
  app.disable("x-powered-by");
  app.use(cors({ origin: deps.clientOrigin }));
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });
  app.use("/api/auth", authRoutes(auth));
  app.use("/api/events", eventRoutes(auth, events, bookings));
  app.use("/api/bookings", bookingRoutes(auth, bookings));
  app.use("/api", notFoundHandler);

  app.use(errorHandler);
  return app;
}
