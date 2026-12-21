import { CURRENCY, USERNAME, money, priceOrder, shown } from "../shared/catalog.js";
import { call, orderBody } from "../server/paypal.js";
import { body, json, mode } from "../server/http.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return json(res, 405, { error: "Use POST." });
  const b = body(req);
  const name = String(b.name || "").trim();
  if (!USERNAME.test(name)) return json(res, 400, { error: "Enter your Minecraft name (Bedrock players start it with a dot)." });
  let priced;
  try {
    priced = priceOrder(b.lines);
  } catch (e) {
    return json(res, 400, { error: e.message });
  }
  try {
    const order = await call(mode(req), "POST", "/v2/checkout/orders", orderBody(name, priced, money, shown, CURRENCY));
    return json(res, 200, { id: order.id });
  } catch (e) {
    console.error("checkout", e?.status, e?.message);
    return json(res, 502, { error: "PayPal could not start the payment. Please try again in a minute." });
  }
}
