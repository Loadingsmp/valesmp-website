export async function api<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, { method: body === undefined ? "GET" : "POST", headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || "Something went wrong. Please try again."), { data, status: res.status });
  return data as T;
}

export type StoreConfig = { open: boolean; currency: string; rates: Record<string, number>; country: string };
export type Basket = { ident: string; url: string };
