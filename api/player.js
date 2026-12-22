import { json } from "../server/http.js";

const ask = (url) => fetch(url, { signal: AbortSignal.timeout(4000), headers: { Accept: "application/json" } });

export default async function handler(req, res) {
  const name = String(req.query?.name || "");
  if (!/^\.?[A-Za-z0-9_]{2,16}$/.test(name)) return json(res, 400, { error: "Unknown name." });
  try {
    if (name.startsWith(".")) {
      const id = await ask(`https://api.geysermc.org/v2/xbox/xuid/${encodeURIComponent(name.slice(1).replace(/_/g, " "))}`);
      const xuid = id.ok ? (await id.json()).xuid : null;
      if (!xuid) return json(res, 200, { found: null, name, head: null });
      const skin = await ask(`https://api.geysermc.org/v2/skin/${xuid}`);
      const texture = skin.ok ? (await skin.json()).texture_id : null;
      return json(res, 200, { found: true, name, head: /^[a-f0-9]{40,64}$/.test(texture || "") ? texture.padStart(64, "0") : null });
    }
    const r = await ask(`https://api.mojang.com/users/profiles/minecraft/${encodeURIComponent(name)}`);
    if (r.status === 404 || r.status === 204) return json(res, 200, { found: false, name, head: null });
    if (!r.ok) return json(res, 200, { found: null, name, head: name });
    const real = String((await r.json()).name || name);
    return json(res, 200, { found: true, name: real, head: real });
  } catch (e) {
    console.error("player", e?.message);
    return json(res, 200, { found: null, name, head: name.startsWith(".") ? null : name });
  }
}
