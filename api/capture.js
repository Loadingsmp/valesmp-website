import { captureOrder } from "../server/paypal.js";
import { fulfilOrder } from "../server/fulfil.js";
import { alertEmbed, log } from "../server/discord.js";
import { body, json, mode } from "../server/http.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return json(res, 405, { error: "Use POST." });
  const id = String(body(req).id || "");
  if (!/^[A-Z0-9]{8,40}$/.test(id)) return json(res, 400, { error: "Unknown order." });
  const m = mode(req);
  let order;
  try {
    order = await captureOrder(m, id);
  } catch (e) {
    console.error("capture", id, e?.status, e?.issue, e?.message);
    const declined = e?.issue === "INSTRUMENT_DECLINED";
    return json(res, declined ? 402 : 502, { error: declined ? "Your payment method was declined. Please choose another one." : "PayPal could not finish the payment. Nothing was charged twice; please try again." , retry: declined, code: declined ? "eDeclined" : "eCapture" });
  }
  try {
    const out = await fulfilOrder(m, order);
    if (!out.paid) return json(res, 409, { error: `The payment is ${String(out.status).toLowerCase()}. Delivery starts once PayPal completes it.`, code: "ePending" });
    return json(res, 200, out);
  } catch (e) {
    console.error("fulfil", id, e?.message);
    if (!body(req).again) await log(alertEmbed("Paid, but not delivered yet", `Order \`${id}\`: ${String(e?.message).slice(0, 200)} The store tries again while the buyer's page is open.`));
    return json(res, 202, { paid: true, queued: false, order: id, error: "Your payment went through. The game server did not answer yet, your items are delivered automatically as soon as it does." });
  }
}
