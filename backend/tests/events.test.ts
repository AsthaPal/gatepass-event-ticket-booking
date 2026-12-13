import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import {
  createTestContext,
  registerAdmin,
  registerUser,
  createEvent,
  eventPayload,
  auth,
  type TestContext,
} from "./helpers.js";

describe("Events API", () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    ctx = createTestContext();
    adminToken = (await registerAdmin(ctx)).token;
    userToken = (await registerUser(ctx)).token;
  });

  describe("POST /api/events", () => {
    it("lets an admin add an event with every required field", async () => {
      const res = await request(ctx.app).post("/api/events").set(auth(adminToken)).send(eventPayload());

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        id: expect.any(Number),
        code: "JAZZ-0127",
        name: "Monsoon Jazz Night",
        venue: "Blue Frog, Mumbai",
        category: "concert",
        startsAt: "2027-02-01T14:30:00.000Z",
        price: 799.5,
        seatsAvailable: 100,
      });
    });

    it("normalises the event code to upper case", async () => {
      const event = await createEvent(ctx, adminToken, { code: "jazz-0127" });
      expect(event.code).toBe("JAZZ-0127");
    });

    it("forbids regular users from adding events", async () => {
      const res = await request(ctx.app).post("/api/events").set(auth(userToken)).send(eventPayload());
      expect(res.status).toBe(403);
    });

    it("rejects a duplicate event code, ignoring case", async () => {
      await createEvent(ctx, adminToken, { code: "DUP-01" });
      const res = await request(ctx.app)
        .post("/api/events")
        .set(auth(adminToken))
        .send(eventPayload({ code: "dup-01", name: "Another show" }));

      expect(res.status).toBe(409);
      expect(res.body.error.message).toBe('An event with code "DUP-01" already exists');
    });

    it("rejects an event dated in the past", async () => {
      const res = await request(ctx.app)
        .post("/api/events")
        .set(auth(adminToken))
        .send(eventPayload({ startsAt: "2026-12-31T10:00:00.000Z" }));

      expect(res.status).toBe(400);
      expect(res.body.error.details).toHaveProperty("startsAt");
    });

    it.each([
      ["category", { category: "picnic" }],
      ["price", { price: -1 }],
      ["price", { price: 10.555 }],
      ["seatsAvailable", { seatsAvailable: 2.5 }],
      ["seatsAvailable", { seatsAvailable: -4 }],
      ["code", { code: "has spaces" }],
      ["startsAt", { startsAt: "next friday" }],
      ["name", { name: "" }],
    ])("rejects an invalid %s", async (field, override) => {
      const res = await request(ctx.app)
        .post("/api/events")
        .set(auth(adminToken))
        .send(eventPayload(override));

      expect(res.status).toBe(400);
      expect(res.body.error.details).toHaveProperty(field);
    });
  });

  describe("GET /api/events", () => {
    it("lists only upcoming events, soonest first", async () => {
      await createEvent(ctx, adminToken, { code: "LATER", startsAt: "2027-03-01T10:00:00.000Z" });
      await createEvent(ctx, adminToken, { code: "SOON", startsAt: "2027-01-05T10:00:00.000Z" });
      await createEvent(ctx, adminToken, { code: "ENDED", startsAt: "2027-01-02T10:00:00.000Z" });
      ctx.clock.set("2027-01-03T00:00:00.000Z");

      const res = await request(ctx.app).get("/api/events").set(auth(userToken));

      expect(res.status).toBe(200);
      expect(res.body.events.map((e: { code: string }) => e.code)).toEqual(["SOON", "LATER"]);
    });

    it("lets admins include past events with ?includePast=true", async () => {
      await createEvent(ctx, adminToken, { code: "ENDED", startsAt: "2027-01-02T10:00:00.000Z" });
      ctx.clock.set("2027-01-03T00:00:00.000Z");

      const res = await request(ctx.app).get("/api/events?includePast=true").set(auth(adminToken));
      expect(res.body.events).toHaveLength(1);
    });

    it("ignores includePast for regular users", async () => {
      await createEvent(ctx, adminToken, { code: "ENDED", startsAt: "2027-01-02T10:00:00.000Z" });
      ctx.clock.set("2027-01-03T00:00:00.000Z");

      const res = await request(ctx.app).get("/api/events?includePast=true").set(auth(userToken));
      expect(res.body.events).toHaveLength(0);
    });
  });

  describe("GET /api/events/:id", () => {
    it("returns one event", async () => {
      const event = await createEvent(ctx, adminToken);
      const res = await request(ctx.app).get(`/api/events/${event.id}`).set(auth(userToken));

      expect(res.status).toBe(200);
      expect(res.body.event.id).toBe(event.id);
    });

    it("returns 404 for an unknown id", async () => {
      const res = await request(ctx.app).get("/api/events/9999").set(auth(userToken));
      expect(res.status).toBe(404);
    });

    it("returns 400 for an id that is not a number", async () => {
      const res = await request(ctx.app).get("/api/events/abc").set(auth(userToken));
      expect(res.status).toBe(400);
    });
  });

  describe("PUT /api/events/:id", () => {
    it("lets an admin update some fields and keeps the rest", async () => {
      const event = await createEvent(ctx, adminToken);
      const res = await request(ctx.app)
        .put(`/api/events/${event.id}`)
        .set(auth(adminToken))
        .send({ venue: "NCPA, Mumbai", price: 999 });

      expect(res.status).toBe(200);
      expect(res.body.event).toMatchObject({ venue: "NCPA, Mumbai", price: 999, name: event.name, code: event.code });
    });

    it("allows saving an event with its own unchanged code", async () => {
      const event = await createEvent(ctx, adminToken, { code: "SAME-1" });
      const res = await request(ctx.app)
        .put(`/api/events/${event.id}`)
        .set(auth(adminToken))
        .send({ code: "same-1", name: "Renamed" });

      expect(res.status).toBe(200);
    });

    it("rejects changing the code to one another event uses", async () => {
      await createEvent(ctx, adminToken, { code: "TAKEN-1" });
      const event = await createEvent(ctx, adminToken, { code: "MINE-1" });

      const res = await request(ctx.app)
        .put(`/api/events/${event.id}`)
        .set(auth(adminToken))
        .send({ code: "TAKEN-1" });

      expect(res.status).toBe(409);
      expect(res.body.error.message).toBe('An event with code "TAKEN-1" already exists');
    });

    it("rejects an empty update", async () => {
      const event = await createEvent(ctx, adminToken);
      const res = await request(ctx.app).put(`/api/events/${event.id}`).set(auth(adminToken)).send({});
      expect(res.status).toBe(400);
    });

    it("forbids regular users", async () => {
      const event = await createEvent(ctx, adminToken);
      const res = await request(ctx.app).put(`/api/events/${event.id}`).set(auth(userToken)).send({ name: "Hacked" });
      expect(res.status).toBe(403);
    });

    it("returns 404 for an unknown event", async () => {
      const res = await request(ctx.app).put("/api/events/9999").set(auth(adminToken)).send({ name: "Ghost" });
      expect(res.status).toBe(404);
    });
  });

  describe("DELETE /api/events/:id", () => {
    it("lets an admin delete an event", async () => {
      const event = await createEvent(ctx, adminToken);
      const res = await request(ctx.app).delete(`/api/events/${event.id}`).set(auth(adminToken));
      expect(res.status).toBe(204);

      const after = await request(ctx.app).get(`/api/events/${event.id}`).set(auth(adminToken));
      expect(after.status).toBe(404);
    });

    it("forbids regular users", async () => {
      const event = await createEvent(ctx, adminToken);
      const res = await request(ctx.app).delete(`/api/events/${event.id}`).set(auth(userToken));
      expect(res.status).toBe(403);
    });

    it("returns 404 for an unknown event", async () => {
      const res = await request(ctx.app).delete("/api/events/9999").set(auth(adminToken));
      expect(res.status).toBe(404);
    });
  });

  describe("POST /api/events/:id/add-seats", () => {
    it("adds seats to an event", async () => {
      const event = await createEvent(ctx, adminToken, { seatsAvailable: 10 });
      const res = await request(ctx.app)
        .post(`/api/events/${event.id}/add-seats`)
        .set(auth(adminToken))
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.event.seatsAvailable).toBe(60);
    });

    it.each([0, -5, 1.5, "ten"])("rejects seats = %j", async (seats) => {
      const event = await createEvent(ctx, adminToken, { seatsAvailable: 10 });
      const res = await request(ctx.app)
        .post(`/api/events/${event.id}/add-seats`)
        .set(auth(adminToken))
        .send({ seats });

      expect(res.status).toBe(400);
    });

    it("forbids regular users", async () => {
      const event = await createEvent(ctx, adminToken);
      const res = await request(ctx.app)
        .post(`/api/events/${event.id}/add-seats`)
        .set(auth(userToken))
        .send({ seats: 5 });
      expect(res.status).toBe(403);
    });

    it("returns 404 for an unknown event", async () => {
      const res = await request(ctx.app).post("/api/events/9999/add-seats").set(auth(adminToken)).send({ seats: 5 });
      expect(res.status).toBe(404);
    });
  });
});
