export async function log(embed, env = process.env, fetcher = fetch) {
  const url = env.DISCORD_WEBHOOK_URL;
  if (!url) return false;
  try {
    const res = await fetcher(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "ValeSMP Store", allowed_mentions: { parse: [] }, embeds: [embed] }),
      signal: AbortSignal.timeout(5000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function purchaseEmbed({ name, lines, total, currency, txn, captureId, mode, server }) {
  const sandbox = mode === "sandbox";
  return {
    title: sandbox ? "Test purchase (PayPal sandbox)" : "New purchase",
    color: sandbox ? 0x9aa4b2 : 0x71f521,
    thumbnail: { url: `https://mc-heads.net/head/${encodeURIComponent(name.replace(/^\./, ""))}/96` },
    fields: [
      { name: "Player", value: `\`${name}\``, inline: true },
      { name: "Total", value: `${total} ${currency}`, inline: true },
      { name: "Queued on", value: server || "-", inline: true },
      { name: "Items", value: lines.map((l) => `• ${l}`).join("\n").slice(0, 1000) || "-" },
      { name: "PayPal order", value: `\`${txn}\``, inline: true },
      { name: "Capture", value: captureId ? `\`${captureId}\`` : "-", inline: true },
    ],
    timestamp: new Date().toISOString(),
    footer: { text: "valesmp.shop" },
  };
}

export function alertEmbed(title, description, colour = 0xff5555) {
  return { title, description, color: colour, timestamp: new Date().toISOString(), footer: { text: "valesmp.shop" } };
}
