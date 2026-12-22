import { randomBytes } from "node:crypto";
import { USERNAME, shown } from "../shared/catalog.js";
import { fixed } from "../shared/currency.js";
import { itemOf } from "./tebex.js";
import { delivery, whole } from "./paypal.js";
import { send } from "./intake.js";
import { alertEmbed, log, purchaseEmbed } from "./discord.js";

const COMPLETE = 1;

export function split(total, weights) {
  const all = weights.reduce((a, b) => a + b, 0);
  let left = total;
  return weights.map((w, i) => {
    const part = i === weights.length - 1 ? left : Math.round((total * w) / all);
    left -= part;
    return part;
  });
}

export function toDelivery(payment) {
  const txn = String(payment?.transaction_id || "");
  if (!/^[A-Za-z0-9_-]{6,58}$/.test(txn)) throw new Error("The payment has no usable number.");
  if (Number(payment.status?.id) !== COMPLETE) return null;
  const products = Array.isArray(payment.products) ? payment.products : [];
  const names = [products[0]?.custom?.player, products[0]?.username?.username, payment.customer?.username?.username].map((n) => String(n || ""));
  const name = names.find((n) => USERNAME.test(n));
  if (!name) throw new Error("The payment has no valid player name.");
  const known = new Map();
  const unknown = [];
  for (const p of products) {
    const item = itemOf(p.name);
    const amount = Number(p.quantity) || 1;
    if (item) known.set(item, (known.get(item) || 0) + amount);
    else unknown.push(`${amount}x ${String(p.name).slice(0, 80)}`);
  }
  const paid = payment.price_paid || payment.price || {};
  const list = [...known];
  const parts = split(Math.round(Number(paid.amount || 0) * 100), list.map(([item, n]) => item.cents * n));
  const test = /test/i.test(String(payment.payment_method?.name || ""));
  return {
    txn: (test ? "TEST-" : "") + txn,
    payment: txn,
    name,
    test,
    currency: String(paid.currency || "GBP"),
    total: Number(paid.amount || 0).toFixed(2),
    method: String(payment.payment_method?.name || ""),
    lines: list.map(([item, amount], i) => ({ item: item.id, amount, label: item.name, cents: parts[i], shown: shown(item, amount) })),
    unknown,
  };
}

export const mayTest = (name, env = process.env) => String(env.TEBEX_TEST_NAMES || "").split(",").map((n) => n.trim().toLowerCase()).filter(Boolean).includes(name.toLowerCase());

export async function hand(d, deps = {}) {
  const sender = deps.send || send;
  const logger = deps.log || log;
  if (d.unknown.length) await logger(alertEmbed("Hand these items out yourself", `Player \`${d.name}\`, payment \`${d.payment}\`: ${d.unknown.join(", ")}. The store does not know these packages.`));
  if (!d.lines.length) return { paid: true, unknown: true };
  const result = await sender({
    txn: d.txn,
    name: d.name,
    currency: d.currency,
    lines: d.lines.map(({ item, amount, label, cents }) => ({ item, amount, label, cents })),
  });
  if (result.fresh) await logger(purchaseEmbed({ ...d, lines: d.lines.map((l) => l.shown), server: result.server }));
  return { paid: true, queued: true, fresh: result.fresh, name: d.name, items: d.lines.map((l) => l.shown), order: d.payment };
}

export async function fulfil(payment, deps = {}) {
  const d = toDelivery(payment);
  if (!d) return { paid: false };
  if (d.test && !mayTest(d.name, deps.env)) {
    await (deps.log || log)(alertEmbed("Test payment ignored", `Player \`${d.name}\`, payment \`${d.payment}\`. Test payments only count for the names in TEBEX_TEST_NAMES. Switch the test mode off at Tebex when nobody is testing.`));
    return { paid: true, ignored: true };
  }
  return hand(d, deps);
}

export async function giveTest(name, order, deps = {}) {
  const txn = `TEST-${randomBytes(8).toString("hex").toUpperCase()}`;
  return hand({
    txn,
    payment: txn,
    name,
    test: true,
    currency: order.code,
    total: fixed(order.total, order.code),
    method: "Test, nothing was paid",
    lines: order.lines.map((l) => ({ item: l.item.id, amount: l.quantity, label: l.item.name, cents: Math.round(Number(fixed(l.unit, order.code)) * 100) * l.quantity, shown: shown(l.item, l.quantity) })),
    unknown: [],
  }, deps);
}

export async function fulfilOrder(mode, order, deps = {}) {
  const d = delivery(mode, await whole(mode, order, deps.fetcher));
  return d ? hand(d, deps) : { paid: false, status: order?.status || "UNKNOWN" };
}
