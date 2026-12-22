import { json } from "../server/http.js";
import { textures } from "../server/textures.js";

const ask = (url) => fetch(url, { signal: AbortSignal.timeout(4000), headers: { Accept: "application/json" } });
const none = { head: null, cape: null };

async function bedrock(name) {
  const id = await ask(`https://api.geysermc.org/v2/xbox/xuid/${encodeURIComponent(name.slice(1).replace(/_/g, " "))}`);
  const xuid = id.ok ? (await id.json()).xuid : null;
  if (!xuid) return { found: null, name, ...none };
  const skin = await ask(`https://api.geysermc.org/v2/skin/${xuid}`).catch(() => null);
  const texture = skin?.ok ? (await skin.json().catch(() => ({}))).texture_id : null;
  return { found: true, name, head: /^[a-f0-9]{50,64}$/.test(texture || "") ? texture : null, cape: null };
}

async function java(name) {
  const r = await ask(`https://api.mojang.com/users/profiles/minecraft/${encodeURIComponent(name)}`);
  if (r.status === 404 || r.status === 204) return { found: false, name, ...none };
  if (!r.ok) return { found: null, name, ...none };
  const { id, name: real } = await r.json();
  const p = await ask(`https://sessionserver.mojang.com/session/minecraft/profile/${id}`).catch(() => null);
  return { found: true, name: String(real || name), ...(p?.ok ? textures(await p.json()) : none) };
}

export default async function handler(req, res) {
  const name = String(req.query?.name || "");
  if (!/^\.?[A-Za-z0-9_]{2,16}$/.test(name)) return json(res, 400, { error: "Unknown name." });
  try {
    return json(res, 200, await (name.startsWith(".") ? bedrock(name) : java(name)));
  } catch (e) {
    console.error("player", e?.message);
    return json(res, 200, { found: null, name, ...none });
  }
}
