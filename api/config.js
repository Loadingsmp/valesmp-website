import { json, mode } from "../server/http.js";
import { rates } from "../server/rates.js";

export default async function handler(req, res) {
  const m = mode(req);
  const clientId = m === "sandbox" ? process.env.PAYPAL_SANDBOX_CLIENT_ID : process.env.PAYPAL_CLIENT_ID;
  json(res, 200, { mode: m, clientId: clientId || null, currency: "USD", rates: await rates(), country: String(req.headers?.["x-vercel-ip-country"] || "") });
}
