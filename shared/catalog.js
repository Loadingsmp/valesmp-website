export const MIN_ORDER_CENTS = 100;
export const MAX_LINES = 20;
export const RANK_DAYS = 30;
export const SALE = { percent: 15, categories: ["ranks", "spawners"] };

export function lowered(price, percent = SALE.percent) {
  return Math.round((price * (100 - percent)) / 100);
}

export function onSale(item, sale = SALE) {
  if (!(sale.percent > 0) || !sale.categories.includes(item.category)) return item;
  const { cents, usd } = item;
  const now = { cents: lowered(cents, sale.percent), ...(usd ? { usd: lowered(usd, sale.percent) } : {}) };
  return { ...item, ...now, before: { cents, ...(usd ? { usd } : {}) } };
}

export const CATEGORIES = [
  { id: "ranks", name: "Ranks", blurb: "Monthly ranks with perks on every SMP server." },
  { id: "spawners", name: "Spawners", blurb: "Stackable SmartSpawner spawners, sold in packs of 100." },
  { id: "keys", name: "Crate Keys", blurb: "Keys go straight to your /keys balance. Every crate lets you pick your reward." },
];

const rank = (id, name, cents, usd, group, tier, colour, deep, dark, perks) => ({
  id, category: "ranks", name: `${name} Rank`, short: name, cents, usd, unit: 1, max: 1, tier, colour, deep, dark, days: RANK_DAYS, perks,
  commands: [`lp user %player% parent addtemp ${group} ${RANK_DAYS}d accumulate`],
});

const perks = (name, homes, slots, coins, kits, inside) => [
  ["Homes", `${homes}`, "instead of 2"],
  ["Auction slots", `${slots}`, "instead of 6"],
  ["Coins every hour", `${coins}`, "even while AFK"],
  ["Kits every day", `${kits}`, inside],
];

export const RANKS = [
  rank("rank-premium", "Premium", 629, 799, "premium", 1, "#22CFE6", "#0FA3BE", "#0B5E70", perks("Premium", 7, 8, 60, 2, "netherite gear, 21 totems")),
  rank("rank-ultimate", "Ultimate", 999, 1299, "ultimate", 2, "#FF8A14", "#F07A0C", "#97430A", perks("Ultimate", 9, 10, 120, 3, "netherite gear, 21 totems")),
  rank("rank-eternal", "Eternal", 1549, 1999, "eternal", 3, "#B4B0FF", "#7C74F0", "#3F3899", perks("Eternal", 12, 12, 180, 4, "netherite gear, 21 totems")),
  rank("rank-vale", "Vale", 2349, 2999, "vale", 4, "#B2FF1C", "#5FB512", "#2C6408", perks("Vale", 15, 14, 240, 5, "full netherite set, 21 totems")),
].map((i) => onSale(i));

const spawner = (mob, name, cents, perHour, drops, head) => ({
  id: `spawner-${mob.replace(/_/g, "-")}`, category: "spawners", name: `${name} Spawner`, short: name, cents, unit: 100, max: 10,
  mob, perHour, drops, stack: 64, head,
  commands: [`smartspawner give %player% ${mob} %amount%`],
});

export const SPAWNERS = [
  spawner("evoker", "Evoker", 2499, 135000, "Totems of Undying, Emeralds", "630ce775edb65db8c2741bdfae84f3c0d0285aba93afadc74900d55dfd9504a5"),
  spawner("wither_skeleton", "Wither Skeleton", 2499, 5572, "Coal, Bones, Wither Skulls", "ba96e9d76bed30090ce6e2d8425996594eec6d68ac88cf07356e9814834243ec"),
  spawner("panda", "Panda", 1899, 23276, "Bamboo", "d5c3d618a70cc062e2edfaed15173e2a32ab6d773cf6050452e1b97fc66fb388"),
  spawner("blaze", "Blaze", 1899, 15517, "Blaze Rods", "737623f79f7eb4f3f80da65b652cc44b2148eea41f9ffe2e86a23bdf49ab77b1"),
  spawner("skeleton", "Skeleton", 1899, 3401, "Bones, Arrows, Bows", "22795c3c6f36d67decf9a3195e128040bec5226b055f2b16d46fa19a9180e023"),
  spawner("iron_golem", "Iron Golem", 1599, 12724, "Iron Ingots, Poppies", "4271913a3fc8f56bdf6b90a4b4ed6a05c562ce0076b5344d444fb2b040ae57d"),
  spawner("creeper", "Creeper", 1399, 9310, "Gunpowder", "ba5e95735a3f3772b1b485e1502807ae396a72c61bfd36ab41fa71bec2f64aa2"),
  spawner("witch", "Witch", 1399, 4226, "Redstone, Glowstone, Gunpowder", "20e13d18474fc94ed55aeb7069566e4687d773dac16f4c3f8722fc95bf9f2dfa"),
  spawner("spider", "Spider", 1399, 4159, "String, Spider Eyes", "35e248da2e108f09813a6b848a0fcef111300978180eda41d3d1a7a8e4dba3c3"),
].map((i) => onSale(i));

const key = (id, name, cents, crate, unit, colour, picks) => ({
  id, category: "keys", name: `${name} Key`, short: name, cents, unit, max: 64, crate, colour, picks,
  commands: [`keys give %player% ${crate} %amount% balance`],
});

export const KEYS = [
  key("key-common", "Common", 100, "common", 1, "#C9D1D9", "Pick one enchanted diamond helmet, chestplate, leggings, boots, sword, pickaxe or axe."),
  key("key-sapphire", "Sapphire", 280, "tools-crate", 1, "#2E6BFF", "Pick one special tool: drill, harvester, shovel, axe, ender pearl, water bucket or lava bucket."),
  key("key-spawner", "Spawner", 420, "spawner-crate", 10, "#3498DB", "Each key picks one spawner: skeleton, iron golem, panda, blaze, spider, cow or creeper."),
  key("key-blossom", "Blossom", 585, "netherite", 1, "#FF7DB4", "Pick one enchanted netherite armour piece, sword, pickaxe or axe."),
  key("key-vale", "Vale", 585, "loot-crate", 1, "#5FB512", "Pick an enchanted golden apple, a mace, a netherite spear, a riptide trident or a netherite pickaxe."),
].map((i) => onSale(i));

export const ITEMS = [...RANKS, ...SPAWNERS, ...KEYS];
export const BY_ID = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

export function lineLabel(item) {
  return item.name;
}

export function shown(item, quantity) {
  const n = quantity * item.unit;
  return n === 1 && item.unit === 1 ? item.name : `${n}x ${item.name}`;
}

export function priceOrder(lines) {
  if (!Array.isArray(lines) || lines.length === 0 || lines.length > MAX_LINES) throw new Error("Your cart is empty.");
  const seen = new Set();
  const out = [];
  for (const raw of lines) {
    const item = BY_ID[String(raw?.id ?? "")];
    const quantity = Number(raw?.quantity);
    if (!item) throw new Error("An item in your cart is no longer sold.");
    if (seen.has(item.id)) throw new Error("An item is in your cart twice.");
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > item.max) throw new Error(`Choose between 1 and ${item.max} of ${item.name}.`);
    seen.add(item.id);
    out.push({ item, quantity, cents: item.cents * quantity });
  }
  const total = out.reduce((s, l) => s + l.cents, 0);
  if (total < MIN_ORDER_CENTS) throw new Error("The smallest order is £1.00.");
  return { lines: out, total };
}

export function money(cents) {
  return (cents / 100).toFixed(2);
}

export const USERNAME = /^\.?[A-Za-z0-9_]{2,16}$/;
