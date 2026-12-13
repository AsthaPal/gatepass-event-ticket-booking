import { describe, it, expect } from "vitest";
import { toPaise, fromPaise } from "../src/money.js";

describe("money helpers", () => {
  it("converts rupees to whole paise without float drift", () => {
    expect(toPaise(799.5)).toBe(79950);
    expect(toPaise(0.1 + 0.2)).toBe(30);
    expect(toPaise(1234.56)).toBe(123456);
  });

  it("converts paise back to rupees", () => {
    expect(fromPaise(79950)).toBe(799.5);
    expect(fromPaise(0)).toBe(0);
  });
});
