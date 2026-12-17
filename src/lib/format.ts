const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inrPreciseFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Formats an integer amount in INR paise into an Indian Rupee string (e.g., ₹12,500).
 */
export function formatPriceInr(paise: number): string {
  const safePaise = Number.isFinite(paise) ? Math.max(0, Math.round(paise)) : 0;
  const rupees = safePaise / 100;
  return safePaise % 100 === 0
    ? inrFormatter.format(rupees)
    : inrPreciseFormatter.format(rupees);
}
