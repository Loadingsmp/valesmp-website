import { BY_ID, USERNAME, shown } from "../shared/catalog.js";
import { BASE } from "../shared/currency.js";
import { capture } from "./paypal.js";
import { send } from "./intake.js";
import { log, purchaseEmbed } from "./discord.js";

export function toDelivery(mode, order) {
  const unit = order?.purchase_units?.[0];
  if (!unit || unit.reference_id !== "valesmp") throw new Error("This is not a ValeSMP store order.");
  const cap = capture(order);
  if (order.status !== "COMPLETED" || !cap || cap.status !== "COMPLETED") return null;
  const name = String(unit.custom_id || "");
  if (!USERNAME.test(name)) throw new Error("The order has no valid player name.");
  const currency = cap.amount?.currency_code || unit.amount?.currency_code || BASE;
  const lines = (unit.items || []).map((it) => {
    const item = BY_ID[it.sku];
    const quantity = Number(it.quantity);
    const cents = Math.round(Number(it.unit_amount?.value || 0) * 100) * quantity;
    return {
      item: it.sku,
      amount: quantity,
      label: item ? item.name : String(it.name || it.sku).slice(0, 80),
      cents,
      shown: item ? shown(item, quantity) : `${quantity}x ${it.name}`,
    };
  });
  if (lines.length === 0) throw new Error("The order has no items.");
  return {
    txn: (mode === "sandbox" ? "TEST-" : "") + order.id,
    name,
    currency,
    total: cap.amount?.value || unit.amount?.value,
    captureId: cap.id,
    lines,
  };
}

export async function fulfil(mode, order, deps = {}) {
  const d = toDelivery(mode, order);
  if (!d) return { paid: false, status: order?.status || "UNKNOWN" };
  const sender = deps.send || send;
  const logger = deps.log || log;
  const result = await sender({
    txn: d.txn,
    name: d.name,
    currency: d.currency,
    lines: d.lines.map(({ item, amount, label, cents }) => ({ item, amount, label, cents })),
  });
  if (result.fresh) {
    await logger(purchaseEmbed({
      name: d.name,
      lines: d.lines.map((l) => l.shown),
      total: d.total,
      currency: d.currency,
      txn: order.id,
      captureId: d.captureId,
      mode,
      server: result.server,
    }));
  }
  return { paid: true, queued: true, fresh: result.fresh, name: d.name, items: d.lines.map((l) => l.shown), total: d.total, currency: d.currency, order: order.id };
}
