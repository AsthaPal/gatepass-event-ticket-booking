import request from "supertest";
import type { Express } from "express";
import { createApp } from "../src/app.js";
import { openDatabase, type Db } from "../src/db/database.js";
import type { Clock } from "../src/clock.js";

/** A clock the tests can move forward to simulate time passing. */
export class FakeClock implements Clock {
  constructor(private current: Date) {}
  now(): Date {
    return new Date(this.current);
  }
  set(date: Date | string): void {
    this.current = new Date(date);
  }
}

export const START = new Date("2027-01-01T10:00:00.000Z");

export interface TestContext {
  app: Express;
  db: Db;
  clock: FakeClock;
}

/** Fresh app + fresh SQLite database for every test, so tests never share state. */
export function createTestContext(): TestContext {
  const db = openDatabase(":memory:");
  const clock = new FakeClock(START);
  const app = createApp({
    db,
    clock,
    jwtSecret: "test-secret",
    jwtExpiresIn: "1h",
    clientOrigin: "*",
  });
  return { app, db, clock };
}

let emailCounter = 0;

export async function registerUser(
  ctx: TestContext,
  overrides: Partial<{ name: string; email: string; password: string }> = {},
) {
  emailCounter += 1;
  const body = {
    name: "Riya Sharma",
    email: `riya${emailCounter}@example.com`,
    password: "secret-pass-1",
    ...overrides,
  };
  const res = await request(ctx.app).post("/api/auth/register").send(body);
  if (res.status !== 201) {
    throw new Error(`registerUser failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return { token: res.body.token as string, user: res.body.user, password: body.password };
}

/** Registers a user, promotes them to admin directly in the database and returns their token. */
export async function registerAdmin(ctx: TestContext) {
  const { token, user } = await registerUser(ctx, { name: "Admin Person" });
  ctx.db.prepare("UPDATE users SET role = 'admin' WHERE id = ?").run(user.id);
  return { token, user: { ...user, role: "admin" } };
}

export function eventPayload(overrides: Record<string, unknown> = {}) {
  return {
    code: "JAZZ-0127",
    name: "Monsoon Jazz Night",
    venue: "Blue Frog, Mumbai",
    category: "concert",
    startsAt: "2027-02-01T14:30:00.000Z",
    price: 799.5,
    seatsAvailable: 100,
    description: "Two sets of live jazz.",
    ...overrides,
  };
}

export async function createEvent(
  ctx: TestContext,
  adminToken: string,
  overrides: Record<string, unknown> = {},
) {
  const res = await request(ctx.app)
    .post("/api/events")
    .set("Authorization", `Bearer ${adminToken}`)
    .send(eventPayload(overrides));
  if (res.status !== 201) {
    throw new Error(`createEvent failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body.event;
}

export const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
