import { USERNAME, priceOrder, shown } from "../shared/catalog.js";
import { BASE, localize } from "../shared/currency.js";
import { rates } from "../server/rates.js";
import { basket, customer, keys } from "../server/tebex.js";
import { call, credentials, orderBody } from "../server/paypal.js";
import { giveTest } from "../server/fulfil.js";
import { body, json, mode, tester } from "../server/http.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return json(res, 405, { error: "Use POST." });
  const b = body(req);
  const m = mode(req);
  const free = b.pay === "test" ? tester(req) : "";
  if (b.pay === "test" && !free) return json(res, 403, { error: "This test link is not valid any more.", code: "off" });
  const name = free || String(b.name || "").trim();
  if (!USERNAME.test(name)) return json(res, 400, { error: "Enter your Minecraft name (Bedrock players start it with a dot)." });
  const k = b.pay === "tebex" ? keys() : null;
  if (!free && (b.pay === "tebex" ? !k : !credentials(m))) return json(res, 503, { error: "Checkout is being set up right now.", code: "off" });
  let order;
  try {
    order = priceOrder(b.lines);
    if (!k) {
      const code = String(b.currency || BASE);
      order = localize(order, code, code === BASE ? {} : await rates());
    }
  } catch (e) {
    return json(res, 400, { error: e.message });
  }
  if (!k && b.total !== undefined && Number(b.total) !== order.total) {
    return json(res, 409, { error: "The exchange rate just changed. Please check the new total and pay again.", stale: true, code: "eStale" });
  }
  try {
    if (free) return json(res, 200, await giveTest(free, order));
    if (k) {
      const site = String(process.env.STORE_SITE || "https://www.valesmp.shop");
      return json(res, 200, await basket(k, { name, order, ip: customer(req.headers), site, away: b.away === true }));
    }
    const made = await call(m, "POST", "/v2/checkout/orders", orderBody(name, order, shown));
    return json(res, 200, { id: made.id });
  } catch (e) {
    console.error("checkout", b.pay || "paypal", e?.status, e?.message);
    return json(res, 502, { error: "The payment could not start. Please try again in a minute.", code: "eStart" });
  }
}
