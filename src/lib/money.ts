/** Integer USD cents, half-up rounding, and earning splits. */

function roundHalfUpDiv(numerator: number, denominator: number): number {
  return Math.floor((numerator + Math.floor(denominator / 2)) / denominator);
}

export function toCents(input: string): number {
  const value = input.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(value)) {
    throw new Error("INVALID_MONEY");
  }
  const [whole, fraction = ""] = value.split(".");
  const padded = `${fraction}00`.slice(0, 2);
  return Number(whole) * 100 + Number(padded);
}

export function formatUSD(cents: number): string {
  if (!Number.isInteger(cents)) throw new Error("INVALID_MONEY");
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

function share(priceCents: number, keepPct: number): number {
  if (!Number.isInteger(priceCents) || priceCents < 0) throw new Error("INVALID_MONEY");
  const hundredths = Math.round(keepPct * 100);
  if (hundredths < 0 || hundredths > 10000) throw new Error("INVALID_MONEY");
  return roundHalfUpDiv(priceCents * hundredths, 10000);
}

export function splitEarning(priceCents: number, ratePct: number): {
  teacherCents: number;
  commissionCents: number;
} {
  const teacherCents = share(priceCents, 100 - ratePct);
  return { teacherCents, commissionCents: priceCents - teacherCents };
}

export function applyDiscount(priceCents: number, pct: number): number {
  return share(priceCents, 100 - pct);
}
