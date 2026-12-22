import { USERNAME, priceOrder, shown } from "../shared/catalog.js";
import { BASE, localize } from "../shared/currency.js";
import { rates } from "../server/rates.js";
import { call, orderBody } from "../server/paypal.js";
import { body, json, mode } from "../server/http.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return json(res, 405, { error: "Use POST." });
  const b = body(req);
  const name = String(b.name || "").trim();
  if (!USERNAME.test(name)) return json(res, 400, { error: "Enter your Minecraft name (Bedrock players start it with a dot)." });
  let priced;
  try {
    const code = String(b.currency || BASE);
    priced = localize(priceOrder(b.lines), code, code === BASE ? {} : await rates());
  } catch (e) {
    return json(res, 400, { error: e.message });
  }
  if (b.total !== undefined && Number(b.total) !== priced.total) {
    return json(res, 409, { error: "The exchange rate just changed. Please check the new total and pay again.", stale: true, code: "eStale" });
  }
  try {
    const order = await call(mode(req), "POST", "/v2/checkout/orders", orderBody(name, priced, shown));
    return json(res, 200, { id: order.id });
  } catch (e) {
    console.error("checkout", e?.status, e?.message);
    return json(res, 502, { error: "PayPal could not start the payment. Please try again in a minute.", code: "ePaypal" });
  }
}
