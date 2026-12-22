import { USERNAME, priceOrder } from "../shared/catalog.js";
import { basket, customer, keys } from "../server/tebex.js";
import { body, json } from "../server/http.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return json(res, 405, { error: "Use POST." });
  const b = body(req);
  const name = String(b.name || "").trim();
  if (!USERNAME.test(name)) return json(res, 400, { error: "Enter your Minecraft name (Bedrock players start it with a dot)." });
  const k = keys();
  if (!k) return json(res, 503, { error: "Checkout is being set up right now.", code: "off" });
  let order;
  try {
    order = priceOrder(b.lines);
  } catch (e) {
    return json(res, 400, { error: e.message });
  }
  try {
    const site = String(process.env.STORE_SITE || "https://www.valesmp.shop");
    return json(res, 200, await basket(k, { name, order, ip: customer(req.headers), site, away: b.away === true }));
  } catch (e) {
    console.error("checkout", e?.status, e?.message);
    return json(res, 502, { error: "The payment could not start. Please try again in a minute.", code: "eStart" });
  }
}
