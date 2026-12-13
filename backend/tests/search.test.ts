import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import { createTestContext, registerAdmin, registerUser, createEvent, auth, type TestContext } from "./helpers.js";

describe("GET /api/events/search", () => {
  let ctx: TestContext;
  let token: string;

  const codes = (res: request.Response) => res.body.events.map((e: { code: string }) => e.code);

  beforeEach(async () => {
    ctx = createTestContext();
    const admin = await registerAdmin(ctx);
    token = (await registerUser(ctx)).token;

    await createEvent(ctx, admin.token, {
      code: "JAZZ-1", name: "Monsoon Jazz Night", venue: "Blue Frog, Mumbai",
      category: "concert", startsAt: "2027-02-01T14:30:00.000Z", price: 800,
    });
    await createEvent(ctx, admin.token, {
      code: "DEVCONF", name: "React India", venue: "Goa Marriott",
      category: "conference", startsAt: "2027-03-10T04:00:00.000Z", price: 4500,
    });
    await createEvent(ctx, admin.token, {
      code: "IPL-07", name: "Mumbai vs Chennai", venue: "Wankhede Stadium, Mumbai",
      category: "sports", startsAt: "2027-04-12T14:00:00.000Z", price: 1500,
    });
    await createEvent(ctx, admin.token, {
      code: "PLAY-3", name: "Tughlaq", venue: "Prithvi Theatre, Mumbai",
      category: "theatre", startsAt: "2027-01-20T13:30:00.000Z", price: 500,
    });
  });

  it("returns every upcoming event when no filter is given", async () => {
    const res = await request(ctx.app).get("/api/events/search").set(auth(token));
    expect(res.status).toBe(200);
    expect(codes(res)).toEqual(["PLAY-3", "JAZZ-1", "DEVCONF", "IPL-07"]);
  });

  it("filters by part of the name, ignoring case", async () => {
    const res = await request(ctx.app).get("/api/events/search?name=jazz").set(auth(token));
    expect(codes(res)).toEqual(["JAZZ-1"]);
  });

  it("filters by venue", async () => {
    const res = await request(ctx.app).get("/api/events/search?venue=mumbai").set(auth(token));
    expect(codes(res)).toEqual(["PLAY-3", "JAZZ-1", "IPL-07"]);
  });

  it("filters by category", async () => {
    const res = await request(ctx.app).get("/api/events/search?category=conference").set(auth(token));
    expect(codes(res)).toEqual(["DEVCONF"]);
  });

  it("filters by a date range (inclusive)", async () => {
    const res = await request(ctx.app)
      .get("/api/events/search?from=2027-02-01T00:00:00.000Z&to=2027-03-10T04:00:00.000Z")
      .set(auth(token));
    expect(codes(res)).toEqual(["JAZZ-1", "DEVCONF"]);
  });

  it("filters by a price range (inclusive)", async () => {
    const res = await request(ctx.app).get("/api/events/search?minPrice=500&maxPrice=1500").set(auth(token));
    expect(codes(res)).toEqual(["PLAY-3", "JAZZ-1", "IPL-07"]);
  });

  it("matches the free-text q against name, venue and code", async () => {
    const byVenue = await request(ctx.app).get("/api/events/search?q=goa").set(auth(token));
    const byCode = await request(ctx.app).get("/api/events/search?q=ipl").set(auth(token));
    expect(codes(byVenue)).toEqual(["DEVCONF"]);
    expect(codes(byCode)).toEqual(["IPL-07"]);
  });

  it("combines filters", async () => {
    const res = await request(ctx.app).get("/api/events/search?venue=mumbai&maxPrice=900").set(auth(token));
    expect(codes(res)).toEqual(["PLAY-3", "JAZZ-1"]);
  });

  it("treats % and _ in the search text literally", async () => {
    const res = await request(ctx.app).get("/api/events/search?name=%25").set(auth(token));
    expect(codes(res)).toEqual([]);
  });

  it("never returns events that have already started", async () => {
    ctx.clock.set("2027-02-15T00:00:00.000Z");
    const res = await request(ctx.app).get("/api/events/search?venue=mumbai").set(auth(token));
    expect(codes(res)).toEqual(["IPL-07"]);
  });

  it.each([
    ["minPrice=900&maxPrice=100", "maxPrice"],
    ["from=2027-05-01T00:00:00.000Z&to=2027-01-01T00:00:00.000Z", "to"],
    ["minPrice=cheap", "minPrice"],
    ["category=picnic", "category"],
    ["from=yesterday", "from"],
  ])("rejects an invalid query %s", async (query, field) => {
    const res = await request(ctx.app).get(`/api/events/search?${query}`).set(auth(token));
    expect(res.status).toBe(400);
    expect(res.body.error.details).toHaveProperty(field);
  });

  it("requires a token", async () => {
    const res = await request(ctx.app).get("/api/events/search");
    expect(res.status).toBe(401);
  });
});
