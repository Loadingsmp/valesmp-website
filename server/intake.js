import { createHmac } from "node:crypto";

export function sign(secret, time, body) {
  return createHmac("sha256", secret).update(`${time}.${body}`).digest("hex");
}

export async function send(order, env = process.env, fetcher = fetch) {
  const secret = env.STORE_INTAKE_SECRET;
  const urls = String(env.STORE_INTAKE_URLS || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!secret || urls.length === 0) throw new Error("The server intake is not configured.");
  const body = JSON.stringify(order);
  let last = "no answer";
  for (const url of urls) {
    const time = String(Date.now());
    try {
      const res = await fetcher(`${url}/store/order`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Vale-Time": time, "X-Vale-Sign": sign(secret, time, body) },
        body,
        signal: AbortSignal.timeout(6000),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) return { fresh: Boolean(data.new), server: data.server || url };
      last = `${res.status} ${data.error || ""}`.trim();
      if (res.status === 400 || res.status === 401) break;
    } catch (e) {
      last = e?.name === "TimeoutError" ? "timeout" : String(e?.message || e);
    }
  }
  throw new Error(`No game server took the order (${last}).`);
}
