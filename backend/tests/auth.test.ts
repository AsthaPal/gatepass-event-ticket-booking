import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import { createTestContext, registerUser, auth, type TestContext } from "./helpers.js";

describe("Auth API", () => {
  let ctx: TestContext;
  beforeEach(() => {
    ctx = createTestContext();
  });

  describe("POST /api/auth/register", () => {
    it("creates a user with the 'user' role and returns a token", async () => {
      const res = await request(ctx.app)
        .post("/api/auth/register")
        .send({ name: "Aman Verma", email: "aman@example.com", password: "long-enough-1" });

      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({ name: "Aman Verma", email: "aman@example.com", role: "user" });
    });

    it("never returns the password hash", async () => {
      const res = await request(ctx.app)
        .post("/api/auth/register")
        .send({ name: "Aman Verma", email: "aman@example.com", password: "long-enough-1" });

      expect(JSON.stringify(res.body)).not.toMatch(/password/i);
    });

    it("stores emails in lower case so sign-in is case-insensitive", async () => {
      const res = await request(ctx.app)
        .post("/api/auth/register")
        .send({ name: "Aman Verma", email: "Aman@Example.COM", password: "long-enough-1" });

      expect(res.body.user.email).toBe("aman@example.com");
    });

    it("rejects a duplicate email with 409", async () => {
      await registerUser(ctx, { email: "dup@example.com" });
      const res = await request(ctx.app)
        .post("/api/auth/register")
        .send({ name: "Someone Else", email: "DUP@example.com", password: "long-enough-1" });

      expect(res.status).toBe(409);
      expect(res.body.error.message).toMatch(/already registered/i);
    });

    it.each([
      [{ email: "a@b.com", password: "long-enough-1" }, "name"],
      [{ name: "Aman", email: "not-an-email", password: "long-enough-1" }, "email"],
      [{ name: "Aman", email: "a@b.com", password: "short" }, "password"],
    ])("rejects invalid input %j with field errors", async (body, field) => {
      const res = await request(ctx.app).post("/api/auth/register").send(body);

      expect(res.status).toBe(400);
      expect(res.body.error.details).toHaveProperty(field);
    });
  });

  describe("POST /api/auth/login", () => {
    it("returns a token for correct credentials", async () => {
      await registerUser(ctx, { email: "login@example.com", password: "right-password" });
      const res = await request(ctx.app)
        .post("/api/auth/login")
        .send({ email: "login@example.com", password: "right-password" });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user.email).toBe("login@example.com");
    });

    it("rejects a wrong password with 401 and a generic message", async () => {
      await registerUser(ctx, { email: "login@example.com", password: "right-password" });
      const res = await request(ctx.app)
        .post("/api/auth/login")
        .send({ email: "login@example.com", password: "wrong-password" });

      expect(res.status).toBe(401);
      expect(res.body.error.message).toBe("Email or password is incorrect");
    });

    it("rejects an unknown email with the same message", async () => {
      const res = await request(ctx.app)
        .post("/api/auth/login")
        .send({ email: "nobody@example.com", password: "whatever-123" });

      expect(res.status).toBe(401);
      expect(res.body.error.message).toBe("Email or password is incorrect");
    });
  });

  describe("GET /api/auth/me", () => {
    it("returns the signed-in user", async () => {
      const { token, user } = await registerUser(ctx);
      const res = await request(ctx.app).get("/api/auth/me").set(auth(token));

      expect(res.status).toBe(200);
      expect(res.body.user).toMatchObject({ id: user.id, role: "user" });
    });
  });

  describe("protected routes", () => {
    it("reject requests without a token", async () => {
      const res = await request(ctx.app).get("/api/events");
      expect(res.status).toBe(401);
    });

    it("reject a tampered token", async () => {
      const res = await request(ctx.app).get("/api/events").set(auth("not.a.real-token"));
      expect(res.status).toBe(401);
    });

    it("reject a token whose user no longer exists", async () => {
      const { token, user } = await registerUser(ctx);
      ctx.db.prepare("DELETE FROM users WHERE id = ?").run(user.id);

      const res = await request(ctx.app).get("/api/events").set(auth(token));
      expect(res.status).toBe(401);
    });
  });

  it("answers malformed JSON with 400 instead of crashing", async () => {
    const res = await request(ctx.app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send("{bad json");

    expect(res.status).toBe(400);
  });

  it("returns 404 JSON for unknown API routes", async () => {
    const res = await request(ctx.app).get("/api/nothing-here");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });
});
