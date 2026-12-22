type Buttons = { render: (el: HTMLElement) => Promise<void>; close?: () => Promise<void>; isEligible?: () => boolean };
type PayPal = { Buttons: (opts: Record<string, unknown>) => Buttons };

declare global {
  interface Window {
    paypal?: PayPal;
  }
}

let loading: Promise<PayPal> | null = null;
let loadedFor = "";

export function loadPayPal(clientId: string, currency: string): Promise<PayPal> {
  if (loading && loadedFor === clientId + currency) return loading;
  loadedFor = clientId + currency;
  loading = new Promise((resolve, reject) => {
    document.querySelectorAll("script[data-paypal-sdk]").forEach((s) => s.remove());
    const s = document.createElement("script");
    const q = new URLSearchParams({ "client-id": clientId, currency, intent: "capture", components: "buttons", "enable-funding": "card", "disable-funding": "paylater" });
    s.src = `https://www.paypal.com/sdk/js?${q}`;
    s.async = true;
    s.dataset.paypalSdk = "1";
    s.onload = () => (window.paypal ? resolve(window.paypal) : reject(new Error("PayPal did not load.")));
    s.onerror = () => {
      loading = null;
      reject(new Error("PayPal could not be reached. Check your connection or ad blocker."));
    };
    document.head.appendChild(s);
  });
  return loading;
}
