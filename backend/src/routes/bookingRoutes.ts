import { Router } from "express";
import { currentUser, requireAuth } from "../middleware/auth.js";
import type { AuthService } from "../services/authService.js";
import type { BookingService } from "../services/bookingService.js";
import { idParam, parse } from "../validation.js";

export function bookingRoutes(auth: AuthService, bookings: BookingService): Router {
  const router = Router();
  router.use(requireAuth(auth));

  router.get("/me", (req, res) => {
    res.json({ bookings: bookings.listForUser(currentUser(req).id) });
  });

  router.post("/:id/cancel", (req, res) => {
    const id = parse(idParam, req.params.id);
    res.json({ booking: bookings.cancel(currentUser(req).id, id) });
  });

  return router;
}
