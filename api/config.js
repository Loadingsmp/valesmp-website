import { json, mode } from "../server/http.js";

export default function handler(req, res) {
  const m = mode(req);
  const clientId = m === "sandbox" ? process.env.PAYPAL_SANDBOX_CLIENT_ID : process.env.PAYPAL_CLIENT_ID;
  json(res, 200, { mode: m, clientId: clientId || null, currency: "USD" });
}
