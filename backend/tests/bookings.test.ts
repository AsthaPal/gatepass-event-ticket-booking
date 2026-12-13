import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import { createTestContext, registerAdmin, registerUser, createEvent, auth, type TestContext } from "./helpers.js";

describe("Bookings API", () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;
  let userId: number;
  let event: { id: number; seatsAvailable: number };

  const seatsLeft = async (eventId: number) =>
    (await request(ctx.app).get(`/api/events/${eventId}`).set(auth(adminToken))).body.event.seatsAvailable;

  const book = (eventId: number, body: unknown, token = userToken) =>
    request(ctx.app).post(`/api/events/${eventId}/book`).set(auth(token)).send(body as object);

  beforeEach(async () => {
    ctx = createTestContext();
    adminToken = (await registerAdmin(ctx)).token;
    const user = await registerUser(ctx);
    userToken = user.token;
    userId = user.user.id;
    event = await createEvent(ctx, adminToken, { price: 799.5, seatsAvailable: 10 });
  });

  describe("POST /api/events/:id/book", () => {
    it("books tickets and decreases seats by the same amount", async () => {
      const res = await book(event.id, { tickets: 2 });

      expect(res.status).toBe(201);
      expect(await seatsLeft(event.id)).toBe(8);
    });

    it("stores a full booking record", async () => {
      ctx.clock.set("2027-01-05T08:15:00.000Z");
      const res = await book(event.id, { tickets: 3 });

      expect(res.body.booking).toMatchObject({
        id: expect.any(Number),
        userId,
        eventId: event.id,
        tickets: 3,
        unitPrice: 799.5,
        totalPrice: 2398.5,
        status: "confirmed",
        bookedAt: "2027-01-05T08:15:00.000Z",
        cancelledAt: null,
      });
    });

    it("keeps the price paid even if the admin changes the ticket price later", async () => {
      const res = await book(event.id, { tickets: 2 });
      await request(ctx.app).put(`/api/events/${event.id}`).set(auth(adminToken)).send({ price: 2000 });

      const mine = await request(ctx.app).get("/api/bookings/me").set(auth(userToken));
      expect(mine.body.bookings[0]).toMatchObject({ id: res.body.booking.id, unitPrice: 799.5, totalPrice: 1599 });
    });

    it("allows booking every last seat", async () => {
      const res = await book(event.id, { tickets: 10 });
      expect(res.status).toBe(201);
      expect(await seatsLeft(event.id)).toBe(0);
    });

    it("rejects more tickets than seats available and leaves seats unchanged", async () => {
      const res = await book(event.id, { tickets: 11 });

      expect(res.status).toBe(409);
      expect(res.body.error.message).toBe("Only 10 seats are left for this event");
      expect(await seatsLeft(event.id)).toBe(10);
    });

    it("tells the user when an event is sold out", async () => {
      await book(event.id, { tickets: 10 });
      const res = await book(event.id, { tickets: 1 });

      expect(res.status).toBe(409);
      expect(res.body.error.message).toBe("This event is sold out");
    });

    it.each([[0], [-1], [1.5], ["2"], [null]])(
      "rejects tickets = %j with 400 and leaves seats unchanged",
      async (tickets) => {
        const res = await book(event.id, { tickets });

        expect(res.status).toBe(400);
        expect(res.body.error.details).toHaveProperty("tickets");
        expect(await seatsLeft(event.id)).toBe(10);
      },
    );

    it("rejects a request with no tickets field", async () => {
      const res = await book(event.id, {});
      expect(res.status).toBe(400);
    });

    it("refuses to book an event that has already started", async () => {
      ctx.clock.set("2027-02-01T14:30:00.000Z");
      const res = await book(event.id, { tickets: 1 });

      expect(res.status).toBe(409);
      expect(res.body.error.message).toBe("This event has already started and can no longer be booked");
      expect(await seatsLeft(event.id)).toBe(10);
    });

    it("returns 404 for an unknown event", async () => {
      const res = await book(9999, { tickets: 1 });
      expect(res.status).toBe(404);
    });

    it("requires a token", async () => {
      const res = await request(ctx.app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });
      expect(res.status).toBe(401);
    });

    it("never oversells when two users race for the last seats", async () => {
      const other = await registerUser(ctx);
      const [a, b] = await Promise.all([book(event.id, { tickets: 6 }), book(event.id, { tickets: 6 }, other.token)]);

      expect([a.status, b.status].sort()).toEqual([201, 409]);
      expect(await seatsLeft(event.id)).toBe(4);
    });
  });

  describe("GET /api/bookings/me", () => {
    it("lists only the signed-in user's bookings, newest first, with event details", async () => {
      const other = await registerUser(ctx);
      await book(event.id, { tickets: 1 });
      ctx.clock.set("2027-01-02T10:00:00.000Z");
      await book(event.id, { tickets: 2 });
      await book(event.id, { tickets: 4 }, other.token);

      const res = await request(ctx.app).get("/api/bookings/me").set(auth(userToken));

      expect(res.status).toBe(200);
      expect(res.body.bookings.map((b: { tickets: number }) => b.tickets)).toEqual([2, 1]);
      expect(res.body.bookings[0].event).toMatchObject({
        id: event.id,
        code: "JAZZ-0127",
        name: "Monsoon Jazz Night",
        venue: "Blue Frog, Mumbai",
        startsAt: "2027-02-01T14:30:00.000Z",
      });
    });

    it("returns an empty list for a new user", async () => {
      const res = await request(ctx.app).get("/api/bookings/me").set(auth(userToken));
      expect(res.body.bookings).toEqual([]);
    });
  });

  describe("POST /api/bookings/:id/cancel", () => {
    const cancel = (bookingId: number, token = userToken) =>
      request(ctx.app).post(`/api/bookings/${bookingId}/cancel`).set(auth(token));

    it("marks the booking cancelled and returns its seats", async () => {
      const { body } = await book(event.id, { tickets: 4 });
      ctx.clock.set("2027-01-10T09:00:00.000Z");

      const res = await cancel(body.booking.id);

      expect(res.status).toBe(200);
      expect(res.body.booking).toMatchObject({ status: "cancelled", cancelledAt: "2027-01-10T09:00:00.000Z" });
      expect(await seatsLeft(event.id)).toBe(10);
    });

    it("cannot cancel the same booking twice", async () => {
      const { body } = await book(event.id, { tickets: 4 });
      await cancel(body.booking.id);

      const res = await cancel(body.booking.id);

      expect(res.status).toBe(409);
      expect(res.body.error.message).toBe("This booking is already cancelled");
      expect(await seatsLeft(event.id)).toBe(10);
    });

    it("only lets the user who booked cancel it", async () => {
      const { body } = await book(event.id, { tickets: 4 });
      const stranger = await registerUser(ctx);

      const res = await cancel(body.booking.id, stranger.token);

      expect(res.status).toBe(403);
      expect(await seatsLeft(event.id)).toBe(6);
    });

    it("does not let an admin cancel someone else's booking", async () => {
      const { body } = await book(event.id, { tickets: 4 });
      const res = await cancel(body.booking.id, adminToken);
      expect(res.status).toBe(403);
    });

    it("refuses once the event has started", async () => {
      const { body } = await book(event.id, { tickets: 4 });
      ctx.clock.set("2027-02-01T15:00:00.000Z");

      const res = await cancel(body.booking.id);

      expect(res.status).toBe(409);
      expect(res.body.error.message).toBe("This event has already started, so the booking can no longer be cancelled");
      expect(await seatsLeft(event.id)).toBe(6);
    });

    it("returns 404 for an unknown booking", async () => {
      const res = await cancel(9999);
      expect(res.status).toBe(404);
    });

    it("shows the cancelled status in My Bookings", async () => {
      const { body } = await book(event.id, { tickets: 1 });
      await cancel(body.booking.id);

      const res = await request(ctx.app).get("/api/bookings/me").set(auth(userToken));
      expect(res.body.bookings[0].status).toBe("cancelled");
    });
  });

  it("removes an event's bookings when the admin deletes the event", async () => {
    await book(event.id, { tickets: 2 });
    await request(ctx.app).delete(`/api/events/${event.id}`).set(auth(adminToken));

    const res = await request(ctx.app).get("/api/bookings/me").set(auth(userToken));
    expect(res.body.bookings).toEqual([]);
  });
});
