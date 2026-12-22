import { captureOrder, getOrder, verifyWebhook } from "../server/paypal.js";
import { fulfilOrder } from "../server/fulfil.js";
import { alertEmbed, log } from "../server/discord.js";
import { body, json } from "../server/http.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return json(res, 405, { error: "Use POST." });
  const m = req.query?.env === "sandbox" ? "sandbox" : "live";
  const event = body(req);
  const hookId = m === "sandbox" ? process.env.PAYPAL_SANDBOX_WEBHOOK_ID : process.env.PAYPAL_WEBHOOK_ID;
  if (hookId) {
    try {
      if (!(await verifyWebhook(m, req.headers, event, hookId))) return json(res, 401, { error: "Signature" });
    } catch (e) {
      console.error("webhook verify", e?.message);
      return json(res, 503, { error: "Verify" });
    }
  }
  const type = String(event.event_type || "");
  const r = event.resource || {};
  try {
    if (type === "CHECKOUT.ORDER.APPROVED") {
      const order = await captureOrder(m, r.id);
      await fulfilOrder(m, order);
    } else if (type === "PAYMENT.CAPTURE.COMPLETED") {
      const orderId = r.supplementary_data?.related_ids?.order_id;
      if (orderId) await fulfilOrder(m, await getOrder(m, orderId));
    } else if (["PAYMENT.CAPTURE.REFUNDED", "PAYMENT.CAPTURE.REVERSED", "PAYMENT.CAPTURE.DENIED"].includes(type)) {
      const orderId = r.supplementary_data?.related_ids?.order_id || "";
      let who = "";
      if (orderId) {
        try {
          who = (await getOrder(m, orderId)).purchase_units?.[0]?.custom_id || "";
        } catch {
          who = "";
        }
      }
      await log(alertEmbed(`Payment ${type.split(".").pop().toLowerCase()}${m === "sandbox" ? " (sandbox)" : ""}`,
        `Player \`${who || "unknown"}\`, ${r.amount?.value || "?"} ${r.amount?.currency_code || ""}, order \`${orderId || "?"}\`. Take the items back in game if needed.`));
    }
    return json(res, 200, { ok: true });
  } catch (e) {
    console.error("webhook", type, e?.message);
    return json(res, 503, { error: "Retry later" });
  }
}
