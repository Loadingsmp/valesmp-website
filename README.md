# ValeSMP Store

The webstore at www.valesmp.shop: a Vite + React front end and Vercel functions in `api/` for the checkout.

- `shared/catalog.js` is the only price list. The front end shows it, `api/checkout.js` prices every order from it, and
  `../website-ops/packages.mjs` turns it into the `store.packages` section of the ValeCore config.
- A paid order is sent, signed, to the ValeCore store intake on spawn or euworld (`STORE_INTAKE_URLS`), which queues it in
  MySQL (`vale_store`) and hands it out in game, also to players who were offline.
- `npm test` checks pricing, signatures and that a purchase is logged to Discord once.

The shop takes PayPal until the Tebex keys are set, then it switches to Tebex by itself.

Environment (Vercel): `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID`, `TEBEX_PUBLIC_TOKEN`, `TEBEX_PRIVATE_KEY`, `TEBEX_WEBHOOK_SECRET`,
`TEBEX_TEST_NAMES`, `STORE_INTAKE_URLS`, `STORE_INTAKE_SECRET`,
`DISCORD_WEBHOOK_URL`.
