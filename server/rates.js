import { BASE, CURRENCIES } from "../shared/currency.js";

const FRESH = 6 * 3600 * 1000;
const STALE = 7 * 24 * 3600 * 1000;
let kept = { at: 0, rates: {} };

export async function rates(fetcher = fetch, now = Date.now()) {
  if (now - kept.at < FRESH) return kept.rates;
  try {
    const wanted = Object.keys(CURRENCIES).filter((c) => c !== BASE).join(",");
    const res = await fetcher(`https://api.frankfurter.dev/v1/latest?base=${BASE}&symbols=${wanted}`, { signal: AbortSignal.timeout(4000) });
    const data = await res.json();
    const clean = Object.fromEntries(Object.entries(data.rates || {}).filter(([c, r]) => c in CURRENCIES && Number(r) > 0));
    if (!res.ok || !Object.keys(clean).length) throw new Error("No rates");
    kept = { at: now, rates: clean };
  } catch (e) {
    console.error("rates", e?.message);
    if (now - kept.at > STALE) return {};
  }
  return kept.rates;
}
