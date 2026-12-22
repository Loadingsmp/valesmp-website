import * as C from "@shared/catalog.js";

export type Item = {
  id: string;
  category: "ranks" | "spawners" | "keys";
  name: string;
  short: string;
  cents: number;
  unit: number;
  max: number;
  tier?: number;
  colour?: string;
  deep?: string;
  dark?: string;
  days?: number;
  perks?: [string, string, string][];
  mob?: string;
  perHour?: number;
  drops?: string;
  head?: string;
  crate?: string;
  picks?: string;
};

export const RANKS = C.RANKS as Item[];
export const SPAWNERS = C.SPAWNERS as Item[];
export const KEYS = C.KEYS as Item[];
export const BY_ID = C.BY_ID as Record<string, Item>;
export const USERNAME = C.USERNAME as RegExp;
export const MIN_ORDER_CENTS = C.MIN_ORDER_CENTS as number;

export function usd(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

export function shown(item: Item, quantity: number) {
  return C.shown(item, quantity) as string;
}

export function compact(n: number) {
  if (n >= 1000) return `${(n / 1000).toFixed(n >= 100000 ? 0 : 1)}k`;
  return String(n);
}

export function headUrl(item: Item, size = 96) {
  return `https://mc-heads.net/head/${item.head}/${size}`;
}
