import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { ITEMS, BY_ID, priceOrder, shown, money, USERNAME, SPAWNERS } from "../shared/catalog.js";
import { BASE, CURRENCIES, convert, fixed, localize } from "../shared/currency.js";
import { orderBody } from "../server/paypal.js";
import { sign, send } from "../server/intake.js";
import { toDelivery, fulfil } from "../server/fulfil.js";
import { mode } from "../server/http.js";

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
  assert.throws(() => priceOrder([{ id: "key-loot", quantity: 1.5 }]), /between/);
  assert.throws(() => priceOrder([{ id: "key-loot", quantity: -1 }]), /between/);
  assert.throws(() => priceOrder([{ id: "key-loot", quantity: 1 }, { id: "key-loot", quantity: 1 }]), /twice/);
  assert.throws(() => priceOrder(Array.from({ length: 21 }, (_, i) => ({ id: ITEMS[i % ITEMS.length].id, quantity: 1 }))));
});

test("player names", () => {
  for (const n of ["Steve", "ImNowLoading", ".CTXD04", "a_b", "abcdefghijklmnop"]) assert.ok(USERNAME.test(n), n);
  for (const n of ["", "x", "bad name", "abcdefghijklmnopq", "..dot", "ü"]) assert.ok(!USERNAME.test(n), n);
});

test("the PayPal order adds up", () => {
  const p = priceOrder([{ id: "spawner-evoker", quantity: 3 }, { id: "key-spawner", quantity: 2 }]);
  const o = orderBody("Steve", localize(p, BASE), shown);
  const u = o.purchase_units[0];
  const sum = u.items.reduce((s, i) => s + Math.round(Number(i.unit_amount.value) * 100) * Number(i.quantity), 0);
  assert.equal(sum, p.total);
  assert.equal(u.amount.value, money(p.total));
  assert.equal(u.custom_id, "Steve");
  assert.equal(u.items[0].sku, "spawner-evoker");
  assert.equal(u.items[0].description, "300x Evoker Spawner");
  assert.equal(u.items[1].description, "20x Spawner Key");
});

test("every currency adds up at PayPal", () => {
  const rates = { EUR: 0.93397, USD: 1.33, HUF: 341.27, PLN: 4.1331, CZK: 23.1, SEK: 10.9, NOK: 11.2, DKK: 6.96, CHF: 0.89, CAD: 1.43, AUD: 1.6 };
  const p = priceOrder([{ id: "spawner-evoker", quantity: 3 }, { id: "key-common", quantity: 7 }]);
  for (const [code, digits] of Object.entries(CURRENCIES)) {
    const order = localize(p, code, rates);
    const u = orderBody("Steve", order, shown).purchase_units[0];
    const sum = u.items.reduce((s, i) => s + Math.round(Number(i.unit_amount.value) * 10 ** digits) * Number(i.quantity), 0);
    assert.equal(fixed(sum, code), u.amount.value, code);
    assert.equal(u.amount.currency_code, code);
    if (digits === 0) assert.ok(!u.amount.value.includes("."), code);
  }
  assert.equal(convert({ cents: 2500 }, "HUF", rates), 8532);
  assert.throws(() => convert({ cents: 2500 }, "HUF", {}));
  assert.throws(() => convert({ cents: 2500 }, "XXX", { XXX: 1 }));
});

test("intake signature matches the ValeCore format", () => {
  const s = "a".repeat(64);
  assert.equal(sign(s, "1", "{}"), createHmac("sha256", s).update("1.{}").digest("hex"));
});

function paidOrder(over = {}) {
  return {
    id: "5O190127TN364715T",
    status: "COMPLETED",
    purchase_units: [{
      reference_id: "valesmp",
      custom_id: "Steve",
      amount: { currency_code: "USD", value: "54.99" },
      items: [
        { sku: "spawner-panda", name: "Panda Spawner", quantity: "1", unit_amount: { value: "25.00", currency_code: "USD" } },
        { sku: "rank-vale", name: "Vale Rank", quantity: "1", unit_amount: { value: "29.99", currency_code: "USD" } },
      ],
      payments: { captures: [{ id: "CAP123", status: "COMPLETED", amount: { value: "54.99", currency_code: "USD" } }] },
    }],
    ...over,
  };
}

test("a paid order becomes a delivery", () => {
  const d = toDelivery("live", paidOrder());
  assert.equal(d.txn, "5O190127TN364715T");
  assert.equal(d.lines[0].cents, 2500);
  assert.equal(d.lines[0].shown, "100x Panda Spawner");
  assert.equal(toDelivery("sandbox", paidOrder()).txn, "TEST-5O190127TN364715T");
  assert.equal(toDelivery("live", paidOrder({ status: "APPROVED" })), null);
  const foreign = paidOrder();
  foreign.purchase_units[0].reference_id = "other";
  assert.throws(() => toDelivery("live", foreign), /not a ValeSMP/);
  const badName = paidOrder();
  badName.purchase_units[0].custom_id = "x y";
  assert.throws(() => toDelivery("live", badName), /player name/);
});

test("discord logs a purchase once, however often it is fulfilled", async () => {
  const seen = new Set();
  const logs = [];
  const deps = {
    send: async (o) => {
      const fresh = !seen.has(o.txn);
      seen.add(o.txn);
      return { fresh, server: "spawn" };
    },
    log: async (e) => logs.push(e),
  };
  for (let i = 0; i < 5; i++) await fulfil("live", paidOrder(), deps);
  assert.equal(logs.length, 1);
  assert.match(logs[0].fields.find((f) => f.name === "Items").value, /100x Panda Spawner/);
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

test("sandbox mode needs the exact test key", () => {
  const env = { STORE_TEST_KEY: "k".repeat(32) };
  assert.equal(mode({ headers: {} }, env), "live");
  assert.equal(mode({ headers: { "x-store-test": "k".repeat(31) + "x" } }, env), "live");
  assert.equal(mode({ headers: { "x-store-test": "k".repeat(32) } }, env), "sandbox");
  assert.equal(mode({ headers: { "x-store-test": "short" } }, { STORE_TEST_KEY: "short" }), "live");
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
