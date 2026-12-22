export const BASE = "GBP";
export const CURRENCIES = { USD: 2, EUR: 2, GBP: 2, HUF: 0, PLN: 2, CZK: 2, SEK: 2, NOK: 2, DKK: 2, CHF: 2, CAD: 2, AUD: 2 };

export function rateOf(code, rates) {
  if (code === BASE) return 1;
  const r = Number(rates?.[code]);
  return code in CURRENCIES && Number.isFinite(r) && r > 0 ? r : 0;
}

export function convert(item, code, rates) {
  if (code === "USD" && item.usd) return item.usd;
  const rate = rateOf(code, rates);
  if (!rate) throw new Error("This currency is not available right now.");
  return code === BASE ? item.cents : Math.max(1, Math.round((item.cents / 100) * rate * 10 ** CURRENCIES[code]));
}
