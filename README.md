# Crossly for Stripe

Record your Stripe sales in [Crossly](https://crossly.net) and delist the item everywhere else.

If you sell through your own Stripe account (Checkout, Payment Links, invoices or Terminal), Crossly records each
successful payment as a Crossly sale against the matching inventory item, then delists that item from eBay,
Poshmark and your other marketplaces.

This repository is the Stripe App: the manifest and the Dashboard UI. The backend runs on crossly.net.

## What you see in the Stripe Dashboard

- **Payment page** (`stripe.dashboard.payment.detail`): the Crossly item sold in each line, whether the sale is
  recorded, and the delist status on each marketplace. Lines with no match can be matched by hand: search your
  Crossly items and click **Record sale**.
- **Settings**: link your Crossly store, turn sales sync on or off, and choose how payments are matched.
- **Drawer** (`stripe.dashboard.drawer.default`): sync status and the last 30 days of recorded and unmatched sales.

## Install

- From the [Stripe App Marketplace](https://marketplace.stripe.com): search for **Crossly**, or
- From Crossly: **Settings > Integrations > Stripe**.

After installing, open the app settings and click **Link to Crossly** to pick the Crossly store that receives your
Stripe sales.

## How matching works

For each line of a successful payment, Crossly looks for the item in this order:

1. `crossly_item_id` in metadata (price, product or payment), for example `crossly_item_id=<uuid>`.
2. A SKU in metadata under one of your SKU metadata keys (default `crossly_sku, sku`), checked on the price, the
   product and the payment. For example, product metadata `crossly_sku=ABC-123`.
3. The product name: matched to a Crossly SKU (on by default), and optionally to a Crossly item title when exactly
   one item has that title (off by default).

Payments with no match are not lost: they wait for you on the payment page, where you can pick the item.

Payments made before Crossly was connected, or while sync was off, are not recorded automatically. Open the payment
and record it by hand.

## Permissions

The app only reads from Stripe. It has no write permissions.

| Permission | Why Crossly needs it |
| --- | --- |
| `event_read` | Receive webhook events (`checkout.session.completed`, `payment_intent.succeeded`, `charge.succeeded`, `invoice.paid`) for payments on the installing account, so a sale is recorded as soon as it is paid. |
| `checkout_session_read` | Read Checkout Session and Payment Link line items to find which item was sold. A Payment Link purchase is a Checkout Session. |
| `payment_intent_read` | Read the payment's amount, currency and metadata, and its payment method to tell an in-person (Terminal, card-present) sale from an online one. |
| `charge_read` | Read charges that have no PaymentIntent, and resolve a `ch_` id when the payment page is opened on a charge. |
| `product_read` | Read the product name and metadata (`crossly_sku`, `sku`, `crossly_item_id`) to match a line to a Crossly item. |
| `plan_read` | Read price metadata (a SKU or `crossly_item_id` set on the price) to match a line to a Crossly item. |
| `invoice_read` | Read invoice line items when a paid invoice is the sale. |

The UI talks only to `https://crossly.net/api/stripe-app/ui/` and loads item photos from `https://cdn.crossly.net/`.
Every request is signed with the Stripe App signature, and Crossly verifies it before returning any data.

## Development

Requires Node 20+ and the [Stripe CLI](https://docs.stripe.com/stripe-apps/create-app) with the `apps` plugin.

```bash
npm install
stripe apps start --manifest stripe-app.dev.json   # local Crossly API on http://localhost:3001
npm test
npm run lint
```

`stripe-app.dev.json` extends `stripe-app.json` and points `API_BASE` and `connect-src` at the local Crossly API.
Use it only with `stripe apps start`. Upload with the main manifest:

```bash
stripe apps upload
```

Layout:

```
stripe-app.json          manifest (production)
stripe-app.dev.json      local development overrides
icon.png                 300x300 Marketplace icon
src/views/               PaymentDetailView, AppSettings, DrawerDefaultView
src/components/          shared item card and delist list
src/lib/api.ts           signed requests to the Crossly API
src/lib/types.ts         request and response types
```

## Support

- Email: [support@crossly.net](mailto:support@crossly.net)
- Privacy: https://crossly.net/privacy
- Terms: https://crossly.net/terms

## License

[MIT](LICENSE)
