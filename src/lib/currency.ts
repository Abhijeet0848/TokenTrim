/**
 * Fixed USD -> INR conversion rate for display (checked Dec 2026: ~₹92/$1).
 * Cost engine calculations remain anchored to official USD rate cards.
 */
export const USD_TO_INR = 92;

const inrWholeFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inrExactFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const inrNumberWholeFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

export function usdToInr(usd: number): number {
  return usd * USD_TO_INR;
}

export function formatInr(usd: number): string {
  return inrWholeFormatter.format(Math.round(usdToInr(usd)));
}

export function formatInrExact(usd: number): string {
  return inrExactFormatter.format(usdToInr(usd));
}

export function formatInrAscii(usd: number): string {
  return `Rs. ${inrNumberWholeFormatter.format(Math.round(usdToInr(usd)))}`;
}
