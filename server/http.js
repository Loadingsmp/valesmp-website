import { timingSafeEqual } from "node:crypto";
import { USERNAME } from "../shared/catalog.js";
import { sign } from "./intake.js";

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

export function tester(req, env = process.env, now = Date.now()) {
  const secret = String(env.STORE_INTAKE_SECRET || "");
  const [name, until, seal, more] = String(req.headers?.["x-store-test"] || "").split("~");
  if (secret.length < 32 || more !== undefined || !USERNAME.test(name) || !/^\d{10}$/.test(until || "") || !/^[0-9a-f]{64}$/.test(seal || "")) return "";
  if (Number(until) * 1000 < now) return "";
  return timingSafeEqual(Buffer.from(seal), Buffer.from(sign(secret, "test", `${name}.${until}`))) ? name : "";
}

export function body(req) {
  if (req.body && typeof req.body === "object") return req.body;
  try {
    return JSON.parse(req.body || "{}");
  } catch {
    return {};
  }
}
