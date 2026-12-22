import { resolveSrv } from "node:dns/promises";
import { ping } from "../server/ping.js";

const HOST = "valesurvival.xyz";

export default async function handler(_req, res) {
  let players = null;
  try {
    const srv = await resolveSrv(`_minecraft._tcp.${HOST}`).catch(() => []);
    const { name, port } = srv[0] || { name: HOST, port: 25565 };
    const n = (await ping(name, port, HOST)).players?.online;
    if (Number.isInteger(n) && n >= 0) players = n;
  } catch (e) {
    console.error("online", e?.message);
  }
  res.status(200);
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "public, max-age=20, s-maxage=30");
  res.end(JSON.stringify({ players }));
}
