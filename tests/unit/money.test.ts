/** Money helper cases from the Phase 0 spec. */
import { describe, expect, it } from "vitest";
import { applyDiscount, formatUSD, splitEarning, toCents } from "@/lib/money";

describe("money", () => {
  it("parses two-decimal USD strings into cents", () => {
    expect(toCents("19.99")).toBe(1999);
    expect(toCents("19.9")).toBe(1990);
    expect(toCents("20")).toBe(2000);
  });

  it("rejects extra precision and negatives", () => {
    expect(() => toCents("19.999")).toThrow("INVALID_MONEY");
    expect(() => toCents("-1")).toThrow("INVALID_MONEY");
    expect(() => toCents("-0.01")).toThrow("INVALID_MONEY");
  });

  it("formats cents in en-US currency", () => {
    expect(formatUSD(1999)).toBe("$19.99");
    expect(formatUSD(0)).toBe("$0.00");
  });

  it("splits earnings so the parts always equal the price", () => {
    expect(splitEarning(2400, 30)).toEqual({ teacherCents: 1680, commissionCents: 720 });
    expect(splitEarning(1999, 30)).toEqual({ teacherCents: 1399, commissionCents: 600 });
    expect(splitEarning(5760, 30)).toEqual({ teacherCents: 4032, commissionCents: 1728 });
    for (const price of [0, 1, 99, 100, 1999, 2400, 5760, 100000]) {
      const split = splitEarning(price, 30);
      expect(split.teacherCents + split.commissionCents).toBe(price);
    }
  });

  it("applies a percentage discount", () => {
    expect(applyDiscount(2400, 20)).toBe(1920);
  });
});
