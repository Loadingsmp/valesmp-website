import { BY_ID, USERNAME, shown as label } from "../shared/catalog.js";
import { BASE as COIN, fixed } from "../shared/currency.js";

const BASE = {
  live: "https://api-m.paypal.com",
  sandbox: "https://api-m.sandbox.paypal.com",
};

export function credentials(mode, env = process.env) {
  const id = mode === "sandbox" ? env.PAYPAL_SANDBOX_CLIENT_ID : env.PAYPAL_CLIENT_ID;
  const secret = mode === "sandbox" ? env.PAYPAL_SANDBOX_CLIENT_SECRET : env.PAYPAL_CLIENT_SECRET;
  if (!id || !secret) return null;
  return { id, secret };
}

export class PayPalError extends Error {
  constructor(status, body) {
    super(body?.details?.[0]?.description || body?.message || body?.error_description || `PayPal answered ${status}`);
    this.status = status;
    this.body = body;
    this.issue = body?.details?.[0]?.issue || body?.name || "";
  }
}

const cache = new Map();

async function token(mode, fetcher) {
  const hit = cache.get(mode);
  if (hit && hit.until > Date.now()) return hit.token;
  const c = credentials(mode);
  if (!c) throw new Error(`PayPal ${mode} credentials are not set.`);
  const res = await fetcher(`${BASE[mode]}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${c.id}:${c.secret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new PayPalError(res.status, data);
  cache.set(mode, { token: data.access_token, until: Date.now() + Math.max(60, (data.expires_in || 300) - 120) * 1000 });
  return data.access_token;
}

export async function call(mode, method, path, body, headers = {}, fetcher = fetch) {
  const t = await token(mode, fetcher);
  const res = await fetcher(`${BASE[mode]}${path}`, {
    method,
    headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json", ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  if (!res.ok) throw new PayPalError(res.status, data);
  return data;
}

export function orderBody(name, order, shown) {
  const currency = order.code;
  const value = fixed(order.total, currency);
  return {
    intent: "CAPTURE",
    purchase_units: [
      {
        reference_id: "valesmp",
        custom_id: name,
        description: `ValeSMP store order for ${name}`.slice(0, 127),
        soft_descriptor: "VALESMP",
        amount: {
          currency_code: currency,
          value,
          breakdown: { item_total: { currency_code: currency, value } },
        },
        items: order.lines.map((l) => ({
          name: l.item.name.slice(0, 127),
          sku: l.item.id,
          description: shown(l.item, l.quantity).slice(0, 127),
          quantity: String(l.quantity),
          unit_amount: { currency_code: currency, value: fixed(l.unit, currency) },
          category: "DIGITAL_GOODS",
        })),
      },
    ],
    payment_source: {
      paypal: {
        experience_context: {
          brand_name: "ValeSMP",
          shipping_preference: "NO_SHIPPING",
          user_action: "PAY_NOW",
          landing_page: "LOGIN",
        },
      },
    },
  };
}

export async function getOrder(mode, id, fetcher = fetch) {
  return call(mode, "GET", `/v2/checkout/orders/${encodeURIComponent(id)}`, undefined, {}, fetcher);
}

export async function captureOrder(mode, id, fetcher = fetch) {
  try {
    return await call(mode, "POST", `/v2/checkout/orders/${encodeURIComponent(id)}/capture`, undefined, { "PayPal-Request-Id": `capture-${id}`, Prefer: "return=representation" }, fetcher);
  } catch (e) {
    if (e instanceof PayPalError && (e.issue === "ORDER_ALREADY_CAPTURED" || e.status === 422)) {
      const o = await getOrder(mode, id, fetcher);
      if (o.status === "COMPLETED") return o;
    }
    throw e;
  }
}

export async function whole(mode, order, fetcher = fetch) {
  const unit = order?.purchase_units?.[0];
  if (unit?.custom_id && unit.items?.length) return order;
  return getOrder(mode, order.id, fetcher);
}

export async function verifyWebhook(mode, headers, event, webhookId, fetcher = fetch) {
  const data = await call(mode, "POST", "/v1/notifications/verify-webhook-signature", {
    auth_algo: headers["paypal-auth-algo"],
    cert_url: headers["paypal-cert-url"],
    transmission_id: headers["paypal-transmission-id"],
    transmission_sig: headers["paypal-transmission-sig"],
    transmission_time: headers["paypal-transmission-time"],
    webhook_id: webhookId,
    webhook_event: event,
  }, {}, fetcher);
  return data.verification_status === "SUCCESS";
}

export function capture(order) {
  return order?.purchase_units?.[0]?.payments?.captures?.[0] || null;
}

export function delivery(mode, order) {
  const unit = order?.purchase_units?.[0];
  if (!unit || unit.reference_id !== "valesmp") throw new Error("This is not a ValeSMP store order.");
  const cap = capture(order);
  if (order.status !== "COMPLETED" || !cap || cap.status !== "COMPLETED") return null;
  const name = String(unit.custom_id || "");
  if (!USERNAME.test(name)) throw new Error("The order has no valid player name.");
  const test = mode === "sandbox";
  const lines = [];
  const unknown = [];
  for (const it of unit.items || []) {
    const item = BY_ID[it.sku];
    const amount = Number(it.quantity);
    if (item) lines.push({ item: item.id, amount, label: item.name, cents: Math.round(Number(it.unit_amount?.value || 0) * 100) * amount, shown: label(item, amount) });
    else unknown.push(`${amount}x ${String(it.name || it.sku).slice(0, 80)}`);
  }
  if (!lines.length && !unknown.length) throw new Error("The order has no items.");
  return {
    txn: (test ? "TEST-" : "") + order.id,
    payment: order.id,
    name,
    test,
    currency: cap.amount?.currency_code || unit.amount?.currency_code || COIN,
    total: cap.amount?.value || unit.amount?.value,
    method: "PayPal",
    lines,
    unknown,
  };
}
