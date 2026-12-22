const TEST_KEY = "valesmp-store-test";

export function testKey(): string {
  const url = new URL(window.location.href);
  const fromUrl = url.searchParams.get("test");
  if (fromUrl) {
    sessionStorage.setItem(TEST_KEY, fromUrl);
    url.searchParams.delete("test");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  }
  return sessionStorage.getItem(TEST_KEY) || "";
}

export async function api<T>(path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const key = testKey();
  if (key) headers["X-Store-Test"] = key;
  const res = await fetch(path, { method: body === undefined ? "GET" : "POST", headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok && res.status !== 202) throw Object.assign(new Error(data.error || "Something went wrong. Please try again."), { data, status: res.status });
  return data as T;
}

export type StoreConfig = { mode: "live" | "sandbox"; pay: "tebex" | "paypal" | "test" | ""; tester?: string; clientId: string | null; currency: string; rates: Record<string, number>; country: string };
export type Basket = { ident: string; url: string };
export type Capture = { paid: boolean; queued: boolean; name?: string; items?: string[]; order: string; error?: string };
