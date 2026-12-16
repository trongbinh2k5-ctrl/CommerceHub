# BerylCore

A Vietnamese electronics store and staff dashboard built as a solo full-stack project by **Trịnh Trọng Bình**. Customers can compare devices, place orders and follow deliveries. Staff use the same application to manage inventory, approve orders and handle support requests.

**[Open the storefront](https://berylcore.vercel.app/)** · [Browse products](https://berylcore.vercel.app/products) · [Run locally](#run-locally) · [Test results](docs/testing.md) · [Documentation](docs/README.md)

[![BerylCore storefront with a featured laptop and category navigation](docs/images/storefront.png)](https://berylcore.vercel.app/)

| Product details on the storefront | Inventory in the local admin demo |
| --- | --- |
| [![Product specifications and purchase options](docs/images/product.png)](docs/images/product.png) | [![Admin product table with stock counts and Excel controls](docs/images/admin.png)](docs/images/admin.png) |

## How an order works

1. A customer selects an address and a coupon. The [checkout page](client/src/pages/Checkout.tsx) requests a server quote and keeps one idempotency key for retries of the same request.
2. The [order service](server/src/modules/orders/order.service.ts) checks stock and records the order in a MongoDB transaction. A repeated checkout can return the existing order. Reusing a key with different request data returns a conflict.
3. The store supports cash on delivery and optional SePay checkout. The [payment service](server/src/modules/payments/sepay.service.ts) verifies payment evidence. Returning from a payment page alone cannot mark an order paid.
4. Staff approve the order and track fulfillment. For an eligible paid cancellation, the [refund workflow](server/src/modules/payments/refund-workflow.service.ts) tracks progress while an administrator transfers the funds separately and records proof.

## Architecture

```mermaid
flowchart LR
  Browser["Customer or staff browser"] --> Web["React 19 + Vite on Vercel"]
  Web -->|"/api and /health"| API["Express 5 on Render"]
  API --> DB[("MongoDB Atlas + GridFS")]
  API -.-> Pay["SePay"]
  API -.-> Ship["GHN staging"]
  API -.-> Mail["Gmail API"]
```

- **Client** · TypeScript, React Router and TanStack Query. The [admin route](client/src/Admin.tsx) loads separately. The [Vercel build](client/vercel.json) shows four product previews while the API starts. Prices and purchase controls wait for live data.
- **Server** · One Express application with [15 domain modules](server/src/modules). Shared middleware checks sessions and roles. The API controls prices, stock and order transitions.
- **Demo limits** · The hosted API can take time to wake up. Local tests use a simulated payment gateway and carrier responses. GHN runs in staging. The shopping assistant uses rules and can hand conversations to staff.

## Run locally

Use Node.js 24 and npm. The first run downloads a MongoDB binary for a temporary replica set. No Atlas account, provider credentials or production data are required.

From the repository root, install the tools and both applications. Then start the demo API in the first terminal.

```sh
npm ci
npm run deps:install
npm run dev:demo --prefix server
```

In a second terminal, run the following commands from the same root with PowerShell.

```powershell
$env:API_TARGET = 'http://127.0.0.1:5001'
npm run dev --prefix client
```

On macOS or Linux, use `API_TARGET=http://127.0.0.1:5001 npm run dev --prefix client`.

Open [the local store](http://127.0.0.1:5173/). The [demo server](server/src/scripts/demo-server.ts) creates the following accounts with the shared local password `DemoCommerce!2026`. They exist only in the disposable database. Stopping the demo server discards changes.

| Local account | Try this |
| --- | --- |
| `customer@demo.local` | Add an in-stock product, save a delivery address and place a cash-on-delivery order. |
| `staff@demo.local` | Open `/admin/orders` to review and confirm the order. |
| `admin@demo.local` | Open `/admin/products` to inspect stock, then review the dashboard. |

## Verification

Run `npm run check` for documentation links, formatting, lint, both builds, Vitest and API tests. For browser checks, follow the [Playwright instructions and recorded results](docs/testing.md). [GitHub Actions](https://github.com/trongbinh2k5-ctrl/CommerceHub/actions/workflows/ci.yml) runs these checks on pushes to `main` and pull requests.

See the [documentation index](docs/README.md) for setup guides, [deployment](docs/deployment.md), the [Vietnamese operator manual](docs/guides/HUONG-DAN-TU-VAN-HANH.md) and historical reports.
