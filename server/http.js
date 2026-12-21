import { timingSafeEqual } from "node:crypto";

export function json(res, status, data) {
  res.status(status);
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(data));
}

export function mode(req, env = process.env) {
  const key = String(req.headers?.["x-store-test"] || "");
  const want = String(env.STORE_TEST_KEY || "");
  if (!key || want.length < 16 || key.length !== want.length) return "live";
  return timingSafeEqual(Buffer.from(key), Buffer.from(want)) ? "sandbox" : "live";
}

export function body(req) {
  if (req.body && typeof req.body === "object") return req.body;
  try {
    return JSON.parse(req.body || "{}");
  } catch {
    return {};
  }
}
