import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { ITEMS, shown } from "../shared/catalog.js";
import { BASE } from "../shared/currency.js";

const API = "https://headless.tebex.io/api";
const FRESH = 5 * 60 * 1000;
let kept = { at: 0, token: "", found: null };

export const title = (item) => shown(item, 1);
const plain = (s) => String(s || "").trim().replace(/\s+/g, " ").toLowerCase();
const byTitle = new Map(ITEMS.map((i) => [plain(title(i)), i]));

export const itemOf = (name) => byTitle.get(plain(name)) || null;

export function keys(env = process.env) {
  const token = String(env.TEBEX_PUBLIC_TOKEN || "").trim();
  const secret = String(env.TEBEX_PRIVATE_KEY || "").trim();
  return token && secret ? { token, secret } : null;
}

export class TebexError extends Error {
  constructor(status, body) {
    super(String(body?.detail || body?.message || body?.title || `Tebex answered ${status}`).slice(0, 300));
    this.status = status;
  }
}

async function call(k, method, path, body, fetcher) {
  const res = await fetcher(API + path, {
    method,
    headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Basic ${Buffer.from(`${k.token}:${k.secret}`).toString("base64")}` },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new TebexError(res.status, data);
  return data.data ?? data;
}

export function compare(packages) {
  const found = {};
  const wrong = [];
  for (const item of ITEMS) {
    const p = packages.find((x) => plain(x.name) === plain(title(item)));
    if (!p) {
      wrong.push(`${title(item)}: missing`);
      continue;
    }
    const prices = [p.base_price, p.total_price].map((n) => Math.round(Number(n) * 100));
    if (p.currency !== BASE) wrong.push(`${title(item)}: currency is ${p.currency}, expected ${BASE}`);
    else if (!prices.includes(item.cents)) wrong.push(`${title(item)}: costs ${p.base_price}, expected ${(item.cents / 100).toFixed(2)}`);
    else found[item.id] = p.ident || p.id;
  }
  return { found, wrong };
}

export async function catalogue(k, fetcher = fetch, now = Date.now()) {
  if (kept.found && kept.token === k.token && now - kept.at < FRESH) return kept.found;
  const { found, wrong } = compare(await call(k, "GET", `/accounts/${k.token}/packages`, undefined, fetcher));
  if (wrong.length) console.error("tebex packages", wrong.join("; "));
  kept = { at: now, token: k.token, found };
  return found;
}

export function customer(headers = {}) {
  const ip = String(headers["x-real-ip"] || headers["x-forwarded-for"] || "").split(",")[0].trim();
  return /^[0-9a-f.:]{3,45}$/i.test(ip) && !/^(127\.|10\.|192\.168\.|::1|::ffff:127\.)/.test(ip) ? ip : "";
}

export async function basket(k, { name, order, ip, site, away }, fetcher = fetch) {
  const found = await catalogue(k, fetcher);
  const lost = order.lines.find((l) => !found[l.item.id]);
  if (lost) throw new Error(`${title(lost.item)} is not set up at Tebex.`);
  const b = await call(k, "POST", `/accounts/${k.token}/baskets`, {
    username: name,
    ...(ip ? { ip_address: ip } : {}),
    complete_url: `${site}/survival?paid=1`,
    cancel_url: `${site}/survival`,
    complete_auto_redirect: Boolean(away),
    custom: { player: name },
  }, fetcher);
  if (!/^[A-Za-z0-9-]{6,80}$/.test(String(b.ident))) throw new Error("Tebex sent no basket.");
  let last = b;
  for (const l of order.lines) {
    last = await call(k, "POST", `/baskets/${b.ident}/packages`, { package_id: found[l.item.id], quantity: l.quantity, custom: { player: name } }, fetcher);
  }
  const url = String(last.links?.checkout || b.links?.checkout || `https://pay.tebex.io/${b.ident}`);
  if (!/^https:\/\/([a-z0-9-]+\.)*tebex\.io\//.test(url)) throw new Error("Tebex sent a strange address.");
  return { ident: b.ident, url };
}

export function signed(raw, signature, secret) {
  if (!secret || !/^[a-f0-9]{64}$/i.test(String(signature || ""))) return false;
  const want = createHmac("sha256", secret).update(createHash("sha256").update(raw).digest("hex")).digest();
  return timingSafeEqual(want, Buffer.from(signature, "hex"));
}
