import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { ITEMS, BY_ID, priceOrder, shown, money, USERNAME, SPAWNERS } from "../shared/catalog.js";
import { CURRENCIES, convert, fixed, localize } from "../shared/currency.js";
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

test("spawner prices follow the panda anchor of 25 USD per 100", () => {
  const panda = BY_ID["spawner-panda"];
  assert.equal(panda.cents * (100 / panda.unit), 2500);
  for (const s of SPAWNERS) {
    const want = 2500 * (s.perHour / panda.perHour) / 10;
    assert.ok(Math.abs(s.cents - want) <= 1, `${s.id} ${s.cents} vs ${want}`);
  }
});

test("orders are priced on the server, never from the client", () => {
  const p = priceOrder([{ id: "spawner-panda", quantity: 10, cents: 1 }, { id: "rank-vale", quantity: 1, price: 0 }]);
  assert.equal(p.total, 250 * 10 + 2999);
  assert.throws(() => priceOrder([]), /empty/);
  assert.throws(() => priceOrder([{ id: "nope", quantity: 1 }]), /no longer sold/);
  assert.throws(() => priceOrder([{ id: "rank-vale", quantity: 2 }]), /between 1 and 1/);
  assert.throws(() => priceOrder([{ id: "key-loot", quantity: 1.5 }]), /between/);
  assert.throws(() => priceOrder([{ id: "key-loot", quantity: -1 }]), /between/);
  assert.throws(() => priceOrder([{ id: "key-loot", quantity: 1 }, { id: "key-loot", quantity: 1 }]), /twice/);
  assert.throws(() => priceOrder([{ id: "spawner-zombified-piglin", quantity: 1 }]), /smallest order/);
  assert.throws(() => priceOrder(Array.from({ length: 21 }, (_, i) => ({ id: ITEMS[i % ITEMS.length].id, quantity: 1 }))));
});

test("player names", () => {
  for (const n of ["Steve", "ImNowLoading", ".CTXD04", "a_b", "abcdefghijklmnop"]) assert.ok(USERNAME.test(n), n);
  for (const n of ["", "x", "bad name", "abcdefghijklmnopq", "..dot", "ü"]) assert.ok(!USERNAME.test(n), n);
});

test("the PayPal order adds up", () => {
  const p = priceOrder([{ id: "spawner-evoker", quantity: 3 }, { id: "key-spawner", quantity: 2 }]);
  const o = orderBody("Steve", localize(p, "USD"), shown);
  const u = o.purchase_units[0];
  const sum = u.items.reduce((s, i) => s + Math.round(Number(i.unit_amount.value) * 100) * Number(i.quantity), 0);
  assert.equal(sum, p.total);
  assert.equal(u.amount.value, money(p.total));
  assert.equal(u.custom_id, "Steve");
  assert.equal(u.items[0].sku, "spawner-evoker");
  assert.equal(u.items[0].description, "30x Evoker Spawner");
  assert.equal(u.items[1].description, "20x Spawner Key");
});

test("every currency adds up at PayPal", () => {
  const rates = { EUR: 0.93397, GBP: 0.79, HUF: 341.27, PLN: 4.1331, CZK: 23.1, SEK: 10.9, NOK: 11.2, DKK: 6.96, CHF: 0.89, CAD: 1.43, AUD: 1.6 };
  const p = priceOrder([{ id: "spawner-evoker", quantity: 3 }, { id: "key-common", quantity: 7 }]);
  for (const [code, digits] of Object.entries(CURRENCIES)) {
    const order = localize(p, code, rates);
    const u = orderBody("Steve", order, shown).purchase_units[0];
    const sum = u.items.reduce((s, i) => s + Math.round(Number(i.unit_amount.value) * 10 ** digits) * Number(i.quantity), 0);
    assert.equal(fixed(sum, code), u.amount.value, code);
    assert.equal(u.amount.currency_code, code);
    if (digits === 0) assert.ok(!u.amount.value.includes("."), code);
  }
  assert.equal(convert(2500, "HUF", rates), 8532);
  assert.throws(() => convert(2500, "HUF", {}));
  assert.throws(() => convert(2500, "XXX", { XXX: 1 }));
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
      amount: { currency_code: "USD", value: "79.99" },
      items: [
        { sku: "spawner-panda", name: "Panda Spawner", quantity: "10", unit_amount: { value: "2.50", currency_code: "USD" } },
        { sku: "rank-vale", name: "Vale Rank", quantity: "1", unit_amount: { value: "29.99", currency_code: "USD" } },
      ],
      payments: { captures: [{ id: "CAP123", status: "COMPLETED", amount: { value: "79.99", currency_code: "USD" } }] },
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
