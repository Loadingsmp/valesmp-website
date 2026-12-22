const HASH = /\/texture\/([a-f0-9]{50,64})$/;

export function textures(profile) {
  const raw = profile?.properties?.find((p) => p.name === "textures")?.value;
  if (!raw) return { head: null, cape: null };
  const t = JSON.parse(Buffer.from(raw, "base64").toString("utf8")).textures || {};
  return { head: HASH.exec(t.SKIN?.url || "")?.[1] || null, cape: HASH.exec(t.CAPE?.url || "")?.[1] || null };
}
