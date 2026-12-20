/**
 * Display formatters for USD cost totals anchored to official provider rate cards.
 */
const usdWholeFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const usdExactFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatUsd(usd: number): string {
  return usdWholeFormatter.format(Math.round(usd));
}

export function formatUsdExact(usd: number): string {
  return usdExactFormatter.format(usd);
}
