import { describe, it, expect } from "vitest";
import { systemClock } from "../src/clock.js";

describe("systemClock", () => {
  it("returns the real current time", () => {
    const before = Date.now();
    const now = systemClock.now().getTime();
    expect(now).toBeGreaterThanOrEqual(before);
    expect(now).toBeLessThanOrEqual(Date.now());
  });
});
