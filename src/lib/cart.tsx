import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { BY_ID, type Item } from "./catalog";

type Line = { id: string; quantity: number };
type Cart = {
  lines: { item: Item; quantity: number }[];
  count: number;
  total: number;
  add: (item: Item, quantity?: number) => void;
  set: (id: string, quantity: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  open: boolean;
  setOpen: (v: boolean) => void;
  name: string;
  setName: (v: string) => void;
  bump: number;
};

const Ctx = createContext<Cart | null>(null);
const KEY = "valesmp-cart-v2";
const NAME = "valesmp-name";

function load(): Line[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(raw) ? raw.filter((l) => BY_ID[l?.id] && Number.isInteger(l?.quantity) && l.quantity > 0) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [raw, setRaw] = useState<Line[]>(load);
  const [open, setOpen] = useState(false);
  const [name, setNameState] = useState(() => localStorage.getItem(NAME) || "");
  const [bump, setBump] = useState(0);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(raw));
  }, [raw]);

  const setName = useCallback((v: string) => {
    setNameState(v);
    localStorage.setItem(NAME, v);
  }, []);

  const add = useCallback((item: Item, quantity = 1) => {
    setRaw((prev) => {
      const found = prev.find((l) => l.id === item.id);
      if (found) return prev.map((l) => (l.id === item.id ? { ...l, quantity: Math.min(item.max, l.quantity + quantity) } : l));
      return [...prev, { id: item.id, quantity: Math.min(item.max, quantity) }];
    });
    setBump((b) => b + 1);
  }, []);

  const set = useCallback((id: string, quantity: number) => {
    setRaw((prev) => prev.map((l) => (l.id === id ? { ...l, quantity: Math.max(1, Math.min(BY_ID[id].max, quantity)) } : l)));
  }, []);

  const remove = useCallback((id: string) => setRaw((prev) => prev.filter((l) => l.id !== id)), []);
  const clear = useCallback(() => setRaw([]), []);

  const value = useMemo(() => {
    const lines = raw.map((l) => ({ item: BY_ID[l.id], quantity: l.quantity }));
    return {
      lines,
      count: lines.reduce((s, l) => s + l.quantity, 0),
      total: lines.reduce((s, l) => s + l.item.cents * l.quantity, 0),
      add, set, remove, clear, open, setOpen, name, setName, bump,
    };
  }, [raw, add, set, remove, clear, open, name, setName, bump]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart outside CartProvider");
  return c;
}
