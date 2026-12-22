import { json } from "../server/http.js";

export default async function handler(req, res) {
  const id = String(req.query?.id || "").toLowerCase().replace(/^0+/, "");
  if (!/^[a-f0-9]{50,64}$/.test(id)) return json(res, 400, { error: "Unknown skin." });
  try {
    const r = await fetch(`https://textures.minecraft.net/texture/${id}`, { signal: AbortSignal.timeout(6000) });
    const type = r.headers.get("content-type") || "";
    if (!r.ok || !type.startsWith("image/png")) return json(res, r.status === 404 ? 404 : 502, { error: "No skin." });
    const png = Buffer.from(await r.arrayBuffer());
    if (png.length > 200000) return json(res, 502, { error: "No skin." });
    res.status(200);
    res.setHeader("Content-Type", "image/png");
    res.setHeader("Cache-Control", "public, max-age=31536000, s-maxage=31536000, immutable");
    res.end(png);
  } catch (e) {
    console.error("skin", e?.message);
    return json(res, 502, { error: "No skin." });
  }
}
