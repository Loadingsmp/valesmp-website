import { signed } from "../server/tebex.js";
import { fulfil } from "../server/fulfil.js";
import { alertEmbed, log } from "../server/discord.js";

const LOUD = {
  "payment.refunded": "Payment refunded",
  "payment.dispute.opened": "Dispute opened",
  "payment.dispute.won": "Dispute won",
  "payment.dispute.lost": "Dispute lost",
  "payment.dispute.closed": "Dispute closed",
};

const answer = (status, data) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export async function POST(request) {
  const raw = await request.text();
  if (raw.length > 200000 || !signed(raw, request.headers.get("x-signature"), process.env.TEBEX_WEBHOOK_SECRET)) return answer(404, { error: "Not found" });
  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    return answer(400, { error: "Body" });
  }
  const type = String(event.type || "");
  if (type === "validation.webhook") return answer(200, { id: event.id });
  const s = event.subject || {};
  try {
    if (type === "payment.completed") {
      await fulfil(s);
    } else if (LOUD[type]) {
      const paid = s.price_paid || s.price || {};
      await log(alertEmbed(LOUD[type], `Player \`${s.customer?.username?.username || "unknown"}\`, ${paid.amount ?? "?"} ${paid.currency || ""}, payment \`${s.transaction_id || "?"}\`: ${(s.products || []).map((p) => `${p.quantity}x ${p.name}`).join(", ").slice(0, 600)}`));
    }
    return answer(200, { id: event.id });
  } catch (e) {
    console.error("tebex", type, s.transaction_id, e?.message);
    await log(alertEmbed("Delivery waits", `Payment \`${s.transaction_id || "?"}\` could not be handed to the game servers: ${String(e?.message).slice(0, 300)} Tebex sends it again.`));
    return answer(503, { error: "Retry later" });
  }
}
