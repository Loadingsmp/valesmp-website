import { credentials } from "../server/paypal.js";
import { json, mode, tester } from "../server/http.js";
import { rates } from "../server/rates.js";
import { keys } from "../server/tebex.js";
import { BASE } from "../shared/currency.js";

export default async function handler(req, res) {
  const m = mode(req);
  const paypal = credentials(m);
  const name = tester(req);
  const pay = name ? "test" : keys() && m === "live" ? "tebex" : paypal ? "paypal" : "";
  json(res, 200, { mode: name ? "sandbox" : m, pay, tester: name, clientId: pay === "paypal" ? paypal.id : null, currency: BASE, rates: await rates(), country: String(req.headers?.["x-vercel-ip-country"] || "") });
}
