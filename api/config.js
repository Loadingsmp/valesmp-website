import { json } from "../server/http.js";
import { rates } from "../server/rates.js";
import { keys } from "../server/tebex.js";
import { BASE } from "../shared/currency.js";

export default async function handler(req, res) {
  json(res, 200, { open: Boolean(keys()), currency: BASE, rates: await rates(), country: String(req.headers?.["x-vercel-ip-country"] || "") });
}
