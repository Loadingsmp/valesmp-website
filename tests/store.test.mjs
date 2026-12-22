import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash, createHmac } from "node:crypto";
import { ITEMS, BY_ID, KEYS, priceOrder, shown, USERNAME, SPAWNERS } from "../shared/catalog.js";
import { BASE, convert } from "../shared/currency.js";
import { basket, compare, customer, itemOf, signed, title } from "../server/tebex.js";
import { sign, send } from "../server/intake.js";
import { fulfil, split, toDelivery } from "../server/fulfil.js";

test("catalogue ids are unique and safe for the game server", () => {
  assert.equal(new Set(ITEMS.map((i) => i.id)).size, ITEMS.length);
  for (const i of ITEMS) {
    assert.match(i.id, /^[a-z0-9-]{2,48}$/);
    assert.ok(Number.isInteger(i.cents) && i.cents > 0, i.id);
    assert.ok(i.name.length <= 80);
    assert.ok(i.commands.every((c) => c.includes("%player%")), i.id);
  }
  for (const s of SPAWNERS) assert.ok(s.head, s.id);
});

test("spawners cost what the price list says, per 100", () => {
  const list = { evoker: 24.99, wither_skeleton: 24.99, panda: 18.99, blaze: 18.99, skeleton: 18.99, iron_golem: 15.99, creeper: 13.99, witch: 13.99, spider: 13.99 };
  assert.deepEqual(Object.fromEntries(SPAWNERS.map((s) => [s.mob, s.cents / 100])), list);
  for (const s of SPAWNERS) assert.equal(s.unit, 100);
  assert.equal(BY_ID["key-common"].cents, 100);
  assert.equal(BY_ID["key-spawner"].cents, 420);
  assert.equal(BASE, "GBP");
  assert.deepEqual(ITEMS.filter((i) => i.category === "ranks").map((i) => convert(i, "USD", { USD: 1.5 })), [799, 1299, 1999, 2999]);
  assert.equal(convert(BY_ID["rank-vale"], "GBP", {}), 2349);
});

test("orders are priced on the server, never from the client", () => {
  const p = priceOrder([{ id: "spawner-panda", quantity: 10, cents: 1 }, { id: "rank-vale", quantity: 1, price: 0 }]);
  assert.equal(p.total, 1899 * 10 + 2349);
  assert.throws(() => priceOrder([]), /empty/);
  assert.throws(() => priceOrder([{ id: "nope", quantity: 1 }]), /no longer sold/);
  assert.throws(() => priceOrder([{ id: "rank-vale", quantity: 2 }]), /between 1 and 1/);
  assert.throws(() => priceOrder([{ id: "key-vale", quantity: 1.5 }]), /between/);
  assert.throws(() => priceOrder([{ id: "key-vale", quantity: -1 }]), /between/);
  assert.throws(() => priceOrder([{ id: "key-vale", quantity: 1 }, { id: "key-vale", quantity: 1 }]), /twice/);
  assert.throws(() => priceOrder(Array.from({ length: 21 }, (_, i) => ({ id: ITEMS[i % ITEMS.length].id, quantity: 1 }))));
});

test("player names", () => {
  for (const n of ["Steve", "ImNowLoading", ".CTXD04", "a_b", "abcdefghijklmnop"]) assert.ok(USERNAME.test(n), n);
  for (const n of ["", "x", "bad name", "abcdefghijklmnopq", "..dot", "ü"]) assert.ok(!USERNAME.test(n), n);
});

test("intake signature matches the ValeCore format", () => {
  const s = "a".repeat(64);
  assert.equal(sign(s, "1", "{}"), createHmac("sha256", s).update("1.{}").digest("hex"));
});

test("intake falls through to the next server and stops on a refusal", async () => {
  const env = { STORE_INTAKE_SECRET: "s".repeat(64), STORE_INTAKE_URLS: "http://a, http://b" };
  const hits = [];
  const ok = await send({ txn: "X" }, env, async (url) => {
    hits.push(url);
    if (url.startsWith("http://a")) throw new Error("down");
    return { ok: true, status: 200, json: async () => ({ ok: true, new: true, server: "euworld" }) };
  });
  assert.deepEqual(hits, ["http://a/store/order", "http://b/store/order"]);
  assert.equal(ok.server, "euworld");
  hits.length = 0;
  await assert.rejects(send({ txn: "X" }, env, async (url) => {
    hits.push(url);
    return { ok: false, status: 401, json: async () => ({ ok: false, error: "signature" }) };
  }), /401/);
  assert.equal(hits.length, 1);
});

test("a skin and a cape are read from the profile", async () => {
  const { textures } = await import("../server/textures.js");
  const id = "a".repeat(60);
  const cape = "b".repeat(64);
  const value = Buffer.from(JSON.stringify({ textures: { SKIN: { url: `http://textures.minecraft.net/texture/${id}` }, CAPE: { url: `http://textures.minecraft.net/texture/${cape}` } } })).toString("base64");
  assert.deepEqual(textures({ properties: [{ name: "textures", value }] }), { head: id, cape });
  assert.deepEqual(textures({ properties: [] }), { head: null, cape: null });
  const other = Buffer.from(JSON.stringify({ textures: { SKIN: { url: "http://example.com/x.png" } } })).toString("base64");
  assert.deepEqual(textures({ properties: [{ name: "textures", value: other }] }), { head: null, cape: null });
});

test("the player count is asked for and read in pieces", async () => {
  const net = await import("node:net");
  const { ping, hello, answer } = await import("../server/ping.js");
  assert.equal(hello("abc", 25565).toString("hex"), "0a00ff050361626363dd010100");
  const body = Buffer.from(JSON.stringify({ players: { online: 7, max: 100 }, description: "x".repeat(300) }));
  const num = (n) => Buffer.from(n < 128 ? [n] : [(n & 127) | 128, n >> 7]);
  const inner = Buffer.concat([num(0), num(body.length), body]);
  const whole = Buffer.concat([num(inner.length), inner]);
  assert.equal(answer(whole.subarray(0, 40)), null);
  assert.equal(answer(whole).players.online, 7);
  const server = net.createServer((s) => s.once("data", () => {
    s.write(whole.subarray(0, 50));
    setTimeout(() => s.write(whole.subarray(50)), 20);
  }));
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  assert.equal((await ping("127.0.0.1", server.address().port)).players.online, 7);
  const { port } = server.address();
  server.close();
  await assert.rejects(ping("127.0.0.1", port));
});

const packages = () => ITEMS.map((i, n) => ({ id: n + 1, ident: `pkg_1_${n + 1}`, name: title(i), base_price: i.cents / 100, total_price: i.cents / 100, currency: "GBP" }));

function payment(over = {}) {
  return {
    transaction_id: "tbx-1234abcd5678",
    status: { id: 1, description: "Complete" },
    price_paid: { amount: 46.23, currency: "USD" },
    payment_method: { name: "PayPal" },
    customer: { username: { id: "1", username: "Steve" } },
    products: [
      { id: 3, name: "100x Panda Spawner", quantity: 2, custom: { player: "Steve", item: "rank-vale" } },
      { id: 9, name: "Common Key", quantity: 5, custom: null },
    ],
    ...over,
  };
}

test("every item has its own name at Tebex", () => {
  assert.equal(new Set(ITEMS.map(title)).size, ITEMS.length);
  assert.equal(title(BY_ID["spawner-evoker"]), "100x Evoker Spawner");
  assert.equal(title(BY_ID["key-spawner"]), "10x Spawner Key");
  assert.equal(title(BY_ID["rank-vale"]), "Vale Rank");
  for (const i of ITEMS) assert.equal(itemOf(`  ${title(i).toUpperCase()} `), i);
  assert.equal(itemOf("Something else"), null);
  assert.deepEqual(KEYS.map((k) => k.short), ["Common", "Sapphire", "Spawner", "Blossom", "Vale"]);
});

test("a wrong price or a missing package is never sold", () => {
  assert.deepEqual(compare(packages()).wrong, []);
  const p = packages();
  p[0].base_price = p[0].total_price = 0.01;
  p[1].currency = "USD";
  p.splice(2, 1);
  const { found, wrong } = compare(p);
  assert.equal(wrong.length, 3);
  assert.equal(Object.keys(found).length, ITEMS.length - 3);
});

test("the basket gets the player, the address and every line", async () => {
  const seen = [];
  const fake = async (url, o) => {
    const path = url.replace("https://headless.tebex.io/api", "");
    seen.push([o.method, path, o.body ? JSON.parse(o.body) : null, o.headers.Authorization]);
    const data = path.endsWith("/packages") && o.method === "GET" ? packages() : { ident: "abc123-def456", links: { checkout: "https://pay.tebex.io/abc123-def456" } };
    return { ok: true, status: 200, json: async () => ({ data }) };
  };
  const order = priceOrder([{ id: "spawner-evoker", quantity: 3 }, { id: "key-common", quantity: 7 }]);
  const k = { token: "t1", secret: "s1" };
  const b = await basket(k, { name: ".Bedrock", order, ip: "8.8.8.8", site: "https://www.valesmp.shop", away: true }, fake);
  assert.deepEqual(b, { ident: "abc123-def456", url: "https://pay.tebex.io/abc123-def456" });
  assert.equal(seen[1][2].username, ".Bedrock");
  assert.equal(seen[1][2].ip_address, "8.8.8.8");
  assert.equal(seen[1][2].complete_auto_redirect, true);
  assert.deepEqual(seen.slice(2).map((s) => s[2].quantity), [3, 7]);
  assert.equal(seen[1][3], `Basic ${Buffer.from("t1:s1").toString("base64")}`);
  await basket(k, { name: "Steve", order, ip: "", site: "https://x", away: false }, fake);
  assert.equal(seen.filter((s) => s[0] === "GET").length, 1);
  assert.ok(!("ip_address" in seen[4][2]));
  const bad = async (url, o) => ({ ok: true, status: 200, json: async () => ({ data: url.endsWith("/packages") && o.method === "GET" ? packages() : { ident: "abc123-def456", links: { checkout: "https://evil.example/tebex.io/" } } }) });
  await assert.rejects(basket(k, { name: "Steve", order, ip: "", site: "https://x" }, bad), /strange/);
  assert.equal(customer({ "x-forwarded-for": "9.9.9.9, 10.0.0.1" }), "9.9.9.9");
  assert.equal(customer({ "x-real-ip": "127.0.0.1" }), "");
});

test("only a signed message is believed", async () => {
  const secret = "0d45982a10e3a072d0c1261c55dd9918";
  const raw = JSON.stringify({ id: "v1", type: "validation.webhook", subject: {} });
  const sig = createHmac("sha256", secret).update(createHash("sha256").update(raw).digest("hex")).digest("hex");
  assert.ok(signed(raw, sig, secret));
  assert.ok(!signed(raw + " ", sig, secret));
  assert.ok(!signed(raw, sig, ""));
  assert.ok(!signed(raw, "", secret));
  const { POST } = await import("../api/tebex.js");
  process.env.TEBEX_WEBHOOK_SECRET = secret;
  const ask = (s) => POST(new Request("https://x/api/tebex", { method: "POST", body: raw, headers: { "X-Signature": s } }));
  const good = await ask(sig);
  assert.equal(good.status, 200);
  assert.deepEqual(await good.json(), { id: "v1" });
  assert.equal((await ask("0".repeat(64))).status, 404);
  delete process.env.TEBEX_WEBHOOK_SECRET;
  assert.equal((await ask(sig)).status, 404);
});

test("a payment becomes a delivery, and only by package name", () => {
  const d = toDelivery(payment());
  assert.equal(d.txn, "tbx-1234abcd5678");
  assert.equal(d.name, "Steve");
  assert.deepEqual(d.lines.map((l) => [l.item, l.amount]), [["spawner-panda", 2], ["key-common", 5]]);
  assert.equal(d.lines.reduce((s, l) => s + l.cents, 0), 4623);
  assert.equal(d.lines[0].shown, "200x Panda Spawner");
  assert.equal(toDelivery(payment({ status: { id: 2 } })), null);
  assert.equal(toDelivery(payment({ products: [{ name: "Vale Rank", quantity: 1 }], customer: { username: { username: ".Bedrock" } } })).name, ".Bedrock");
  assert.throws(() => toDelivery(payment({ products: [], customer: {} })), /player name/);
  assert.throws(() => toDelivery(payment({ transaction_id: "../x" })), /number/);
  assert.deepEqual(split(100, [1, 1, 1]), [33, 33, 34]);
  assert.match(toDelivery(payment({ transaction_id: "tbx-" + "a".repeat(40) })).txn, /^[A-Za-z0-9_-]{6,64}$/);
});

test("discord logs a purchase once, test payments need a listed name", async () => {
  const seen = new Set();
  const logs = [];
  const sent = [];
  const deps = {
    env: { TEBEX_TEST_NAMES: "ImNowLoading, Other" },
    send: async (o) => {
      sent.push(o);
      const fresh = !seen.has(o.txn);
      seen.add(o.txn);
      return { fresh, server: "spawn" };
    },
    log: async (e) => logs.push(e),
  };
  for (let i = 0; i < 5; i++) await fulfil(payment(), deps);
  assert.equal(logs.length, 1);
  assert.match(logs[0].fields.find((f) => f.name === "Items").value, /200x Panda Spawner/);
  sent.length = logs.length = 0;
  const test = { payment_method: { name: "Test Payments" }, transaction_id: "tbx-test00001" };
  assert.equal((await fulfil(payment(test), deps)).ignored, true);
  assert.equal(sent.length, 0);
  assert.match(logs[0].title, /ignored/);
  await fulfil(payment({ ...test, products: [{ name: "Common Key", quantity: 1, custom: { player: "imnowloading" } }] }), deps);
  assert.equal(sent[0].txn, "TEST-tbx-test00001");
  logs.length = 0;
  await fulfil(payment({ transaction_id: "tbx-odd000001", products: [{ name: "Mystery", quantity: 1, username: { username: "Steve" } }] }), deps);
  assert.match(logs[0].title, /yourself/);
  assert.equal(sent.length, 1);
});
