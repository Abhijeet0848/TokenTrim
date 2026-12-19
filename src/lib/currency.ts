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

const usdNumberWholeFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

export function formatUsd(usd: number): string {
  return usdWholeFormatter.format(usd);
}

export function formatUsdExact(usd: number): string {
  return usdExactFormatter.format(usd);
}

export function formatUsdAscii(usd: number): string {
  return `$${usdNumberWholeFormatter.format(usd)}`;
}
